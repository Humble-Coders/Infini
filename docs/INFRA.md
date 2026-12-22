# INFRA — Firebase project setup

This is the console-only settings log for T4. Per `CLAUDE.md` / PRD decision
**D5**, this file must stay complete enough that a different developer could
rebuild the whole Firebase project from scratch without asking anyone.
Fill in each `TODO` **as you create the thing**, not from memory afterward.

---

## Project

| Field | Value |
|---|---|
| Project name | infini |
| Project ID | `infini-f4388` |
| Project number | `897909801574` |
| Billing plan | Blaze (confirmed set — App Hosting, Cloud Functions, reCAPTCHA Enterprise do not run on Spark) |
| Owner account | Holder of `infini-f4388`; transfers per D5 at handover |
| Region (Firestore / Functions / App Hosting) | Firestore default database (multi-region `nam5`, US); Cloud Functions deployed to `us-central1` (T6) — use `us-central1` for App Hosting too when that backend is created, to stay co-located |

## Project history

**2026-09-05 — moved from `infini-2fdec` to `infini-f4388`.** The app, seed
scripts and `.firebaserc` all target the new project. Launch content was
re-seeded from `backend/scripts/content.ts`, which fixed the em dashes the old
project's documents still carried (they predated the copy rule in commit
404fdb6). Firestore rules and all ten composite indexes are deployed and verified: the
site's queries return content and a public read of `leads` is correctly denied.

The Admin SDK service account can write documents but is *not* permitted to
create indexes or publish a rules release, so both were deployed with the
`executives@humblesolutions.in` account, which owns the project. That account
is set as the default for this working directory (`firebase login:use`).

```bash
firebase deploy --only firestore:rules,firestore:indexes --account executives@humblesolutions.in
```

**Still outstanding:**

- **Firebase Storage is not provisioned.** `firebase deploy --only storage`
  fails with "Firebase Storage has not been set up on project". It needs a
  one-time Get Started click at
  https://console.firebase.google.com/project/infini-f4388/storage , after
  which `backend/storage.rules` can be deployed. The public site does not need
  it (home-page imagery is served from `public/`), but the T8 media library does.
- **Vercel still points at the old project.** Update the seven
  `NEXT_PUBLIC_FIREBASE_*` values (including the new
  `NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID`) in the Vercel environment and redeploy.

## Budget alert

| Field | Value |
|---|---|
| Alert threshold | TODO (e.g. $25) |
| Notification channel | TODO (email address(es)) |
| Configured at | Google Cloud Console → Billing → Budgets & alerts, on the billing account linked to this project |

## App Hosting

| Field | Value |
|---|---|
| Backend name | `infini` |
| Region | `asia-southeast1` (Singapore), the closest App Hosting region to India. Firestore is in the US (`nam5`), but content is cached on the server, so visitors rarely wait on it |
| Connected repo | `Humble-Coders/Infini`, live branch `main`, automatic rollouts on |
| Root config | `apphosting.yaml` (committed) |
| Build command | `npm run build` (default) |

**First-time setup, in this order** (project owner account):

1. **Storage:** console → Storage → Get started, then
   `firebase deploy --only storage --project infini-f4388`.
2. **Authentication:** console → Authentication → Get started → Email/Password.
3. **Secrets.** Each command asks for the value; it is never stored in the repo:
   `firebase apphosting:secrets:set <name> --project infini-f4388` for
   `infini-admin-email`, `infini-admin-password` (12+ characters),
   `infini-admin-session-secret` (32+ random characters), `infini-smtp-user`,
   `infini-smtp-pass` (a Google App Password) and `infini-lead-notify-to`.
4. **Backend:** console → App Hosting → Get started, with the values above.
5. If the first rollout says a secret can't be read, grant access and roll out again:
   `firebase apphosting:secrets:grantaccess <name> --backend infini --project infini-f4388`.
6. Check `https://<backend>.hosted.app/api/health?deep=1` answers `"status":"ok"`.
7. **Domain:** App Hosting → Settings → Add custom domain → `infini.co.in`. Change
   only the A/CNAME/TXT records it lists. Leave MX and other mail records alone.

A build with `NEXT_PUBLIC_SITE_ENV` other than `production` is never indexed:
`next.config.ts` sends `X-Robots-Tag: noindex` and `app/robots.ts` blocks search engines.

## Authorized domains (Firebase Auth)

| Domain | Why |
|---|---|
| `TODO.web.app` | staging App Hosting default domain |
| `localhost` | local dev |

Configured at Console → Authentication → Settings → Authorized domains.
Production domain (`infini.co.in`) is added in T26, not here.

## Environment variables

Names only — real values live in `.env` (local, gitignored) or App Hosting's
env/secret config (`apphosting.yaml` + `firebase apphosting:secrets:set`),
never in this repo. Full list and purpose of each key: `.env.example`.

| Variable | Where it lives | Secret? |
|---|---|---|
| `NEXT_PUBLIC_FIREBASE_*` (6 keys) | `apphosting.yaml` env, `.env` locally | No — public web config by design |
| `NEXT_PUBLIC_SITE_ENV` | `apphosting.yaml` env | No |
| `FIREBASE_ADMIN_PROJECT_ID` / `_CLIENT_EMAIL` / `_PRIVATE_KEY` | `.env` locally only | Yes — not set on App Hosting; Admin SDK there uses Application Default Credentials instead |

Service account keys, if ever generated for local dev, are downloaded once
from Console → Project settings → Service accounts and never committed —
copy the three fields into your local `.env` and discard the JSON file.

## Firestore

- Rules: `backend/firestore.rules` (committed, deny-all — later tickets open
  specific paths as each collection lands).
- Indexes: `backend/firestore.indexes.json` (committed, empty until T5 needs
  composite indexes).
- Deploy rules with `firebase deploy --only firestore:rules`.

## Storage

- Rules: `backend/storage.rules` (committed — `media/` allows public read, Content
  Editor/Super Admin write, 10MB image / 20MB PDF limits enforced in the rules).
- Default bucket: `infini-f4388.firebasestorage.app`.
- Deploy rules with `firebase deploy --only storage:rules`.
- **CORS (T8):** required for the browser-based upload SDK to work at all —
  without it, `uploadBytesResumable`'s cross-origin PUT fails preflight.
  Config: `backend/storage.cors.json`, applied via:
  ```bash
  gsutil cors set backend/storage.cors.json gs://infini-f4388.firebasestorage.app
  ```
  Currently allows `localhost:3000`/`localhost:3100` (dev) and `infini.co.in`
  (production). GCS CORS `origin` entries must be exact strings — no
  wildcards — so **add the actual staging App Hosting domain to this file
  and re-run the command above once T4's backend exists** with a real URL.

## Deploying

```bash
firebase login
firebase use --add          # select the project, alias it "default"
firebase deploy --only firestore:rules,storage:rules
```

App Hosting deploys automatically on push to the connected branch once the
backend is created and linked in the Firebase console; no manual
`firebase deploy` step is needed for the Next.js app itself.

## Authentication (T6)

| Field | Value |
|---|---|
| Sign-in provider | Email/Password, enabled at Console → Authentication → Sign-in method |
| Public signup | None anywhere in the app — admin accounts are created only via the Super Admin's Users screen (`inviteAdminUser` Cloud Function) or the one-off bootstrap script below |
| Session mechanism | Firebase session cookie (httpOnly, 5-day expiry), minted by `app/api/auth/session/route.ts` from a verified ID token — not the raw ID token itself |
| Roles | `superAdmin` / `contentEditor` / `leadsManager`, stored as a Firebase Auth custom claim (`role`) and mirrored on `users/{uid}` for display. Set exclusively by the `setUserRole` / `inviteAdminUser` Cloud Functions (Super Admin only) |

**Bootstrapping the first Super Admin.** There's no console UI for setting a
custom claim, so the very first account is created by a one-off script rather
than the (not-yet-existent, chicken-and-egg) Users screen:

```bash
npm run bootstrap-super-admin -- <email>
```

Requires `FIREBASE_ADMIN_*` vars in `.env` (or `gcloud auth application-default login`
against this project). Prints a password-reset link once — send it to the
account owner directly, never commit or log it beyond that.

## Out of scope here

- Firestore collections/documents and typed accessors — T5.
- reCAPTCHA Enterprise key, SMTP app password, Cloud Functions config/secrets
  — T17 (these get their own entries in this file when that ticket lands).
- Production backend, custom domain, DNS — T26.
