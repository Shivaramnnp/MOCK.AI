-- ==============================================================================
-- MOCK.AI — SUPABASE PROJECT 1: CLASSROOM & ROSTER SCHEMA
-- Purpose: Authoritative cloud persistence for Classes, Members & Assignments
--
-- Run this in: Supabase Project 1 Dashboard → SQL Editor → Run
-- This script is idempotent. Safe to run multiple times.
-- ==============================================================================

-- 1. Ensure required extensions exist
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 2. Create or update classes table
CREATE TABLE IF NOT EXISTS public.classes (
    id TEXT PRIMARY KEY,                                      -- e.g. 'class-1790328900'
    name TEXT NOT NULL,
    teacher_id TEXT NOT NULL,                                 -- Teacher UID
    teacher_name TEXT NOT NULL DEFAULT '',
    join_code TEXT NOT NULL UNIQUE,                           -- 6-character unique join code e.g. 'Q3QJ9G'
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 3. Create or update class_members table
CREATE TABLE IF NOT EXISTS public.class_members (
    id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    class_id TEXT NOT NULL REFERENCES public.classes(id) ON DELETE CASCADE,
    student_id TEXT NOT NULL,
    student_name TEXT NOT NULL DEFAULT '',
    joined_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE(class_id, student_id)
);

-- 4. Create or update classroom assignments table
CREATE TABLE IF NOT EXISTS public.assignments (
    id TEXT PRIMARY KEY,                                      -- e.g. 'asg-1790328900'
    class_id TEXT NOT NULL REFERENCES public.classes(id) ON DELETE CASCADE,
    class_name TEXT NOT NULL DEFAULT '',
    test_title TEXT NOT NULL,
    assigned_by TEXT NOT NULL,
    assigned_by_name TEXT NOT NULL DEFAULT '',
    due_date TIMESTAMPTZ,
    assigned_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    questions JSONB NOT NULL DEFAULT '[]'::jsonb,
    student_submissions JSONB NOT NULL DEFAULT '{}'::jsonb
);

-- 5. Performance Indexes
CREATE INDEX IF NOT EXISTS idx_classes_join_code ON public.classes(join_code);
CREATE INDEX IF NOT EXISTS idx_classes_teacher_id ON public.classes(teacher_id);
CREATE INDEX IF NOT EXISTS idx_class_members_student ON public.class_members(student_id);
CREATE INDEX IF NOT EXISTS idx_class_members_class ON public.class_members(class_id);
CREATE INDEX IF NOT EXISTS idx_assignments_class_id ON public.assignments(class_id);

-- 6. Enable Row Level Security (RLS)
ALTER TABLE public.classes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.class_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.assignments ENABLE ROW LEVEL SECURITY;

-- 7. Strict RLS Policies: Enforce instructor and student ownership
-- Classes policies
DROP POLICY IF EXISTS "Public read classes" ON public.classes;
DROP POLICY IF EXISTS "Allow create classes" ON public.classes;
DROP POLICY IF EXISTS "Allow update classes" ON public.classes;
DROP POLICY IF EXISTS "Allow delete classes" ON public.classes;

-- Authenticated users can view only classes they teach or attend (no global join_code enumeration)
DROP POLICY IF EXISTS "View enrolled, taught, or joinable classes" ON public.classes;
CREATE POLICY "View enrolled or taught classes"
    ON public.classes FOR SELECT
    TO authenticated
    USING (
        auth.uid()::text = teacher_id
        OR EXISTS (
            SELECT 1 FROM public.class_members
            WHERE class_id = public.classes.id AND student_id = auth.uid()::text
        )
    );

-- Only verified teachers can create classes with their own teacher_id
CREATE POLICY "Instructors create own classes"
    ON public.classes FOR INSERT
    TO authenticated
    WITH CHECK (auth.uid()::text = teacher_id);

-- Only the class instructor can update class details
CREATE POLICY "Instructors update own classes"
    ON public.classes FOR UPDATE
    TO authenticated
    USING (auth.uid()::text = teacher_id)
    WITH CHECK (auth.uid()::text = teacher_id);

-- Only the class instructor can delete the class
CREATE POLICY "Instructors delete own classes"
    ON public.classes FOR DELETE
    TO authenticated
    USING (auth.uid()::text = teacher_id);

-- Class members policies
DROP POLICY IF EXISTS "Public read class_members" ON public.class_members;
DROP POLICY IF EXISTS "Allow join class_members" ON public.class_members;
DROP POLICY IF EXISTS "Allow leave class_members" ON public.class_members;

-- Members or instructors can view member rosters
CREATE POLICY "View class members"
    ON public.class_members FOR SELECT
    TO authenticated
    USING (
        student_id = auth.uid()::text
        OR EXISTS (
            SELECT 1 FROM public.classes
            WHERE id = public.class_members.class_id AND teacher_id = auth.uid()::text
        )
    );

-- Students can enroll themselves into a class
CREATE POLICY "Students join class"
    ON public.class_members FOR INSERT
    TO authenticated
    WITH CHECK (student_id = auth.uid()::text);

-- Students can leave, or instructor can remove students
CREATE POLICY "Students or instructors remove membership"
    ON public.class_members FOR DELETE
    TO authenticated
    USING (
        student_id = auth.uid()::text
        OR EXISTS (
            SELECT 1 FROM public.classes
            WHERE id = public.class_members.class_id AND teacher_id = auth.uid()::text
        )
    );

-- Assignments policies
DROP POLICY IF EXISTS "Public read assignments" ON public.assignments;
DROP POLICY IF EXISTS "Allow create assignments" ON public.assignments;
DROP POLICY IF EXISTS "Allow update assignments" ON public.assignments;
DROP POLICY IF EXISTS "Allow delete assignments" ON public.assignments;

-- Enrolled students and instructors can view class assignments
CREATE POLICY "View class assignments"
    ON public.assignments FOR SELECT
    TO authenticated
    USING (
        EXISTS (
            SELECT 1 FROM public.classes
            WHERE id = public.assignments.class_id
            AND (
                teacher_id = auth.uid()::text
                OR EXISTS (
                    SELECT 1 FROM public.class_members
                    WHERE class_id = public.assignments.class_id AND student_id = auth.uid()::text
                )
            )
        )
    );

-- Only instructors can create assignments for their classes
CREATE POLICY "Instructors create assignments"
    ON public.assignments FOR INSERT
    TO authenticated
    WITH CHECK (
        EXISTS (
            SELECT 1 FROM public.classes
            WHERE id = public.assignments.class_id AND teacher_id = auth.uid()::text
        )
    );

-- Only instructors can update assignment definitions (students submit via scoped RPC below)
DROP POLICY IF EXISTS "Instructors or students update assignments" ON public.assignments;
CREATE POLICY "Instructors update own assignments"
    ON public.assignments FOR UPDATE
    TO authenticated
    USING (
        EXISTS (
            SELECT 1 FROM public.classes
            WHERE id = public.assignments.class_id AND teacher_id = auth.uid()::text
        )
    )
    WITH CHECK (
        EXISTS (
            SELECT 1 FROM public.classes
            WHERE id = public.assignments.class_id AND teacher_id = auth.uid()::text
        )
    );

-- Only instructors can delete assignments
CREATE POLICY "Instructors delete assignments"
    ON public.assignments FOR DELETE
    TO authenticated
    USING (
        EXISTS (
            SELECT 1 FROM public.classes
            WHERE id = public.assignments.class_id AND teacher_id = auth.uid()::text
        )
    );

-- RPC: Join class by exact 6-character join_code without exposing global class roster
CREATE OR REPLACE FUNCTION public.join_class_by_code(
    p_join_code TEXT,
    p_student_name TEXT DEFAULT ''
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth, pg_temp
AS $$
DECLARE
    v_uid TEXT;
    v_clean_code TEXT;
    v_class RECORD;
    v_student_name TEXT;
BEGIN
    v_uid := auth.uid()::text;
    IF v_uid IS NULL THEN
        RETURN jsonb_build_object('success', false, 'message', 'Authentication required.');
    END IF;

    v_clean_code := UPPER(BTRIM(COALESCE(p_join_code, '')));
    IF v_clean_code = '' THEN
        RETURN jsonb_build_object('success', false, 'message', 'Invalid join code.');
    END IF;

    SELECT * INTO v_class
    FROM public.classes
    WHERE UPPER(BTRIM(join_code)) = v_clean_code
    LIMIT 1;

    IF v_class IS NULL THEN
        RETURN jsonb_build_object('success', false, 'message', 'Class not found. Please verify the code with your instructor.');
    END IF;

    IF v_class.teacher_id = v_uid THEN
        RETURN jsonb_build_object('success', false, 'message', 'You are the instructor of this class.');
    END IF;

    v_student_name := COALESCE(NULLIF(BTRIM(p_student_name), ''), 'Scholar ' || RIGHT(v_uid, 4));

    INSERT INTO public.class_members (class_id, student_id, student_name)
    VALUES (v_class.id, v_uid, v_student_name)
    ON CONFLICT (class_id, student_id) DO UPDATE
    SET student_name = EXCLUDED.student_name;

    RETURN jsonb_build_object(
        'success', true,
        'message', 'Successfully enrolled in ' || v_class.name || '!',
        'class', jsonb_build_object(
            'classId', v_class.id,
            'name', v_class.name,
            'teacherId', v_class.teacher_id,
            'teacherName', v_class.teacher_name,
            'joinCode', v_class.join_code,
            'createdAt', FLOOR(EXTRACT(EPOCH FROM v_class.created_at) * 1000)
        )
    );
END;
$$;

-- RPC: Enrolled students atomically submit only their own submission key
CREATE OR REPLACE FUNCTION public.submit_classroom_assignment(
    p_assignment_id TEXT,
    p_score NUMERIC,
    p_total NUMERIC,
    p_student_name TEXT DEFAULT ''
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth, pg_temp
AS $$
DECLARE
    v_uid TEXT;
    v_asg RECORD;
    v_enrolled BOOLEAN;
    v_pct INT;
    v_submission JSONB;
BEGIN
    v_uid := auth.uid()::text;
    IF v_uid IS NULL THEN
        RAISE EXCEPTION '401: Authentication required';
    END IF;

    SELECT * INTO v_asg FROM public.assignments WHERE id = p_assignment_id;
    IF v_asg IS NULL THEN
        RAISE EXCEPTION '404: Assignment not found';
    END IF;

    SELECT EXISTS (
        SELECT 1 FROM public.class_members
        WHERE class_id = v_asg.class_id AND student_id = v_uid
    ) INTO v_enrolled;

    IF NOT v_enrolled THEN
        RAISE EXCEPTION '403: Not enrolled in this class';
    END IF;

    v_pct := CASE WHEN p_total > 0 THEN ROUND((p_score * 100.0) / p_total)::int ELSE 0 END;
    v_submission := jsonb_build_object(
        'status', 'SUBMITTED',
        'score', p_score,
        'total', p_total,
        'scorePercent', v_pct,
        'submittedAt', FLOOR(EXTRACT(EPOCH FROM now()) * 1000),
        'studentName', NULLIF(BTRIM(COALESCE(p_student_name, '')), '')
    );

    UPDATE public.assignments
    SET student_submissions = jsonb_set(COALESCE(student_submissions, '{}'::jsonb), ARRAY[v_uid], v_submission, true)
    WHERE id = p_assignment_id;

    RETURN jsonb_build_object('success', true, 'submission', v_submission);
END;
$$;

REVOKE ALL ON FUNCTION public.join_class_by_code(TEXT, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.join_class_by_code(TEXT, TEXT) TO authenticated, service_role;

REVOKE ALL ON FUNCTION public.submit_classroom_assignment(TEXT, NUMERIC, NUMERIC, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.submit_classroom_assignment(TEXT, NUMERIC, NUMERIC, TEXT) TO authenticated, service_role;
