-- =============================================================================
-- Combat Cartel - Incremental Supabase Hardening for New Tables ONLY
-- =============================================================================
-- Targets ONLY the newly added tables ("Achievement" and "Testimonial").
-- Safe & idempotent: does NOT create or alter roles or passwords (do NOT rerun
-- supabase-hardening.sql on an already configured DB unless rotating app_runtime).
--
-- BEFORE RUNNING in Supabase SQL Editor:
--   Run `npx --prefix server prisma migrate deploy` using a temporary owner
--   DATABASE_URL so "Achievement" and "Testimonial" already exist.
-- =============================================================================

BEGIN;

DO $$
DECLARE
  tbl text;
  pol record;
  api_role text;
  new_tables text[] := ARRAY['Achievement', 'Testimonial'];
BEGIN
  FOREACH tbl IN ARRAY new_tables LOOP
    IF to_regclass(format('public.%I', tbl)) IS NOT NULL THEN
      -- 1. Enable Row Level Security
      EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY;', tbl);

      -- 2. Revoke all privileges from PUBLIC, anon, authenticated
      EXECUTE format('REVOKE ALL PRIVILEGES ON TABLE public.%I FROM PUBLIC;', tbl);
      FOREACH api_role IN ARRAY ARRAY['anon', 'authenticated'] LOOP
        IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = api_role) THEN
          EXECUTE format('REVOKE ALL PRIVILEGES ON TABLE public.%I FROM %I;', tbl, api_role);
          EXECUTE format('REVOKE TRUNCATE ON TABLE public.%I FROM %I;', tbl, api_role);
        END IF;
      END LOOP;

      -- Remove any policies targeting anon / authenticated / PUBLIC on this table
      FOR pol IN
        SELECT schemaname, tablename, policyname
        FROM pg_policies
        WHERE schemaname = 'public'
          AND tablename = tbl
          AND (roles && ARRAY['anon', 'authenticated', 'public']::name[])
      LOOP
        EXECUTE format('DROP POLICY IF EXISTS %I ON %I.%I;', pol.policyname, pol.schemaname, pol.tablename);
      END LOOP;

      -- 3. Grant least-privilege DML strictly to app_runtime (no TRUNCATE, no DDL)
      EXECUTE format('REVOKE ALL PRIVILEGES ON TABLE public.%I FROM app_runtime;', tbl);
      EXECUTE format('GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.%I TO app_runtime;', tbl);

      -- 4. Create app_runtime-only permissive RLS policy
      EXECUTE format('DROP POLICY IF EXISTS app_runtime_full_access ON public.%I;', tbl);
      EXECUTE format(
        'CREATE POLICY app_runtime_full_access ON public.%I FOR ALL TO app_runtime USING (true) WITH CHECK (true);',
        tbl
      );
    END IF;
  END LOOP;
END
$$;

COMMIT;

-- =============================================================================
-- Verification Queries (run after executing above and inspect outputs)
-- =============================================================================

-- V1: Confirm RLS is enabled on Achievement and Testimonial (both should show rls_enabled = true)
SELECT tablename, rowsecurity AS rls_enabled
FROM pg_tables
WHERE schemaname = 'public'
  AND tablename IN ('Achievement', 'Testimonial')
ORDER BY tablename;

-- V2: Confirm zero grants exist for anon, authenticated, or PUBLIC on Achievement and Testimonial (expected: 0 rows)
SELECT grantee, table_name, privilege_type
FROM information_schema.role_table_grants
WHERE table_schema = 'public'
  AND table_name IN ('Achievement', 'Testimonial')
  AND grantee IN ('anon', 'authenticated', 'PUBLIC')
ORDER BY grantee, table_name, privilege_type;

-- V3: Confirm app_runtime grants ONLY SELECT, INSERT, UPDATE, DELETE on Achievement and Testimonial
SELECT table_name, string_agg(privilege_type, ', ' ORDER BY privilege_type) AS privileges
FROM information_schema.role_table_grants
WHERE table_schema = 'public'
  AND table_name IN ('Achievement', 'Testimonial')
  AND grantee = 'app_runtime'
GROUP BY table_name
ORDER BY table_name;

-- V4: Confirm RLS policies exist ONLY for app_runtime on Achievement and Testimonial
SELECT tablename, policyname, roles, cmd
FROM pg_policies
WHERE schemaname = 'public'
  AND tablename IN ('Achievement', 'Testimonial')
ORDER BY tablename, policyname;
