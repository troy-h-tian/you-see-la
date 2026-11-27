import {
  between,
  EVENT,
  everyDay,
  fixtureShop,
  NOON,
  ORIGIN,
  SOFI,
} from '../__testutils__/helpers';
import {
  baseScore,
  rankingConfig,
  rankStops,
  type RankContext,
} from '../ranking';
import type { Shop } from '../types';

const context = (overrides: Partial<RankContext> = {}): RankContext => ({
  interests: ['records', 'vintage'],
  origin: ORIGIN,
  plannedShops: [],
  event: EVENT,
  venue: SOFI,
  now: NOON,
  ...overrides,
});

const ids = (shops: Shop[], ctx = context()) =>
  rankStops(shops, ctx).map((stop) => stop.shop.id);
const midpoint = between(ORIGIN, SOFI.location, 0.5);

describe('rankStops', () => {
  it('excludes a shop that is closed when the visitor would arrive', () => {
    const closed = fixtureShop({ id: 'closed', hours: everyDay(540, 600) });
    const open = fixtureShop({ id: 'open' });
    expect(ids([closed, open])).toEqual(['open']);
  });

  it('includes a shop with unknown hours, below an equal shop known to be open', () => {
    const unknown = fixtureShop({ id: 'a-unknown', hours: null });
    const known = fixtureShop({ id: 'b-known' });
    expect(ids([unknown, known])).toEqual(['b-known', 'a-unknown']);
  });

  it('leaves out shops over the detour cap', () => {
    const far = fixtureShop({
      id: 'far',
      location: { lat: midpoint.lat + 0.03, lng: midpoint.lng },
    });
    const near = fixtureShop({ id: 'near' });
    const ranked = rankStops([far, near], context());
    expect(ranked.map((stop) => stop.shop.id)).toEqual(['near']);
    expect(
      ranked.every(
        (stop) => stop.detourMinutes <= rankingConfig.maxDetourMinutes,
      ),
    ).toBe(true);
  });

  it('leaves out shops already in the plan', () => {
    const planned = fixtureShop({ id: 'planned' });
    expect(
      ids(
        [planned, fixtureShop({ id: 'other' })],
        context({ plannedShops: [planned] }),
      ),
    ).toEqual(['other']);
  });

  it('leaves out a shop that would make the visitor late', () => {
    const shop = fixtureShop({ id: 'late' });
    expect(
      ids([shop], context({ now: new Date('2028-07-22T17:20:00-07:00') })),
    ).toEqual([]);
    expect(
      ids([shop], context({ now: new Date('2028-07-22T16:00:00-07:00') })),
    ).toEqual(['late']);
  });

  it('never lets the boost lift a shop above one with more interest matches', () => {
    const boosted = fixtureShop({
      id: 'a-boosted',
      interests: ['records'],
      baseScore: baseScore(0, 1),
    });
    const better = fixtureShop({
      id: 'b-better',
      interests: ['records', 'vintage'],
      baseScore: baseScore(0, 0),
    });
    expect(ids([boosted, better])).toEqual(['b-better', 'a-boosted']);
    expect(rankingConfig.boostWeight).toBeLessThan(rankingConfig.interestMatch);
  });

  it('combines tags and the boost into a base score rounded to one decimal', () => {
    expect(baseScore(0, 0)).toBe(0);
    expect(baseScore(2, 0)).toBe(1);
    expect(baseScore(1, 0.8)).toBe(0.8);
    expect(baseScore(2, 0.6)).toBe(1.2);
    expect(baseScore(0, 0.125)).toBe(0.1);
    expect(baseScore(0, 1)).toBeLessThan(rankingConfig.interestMatch);
  });

  it('breaks an otherwise equal tie with the boost', () => {
    const plain = fixtureShop({ id: 'a-plain' });
    const boosted = fixtureShop({
      id: 'b-boosted',
      baseScore: baseScore(0, 0.8),
    });
    expect(ids([plain, boosted])).toEqual(['b-boosted', 'a-plain']);
  });

  it('never shows a shop with no interest or quality match, whatever its boost', () => {
    const unmatched = fixtureShop({
      id: 'unmatched',
      interests: ['coffee'],
      baseScore: baseScore(0, 1),
    });
    expect(ids([unmatched])).toEqual([]);
    expect(
      ids([
        fixtureShop({
          id: 'tagged',
          interests: ['coffee'],
          tags: ['family-owned'],
        }),
      ]),
    ).toEqual(['tagged']);
  });

  it('gives reasons from interests and tags, never the boost', () => {
    const [stop] = rankStops(
      [
        fixtureShop({
          id: 'shop',
          tags: ['novel', 'family-owned'],
          baseScore: baseScore(2, 1),
        }),
      ],
      context(),
    );
    expect(stop?.reasons).toEqual([
      'matches-interest',
      'novel',
      'family-owned',
    ]);
  });

  it('is deterministic, with ties broken by id', () => {
    const shops = ['c', 'a', 'b'].map((id) => fixtureShop({ id }));
    expect(ids(shops)).toEqual(['a', 'b', 'c']);
    expect(ids([...shops].reverse())).toEqual(['a', 'b', 'c']);
  });

  it('accounts for planned stops when checking arrival and detour', () => {
    const planned = fixtureShop({
      id: 'planned',
      location: between(ORIGIN, SOFI.location, 0.25),
    });
    const [stop] = rankStops(
      [
        fixtureShop({
          id: 'next',
          location: between(ORIGIN, SOFI.location, 0.75),
        }),
      ],
      context({ plannedShops: [planned] }),
    );
    expect(stop?.detourMinutes).toBe(0);
  });
});
