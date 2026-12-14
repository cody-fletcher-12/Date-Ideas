# Product

<!-- impeccable:product-schema 1 -->

> Written from the product brief in docs/PLAN.md ("Product brief for /impeccable init"), which Cody approved. No separate interview round was run.

## Platform

web

## Users

Two people in a relationship: Cody (iPhone) and his girlfriend (Google Pixel 8). They use it on their phones, usually on the couch planning, or out together deciding what to do right now. Each is signed in with their own Google account and sees the same shared list.

## Product Purpose

A shared list of date ideas. Either person adds ideas, sees who added each one, filters by category, marks dates done (with date, rating and notes) and can do them again, picks a random date, and asks the other person out by text. Success is that the list gets used: ideas are captured when they come up, and picking a date night is quick and fun.

## Positioning

It belongs to exactly two people. Every idea carries who added it, and every completed date becomes a small memory (date, stars, notes, photos) rather than a ticked box. Done ideas stay on the list.

## Operating Context

- Installed to the home screen as a PWA; should feel like an app, not a website.
- One-handed use with a bottom nav (List, Add, Surprise, Settings).
- Push notifications when the partner adds an idea, completes a date or requests a date, each with its own toggle.
- "Request this date" opens the phone's Messages app with a pre-written text.

## Capabilities and Constraints

- Mobile-first at 390px (iPhone) and 412px (Pixel 8) wide; tap targets at least 44px.
- Light and dark mode.
- Next.js App Router, Tailwind CSS, shadcn/ui components (copied into src/components/ui), lucide-react icons.
- Category colours must stay readable with good contrast in both modes.
- Starting categories: Activity, Food spot, Photography, Chill night. Users can add, rename, recolour, pick an emoji, reorder and delete categories.
- Free tiers only (Vercel Hobby, Neon, Vercel Blob).

## Brand Commitments

- Feel: warm, personal and playful, like a shared scrapbook, not a productivity tool.
- Avoid: generic SaaS look (Inter everywhere, purple gradients, cards inside cards).

## Evidence on Hand

No real ideas or photos yet; the couple adds their own. Do not invent sample content in the shipped app.

## Product Principles

1. Two people, one list: always show who did what, with their name and colour.
2. Nothing is lost: completed ideas stay, deleted ideas are recoverable for 30 days.
3. Fast to capture: adding an idea takes a title and a category; everything else is optional.
4. Make deciding fun: filters, a random picker, and a one-tap text to ask the other person.

## Accessibility & Inclusion

Tap targets at least 44px, contrast at least 4.5:1 for text, works in light and dark mode, respects reduced motion.
