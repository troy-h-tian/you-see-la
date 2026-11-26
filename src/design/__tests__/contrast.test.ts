import { color, contrastPairs } from '../tokens';

function channel(hex: string, offset: number) {
  const value = parseInt(hex.slice(offset, offset + 2), 16) / 255;
  return value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
}

function luminance(hex: string) {
  return (
    0.2126 * channel(hex, 1) +
    0.7152 * channel(hex, 3) +
    0.0722 * channel(hex, 5)
  );
}

function contrast(a: string, b: string) {
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [
    number,
    number,
  ];
  return (light + 0.05) / (dark + 0.05);
}

const minimum = { body: 4.5, large: 3, nonText: 3 } as const;

it('computes WCAG contrast correctly for known values', () => {
  expect(contrast('#000000', '#FFFFFF')).toBeCloseTo(21, 5);
  expect(contrast('#777777', '#FFFFFF')).toBeCloseTo(4.48, 2);
});

it.each(
  contrastPairs.map(
    (pair) => [`${pair.fg} on ${pair.bg} (${pair.use})`, pair] as const,
  ),
)('%s meets WCAG AA', (_name, pair) => {
  expect(contrast(color[pair.fg], color[pair.bg])).toBeGreaterThanOrEqual(
    minimum[pair.use],
  );
});
