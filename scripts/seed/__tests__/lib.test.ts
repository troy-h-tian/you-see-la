import { readFileSync } from 'node:fs';
import {
  buildSeedSql,
  hostedRequests,
  loadSeedData,
  type SeedData,
} from '../lib';

const data: SeedData = loadSeedData('supabase/tests/fixtures/shops.json');

describe('seed', () => {
  it('loads the app venues and events, the weights and the records', () => {
    expect(data.venues.length).toBeGreaterThan(0);
    expect(data.events.length).toBeGreaterThan(0);
    expect(data.records).toHaveLength(6);
    expect(data.weights).toEqual({ quality_tag: 0.5, boost_weight: 0.4 });
  });

  it('writes one transaction with upserts and one import per shop', () => {
    const sql = buildSeedSql(data);
    expect(sql.startsWith('-- Generated')).toBe(true);
    expect(sql).toContain('begin;');
    expect(sql.trimEnd().endsWith('commit;')).toBe(true);
    expect(sql).toContain(
      'on conflict (id) do update set name = excluded.name',
    );
    expect(sql.match(/select public\.import_shop\(/g)).toHaveLength(6);
    expect(sql).toContain(
      'update public.ranking_weights set quality_tag = 0.5, boost_weight = 0.4;',
    );
  });

  it('escapes quotes', () => {
    const sql = buildSeedSql({
      ...data,
      venues: [
        {
          id: 'fixture-venue',
          name: "Fixture's Venue",
          location: { lat: 1, lng: 2 },
        },
      ],
      records: [],
    });
    expect(sql).toContain("('fixture-venue', 'Fixture''s Venue', 1, 2)");
  });

  it('sends the same seed to the hosted project, imports through the RPC', () => {
    const requests = hostedRequests(data);
    expect(
      requests.map((request) => `${request.method} ${request.path}`),
    ).toEqual([
      'POST venues?on_conflict=id',
      'POST events?on_conflict=id',
      'PATCH ranking_weights?id=eq.true',
      ...Array(6).fill('POST rpc/import_shop'),
    ]);
  });

  it('keeps supabase/seed.sql in step with its inputs', () => {
    expect(readFileSync('supabase/seed.sql', 'utf8')).toBe(
      buildSeedSql(loadSeedData('supabase/seed/shops.json')),
    );
  });
});
