# Date Ideas: notes for Claude

@AGENTS.md

Shared date-ideas PWA for exactly two people. Full plan: docs/PLAN.md. Product brief: PRODUCT.md. Visual system: DESIGN.md.

## Stack and conventions

- Next.js 16 App Router with **Cache Components** on. Pages read the session, so any data access must sit inside `<Suspense>` (pattern: page renders static chrome and a Suspense-wrapped async child). `middleware` is now `src/proxy.ts`.
- Data: Drizzle ORM. Schema in `src/db/schema.ts`; after changing it run `npm run db:generate` and commit the SQL in `drizzle/`. `src/db/index.ts` uses Neon's HTTP driver for Neon URLs and `pg` for any other URL. No interactive transactions (Neon HTTP doesn't support them).
- Read queries live in `src/lib/data.ts`. In raw `sql` subqueries, qualify columns explicitly (`"idea"."id"`): Drizzle leaves columns unqualified in single-table selects.
- Mutations are Server Actions in `src/app/actions/*`. **Every action starts with `await requireUser()`** (checks session and the `ALLOWED_EMAILS` allowlist), validates with the zod schemas in `src/lib/validation.ts`, returns `ActionResult`, and calls `revalidatePath("/", "layout")`.
- Completed is derived: an idea is done if it has rows in `completion`. Delete is soft (`idea.deleted_at`), purged after 30 days.
- Filters live in the URL (`src/lib/filters.ts`, pure and unit tested).
- Push: `sendPushToPartner()` in `src/lib/push.ts`, never throws. Service worker: `public/sw.js`.
- UI: Tailwind v4 + shadcn/ui components copied into `src/components/ui` (the shadcn registry was unreachable from the build session, so they were copied from the shadcn repo; `npx shadcn add` works normally on your machine). Icons: lucide-react.
- Colours for people and categories are named swatches (`src/lib/palette.ts`, CSS vars in `globals.css`), used via `data-swatch="sage"` and `bg-[var(--sw-bg)] text-[var(--sw-fg)]`.
- Mobile first at 390px and 412px, tap targets at least 44px (buttons default to h-11).

## Design workflow

Read PRODUCT.md and DESIGN.md before UI work and follow the Impeccable steps for each phase in docs/PLAN.md (`/impeccable shape`, `critique`, `audit`, `polish`). The skill is installed in `.claude/skills/impeccable` and its design hook is wired in `.claude/settings.json`.

## Checks before pushing

`npm run lint && npm run typecheck && npm test && npm run build`, then `npx playwright test` against a local Postgres. Never commit `.env*` files except `.env.example`.
