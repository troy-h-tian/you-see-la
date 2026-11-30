import {
  borderWidth,
  color,
  motion,
  radius,
  size,
  space,
  type,
} from '../../../src/design/tokens';
import * as site from '../tokens';

/** Every value the site copied, next to the app's value under the same name. */
function pairs(
  copied: Record<string, unknown>,
  source: Record<string, unknown>,
): [string, unknown, unknown][] {
  return Object.entries(copied).map(([name, value]) => [
    name,
    value,
    source[name],
  ]);
}

describe('owner page tokens', () => {
  it('match the app', () => {
    const groups: [Record<string, unknown>, Record<string, unknown>][] = [
      [site.color, color],
      [site.space, space],
      [site.radius, radius],
      [site.size, size],
      [site.borderWidth, borderWidth],
      [site.motion, motion],
    ];
    for (const [copied, source] of groups) {
      for (const [name, value, appValue] of pairs(copied, source)) {
        expect([name, value]).toEqual([name, appValue]);
      }
    }
    for (const [name, style] of Object.entries(site.type)) {
      const appStyle = type[name as keyof typeof type];
      expect(style).toEqual({
        fontSize: appStyle.fontSize,
        lineHeight: appStyle.lineHeight,
      });
    }
  });

  it('become CSS variables in rem, so text follows the browser setting', () => {
    expect(site.cssVariables()).toContain('--color-accent: #FFC629;');
    expect(site.cssVariables()).toContain('--type-body-size: 1rem;');
  });
});
