# Date Ideas

A small, installable web app (PWA) where two people share one list of date ideas: add ideas, see who added them, filter by category, mark dates done (and do them again), pick a random date, and ask the other person out by text.

Built with Next.js 16 (App Router), Neon Postgres + Drizzle, Better Auth (Google sign-in), Vercel Blob for photos and Web Push for notifications. See [docs/PLAN.md](docs/PLAN.md) for the full plan.

## Local setup

You need Node 22+ and a Postgres database (a Neon branch, or a local Postgres).

```bash
npm install
cp .env.example .env.local   # then fill it in (see below)
npm run db:migrate           # create the tables
npm run db:seed              # add the four starting categories
npm run dev                  # http://localhost:3000
```

### Environment variables

| Name | What it is |
| --- | --- |
| `DATABASE_URL` | Neon **pooled** connection string. A plain `postgres://` URL to a local database also works (the app switches to the `pg` driver). |
| `BETTER_AUTH_SECRET` | Random string, e.g. `openssl rand -base64 32`. |
| `BETTER_AUTH_URL` | `http://localhost:3000` locally, your Vercel URL in production. |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | Google OAuth client (type Web). Redirect URI: `<BETTER_AUTH_URL>/api/auth/callback/google`. |
| `ALLOWED_EMAILS` | The two Google emails allowed in, comma separated. Anyone else lands on "This list is private". |
| `BLOB_READ_WRITE_TOKEN` | From the Vercel Blob store connected to the project. Needed for photos. |
| `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY` | Run `npm run vapid:generate` once and copy both keys. |
| `VAPID_SUBJECT` | `mailto:` address push services can contact, e.g. `mailto:you@example.com`. |

Never commit `.env.local` or real secrets.

## Deploying to Vercel

1. Import the GitHub repo into Vercel.
2. Storage tab: connect a **Blob** store (this adds `BLOB_READ_WRITE_TOKEN`).
3. Add the other variables above for Production (and Preview if you use it). Set `BETTER_AUTH_URL` to the production URL.
4. In Google Cloud, add `https://<your-app>.vercel.app/api/auth/callback/google` as an authorized redirect URI.
5. Run the migrations against Neon once from your machine: `DATABASE_URL=<neon url> npm run db:migrate && DATABASE_URL=<neon url> npm run db:seed`.

## Putting it on your phone

**iPhone (iOS 16.4 or later)**

1. Open the site in **Safari** and sign in.
2. Tap **Share**, then **Add to Home Screen**, then **Add**.
3. Open Date Ideas from the new Home Screen icon.
4. Go to **Settings → Notifications** and tap **Turn on notifications**. (iPhone only allows this from the installed app.)

**Pixel / Android**

1. Open the site in Chrome and sign in.
2. Tap **Install** when Chrome offers it (or menu ⋮ → **Add to Home screen**).
3. Settings → Notifications → **Turn on notifications**.

Each of you should add your mobile number in **Settings → You** so "Request this date" can open Messages with the right recipient.

## Scripts

| Command | |
| --- | --- |
| `npm run dev` | Dev server |
| `npm run build` / `npm start` | Production build / server |
| `npm run lint` / `npm run typecheck` | ESLint / TypeScript |
| `npm test` | Unit tests (Vitest) |
| `npx playwright test` | End-to-end tests against a local Postgres (run `npm run build` first) |
| `npm run db:generate` | New migration after changing `src/db/schema.ts` |
| `npm run db:migrate` / `npm run db:seed` | Apply migrations / seed categories |
| `npm run vapid:generate` | Generate Web Push keys |

## Notes

- Photos are uploaded to a **public** Vercel Blob store with random, unguessable URLs. Anyone with a photo's exact URL could open it, but the URLs are never listed anywhere public.
- Photos are resized in the browser to about 1600px and under 500 KB before upload, to stay well inside the free Blob limits.
- Deleted ideas stay in **Settings → Recently deleted** for 30 days.
