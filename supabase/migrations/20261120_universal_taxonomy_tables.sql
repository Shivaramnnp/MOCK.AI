-- ==============================================================================
-- MOCK.AI — UNIVERSAL EXAMINATION TOPIC TAXONOMY SCHEMA
-- Specification: UNIVERSAL-TAXONOMY-001
-- Safe, Idempotent DDL preserving existing practice history and staff tables.
-- ==============================================================================

-- 1. Canonical Concepts Registry (Master cross-examination knowledge graph)
CREATE TABLE IF NOT EXISTS public.canonical_concepts (
    id                  TEXT PRIMARY KEY CHECK (char_length(btrim(id)) BETWEEN 2 AND 128),
    canonical_name      TEXT NOT NULL CHECK (char_length(btrim(canonical_name)) BETWEEN 2 AND 255),
    domain              TEXT NOT NULL CHECK (char_length(btrim(domain)) BETWEEN 2 AND 128),
    description         TEXT,
    aliases             TEXT[] DEFAULT '{}',
    keywords            TEXT[] DEFAULT '{}',
    is_active           BOOLEAN NOT NULL DEFAULT true,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 2. Examination Syllabus Node Table (Syllabus views per exam)
CREATE TABLE IF NOT EXISTS public.exam_syllabus_nodes (
    id                  TEXT PRIMARY KEY CHECK (char_length(btrim(id)) BETWEEN 2 AND 160),
    exam_id             TEXT NOT NULL CHECK (char_length(btrim(exam_id)) BETWEEN 1 AND 64),
    syllabus_version    TEXT NOT NULL DEFAULT 'CURRENT',
    section_id          TEXT NOT NULL,
    section_name        TEXT NOT NULL,
    parent_node_id      TEXT REFERENCES public.exam_syllabus_nodes(id) ON DELETE RESTRICT,
    canonical_concept_id TEXT REFERENCES public.canonical_concepts(id) ON DELETE SET NULL,
    node_type           TEXT NOT NULL CHECK (node_type IN ('SECTION', 'SUBJECT', 'TOPIC', 'SUBTOPIC', 'CONCEPT')),
    display_name        TEXT NOT NULL,
    sno                 INT,
    display_order       INT NOT NULL DEFAULT 0,
    keywords            TEXT[] DEFAULT '{}',
    aliases             TEXT[] DEFAULT '{}',
    is_active           BOOLEAN NOT NULL DEFAULT true,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 3. Indexes for fast hierarchy & syllabus lookups
CREATE INDEX IF NOT EXISTS idx_syllabus_nodes_exam ON public.exam_syllabus_nodes(exam_id, syllabus_version);
CREATE INDEX IF NOT EXISTS idx_syllabus_nodes_section ON public.exam_syllabus_nodes(exam_id, section_id);
CREATE INDEX IF NOT EXISTS idx_syllabus_nodes_parent ON public.exam_syllabus_nodes(parent_node_id);
CREATE INDEX IF NOT EXISTS idx_syllabus_nodes_concept ON public.exam_syllabus_nodes(canonical_concept_id);

-- 4. Enable RLS
ALTER TABLE public.canonical_concepts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.exam_syllabus_nodes ENABLE ROW LEVEL SECURITY;

-- 4a. Public read access to verified active taxonomy nodes
DROP POLICY IF EXISTS "Public read canonical concepts" ON public.canonical_concepts;
CREATE POLICY "Public read canonical concepts"
    ON public.canonical_concepts FOR SELECT TO anon, authenticated
    USING (is_active = true);

DROP POLICY IF EXISTS "Public read exam syllabus nodes" ON public.exam_syllabus_nodes;
CREATE POLICY "Public read exam syllabus nodes"
    ON public.exam_syllabus_nodes FOR SELECT TO anon, authenticated
    USING (is_active = true);

-- 4b. Staff management policies (staff_roles check via public.is_verified_staff)
DROP POLICY IF EXISTS "Staff manage canonical concepts" ON public.canonical_concepts;
CREATE POLICY "Staff manage canonical concepts"
    ON public.canonical_concepts FOR ALL TO authenticated
    USING (public.is_verified_staff(auth.uid()))
    WITH CHECK (public.is_verified_staff(auth.uid()));

DROP POLICY IF EXISTS "Staff manage exam syllabus nodes" ON public.exam_syllabus_nodes;
CREATE POLICY "Staff manage exam syllabus nodes"
    ON public.exam_syllabus_nodes FOR ALL TO authenticated
    USING (public.is_verified_staff(auth.uid()))
    WITH CHECK (public.is_verified_staff(auth.uid()));

-- Permissions (Public read; staff writes remain gated by RLS policies above)
GRANT SELECT ON TABLE public.canonical_concepts TO anon, authenticated;
GRANT SELECT ON TABLE public.exam_syllabus_nodes TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON TABLE public.canonical_concepts TO authenticated;
GRANT INSERT, UPDATE, DELETE ON TABLE public.exam_syllabus_nodes TO authenticated;
