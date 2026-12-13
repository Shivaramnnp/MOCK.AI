-- ==============================================================================
-- MOCK.AI — SUPABASE PROJECT 1: COMMUNITY & FEEDBACK HUB SCHEMA
-- Purpose: Authoritative persistence for paper requests, question reports,
--          bug reports, feature requests, discussions, comments, and moderation.
--
-- IMPORTANT:
--   Run this in Supabase Project 1 Dashboard → SQL Editor → Run
--   This script is idempotent. Safe to run multiple times.
-- ==============================================================================

-- 1. Ensure required extensions exist
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 2. Create community_posts table
CREATE TABLE IF NOT EXISTS public.community_posts (
    id TEXT PRIMARY KEY DEFAULT ('post_' || gen_random_uuid()),
    type TEXT NOT NULL CHECK (type IN ('PAPER_REQUEST', 'QUESTION_REPORT', 'BUG_REPORT', 'FEATURE_REQUEST', 'DISCUSSION')),
    title TEXT NOT NULL,
    description TEXT NOT NULL,
    author_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    author_name TEXT NOT NULL DEFAULT 'Scholar',
    author_role TEXT NOT NULL DEFAULT 'STUDENT',
    status TEXT NOT NULL DEFAULT 'OPEN'
        CHECK (status IN ('OPEN', 'INVESTIGATING', 'IN_PROGRESS', 'RESOLVED', 'REJECTED', 'DUPLICATE', 'NEEDS_INFORMATION')),
    priority TEXT NOT NULL DEFAULT 'NORMAL'
        CHECK (priority IN ('LOW', 'NORMAL', 'HIGH', 'CRITICAL')),
    support_count INT NOT NULL DEFAULT 0,
    comment_count INT NOT NULL DEFAULT 0,
    metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
    duplicate_of_id TEXT REFERENCES public.community_posts(id) ON DELETE SET NULL,
    resolution_notes TEXT,
    resolved_by_name TEXT,
    resolved_at TIMESTAMPTZ,
    is_pinned BOOLEAN NOT NULL DEFAULT false,
    is_hidden BOOLEAN NOT NULL DEFAULT false,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 3. Create community_comments table (Threaded replies)
CREATE TABLE IF NOT EXISTS public.community_comments (
    id TEXT PRIMARY KEY DEFAULT ('comment_' || gen_random_uuid()),
    post_id TEXT NOT NULL REFERENCES public.community_posts(id) ON DELETE CASCADE,
    parent_comment_id TEXT REFERENCES public.community_comments(id) ON DELETE CASCADE,
    author_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    author_name TEXT NOT NULL DEFAULT 'Scholar',
    author_role TEXT NOT NULL DEFAULT 'STUDENT',
    is_official_response BOOLEAN NOT NULL DEFAULT false,
    content TEXT NOT NULL,
    is_hidden BOOLEAN NOT NULL DEFAULT false,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 4. Create community_supports table (Prevent duplicate supports)
CREATE TABLE IF NOT EXISTS public.community_supports (
    id TEXT PRIMARY KEY DEFAULT ('sup_' || gen_random_uuid()),
    post_id TEXT NOT NULL REFERENCES public.community_posts(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT uq_community_supports_post_user UNIQUE (post_id, user_id)
);

-- 5. Create community_reports table (Content moderation)
CREATE TABLE IF NOT EXISTS public.community_reports (
    id TEXT PRIMARY KEY DEFAULT ('rep_' || gen_random_uuid()),
    target_type TEXT NOT NULL CHECK (target_type IN ('POST', 'COMMENT')),
    target_id TEXT NOT NULL,
    reporter_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    reason TEXT NOT NULL CHECK (reason IN ('SPAM', 'ABUSE', 'INAPPROPRIATE', 'SCAM', 'INCORRECT', 'OTHER')),
    details TEXT NOT NULL DEFAULT '',
    status TEXT NOT NULL DEFAULT 'PENDING'
        CHECK (status IN ('PENDING', 'REVIEWED', 'DISMISSED', 'ACTIONED')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 6. Indexes for Performance & Scale
CREATE INDEX IF NOT EXISTS idx_comm_posts_type ON public.community_posts(type);
CREATE INDEX IF NOT EXISTS idx_comm_posts_status ON public.community_posts(status);
CREATE INDEX IF NOT EXISTS idx_comm_posts_created ON public.community_posts(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_comm_posts_author ON public.community_posts(author_id);
CREATE INDEX IF NOT EXISTS idx_comm_posts_support_count ON public.community_posts(support_count DESC);
CREATE INDEX IF NOT EXISTS idx_comm_posts_metadata ON public.community_posts USING GIN (metadata);

CREATE INDEX IF NOT EXISTS idx_comm_comments_post_id ON public.community_comments(post_id);
CREATE INDEX IF NOT EXISTS idx_comm_comments_parent ON public.community_comments(parent_comment_id);
CREATE INDEX IF NOT EXISTS idx_comm_supports_post ON public.community_supports(post_id);
CREATE INDEX IF NOT EXISTS idx_comm_reports_target ON public.community_reports(target_type, target_id);

-- 7. Trigger to maintain comment_count automatically
CREATE OR REPLACE FUNCTION public.sync_community_comment_count()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
    IF TG_OP = 'INSERT' THEN
        UPDATE public.community_posts
        SET comment_count = comment_count + 1, updated_at = now()
        WHERE id = NEW.post_id;
        RETURN NEW;
    ELSIF TG_OP = 'DELETE' THEN
        UPDATE public.community_posts
        SET comment_count = GREATEST(0, comment_count - 1), updated_at = now()
        WHERE id = OLD.post_id;
        RETURN OLD;
    END IF;
    RETURN NULL;
END;
$$;

DROP TRIGGER IF EXISTS trg_sync_community_comment_count ON public.community_comments;
CREATE TRIGGER trg_sync_community_comment_count
    AFTER INSERT OR DELETE ON public.community_comments
    FOR EACH ROW EXECUTE FUNCTION public.sync_community_comment_count();

-- 8. RPC: Atomic Support Toggle with Count Synchronization (strict caller identity)
CREATE OR REPLACE FUNCTION public.toggle_community_post_support(p_post_id TEXT, p_user_id UUID DEFAULT NULL)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth, pg_temp
AS $$
DECLARE
    v_caller_id UUID;
    v_exists BOOLEAN;
    v_new_count INT;
    v_is_supported BOOLEAN;
BEGIN
    v_caller_id := COALESCE(
        auth.uid(),
        CASE WHEN current_setting('request.jwt.claim.role', true) = 'service_role' THEN p_user_id ELSE NULL END
    );

    IF v_caller_id IS NULL THEN
        RAISE EXCEPTION '401: Unauthorized - Authenticated session required to toggle post support';
    END IF;

    IF auth.uid() IS NOT NULL AND p_user_id IS NOT NULL AND p_user_id IS DISTINCT FROM auth.uid() THEN
        RAISE EXCEPTION '403: Forbidden - Cannot toggle support on behalf of another user';
    END IF;

    SELECT EXISTS (
        SELECT 1 FROM public.community_supports
        WHERE post_id = p_post_id AND user_id = v_caller_id
    ) INTO v_exists;

    IF v_exists THEN
        DELETE FROM public.community_supports
        WHERE post_id = p_post_id AND user_id = v_caller_id;

        UPDATE public.community_posts
        SET support_count = GREATEST(0, support_count - 1)
        WHERE id = p_post_id
        RETURNING support_count INTO v_new_count;

        v_is_supported := false;
    ELSE
        INSERT INTO public.community_supports (post_id, user_id)
        VALUES (p_post_id, v_caller_id);

        UPDATE public.community_posts
        SET support_count = support_count + 1
        WHERE id = p_post_id
        RETURNING support_count INTO v_new_count;

        v_is_supported := true;
    END IF;

    RETURN jsonb_build_object(
        'postId', p_post_id,
        'supported', v_is_supported,
        'supportCount', COALESCE(v_new_count, 0)
    );
END;
$$;

REVOKE ALL ON FUNCTION public.toggle_community_post_support(TEXT, UUID) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.toggle_community_post_support(TEXT, UUID) TO authenticated, service_role;

-- 9. Enable Row Level Security (RLS)
ALTER TABLE public.community_posts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.community_comments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.community_supports ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.community_reports ENABLE ROW LEVEL SECURITY;

-- 10. RLS Policies
-- Community Posts:
-- Anyone (including anon) can view non-hidden posts; verified staff can also inspect hidden posts
DROP POLICY IF EXISTS "Public view non-hidden community posts" ON public.community_posts;
CREATE POLICY "Public view non-hidden community posts"
    ON public.community_posts FOR SELECT
    USING (is_hidden = false OR public.check_is_staff(auth.uid()));

-- Authenticated unrestricted users can create community posts (with non-privileged defaults)
DROP POLICY IF EXISTS "Authenticated users create community posts" ON public.community_posts;
CREATE POLICY "Authenticated users create community posts"
    ON public.community_posts FOR INSERT
    TO authenticated
    WITH CHECK (
        auth.uid() = author_id
        AND author_role <> 'STAFF'
        AND status = 'OPEN'
        AND is_pinned = false
        AND is_hidden = false
        AND support_count = 0
        AND comment_count = 0
        AND NOT EXISTS (
            SELECT 1 FROM public.community_user_restrictions r
            WHERE r.user_id = auth.uid()
              AND r.status IN ('POSTING_RESTRICTED', 'SUSPENDED', 'BANNED')
              AND (r.expires_at IS NULL OR r.expires_at > NOW())
        )
    );

-- Protect moderation/counter fields when an author edits their own post directly
CREATE OR REPLACE FUNCTION public.guard_community_post_fields()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth, pg_temp
AS $$
BEGIN
    IF public.is_service_role_caller() OR public.check_is_staff(auth.uid()) THEN
        RETURN NEW;
    END IF;

    IF TG_OP = 'INSERT' THEN
        IF NEW.author_role = 'STAFF' THEN
            NEW.author_role := 'STUDENT';
        END IF;
        NEW.status := 'OPEN';
        NEW.priority := 'NORMAL';
        NEW.support_count := 0;
        NEW.comment_count := 0;
        NEW.duplicate_of_id := NULL;
        NEW.resolution_notes := NULL;
        NEW.resolved_by_name := NULL;
        NEW.resolved_at := NULL;
        NEW.is_pinned := false;
        NEW.is_hidden := false;
        RETURN NEW;
    END IF;

    IF TG_OP = 'UPDATE' THEN
        NEW.author_id := OLD.author_id;
        NEW.author_role := OLD.author_role;
        NEW.status := OLD.status;
        NEW.priority := OLD.priority;
        NEW.support_count := OLD.support_count;
        NEW.comment_count := OLD.comment_count;
        NEW.duplicate_of_id := OLD.duplicate_of_id;
        NEW.resolution_notes := OLD.resolution_notes;
        NEW.resolved_by_name := OLD.resolved_by_name;
        NEW.resolved_at := OLD.resolved_at;
        NEW.is_pinned := OLD.is_pinned;
        NEW.is_hidden := OLD.is_hidden;
        RETURN NEW;
    END IF;

    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_guard_community_post_fields ON public.community_posts;
CREATE TRIGGER trg_guard_community_post_fields
    BEFORE INSERT OR UPDATE ON public.community_posts
    FOR EACH ROW EXECUTE FUNCTION public.guard_community_post_fields();

-- Authors can update their own posts
DROP POLICY IF EXISTS "Authors update own community posts" ON public.community_posts;
CREATE POLICY "Authors update own community posts"
    ON public.community_posts FOR UPDATE
    TO authenticated
    USING (auth.uid() = author_id)
    WITH CHECK (auth.uid() = author_id);

-- Authors can delete their own posts
DROP POLICY IF EXISTS "Authors delete own community posts" ON public.community_posts;
CREATE POLICY "Authors delete own community posts"
    ON public.community_posts FOR DELETE
    TO authenticated
    USING (auth.uid() = author_id);

-- Community Comments:
-- Anyone can read non-hidden comments; verified staff can inspect hidden comments
DROP POLICY IF EXISTS "Public view non-hidden comments" ON public.community_comments;
CREATE POLICY "Public view non-hidden comments"
    ON public.community_comments FOR SELECT
    USING (is_hidden = false OR public.check_is_staff(auth.uid()));

-- Authenticated unrestricted users can post non-official comments
DROP POLICY IF EXISTS "Authenticated users post comments" ON public.community_comments;
CREATE POLICY "Authenticated users post comments"
    ON public.community_comments FOR INSERT
    TO authenticated
    WITH CHECK (
        auth.uid() = author_id
        AND is_official_response = false
        AND author_role <> 'STAFF'
        AND is_hidden = false
        AND NOT EXISTS (
            SELECT 1 FROM public.community_user_restrictions r
            WHERE r.user_id = auth.uid()
              AND r.status IN ('POSTING_RESTRICTED', 'SUSPENDED', 'BANNED')
              AND (r.expires_at IS NULL OR r.expires_at > NOW())
        )
    );

-- Authors can edit/delete own non-official comments
DROP POLICY IF EXISTS "Authors update own comments" ON public.community_comments;
CREATE POLICY "Authors update own comments"
    ON public.community_comments FOR UPDATE
    TO authenticated
    USING (auth.uid() = author_id)
    WITH CHECK (auth.uid() = author_id AND is_official_response = false AND author_role <> 'STAFF');

-- Community Supports:
-- Authenticated users can view their own supports
DROP POLICY IF EXISTS "Users view own supports" ON public.community_supports;
CREATE POLICY "Users view own supports"
    ON public.community_supports FOR SELECT
    TO authenticated
    USING (auth.uid() = user_id);

-- Authenticated users can insert supports
DROP POLICY IF EXISTS "Users insert own supports" ON public.community_supports;
CREATE POLICY "Users insert own supports"
    ON public.community_supports FOR INSERT
    TO authenticated
    WITH CHECK (auth.uid() = user_id);

-- Authenticated users can delete own supports
DROP POLICY IF EXISTS "Users delete own supports" ON public.community_supports;
CREATE POLICY "Users delete own supports"
    ON public.community_supports FOR DELETE
    TO authenticated
    USING (auth.uid() = user_id);

-- Community Reports:
-- Authenticated users can submit reports
DROP POLICY IF EXISTS "Users submit reports" ON public.community_reports;
CREATE POLICY "Users submit reports"
    ON public.community_reports FOR INSERT
    TO authenticated
    WITH CHECK (auth.uid() = reporter_id);

DROP POLICY IF EXISTS "Staff view community reports" ON public.community_reports;
CREATE POLICY "Staff view community reports"
    ON public.community_reports FOR SELECT
    TO authenticated
    USING (public.check_is_staff(auth.uid()));

DROP POLICY IF EXISTS "Staff update community reports" ON public.community_reports;
CREATE POLICY "Staff update community reports"
    ON public.community_reports FOR UPDATE
    TO authenticated
    USING (public.check_is_staff(auth.uid()))
    WITH CHECK (public.check_is_staff(auth.uid()));

-- ==============================================================================
-- 10. Custom Exam, Edit Tracking & Author Avatar Fields for Community Posts
-- ==============================================================================
ALTER TABLE public.community_posts
    ADD COLUMN IF NOT EXISTS author_avatar_url TEXT,
    ADD COLUMN IF NOT EXISTS is_edited BOOLEAN NOT NULL DEFAULT false,
    ADD COLUMN IF NOT EXISTS edited_at TIMESTAMPTZ,
    ADD COLUMN IF NOT EXISTS custom_exam_name TEXT,
    ADD COLUMN IF NOT EXISTS custom_exam_normalized TEXT,
    ADD COLUMN IF NOT EXISTS custom_exam_authority TEXT,
    ADD COLUMN IF NOT EXISTS custom_year INT,
    ADD COLUMN IF NOT EXISTS custom_stage TEXT,
    ADD COLUMN IF NOT EXISTS custom_session TEXT;

CREATE INDEX IF NOT EXISTS idx_comm_posts_custom_exam_norm
    ON public.community_posts (custom_exam_normalized);

CREATE INDEX IF NOT EXISTS idx_comm_posts_custom_year
    ON public.community_posts (custom_year);

-- ==============================================================================
-- 11. Canonical Post Deletion Architecture (Hard Delete with Cascade)
-- ==============================================================================
-- Post deletion in Mock.AI is canonical HARD DELETION:
-- 1. Authorized post author or staff member issues DELETE on public.community_posts
--    targeting exact primary key `id = postId`.
-- 2. Foreign keys on community_comments and community_supports are configured
--    with ON DELETE CASCADE, automatically pruning all relational dependencies.
-- 3. duplicate_of_id self-reference uses ON DELETE SET NULL.
-- 4. RLS Policy "Authors delete own community posts" enforces auth.uid() = author_id.
-- ==============================================================================

-- 12. Realtime Publication Enablement for Community Posts Table
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_publication_tables 
        WHERE pubname = 'supabase_realtime' 
          AND schemaname = 'public' 
          AND tablename = 'community_posts'
    ) THEN
        ALTER PUBLICATION supabase_realtime ADD TABLE public.community_posts;
    END IF;
EXCEPTION
    WHEN OTHERS THEN
        NULL;
END $$;


