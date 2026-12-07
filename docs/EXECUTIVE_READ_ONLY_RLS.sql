-- EXECUTIVE DIRECT VIEWER: optional, manually reviewed read-only RLS guard
--
-- DO NOT RUN until:
--   1. Identify the EXISTING Executive account in auth.users and public.users.
--      It must be active, role executive, factory all. In this project,
--      public.users.id is DIFFERENT from auth.users.id; this is expected
--      for the current app's email-based profile lookup. Do not edit either ID.
--   1a. Existing Executive Auth UUID was verified from the SQL result.
--   2. All public tables with RLS OFF are audited and secured.
--   3. Writable SECURITY DEFINER RPC functions and storage policies are audited.
--
-- This script does NOT touch SELECT policies, existing permissive policies,
-- existing employee roles, or any data rows. It installs RESTRICTIVE
-- write guards on *every currently RLS-enabled public table*.
-- IMPORTANT: guards affect ALL login sessions of this same Executive account,
-- including normal password login, not just the secret-link sessions.
--
-- NOTE: the Supabase SQL Editor executes as an elevated role which can bypass RLS;
-- test restrictions with a real authenticated viewer account.

BEGIN;

-- Ensure the exact CURRENT shared Executive identity still exists.
-- Deliberately join public.users by email, NOT by public.users.id.
DO $check_identity$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM auth.users a
    JOIN public.users u ON lower(u.email) = lower(a.email)
    WHERE a.id = 'f0883d7e-9937-4cbd-bc38-ee239fa3fa23'::uuid
      AND lower(a.email) = 'executive@etihad.local'
      AND u.role = 'executive'
      AND u.factory = 'all'
      AND u.is_active IS TRUE
  ) THEN
    RAISE EXCEPTION 'Existing Executive account identity/role changed; abort';
  END IF;
END $check_identity$;

CREATE OR REPLACE FUNCTION public.dr_is_direct_executive_viewer()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path = ''
AS $fn$
    SELECT
      auth.uid() IS NOT NULL
      AND auth.uid() = 'f0883d7e-9937-4cbd-bc38-ee239fa3fa23'::uuid
$fn$;

REVOKE ALL ON FUNCTION public.dr_is_direct_executive_viewer() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.dr_is_direct_executive_viewer() TO authenticated;

DO $block$
DECLARE
    item record;
    action text;
    policy_name text;
BEGIN
  FOR item IN
      SELECT n.nspname AS schema_name, c.relname AS table_name
      FROM pg_catalog.pg_class c
      JOIN pg_catalog.pg_namespace n ON n.oid = c.relnamespace
      WHERE n.nspname = 'public'
        AND c.relkind IN ('r', 'p')
        AND c.relrowsecurity
  LOOP
    FOREACH action IN ARRAY ARRAY['INSERT', 'UPDATE', 'DELETE'] LOOP
      policy_name :=
          'dr_direct_exec_deny_' || lower(action);

      IF NOT EXISTS (
        SELECT 1
        FROM pg_catalog.pg_policies p
        WHERE p.schemaname = item.schema_name
          AND p.tablename = item.table_name
          AND p.policyname = policy_name
      ) THEN
        IF action = 'INSERT' THEN
          EXECUTE format(
            'CREATE POLICY %I ON %I.%I AS RESTRICTIVE FOR INSERT TO authenticated WITH CHECK (NOT public.dr_is_direct_executive_viewer())',
            policy_name, item.schema_name, item.table_name
          );
        ELSIF action = 'UPDATE' THEN
          EXECUTE format(
            'CREATE POLICY %I ON %I.%I AS RESTRICTIVE FOR UPDATE TO authenticated USING (NOT public.dr_is_direct_executive_viewer()) WITH CHECK (NOT public.dr_is_direct_executive_viewer())',
            policy_name, item.schema_name, item.table_name
          );
        ELSIF action = 'DELETE' THEN
          EXECUTE format(
            'CREATE POLICY %I ON %I.%I AS RESTRICTIVE FOR DELETE TO authenticated USING (NOT public.dr_is_direct_executive_viewer())',
            policy_name, item.schema_name, item.table_name
          );
        END IF;
      END IF;
    END LOOP;
  END LOOP;
END
$block$;

COMMIT;

-- Read-only verification query:
SELECT schemaname, tablename, policyname, cmd, permissive
FROM pg_policies
WHERE schemaname = 'public'
  AND policyname LIKE 'dr_direct_exec_deny_%'
ORDER BY tablename, cmd;

-- Follow-up audit (RLS-OFF user tables must not be exposed to viewer):
SELECT schemaname, tablename, rowsecurity AS rls_enabled
FROM pg_tables
WHERE schemaname = 'public'
  AND rowsecurity = false
ORDER BY tablename;

-- Follow-up audit for privileged exposed routines:
SELECT n.nspname AS schema_name,
       p.proname AS function_name,
       pg_get_function_identity_arguments(p.oid) AS args,
       p.prosecdef AS security_definer,
       has_function_privilege('authenticated', p.oid, 'EXECUTE') AS authenticated_can_execute
FROM pg_proc p
JOIN pg_namespace n ON n.oid = p.pronamespace
WHERE n.nspname = 'public'
  AND has_function_privilege('authenticated', p.oid, 'EXECUTE')
ORDER BY p.prosecdef DESC, p.proname;

-- Storage RLS policies (must be inspected separately):
SELECT schemaname, tablename, policyname, cmd, qual, with_check
FROM pg_policies
WHERE schemaname = 'storage'
  AND tablename = 'objects'
ORDER BY policyname;
