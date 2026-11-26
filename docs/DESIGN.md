# Design

## Direction: storefront paper

You See LA should feel like walking Crenshaw Boulevard, Degnan in Leimert Park or Market Street in Inglewood, not like an Olympics product. Those streets are sun-bleached stucco, hand-painted window lettering, terracotta tile and canvas awnings, with a shop's name doing most of the work. So the app sits on a warm paper ground, sets names in a sturdy sign-painter's grotesque, keeps body text in a plain humanist sans, and uses one terracotta accent the way a storefront uses its awning: for the thing you're meant to walk toward. Corners are slightly softened, like a painted sign, never pill-round. Space is generous so the shop's name and the reason it's recommended carry the screen.

Rejected alternative: a dark "night game" theme with a bright electric accent. It read as a generic sports or ticketing app, leaned toward Olympic branding the product must avoid, and is harder to read in Southern California daylight, where people use this app on the sidewalk.

## Tokens

All values live in `src/design/tokens.ts`. Screens use the token names, never the values.

### Color

| Token            | Value   | Use                                             | Contrast                          |
| ---------------- | ------- | ----------------------------------------------- | --------------------------------- |
| `bg`             | #F6F1E8 | Screen ground (stucco)                          | –                                 |
| `surface`        | #FFFCF6 | Cards, secondary buttons, unselected chips      | –                                 |
| `surfacePressed` | #EEE6D8 | Pressed state of surfaces                       | –                                 |
| `placeholder`    | #E8DFD1 | Photo placeholder, tag chips, disabled fills    | –                                 |
| `text`           | #1E1A16 | Primary text                                    | 15.4:1 on bg, 16.9:1 on surface   |
| `textMuted`      | #5B534A | Secondary text, decorative icons                | 6.7:1 on bg, 5.7:1 on placeholder |
| `accent`         | #A4441F | The one accent: primary actions, selected chips | 5.5:1 on bg, 6.0:1 on surface     |
| `accentPressed`  | #86361A | Pressed primary button                          | 8.2:1 with onAccent               |
| `onAccent`       | #FFFFFF | Text and icons on accent                        | 6.1:1 on accent                   |
| `border`         | #D9CFBF | Hairlines and card edges (decorative)           | –                                 |
| `borderStrong`   | #857A6C | Outlines that identify a control                | 3.7:1 on bg                       |
| `success`        | #2B6A3F | "Open now"                                      | 6.3:1 on surface                  |
| `danger`         | #A3243B | "Closed", errors                                | 7.1:1 on surface                  |

The contrast test (`src/design/__tests__/contrast.test.ts`) checks every pair in `contrastPairs`: 4.5:1 for body text, 3:1 for large text, icons and control outlines.

### Type

| Token     | Family                 | Size / line height | Max scale |
| --------- | ---------------------- | ------------------ | --------- |
| `display` | Archivo Bold           | 32 / 38            | 1.6×      |
| `title`   | Archivo Bold           | 24 / 30            | 1.8×      |
| `heading` | Archivo SemiBold       | 18 / 24            | 2×        |
| `body`    | IBM Plex Sans Regular  | 16 / 24            | 2.4×      |
| `label`   | IBM Plex Sans SemiBold | 15 / 20            | 2.4×      |
| `caption` | IBM Plex Sans Regular  | 13 / 18            | 2.4×      |

Both families are free (SIL Open Font License) and load once through expo-font in `app/_layout.tsx` from `@expo-google-fonts`. Text always scales with the system setting; the cap stops headings from pushing everything else off screen.

### Space, radius, size, motion

| Group            | Tokens                                                               |
| ---------------- | -------------------------------------------------------------------- |
| `space`          | none 0, xs 4, sm 8, md 12, lg 16, xl 24, xxl 32, xxxl 48             |
| `radius`         | sm 4 (chips), md 8 (buttons, photos), lg 12 (cards)                  |
| `borderWidth`    | hairline 1                                                           |
| `iconSize`       | sm 16, md 20, lg 32                                                  |
| `size`           | touchTarget 44, control 48, photoAspect 4:3                          |
| `largeFontScale` | 1.5: rows stack vertically at or above this system font scale        |
| `motion`         | quick 150 ms, standard 250 ms, celebrate 1200 ms (nearby alert only) |

## Components

All in `src/design/components`, exported from its `index.ts`. Each takes token names, not raw values. `/dev/ui` (development builds only) shows every component in every state.

| Component            | What it's for                                                                             | States                                                                                                      |
| -------------------- | ----------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| `Screen`             | Safe area, `bg` ground, standard padding, scrolling by default, optional pinned footer    | scroll / fixed, with footer                                                                                 |
| `Text`               | Every piece of text, by type token and color token                                        | six variants; display, title and heading are announced as headers                                           |
| `Button`             | Actions                                                                                   | primary, secondary, quiet; pressed; disabled with an optional hint saying why; optional icon; min 48pt tall |
| `Chip`               | Selectable interest chips, or static reason tags                                          | unselected, selected (filled with a check), disabled, static tag                                            |
| `Card`               | A grouped block, optionally one pressable control                                         | static, pressable                                                                                           |
| `ListRow`            | A row with title, subtitle, icon, detail and an accessory or chevron                      | static, pressable, with accessory, stacked at large text                                                    |
| `PhotoOrPlaceholder` | A shop photo with its credit, or the calm placeholder with the category icon              | photo, placeholder                                                                                          |
| `Icon`               | The one icon set: Feather, from `@expo/vector-icons`, limited to the names in `iconNames` | labelled (read aloud) or decorative (hidden)                                                                |
| `Divider`            | A hairline between groups                                                                 | optional vertical inset                                                                                     |

## Do and don't

| Do                                                                                            | Don't                                                                                                                     |
| --------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| Use one accent per screen, for the main action or the current selection                       | Put two accent-colored buttons side by side; make the second one secondary or quiet                                       |
| Use the `accent` color only through `Button`, `Chip` and tokens                               | Tint backgrounds, cards or headings with the accent                                                                       |
| Show photos as 4:3 rectangles with the credit underneath                                      | Crop photos to circles, add filters, or show a photo without its credit                                                   |
| Use `PhotoOrPlaceholder` with the category icon when there's no photo                         | Use stock, AI-generated or scraped images to fill the gap                                                                 |
| Pick icons from `iconNames` in the Feather set                                                | Use emoji as icons, mix in another icon family, or draw custom glyphs                                                     |
| Signal state with text or an icon as well as color (the check on a selected chip, "Open now") | Rely on color alone, or on red and green alone                                                                            |
| Use flat surfaces with a hairline `border`                                                    | Use gradients, glassmorphism, blur, or more than one shadow                                                               |
| Keep motion to `motion.quick` and `motion.standard` fades and slides                          | Bounce, pulse, sparkle or spring anything; confetti belongs only to the nearby alert, and none at all under Reduce Motion |
| Let text wrap and rows stack at large font sizes                                              | Fix heights on text containers or truncate names to fit one line                                                          |
| Keep every pressable at least 44pt and give it a role and label                               | Make icon-only controls without an accessibility label                                                                    |
| Set shop names in `title` or `heading` and let them lead                                      | Use display type for UI chrome, or put more than one display line on a screen                                             |
| Take every color, size, radius, space and duration from tokens                                | Write a hex value or numeric size in `app/` or `src/features/` (`npm run check:design` fails)                             |

## Adding a component

1. Check the existing components first; most needs are a `Card` or `ListRow` with different children.
2. Build it in `src/design/components/<Name>.tsx` using only tokens. Take copy and labels as props: components never contain user-facing text.
3. Give every pressable an `accessibilityRole` and `accessibilityLabel`, and a minimum of `size.touchTarget`.
4. Export it from `src/design/components/index.ts`, add every state to `src/design/Gallery.tsx`, and add render tests under `src/design/__tests__/` for each state.
5. If it introduces a new text/background color pair, add the pair to `contrastPairs` so the contrast test covers it.
6. Run `npm run check`.
