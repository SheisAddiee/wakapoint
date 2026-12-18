# WakaPoint backend

Project: **twsgnqkxruoqkqwgzjal**, eu-west-1, https://twsgnqkxruoqkqwgzjal.supabase.co.

## Deployed on 22 November 2026

- Private saved-address library and atomic save RPC, with owner/non-anonymous RLS.
- Durable account notifications, welcome/address-save triggers, read-only content
  grants, paginated history, unread counts and persistent read status. Notification
  text contains no addresses. Existing record upserts do not duplicate notifications.
- Private postcode rate-limit/cache tables and **wakapoint-gateway** (JWT verified).
- Restricted execution of the platform's public rls_auto_enable event trigger.

The **wakapoint-auth-email** Resend webhook was removed from the codebase on 18 December
2026: WakaPoint has no custom sending domain, so auth emails use Supabase's built-in
mailer instead. Disable/remove any hosted Send Email hook pointing at that function and
delete the remote `wakapoint-auth-email` function (see "Auth email delivery" below).

Remote rolled-back fixture tests passed: ownership, cross-account isolation,
invalid-payload/foreign-ID rollback, notification deduplication/read permissions,
anonymous rejection and private-RPC denial. No fixture accounts remain; no emails
were sent. Local handler tests use synthetic credentials and mock providers.

Google is enabled in the live project, and the user updated its credentials in
Auth > Google on 23 November. Fresh real consent/callback verification is pending.
NIPOST still requires activation below. The connected Vercel account does not expose
the WakaPoint hosting project; its owner must set public build variables.

**Source note (Dec 2026):** commit `3c9a039d` deleted the `supabase/` source tree and
`d25c85d4` deleted `docs/`; the SQL, gateway Edge Function source and docs have been
restored from git history (the Resend auth-email function was intentionally dropped).
The deployed `wakapoint-gateway` predates the `geocode` action, so redeploy it after
deploying the source in this repo.

## Map geocoding (Mapbox) — separate from NIPOST

Map pins are upgraded by the `wakapoint-gateway` `geocode` action, which proxies Mapbox
Geocoding API server-side with `country=ng&limit=1`. It reads the `MAPBOX_TOKEN` Edge
Function secret **only inside the Edge Function** (`deps.env('MAPBOX_TOKEN')`); the browser
never sees the token. The frontend sends the redacted address to the gateway and receives
only an allowlisted `{ latitude, longitude, place_name, place_type }` object, labelled
**Geocoded estimate**. A dispatcher-confirmed pin always takes precedence.

Activation checklist:

1. Create a Mapbox token scoped to geocoding; secret `sk.` tokens are supported, as are
   public `pk.` tokens. Set it as the exact secret name `MAPBOX_TOKEN` in
   [Edge Function Secrets](https://supabase.com/dashboard/project/twsgnqkxruoqkqwgzjal/functions/secrets),
   or with `supabase secrets set MAPBOX_TOKEN=... --project-ref twsgnqkxruoqkqwgzjal`.
   Never put it in a `VITE_` variable or commit it.
2. Deploy the gateway source restored in this repo:
   `supabase functions deploy wakapoint-gateway --project-ref twsgnqkxruoqkqwgzjal`.
   `supabase/functions/wakapoint-gateway/index.ts` is the thin entry; all action handling
   (including `geocode`) lives in `core.ts`.
3. Verify `POST { action: "health" }` with a signed-in user JWT returns
   `data.geocode_configured: true` (the existing `data.configured` field remains the NIPOST
   flag). Then resolve an address in the workspace: the map should move from the locality
   centre to "Geocoded estimate" within the 9 s client / 5 s gateway timeout. A missing
   token returns 503 `upstream_not_configured`; timeout/upstream errors return 503/502 and
   the UI shows "geocoding unavailable" while keeping the approximate locality fallback.
4. Rebuild/redeploy the frontend so the live bundle includes `geocodeAddress`.

NIPOST and Mapbox are independent: `NIPOST_API_KEY` enables postcode validation only and
returns no coordinates; `MAPBOX_TOKEN` enables map geocoding only and does not validate
postcodes. Setting one has no effect on the other. When `MAPBOX_TOKEN` is absent the map
honestly falls back to the bundled locality centres (the 26-entry `LOCATIONS` table in
`src/lib/addressResolver.ts`) labelled "Approximate locality" — it is a fallback, not the
primary location signal once geocoding is active.

## Environment setup worksheet

The ignored root **.env.local** contains the working public Supabase URL/key.
The ignored **supabase/.env.local** contains clearly marked REPLACE_ME placeholders
for NIPOST, Mapbox and Google. Replace those locally when available.
Private credentials must never have a VITE_ prefix or enter Git.

In WakaPoint's Vercel Production environment, copy VITE_SUPABASE_URL and
VITE_SUPABASE_PUBLISHABLE_KEY from the root .env.local, and set
VITE_ENABLE_PREVIEW_AUTH=false. Rebuild after editing. Never use a secret/service-role
key as the publishable key. Unconfigured random-email entry is development-only.

Google values in the worksheet must be entered in Supabase Auth > Providers > Google;
putting them in a local file alone does not enable the provider. Supabase provides
SUPABASE_URL and its server secret/service-role environment automatically.

To add the missing names directly to hosted Edge Function Secrets, save a Supabase
personal access token as SUPABASE_ACCESS_TOKEN in the ignored root .env.local and run
**npm run backend:placeholders**. The helper targets only WakaPoint, adds only missing
entries, preserves existing credentials, and never prints token/secret values. The
management token is not uploaded to the runtime. The hosted secret names were
verified on 23 November 2026;
existing values were preserved, and missing site/origin values were added.
Google credentials stay in Auth > Providers > Google.

## Auth redirects and Google

In [Auth URL Configuration](https://supabase.com/dashboard/project/twsgnqkxruoqkqwgzjal/auth/url-configuration), set Site URL to **https://wakapoint.vercel.app/**.
Allow these exact URLs:

~~~text
https://wakapoint.vercel.app/
https://wakapoint.vercel.app/auth/callback
http://localhost:3000/
http://localhost:3000/auth/callback
http://127.0.0.1:3000/
http://127.0.0.1:3000/auth/callback
~~~

These hosted Auth URLs were configured and verified on 23 November 2026.
The local **npm run backend:auth-urls** helper merges the required redirects with
existing entries and preserves provider credentials.

In [Google Cloud Console](https://console.cloud.google.com/), configure Google Auth
Platform branding and audience, then create a **Web application** OAuth client.
Authorized JavaScript origins: https://wakapoint.vercel.app and http://localhost:3000.
Authorized redirect URI:

~~~text
https://twsgnqkxruoqkqwgzjal.supabase.co/auth/v1/callback
~~~

Enable Google in [Supabase Auth Providers](https://supabase.com/dashboard/project/twsgnqkxruoqkqwgzjal/auth/providers)
and save the client ID/secret. Add Google test users while the audience is in Testing;
publish for general availability. The frontend checks provider settings and keeps
unavailable Google entry disabled. Gmail addresses can use email codes without OAuth.

Auth is passwordless: email OTP/link or Google, so password reset is not part of the
sign-in flow. The SDK exchanges Google PKCE codes. Email token-hash links support a
second browser/device; the app verifies them through Auth and strips credentials
from browser history. Persisted sessions are checked with auth.getUser() before
opening the workspace. Failed/expired callbacks keep private routes protected.
vercel.json serves /signup, /signin, /login, /dashboard and /auth/callback through the SPA.

## Auth email delivery (default Supabase mailer)

Resend and the `wakapoint-auth-email` Send Email hook were removed because WakaPoint has
no custom sending domain. Email OTP/link authentication uses Supabase Auth's built-in
mailer, which requires no extra secrets or function.

1. In [Auth > Providers](https://supabase.com/dashboard/project/twsgnqkxruoqkqwgzjal/auth/providers),
   keep **Email** enabled and remove/disable any **Custom SMTP** settings if present.
2. In [Auth > Hooks](https://supabase.com/dashboard/project/twsgnqkxruoqkqwgzjal/auth/hooks),
   disable/remove any **Send Email** hook pointing at
   `https://twsgnqkxruoqkqwgzjal.supabase.co/functions/v1/wakapoint-auth-email`.
   An enabled hook replaces the default mailer.
3. Delete the retired remote function (optional but tidy):
   `supabase functions delete wakapoint-auth-email --remote=twsgnqkxruoqkqwgzjal`,
   or remove it from Dashboard > Edge Functions. Remove hosted secrets
   `RESEND_API_KEY`, `WAKAPOINT_EMAIL_FROM` and `SEND_EMAIL_HOOK_SECRET` if they exist.
4. In Auth > Email Templates > **Magic Link**, include `{{ .Token }}` so the six-digit
   code is sent; include `{{ .ConfirmationURL }}` as well if cross-device links are
   wanted. The UI accepts either a code or a link.
5. Set a 6–8 digit OTP and sensible expiry/rate limits in Auth. The frontend uses a
   60-second resend cooldown; hosted limits remain authoritative.
6. Test signup delivery to your own account, code entry, links on a second browser,
   resend/expiry, reload and sign-out/re-entry.

The built-in Supabase mailer is rate-limited and intended for low-volume/testing use;
without a custom domain, delivery to arbitrary recipients may be restricted. If WakaPoint
later obtains a verified domain, either configure Supabase Custom SMTP or reintroduce a
signed Auth Send Email hook in a future change.

## NIPOST and database reproduction

Replace NIPOST_API_KEY with a real test/live key and set it in Edge Function Secrets.
Dummy keys are not service activation. Default allowed origins are the production
site and local port 3000; WAKAPOINT_ALLOWED_ORIGINS overrides the exact list.
The gateway validates Auth users, rate-limits private counters, allowlists output
and caches only filtered valid postcode responses. Modern server secret keys use
apikey, not a secret-key Bearer header; legacy service-role JWTs remain supported.
NIPOST sandbox/live verification remains pending a real key and entitlement.

For another project apply sql/schema.sql, sql/notifications.sql, sql/security.sql
(if its public.rls_auto_enable function exists), and sql/rls-performance.sql in order.
The notifications creation snapshot runs once; use migrations for subsequent changes.
Hosted changes are recorded in Supabase migration history. Deploy the
`supabase/functions/wakapoint-gateway` folder with its deno.json and relative
dependencies (`core.ts` + `index.ts`).
sql/smoke-test.sql uses transient fixtures and rolls back on success.

## Operating limits

Libraries hold 100 addresses and save atomically using replacement semantics;
concurrent stale tabs can overwrite newer library content. Notifications persist
with the account, support paginated reads and refresh unread counts on focus,
visibility, each minute while visible, and library changes. Private cache/rate tables
intentionally have RLS without browser policies. Expired cache/counters are pruned
on later requests. Review account deletion, retention, privacy and Auth abuse controls
before launch. Local tests cannot establish live delivery or Google consent.

The available Supabase MCP cannot set Auth configuration or Edge Function secrets.
SQL cannot substitute for those settings. See the setup worksheet above.

Google troubleshooting: Auth configuration APIs return hashes of secret values;
do not send those hashes to Google as credentials. Use a fresh OAuth sign-in and
Auth logs to diagnose actual failures. The authorized redirect URI is correct.
The client ID and Client secret value must belong to the same Google Web client.
