-- Dedicated executive account: deny Storage writes, not Storage reads.
-- Prerequisite: create dedicated Auth viewer and execute
-- docs/EXECUTIVE_READ_ONLY_RLS.sql first (creates helper).
-- This is a preview / manual migration. Do NOT run until all audited.
--
-- Why: existing permissive storage.objects policies permit normal
-- authenticated users to upload/update images; this dedicated viewer
-- must be explicitly excluded by RESTRICTIVE policies.
--
-- No changes to existing staff policies, no bucket changes, and
-- no loss of SELECT access for the dedicated executive.

BEGIN;

CREATE POLICY dr_direct_exec_storage_deny_insert
ON storage.objects
AS RESTRICTIVE
FOR INSERT
TO authenticated
WITH CHECK (NOT public.dr_is_direct_executive_viewer());

CREATE POLICY dr_direct_exec_storage_deny_update
ON storage.objects
AS RESTRICTIVE
FOR UPDATE
TO authenticated
USING (NOT public.dr_is_direct_executive_viewer())
WITH CHECK (NOT public.dr_is_direct_executive_viewer());

CREATE POLICY dr_direct_exec_storage_deny_delete
ON storage.objects
AS RESTRICTIVE
FOR DELETE
TO authenticated
USING (NOT public.dr_is_direct_executive_viewer());

COMMIT;

SELECT policyname, cmd, permissive, roles, qual, with_check
FROM pg_policies
WHERE schemaname = 'storage' AND tablename = 'objects'
  AND policyname LIKE 'dr_direct_exec_storage_deny_%'
ORDER BY policyname;

-- Further audit: functions able to bypass RLS.
-- REVIEW the output; do not blindly REVOKE from all authenticated users.
SELECT p.proname,
       pg_get_function_identity_arguments(p.oid) AS args,
       pg_get_functiondef(p.oid) AS source
FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace
WHERE n.nspname = 'public' AND p.prosecdef
  AND p.proname IN (
    'approve_quality_report', 'rls_auto_enable',
    'record_login_event', 'admin_get_login_history',
    'can_write_factory', 'can_read_factory'
  )
ORDER BY p.proname;
