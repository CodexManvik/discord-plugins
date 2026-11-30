---
name: "CodexManvik plugins"
description: "A handheld's select screen in four greens: every plugin is a cartridge in one menu."
colors:
  pale-screen: "#9bbc0f"
  midtone: "#8bac0f"
  shade: "#306230"
  ink: "#0f380f"
  battery-lamp: "#c8102e"
typography:
  display:
    fontFamily: "Silkscreen, monospace"
    fontSize: "clamp(32px, min(4.3vw, 7.4vh), 56px)"
    fontWeight: 700
    lineHeight: 1.1
    letterSpacing: "-0.02em"
  headline:
    fontFamily: "Silkscreen, monospace"
    fontSize: "32px"
    fontWeight: 400
    lineHeight: 1.2
  title:
    fontFamily: "Silkscreen, monospace"
    fontSize: "24px"
    fontWeight: 400
    lineHeight: 1.2
  label:
    fontFamily: "Silkscreen, monospace"
    fontSize: "16px"
    fontWeight: 400
  pitch:
    fontFamily: "Pixelify Sans, monospace"
    fontSize: "22px"
    fontWeight: 700
    lineHeight: 1.35
  body:
    fontFamily: "Pixelify Sans, monospace"
    fontSize: "20px"
    fontWeight: 400
    lineHeight: 1.5
  body-small:
    fontFamily: "Pixelify Sans, monospace"
    fontSize: "17px"
    fontWeight: 400
    lineHeight: 1.4
rounded:
  none: "0px"
  cap: "50%"
spacing:
  xs: "4px"
  sm: "8px"
  md: "12px"
  lg: "16px"
  xl: "24px"
  xxl: "32px"
  section: "88px"
components:
  window:
    backgroundColor: "{colors.pale-screen}"
    textColor: "{colors.ink}"
    rounded: "{rounded.none}"
  bar-heading:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.pale-screen}"
    typography: "{typography.title}"
    padding: "14px 24px"
  button-primary:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.pale-screen}"
    typography: "{typography.label}"
    rounded: "{rounded.none}"
    padding: "8px 24px"
    height: "52px"
  button-primary-hover:
    backgroundColor: "{colors.pale-screen}"
    textColor: "{colors.ink}"
  button-secondary:
    backgroundColor: "{colors.pale-screen}"
    textColor: "{colors.ink}"
    typography: "{typography.label}"
    rounded: "{rounded.none}"
    padding: "8px 24px"
    height: "52px"
  button-secondary-hover:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.pale-screen}"
  menu-row:
    backgroundColor: "{colors.pale-screen}"
    textColor: "{colors.ink}"
    typography: "{typography.label}"
    padding: "0 8px 0 36px"
  menu-row-selected:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.pale-screen}"
  chip:
    backgroundColor: "{colors.pale-screen}"
    textColor: "{colors.ink}"
    rounded: "{rounded.none}"
    padding: "0 10px"
  chip-on:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.pale-screen}"
  version-tag:
    textColor: "{colors.ink}"
    typography: "{typography.label}"
    padding: "2px 6px"
  key-cap:
    textColor: "{colors.ink}"
    typography: "{typography.label}"
    rounded: "{rounded.cap}"
    size: "26px"
---

# Design System: CodexManvik plugins

## Overview

**Creative North Star: "The Four-Shade Handheld"**

The site is a handheld's select screen. Every plugin is a cartridge in one menu, and choosing one shows its page with a working Download. The whole surface is drawn in four greens, set in two pixel faces, framed like dialogue boxes and steered like a game menu, with the keyboard, pointer or touch.

The material is pixel-crisp and the motion is smooth. Pixels never blur: hierarchy comes from borders, inversion and size, and depth comes from dither. Position, clip-paths and masks move on eased curves. At night (`prefers-color-scheme: dark`) the whole screen inverts to an ink ground with pale ink.

The system refuses the dark headline-over-cards developer landing page, and it carries no Discord or BetterDiscord identity.

**Key Characteristics:**
- Four greens, plus one red lamp that marks the ToS note.
- Selection and emphasis by inversion.
- Notched pixel frames with an inner hairline.
- Silkscreen for display and labels, Pixelify Sans for reading.
- Authored 12×12 sprites, one per plugin; no raster images.
- Eased motion of hard-edged material, with instant states under reduced motion.

## Colors

A monochrome olive-green screen of four steps, with a single red lamp.

### Primary
- **Ink** (`ink`): text, frames, rules, selected states, primary button fill, heading bars. The darkest step.
- **Pale Screen** (`pale-screen`): the screen ground and window fill, and the text on any inverted surface.

### Secondary
- **Midtone** (`midtone`): the page field behind the screen (checkered with pale), far hills and clouds, the secondary button's bevel, scrollbar track.
- **Shade** (`shade`): the inner hairline of windows, quiet borders (search box, code, tables, dotted dividers), the screen's outer ring, the primary button's bevel, middle layers of scenery.

### Tertiary
- **Battery Lamp** (`battery-lamp`): the small square lamp in the HUD and on the "Before you install" bar.

### Night inversion
The token values are the four literal shades. Surfaces use role aliases (`--bg`, `--mid`, `--shade`, `--fg`), which run pale, midtone, shade, ink by day and ink, shade, midtone, pale by night. Sprite shade slots (`--s1`, `--s2`, `--s3`) follow the roles and are remapped on inverted surfaces. The lamp does not change.

### Named Rules
**The Four Shades Rule.** Every pixel of the interface is one of the four greens. A fifth tone is made by dithering two of them (an 8px checker, or a 4×4 Bayer mask with 4px cells), never by mixing a new colour.

**The Battery Lamp Rule.** Red appears only as the lamp, and only to mark the ToS note.

**The Inversion Rule.** Selected, current and emphasised mean pale on ink: menu rows, the rail's current page, active tabs and chips, heading bars, table headers, step numbers, link hover and text selection.

## Typography

**Display Font:** Silkscreen (with monospace), self-hosted at 400 and 700.
**Body Font:** Pixelify Sans (with monospace), self-hosted at 400 and 700.

**Character:** blocky capitals that read as a game menu, over a rounder pixel face that stays readable in paragraphs. Ligatures are off (the pixel face's "fi" reads as "A") and numerals are tabular.

### Hierarchy
- **Display** (`display`): the home title only, uppercase and centred. It rounds down to a multiple of 8px.
- **Headline** (`headline`): plugin names. Drops to 24px on narrow screens (and, in the home pane, on smaller windows). The "Install in a minute" heading steps up to 40px.
- **Title** (`title`): heading bars and document `h2`, usually uppercase in bars.
- **Label** (`label`): HUD, menu rows, buttons, tabs, legend, key caps, table headers, `h3`.
- **Pitch** (`pitch`): the one-line promise under a plugin name.
- **Body** (`body`): reading text; 19px at 640px and below. Measures are held to 60 to 68ch.
- **Body small** (`body-small`): captions and file notes.

### Named Rules
**The Whole-Letter Rule.** Silkscreen is drawn on an 8px grid. Set it only at 16, 24, 32, 40, 48 or 56px so its letters stay whole.

## Layout

The home page opens with one framed screen that fills the viewport (minimum height of the viewport less 32px, maximum width 1360px): HUD bar, full-width title, a menu window and a cartridge pane in a 5:7 grid, then a control legend. Download stays above the fold on short desktop windows.

Below the screen, a single column (up to 1120px) stacks windows 88px apart, with 80px before the first. Inside it: a 7:5 picker drawing and callouts, three equal install dialogs, and a 2:3 term and value list. Plugin pages (up to 1180px) pair a sticky 316px cartridge rail with the content column, 24px apart.

The base unit is 4px. Common steps are 4, 8, 12, 16, 24 and 32px. The 8px grid holds for display type and the dither, while body sizes and some paddings sit between its steps.

Responsive behaviour:
- **900px and below:** one column. The menu becomes a shelf of seven sprites, the selection bar glides sideways and the cursor is hidden. Callout, dialog and page grids stack; the rail goes.
- **640px and below:** 8px screen margins, HUD dither and plugin count removed, buttons share the row, a touch hint replaces the key legend, section gap 64px.
- **Short desktop (901px wide and up, 760px high or less):** tighter rows, smaller stage and 44px buttons.
- **Touch (`hover: none` and `pointer: coarse`):** key legends are hidden.

## Elevation & Depth

The system is flat. Nothing casts a blurred shadow and nothing floats. Box-shadow is used to draw frames and bevels; the HUD, screen and tables use plain borders. Depth inside the stage comes from layered, dithered scenery and a hard bar under the sprite.

### Shadow Vocabulary
- **Notched frame** (`box-shadow: -4px 0 0 ink, 4px 0 0 ink, 0 -4px 0 ink, 0 4px 0 ink`): a 4px frame with open corners, on windows and buttons. Windows add a 2px shade outline inset by 6px.
- **Button bevel** (`inset 0 -6px 0`): midtone on secondary buttons, shade on primary.
- **Lamp bezel** (`0 0 0 3px`): a hard ring round the lamp.
- **Sprite halo** (three zero-blur `drop-shadow` offsets of 4px in the ground colour): keeps the large sprite legible over scenery.

### Named Rules
**The Frames, Not Lift Rule.** A shadow here is a drawn edge: zero blur, and equal on all sides when it frames.

## Shapes

Square corners everywhere, with one exception: the A and B key caps are circles (`cap`), as on a handheld. Arrow key caps stay square. Windows and buttons have notched corners made by the four-way frame. Structural borders are 4px; secondary borders 3px; hairlines and tags 2px.

Sprites are authored 12×12 grids in three shades plus transparency, rendered as SVG paths with crisp edges. Arrows and the cursor are drawn the same way, not typed as characters. Bullets are 8px or list-default squares. Focus is a 4px solid ink outline (dashed round the menu list); the dashed outline also lights a part of the picker drawing.

## Components

Chunky and pressable: every control looks like part of the console.

### Windows
- **Style:** pale fill, notched ink frame, inner shade hairline, 4px margin to make room for the frame.
- **Heading bar:** a full-width inverted strip in Silkscreen.
- **Padding:** 24px inside, 16px on narrow screens.

### Buttons
- **Shape:** square with notched frame, bevelled bottom edge, minimum 52px high, Silkscreen uppercase, usually led by a key cap.
- **Primary:** inverted (ink fill). **Secondary:** pale fill.
- **Hover:** lifts 3px and swaps its inversion. **Active:** drops 3px. A download press drops 5px and the menu row blinks twice.

### Chips, tabs and tags
- **Chip:** 3px ink border; inverted when on.
- **Tab:** Silkscreen on a 4px ink baseline; inverted when on.
- **Version tag:** 2px ink border round a small Silkscreen version number.

### Navigation
- **HUD:** a 56px bar (48px narrow) with dithered end caps, the author mark, plugin count and the lamp link to the ToS note.
- **Links:** underlined 2px with 4px offset; inverted on hover.
- **Rail:** 48px rows with sprite and name; current inverted, hover outlined.
- **Pager:** two windows that invert on hover.

### Select menu (signature)
Seven rows of sprite and name, with a ▶ cursor (drawn as SVG) that nudges sideways. An inverted copy of the list sits on top and is revealed through a clip-path, so text turns pale exactly as the bar passes. The bar and cursor glide (0.32s). The chosen pane slides 24px from the direction of travel and dissolves in through the dither mask. Arrow keys or W and S choose, A downloads, B opens details. In forced colours the inverted copy is replaced by an outline.

### Stage (signature)
A 4px-bordered scene: three bands of dithered sky, two drifting clouds, stepped hills with checker shading, and the cartridge's large sprite bobbing 8px over its bar. Each plugin gets its own skyline.

### Dialog steps
Three windows numbered by counter, each with a hopping ▼ drawn as a sprite.

### Motion
Two curves: `--ease` (`cubic-bezier(0.16, 1, 0.3, 1)`) for arrivals and presses, `--glide` (`cubic-bezier(0.22, 1, 0.36, 1)`) for the selection. Authored moments are a once-per-visit power-on (shade steps, scanline wipe, title typing), dither-dissolve page changes with the sprite carried across, and scroll reveals (dissolve, rise, wipe) whose resting state is fully visible. Idle loops are small. Reduced motion removes all animation and transition.

## Do's and Don'ts

### Do:
- **Do** use the role aliases (`--bg`, `--mid`, `--shade`, `--fg`) so the night inversion works.
- **Do** show selection by inversion.
- **Do** make a new in-between tone with a checker or Bayer dither.
- **Do** set Silkscreen only on its whole-letter sizes.
- **Do** draw new icons and sprites as hard-edged SVG pixels in the same shade slots.
- **Do** move position, clip-path, mask, transform or opacity, and give reduced motion instant states.
- **Do** keep content visible at rest, before any reveal runs.

### Don't:
- **Don't** add a hue outside the four greens and the lamp.
- **Don't** use the red for errors, badges, links or decoration.
- **Don't** use blurred shadows or smooth colour fills; hard frames, bevels and dithers do that work.
- **Don't** round corners, apart from the circular key caps.
- **Don't** blur or smooth pixels, or scale sprites without crisp edges.
- **Don't** borrow Discord's or BetterDiscord's logo, colours or branding.
