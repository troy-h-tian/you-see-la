// An owner page as owner_page returns it, for the site's tests. Obviously fake.
import type { OwnerPage } from '../api';

export const fixturePage: OwnerPage = {
  language: 'en',
  today: '2026-11-27',
  shop: {
    id: 'fixture-records',
    name: 'Fixture Records Co.',
    neighborhood: 'Fixture Park',
    address: '1 Fixture St',
    hours: null,
    specialDay: null,
    ownersPick: null,
    hasPhoto: false,
    published: true,
  },
  pending: [],
  week: { since: '2026-11-23', checkins: 0, added: null, corridor: null },
};
