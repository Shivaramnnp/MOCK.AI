-- ==============================================================================
-- MOCK.AI — MANUAL QUESTION CLASSIFICATION & AUDIT TRAIL MIGRATION
-- Specification: STAFF-MANUAL-CLASSIFICATION-001
-- Target Database: Supabase Project 1 (Authentication, Sessions & Staff)
--
-- Security & Integrity Guarantees:
--   1. Additive, idempotent DDL preserving all existing practice & verification rows.
--   2. Strictly separates manual classification (STAFF_CLASSIFIED / MANUAL_STAFF)
--      from question verification (VERIFIED / STAFF_VERIFIED).
--   3. DB check constraint enforces that STAFF_CLASSIFIED always has a canonical topic_id
--      and NEVER sets verified_at (cannot become STAFF_VERIFIED automatically).
--   4. Appends immutable audit rows with previous_exam_id, new_exam_id,
--      previous_topic_id, new topic_id, classification_source = 'MANUAL_STAFF',
--      and optional correction_reason.
--   5. Enforces server-side staff authorization via auth.uid(), is_verified_staff(),
--      and staff_roles permission checks. Direct REST mutations remain revoked.
-- ==============================================================================

-- 0. Prerequisite Guard & Idempotent Base Classification/Audit Schema Setup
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

CREATE OR REPLACE FUNCTION public.is_verified_staff(check_user_id UUID DEFAULT auth.uid())
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
STABLE
SET search_path = public, auth, pg_temp
AS $$
DECLARE
    v_is_staff BOOLEAN;
BEGIN
    IF check_user_id IS NULL THEN
        RETURN FALSE;
    END IF;

    SELECT EXISTS (
        SELECT 1 FROM public.staff_roles
        WHERE user_id = check_user_id
          AND role IN ('ADMIN', 'SUPER_ADMIN', 'STAFF', 'MODERATOR', 'CONTENT_REVIEWER')
    ) INTO v_is_staff;

    RETURN coalesce(v_is_staff, false);
END;
$$;

CREATE OR REPLACE FUNCTION public.set_topic_practice_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public, pg_temp
AS $$
BEGIN
    NEW.updated_at := now();
    RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.prevent_classification_audit_mutation()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public, pg_temp
AS $$
BEGIN
    RAISE EXCEPTION 'IMMUTABLE_AUDIT_LOG: question_classification_audit_log is strictly append-only and cannot be modified or deleted'
        USING ERRCODE = '42501';
END;
$$;

CREATE TABLE IF NOT EXISTS public.question_topic_classifications (
    question_id             TEXT PRIMARY KEY CHECK (char_length(btrim(question_id)) BETWEEN 2 AND 160),
    exam_id                 TEXT NOT NULL CHECK (char_length(btrim(exam_id)) BETWEEN 1 AND 64),
    source_paper_id         TEXT NOT NULL CHECK (char_length(btrim(source_paper_id)) BETWEEN 1 AND 160),
    subject_id              TEXT NOT NULL CHECK (char_length(btrim(subject_id)) BETWEEN 1 AND 128),
    subject_name            TEXT NOT NULL CHECK (char_length(btrim(subject_name)) BETWEEN 1 AND 200),
    topic_id                TEXT,
    topic_name              TEXT,
    subtopic_id             TEXT,
    subtopic_name           TEXT,
    classification_status   TEXT NOT NULL DEFAULT 'PENDING_REVIEW',
    classification_source   TEXT NOT NULL DEFAULT 'STAFF',
    confidence              NUMERIC(3, 2) NOT NULL DEFAULT 1.00 CHECK (confidence >= 0 AND confidence <= 1),
    reviewed_by             UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    review_notes            TEXT,
    verified_at             TIMESTAMPTZ,
    created_at              TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at              TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT chk_verified_requires_topic CHECK (
        classification_status <> 'VERIFIED'
        OR (topic_id IS NOT NULL AND btrim(topic_id) <> '' AND lower(btrim(topic_id)) <> 'uncategorized')
    ),
    CONSTRAINT chk_staff_verified_requires_provenance CHECK (
        classification_status <> 'VERIFIED'
        OR classification_source <> 'STAFF'
        OR (reviewed_by IS NOT NULL AND verified_at IS NOT NULL)
    ),
    CONSTRAINT chk_rejected_clears_topic CHECK (
        classification_status <> 'REJECTED'
        OR (topic_id IS NULL AND subtopic_id IS NULL)
    )
);

CREATE INDEX IF NOT EXISTS idx_question_topic_lookup
    ON public.question_topic_classifications (exam_id, subject_id, topic_id);
CREATE INDEX IF NOT EXISTS idx_question_topic_status
    ON public.question_topic_classifications (exam_id, classification_status);
CREATE INDEX IF NOT EXISTS idx_question_topic_paper
    ON public.question_topic_classifications (source_paper_id);

DROP TRIGGER IF EXISTS trg_question_topic_classifications_updated_at ON public.question_topic_classifications;
CREATE TRIGGER trg_question_topic_classifications_updated_at
    BEFORE UPDATE ON public.question_topic_classifications
    FOR EACH ROW
    EXECUTE FUNCTION public.set_topic_practice_updated_at();

CREATE TABLE IF NOT EXISTS public.question_classification_audit_log (
    id                      UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    question_id             TEXT NOT NULL REFERENCES public.question_topic_classifications(question_id) ON DELETE RESTRICT,
    exam_id                 TEXT NOT NULL,
    source_paper_id         TEXT NOT NULL,
    subject_id              TEXT NOT NULL,
    topic_id                TEXT,
    topic_name              TEXT,
    subtopic_id             TEXT,
    subtopic_name           TEXT,
    previous_status         TEXT,
    new_status              TEXT NOT NULL,
    review_notes            TEXT,
    reviewed_by             UUID NOT NULL REFERENCES auth.users(id) ON DELETE RESTRICT,
    reviewed_at             TIMESTAMPTZ NOT NULL DEFAULT now(),
    client_request_id       TEXT
);

ALTER TABLE public.question_classification_audit_log
    ADD COLUMN IF NOT EXISTS client_request_id TEXT;

CREATE INDEX IF NOT EXISTS idx_classification_audit_question
    ON public.question_classification_audit_log (question_id, reviewed_at DESC);
CREATE INDEX IF NOT EXISTS idx_classification_audit_reviewer
    ON public.question_classification_audit_log (reviewed_by, reviewed_at DESC);
CREATE UNIQUE INDEX IF NOT EXISTS uq_classification_audit_client_request
    ON public.question_classification_audit_log (reviewed_by, client_request_id)
    WHERE client_request_id IS NOT NULL;

DROP TRIGGER IF EXISTS trg_classification_audit_immutable ON public.question_classification_audit_log;
CREATE TRIGGER trg_classification_audit_immutable
    BEFORE UPDATE OR DELETE ON public.question_classification_audit_log
    FOR EACH ROW
    EXECUTE FUNCTION public.prevent_classification_audit_mutation();

REVOKE ALL ON TABLE public.question_topic_classifications FROM PUBLIC, anon, authenticated;
REVOKE ALL ON TABLE public.question_classification_audit_log FROM PUBLIC, anon, authenticated;
GRANT SELECT ON TABLE public.question_topic_classifications TO authenticated;
GRANT SELECT ON TABLE public.question_classification_audit_log TO authenticated;

ALTER TABLE public.question_topic_classifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.question_classification_audit_log ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Staff read all question classifications" ON public.question_topic_classifications;
CREATE POLICY "Staff read all question classifications"
    ON public.question_topic_classifications
    FOR SELECT
    TO authenticated
    USING (public.is_verified_staff(auth.uid()));

DROP POLICY IF EXISTS "Staff read classification audit log" ON public.question_classification_audit_log;
CREATE POLICY "Staff read classification audit log"
    ON public.question_classification_audit_log
    FOR SELECT
    TO authenticated
    USING (public.is_verified_staff(auth.uid()));

-- 1. Extend question_topic_classifications for Manual Staff Classification provenance
ALTER TABLE public.question_topic_classifications
    ADD COLUMN IF NOT EXISTS discipline_id TEXT,
    ADD COLUMN IF NOT EXISTS taxonomy_id TEXT;

ALTER TABLE public.question_topic_classifications
    DROP CONSTRAINT IF EXISTS chk_classification_status;
ALTER TABLE public.question_topic_classifications
    ADD CONSTRAINT chk_classification_status CHECK (
        classification_status IN (
            'VERIFIED',
            'STAFF_CLASSIFIED',
            'PROVISIONAL_RULE',
            'PENDING_REVIEW',
            'REVIEW_REQUIRED',
            'UNCLASSIFIED',
            'UNCATEGORIZED',
            'REJECTED'
        )
    );

ALTER TABLE public.question_topic_classifications
    DROP CONSTRAINT IF EXISTS chk_classification_source;
ALTER TABLE public.question_topic_classifications
    ADD CONSTRAINT chk_classification_source CHECK (
        classification_source IN (
            'OFFICIAL',
            'STAFF',
            'MANUAL_STAFF',
            'RULE_BASED',
            'AI_ASSISTED',
            'MANUAL'
        )
    );

-- Invariant: Manual classification requires canonical topic_id and must NEVER set verified_at
ALTER TABLE public.question_topic_classifications
    DROP CONSTRAINT IF EXISTS chk_staff_classified_requires_topic;
ALTER TABLE public.question_topic_classifications
    ADD CONSTRAINT chk_staff_classified_requires_topic CHECK (
        classification_status <> 'STAFF_CLASSIFIED'
        OR (
            topic_id IS NOT NULL
            AND btrim(topic_id) <> ''
            AND lower(btrim(topic_id)) <> 'uncategorized'
            AND lower(btrim(topic_id)) <> 'unclassified'
            AND verified_at IS NULL
        )
    );

-- 2. Extend immutable question_classification_audit_log with previous/new exam & topic provenance
ALTER TABLE public.question_classification_audit_log
    ADD COLUMN IF NOT EXISTS previous_exam_id TEXT,
    ADD COLUMN IF NOT EXISTS new_exam_id TEXT,
    ADD COLUMN IF NOT EXISTS previous_topic_id TEXT,
    ADD COLUMN IF NOT EXISTS previous_subtopic_id TEXT,
    ADD COLUMN IF NOT EXISTS classification_source TEXT DEFAULT 'STAFF',
    ADD COLUMN IF NOT EXISTS correction_reason TEXT;

ALTER TABLE public.question_classification_audit_log
    DROP CONSTRAINT IF EXISTS chk_audit_previous_status;
ALTER TABLE public.question_classification_audit_log
    ADD CONSTRAINT chk_audit_previous_status CHECK (
        previous_status IS NULL OR previous_status IN (
            'VERIFIED',
            'STAFF_CLASSIFIED',
            'PROVISIONAL_RULE',
            'PENDING_REVIEW',
            'REVIEW_REQUIRED',
            'UNCLASSIFIED',
            'UNCATEGORIZED',
            'REJECTED'
        )
    );

ALTER TABLE public.question_classification_audit_log
    DROP CONSTRAINT IF EXISTS chk_audit_new_status;
ALTER TABLE public.question_classification_audit_log
    ADD CONSTRAINT chk_audit_new_status CHECK (
        new_status IN (
            'VERIFIED',
            'STAFF_CLASSIFIED',
            'PROVISIONAL_RULE',
            'PENDING_REVIEW',
            'REVIEW_REQUIRED',
            'UNCLASSIFIED',
            'UNCATEGORIZED',
            'REJECTED'
        )
    );

-- 3. Staff Classification Authorization Helper (checks role & classification permissions)
CREATE OR REPLACE FUNCTION public.can_staff_classify_questions(check_user_id UUID DEFAULT auth.uid())
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
STABLE
SET search_path = public, auth, pg_temp
AS $$
DECLARE
    v_role TEXT;
    v_perms JSONB;
BEGIN
    IF check_user_id IS NULL THEN
        RETURN FALSE;
    END IF;

    IF NOT public.is_verified_staff(check_user_id) THEN
        RETURN FALSE;
    END IF;

    SELECT role, permissions
    INTO v_role, v_perms
    FROM public.staff_roles
    WHERE user_id = check_user_id;

    IF v_role IS NULL THEN
        RETURN FALSE;
    END IF;

    IF v_role IN ('SUPER_ADMIN', 'ADMIN', 'CONTENT_REVIEWER', 'MODERATOR', 'STAFF') THEN
        RETURN TRUE;
    END IF;

    IF v_perms IS NOT NULL AND (
        v_perms ? 'ALL'
        OR v_perms ? 'can_manage_content'
        OR v_perms ? 'can_classify_questions'
    ) THEN
        RETURN TRUE;
    END IF;

    RETURN FALSE;
END;
$$;

-- 4. Atomic Transactional Manual Question Classification RPC
-- Strictly records STAFF_CLASSIFIED with source MANUAL_STAFF and verified_at = NULL.
-- Never verifies the question or changes answer keys / verification verdicts.
CREATE OR REPLACE FUNCTION public.staff_classify_question_manual(
    p_question_id TEXT,
    p_exam_id TEXT,
    p_taxonomy_id TEXT,
    p_discipline_id TEXT DEFAULT NULL,
    p_source_paper_id TEXT DEFAULT NULL,
    p_subject_id TEXT DEFAULT NULL,
    p_subject_name TEXT DEFAULT NULL,
    p_topic_id TEXT DEFAULT NULL,
    p_topic_name TEXT DEFAULT NULL,
    p_subtopic_id TEXT DEFAULT NULL,
    p_subtopic_name TEXT DEFAULT NULL,
    p_correction_reason TEXT DEFAULT NULL,
    p_expected_updated_at TIMESTAMPTZ DEFAULT NULL,
    p_client_request_id TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth, pg_temp
AS $$
DECLARE
    v_staff_id UUID;
    v_now TIMESTAMPTZ := now();
    v_clean_q_id TEXT := NULLIF(btrim(COALESCE(p_question_id, '')), '');
    v_clean_exam_id TEXT := NULLIF(btrim(COALESCE(p_exam_id, '')), '');
    v_clean_taxonomy_id TEXT := NULLIF(btrim(COALESCE(p_taxonomy_id, '')), '');
    v_clean_discipline_id TEXT := NULLIF(btrim(COALESCE(p_discipline_id, '')), '');
    v_clean_paper_id TEXT := COALESCE(NULLIF(btrim(COALESCE(p_source_paper_id, '')), ''), 'manual_staff_entry');
    v_clean_subject_id TEXT := NULLIF(btrim(COALESCE(p_subject_id, '')), '');
    v_clean_subject_name TEXT := COALESCE(NULLIF(btrim(COALESCE(p_subject_name, '')), ''), v_clean_subject_id);
    v_clean_topic_id TEXT := NULLIF(btrim(COALESCE(p_topic_id, '')), '');
    v_clean_topic_name TEXT := NULLIF(btrim(COALESCE(p_topic_name, '')), '');
    v_clean_subtopic_id TEXT := NULLIF(btrim(COALESCE(p_subtopic_id, '')), '');
    v_clean_subtopic_name TEXT := NULLIF(btrim(COALESCE(p_subtopic_name, '')), '');
    v_clean_reason TEXT := NULLIF(btrim(COALESCE(p_correction_reason, '')), '');
    v_clean_request_id TEXT := NULLIF(btrim(COALESCE(p_client_request_id, '')), '');
    v_existing public.question_topic_classifications%ROWTYPE;
    v_has_existing BOOLEAN := FALSE;
    v_existing_audit RECORD;
    v_previous_status TEXT := 'UNCLASSIFIED';
    v_previous_exam_id TEXT := NULL;
    v_previous_topic_id TEXT := NULL;
    v_previous_subtopic_id TEXT := NULL;
    v_audit_id UUID;
    v_has_syllabus_nodes BOOLEAN := FALSE;
    v_topic_valid BOOLEAN := FALSE;
    v_subtopic_valid BOOLEAN := FALSE;
BEGIN
    -- 1. Authoritative server-side staff classification permission verification
    v_staff_id := auth.uid();
    IF v_staff_id IS NULL OR NOT public.can_staff_classify_questions(v_staff_id) THEN
        RAISE EXCEPTION 'FORBIDDEN: Authorized staff classification permissions required'
            USING ERRCODE = '42501';
    END IF;

    -- 2. Strict input & canonical taxonomy ID validation
    IF v_clean_q_id IS NULL OR char_length(v_clean_q_id) < 2 OR char_length(v_clean_q_id) > 160 THEN
        RAISE EXCEPTION 'INVALID_PARAMETER: p_question_id is required (2..160 chars)' USING ERRCODE = '22023';
    END IF;
    IF v_clean_exam_id IS NULL OR char_length(v_clean_exam_id) > 64 THEN
        RAISE EXCEPTION 'INVALID_PARAMETER: p_exam_id is required' USING ERRCODE = '22023';
    END IF;
    IF v_clean_subject_id IS NULL OR char_length(v_clean_subject_id) > 128 THEN
        RAISE EXCEPTION 'INVALID_PARAMETER: p_subject_id is required' USING ERRCODE = '22023';
    END IF;
    IF v_clean_topic_id IS NULL
       OR lower(v_clean_topic_id) IN ('uncategorized', 'unclassified')
       OR char_length(v_clean_topic_id) > 160 THEN
        RAISE EXCEPTION 'INVALID_PARAMETER: A valid canonical p_topic_id is required' USING ERRCODE = '22023';
    END IF;
    IF v_clean_topic_name IS NULL THEN
        v_clean_topic_name := v_clean_topic_id;
    END IF;
    IF v_clean_reason IS NOT NULL AND char_length(v_clean_reason) > 2000 THEN
        RAISE EXCEPTION 'INVALID_PARAMETER: p_correction_reason exceeds 2000 characters' USING ERRCODE = '22023';
    END IF;
    IF v_clean_request_id IS NOT NULL AND char_length(v_clean_request_id) > 128 THEN
        RAISE EXCEPTION 'INVALID_PARAMETER: p_client_request_id exceeds 128 characters' USING ERRCODE = '22023';
    END IF;

    -- When exam_syllabus_nodes is populated for the target taxonomy, validate hierarchy in DB
    IF to_regclass('public.exam_syllabus_nodes') IS NOT NULL THEN
        SELECT EXISTS (
            SELECT 1 FROM public.exam_syllabus_nodes n
            WHERE n.is_active = true
              AND n.exam_id IN (v_clean_exam_id, COALESCE(v_clean_taxonomy_id, v_clean_exam_id))
        ) INTO v_has_syllabus_nodes;

        IF v_has_syllabus_nodes THEN
            SELECT EXISTS (
                SELECT 1 FROM public.exam_syllabus_nodes n
                WHERE n.is_active = true
                  AND n.exam_id IN (v_clean_exam_id, COALESCE(v_clean_taxonomy_id, v_clean_exam_id))
                  AND n.node_type = 'TOPIC'
                  AND (n.id = v_clean_topic_id OR n.id LIKE '%:' || v_clean_topic_id)
                  AND (n.section_id = v_clean_subject_id OR n.parent_node_id IS NULL OR n.parent_node_id LIKE '%' || v_clean_subject_id || '%')
            ) INTO v_topic_valid;

            IF NOT v_topic_valid THEN
                RAISE EXCEPTION 'INVALID_TAXONOMY_MAPPING: Topic "%" does not belong to subject "%" in examination "%"',
                    v_clean_topic_id, v_clean_subject_id, COALESCE(v_clean_taxonomy_id, v_clean_exam_id)
                    USING ERRCODE = '22023';
            END IF;

            IF v_clean_subtopic_id IS NOT NULL AND EXISTS (
                SELECT 1 FROM public.exam_syllabus_nodes n
                WHERE n.is_active = true
                  AND n.exam_id IN (v_clean_exam_id, COALESCE(v_clean_taxonomy_id, v_clean_exam_id))
                  AND n.node_type = 'SUBTOPIC'
            ) THEN
                SELECT EXISTS (
                    SELECT 1 FROM public.exam_syllabus_nodes n
                    WHERE n.is_active = true
                      AND n.exam_id IN (v_clean_exam_id, COALESCE(v_clean_taxonomy_id, v_clean_exam_id))
                      AND n.node_type = 'SUBTOPIC'
                      AND (n.id = v_clean_subtopic_id OR n.id LIKE '%:' || v_clean_subtopic_id)
                      AND (n.parent_node_id = v_clean_topic_id OR n.parent_node_id LIKE '%' || v_clean_topic_id)
                ) INTO v_subtopic_valid;

                IF NOT v_subtopic_valid THEN
                    RAISE EXCEPTION 'INVALID_TAXONOMY_MAPPING: Subtopic "%" does not belong to topic "%"',
                        v_clean_subtopic_id, v_clean_topic_id
                        USING ERRCODE = '22023';
                END IF;
            END IF;
        END IF;
    END IF;

    -- 3. Idempotent retry check
    IF v_clean_request_id IS NOT NULL THEN
        SELECT a.id, a.question_id
        INTO v_existing_audit
        FROM public.question_classification_audit_log a
        WHERE a.reviewed_by = v_staff_id
          AND a.client_request_id = v_clean_request_id
        LIMIT 1;

        IF FOUND THEN
            IF v_existing_audit.question_id <> v_clean_q_id THEN
                RAISE EXCEPTION 'CONFLICT: client_request_id already used for a different question'
                    USING ERRCODE = '23505';
            END IF;

            SELECT * INTO v_existing
            FROM public.question_topic_classifications
            WHERE question_id = v_clean_q_id;

            RETURN jsonb_build_object(
                'question_id', v_existing.question_id,
                'classification_status', v_existing.classification_status,
                'classification_source', v_existing.classification_source,
                'reviewed_by', v_existing.reviewed_by,
                'verified_at', v_existing.verified_at,
                'updated_at', v_existing.updated_at,
                'audit_id', v_existing_audit.id,
                'deduplicated', true
            );
        END IF;
    END IF;

    -- 4. Row lock & optimistic concurrency guard
    SELECT *
    INTO v_existing
    FROM public.question_topic_classifications
    WHERE question_id = v_clean_q_id
    FOR UPDATE;

    v_has_existing := FOUND;
    IF v_has_existing THEN
        v_previous_status := v_existing.classification_status;
        v_previous_exam_id := v_existing.exam_id;
        v_previous_topic_id := v_existing.topic_id;
        v_previous_subtopic_id := v_existing.subtopic_id;

        IF p_expected_updated_at IS NOT NULL AND v_existing.updated_at > p_expected_updated_at THEN
            RAISE EXCEPTION 'STALE_WRITE_CONFLICT: Classification was updated more recently by another staff member'
                USING ERRCODE = 'P0001';
        END IF;
    END IF;

    -- 5. Upsert canonical topic classification WITHOUT verifying the question (verified_at MUST be NULL)
    INSERT INTO public.question_topic_classifications (
        question_id,
        exam_id,
        discipline_id,
        taxonomy_id,
        source_paper_id,
        subject_id,
        subject_name,
        topic_id,
        topic_name,
        subtopic_id,
        subtopic_name,
        classification_status,
        classification_source,
        confidence,
        reviewed_by,
        review_notes,
        verified_at,
        created_at,
        updated_at
    ) VALUES (
        v_clean_q_id,
        v_clean_exam_id,
        v_clean_discipline_id,
        COALESCE(v_clean_taxonomy_id, v_clean_exam_id),
        v_clean_paper_id,
        v_clean_subject_id,
        v_clean_subject_name,
        v_clean_topic_id,
        v_clean_topic_name,
        v_clean_subtopic_id,
        v_clean_subtopic_name,
        'STAFF_CLASSIFIED',
        'MANUAL_STAFF',
        1.00,
        v_staff_id,
        v_clean_reason,
        NULL,
        v_now,
        v_now
    )
    ON CONFLICT (question_id) DO UPDATE SET
        exam_id = EXCLUDED.exam_id,
        discipline_id = EXCLUDED.discipline_id,
        taxonomy_id = EXCLUDED.taxonomy_id,
        source_paper_id = EXCLUDED.source_paper_id,
        subject_id = EXCLUDED.subject_id,
        subject_name = EXCLUDED.subject_name,
        topic_id = EXCLUDED.topic_id,
        topic_name = EXCLUDED.topic_name,
        subtopic_id = EXCLUDED.subtopic_id,
        subtopic_name = EXCLUDED.subtopic_name,
        classification_status = 'STAFF_CLASSIFIED',
        classification_source = 'MANUAL_STAFF',
        confidence = 1.00,
        reviewed_by = v_staff_id,
        review_notes = EXCLUDED.review_notes,
        verified_at = NULL,
        updated_at = v_now;

    -- 6. Immutable append-only audit entry
    INSERT INTO public.question_classification_audit_log (
        question_id,
        exam_id,
        previous_exam_id,
        new_exam_id,
        source_paper_id,
        subject_id,
        topic_id,
        topic_name,
        previous_topic_id,
        subtopic_id,
        subtopic_name,
        previous_subtopic_id,
        previous_status,
        new_status,
        classification_source,
        correction_reason,
        review_notes,
        reviewed_by,
        reviewed_at,
        client_request_id
    ) VALUES (
        v_clean_q_id,
        v_clean_exam_id,
        v_previous_exam_id,
        v_clean_exam_id,
        v_clean_paper_id,
        v_clean_subject_id,
        v_clean_topic_id,
        v_clean_topic_name,
        v_previous_topic_id,
        v_clean_subtopic_id,
        v_clean_subtopic_name,
        v_previous_subtopic_id,
        v_previous_status,
        'STAFF_CLASSIFIED',
        'MANUAL_STAFF',
        v_clean_reason,
        v_clean_reason,
        v_staff_id,
        v_now,
        v_clean_request_id
    )
    RETURNING id INTO v_audit_id;

    RETURN jsonb_build_object(
        'question_id', v_clean_q_id,
        'exam_id', v_clean_exam_id,
        'discipline_id', v_clean_discipline_id,
        'taxonomy_id', COALESCE(v_clean_taxonomy_id, v_clean_exam_id),
        'subject_id', v_clean_subject_id,
        'topic_id', v_clean_topic_id,
        'subtopic_id', v_clean_subtopic_id,
        'classification_status', 'STAFF_CLASSIFIED',
        'classification_source', 'MANUAL_STAFF',
        'reviewed_by', v_staff_id,
        'verified_at', NULL,
        'updated_at', v_now,
        'audit_id', v_audit_id,
        'deduplicated', false
    );
END;
$$;

-- 5. Update public classification projection RPC to expose STAFF_CLASSIFIED & PROVISIONAL_RULE mappings
DROP FUNCTION IF EXISTS public.get_public_topic_classifications(TEXT, INT, INT);
CREATE OR REPLACE FUNCTION public.get_public_topic_classifications(
    p_exam_id TEXT DEFAULT NULL,
    p_limit INT DEFAULT 1000,
    p_offset INT DEFAULT 0
)
RETURNS TABLE (
    question_id TEXT,
    exam_id TEXT,
    discipline_id TEXT,
    taxonomy_id TEXT,
    source_paper_id TEXT,
    subject_id TEXT,
    subject_name TEXT,
    topic_id TEXT,
    topic_name TEXT,
    subtopic_id TEXT,
    subtopic_name TEXT,
    classification_status TEXT,
    classification_source TEXT,
    confidence NUMERIC(3, 2),
    verified_at TIMESTAMPTZ,
    updated_at TIMESTAMPTZ
)
LANGUAGE sql
SECURITY DEFINER
STABLE
SET search_path = public, pg_temp
AS $$
    SELECT
        q.question_id,
        q.exam_id,
        q.discipline_id,
        q.taxonomy_id,
        q.source_paper_id,
        q.subject_id,
        q.subject_name,
        CASE
            WHEN q.classification_status IN ('VERIFIED', 'STAFF_CLASSIFIED', 'PROVISIONAL_RULE') THEN q.topic_id
            ELSE NULL
        END AS topic_id,
        CASE
            WHEN q.classification_status IN ('VERIFIED', 'STAFF_CLASSIFIED', 'PROVISIONAL_RULE') THEN q.topic_name
            ELSE NULL
        END AS topic_name,
        CASE
            WHEN q.classification_status IN ('VERIFIED', 'STAFF_CLASSIFIED', 'PROVISIONAL_RULE') THEN q.subtopic_id
            ELSE NULL
        END AS subtopic_id,
        CASE
            WHEN q.classification_status IN ('VERIFIED', 'STAFF_CLASSIFIED', 'PROVISIONAL_RULE') THEN q.subtopic_name
            ELSE NULL
        END AS subtopic_name,
        q.classification_status,
        q.classification_source,
        q.confidence,
        q.verified_at,
        q.updated_at
    FROM public.question_topic_classifications q
    WHERE (
        p_exam_id IS NULL
        OR q.exam_id = p_exam_id
        OR q.taxonomy_id = p_exam_id
        OR (p_exam_id LIKE 'gate-%' AND q.exam_id = 'gate')
        OR (p_exam_id LIKE 'ssc-chsl-%' AND q.exam_id = 'ssc-chsl')
    )
      AND q.classification_source IN ('STAFF', 'OFFICIAL', 'MANUAL_STAFF', 'MANUAL')
      AND q.classification_status IN (
          'VERIFIED',
          'STAFF_CLASSIFIED',
          'PROVISIONAL_RULE',
          'REJECTED',
          'PENDING_REVIEW',
          'REVIEW_REQUIRED'
      )
    ORDER BY q.question_id ASC
    LIMIT LEAST(GREATEST(COALESCE(p_limit, 1000), 1), 1000)
    OFFSET GREATEST(COALESCE(p_offset, 0), 0);
$$;

-- 6. Least-Privilege Function Grants
REVOKE ALL ON FUNCTION public.set_topic_practice_updated_at() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.prevent_classification_audit_mutation() FROM PUBLIC, anon, authenticated;

REVOKE ALL ON FUNCTION public.is_verified_staff(UUID) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_verified_staff(UUID) TO authenticated;

REVOKE ALL ON FUNCTION public.can_staff_classify_questions(UUID) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.can_staff_classify_questions(UUID) TO authenticated;

REVOKE ALL ON FUNCTION public.staff_classify_question_manual(
    TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TIMESTAMPTZ, TEXT
) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.staff_classify_question_manual(
    TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TIMESTAMPTZ, TEXT
) TO authenticated;

REVOKE ALL ON FUNCTION public.get_public_topic_classifications(TEXT, INT, INT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_public_topic_classifications(TEXT, INT, INT) TO anon, authenticated;

-- 7. Immediately refresh PostgREST schema cache so RPC is callable without manual restart
NOTIFY pgrst, 'reload schema';
