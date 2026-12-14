---
name: Date Ideas
description: A shared scrapbook of date ideas for two people.
colors:
  blush-paper: "oklch(0.968 0.018 18)"
  card-white: "oklch(0.995 0.005 20)"
  ink: "oklch(0.24 0.03 25)"
  ink-muted: "oklch(0.47 0.035 25)"
  tomato: "oklch(0.56 0.17 30)"
  tomato-ink: "oklch(0.985 0.01 75)"
  blush-accent: "oklch(0.915 0.045 22)"
  espresso: "oklch(0.2 0.014 45)"
  espresso-card: "oklch(0.245 0.016 45)"
  coral-dark: "oklch(0.7 0.15 32)"
typography:
  display:
    fontFamily: "Fraunces, ui-serif, Georgia, serif"
    fontWeight: 600
    lineHeight: 1.05
    letterSpacing: "-0.015em"
    fontVariation: "'SOFT' 100, 'WONK' 1"
  title:
    fontFamily: "Fraunces, ui-serif, Georgia, serif"
    fontSize: "1.2rem"
    fontWeight: 600
    lineHeight: 1.3
  body:
    fontFamily: "Figtree, ui-sans-serif, system-ui, sans-serif"
    fontSize: "15px"
    fontWeight: 400
    lineHeight: 1.5
  label:
    fontFamily: "Figtree, ui-sans-serif, system-ui, sans-serif"
    fontSize: "14px"
    fontWeight: 600
rounded:
  chip: "9999px"
  control: "14px"
  card: "16px"
  panel: "24px"
spacing:
  page-x: "16px"
  stack: "12px"
  section: "32px"
components:
  button-primary:
    backgroundColor: "{colors.tomato}"
    textColor: "{colors.tomato-ink}"
    rounded: "{rounded.control}"
    height: "44px"
  button-outline:
    backgroundColor: "{colors.card-white}"
    textColor: "{colors.ink}"
    rounded: "{rounded.control}"
    height: "44px"
  idea-card:
    backgroundColor: "{colors.card-white}"
    textColor: "{colors.ink}"
    rounded: "{rounded.card}"
    padding: "14px"
  category-chip:
    rounded: "{rounded.chip}"
    height: "24px"
    padding: "0 10px"
---

# Design System: Date Ideas

## Overview

A shared scrapbook, not a productivity tool. Blush "letter paper" background, white cards like pasted-in notes, a soft wonky serif (Fraunces with SOFT and WONK on) for anything that is the couple's own words (idea titles, page titles), and a friendly rounded sans (Figtree) for everything functional. One tomato-red accent carries primary actions only. Dark mode is warm espresso, for the couch at night.

The blush background is deliberate: the brief asks for warm and personal, and it reads as letter paper. The Impeccable detector flags any warm off-white as a reflex choice; here it is the chosen world, so that finding is accepted.

## Colors

### Primary
Tomato (`--primary`) is the only saturated UI colour: the main button on each screen, the active nav item, the selected sort option. Never decoration.

### Neutral
Blush paper (`--background`), white cards (`--card`), warm ink text. Secondary text uses `--muted-foreground`, a tinted brown, never grey.

### Swatches (people and categories)
Ten named swatches in `globals.css`: rose, tomato, tangerine, honey, sage, teal, sky, lilac, plum, cocoa. Each has three tones: `--swatch-x` (dots, rings, stars), `--swatch-x-bg` (chip tint) and `--swatch-x-fg` (text on the tint, at least 4.5:1). Use them through `data-swatch="sage"` and `bg-[var(--sw-bg)] text-[var(--sw-fg)]`. Sage always means "done". Honey is the star colour.

### Named Rules
- Who did it is always shown with the person's avatar ringed in their own swatch.
- Categories are always chips in their swatch with their emoji.

## Typography

### Hierarchy
- Page title: Fraunces 600, 1.6rem in the top bar, 2.1rem on the home list.
- Idea title: Fraunces 600, 1.2rem on cards, 2rem on the detail page and Surprise card.
- Body: Figtree 15px. Labels: Figtree 600 14px. Numbers use `tabular`.

## Layout

Single column, max width 36rem, 16px side padding. Sticky blurred top bar (56px), fixed bottom nav (64px + safe area) with Ideas, Add (pill), Surprise, Settings. Primary actions sit within thumb reach: full-width buttons at the bottom of forms and sheets.

## Elevation & Depth

Cards have a hairline border plus a low, soft, offset shadow in light mode; no shadows in dark mode (borders only). Sheets slide up from the bottom with a 24px top radius.

## Shapes

Chips are pills. Controls are 14px radius, cards 16px, sheets and hero panels 24px.

## Components

- Buttons: shadcn Button, default height 44px (`h-11`), `lg` 48px, icon buttons 44px square.
- Sheets (bottom) for short tasks: Mark as done, Request date, Filters. Alert dialogs only for destructive confirmation.
- Segmented control (`components/segmented.tsx`) for 2 to 4 exclusive options.
- Skeletons, not spinners, while pages stream in.

## Do's and Don'ts

- Do keep tap targets at least 44px.
- Do write copy in the couple's voice ("Ask Sam out", "Did it again?").
- Don't add purple gradients, glass panels, or cards inside cards.
- Don't use colour alone for state: "Done" is a sage chip with a check and text.
