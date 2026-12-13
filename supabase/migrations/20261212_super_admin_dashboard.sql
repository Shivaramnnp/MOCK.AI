-- ==============================================================================
-- MOCK.AI — SUPER ADMIN CONTROL CENTER, STAFF PROVISIONING & WORK ASSIGNMENT
-- Specification: SUPER-ADMIN-DASHBOARD-001
-- Target Database: Supabase Project 1 (Authentication & Staff — oczbznehlsdmgjdzdeax)
--
-- Security & Integrity Guarantees:
--   1. Strictly enforces role = 'SUPER_ADMIN' in public.staff_roles for ALL
--      roster, permission, and work-assignment admin RPCs (fail-closed 42501).
--   2. Prevents last-SUPER_ADMIN self-removal / lockout.
--   3. Logs every role grant, permission edit, revocation, and work assignment
--      into immutable public.community_audit_logs.
--   4. Scopes staff_work_assignments RLS so staff only read their own tasks
--      while SUPER_ADMIN manages all team assignments.
--   5. Keeps direct REST inserts/updates/deletes revoked; mutations go exclusively
--      through audited SECURITY DEFINER RPCs.
-- ==============================================================================

-- 0. Prerequisite Guard
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1
        FROM pg_class c
        JOIN pg_namespace n ON n.oid = c.relnamespace
        WHERE n.nspname = 'public' AND c.relname = 'staff_roles'
    ) THEN
        RAISE EXCEPTION 'PREREQUISITE_MISSING: public.staff_roles must exist (apply schema_staff_moderation.sql first)';
    END IF;
END $$;

-- 1. Super Admin Exclusive Verification Helper
CREATE OR REPLACE FUNCTION public.is_super_admin(check_user_id UUID DEFAULT auth.uid())
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
STABLE
SET search_path = public, auth, pg_temp
AS $$
DECLARE
    v_is_super BOOLEAN;
BEGIN
    IF check_user_id IS NULL THEN
        RETURN FALSE;
    END IF;

    SELECT EXISTS (
        SELECT 1
        FROM public.staff_roles
        WHERE user_id = check_user_id
          AND role = 'SUPER_ADMIN'
    ) INTO v_is_super;

    RETURN COALESCE(v_is_super, FALSE);
END;
$$;

-- 2. Extend community_audit_logs target_type CHECK to allow WORK_ASSIGNMENT cleanly
ALTER TABLE public.community_audit_logs
    DROP CONSTRAINT IF EXISTS community_audit_logs_target_type_check;
ALTER TABLE public.community_audit_logs
    ADD CONSTRAINT community_audit_logs_target_type_check
    CHECK (target_type IN ('POST', 'COMMENT', 'USER', 'REPORT', 'ROLE', 'WORK_ASSIGNMENT'));

-- 3. Staff Work Assignments Table
CREATE TABLE IF NOT EXISTS public.staff_work_assignments (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    assignee_user_id    UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    assigned_by         UUID NOT NULL REFERENCES auth.users(id) ON DELETE RESTRICT,
    task_type           TEXT NOT NULL CHECK (
                            task_type IN (
                                'PAPER_VERIFICATION',
                                'TOPIC_CLASSIFICATION',
                                'MODERATION_TICKET',
                                'CUSTOM_TASK'
                            )
                        ),
    title               TEXT NOT NULL CHECK (char_length(btrim(title)) BETWEEN 3 AND 200),
    description         TEXT,
    target_paper_id     TEXT,
    target_question_id  TEXT,
    target_exam_id      TEXT,
    priority            TEXT NOT NULL DEFAULT 'MEDIUM' CHECK (
                            priority IN ('LOW', 'MEDIUM', 'HIGH', 'URGENT')
                        ),
    status              TEXT NOT NULL DEFAULT 'ASSIGNED' CHECK (
                            status IN ('ASSIGNED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED')
                        ),
    due_at              TIMESTAMPTZ,
    staff_notes         TEXT,
    started_at          TIMESTAMPTZ,
    completed_at        TIMESTAMPTZ,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_staff_work_assignee_status
    ON public.staff_work_assignments (assignee_user_id, status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_staff_work_status_priority
    ON public.staff_work_assignments (status, priority, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_staff_work_paper
    ON public.staff_work_assignments (target_paper_id)
    WHERE target_paper_id IS NOT NULL;

CREATE OR REPLACE FUNCTION public.set_staff_work_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public, pg_temp
AS $$
BEGIN
    NEW.updated_at := now();
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_staff_work_updated_at ON public.staff_work_assignments;
CREATE TRIGGER trg_staff_work_updated_at
    BEFORE UPDATE ON public.staff_work_assignments
    FOR EACH ROW
    EXECUTE FUNCTION public.set_staff_work_updated_at();

ALTER TABLE public.staff_work_assignments ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.staff_work_assignments FROM PUBLIC, anon, authenticated;
GRANT SELECT ON TABLE public.staff_work_assignments TO authenticated;

DROP POLICY IF EXISTS "Staff read own or Super Admin read all work assignments" ON public.staff_work_assignments;
CREATE POLICY "Staff read own or Super Admin read all work assignments"
    ON public.staff_work_assignments
    FOR SELECT
    TO authenticated
    USING (
        public.is_super_admin(auth.uid())
        OR (assignee_user_id = auth.uid() AND public.check_is_staff(auth.uid()))
    );

-- 4. Super Admin RPC: List Staff Roster with Auth Identity & Workload Counts
CREATE OR REPLACE FUNCTION public.super_admin_list_staff_roster()
RETURNS TABLE (
    user_id         UUID,
    email           TEXT,
    full_name       TEXT,
    role            TEXT,
    permissions     JSONB,
    granted_by      UUID,
    created_at      TIMESTAMPTZ,
    updated_at      TIMESTAMPTZ,
    last_sign_in_at TIMESTAMPTZ,
    assigned_count  BIGINT,
    in_progress_count BIGINT,
    completed_count BIGINT
)
LANGUAGE plpgsql
SECURITY DEFINER
STABLE
SET search_path = public, auth, pg_temp
AS $$
BEGIN
    IF auth.uid() IS NULL OR NOT public.is_super_admin(auth.uid()) THEN
        RAISE EXCEPTION 'FORBIDDEN: Exclusively SUPER_ADMIN accounts may inspect the full staff roster'
            USING ERRCODE = '42501';
    END IF;

    RETURN QUERY
    SELECT
        sr.user_id,
        u.email::TEXT,
        COALESCE(
            NULLIF(btrim(u.raw_user_meta_data->>'full_name'), ''),
            NULLIF(btrim(u.raw_user_meta_data->>'name'), ''),
            split_part(COALESCE(u.email, 'Staff'), '@', 1)
        )::TEXT AS full_name,
        sr.role::TEXT,
        sr.permissions,
        sr.granted_by,
        sr.created_at,
        sr.updated_at,
        u.last_sign_in_at,
        COALESCE(w.assigned_cnt, 0) AS assigned_count,
        COALESCE(w.in_progress_cnt, 0) AS in_progress_count,
        COALESCE(w.completed_cnt, 0) AS completed_count
    FROM public.staff_roles sr
    LEFT JOIN auth.users u ON u.id = sr.user_id
    LEFT JOIN LATERAL (
        SELECT
            COUNT(*) FILTER (WHERE a.status = 'ASSIGNED') AS assigned_cnt,
            COUNT(*) FILTER (WHERE a.status = 'IN_PROGRESS') AS in_progress_cnt,
            COUNT(*) FILTER (WHERE a.status = 'COMPLETED') AS completed_cnt
        FROM public.staff_work_assignments a
        WHERE a.assignee_user_id = sr.user_id
    ) w ON TRUE
    ORDER BY
        CASE sr.role
            WHEN 'SUPER_ADMIN' THEN 1
            WHEN 'ADMIN' THEN 2
            WHEN 'MODERATOR' THEN 3
            WHEN 'CONTENT_REVIEWER' THEN 4
            WHEN 'STAFF' THEN 5
            ELSE 6
        END,
        sr.created_at ASC;
END;
$$;

-- 5. Super Admin RPC: Add or Update Staff Member by Email or UUID (with Audit Trail)
CREATE OR REPLACE FUNCTION public.super_admin_upsert_staff_member(
    p_email         TEXT DEFAULT NULL,
    p_user_id       UUID DEFAULT NULL,
    p_role          TEXT DEFAULT 'STAFF',
    p_permissions   JSONB DEFAULT '[]'::jsonb,
    p_reason        TEXT DEFAULT 'Super Admin staff role update'
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth, pg_temp
AS $$
DECLARE
    v_caller_id     UUID := auth.uid();
    v_target_uid    UUID;
    v_target_email  TEXT;
    v_target_name   TEXT;
    v_clean_email   TEXT := NULLIF(lower(btrim(COALESCE(p_email, ''))), '');
    v_clean_role    TEXT := upper(btrim(COALESCE(p_role, '')));
    v_clean_reason  TEXT := COALESCE(NULLIF(btrim(COALESCE(p_reason, '')), ''), 'Super Admin staff role assignment');
    v_perms         JSONB := COALESCE(p_permissions, '[]'::jsonb);
    v_prev_role     TEXT;
    v_prev_perms    JSONB;
    v_super_count   BIGINT;
    v_caller_name   TEXT;
BEGIN
    IF v_caller_id IS NULL OR NOT public.is_super_admin(v_caller_id) THEN
        RAISE EXCEPTION 'FORBIDDEN: Only verified SUPER_ADMIN accounts can add or modify staff roles'
            USING ERRCODE = '42501';
    END IF;

    IF v_clean_role NOT IN ('STAFF', 'MODERATOR', 'CONTENT_REVIEWER', 'SUPPORT', 'ADMIN', 'SUPER_ADMIN') THEN
        RAISE EXCEPTION 'INVALID_PARAMETER: Invalid staff role "%"', v_clean_role
            USING ERRCODE = '22023';
    END IF;

    IF jsonb_typeof(v_perms) <> 'array' THEN
        RAISE EXCEPTION 'INVALID_PARAMETER: p_permissions must be a JSON array'
            USING ERRCODE = '22023';
    END IF;

    IF p_user_id IS NOT NULL THEN
        SELECT u.id, u.email::TEXT, COALESCE(u.raw_user_meta_data->>'full_name', split_part(u.email, '@', 1))
        INTO v_target_uid, v_target_email, v_target_name
        FROM auth.users u
        WHERE u.id = p_user_id;
    ELSIF v_clean_email IS NOT NULL THEN
        SELECT u.id, u.email::TEXT, COALESCE(u.raw_user_meta_data->>'full_name', split_part(u.email, '@', 1))
        INTO v_target_uid, v_target_email, v_target_name
        FROM auth.users u
        WHERE lower(u.email) = v_clean_email
        LIMIT 1;
    ELSE
        RAISE EXCEPTION 'INVALID_PARAMETER: Provide either registered user email or user_id'
            USING ERRCODE = '22023';
    END IF;

    IF v_target_uid IS NULL THEN
        RAISE EXCEPTION 'USER_NOT_FOUND: No registered user found for "%". Create an Auth account first or deploy admin-provision-staff Edge Function.',
            COALESCE(v_clean_email, p_user_id::text)
            USING ERRCODE = '22023';
    END IF;

    SELECT role, permissions
    INTO v_prev_role, v_prev_perms
    FROM public.staff_roles
    WHERE user_id = v_target_uid
    FOR UPDATE;

    -- Prevent demoting the last remaining SUPER_ADMIN
    IF v_prev_role = 'SUPER_ADMIN' AND v_clean_role <> 'SUPER_ADMIN' THEN
        SELECT COUNT(*) INTO v_super_count
        FROM public.staff_roles
        WHERE role = 'SUPER_ADMIN';
        IF v_super_count <= 1 THEN
            RAISE EXCEPTION 'LOCKOUT_PREVENTED: Cannot demote the only remaining SUPER_ADMIN'
                USING ERRCODE = 'P0001';
        END IF;
    END IF;

    INSERT INTO public.staff_roles (user_id, role, permissions, granted_by, created_at, updated_at)
    VALUES (v_target_uid, v_clean_role, v_perms, v_caller_id, now(), now())
    ON CONFLICT (user_id) DO UPDATE SET
        role = EXCLUDED.role,
        permissions = EXCLUDED.permissions,
        granted_by = v_caller_id,
        updated_at = now();

    SELECT COALESCE(NULLIF(btrim(raw_user_meta_data->>'full_name'), ''), email, 'Super Admin')
    INTO v_caller_name
    FROM auth.users
    WHERE id = v_caller_id;

    INSERT INTO public.community_audit_logs (
        staff_user_id,
        staff_user_name,
        action,
        target_type,
        target_id,
        previous_state,
        new_state,
        reason
    ) VALUES (
        v_caller_id,
        COALESCE(v_caller_name, 'Super Admin'),
        CASE WHEN v_prev_role IS NULL THEN 'STAFF_ROLE_GRANTED' ELSE 'STAFF_ROLE_UPDATED' END,
        'ROLE',
        v_target_uid::text,
        CASE WHEN v_prev_role IS NULL THEN NULL ELSE jsonb_build_object('role', v_prev_role, 'permissions', v_prev_perms) END,
        jsonb_build_object('email', v_target_email, 'role', v_clean_role, 'permissions', v_perms),
        v_clean_reason
    );

    RETURN jsonb_build_object(
        'success', TRUE,
        'user_id', v_target_uid,
        'email', v_target_email,
        'full_name', v_target_name,
        'role', v_clean_role,
        'permissions', v_perms
    );
END;
$$;

-- 6. Super Admin RPC: Revoke Staff Access (with Self/Last-Admin Guard + Audit Log)
CREATE OR REPLACE FUNCTION public.super_admin_remove_staff_member(
    p_user_id UUID,
    p_reason  TEXT DEFAULT 'Super Admin revoked staff access'
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth, pg_temp
AS $$
DECLARE
    v_caller_id   UUID := auth.uid();
    v_existing    public.staff_roles%ROWTYPE;
    v_super_count BIGINT;
    v_caller_name TEXT;
    v_clean_reason TEXT := COALESCE(NULLIF(btrim(COALESCE(p_reason, '')), ''), 'Staff access revoked by Super Admin');
BEGIN
    IF v_caller_id IS NULL OR NOT public.is_super_admin(v_caller_id) THEN
        RAISE EXCEPTION 'FORBIDDEN: Only verified SUPER_ADMIN accounts can revoke staff access'
            USING ERRCODE = '42501';
    END IF;

    IF p_user_id IS NULL THEN
        RAISE EXCEPTION 'INVALID_PARAMETER: p_user_id is required' USING ERRCODE = '22023';
    END IF;

    IF p_user_id = v_caller_id THEN
        RAISE EXCEPTION 'SELF_REVOCATION_FORBIDDEN: Super Admin cannot revoke their own access'
            USING ERRCODE = 'P0001';
    END IF;

    SELECT * INTO v_existing
    FROM public.staff_roles
    WHERE user_id = p_user_id
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'NOT_FOUND: Staff role record not found' USING ERRCODE = '22023';
    END IF;

    IF v_existing.role = 'SUPER_ADMIN' THEN
        SELECT COUNT(*) INTO v_super_count FROM public.staff_roles WHERE role = 'SUPER_ADMIN';
        IF v_super_count <= 1 THEN
            RAISE EXCEPTION 'LOCKOUT_PREVENTED: Cannot remove the last remaining SUPER_ADMIN'
                USING ERRCODE = 'P0001';
        END IF;
    END IF;

    DELETE FROM public.staff_roles WHERE user_id = p_user_id;

    SELECT COALESCE(NULLIF(btrim(raw_user_meta_data->>'full_name'), ''), email, 'Super Admin')
    INTO v_caller_name
    FROM auth.users
    WHERE id = v_caller_id;

    INSERT INTO public.community_audit_logs (
        staff_user_id,
        staff_user_name,
        action,
        target_type,
        target_id,
        previous_state,
        new_state,
        reason
    ) VALUES (
        v_caller_id,
        COALESCE(v_caller_name, 'Super Admin'),
        'STAFF_ROLE_REVOKED',
        'ROLE',
        p_user_id::text,
        jsonb_build_object('role', v_existing.role, 'permissions', v_existing.permissions),
        NULL,
        v_clean_reason
    );

    RETURN jsonb_build_object('success', TRUE, 'removed_user_id', p_user_id);
END;
$$;

-- 7. Super Admin RPC: Assign Work to Staff Member
CREATE OR REPLACE FUNCTION public.super_admin_create_work_assignment(
    p_assignee_user_id    UUID,
    p_task_type           TEXT,
    p_title               TEXT,
    p_description         TEXT DEFAULT NULL,
    p_target_paper_id     TEXT DEFAULT NULL,
    p_target_question_id  TEXT DEFAULT NULL,
    p_target_exam_id      TEXT DEFAULT NULL,
    p_priority            TEXT DEFAULT 'MEDIUM',
    p_due_at              TIMESTAMPTZ DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth, pg_temp
AS $$
DECLARE
    v_caller_id     UUID := auth.uid();
    v_clean_type    TEXT := upper(btrim(COALESCE(p_task_type, '')));
    v_clean_title   TEXT := NULLIF(btrim(COALESCE(p_title, '')), '');
    v_clean_prio    TEXT := upper(btrim(COALESCE(p_priority, 'MEDIUM')));
    v_assignee_role TEXT;
    v_assignee_email TEXT;
    v_caller_name   TEXT;
    v_assignment    public.staff_work_assignments%ROWTYPE;
BEGIN
    IF v_caller_id IS NULL OR NOT public.is_super_admin(v_caller_id) THEN
        RAISE EXCEPTION 'FORBIDDEN: Only verified SUPER_ADMIN accounts can assign staff work'
            USING ERRCODE = '42501';
    END IF;

    IF p_assignee_user_id IS NULL THEN
        RAISE EXCEPTION 'INVALID_PARAMETER: Assignee staff member is required' USING ERRCODE = '22023';
    END IF;

    SELECT sr.role, u.email::TEXT
    INTO v_assignee_role, v_assignee_email
    FROM public.staff_roles sr
    JOIN auth.users u ON u.id = sr.user_id
    WHERE sr.user_id = p_assignee_user_id;

    IF v_assignee_role IS NULL THEN
        RAISE EXCEPTION 'INVALID_ASSIGNEE: Target user is not a verified staff member'
            USING ERRCODE = '22023';
    END IF;

    IF v_clean_type NOT IN ('PAPER_VERIFICATION', 'TOPIC_CLASSIFICATION', 'MODERATION_TICKET', 'CUSTOM_TASK') THEN
        RAISE EXCEPTION 'INVALID_PARAMETER: Invalid task_type "%"', v_clean_type USING ERRCODE = '22023';
    END IF;

    IF v_clean_title IS NULL OR char_length(v_clean_title) < 3 OR char_length(v_clean_title) > 200 THEN
        RAISE EXCEPTION 'INVALID_PARAMETER: Title must be between 3 and 200 characters'
            USING ERRCODE = '22023';
    END IF;

    IF v_clean_prio NOT IN ('LOW', 'MEDIUM', 'HIGH', 'URGENT') THEN
        RAISE EXCEPTION 'INVALID_PARAMETER: Invalid priority "%"', v_clean_prio USING ERRCODE = '22023';
    END IF;

    INSERT INTO public.staff_work_assignments (
        assignee_user_id,
        assigned_by,
        task_type,
        title,
        description,
        target_paper_id,
        target_question_id,
        target_exam_id,
        priority,
        status,
        due_at
    ) VALUES (
        p_assignee_user_id,
        v_caller_id,
        v_clean_type,
        v_clean_title,
        NULLIF(btrim(COALESCE(p_description, '')), ''),
        NULLIF(btrim(COALESCE(p_target_paper_id, '')), ''),
        NULLIF(btrim(COALESCE(p_target_question_id, '')), ''),
        NULLIF(btrim(COALESCE(p_target_exam_id, '')), ''),
        v_clean_prio,
        'ASSIGNED',
        p_due_at
    )
    RETURNING * INTO v_assignment;

    SELECT COALESCE(NULLIF(btrim(raw_user_meta_data->>'full_name'), ''), email, 'Super Admin')
    INTO v_caller_name
    FROM auth.users
    WHERE id = v_caller_id;

    INSERT INTO public.community_audit_logs (
        staff_user_id,
        staff_user_name,
        action,
        target_type,
        target_id,
        previous_state,
        new_state,
        reason
    ) VALUES (
        v_caller_id,
        COALESCE(v_caller_name, 'Super Admin'),
        'WORK_ASSIGNED',
        'WORK_ASSIGNMENT',
        v_assignment.id::text,
        NULL,
        jsonb_build_object(
            'assignee_user_id', p_assignee_user_id,
            'assignee_email', v_assignee_email,
            'task_type', v_clean_type,
            'priority', v_clean_prio,
            'paper_id', v_assignment.target_paper_id,
            'title', v_clean_title
        ),
        'Assigned by Super Admin'
    );

    RETURN jsonb_build_object(
        'id', v_assignment.id,
        'assignee_user_id', v_assignment.assignee_user_id,
        'assigned_by', v_assignment.assigned_by,
        'task_type', v_assignment.task_type,
        'title', v_assignment.title,
        'description', v_assignment.description,
        'target_paper_id', v_assignment.target_paper_id,
        'target_question_id', v_assignment.target_question_id,
        'target_exam_id', v_assignment.target_exam_id,
        'priority', v_assignment.priority,
        'status', v_assignment.status,
        'due_at', v_assignment.due_at,
        'created_at', v_assignment.created_at,
        'updated_at', v_assignment.updated_at
    );
END;
$$;

-- 8. Super Admin RPC: List All Work Assignments
CREATE OR REPLACE FUNCTION public.super_admin_list_work_assignments(
    p_status           TEXT DEFAULT NULL,
    p_assignee_user_id UUID DEFAULT NULL
)
RETURNS TABLE (
    id                  UUID,
    assignee_user_id    UUID,
    assignee_email      TEXT,
    assignee_name       TEXT,
    assignee_role       TEXT,
    assigned_by         UUID,
    assigned_by_name    TEXT,
    task_type           TEXT,
    title               TEXT,
    description         TEXT,
    target_paper_id     TEXT,
    target_question_id  TEXT,
    target_exam_id      TEXT,
    priority            TEXT,
    status              TEXT,
    due_at              TIMESTAMPTZ,
    staff_notes         TEXT,
    started_at          TIMESTAMPTZ,
    completed_at        TIMESTAMPTZ,
    created_at          TIMESTAMPTZ,
    updated_at          TIMESTAMPTZ
)
LANGUAGE plpgsql
SECURITY DEFINER
STABLE
SET search_path = public, auth, pg_temp
AS $$
BEGIN
    IF auth.uid() IS NULL OR NOT public.is_super_admin(auth.uid()) THEN
        RAISE EXCEPTION 'FORBIDDEN: Only verified SUPER_ADMIN accounts can inspect all team assignments'
            USING ERRCODE = '42501';
    END IF;

    RETURN QUERY
    SELECT
        w.id,
        w.assignee_user_id,
        au.email::TEXT AS assignee_email,
        COALESCE(
            NULLIF(btrim(au.raw_user_meta_data->>'full_name'), ''),
            split_part(COALESCE(au.email, 'Staff'), '@', 1)
        )::TEXT AS assignee_name,
        sr.role::TEXT AS assignee_role,
        w.assigned_by,
        COALESCE(
            NULLIF(btrim(cu.raw_user_meta_data->>'full_name'), ''),
            split_part(COALESCE(cu.email, 'Super Admin'), '@', 1)
        )::TEXT AS assigned_by_name,
        w.task_type,
        w.title,
        w.description,
        w.target_paper_id,
        w.target_question_id,
        w.target_exam_id,
        w.priority,
        w.status,
        w.due_at,
        w.staff_notes,
        w.started_at,
        w.completed_at,
        w.created_at,
        w.updated_at
    FROM public.staff_work_assignments w
    LEFT JOIN auth.users au ON au.id = w.assignee_user_id
    LEFT JOIN public.staff_roles sr ON sr.user_id = w.assignee_user_id
    LEFT JOIN auth.users cu ON cu.id = w.assigned_by
    WHERE (p_status IS NULL OR w.status = p_status)
      AND (p_assignee_user_id IS NULL OR w.assignee_user_id = p_assignee_user_id)
    ORDER BY
        CASE w.status
            WHEN 'IN_PROGRESS' THEN 1
            WHEN 'ASSIGNED' THEN 2
            WHEN 'COMPLETED' THEN 3
            ELSE 4
        END,
        CASE w.priority
            WHEN 'URGENT' THEN 1
            WHEN 'HIGH' THEN 2
            WHEN 'MEDIUM' THEN 3
            ELSE 4
        END,
        w.created_at DESC;
END;
$$;

-- 9. Staff RPC: List My Assigned Work (for logged-in verified staff member)
CREATE OR REPLACE FUNCTION public.staff_list_my_work_assignments()
RETURNS TABLE (
    id                  UUID,
    assignee_user_id    UUID,
    assigned_by         UUID,
    assigned_by_name    TEXT,
    task_type           TEXT,
    title               TEXT,
    description         TEXT,
    target_paper_id     TEXT,
    target_question_id  TEXT,
    target_exam_id      TEXT,
    priority            TEXT,
    status              TEXT,
    due_at              TIMESTAMPTZ,
    staff_notes         TEXT,
    started_at          TIMESTAMPTZ,
    completed_at        TIMESTAMPTZ,
    created_at          TIMESTAMPTZ,
    updated_at          TIMESTAMPTZ
)
LANGUAGE plpgsql
SECURITY DEFINER
STABLE
SET search_path = public, auth, pg_temp
AS $$
DECLARE
    v_caller_id UUID := auth.uid();
BEGIN
    IF v_caller_id IS NULL OR NOT public.check_is_staff(v_caller_id) THEN
        RAISE EXCEPTION 'FORBIDDEN: Verified staff authentication required' USING ERRCODE = '42501';
    END IF;

    RETURN QUERY
    SELECT
        w.id,
        w.assignee_user_id,
        w.assigned_by,
        COALESCE(
            NULLIF(btrim(cu.raw_user_meta_data->>'full_name'), ''),
            split_part(COALESCE(cu.email, 'Super Admin'), '@', 1)
        )::TEXT AS assigned_by_name,
        w.task_type,
        w.title,
        w.description,
        w.target_paper_id,
        w.target_question_id,
        w.target_exam_id,
        w.priority,
        w.status,
        w.due_at,
        w.staff_notes,
        w.started_at,
        w.completed_at,
        w.created_at,
        w.updated_at
    FROM public.staff_work_assignments w
    LEFT JOIN auth.users cu ON cu.id = w.assigned_by
    WHERE w.assignee_user_id = v_caller_id
    ORDER BY
        CASE w.status
            WHEN 'IN_PROGRESS' THEN 1
            WHEN 'ASSIGNED' THEN 2
            WHEN 'COMPLETED' THEN 3
            ELSE 4
        END,
        w.created_at DESC;
END;
$$;

-- 10. Staff / Super Admin RPC: Update Assignment Status
CREATE OR REPLACE FUNCTION public.staff_update_work_assignment_status(
    p_assignment_id UUID,
    p_status        TEXT,
    p_staff_notes   TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth, pg_temp
AS $$
DECLARE
    v_caller_id   UUID := auth.uid();
    v_is_super    BOOLEAN;
    v_existing    public.staff_work_assignments%ROWTYPE;
    v_clean_stat  TEXT := upper(btrim(COALESCE(p_status, '')));
    v_caller_name TEXT;
BEGIN
    IF v_caller_id IS NULL OR NOT public.check_is_staff(v_caller_id) THEN
        RAISE EXCEPTION 'FORBIDDEN: Verified staff access required' USING ERRCODE = '42501';
    END IF;

    v_is_super := public.is_super_admin(v_caller_id);

    IF v_clean_stat NOT IN ('ASSIGNED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED') THEN
        RAISE EXCEPTION 'INVALID_PARAMETER: Invalid assignment status "%"', v_clean_stat USING ERRCODE = '22023';
    END IF;

    SELECT * INTO v_existing
    FROM public.staff_work_assignments
    WHERE id = p_assignment_id
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'NOT_FOUND: Work assignment not found' USING ERRCODE = '22023';
    END IF;

    IF NOT v_is_super AND v_existing.assignee_user_id <> v_caller_id THEN
        RAISE EXCEPTION 'FORBIDDEN: You can only update assignments assigned to your account'
            USING ERRCODE = '42501';
    END IF;

    IF v_clean_stat = 'CANCELLED' AND NOT v_is_super THEN
        RAISE EXCEPTION 'FORBIDDEN: Only SUPER_ADMIN can cancel work assignments' USING ERRCODE = '42501';
    END IF;

    UPDATE public.staff_work_assignments
    SET
        status = v_clean_stat,
        staff_notes = COALESCE(NULLIF(btrim(COALESCE(p_staff_notes, '')), ''), staff_notes),
        started_at = CASE
            WHEN v_clean_stat = 'IN_PROGRESS' AND started_at IS NULL THEN now()
            ELSE started_at
        END,
        completed_at = CASE
            WHEN v_clean_stat = 'COMPLETED' THEN now()
            WHEN v_clean_stat IN ('ASSIGNED', 'IN_PROGRESS') THEN NULL
            ELSE completed_at
        END,
        updated_at = now()
    WHERE id = p_assignment_id
    RETURNING * INTO v_existing;

    SELECT COALESCE(NULLIF(btrim(raw_user_meta_data->>'full_name'), ''), email, 'Staff')
    INTO v_caller_name
    FROM auth.users
    WHERE id = v_caller_id;

    INSERT INTO public.community_audit_logs (
        staff_user_id,
        staff_user_name,
        action,
        target_type,
        target_id,
        previous_state,
        new_state,
        reason
    ) VALUES (
        v_caller_id,
        COALESCE(v_caller_name, 'Staff'),
        'WORK_STATUS_' || v_clean_stat,
        'WORK_ASSIGNMENT',
        v_existing.id::text,
        NULL,
        jsonb_build_object('status', v_existing.status, 'staff_notes', v_existing.staff_notes),
        COALESCE(NULLIF(btrim(COALESCE(p_staff_notes, '')), ''), 'Updated assignment status to ' || v_clean_stat)
    );

    RETURN jsonb_build_object(
        'id', v_existing.id,
        'status', v_existing.status,
        'staff_notes', v_existing.staff_notes,
        'started_at', v_existing.started_at,
        'completed_at', v_existing.completed_at,
        'updated_at', v_existing.updated_at
    );
END;
$$;

-- 11. Least-Privilege Function Grants
REVOKE ALL ON FUNCTION public.set_staff_work_updated_at() FROM PUBLIC, anon, authenticated;

REVOKE ALL ON FUNCTION public.is_super_admin(UUID) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_super_admin(UUID) TO authenticated;

REVOKE ALL ON FUNCTION public.super_admin_list_staff_roster() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.super_admin_list_staff_roster() TO authenticated;

REVOKE ALL ON FUNCTION public.super_admin_upsert_staff_member(TEXT, UUID, TEXT, JSONB, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.super_admin_upsert_staff_member(TEXT, UUID, TEXT, JSONB, TEXT) TO authenticated;

REVOKE ALL ON FUNCTION public.super_admin_remove_staff_member(UUID, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.super_admin_remove_staff_member(UUID, TEXT) TO authenticated;

REVOKE ALL ON FUNCTION public.super_admin_create_work_assignment(UUID, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TIMESTAMPTZ) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.super_admin_create_work_assignment(UUID, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TIMESTAMPTZ) TO authenticated;

REVOKE ALL ON FUNCTION public.super_admin_list_work_assignments(TEXT, UUID) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.super_admin_list_work_assignments(TEXT, UUID) TO authenticated;

REVOKE ALL ON FUNCTION public.staff_list_my_work_assignments() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.staff_list_my_work_assignments() TO authenticated;

REVOKE ALL ON FUNCTION public.staff_update_work_assignment_status(UUID, TEXT, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.staff_update_work_assignment_status(UUID, TEXT, TEXT) TO authenticated;

-- 12. Super Admin RPC: List ALL Registered Users (auth.users + profiles + staff_roles + restrictions)
CREATE OR REPLACE FUNCTION public.super_admin_list_all_users(
    p_search         TEXT DEFAULT NULL,
    p_account_filter TEXT DEFAULT 'ALL',
    p_limit          INT DEFAULT 200,
    p_offset         INT DEFAULT 0
)
RETURNS TABLE (
    user_id             UUID,
    email               TEXT,
    full_name           TEXT,
    phone_number        TEXT,
    account_type        TEXT,
    staff_role          TEXT,
    staff_permissions   JSONB,
    restriction_status  TEXT,
    restriction_reason  TEXT,
    email_confirmed     BOOLEAN,
    created_at          TIMESTAMPTZ,
    last_sign_in_at     TIMESTAMPTZ,
    total_count         BIGINT
)
LANGUAGE plpgsql
SECURITY DEFINER
STABLE
SET search_path = public, auth, pg_temp
AS $$
DECLARE
    v_search TEXT := NULLIF(btrim(COALESCE(p_search, '')), '');
    v_filter TEXT := upper(btrim(COALESCE(p_account_filter, 'ALL')));
    v_lim    INT  := LEAST(GREATEST(COALESCE(p_limit, 200), 1), 500);
    v_off    INT  := GREATEST(COALESCE(p_offset, 0), 0);
BEGIN
    IF auth.uid() IS NULL OR NOT public.is_super_admin(auth.uid()) THEN
        RAISE EXCEPTION 'FORBIDDEN: Exclusively SUPER_ADMIN accounts may inspect the full platform user directory'
            USING ERRCODE = '42501';
    END IF;

    RETURN QUERY
    WITH user_rows AS (
        SELECT
            u.id AS user_id,
            COALESCE(NULLIF(btrim(u.email), ''), NULLIF(btrim(p.email), ''), '')::TEXT AS email,
            COALESCE(
                NULLIF(btrim(p.full_name), ''),
                NULLIF(btrim(u.raw_user_meta_data->>'full_name'), ''),
                NULLIF(btrim(u.raw_user_meta_data->>'name'), ''),
                split_part(COALESCE(u.email, p.email, 'User'), '@', 1)
            )::TEXT AS full_name,
            COALESCE(NULLIF(btrim(p.phone_number), ''), '')::TEXT AS phone_number,
            upper(
                COALESCE(
                    p.role::TEXT,
                    NULLIF(btrim(u.raw_user_meta_data->>'role'), ''),
                    'LEARNER'
                )
            )::TEXT AS account_type,
            sr.role::TEXT AS staff_role,
            COALESCE(sr.permissions, '[]'::jsonb) AS staff_permissions,
            COALESCE(r.status, 'ACTIVE')::TEXT AS restriction_status,
            r.reason::TEXT AS restriction_reason,
            (u.email_confirmed_at IS NOT NULL) AS email_confirmed,
            COALESCE(u.created_at, p.created_at, now()) AS created_at,
            u.last_sign_in_at
        FROM auth.users u
        LEFT JOIN public.profiles p ON p.id = u.id
        LEFT JOIN public.staff_roles sr ON sr.user_id = u.id
        LEFT JOIN LATERAL (
            SELECT cur.status, cur.reason
            FROM public.community_user_restrictions cur
            WHERE cur.user_id = u.id
              AND (cur.expires_at IS NULL OR cur.expires_at > now())
            ORDER BY cur.created_at DESC
            LIMIT 1
        ) r ON TRUE
    ),
    filtered AS (
        SELECT ur.*
        FROM user_rows ur
        WHERE (
            v_search IS NULL
            OR ur.email ILIKE '%' || v_search || '%'
            OR ur.full_name ILIKE '%' || v_search || '%'
            OR ur.phone_number ILIKE '%' || v_search || '%'
            OR ur.user_id::TEXT ILIKE '%' || v_search || '%'
        )
        AND (
            v_filter = 'ALL'
            OR (v_filter = 'STAFF_ONLY' AND ur.staff_role IS NOT NULL)
            OR (v_filter = 'NON_STAFF' AND ur.staff_role IS NULL)
            OR (v_filter = 'RESTRICTED' AND ur.restriction_status <> 'ACTIVE')
            OR (v_filter IN ('TEACHER', 'STUDENT', 'LEARNER') AND ur.account_type = v_filter)
        )
    )
    SELECT
        f.user_id,
        f.email,
        f.full_name,
        f.phone_number,
        f.account_type,
        f.staff_role,
        f.staff_permissions,
        f.restriction_status,
        f.restriction_reason,
        f.email_confirmed,
        f.created_at,
        f.last_sign_in_at,
        COUNT(*) OVER () AS total_count
    FROM filtered f
    ORDER BY
        CASE WHEN f.staff_role IS NOT NULL THEN 0 ELSE 1 END,
        f.created_at DESC
    LIMIT v_lim
    OFFSET v_off;
END;
$$;

-- 13. Super Admin RPC: Update User Account Type (LEARNER / STUDENT / TEACHER) with Audit Log
CREATE OR REPLACE FUNCTION public.super_admin_update_user_account_type(
    p_user_id      UUID,
    p_account_type TEXT,
    p_reason       TEXT DEFAULT 'Updated account type via Super Admin dashboard'
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth, pg_temp
AS $$
DECLARE
    v_caller_id   UUID := auth.uid();
    v_clean_type  TEXT := upper(btrim(COALESCE(p_account_type, '')));
    v_prev_type   TEXT;
    v_caller_name TEXT;
    v_target_email TEXT;
BEGIN
    IF v_caller_id IS NULL OR NOT public.is_super_admin(v_caller_id) THEN
        RAISE EXCEPTION 'FORBIDDEN: Only verified SUPER_ADMIN accounts can modify user account types'
            USING ERRCODE = '42501';
    END IF;

    IF p_user_id IS NULL THEN
        RAISE EXCEPTION 'INVALID_PARAMETER: p_user_id is required' USING ERRCODE = '22023';
    END IF;

    IF v_clean_type NOT IN ('LEARNER', 'STUDENT', 'TEACHER') THEN
        RAISE EXCEPTION 'INVALID_PARAMETER: Account type must be LEARNER, STUDENT, or TEACHER'
            USING ERRCODE = '22023';
    END IF;

    SELECT email INTO v_target_email FROM auth.users WHERE id = p_user_id;
    IF NOT FOUND THEN
        RAISE EXCEPTION 'USER_NOT_FOUND: Target auth user does not exist' USING ERRCODE = '22023';
    END IF;

    SELECT role::TEXT INTO v_prev_type FROM public.profiles WHERE id = p_user_id;

    INSERT INTO public.profiles (id, email, full_name, role, created_at, updated_at)
    SELECT
        u.id,
        COALESCE(u.email, ''),
        COALESCE(NULLIF(btrim(u.raw_user_meta_data->>'full_name'), ''), split_part(COALESCE(u.email, 'User'), '@', 1)),
        v_clean_type::public.user_role,
        COALESCE(u.created_at, now()),
        now()
    FROM auth.users u
    WHERE u.id = p_user_id
    ON CONFLICT (id) DO UPDATE SET
        role = v_clean_type::public.user_role,
        updated_at = now();

    UPDATE auth.users
    SET raw_user_meta_data = COALESCE(raw_user_meta_data, '{}'::jsonb) || jsonb_build_object('role', v_clean_type)
    WHERE id = p_user_id;

    SELECT COALESCE(NULLIF(btrim(raw_user_meta_data->>'full_name'), ''), email, 'Super Admin')
    INTO v_caller_name
    FROM auth.users
    WHERE id = v_caller_id;

    INSERT INTO public.community_audit_logs (
        staff_user_id,
        staff_user_name,
        action,
        target_type,
        target_id,
        previous_state,
        new_state,
        reason
    ) VALUES (
        v_caller_id,
        COALESCE(v_caller_name, 'Super Admin'),
        'USER_ACCOUNT_TYPE_UPDATED',
        'USER',
        p_user_id::text,
        CASE WHEN v_prev_type IS NULL THEN NULL ELSE jsonb_build_object('account_type', v_prev_type) END,
        jsonb_build_object('email', v_target_email, 'account_type', v_clean_type),
        COALESCE(NULLIF(btrim(COALESCE(p_reason, '')), ''), 'Updated by Super Admin')
    );

    RETURN jsonb_build_object(
        'success', TRUE,
        'user_id', p_user_id,
        'account_type', v_clean_type
    );
END;
$$;

REVOKE ALL ON FUNCTION public.super_admin_list_all_users(TEXT, TEXT, INT, INT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.super_admin_list_all_users(TEXT, TEXT, INT, INT) TO authenticated;

REVOKE ALL ON FUNCTION public.super_admin_update_user_account_type(UUID, TEXT, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.super_admin_update_user_account_type(UUID, TEXT, TEXT) TO authenticated;

NOTIFY pgrst, 'reload schema';
