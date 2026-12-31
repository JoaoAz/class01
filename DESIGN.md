---
name: Making Before Knowing · WebXR Live Stage
description: Gallery-grade darkroom HUD framing live WebXR artworks and 13-inch exhibition captions.
colors:
  stage-obsidian: "#070a0f"
  panel-charcoal: "#0c1118"
  panel-elevated: "#141c27"
  panel-input: "#19212c"
  panel-coedit: "#0c1e18"
  panel-danger: "#281218"
  border-soft: "#263241"
  border-champagne: "#4f4a3f"
  ink-primary: "#f4f6f9"
  ink-secondary: "#c8d2df"
  ink-muted: "#9aa9bc"
  champagne-accent: "#e2d4b7"
  champagne-hover: "#efe4cc"
  champagne-surface: "#23201b"
  signal-sky: "#8ad4f5"
  signal-surface: "#122330"
  coedit-mint: "#7be8b8"
  danger-rose: "#f090a2"
  ember-accent: "#ff6b1c"
  crimson-swarm: "#d62839"
typography:
  headline:
    fontFamily: "Schibsted Grotesk, system-ui, sans-serif"
    fontSize: "20px"
    fontWeight: 600
    lineHeight: 1.24
    letterSpacing: "-0.015em"
  dialog-title:
    fontFamily: "Schibsted Grotesk, system-ui, sans-serif"
    fontSize: "18px"
    fontWeight: 600
    lineHeight: 1.25
    letterSpacing: "-0.01em"
  body:
    fontFamily: "Schibsted Grotesk, system-ui, sans-serif"
    fontSize: "14px"
    fontWeight: 400
    lineHeight: 1.48
    letterSpacing: "0.005em"
  control:
    fontFamily: "Schibsted Grotesk, system-ui, sans-serif"
    fontSize: "12px"
    fontWeight: 500
    lineHeight: 1.2
    letterSpacing: "0.01em"
  data-mono:
    fontFamily: "IBM Plex Mono, Consolas, monospace"
    fontSize: "12px"
    fontWeight: 400
    lineHeight: 1.25
    letterSpacing: "0.02em"
rounded:
  sm: "4px"
  md: "6px"
  lg: "8px"
spacing:
  xs: "6px"
  sm: "10px"
  md: "16px"
  lg: "20px"
components:
  button-default:
    backgroundColor: "{colors.panel-charcoal}"
    textColor: "{colors.ink-primary}"
    typography: "{typography.control}"
    rounded: "{rounded.md}"
    padding: "7px 11px"
  button-primary:
    backgroundColor: "{colors.champagne-accent}"
    textColor: "{colors.stage-obsidian}"
    typography: "{typography.control}"
    rounded: "{rounded.md}"
    padding: "7px 13px"
  editorial-card:
    backgroundColor: "{colors.panel-charcoal}"
    textColor: "{colors.ink-primary}"
    rounded: "{rounded.lg}"
    padding: "14px 18px"
---

# Design System: Making Before Knowing · WebXR Live Stage

## Overview
**Creative North Star: "The Darkroom Exhibition Label"**

This interface frames a live 3D artistic stage inside a contemporary Dutch art academy (*Avans / St. Joost*). Students spend two hours reading and watching on 13-inch laptops while the speaker conducts in Quest 3. The 2D chrome behaves like museum signage inside a darkened screening room: quiet, legible, free of sci-fi HUD ornament, and subordinate to the living artworks in 3D space.

**Key Characteristics:**
- Self-hosted Nordic editorial grotesque (`Schibsted Grotesk`) paired with `IBM Plex Mono` strictly for numeric indices, room codes, and URLs.
- Neutral elevation shadows and full-perimeter hairline borders instead of neon glows or colored side-bars.
- Single-row student top chrome and side-by-side bottom dock keeping >= 75% of a `1280×680` screen open for 3D art.

## Colors
Restrained obsidian darkroom neutrals accented by warm champagne, cool signal sky, and selective artwork hues (*Fora de Eixo* ember, *Swarm* crimson).

### Primary
- **Champagne Accent** (`#e2d4b7`): Active act highlight, primary confirmation controls, and keyboard focus rings.
- **Signal Sky** (`#8ad4f5`): Active Student Signal mode indicator and Director camera highlight.

### Secondary
- **Signal Mint** (`#7be8b8`): Live connected indicator, active ping chip, and default student 3D beacon color.
- **Danger Rose** (`#f090a2`): Private Host warnings (`Lock & Forget`, invalid passcode feedback).

### Neutral
- **Stage Obsidian** (`#070a0f`): Full-bleed 3D canvas backdrop.
- **Panel Charcoal** (`#0c1118`): HUD panels, buttons, and exhibition caption surface.
- **Ink Primary** (`#f4f6f9`): Editorial headlines and primary button text.
- **Ink Secondary** (`#c8d2df`): Editorial body copy.
- **Ink Muted** (`#9aa9bc`): Secondary catalogue metadata labels.

### Named Rules
**The Zero-Glow Rule.** Never place zero-offset colored `box-shadow` halos behind buttons or status dots on dark surfaces. Signal state through solid fills, crisp borders, and text contrast.

## Typography
**Display / UI / Body Font:** `Schibsted Grotesk` (self-hosted variable `.woff2` in `vendor/fonts/`).  
**Data / Mono Font:** `IBM Plex Mono` (self-hosted `.woff2`), used strictly for numeric act indices, room codes, URLs, and passcodes.

### Hierarchy
- **Editorial Headline** (`600`, `20px`, `1.24` line-height, `-0.015em` tracking, `text-wrap: balance`): Leads `.editorial-card` directly with no eyebrow above it.
- **Dialog Title** (`600`, `18px`, `1.25` line-height): Share drawer and Host Authorization headings.
- **Editorial Body** (`400`, `14px`, `1.48` line-height, `max-width: 64ch`, `text-wrap: pretty`): Comfortable reading copy on 13-inch screens.
- **Interactive Controls** (`500`, `12px`, `1.2` line-height): Buttons, pills, ping chips, and labels; never drop below `12px`.
- **Metadata / Data** (`400`, `12px`, `IBM Plex Mono`, `tabular-nums`): Catalogue footer line beneath editorial body, room codes, URLs.

## Layout
Full-bleed WebGL canvas (`100vw × 100vh`) with a fixed HUD overlay padded `14px 18px`. Top bar fits on one row for students (`1280×680`). Bottom dock pairs `.editorial-card` (left) side-by-side with the compact Student Ping Dock and Hide HUD button (right). Stacks cleanly below `980px`.

## Elevation & Depth
Restrained neutral elevation only.
- **Shadow Vocabulary:**
  - `0 12px 32px rgba(0, 0, 0, 0.50)` for floating editorial cards and toasts.
  - `0 20px 56px rgba(0, 0, 0, 0.68)` for Share drawer and Host Authorization modal.

## Shapes
Clean architectural radii (`4px` inputs/chips, `6px` buttons/pills, `8px` cards/drawers/modals) with full-perimeter `1px` hairline borders.

## Components
- **Buttons:** Charcoal fill (`#0c1118`), `1px` hairline border (`#263241`), `12px` `Schibsted Grotesk`, `7px 11px` padding, solid champagne primary variant (`#e2d4b7` with `#070a0f` ink), `2px` champagne `:focus-visible` ring.
- **Editorial Caption Card:** Full `1px` champagne hairline border (`#4f4a3f`), headline first (`20px`), readable body (`14px`), bottom hairline catalogue metadata row (`12px`).
- **Student Ping Bar:** Compact inline bar with `12px` chips (`#7be8b8` on `#0c1e18` when selected) and `14px` note input (`caret-color: #e2d4b7`).

## Do's and Don'ts
### Do:
- **Do** keep every interactive control at `>= 12px` and body copy at `>= 14px`.
- **Do** place act metadata and sequence chips in the footer of `.editorial-card` below the body copy.
- **Do** use `IBM Plex Mono` strictly for numeric indices, room codes, and URLs.

### Don't:
- **Don't** add eyebrow/kicker labels above `.editorial-headline`.
- **Don't** put a one-sided accent bar (`border-left`) on a rounded card.
- **Don't** add colored zero-offset `box-shadow` glow halos on dark backgrounds.
- **Don't** expose `?role=host` or a "Become Host" button in student views.
