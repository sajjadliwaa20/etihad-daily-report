# Executive full-app link — staging and activation

This change adds a **separate full-application login gateway**. It opens the existing `index.html` UI (including charts, navigation and archive), rather than replacing it with the limited `executive-view.html` table page.

## Files

- `executive-app.html` — browser entrypoint: `/executive-app.html#access=TOKEN`.
- `supabase/functions/executive-full-session/index.ts` — server-side secret validation and temporary Magic Link OTP creation.
- **Existing `index.html`, `login.html`, and `executive-view.html` remain unchanged.**

## HARD STOP — read-only needs database enforcement

The existing `executive` role visually calls `applyReadOnlyMode()`, but front-end read-only controls alone are **not authorization**.

**Do NOT enable `DR_EXECUTIVE_FULL_LOGIN_ENABLED=true`** until all write surfaces (including `daily_reports`, `field_history`, `section_approvals`, `note_images`, storage, privileged RPC functions, and any other writable tables and APIs exposed to this account) have been audited and verified to deny mutations from the dedicated executive account. Keep the dedicated account separate from any human executive/admin account.

The safest approach is to assign an Auth user and a stable dedicated `public.users` row whose role is `executive` and factory is `all`, then enforce **deny writes at the database/RPC/storage level** for that exact Auth UUID. Do not grant it a service-role key. Be careful about existing permissive RLS policies; an additional permissive policy cannot override existing permits. Use restrictive policies or explicit equivalent server-side checks after inspecting current policies.

### Read-only audit (run in Supabase SQL Editor)

```sql
SELECT schemaname, tablename, policyname, permissive, roles, cmd, qual, with_check
FROM pg_policies
WHERE schemaname = 'public'
ORDER BY tablename, policyname;
```

Also enumerate deployed user-written RPCs, storage bucket policies, and functions that use SECURITY DEFINER. Test with the dedicated account (not with the service-role key): reads should succeed; writes, approvals, deletes, file uploads, and privileged RPCs should be rejected. Confirm the full app loads and its calculated dashboards render.

### Secrets and deployment

1. Create a dedicated Supabase Auth user, e.g. `gm.viewer@etihad.local`, with a **strong random credential** not distributed to users. Confirm `public.users.id` is the matching Auth UUID; `email` matches; `role='executive'`, `factory='all'`, `is_active=true`. Never reuse an admin or a real employee's executive account.
2. Deploy the Edge Function `executive-full-session` from `supabase/functions/executive-full-session/index.ts` with **Verify JWT disabled only for this function** (the function checks the secret itself).
3. Configure Edge Function secrets: `DR_EXECUTIVE_DIRECT_EMAIL=gm.viewer@etihad.local`, `DR_SUPABASE_SECRET_KEY` with a service key *on the server only*. Alternatively, this function recognizes the Supabase-provided `SUPABASE_SERVICE_ROLE_KEY` if present.
4. **Initially leave `DR_EXECUTIVE_FULL_LOGIN_ENABLED` unset/false.** Once database-level deny-write restrictions are tested, set `DR_EXECUTIVE_FULL_LOGIN_ENABLED=true`.
5. Reuse an active token from the existing `executive_access_links` table. Do not paste any token into Git or issue trackers. The executive link is `https://report.etihad-operations.com/executive-app.html#access=YOUR_EXISTING_TOKEN`.
6. Deploy the static `executive-app.html` file to Cloudflare only after validation. Opening the link creates a normal Supabase Auth session for the dedicated account and redirects to the original `index.html` app; future visits from the device may use its persisted Auth session.

### Important limitations

- Anyone with the fixed secret can sign in as the dedicated viewer, and access persists while the secret remains active.
- Revoking an `executive_access_links` entry prevents **new** sessions, but does not invalidate sessions already issued. If a device is lost or the link leaks, also revoke the dedicated user's Auth sessions and rotate the secret. Supabase JWT access tokens can remain valid until expiry.
- GitHub/Cloudflare deployment of HTML alone is not enough: the Edge Function, dedicated Auth account, RLS/RPC/storage deny-write rules, and server secrets are required.
- `Origin` is a secondary browser guard, **not** authentication. Keep the token long and random and monitor abuse/rate-limit at infrastructure level.
- Do not use the shortcut under an existing administrative browser session unless replacing the session is intended; login via this gateway switches the device's Supabase Auth session to the dedicated executive viewer.
- The app's existing `executive` mode makes inputs read-only in UI, but some dashboard computation code may still attempt to write. Such writes must be denied by database security and should be checked for user-facing console errors.
- Using a long-lived secret URL is less safe than device-bound authentication. Treat the URL as a password.

### Acceptance checklist

- [ ] Existing login, original report, archiving, approvals unaffected.
- [ ] Without token and with revoked token: gateway refuses.
- [ ] Valid token with flag disabled: gateway refuses.
- [ ] Dedicated executive reads all allowed data and charts in original `index.html`.
- [ ] Dedicated executive **cannot** INSERT/UPDATE/DELETE on any protected table; no approval or storage mutation is possible.
- [ ] Existing employee and admin accounts continue normal work.
- [ ] Secret revocation + Auth session revocation tested.
- [ ] Mobile PWA icon opens the original dashboard correctly.
