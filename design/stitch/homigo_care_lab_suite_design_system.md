---
version: alpha
name: Homigo Care Lab Suite
description: Premium clinical glass design system for a desktop pathology laboratory app
colors:
  primary: "#09677E"
  ink: "#0B3B45"
  ink-soft: "#4A6670"
  aqua: "#22B3BE"
  coral: "#FD7C41"
  coral-text: "#B8481A"
  gold: "#F8BC3C"
  night: "#06333F"
  canvas: "#F4FAFB"
  surface: "#FFFFFF"
  border: "#D6E8EB"
  success: "#067647"
  success-soft: "#E6F6EE"
  warning: "#8A5300"
  warning-soft: "#FFF4DB"
  high: "#B42318"
  high-soft: "#FEECEB"
  low: "#1D4ED8"
  low-soft: "#EAF0FF"
typography:
  display:
    fontFamily: Figtree
    fontSize: 32px
    fontWeight: 700
    lineHeight: 1.15
  title:
    fontFamily: Figtree
    fontSize: 20px
    fontWeight: 650
    lineHeight: 1.3
  body:
    fontFamily: Figtree
    fontSize: 14px
    fontWeight: 450
    lineHeight: 1.5
  label:
    fontFamily: Figtree
    fontSize: 12px
    fontWeight: 600
    lineHeight: 1.3
rounded:
  sm: 10px
  md: 14px
  lg: 20px
  xl: 28px
spacing:
  xs: 4px
  sm: 8px
  md: 12px
  lg: 16px
  xl: 24px
  xxl: 32px
motion:
  press:
    duration: 100ms
    timingFunction: ease-out
  hover:
    duration: 160ms
    timingFunction: ease-out
  page:
    duration: 280ms
    timingFunction: cubic-bezier(0.22, 1, 0.36, 1)
  count-up:
    duration: 900ms
    timingFunction: cubic-bezier(0.22, 1, 0.36, 1)
components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.surface}"
    rounded: "{rounded.md}"
    height: 42px
  button-accent:
    backgroundColor: "{colors.coral}"
    textColor: "#3A1605"
    rounded: "{rounded.md}"
    height: 42px
  input:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.sm}"
    height: 40px
  card:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.lg}"
    padding: 20px
---

## Overview
Homigo Care, "Because Care Begins at Home". Calm, warm, precise. A premium Apple-like desktop product for laboratory staff who work in it all day. Desktop only.

## Colors
Use a 60-30-10 balance: 60% canvas and white, 30% teal family (primary, night, aqua), 10% coral and gold. Coral is the brand action colour and is never an alert. Clinical results use high (red), low (blue) and success (green), always with a text label. White text never sits on coral or gold. Small coral text uses coral-text.

## Typography
Figtree everywhere. Tabular numerals for money, IDs, dates and results. No text below 12px.

## Layout
Primary frame 1380x850. Minimum 1180x700 without horizontal scroll. 248px sidebar, 64px top bar, 12-column grid, 24px page padding, 16px gaps, 8px spacing rhythm.

## Elevation & Depth
Glass is for the navigation layer: sidebar, top bar, popovers, modals and hero KPI cards. Glass is white at 62-78% opacity, 24px backdrop blur, 1px white inner highlight, shadow 0 12px 32px rgba(6,51,63,0.10). Tables, forms, result entry and printed pages stay solid white. Behind the glass sit two very soft aurora glows, aqua top right and coral bottom left.

## Shapes
Inputs 10px, buttons 14px, cards 20px, modals 28px, status chips fully round.

## Motion & Micro-interaction
Press scales to 0.97. Hover lifts 2px. Pages fade and rise 8px. KPIs count up once. Charts draw once. Only the small ECG line loops. Respect prefers-reduced-motion. Motion never delays typing or saving.

## Voice & Content Strategy
English UI, short verb labels. Rupees as "Rs. 1,250". Dates as DD-MM-YYYY. Sample data is fictional.

## Components
Glass nav pill with a 3px aqua indicator. Buttons: primary teal, accent coral (one per screen), quiet white, danger red outline. Tables: 44px rows, sticky header, hover tint. Line icons, 1.75px stroke, one family.

### Component Kit files

Styled HTML sticker sheets in `components/`, with `<!-- COMPONENT: name -->`
comment markers. Read each file before use.

- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **Card** → `@components/card.html` — `card-elevated`, `card-action`, `card-interactive`, `card-interactive-2`
- **Input Field** → `@components/input-field.html` — `input-field-text`, `input-field-icon`
- **Table** → `@components/table.html` — `table-standard`, `table-interactive`, `table-selectable`
- **Typography** → `@components/typography.html` — `typography-display`, `typography-body`, `typography-label`

## Do's and Don'ts
- Do keep the same shell, spacing, radius and colours on every screen.
- Do use the uploaded logo exactly as supplied.
- Don't invent new colours, fonts, fields or menu items.
- Don't use purple or neon gradients, emoji, stock photos or lorem ipsum.
- Don't put blur behind tables or result values.
- Don't redesign the shell of an earlier screen.
