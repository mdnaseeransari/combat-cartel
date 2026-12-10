-- =============================================================================
-- Combat Cartel - Manual Supabase PostgreSQL Hardening Script
-- =============================================================================
-- NEVER move this into server/prisma/migrations/ (local PostgreSQL does not have
-- Supabase's anon / authenticated API roles).
--
-- BEFORE RUNNING in Supabase SQL Editor:
--   1. Run Prisma migrations first (`npx prisma migrate deploy`) using the
--      migration owner connection so all tables exist.
--   2. Disable the Supabase Data API in Project Settings -> Data API / API Settings.
--   3. Replace 'CHANGE_ME_BEFORE_RUNNING' below with a strong unique password
--      only inside the Supabase SQL Editor (NEVER save the real password here).
--
-- Pooler Connection Format (Render backend runtime):
--   Supavisor Session Pooler (port 5432, IPv4 compatible, prepared-statement safe)
--   requires usernames in the format: app_runtime.<project-ref>
--   Example:
--     postgresql://app_runtime.<project-ref>:<PASSWORD>@aws-0-ap-southeast-1.pooler.supabase.com:5432/postgres
--   Keep the migration owner role ONLY for manual terminal migration sessions.
-- =============================================================================

BEGIN;

-- 1. Enable Row Level Security on ALL 15 application tables AND _prisma_migrations
DO $$
DECLARE
  tbl text;
  all_tables text[] := ARRAY[
    'SiteSetting',
    'Highlight',
    'Achievement',
    'Testimonial',
    'ClassType',
    'Trainer',
    'ScheduleSlot',
    'PricingPlan',
    'GalleryImage',
    'GearItem',
    'TrialBooking',
    'Enquiry',
    'AdminUser',
    'AdminSession',
    'LoginThrottle',
    '_prisma_migrations'
  ];
BEGIN
  FOREACH tbl IN ARRAY all_tables LOOP
    IF to_regclass(format('public.%I', tbl)) IS NOT NULL THEN
      EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY;', tbl);
    END IF;
  END LOOP;
END
$$;

-- 2. Revoke ALL privileges (including TRUNCATE) and default privileges from PUBLIC, anon, authenticated
REVOKE ALL PRIVILEGES ON SCHEMA public FROM PUBLIC;
REVOKE ALL PRIVILEGES ON ALL TABLES IN SCHEMA public FROM PUBLIC;
REVOKE ALL PRIVILEGES ON ALL SEQUENCES IN SCHEMA public FROM PUBLIC;
REVOKE ALL PRIVILEGES ON ALL FUNCTIONS IN SCHEMA public FROM PUBLIC;

DO $$
DECLARE
  api_role text;
BEGIN
  FOREACH api_role IN ARRAY ARRAY['anon', 'authenticated'] LOOP
    IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = api_role) THEN
      EXECUTE format('REVOKE ALL PRIVILEGES ON SCHEMA public FROM %I;', api_role);
      EXECUTE format('REVOKE ALL PRIVILEGES ON ALL TABLES IN SCHEMA public FROM %I;', api_role);
      EXECUTE format('REVOKE TRUNCATE ON ALL TABLES IN SCHEMA public FROM %I;', api_role);
      EXECUTE format('REVOKE ALL PRIVILEGES ON ALL SEQUENCES IN SCHEMA public FROM %I;', api_role);
      EXECUTE format('REVOKE ALL PRIVILEGES ON ALL FUNCTIONS IN SCHEMA public FROM %I;', api_role);

      EXECUTE format('ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE ALL ON TABLES FROM %I;', api_role);
      EXECUTE format('ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE ALL ON SEQUENCES FROM %I;', api_role);
      EXECUTE format('ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE ALL ON FUNCTIONS FROM %I;', api_role);
    END IF;
  END LOOP;
END
$$;

-- Remove policies belonging to anon / authenticated / PUBLIC if any exist
DO $$
DECLARE
  pol record;
BEGIN
  FOR pol IN
    SELECT schemaname, tablename, policyname
    FROM pg_policies
    WHERE schemaname = 'public'
      AND (roles && ARRAY['anon', 'authenticated', 'public']::name[])
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS %I ON %I.%I;', pol.policyname, pol.schemaname, pol.tablename);
  END LOOP;
END
$$;

-- 3. Create / update restricted runtime role app_runtime (idempotent)
-- IMPORTANT: Replace CHANGE_ME_BEFORE_RUNNING inside Supabase SQL Editor before running!
DO $$
DECLARE
  runtime_pw text := 'CHANGE_ME_BEFORE_RUNNING';
BEGIN
  IF runtime_pw = 'CHANGE_ME_BEFORE_RUNNING' THEN
    RAISE EXCEPTION 'Replace CHANGE_ME_BEFORE_RUNNING with a generated password in the SQL Editor before executing.';
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'app_runtime') THEN
    EXECUTE format('CREATE ROLE app_runtime LOGIN PASSWORD %L NOSUPERUSER NOCREATEDB NOCREATEROLE NOINHERIT;', runtime_pw);
  ELSE
    EXECUTE format('ALTER ROLE app_runtime WITH LOGIN PASSWORD %L NOSUPERUSER NOCREATEDB NOCREATEROLE NOINHERIT;', runtime_pw);
  END IF;
END
$$;

-- Allow connection to the current database and schema lookup (no CREATE / DDL)
DO $$
BEGIN
  EXECUTE format('GRANT CONNECT ON DATABASE %I TO app_runtime;', current_database());
END
$$;

REVOKE CREATE ON SCHEMA public FROM app_runtime;
GRANT USAGE ON SCHEMA public TO app_runtime;

-- Grant least-privilege DML ONLY on the 15 application tables (NEVER _prisma_migrations, NEVER TRUNCATE)
DO $$
DECLARE
  tbl text;
  app_tables text[] := ARRAY[
    'SiteSetting',
    'Highlight',
    'Achievement',
    'Testimonial',
    'ClassType',
    'Trainer',
    'ScheduleSlot',
    'PricingPlan',
    'GalleryImage',
    'GearItem',
    'TrialBooking',
    'Enquiry',
    'AdminUser',
    'AdminSession',
    'LoginThrottle'
  ];
BEGIN
  IF to_regclass('public._prisma_migrations') IS NOT NULL THEN
    REVOKE ALL PRIVILEGES ON TABLE public."_prisma_migrations" FROM app_runtime;
  END IF;

  FOREACH tbl IN ARRAY app_tables LOOP
    IF to_regclass(format('public.%I', tbl)) IS NOT NULL THEN
      EXECUTE format('REVOKE ALL PRIVILEGES ON TABLE public.%I FROM app_runtime;', tbl);
      EXECUTE format('GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.%I TO app_runtime;', tbl);
    END IF;
  END LOOP;
END
$$;

GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO app_runtime;

-- Automatically grant DML (without TRUNCATE or DDL) on future tables created by migrations
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public REVOKE ALL ON TABLES FROM app_runtime;
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO app_runtime;
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public GRANT USAGE, SELECT ON SEQUENCES TO app_runtime;

-- 4. RLS Access for app_runtime:
-- Managed Supabase Postgres restricts BYPASSRLS on non-superuser roles. We attempt BYPASSRLS
-- inside an exception guard AND create explicit permissive RLS policies scoped strictly TO app_runtime
-- on the 15 application tables ONLY (never on _prisma_migrations).
DO $$
BEGIN
  ALTER ROLE app_runtime WITH BYPASSRLS;
EXCEPTION
  WHEN insufficient_privilege THEN
    RAISE NOTICE 'BYPASSRLS not permitted for postgres role on managed Supabase; relying on explicit app_runtime RLS policies.';
END
$$;

DO $$
DECLARE
  tbl text;
  app_tables text[] := ARRAY[
    'SiteSetting',
    'Highlight',
    'Achievement',
    'Testimonial',
    'ClassType',
    'Trainer',
    'ScheduleSlot',
    'PricingPlan',
    'GalleryImage',
    'GearItem',
    'TrialBooking',
    'Enquiry',
    'AdminUser',
    'AdminSession',
    'LoginThrottle'
  ];
BEGIN
  -- Ensure _prisma_migrations keeps RLS enabled with zero policies
  IF to_regclass('public._prisma_migrations') IS NOT NULL THEN
    DROP POLICY IF EXISTS app_runtime_full_access ON public."_prisma_migrations";
  END IF;

  FOREACH tbl IN ARRAY app_tables LOOP
    IF to_regclass(format('public.%I', tbl)) IS NOT NULL THEN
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

-- V1: Confirm RLS is enabled on all 16 tables in schema public (all rows should show rls_enabled = true)
SELECT tablename, rowsecurity AS rls_enabled
FROM pg_tables
WHERE schemaname = 'public'
ORDER BY tablename;

-- V2: Confirm zero grants exist for anon or authenticated on public tables (expected: 0 rows)
SELECT grantee, table_name, privilege_type
FROM information_schema.role_table_grants
WHERE table_schema = 'public'
  AND grantee IN ('anon', 'authenticated', 'PUBLIC')
ORDER BY grantee, table_name, privilege_type;

-- V3: Confirm app_runtime grants ONLY SELECT/INSERT/UPDATE/DELETE on the 15 app tables (no TRUNCATE, no _prisma_migrations)
SELECT table_name, string_agg(privilege_type, ', ' ORDER BY privilege_type) AS privileges
FROM information_schema.role_table_grants
WHERE table_schema = 'public'
  AND grantee = 'app_runtime'
GROUP BY table_name
ORDER BY table_name;

-- V4: Confirm RLS policies exist ONLY for app_runtime on the 15 app tables (never _prisma_migrations, never anon/authenticated)
SELECT tablename, policyname, roles, cmd
FROM pg_policies
WHERE schemaname = 'public'
ORDER BY tablename, policyname;
