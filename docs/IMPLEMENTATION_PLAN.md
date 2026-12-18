# WakaPoint implementation status

Updated 18 December 2026.

- Hero backgrounds moved from `src/` to `public/images/` with root-absolute CSS URLs; `vite.config.ts` now fails dev/build if required `public/images/` assets are missing (`docs/ASSETS.md`).
- Mapbox geocoding implemented in `wakapoint-gateway` `geocode` action + frontend `geocodeAddress()` background upgrade; requires redeploying the Edge Function and rebuilding the frontend. `MAPBOX_TOKEN` lives only in Edge Function secrets.
- Restored `supabase/` functions + SQL and `docs/` that had been deleted from the repo on 27 November.
- NIPOST postcode validation and Mapbox geocoding are separate systems; activating one does not affect the other.
- Still pending: live deploy of updated gateway + frontend, verification of `MAPBOX_TOKEN` awareness via `health`, and NIPOST activation from the existing worksheet.
- Resend/auth-email hook removed (no custom domain); auth emails use Supabase's built-in mailer with `{{ .Token }}` in the Magic Link template.

Updated 23 November 2026. Production auth, notifications and server email integration
were implemented while preserving the supplied wallpapers, editorial landing imagery,
shared React Bits components, original animation timing and readable wavy theme reveal.

| Work | Current status | Evidence / remaining setup |
| --- | --- | --- |
| Landing, signup and six workspace tools | Implemented | Existing preview journeys and responsive checks |
| Theme pill, original motion timing and content-visible wavy transition | Preserved | Previous screenshot and keyboard/reduced-motion checks |
| Landing screenshots, NIPOST diagram, DM Sans/Newsreader | Committed previously | Local assets and font licenses |
| Production Auth boundary | Implemented | Non-anonymous sessions, restored-user verification, safe callback cleanup |
| Email OTP and cross-device token-hash links | Implemented / mock-browser verified | Real email delivery still requires provider activation |
| Google OAuth | Enabled; credentials updated by user | Provider configuration is set; fresh real sign-in verification remains pending |
| Private address library and gateway storage | Deployed | Owner isolation, invalid/foreign-ID rollback and anonymous-denial SQL tests passed |
| Notification inbox | Deployed / implemented | Welcome/save triggers, content grants, history/read state, retries and navigation |
| NIPOST gateway | Deployed | JWT + Auth user checks, rate limits, output allowlist/cache; real key pending |
| Resend Auth email hook | Removed | No custom sending domain; auth emails use Supabase's built-in mailer |
| Credential worksheet and hosted-placeholder helper | Hosted names verified | Four names already existed; missing site/origin values were added without replacing credentials |
| Vercel paths, headers and hosted Auth URLs | Implemented / configured | Production Auth site and exact local/production allowlist verified; Vercel public vars set by hosting owner |
| Database advisors | No warnings | Intentional private-table RLS and new unused indexes are informational |
| Verification | See verification record below | Local mocks do not prove live delivery or Google consent |

## Verification record

- 32 unit tests passed: extraction, redaction, previews, gateway auth/rate limits,
  email signatures/timestamps, secure email changes, redirect validation and dummy-key rejection.
- TypeScript passed after the final UI error-handling changes.
- Final production build passed at 897.18 kB JS with the existing chunk-size warning.
- Remote SQL smoke tests passed in a rolled-back transaction. No fixture users remain;
  no test emails were sent. RLS performance and public function grants were checked.
- 10 account/browser journeys passed in the first continuation run. Subsequent
  notification read-state/navigation check passed after the response-header mock fix.
  The final notification read/navigation and error/retry checks passed. Two account-entry
  checks failed during Vite restarts/cold startup; the complete browser suite is not green.
- Live Supabase settings report Email and Google enabled. Mobile signup screenshot
  shows enabled Google entry, no horizontal overflow and no JavaScript page errors.
- Local preview returned HTTP 200 on port 3000 and opened in the default browser.

## Remaining activation

1. Verify a fresh real Google sign-in after the user updated Auth > Google. The local
   management token is configured and remains excluded from Git/Vercel/runtime secrets.
2. Disable/remove any hosted Auth Send Email hook, delete the remote
   `wakapoint-auth-email` function and remove RESEND_API_KEY / WAKAPOINT_EMAIL_FROM /
   SEND_EMAIL_HOOK_SECRET if present; keep Supabase's default mailer with
   `{{ .Token }}` in the Magic Link template and test real delivery (rate-limited).
3. Set a real NIPOST key and verify permitted sandbox/live calls.
4. Configure public VITE_SUPABASE_URL / VITE_SUPABASE_PUBLISHABLE_KEY in Vercel and
   rebuild. Vercel is now connected to the repo and auto-deploys from main.
5. Verify real Google consent/callback, device behaviour, account deletion/retention
   and Auth abuse settings before launch. Full-library saves retain stale-tab
   replacement semantics; team collaboration/conflict resolution is not implemented.
6. Redeploy `wakapoint-gateway` with the committed geocode action and verify
   `MAPBOX_TOKEN` is present in Edge Function Secrets (`health` → `geocode_configured: true`).

Follow ../supabase/README.md for exact project URLs and setup. API activation is
distinct from deployed code; Google/NIPOST/Mapbox secrets are never fabricated as working.

Git workflow: add and commit locally, then say **push**. The user pushes manually.
Do not automatically push. Earlier verified milestones: b86931d, 474577d, ef67dd4.

Hosted follow-up on 23 November: Auth Site URL is https://wakapoint.vercel.app;
production and localhost/127.0.0.1 roots/callbacks are allowed. Existing Google
credentials were preserved. Correction: the Management API returns secret hashes;
the earlier invalid_client probe used the hash and did not validate the stored
credential. The user updated Google credentials; verify a real sign-in instead.

Hero maps: two inline slots inspired by Mobbin, starting with Nigeria in the first
slot, cycle through real GRID3/geoBoundaries state outlines. The slots update every
2.4 seconds with a 600ms phase offset; map transitions use 400ms entry/280ms exit.
Original text-reveal timings are retained. Pause/offscreen/visibility/reduced-motion
handling and instant keyboard changes are implemented; final browser check follows.
