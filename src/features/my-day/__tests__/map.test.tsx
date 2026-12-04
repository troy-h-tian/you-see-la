import { act, fireEvent, within } from '@testing-library/react-native';
import { renderRouter, screen } from 'expo-router/testing-library';
import * as supabase from '@/data/supabase';
import { between, fixtureShop, SOFI } from '@/domain/__testutils__/helpers';
import type { Shop } from '@/domain/types';
import { DEMO_ORIGIN, resetDemoSession } from '@/location/session';
import { useAppStore } from '@/state/store';
import { unlabeledPressables } from '../../../../tests/a11y';

let mockShops: Shop[] = [];

jest.mock('@/data/repository', () => {
  const actual = jest.requireActual('@/data/repository');
  const schema = jest.requireActual('@/data/schema');
  return {
    ...actual,
    shopRepository: {
      getAll: () => Promise.resolve(mockShops),
      getById: (id: string) =>
        Promise.resolve(mockShops.find((shop) => shop.id === id) ?? null),
      getByIds: (ids: string[]) =>
        Promise.resolve(mockShops.filter((shop) => ids.includes(shop.id))),
    },
    eventRepository: actual.createJsonRepository(
      'event',
      schema.eventSchema,
      jest.requireActual('@/data/__fixtures__/events.json'),
    ),
  };
});

const EVENT_ID = 'fixture-demo-afternoon';

/** Three shops along the walk from the demo start to SoFi Stadium, slightly off the straight line. */
function corridorShops(): Shop[] {
  const offset = (fraction: number, lng: number) => {
    const point = between(DEMO_ORIGIN, SOFI.location, fraction);
    return { lat: point.lat, lng: point.lng + lng };
  };
  return [
    fixtureShop({
      id: 'fixture-records',
      name: 'Fixture Records Co.',
      location: offset(0.3, 0.002),
      category: 'records',
      interests: ['records'],
      tags: ['family-owned'],
    }),
    fixtureShop({
      id: 'fixture-coffee',
      name: 'Fixture Unknown Hours Coffee',
      location: offset(0.6, -0.002),
      category: 'coffee',
      interests: ['coffee'],
      hours: null,
    }),
    fixtureShop({
      id: 'fixture-vintage',
      name: 'Fixture Vintage Threads',
      location: offset(0.8, 0.001),
      category: 'vintage',
      interests: ['vintage'],
    }),
  ];
}

beforeEach(() => {
  mockShops = corridorShops();
  resetDemoSession();
  const store = useAppStore.getState();
  store.reset();
  store.setInterests(['records', 'coffee', 'vintage']);
  store.toggleEvent(EVENT_ID);
  store.startPlan(EVENT_ID, DEMO_ORIGIN);
  store.completeOnboarding();
});

async function openMap() {
  await renderRouter('./app', { initialUrl: '/' });
  await screen.findByTestId('marker-venue');
  await fireEvent.press(screen.getByRole('tab', { name: 'Stops' }));
}

const tab = (name: string) => screen.getByRole('tab', { name });
const handle = () => screen.getByRole('adjustable');

const plannedIds = () =>
  useAppStore.getState().plan?.stops.map((stop) => stop.shopId);

describe('Home map and sheet', () => {
  // The first render loads the Expo route tree with a cold Jest transform cache.
  it('marks the start, the venue and each suggestion', async () => {
    await openMap();
    expect(screen.getByTestId('marker-start')).toBeOnTheScreen();
    expect(screen.getByTestId('marker-venue')).toBeOnTheScreen();
    for (const shop of mockShops)
      expect(
        screen.getByTestId(`marker-suggestion-${shop.id}`),
      ).toBeOnTheScreen();
    expect(screen.getAllByTestId('leg')).toHaveLength(1);
  }, 30_000);

  it('adds a stop from a marker callout, numbered, with a dashed leg each side', async () => {
    await openMap();
    await fireEvent.press(
      screen.getByTestId('marker-suggestion-fixture-records'),
    );
    expect(plannedIds()).toEqual([]);
    await fireEvent.press(screen.getByRole('button', { name: 'Add to route' }));
    expect(plannedIds()).toEqual(['fixture-records']);
    expect(screen.getByTestId('marker-stop-fixture-records')).toBeOnTheScreen();
    expect(
      screen.queryByTestId('marker-suggestion-fixture-records'),
    ).toBeNull();
    const legs = screen.getAllByTestId('leg');
    expect(legs).toHaveLength(2);
    for (const leg of legs) expect(leg.props.lineDashPattern).toHaveLength(2);
    expect(
      within(screen.getByTestId('marker-stop-fixture-records')).getByText('1'),
    ).toBeOnTheScreen();
  });

  it('shows a shop photo, credits it on selection, and keeps its stop number', async () => {
    const photoShop = mockShops[0]!;
    const path = `shop-photos/${'a'.repeat(64)}/12345678-1234-1234-1234-123456789abc.jpg`;
    const url = 'https://fixture.example';
    photoShop.photo = {
      asset: `storage:${path}`,
      credit: photoShop.name,
      permission: 'owner-provided',
    };
    const config = jest
      .spyOn(supabase, 'supabaseConfig')
      .mockReturnValue({ url, anonKey: 'fixture-key' });

    try {
      await openMap();
      const suggestion = screen.getByTestId(
        'marker-suggestion-fixture-records',
      );
      expect(within(suggestion).getByTestId('shop-marker-photo')).toHaveProp(
        'source',
        {
          uri: `${url}/storage/v1/object/public/${path}`,
        },
      );
      const noPhoto = screen.getByTestId('marker-suggestion-fixture-coffee');
      expect(within(noPhoto).queryByTestId('shop-marker-photo')).toBeNull();
      expect(
        within(noPhoto).getByTestId('shop-marker-icon-coffee'),
      ).toBeOnTheScreen();

      const photoRow = screen.getByRole('button', {
        name: 'Open Fixture Records Co.',
      });
      const rowPhoto = within(photoRow).getByTestId('shop-photo');
      expect(rowPhoto).toHaveProp('source', {
        uri: `${url}/storage/v1/object/public/${path}`,
      });
      expect(
        within(photoRow).getByText(`Photo: ${photoShop.name}`),
      ).toBeOnTheScreen();
      await fireEvent(rowPhoto, 'error');
      expect(within(photoRow).queryByTestId('shop-photo')).toBeNull();
      expect(
        within(photoRow).getByRole('image', { name: photoShop.name }),
      ).toBeOnTheScreen();

      await fireEvent.press(suggestion);
      expect(screen.getByTestId('shop-photo')).toHaveProp('source', {
        uri: `${url}/storage/v1/object/public/${path}`,
      });
      expect(screen.getByText(`Photo: ${photoShop.name}`)).toBeOnTheScreen();
      await fireEvent.press(
        screen.getByRole('button', { name: 'Add to route' }),
      );

      const planned = screen.getByTestId('marker-stop-fixture-records');
      expect(within(planned).getByText('1')).toBeOnTheScreen();
      await fireEvent(
        within(planned).getByTestId('shop-marker-photo'),
        'error',
      );
      expect(within(planned).queryByTestId('shop-marker-photo')).toBeNull();
      expect(
        within(planned).getByTestId('shop-marker-icon-disc'),
      ).toBeOnTheScreen();
      expect(within(planned).getByText('1')).toBeOnTheScreen();
    } finally {
      config.mockRestore();
    }
  });

  it('undoes the most recent add and expires after five seconds', async () => {
    await openMap();
    const name = 'Add Fixture Vintage Threads to my day';
    jest.useFakeTimers();
    try {
      await fireEvent.press(screen.getByRole('button', { name }));
      expect(plannedIds()).toEqual(['fixture-vintage']);
      await fireEvent.press(screen.getByRole('button', { name: 'Undo' }));
      expect(plannedIds()).toEqual([]);
      await fireEvent.press(screen.getByRole('button', { name }));
      await act(async () => jest.advanceTimersByTime(4999));
      expect(screen.getByRole('button', { name: 'Undo' })).toBeOnTheScreen();
      await act(async () => jest.advanceTimersByTime(1));
      expect(screen.queryByRole('button', { name: 'Undo' })).toBeNull();
      expect(plannedIds()).toEqual(['fixture-vintage']);
    } finally {
      jest.useRealTimers();
    }
  });

  it('puts a new stop at the best position and lets you reorder and remove', async () => {
    await openMap();
    await fireEvent.press(
      screen.getByRole('button', {
        name: 'Add Fixture Vintage Threads to my day',
      }),
    );
    await fireEvent.press(
      screen.getByRole('button', { name: 'Add Fixture Records Co. to my day' }),
    );
    // Records sits earlier on the walk, so it goes first even though it was added second.
    expect(plannedIds()).toEqual(['fixture-records', 'fixture-vintage']);
    await fireEvent.press(
      screen.getByRole('button', { name: 'Move Fixture Records Co. later' }),
    );
    expect(plannedIds()).toEqual(['fixture-vintage', 'fixture-records']);
    await fireEvent.press(
      screen.getByRole('button', {
        name: 'Remove Fixture Records Co. from my day',
      }),
    );
    expect(plannedIds()).toEqual(['fixture-vintage']);
    expect(screen.getAllByTestId('leg')).toHaveLength(2);
  });

  it('opens a shop from the on-your-way list in Stops', async () => {
    await openMap();
    await fireEvent.press(
      screen.getByRole('button', { name: 'Open Fixture Records Co.' }),
    );
    expect(screen).toHavePathname('/shop/fixture-records');
  });

  it('starts with the sheet collapsed and nothing selected in the footer', async () => {
    await renderRouter('./app', { initialUrl: '/' });
    await screen.findByTestId('marker-venue');
    for (const name of ['Schedule', 'Stops', 'You'])
      expect(tab(name)).not.toBeSelected();
    expect(handle()).toHaveAccessibilityValue({ text: 'Closed' });
  });

  it('opens a panel from the footer and closes it with a second tap', async () => {
    await openMap();
    expect(tab('Stops')).toBeSelected();
    expect(handle()).toHaveAccessibilityValue({ text: 'Half open' });
    expect(handle()).toHaveProp('accessibilityLabel', 'Stops sheet');
    expect(screen.getByRole('header', { name: 'Stops' })).toBeOnTheScreen();
    await fireEvent.press(tab('Stops'));
    expect(tab('Stops')).not.toBeSelected();
    expect(handle()).toHaveAccessibilityValue({ text: 'Closed' });
  });

  it('raises and lowers the sheet from the handle', async () => {
    await openMap();
    await fireEvent(handle(), 'accessibilityAction', {
      nativeEvent: { actionName: 'increment' },
    });
    expect(handle()).toHaveAccessibilityValue({ text: 'Open' });
    await fireEvent(handle(), 'accessibilityAction', {
      nativeEvent: { actionName: 'decrement' },
    });
    await fireEvent(handle(), 'accessibilityAction', {
      nativeEvent: { actionName: 'decrement' },
    });
    expect(handle()).toHaveAccessibilityValue({ text: 'Closed' });
  });

  it('offers shop details from a suggested pin without adding the stop', async () => {
    await renderRouter('./app', { initialUrl: '/' });
    await screen.findByTestId('marker-venue');
    await fireEvent.press(
      screen.getByTestId('marker-suggestion-fixture-coffee'),
    );
    expect(tab('Stops')).toBeSelected();
    expect(
      screen.getByRole('header', { name: 'Fixture Unknown Hours Coffee' }),
    ).toBeOnTheScreen();

    expect(
      screen.getByRole('button', { name: 'Add to route' }),
    ).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Close' })).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'View details' }));
    expect(screen).toHavePathname('/shop/fixture-coffee');
    expect(plannedIds()).toEqual([]);
  });

  it('labels every pressable', async () => {
    await openMap();
    expect(unlabeledPressables()).toEqual([]);
  });
});
