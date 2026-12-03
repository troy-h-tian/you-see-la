# Design

## Direction: street signs and a route line

You See LA should feel like walking Crenshaw Boulevard, Degnan in Leimert Park or Market Street in Inglewood, not like an Olympics product. What you read on those streets is signage: black lettering on white or yellow, painted plates with square corners, and the green-and-white street names you navigate by. So the app is ink on near-white, sets names in a heavy grotesque, and keeps one sign yellow for the things you're meant to act on, the way a storefront paints its name. Sections open with an ink rule instead of sitting in boxes. My Day is drawn as a strip map: times on the left, the route line, and a marker for each step, because the product is a route with stops on it.

Rejected alternatives:

- A warm paper ground with a terracotta accent and soft bordered cards (the design until P15). By 2026 cream, terracotta and rounded hairline cards were one of the most recognizable looks of generated interfaces, and every block in a box gave every block the same weight.
- A dark "night game" theme with a bright electric accent. It read as a generic sports or ticketing app, leaned toward Olympic branding the product must avoid, and is harder to read in Southern California daylight, where people use this app on the sidewalk.

On the demo route, the map keeps the same ink line and adds a labeled legend. Shop pins show a photo when available, with its credit in the Stops sheet after a tap. Planned stops keep their number. Shops without a photo use a round plus for suggestions or a numbered yellow square for planned stops. The venue is a dark star. The map fills the main screen. A white footer with an ink rule holds Schedule, Stops and You, and the picked one opens in a full-width sheet that sits on the footer: no shadow, an ink top rule, and a grip you can drag or tap. Tapping a pin opens Stops with that shop at the top. Welcome pairs its corridor sign with a credited photograph of Leimert Plaza Park. My Day opens with the leave-by time, planned stops, and arrival. The expanded timeline adds the current time and event start. The shop thumbnail and name share one tap target. Category plates use a Feather glyph on an ink square. In the shop detail, the plate names the category and expands for large text. This keeps a shop’s hours and directions near its name until the team can add a permitted photo.

## Tokens

All values live in `src/design/tokens.ts`. Screens use the token names, never the values.

### Color

| Token            | Value   | Use                                                                           | Contrast                          |
| ---------------- | ------- | ----------------------------------------------------------------------------- | --------------------------------- |
| `bg`             | #F7F7F4 | Screen ground                                                                 | -                                 |
| `surface`        | #FFFFFF | Secondary buttons, unselected chips, sheets                                   | -                                 |
| `surfacePressed` | #EAEAE5 | Pressed state of surfaces and pressable rows                                  | -                                 |
| `placeholder`    | #E4E4DE | Photo placeholder, tag chips, disabled fills                                  | -                                 |
| `text`           | #161616 | Primary text, section rules, the route line, control outlines                 | 16.9:1 on bg, 18.1:1 on surface   |
| `textMuted`      | #55554F | Secondary text, decorative icons                                              | 7.0:1 on bg, 5.9:1 on placeholder |
| `accent`         | #FFC629 | The one accent, as a fill only: primary buttons, selected chips, stop markers | - (too light for text or lines)   |
| `accentPressed`  | #F0B400 | Pressed primary button                                                        | 9.7:1 with onAccent               |
| `onAccent`       | #161616 | Text and icons on accent                                                      | 11.5:1 on accent                  |
| `border`         | #D8D8D1 | Hairlines (decorative)                                                        | -                                 |
| `borderStrong`   | #71716A | Outlines of secondary controls                                                | 4.6:1 on bg                       |
| `success`        | #1C6B3A | "Open now"                                                                    | 6.5:1 on surface                  |
| `danger`         | #B3261E | "Closed", errors                                                              | 6.5:1 on surface                  |

Yellow never carries information on its own: anything filled with it also has an ink outline, and selected states also show a check.

The contrast test (`src/design/__tests__/contrast.test.ts`) checks every pair in `contrastPairs`: 4.5:1 for body text, 3:1 for large text, icons and control outlines.

### Type

| Token     | Family                 | Size / line height | Max scale |
| --------- | ---------------------- | ------------------ | --------- |
| `display` | Archivo ExtraBold      | 40 / 44            | 1.6×      |
| `title`   | Archivo ExtraBold      | 26 / 30            | 1.8×      |
| `heading` | Archivo Bold           | 18 / 24            | 2×        |
| `body`    | IBM Plex Sans Regular  | 16 / 24            | 2.4×      |
| `label`   | IBM Plex Sans SemiBold | 15 / 20            | 2.4×      |
| `caption` | IBM Plex Sans Regular  | 13 / 18            | 2.4×      |

Both families are free (SIL Open Font License) and load once through expo-font in `app/_layout.tsx` from `@expo-google-fonts`. Text always scales with the system setting; the cap stops headings from pushing everything else off screen.

### Space, radius, size, motion

| Group            | Tokens                                                                        |
| ---------------- | ----------------------------------------------------------------------------- |
| `space`          | none 0, xs 4, sm 8, md 12, lg 16, xl 24, xxl 32, xxxl 48                      |
| `radius`         | sm 2 (buttons, chips, markers), md 4 (photos), lg 6 (sheet corners)           |
| `borderWidth`    | hairline 1, rule 2 (section rules, the route line, markers)                   |
| `iconSize`       | sm 16, md 20, lg 32                                                           |
| `size`           | touchTarget 44, control 48, photoAspect 4:3, timeColumn 72, routeNode 14      |
| `largeFontScale` | 1.5: rows stack vertically at or above this system font scale                 |
| `motion`         | quick 150 ms, standard 250 ms, celebrate 1200 ms (nearby alert only)          |
| `sheet`          | collapsed 44 (grip only), half 50%, grip 36 × 4; full stops at the status bar |

## Components

All in `src/design/components`, exported from its `index.ts`. Each takes token names, not raw values. `/dev/ui` (development builds only) shows every component in every state.

| Component            | What it's for                                                                                                 | States                                                                                                      |
| -------------------- | ------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| `Screen`             | Safe area, `bg` ground, standard padding, scrolling by default, optional pinned footer                        | scroll / fixed, with footer                                                                                 |
| `Text`               | Every piece of text, by type token and color token                                                            | six variants; display, title and heading are announced as headers                                           |
| `Button`             | Actions                                                                                                       | primary, secondary, quiet; pressed; disabled with an optional hint saying why; optional icon; min 48pt tall |
| `Chip`               | Selectable interest chips, or static reason tags                                                              | unselected, selected (filled with a check), disabled, static tag                                            |
| `Card`               | A section opened by an ink rule, sitting on the ground rather than in a box; optionally one pressable control | static, pressable                                                                                           |
| `ListRow`            | A row with title, subtitle, icon, detail and an accessory or chevron                                          | static, pressable, with accessory, stacked at large text                                                    |
| `RouteStep`          | One step of the day on the strip map: time, route line with a marker, title and optional controls             | point, stop (yellow), end (ink); first and last trim the line; pressable; time moves inline at large text   |
| `PhotoOrPlaceholder` | A shop photo with its credit, or the calm placeholder with the category icon                                  | photo, placeholder                                                                                          |
| `Icon`               | The one icon set: Feather, from `@expo/vector-icons`, limited to the names in `iconNames`                     | labelled (read aloud) or decorative (hidden)                                                                |
| `Divider`            | A hairline between groups                                                                                     | optional vertical inset                                                                                     |

## Do and don't

| Do                                                                                            | Don't                                                                                                                        |
| --------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| Use the accent for the main action, the current selection and your stops                      | Put two accent-colored buttons side by side; make the second one secondary or quiet                                          |
| Use the `accent` color only as a fill, through `Button`, `Chip`, `RouteStep` and map markers  | Use yellow for text, icons, thin lines or backgrounds; tint cards or headings with it                                        |
| Show credited photos in 4:3 thumbnails and 2:1 detail banners                                 | Crop photos to circles, add filters, or show a photo without its credit                                                      |
| Use `PhotoOrPlaceholder` with the category icon when there's no photo                         | Use stock, AI-generated or scraped images to fill the gap                                                                    |
| Pick icons from `iconNames` in the Feather set                                                | Use emoji as icons, mix in another icon family, or draw custom glyphs                                                        |
| Signal state with text or an icon as well as color (the check on a selected chip, "Open now") | Rely on color alone, or on red and green alone                                                                               |
| Separate sections with an ink rule and space; show reasons as a line of text                  | Box every block in a rounded bordered card, nest cards, or turn every fact into a chip; no gradients, glass, blur or shadows |
| Keep motion to `motion.quick` and `motion.standard` fades and slides                          | Bounce, pulse, sparkle or spring anything; confetti belongs only to the nearby alert, and none at all under Reduce Motion    |
| Let text wrap and rows stack at large font sizes                                              | Fix heights on text containers or truncate names to fit one line                                                             |
| Keep every pressable at least 44pt and give it a role and label                               | Make icon-only controls without an accessibility label                                                                       |
| Set shop names in `title` or `heading` and let them lead                                      | Use display type for UI chrome, or put more than one display line on a screen                                                |
| Take every color, size, radius, space and duration from tokens                                | Write a hex value or numeric size in `app/` or `src/features/` (`npm run check:design` fails)                                |

## Adding a component

1. Check the existing components first; most needs are a `Card` or `ListRow` with different children.
2. Build it in `src/design/components/<Name>.tsx` using only tokens. Take copy and labels as props: components never contain user-facing text.
3. Give every pressable an `accessibilityRole` and `accessibilityLabel`, and a minimum of `size.touchTarget`.
4. Export it from `src/design/components/index.ts`, add every state to `src/design/Gallery.tsx`, and add render tests under `src/design/__tests__/` for each state.
5. If it introduces a new text/background color pair, add the pair to `contrastPairs` so the contrast test covers it.
6. Run `npm run check`.
