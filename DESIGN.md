# METRO EMPIRE — Design Contract

This file is the single source of truth for visual decisions. Any UI change must follow it.
If a rule conflicts with a real usability need, update this file first, then the UI.

## Product character

A professional transit-operations console crossed with a long-horizon strategy game.
The player reads the network like an operations manager: numbers, topology, status, cost.
It must feel calm, dense, and trustworthy — not like a mobile idle game.

Reference points: transport control rooms, printed metro diagrams, Swiss timetable typography,
annual reports of transit authorities. Not: neon dashboards, glassmorphism, game HUDs.

## Anti-slop rules (hard)

- No purple/blue gradients. No gradient text. No glow.
- No Inter, Roboto, Arial or system-default as the primary typeface.
- No row of identical rounded cards with the same shadow. Vary surface treatment by role.
- No emoji as interface icons. Icons are inline SVG, 1.75 px stroke, 20/24 px grid.
- No decorative animation. Motion only to explain state change (120–200 ms).
- No fake charts, fake counters, fake activity feeds. Every number comes from state.
- No empty decorative panels. If a section has no data, it explains the next action.
- No centered marketing hero inside the game shell.
- No more than two accent colors on one screen.
- No text smaller than 12 px; body 14–15 px; mobile tap targets at least 44 px.

## Palette

Light, warm paper surfaces with ink text and one transit-green accent.

| Token | Hex | Use |
| --- | --- | --- |
| `--bg` | `#F3F1EC` | App background |
| `--surface` | `#FFFFFF` | Panels, sheets |
| `--surface-2` | `#EAE7DF` | Inset rows, map water/land base |
| `--surface-3` | `#DEDAD0` | Pressed / selected neutral |
| `--ink` | `#17191C` | Primary text |
| `--ink-2` | `#4C5157` | Secondary text |
| `--muted` | `#7A7F85` | Captions, metadata |
| `--line` | `#D7D2C7` | Borders, dividers |
| `--accent` | `#0E6B5B` | Primary action, active nav, links |
| `--accent-soft` | `#DCEBE6` | Accent tint backgrounds |
| `--signal` | `#C2542C` | Alerts, construction, purchase emphasis |
| `--ok` | `#2E7D4F` | Positive delta |
| `--warn` | `#A9741A` | Warning |
| `--danger` | `#B03A3A` | Destructive, failure |
| `--map-bg` | `#F7F5F0` | Map canvas |
| `--map-grid` | `#E4E0D6` | Map grid |

Line colors come from the real metro data and are never recolored for style.
When a line color is too light on white, draw a 1 px ink outline on the stroke, do not change the hue.

## Typography

- Display / headings: **IBM Plex Sans** 600.
- Body: **IBM Plex Sans** 400/500.
- Numbers, codes, timestamps, fares: **IBM Plex Mono** 500, tabular numerals.
- Base size 15 px desktop, 15 px mobile. Line height 1.5 body, 1.15 headings.
- Letter spacing: headings `-0.01em`; uppercase labels `0.06em`, 11–12 px, `--muted`.
- Do not use more than three weights on a screen.

## Spacing and geometry

- 4 px base scale: 4, 8, 12, 16, 20, 24, 32, 40, 48.
- Radii: 6 px inputs/chips, 10 px panels, 14 px sheets/modals.
- Borders: 1 px `--line`. Shadows only for overlays: `0 12px 32px rgba(23,25,28,.14)`.
- Desktop shell: left rail 232 px, top bar 60 px, content max-width 1440 px.
- Mobile shell: top bar 56 px, bottom nav 64 px + safe area, content 16 px gutters.
- Tables: 44 px rows, right-aligned numbers, monospace numerals.

## Layout rules

Desktop:
- Persistent left rail: Overview, Map, Stations, Lines, Trains, Infrastructure, Research, Attractions, Empire, Statistics, Achievements, Settings.
- Top bar: city switcher, cash, research points, game date, save status.
- Content: 12-column grid, panels span 4/6/8/12.
- Station detail opens as a right-side inspector (380 px), map stays visible.

Mobile:
- Top bar: city, cash, save status.
- Bottom nav: Overview, Map, Stations, Research, More. "More" opens a sheet with the rest.
- Station detail opens a full-height sheet with a drag handle and sticky action bar.
- No horizontal scrolling anywhere. Wide tables become stacked key/value rows.
- Map controls: 44 px buttons, pinch zoom, drag pan, double tap to zoom.

## Component contracts

- **Primary button**: accent background, white text, 40 px (desktop) / 46 px (mobile), no shadow.
- **Secondary button**: transparent, 1 px `--line`, ink text.
- **Danger button**: transparent, danger text and border; filled only in confirmation.
- **Metric block**: label (uppercase, muted), value (mono, 24–32 px), delta with sign and unit.
  No card shadow. Separated by 1 px rules, not floating boxes.
- **Panel header**: title + optional action link. 1 px bottom rule. No icon decoration.
- **Status pill**: 24 px, tinted background, 12 px text. Owned = accent tint, available = signal tint,
  locked = neutral tint. Never rely on color alone: include a text label.
- **Map station node**: 8 px dot for locked, 10 px ring for available, 12 px filled for owned,
  interchange = white fill with 2.5 px ink ring. Selected = 16 px halo ring.
- **Line stroke**: 6 px schematic, 4 px geographic, round caps/joins.
- **Empty state**: one sentence of diagnosis + one concrete action. No illustration required.
- **Toasts**: bottom-left desktop, above bottom nav mobile, 4 s, one action max.

## Motion

- 140 ms ease-out for hover/press, 180 ms for panel/sheet entry.
- No looping animation except a 1.2 s pulse on a newly purchased station (once).
- Respect `prefers-reduced-motion`: remove transforms, keep opacity changes.

## Localization

- Russian default, English secondary. No string is hardcoded in a component.
- Russian labels are the layout baseline; test the longest Russian string at 360 px width.
- Numbers use locale separators; currency is the in-game credit `₡`.

## Data honesty

- Every station, line, coordinate and attraction shown is real and comes from the imported dataset.
- Incomplete data is labelled: "Частичные данные", with the missing fields listed.
- Coordinates never invented. Stations without coordinates are excluded from the geographic map
  and marked in the station list.
- Sources and licenses are linked in Settings → Data.

## Finish gate

Before shipping any screen:

1. Renders at 360, 768, 1280, 1440 px without horizontal overflow.
2. Every visible button changes state or explains why it cannot.
3. Loading, empty, error and locked states exist.
4. Keyboard focus visible; contrast ≥ 4.5:1 for body text.
5. No console errors; no layout shift after data load.
6. Screenshot reviewed against this contract.
