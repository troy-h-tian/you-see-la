// The app's design tokens (src/design/tokens.ts), copied for this separate site. A test keeps
// the two in step. styles.css reads them as CSS variables.
export const color = {
  bg: '#F6F1E8',
  surface: '#FFFCF6',
  surfacePressed: '#EEE6D8',
  text: '#1E1A16',
  textMuted: '#5B534A',
  accent: '#A4441F',
  accentPressed: '#86361A',
  onAccent: '#FFFFFF',
  border: '#D9CFBF',
  borderStrong: '#857A6C',
  success: '#2B6A3F',
  danger: '#A3243B',
} as const;

export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 } as const;
export const radius = { sm: 4, md: 8, lg: 12 } as const;
export const borderWidth = { hairline: 1 } as const;
export const size = { touchTarget: 44, control: 48 } as const;
export const type = {
  title: { fontSize: 24, lineHeight: 30 },
  heading: { fontSize: 18, lineHeight: 24 },
  body: { fontSize: 16, lineHeight: 24 },
  label: { fontSize: 15, lineHeight: 20 },
  caption: { fontSize: 13, lineHeight: 18 },
} as const;
export const motion = { quick: 150 } as const;

const kebab = (name: string) =>
  name.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`);

/** :root variables, in rem so text follows the browser's font size setting. */
export function cssVariables(): string {
  const rem = (px: number) => `${px / 16}rem`;
  const lines = [
    ...Object.entries(color).map(([k, v]) => `--color-${kebab(k)}: ${v};`),
    ...Object.entries(space).map(([k, v]) => `--space-${k}: ${rem(v)};`),
    ...Object.entries(radius).map(([k, v]) => `--radius-${k}: ${rem(v)};`),
    ...Object.entries(borderWidth).map(([k, v]) => `--border-${k}: ${v}px;`),
    ...Object.entries(size).map(([k, v]) => `--size-${kebab(k)}: ${rem(v)};`),
    ...Object.entries(type).flatMap(([k, v]) => [
      `--type-${k}-size: ${rem(v.fontSize)};`,
      `--type-${k}-line: ${rem(v.lineHeight)};`,
    ]),
    `--motion-quick: ${motion.quick}ms;`,
  ];
  return `:root {\n  ${lines.join('\n  ')}\n}`;
}
