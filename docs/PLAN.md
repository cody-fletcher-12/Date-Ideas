# Date Ideas App build plan

Dec 13, 2026 · @Cody

## Overview

Build a free, installable web app (a PWA) where Cody and his girlfriend share one list of date ideas, see who added each one, filter by category, and mark dates done without losing them. It runs on both phones (iPhone and Pixel 8) from one Next.js codebase hosted on Vercel, with data in Neon Postgres.

**Goals**

- One shared list for exactly two people, each signed in with Google.
- Every idea shows who added it, its categories, and optional cost, location, link, notes and photos.
- Completing a date adds a log entry (date, rating, notes) and a Completed tag; the idea stays on the list and can be done again.
- Filter by category, completed or not, and who added it; search by text.
- Push notifications for new ideas and date requests, each with an on/off toggle per person.
- A "Request this date" button that opens a pre-written text message to the other person.
- A "Pick a random date" button that respects the current filters.

**Out of scope for v1:** App Store or Play Store apps, more than one couple, and importing the Notes list (ideas are added by hand; a paste-import is listed as an optional later phase).

## Features

### Sign-in and access

- Sign in with Google. Only two email addresses, set in an `ALLOWED_EMAILS` environment variable, can get in; anyone else sees an "access denied" page.
- Each user has a display name, an avatar (from Google) and a colour, used to show who added or completed something.

### The list

- Main screen is a scrollable list of idea cards: title, category chips, who added it (avatar + name), cost level, and a Completed badge with a "done 2x" count if it has been done.
- Filters (combinable): category (multi-select), status (All / Not done yet / Completed), added by (Anyone / Me / Partner), and a text search over title, notes and location.
- Sort: newest first (default), oldest first, recently completed, or A to Z.
- Filter and sort choices are kept in the URL so a refresh or a shared link keeps them.

### Ideas

- Add or edit an idea with: title (required), categories (one or more, required), description/notes, cost level (Free, Cheap, Moderate, Splurge), estimated cost (optional number), location name, address or Google Maps link, website/link, and photos.
- Both people can edit or delete any idea. Delete asks for confirmation and is a soft delete (recoverable from a "Recently deleted" view for 30 days).
- Idea detail page shows all fields, photos, the full completion history, and the "Request this date" button.

### Categories

- Starting categories: Activity, Food spot, Photography, Chill night.
- Either person can add, rename, recolour (and pick an emoji for) or delete categories from a Settings screen. Deleting a category removes it from ideas but never deletes the ideas.

### Completing a date

- "Mark as done" opens a short sheet: date (defaults to today), rating 1 to 5 stars, optional notes, optional photos.
- Each completion is saved as its own log entry, so an idea can be done any number of times. The idea gets a Completed tag as soon as it has at least one entry and never leaves the list.
- "Do it again" is simply marking it done again later. A completion can be edited or removed (undo).
- Completed status, rating and history show for both people.

### Random date picker

- A "Surprise us" button picks a random idea from the currently filtered list (for example, only Food spot ideas not done yet), with a re-roll button and a shortcut to request it.

### Notifications and date requests

- Push notifications when the partner adds an idea, completes a date, or requests a date. Each person can switch each type on or off, plus a master toggle.
- "Request this date" opens the phone's Messages app with a pre-written text to the partner. Details are in the Notifications and date requests section.

### Later (optional)

- Paste-import: paste the Notes list, one idea per line, pick a default category, review, then save.
- Stats page: dates done per month, favourite categories, top-rated dates.

## Tech stack and hosting

A PWA is the right fit: one codebase works on iPhone and Pixel, installs to the home screen like an app, supports push notifications on both, and avoids App Store fees and review. Everything below stays on free tiers for two users.

| Layer | Choice | Why |
| --- | --- | --- |
| Framework | Next.js (latest, App Router), TypeScript | Cody knows it; Server Components and Server Actions mean no separate API |
| Hosting | Vercel Hobby (free) | Native Next.js host, preview deploys per branch |
| Database | Neon Postgres (free plan) | Cody has used it; serverless driver works on Vercel |
| ORM and migrations | Drizzle ORM + drizzle-kit, `@neondatabase/serverless` driver | Typed schema in code, simple SQL migrations |
| Auth | [Better Auth](https://www.better-auth.com) with the Google provider and Drizzle adapter | Auth.js/NextAuth is in maintenance mode and its team points new projects to Better Auth ([LogRocket, 2026](https://blog.logrocket.com/best-auth-library-nextjs-2026/)) |
| UI | Tailwind CSS + shadcn/ui, lucide-react icons | Fast, mobile-friendly components (sheets, dialogs, chips) |
| Forms and validation | react-hook-form + zod | Same zod schemas validate on client and in Server Actions |
| Photos | Vercel Blob, client uploads, images resized in the browser to about 1600px before upload | Hobby includes 1 GB storage, 2,000 uploads and 10 GB transfer a month, and never bills; it pauses if exceeded ([Vercel Blob pricing](https://vercel.com/docs/vercel-blob/usage-and-pricing)) |
| Push notifications | Web Push with VAPID keys, `web-push` npm package, a service worker | Free, no third-party service; works on Android Chrome and on iOS 16.4+ once the app is added to the Home Screen |
| PWA | `app/manifest.ts` + a hand-written service worker (`public/sw.js`) | Next.js supports manifests natively; the service worker only needs push and basic offline shell |
| Testing | Vitest for logic, Playwright for a few end-to-end flows | Keeps the build-from-plan session honest |

**Keeping both phones in sync.** Mutations go through Server Actions that call `revalidatePath`. The list also refreshes when the app regains focus and every 30 seconds while open. Real-time sockets are not needed for two people.

**Free-tier fit.** Two users, a few hundred ideas and some photos sit far below Neon's free storage and compute limits and Vercel Hobby limits. Photos are the only thing that could hit a cap, which is why they are resized before upload.

**Alternatives considered.** Supabase (database, auth, storage and realtime in one) would also work for free, but Cody already knows Neon and Vercel, so the plan stays there. Native apps (Expo/React Native) were ruled out because the iPhone build needs a paid Apple developer account to install outside of testing.

## Data model

One shared list, so there is no "couple" or "list" table: every signed-in user sees every idea. Better Auth generates its own `user`, `session`, `account` and `verification` tables; the app adds the tables below. All ids are UUIDs and all timestamps are `timestamptz`.

**Completed is derived, not stored.** An idea is completed when it has at least one row in `completion`. This keeps "do it again" natural (add another row) and avoids a flag drifting out of sync.

```sql
-- Extra columns on Better Auth's user table (additionalFields)
user.display_name   text
user.color          text        -- hex, used for avatar ring / "added by" chip
user.phone          text        -- E.164, e.g. +14165550123; partner's texts go here

category
  id            uuid pk
  name          text unique not null
  emoji         text
  color         text
  sort_order    int  default 0
  created_by    uuid fk -> user.id
  created_at    timestamptz default now()

idea
  id            uuid pk
  title         text not null
  description   text                    -- notes
  cost_level    text check in ('free','cheap','moderate','splurge')
  est_cost      numeric(10,2)
  location_name text
  address       text
  maps_url      text
  link_url      text
  created_by    uuid fk -> user.id not null
  created_at    timestamptz default now()
  updated_at    timestamptz default now()
  deleted_at    timestamptz             -- soft delete

idea_category                           -- many-to-many
  idea_id       uuid fk -> idea.id on delete cascade
  category_id   uuid fk -> category.id on delete cascade
  primary key (idea_id, category_id)

completion                              -- one row per time a date was done
  id            uuid pk
  idea_id       uuid fk -> idea.id on delete cascade
  done_on       date not null
  rating        smallint check (rating between 1 and 5)
  notes         text
  marked_by     uuid fk -> user.id not null
  created_at    timestamptz default now()

photo
  id            uuid pk
  idea_id       uuid fk -> idea.id on delete cascade
  completion_id uuid fk -> completion.id on delete cascade  -- null = photo of the idea itself
  blob_url      text not null
  width, height int
  uploaded_by   uuid fk -> user.id
  created_at    timestamptz default now()

push_subscription                       -- one per device/browser
  id            uuid pk
  user_id       uuid fk -> user.id on delete cascade
  endpoint      text unique not null
  p256dh        text not null
  auth          text not null
  user_agent    text
  created_at    timestamptz default now()

notification_pref                       -- one row per user
  user_id            uuid pk fk -> user.id
  enabled            boolean default true   -- master toggle
  on_new_idea        boolean default true
  on_completion      boolean default true
  on_date_request    boolean default true

date_request                            -- history of requests sent in-app
  id            uuid pk
  idea_id       uuid fk -> idea.id
  from_user     uuid fk -> user.id
  to_user       uuid fk -> user.id
  proposed_for  date                    -- optional
  message       text
  created_at    timestamptz default now()
```

**Indexes:** `idea(created_at desc) where deleted_at is null`, `completion(idea_id, done_on desc)`, `idea_category(category_id)`, and a trigram or simple `ilike` search on `idea.title` and `idea.description` (fine at this size).

**Seed data:** the four starting categories (Activity, Food spot, Photography, Chill night), each with a colour and emoji.

## Notifications and date requests

### Push notifications

1. On first launch from the Home Screen, a Settings card offers "Turn on notifications". The permission prompt must come from that tap (iOS requires a user gesture).
2. The browser returns a push subscription; the app saves it in `push_subscription` via a Server Action.
3. When a user adds an idea, completes a date or sends a date request, the Server Action looks up the partner's `notification_pref`. If the master toggle and that event's toggle are on, it sends a push to each of the partner's subscriptions with `web-push`.
4. The service worker shows the notification; tapping it opens the idea's page.
5. A push endpoint that returns 404 or 410 is deleted (the user uninstalled or revoked permission).

**Toggles** live on the Settings screen: a master "Notifications" switch plus one switch each for New ideas, Completed dates and Date requests. Turning the master off keeps subscriptions but sends nothing.

**iPhone setup (one time):** open the site in Safari, Share, "Add to Home Screen", then open it from the Home Screen icon and turn notifications on. iOS 16.4 or later is required. The app should show these steps when it detects iOS Safari not running as an installed app. The Pixel works from Chrome directly, and Chrome offers an Install prompt.

### "Request this date" text message

The button sends a real text from the user's own phone, for free, by opening the Messages app with the partner's number and a pre-written message filled in. The user just taps Send. No SMS service (such as Twilio) is needed.

1. Tapping "Request this date" on an idea opens a small sheet with the message preview and an optional "When?" date.
2. The message comes from a template each person can edit in Settings. Default:

   `Hey {partner}! I'd love to do "{title}" with you{date}. Are you in? 💕 {link}`

   `{date}` becomes " on Saturday, Dec 20" when a date is picked, otherwise nothing. `{link}` is the idea's URL in the app.
3. "Send text" builds an `sms:` link to the partner's `user.phone` and opens it. iPhone uses `sms:+14165550123&body=...` and Android uses `sms:+14165550123?body=...`, with the body URL-encoded; detect the platform from the user agent.
4. At the same time the app saves a `date_request` row and sends the partner a push notification (if they have Date requests on), so the request also shows inside the app.
5. A secondary "Share…" option uses the Web Share API so the request can go through WhatsApp or anything else.

If the partner's phone number is not set yet, the button links to Settings to add it.

## Design workflow with Impeccable

[Impeccable](https://github.com/pbakaus/impeccable) is a set of design skills for Claude Code that steers how the UI looks and reviews it before it ships. It is used in every phase that touches the UI: plan a screen with `shape`, build it, then review it with `critique` and `audit` and fix what they find. Full docs: [impeccable.style/docs](https://impeccable.style/docs).

### Setup (Phase 1)

1. From the repo root run `npx impeccable install`, and say yes to the design hook so every UI file Claude edits is scanned automatically.
2. Reload Claude Code and run `/impeccable init`. It writes `PRODUCT.md`, which every later command reads. Give it the product brief below.
3. After the app shell and first screens exist (end of Phase 3), run `/impeccable document` to capture the visual system in `DESIGN.md`, so later screens stay consistent.

### Product brief for `/impeccable init`

- **Who:** two people in a relationship, one on an iPhone and one on a Pixel 8. Used on phones, often on the couch or out deciding what to do.
- **What it does:** a shared list of date ideas; add ideas, see who added them, filter by category, mark dates done and do them again, pick a random date, request a date by text.
- **Feel:** warm, personal and playful, like a shared scrapbook, not a productivity tool. Should feel like an installed app (PWA), not a website.
- **Constraints:** mobile-first at 390 to 412px wide, one-handed use with the bottom nav, tap targets at least 44px, light and dark mode, Tailwind + shadcn/ui, readable category colours with good contrast.
- **Avoid:** generic SaaS look (Inter everywhere, purple gradients, cards inside cards).

### Commands by phase

| Phase | Impeccable step |
| --- | --- |
| 1. Setup and sign-in | `install`, `init`; `/impeccable shape the login screen and app shell` before building them |
| 3. Ideas list | `/impeccable shape the idea list and add-idea form` before coding; after: `critique the idea list`, then `document` |
| 4. Completing dates | `shape the mark-as-done sheet`; after: `critique the idea detail page` |
| 5. Filters and random picker | `critique the filter bar`; `delight the surprise-us picker` |
| 6. Photos | `adapt the photo grid` for both phone sizes |
| 7. PWA and notifications | `onboard the install and notification setup` (first-run and the iPhone Add to Home Screen steps) |
| 8. Date requests | `clarify the request-a-date message and sheet` |
| 9. Polish | `audit` the whole app and fix P0 and P1 findings; `harden` forms and empty states; `animate` key interactions; `polish` each main screen last |

### Rules for the build session

- Target one screen or component per command; narrow targets give better results than "the whole app".
- A phase that changes UI is not done until `critique` on its main screen has no unresolved high-priority issues.
- Add `npx impeccable detect --github src/` to a GitHub Actions workflow so pull requests are checked too, and scan the running dev server (`npx impeccable detect http://localhost:3000`) for contrast and text-size checks that need a rendered page.
- `/impeccable live` is fine for trying variants on the local dev server only; never use it against the deployed site.

## Build phases

Build in this order, one phase per pull request. Each phase ends with something usable on both phones and a short checklist that must pass before moving on.

### Phase 0: Accounts and keys (Cody, about 20 minutes)

- [ ] Create a Neon project and copy the pooled `DATABASE_URL`.
- [ ] Create a Google Cloud OAuth client (Web). Authorized redirect URIs: `http://localhost:3000/api/auth/callback/google` and the Vercel URL's equivalent.
- [ ] Import the GitHub repo into Vercel; add a Blob store to the project.
- [ ] Collect both Google email addresses and both phone numbers.

### Phase 1: Project setup and sign-in

- Scaffold Next.js (App Router, TypeScript, Tailwind, ESLint), add shadcn/ui, Drizzle, Better Auth.
- `.env.example` with `DATABASE_URL`, `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `ALLOWED_EMAILS`, `BLOB_READ_WRITE_TOKEN`, `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT`.
- Google sign-in with an allowlist check; middleware redirects signed-out users to `/login`.
- Install Impeccable and run /impeccable init (see Design workflow), then shape and build the mobile layout shell: top bar, bottom nav (List, Add, Surprise, Settings).
- **Done when:** both people can sign in on their phones, a third Google account is refused, and it is deployed on Vercel.

### Phase 2: Data model and categories

- Drizzle schema for all tables in the Data model section, first migration, seed script for the four categories.
- Settings > Categories: add, rename, recolour, emoji, reorder, delete.
- Settings > Profile: display name, colour, phone number.
- **Done when:** categories can be managed from either phone and changes show on the other after a refresh.

### Phase 3: Ideas list (core)

- Add/edit idea form (title, categories, notes, cost level, estimated cost, location, maps link, link) with zod validation.
- List screen with idea cards showing added-by avatar and category chips; idea detail page; soft delete with confirmation and a Recently deleted view.
- **Done when:** both people can add, edit and delete ideas, and each card shows who added it.

### Phase 4: Completing dates

- "Mark as done" sheet (date, rating, notes), completion history on the detail page, edit/undo a completion.
- Completed badge and "done Nx" count on cards.
- **Done when:** marking a date done on one phone shows as completed on the other, and marking it done again adds a second history entry.

### Phase 5: Filters, search, sort and random picker

- Category multi-select, status (All / Not done / Completed), added by, text search, sort options, all stored in URL search params.
- "Surprise us" picks from the filtered set, with re-roll.
- **Done when:** "Food spot + Not done yet" shows only matching ideas and the random picker only picks from them.

### Phase 6: Photos

- Client-side resize to about 1600px JPEG, Vercel Blob client upload, photo grid on idea and completion, delete photo (also deletes the blob).
- **Done when:** a photo taken on either phone shows on both, and uploads stay under 500 KB each.

### Phase 7: PWA install and push notifications

- `app/manifest.ts` (name, icons 192/512 and maskable, `display: standalone`, theme colour), service worker registration, iOS "Add to Home Screen" helper.
- VAPID key generation script, subscribe/unsubscribe actions, notification preferences screen with master and per-type toggles, `sendPushToPartner()` helper called from the add-idea, complete and request actions; prune dead subscriptions.
- **Done when:** the app installs on both phones, the partner gets a notification for each event type, and each toggle stops its notifications.

### Phase 8: Date requests

- "Request this date" sheet, editable message template in Settings, platform-specific `sms:` link, Web Share fallback, `date_request` row + push.
- **Done when:** tapping Send on the iPhone opens Messages addressed to the Pixel with the filled-in text, and vice versa.

### Phase 9: Polish

- Empty states, loading skeletons, error toasts, dark mode, refresh-on-focus and 30-second polling, basic Playwright tests for sign-in, add idea, complete and filter, then the Impeccable audit, harden and polish pass.

### Phase 10 (optional): Extras

- Paste-import of the Notes list, stats page.

## Notes for the Claude Code session

Paste this plan into the session (or save it as `docs/PLAN.md` in the repo) and start with: "Build Phase 1 of docs/PLAN.md, then stop for review."

- The repo `cody-fletcher-12/Date-Ideas` is empty; start from `create-next-app`.
- Check current docs for Next.js, Better Auth, Drizzle and Vercel Blob before writing setup code; APIs change often.
- Work one phase per branch and pull request, and run lint, type check and tests before each PR.
- Never commit `.env` files or secrets; keep `.env.example` up to date.
- Every Server Action must check the session and the email allowlist, not just the middleware.
- Design mobile-first at 390px wide (iPhone) and 412px (Pixel 8); tap targets at least 44px.
- Write a `README.md` with local setup, environment variables, and the one-time iPhone "Add to Home Screen" steps.
- Add a `CLAUDE.md` summarising the stack and conventions so later sessions stay consistent, including: read PRODUCT.md and DESIGN.md before UI work and follow the Impeccable steps for each phase.

## Sources

- [Vercel Blob pricing and Hobby limits](https://vercel.com/docs/vercel-blob/usage-and-pricing)
- [Best auth library for Next.js in 2026 (LogRocket)](https://blog.logrocket.com/best-auth-library-nextjs-2026/)
- [PWA iOS limitations and Safari support (MagicBell)](https://www.magicbell.com/blog/pwa-ios-limitations-safari-support-complete-guide)
- [Impeccable README](https://github.com/pbakaus/impeccable)
