-- ====================================================================
-- MOCK.AI — SUPABASE AUTH & PROFILES TRIGGER FIX
-- Run this script in the Supabase Dashboard -> SQL Editor -> Run
-- ====================================================================

-- 1. Ensure the user_role ENUM type exists
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'user_role') THEN
    CREATE TYPE public.user_role AS ENUM ('TEACHER', 'STUDENT', 'LEARNER');
  END IF;
END $$;

-- 2. Ensure public.profiles table exists with proper schema
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL DEFAULT '',
  email TEXT NOT NULL DEFAULT '',
  phone_number TEXT DEFAULT '',
  role public.user_role NOT NULL DEFAULT 'LEARNER'::public.user_role,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_profiles_phone 
  ON public.profiles(phone_number) 
  WHERE phone_number IS NOT NULL AND phone_number != '';

-- 3. Enable RLS on profiles and configure policies
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- Drop obsolete or conflicting policies
DROP POLICY IF EXISTS "Profiles are viewable by authenticated users" ON public.profiles;
DROP POLICY IF EXISTS "Users can update their own profile" ON public.profiles;
DROP POLICY IF EXISTS "Users can insert their own profile" ON public.profiles;
DROP POLICY IF EXISTS "Enable insert for authenticated users and triggers" ON public.profiles;
DROP POLICY IF EXISTS "Allow profile creation" ON public.profiles;

-- Allow authenticated users to view their own profile (or staff for moderation)
CREATE POLICY "Profiles are viewable by owner or staff"
  ON public.profiles FOR SELECT
  TO authenticated
  USING (auth.uid() = id OR public.check_is_staff(auth.uid()));

-- Allow profile creation strictly for own authenticated UID or service_role triggers
CREATE POLICY "Allow profile creation"
  ON public.profiles FOR INSERT
  TO authenticated, service_role
  WITH CHECK (
    auth.uid() = id
    OR current_setting('request.jwt.claim.role', true) = 'service_role'
  );

-- Allow users to update only their own profile (role escalation blocked by trigger below)
CREATE POLICY "Users can update their own profile"
  ON public.profiles FOR UPDATE
  TO authenticated
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

CREATE OR REPLACE FUNCTION public.protect_profile_role_on_self_update()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth, pg_temp
AS $$
BEGIN
  IF NEW.role IS DISTINCT FROM OLD.role
     AND current_setting('request.jwt.claim.role', true) <> 'service_role'
     AND NOT public.check_is_staff(auth.uid(), ARRAY['ADMIN', 'SUPER_ADMIN']) THEN
    NEW.role := OLD.role;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_protect_profile_role ON public.profiles;
CREATE TRIGGER trg_protect_profile_role
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.protect_profile_role_on_self_update();

-- Boolean-only phone uniqueness check (avoids exposing public.profiles rows via SELECT)
CREATE OR REPLACE FUNCTION public.check_phone_exists(p_phone TEXT)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_clean TEXT;
BEGIN
  v_clean := regexp_replace(COALESCE(p_phone, ''), '\s+', '', 'g');
  IF v_clean = '' THEN
    RETURN FALSE;
  END IF;
  RETURN EXISTS (
    SELECT 1 FROM public.profiles
    WHERE regexp_replace(COALESCE(phone_number, ''), '\s+', '', 'g') = v_clean
  );
END;
$$;

REVOKE ALL ON FUNCTION public.check_phone_exists(TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.check_phone_exists(TEXT) TO anon, authenticated, service_role;

-- 4. Create resilient handle_new_user function
-- Uses SECURITY DEFINER with explicit search_path and exception fallback
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth, pg_temp
AS $$
DECLARE
  v_role public.user_role;
  v_name TEXT;
BEGIN
  -- Safely extract and cast the role
  BEGIN
    v_role := (NEW.raw_user_meta_data->>'role')::public.user_role;
  EXCEPTION WHEN OTHERS THEN
    v_role := 'LEARNER'::public.user_role;
  END;

  -- Safely extract full name
  v_name := COALESCE(
    NULLIF(NEW.raw_user_meta_data->>'full_name', ''),
    split_part(COALESCE(NEW.email, 'Scholar'), '@', 1),
    'Scholar'
  );

  -- Upsert into public.profiles
  INSERT INTO public.profiles (
    id,
    full_name,
    email,
    phone_number,
    role,
    created_at,
    updated_at
  )
  VALUES (
    NEW.id,
    v_name,
    COALESCE(NEW.email, ''),
    COALESCE(NEW.raw_user_meta_data->>'phone', ''),
    COALESCE(v_role, 'LEARNER'::public.user_role),
    timezone('utc'::text, now()),
    timezone('utc'::text, now())
  )
  ON CONFLICT (id) DO UPDATE SET
    full_name = EXCLUDED.full_name,
    email = EXCLUDED.email,
    phone_number = EXCLUDED.phone_number,
    role = EXCLUDED.role,
    updated_at = timezone('utc'::text, now());

  RETURN NEW;
EXCEPTION WHEN OTHERS THEN
  -- Critical safeguard: Even if profile creation encounters an error,
  -- never abort user registration in auth.users
  RAISE WARNING 'handle_new_user error for %: %', NEW.id, SQLERRM;
  RETURN NEW;
END;
$$;

-- 5. Bind trigger to auth.users
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();
