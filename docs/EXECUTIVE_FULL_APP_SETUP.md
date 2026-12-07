# Executive full-app link — reuse the EXISTING Executive account

**User choice:** Do not create any new Supabase Auth users. The secret link must authenticate the existing `Executive` account and open the original `index.html` app, with all its charts, navigation, and original styling.

## Components

- `executive-app.html`: gateway URL `/executive-app.html#access=EXISTING_TOKEN`.
- `supabase/functions/executive-full-session/index.ts`: validates the same secret in the existing `executive_access_links` table, creates an ephemeral Auth Magic Link hash for the **existing** Executive email, and returns it to the gateway for one-time exchange.
- `index.html`, `login.html`, `executive-view.html`: unchanged.
- `docs/EXECUTIVE_READ_ONLY_RLS.sql`: deny-write policies targeted to exact existing Executive Auth UUID; **do not execute with placeholder**.
- `docs/EXECUTIVE_STORAGE_READ_ONLY_RLS.sql`: deny Storage writes to same Auth UUID.

## IMPORTANT trade-off: existing identity means existing permissions

Every session for the existing Executive user has the same `auth.uid()`, whether authenticated by password or by the secret link. PostgreSQL RLS cannot distinguish those sessions merely by their login method. Therefore, adding deny-write policies for this account affects **all its sessions**, including regular login. This is acceptable **only if the existing account is intended to be read-only already**. If the account needs to write some records, stop and use a different identity or implement a separate signed-claims model.

A permanent link is a transferable credential: anyone who obtains it can sign in to the full Executive account. If compromised, deactivate the link **and** revoke active Auth sessions. Disabling the link alone does not end previously issued sessions.

## Obtain EXISTING account identity — read only

Run in Supabase SQL Editor, do not share passwords, tokens, or server keys:

```sql
SELECT a.id AS auth_user_id,
       a.email,
       u.name,
       u.role,
       u.factory,
       u.is_active,
       (u.id = a.id) AS id_matches
FROM auth.users AS a
JOIN public.users AS u
  ON lower(u.email) = lower(a.email)
WHERE lower(u.role) = 'executive'
ORDER BY a.email;
```

Pick the existing shared Executive account (not an employee's personal executive account). It must have `role = executive`, `factory = all`, `is_active = true`. **Confirmed:** the existing account is `executive@etihad.local` with `auth.users.id = f0883d7e-9937-4cbd-bc38-ee239fa3fa23`, while `public.users.id` differs. Do not modify or force-match those IDs; the current application matches profiles by email.

## Database security (manual; no effect on production until executed)

The existing front-end `executive` role calls `applyReadOnlyMode()`; that is UI only and not a DB security guarantee. Audit all existing writing paths (RLS, storage, SECURITY DEFINER RPCs, application endpoints). Some policies for `note_images` and storage allow authenticated writes broadly.

After confirming this shared Executive account should be read-only in **all** contexts:

1. `docs/EXECUTIVE_READ_ONLY_RLS.sql` now targets the **confirmed** Auth UUID and verifies the linked Executive email/role/factory before applying any policy. **Do not alter the `public.users.id` value.** Execute it only after reviewing the list of affected tables and the fact that every session using the current Executive account becomes read-only.
2. Execute `docs/EXECUTIVE_STORAGE_READ_ONLY_RLS.sql` to restrict INSERT/UPDATE/DELETE to the same account in `storage.objects`.
3. Verify the Executive session can read all expected factory dashboards and archives but cannot mutate `daily_reports`, `field_history`, `section_approvals`, `note_images`, storage objects or call any privileged write RPC. Test using the real account (not service-role SQL Editor). Audit SECURITY DEFINER RPCs separately because elevated functions can bypass RLS.
4. Check whether the app's normal Executive read-only workflow performs any incidental writes (e.g. `user_versions`). Expect failures for those writes under deny-all; adapt only if needed and verified safe.

## Deploy and enable

1. Configure Edge Function secrets **on the server only**: `DR_EXECUTIVE_DIRECT_EMAIL=executive@etihad.local` and `DR_EXECUTIVE_DIRECT_AUTH_UID=f0883d7e-9937-4cbd-bc38-ee239fa3fa23`. The gateway validates these against the Auth user and public profile by email. No new Auth account is created.
2. Set `DR_SUPABASE_SECRET_KEY` server-side to a Supabase secret/service-role key (or use the built-in `SUPABASE_SERVICE_ROLE_KEY` when present). Never put this key in GitHub or browser code.
3. Deploy the `executive-full-session` Edge Function, with **Verify JWT disabled for this function only**, since it checks the static secret itself.
4. Keep `DR_EXECUTIVE_FULL_LOGIN_ENABLED` absent or `false` until all authorization tests pass. Then set it to `true`.
5. Merge the draft PR only after review. Publish `executive-app.html` to the existing Cloudflare Pages site.
6. Use the same original secret token from `executive_access_links` and build the new URL: `https://report.etihad-operations.com/executive-app.html#access=ORIGINAL_TOKEN`. Do not paste the secret into chat or tickets.
7. Open in a fresh browser context. Successful verification establishes a Supabase Auth session for the existing Executive identity and redirects to the original `index.html` UI.

## Remaining risks

- This signs into the **actual existing Executive user**; all users of that identity share access and audit attribution. The fixed link grants identical permissions.
- Existing sessions can outlive link revocation; revoke Auth sessions separately if necessary. JWT access tokens can remain valid until expiry.
- Browser `Origin` check is *not* authentication. The secret must remain high entropy and private; add rate limiting, logging, and abuse monitoring.
- Opening the link on a device already signed in as admin switches the local Supabase Auth session to the Executive account.
- The Safari/PWA home-screen shortcut must preserve the token-bearing entrypoint; the app's general manifest `start_url: ./` may open the ordinary root instead. Test this behavior on the director's phone before distributing the shortcut.
- Never assume UI read-only is enough; verify backend write restrictions.

## Acceptance checklist

- [x] The existing Executive Auth email and public profile match by email (their independent UUIDs differ, which this gateway now handles).
- [ ] The original `index.html` works for this account and displays all charts.
- [ ] Existing Executive **all sessions** have the intended read-only permissions.
- [ ] No unauthorized data writes through RPCs, storage, or SQL/API.
- [ ] A missing, incorrect, or disabled static secret cannot obtain a session.
- [ ] The valid secret opens the original app without login.
- [ ] No changes to staff login, archiving, approvals, or records.
- [ ] Secret and sessions can be revoked when needed.
