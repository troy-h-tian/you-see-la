// The whole MVP flow on the phone's own location: onboarding, a nearby alert, and "I went". Every
// request the app makes is captured, and none may carry a position (docs/PRIVACY.md).
import { fireEvent } from '@testing-library/react-native';
import * as Location from 'expo-location';
import { renderRouter, screen } from 'expo-router/testing-library';
import { act } from 'react';
import { resetDemoSession } from '@/location/session';
import { useAppStore } from '@/state/store';

type Reading = { coords: { latitude: number; longitude: number } };
let mockSend: ((reading: Reading) => void) | null = null;
const mockFetch = jest.fn<Promise<Response>, [string, RequestInit?]>();

jest.mock('@/data/repository', () => {
  const actual = jest.requireActual('@/data/repository');
  const supabase = jest.requireActual('@/data/supabase');
  const rows = jest.requireActual('@/data/rows');
  const config = {
    url: 'https://fixture.supabase.test',
    anonKey: 'fixture-anon-key',
  };
  const remote = (
    path: string,
    cacheKey: string,
    fromRow: unknown,
    fallback: unknown,
  ) =>
    supabase.createRemoteRepository({
      config,
      path,
      cacheKey,
      fromRow,
      fallback,
      fetchImpl: (url: string, init?: RequestInit) => mockFetch(url, init),
    });
  const empty = actual.createJsonRepository(
    'empty',
    jest.requireActual('zod').z.never(),
    [],
  );
  return {
    ...actual,
    shopRepository: remote(
      'public_shops?select=*&order=id',
      'shops',
      rows.fromShopRow,
      empty,
    ),
    eventRepository: remote(
      'events?select=*&order=starts_at',
      'events',
      rows.fromEventRow,
      empty,
    ),
    venueRepository: remote(
      'venues?select=*&order=id',
      'venues',
      rows.fromVenueRow,
      empty,
    ),
  };
});

jest.mock('react-native-confetti-cannon', () => ({
  __esModule: true,
  default: () => null,
}));
jest.mock('expo-haptics', () => ({
  impactAsync: jest.fn(() => Promise.resolve()),
  ImpactFeedbackStyle: { Light: 'light' },
}));

const fixtureShops = jest.requireActual('@/data/__fixtures__/shops.json') as {
  id: string;
  name: string;
  location: { lat: number; lng: number };
  source: { osmId?: string; lacityAccount?: string; retrievedOn: string };
  [key: string]: unknown;
}[];
const fixtureEvents = jest.requireActual('@/data/__fixtures__/events.json') as {
  id: string;
  name: unknown;
  venueId: string;
  startsAt: string;
  isDemo: boolean;
}[];
const venues = jest.requireActual('@/data/venues.json') as {
  id: string;
  name: string;
  location: { lat: number; lng: number };
}[];

const tableRows: Record<string, unknown[]> = {
  public_shops: fixtureShops.map((shop) => ({
    id: shop.id,
    name: shop.name,
    neighborhood: shop.neighborhood,
    address: shop.address,
    lat: shop.location.lat,
    lng: shop.location.lng,
    category: shop.category,
    interests: shop.interests,
    tags: shop.tags,
    price_level: shop.priceLevel,
    hours: shop.hours,
    owners_pick: shop.ownersPick,
    languages_spoken: shop.languagesSpoken,
    website: shop.website,
    photo: shop.photo,
    base_score: shop.baseScore,
    osm_id: shop.source.osmId ?? null,
    lacity_account: shop.source.lacityAccount ?? null,
    retrieved_on: shop.source.retrievedOn,
    reviewed: shop.reviewed,
  })),
  events: fixtureEvents.map((event) => ({
    id: event.id,
    name: event.name,
    venue_id: event.venueId,
    starts_at: event.startsAt,
    is_demo: event.isDemo,
  })),
  venues: venues.map((venue) => ({
    id: venue.id,
    name: venue.name,
    lat: venue.location.lat,
    lng: venue.location.lng,
  })),
};

const coffee = fixtureShops.find(
  (shop) => shop.id === 'fixture-unknown-hours-coffee',
)!;
const saved = { ...process.env };

beforeEach(() => {
  process.env.EXPO_PUBLIC_SUPABASE_URL = 'https://fixture.supabase.test';
  process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY = 'fixture-anon-key';
  global.fetch = ((url: string, init?: RequestInit) =>
    mockFetch(url, init)) as typeof fetch;
  mockFetch.mockImplementation((url) => {
    const table = new URL(url).pathname.split('/').at(-1)!;
    const body = table === 'record_checkin' ? true : (tableRows[table] ?? []);
    return Promise.resolve(new Response(JSON.stringify(body), { status: 200 }));
  });
  jest.mocked(Location.requestForegroundPermissionsAsync).mockResolvedValue({
    granted: true,
    canAskAgain: true,
  } as Awaited<ReturnType<typeof Location.requestForegroundPermissionsAsync>>);
  jest
    .mocked(Location.watchPositionAsync)
    .mockImplementation((_options, callback) => {
      mockSend = callback as unknown as (reading: Reading) => void;
      return Promise.resolve({ remove: jest.fn() });
    });
  useAppStore.getState().reset();
  resetDemoSession();
});

afterEach(() => {
  process.env = { ...saved };
});

function moveTo(lat: number, lng: number) {
  act(() => mockSend?.({ coords: { latitude: lat, longitude: lng } }));
}

it('alerts and checks in on the real location without sending any position', async () => {
  await renderRouter('./app', { initialUrl: '/' });
  await fireEvent.press(
    await screen.findByRole('button', { name: 'Get started' }),
  );
  await fireEvent.press(
    await screen.findByRole('button', { name: 'Use my location' }),
  );
  moveTo(33.9887, -118.3309);
  await fireEvent.press(
    await screen.findByRole('button', { name: 'Continue' }),
  );
  await fireEvent.press(
    await screen.findByRole('checkbox', {
      name: 'Fixture demo event, afternoon',
    }),
  );
  await fireEvent.press(screen.getByRole('button', { name: 'Continue' }));
  await fireEvent.press(
    await screen.findByRole('checkbox', { name: 'Coffee' }),
  );
  await fireEvent.press(screen.getByRole('button', { name: 'Show my day' }));
  await screen.findByRole('header', { name: 'My Day' });

  // About 45 m from the coffee shop.
  moveTo(coffee.location.lat + 0.0004, coffee.location.lng);
  expect(
    await screen.findByText(`${coffee.name} is right here!`),
  ).toBeOnTheScreen();
  await fireEvent.press(screen.getByRole('button', { name: 'See the shop' }));

  const went = await screen.findByRole('button', { name: 'I went' });
  expect(went.props.accessibilityState).toMatchObject({ disabled: false });
  await fireEvent.press(went);
  expect(
    await screen.findByText('Thanks. We counted your visit.'),
  ).toBeOnTheScreen();

  const requests = mockFetch.mock.calls.map(
    ([url, init]) => `${url} ${init?.body ? String(init.body) : ''}`,
  );
  expect(
    requests.some((request) => request.includes('rpc/record_checkin')),
  ).toBe(true);
  expect(requests.some((request) => request.includes('public_shops'))).toBe(
    true,
  );
  for (const request of requests) {
    expect(request).not.toMatch(/-?\d{1,3}\.\d{2,}/);
    expect(request).not.toMatch(/lat|lng|latitude|longitude/i);
  }
});

it('keeps I went off away from the shop', async () => {
  useAppStore.getState().completeOnboarding();
  await renderRouter('./app', { initialUrl: `/shop/${coffee.id}` });
  const went = await screen.findByRole('button', { name: 'I went' });
  expect(went.props.accessibilityState).toMatchObject({ disabled: true });
  expect(
    screen.getByText("You can check in once you're at the shop."),
  ).toBeOnTheScreen();
});
