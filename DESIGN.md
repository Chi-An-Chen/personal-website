---
name: Chi-An Chen
description: A bilingual portfolio where the hyphen in Chi-An switches between research and engineering.
colors:
  accent: "#8cbbff"
  gold: "#ffad74"
  course: "#c3b8ff"
  copied: "#b7f3e3"
  paper: "#070f21"
  poster: "#060d1d"
  curtain: "#060b1b"
  ink: "#f2f6ff"
  muted: "#b1bfd6"
  line: "#c6deff26"
  surface: "#111e35"
  engineering-paper: "#170d0d"
  engineering-ink: "#fff5eb"
  engineering-muted: "#d1bba9"
  engineering-line: "#ffe1c726"
  engineering-surface: "#281816"
typography:
  display:
    fontFamily: 'Baskerville, "Baskerville Old Face", Baskervville, "Times New Roman", serif'
    fontSize: "min(12.08vw, 19.34svh, 210px)"
    fontWeight: 400
    lineHeight: 0.94
    letterSpacing: "-0.039em"
  question:
    fontFamily: 'Baskerville, "Baskerville Old Face", Baskervville, "Times New Roman", serif'
    fontSize: "min(7.3vw, 12svh, 134px)"
    fontWeight: 400
    lineHeight: 1.07
    letterSpacing: "-0.041em"
  headline:
    fontFamily: 'Baskerville, "Baskerville Old Face", Baskervville, "Times New Roman", serif'
    fontSize: "clamp(2.5rem, 4.6vw, 4.25rem)"
    fontWeight: 400
    lineHeight: 1.1
    letterSpacing: "-0.037em"
  headline-zh:
    fontFamily: '"Helvetica Neue", -apple-system, BlinkMacSystemFont, "Segoe UI", Arial, "PingFang TC", "Microsoft JhengHei", sans-serif'
    fontSize: "clamp(2rem, 3.85vw, 3.5rem)"
    fontWeight: 600
    lineHeight: 1.28
    letterSpacing: "-0.025em"
  project-name:
    fontFamily: '"Helvetica Neue", -apple-system, BlinkMacSystemFont, "Segoe UI", Arial, "PingFang TC", "Microsoft JhengHei", sans-serif'
    fontSize: "clamp(1.5rem, 2.24vw, 2rem)"
    fontWeight: 500
    lineHeight: 1.2
    letterSpacing: "-0.035em"
  body:
    fontFamily: '"Helvetica Neue", -apple-system, BlinkMacSystemFont, "Segoe UI", Arial, "PingFang TC", "Microsoft JhengHei", sans-serif'
    fontSize: "100%"
    fontWeight: 400
    lineHeight: 1.55
    letterSpacing: "-0.012em"
  body-zh:
    fontFamily: '"Helvetica Neue", -apple-system, BlinkMacSystemFont, "Segoe UI", Arial, "PingFang TC", "Microsoft JhengHei", sans-serif'
    fontSize: "100%"
    fontWeight: 400
    lineHeight: 1.75
    letterSpacing: "0.01em"
  navigation:
    fontFamily: '"Helvetica Neue", -apple-system, BlinkMacSystemFont, "Segoe UI", Arial, "PingFang TC", "Microsoft JhengHei", sans-serif'
    fontSize: "1.025rem"
    fontWeight: 500
    lineHeight: 1.55
    letterSpacing: "-0.025em"
rounded:
  circle: "50%"
  hyphen: "999px"
  navigation: "32px"
  segments: "100px"
  field: "30px"
  action: "50px"
  citation: "28px"
spacing:
  gutter: "clamp(22px, 6.25vw, 124px)"
  gutter-compact: "clamp(20px, 5.65vw, 36px)"
  nav-height: "124px"
  nav-height-compact: "82px"
  segment-inset: "4px"
  reading-gap: "clamp(3.5rem, 7vw, 7.25rem)"
components:
  signature:
    textColor: "{colors.ink}"
    width: "54px"
  navigation:
    textColor: "{colors.ink}"
    typography: "{typography.navigation}"
    rounded: "{rounded.navigation}"
    height: "57px"
    padding: "4px 11px"
  button-enter:
    rounded: "{rounded.circle}"
    size: "56px"
  hyphen-switch:
    rounded: "{rounded.hyphen}"
    width: "0.66em"
    height: "0.22em"
  study-switch:
    rounded: "{rounded.segments}"
    padding: "{spacing.segment-inset}"
  publication-search:
    textColor: "{colors.ink}"
    rounded: "{rounded.field}"
    padding: "0 15px 0 18px"
  button-clear:
    rounded: "{rounded.action}"
    padding: "0.75em 1.25em"
    textColor: "{colors.ink}"
  button-copy:
    rounded: "{rounded.citation}"
    padding: "0 16px"
    textColor: "{colors.ink}"
  button-copy-success:
    textColor: "{colors.copied}"
  button-download:
    rounded: "{rounded.action}"
    padding: "10px 17px"
    textColor: "{colors.ink}"
  disclosure:
    rounded: "{rounded.circle}"
    size: "40px"
---

# Design System: Chi-An Chen

## Overview

**Creative North Star: "The moving hyphen"**

The first line reads “It starts with a question.” When the curtain lifts, its period lands between Chi and An. Moving that dot changes which part of Chi-An’s work the visitor sees first.

The name carries the poster. Below it, the same fine lines that form the ribbon separate questions, connect roles and trace examples. Give the artwork room to move and keep the words still enough to read.

**Key Characteristics:**

- A continuous CA signature with a short crossbar.
- One ribbon of 53 threads, drawn from a fixed snapshot of weekly contributions.
- Oversized names, quiet margins and full-width rows.
- Glass controls on a flat, dark page.

## Colors

### Primary

Ice blue marks Research, ordinary links, focus and the current section. Copper marks Engineering and picks out team awards in publication and résumé entries.

**The Crossbar Rule.** Match the CA crossbar and the active mode underline to the current accent. Keep the white knob and the written mode labels visible in both states.

### Secondary

Lavender distinguishes NVIDIA course completions from professional credentials. Mint confirms a copied citation.

### Neutral

Midnight paper underlies the reading pages. The curtain and Research poster each have their own darker ground. Use ink for titles, muted text for context and translucent lines for divisions. Engineering warms the whole home page, including paper, surfaces, ink, secondary text and rules.

## Typography

Use Baskerville for the Latin name, opening line, English headings and quotation. Set “a question” in italic. The local Baskervville regular and italic faces load at 92% size when system Baskerville is unavailable.

Use the Helvetica Neue stack for controls, project rows and prose. Traditional Chinese headings use the heavier sans serif with PingFang TC and Microsoft JhengHei in the fallback stack. Give Chinese prose extra leading. Keep dates and counts aligned with tabular figures.

### Hierarchy

At 1440 × 900 the English name uses 174px type with a 115px hyphen. Let the display scale with both viewport dimensions. Use the smaller headline scale to start sections, medium-weight project names to lead rows and quieter text for sources. Keep About paragraphs within 65ch and role details within 64ch.

## Layout

Center the poster in a frame at least one small viewport high. Reading sections share a width of 86.6% capped at 1248px. Experience and Résumé give their sticky left columns 31% and 34% respectively. The project dialog spans the viewport with an inner measure capped at 76rem.

- At 850px wide or 510px high, stack the sticky reading layouts.
- At 800px wide, switch to compact gutters, a menu button and single-column studies. Keep language and résumé links visible.
- At 720px wide, put the biography below the name and portrait. Stack publication metadata, text and actions.
- At 600px wide, set Chen below Chi-An in English. In Traditional Chinese, place 陳麒安 above one line of Roman type.

## Elevation & Depth

**The Glass Rule.** Put translucent glass on controls. Separate reading rows with a single hairline and leave the portrait unframed.

Pair a fine reflective rim and two inset highlights with a soft shadow beneath the control. Use 20px backdrop blur, or 15px with refraction. Higher contrast or reduced transparency replaces the glass with a solid surface and visible border. Reserve concentrated light for the period, the hyphen and small position markers.

## Shapes

Draw the CA outline as one rounded stroke and add the crossbar separately. Keep the switch proportional to the letters. Circles hold single symbols, capsules group related choices and long horizontal rules keep entries aligned.

## Components

**Opening and switch.** Start on click, tap, upward swipe, downward scroll, Enter, Space, Page Down or Down Arrow. The curtain lifts in 1120ms. Measure the knob’s actual position for the landing. Skip intro and Escape go straight to the name. Fragment links and history returns bypass the curtain. Replay lives in the footer.

The switch accepts taps, clicks, horizontal drags, arrow keys, Home and End. Its two labeled buttons share the same selection. Keep them disabled until initialized. The rail stretches during travel and the profile, underline and ribbon follow the selection. Full animation runs at every screen size with either OS motion setting. Pause continuous drawing offscreen and in hidden tabs. Use animated CSS folds if WebGL is unavailable.

**Navigation and actions.** The CA links home. Its crossbar extends on focus or hover. A short underline marks the current desktop link. Glass action buttons lift 2px on hover and compress to 94% on press. The standard keyboard outline is 2px with a 5px offset. Keep the native pointer visible alongside the brief trailing light.

**Work.** Each ruled row opens one study. Keep its question and contribution beside a native radio group on wide screens. *CROP* changes the output format and *VeriTool* checks a sum. *Connected answers* traces sources. *Vision, in detail* compares recognition with segmentation and *Behind the model* compares runtime labels. Caption each example. Return focus to the originating row on close.

**Awards and publications.** Each venue has a distinct ribbon made from 13 rotated contours. The folds fan on hover, focus or press. Only rows with a matching paper get a link and arrow. A linked paper clears conflicting filters. Give search and year fields a 2px focus ring offset by 4px. Offer Clear filters for empty results and selected citation text when copying fails.

**Reading and credentials.** A moving point follows the current role. The résumé index tracks the current section. For roles and credentials, rotate the plus 45° on expansion. Fan the eight strokes of each credential symbol apart as its list opens. Keep professional credentials and course completions separate.

**Portrait and quotation.** The [painting](public/assets/chi-an-chen-painted.webp) enters with a vertical wipe. A tap, horizontal drag or keyboard action reveals the [pencil sketch](public/assets/chi-an-chen-sketch.webp). Crop the two illustrations at opposite edges to keep the eyes aligned. Preserve the painting as the default if the sketch is unavailable.

The opening quotation mark and italic *happy.* pick up lilac from the painting or ice blue from the sketch. The period climbs to the crest and returns to the baseline over eight seconds. The curve sits beside the text on wide screens and above the credit on narrow screens. Keep pause and play within reach.

## Do's and Don'ts

### Do:

- **Do** keep all 53 threads within their band and clear of the type.
- **Do** pair color with a label, underline or visible change in position.
- **Do** preserve direct links and native disclosures when scripts are unavailable.

### Don't:

- **Don't** split Chi from An when the surname wraps.
- **Don't** turn the ruled indexes into grids of glass cards.
- **Don't** present a study illustration as a measured result.
