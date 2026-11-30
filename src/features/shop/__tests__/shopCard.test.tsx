import { act, fireEvent } from '@testing-library/react-native';
import { Linking, Platform } from 'react-native';
import { renderRouter, screen } from 'expo-router/testing-library';
import { everyDay, fixtureShop } from '@/domain/__testutils__/helpers';
import type { Shop } from '@/domain/types';
import { setLocale } from '@/i18n';
import { DEMO_ORIGIN, resetDemoSession, setDemoTime } from '@/location/session';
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

const full = fixtureShop({
  id: 'fixture-full',
  name: 'Fixture Records Co.',
  neighborhood: 'Leimert Park',
  address: '1 Fixture Place',
  interests: ['records'],
  tags: ['family-owned'],
  priceLevel: 2,
  hours: everyDay(600, 1080),
  ownersPick: { en: 'Ask for the fixture pressing.' },
  languagesSpoken: ['en', 'es'],
});

const bare = fixtureShop({
  id: 'fixture-bare',
  name: 'Fixture Bare Shop',
  interests: ['coffee'],
  category: 'coffee',
  hours: null,
  ownersPick: null,
  priceLevel: null,
  languagesSpoken: [],
  photo: null,
  website: null,
});

beforeEach(() => {
  mockShops = [
    full,
    bare,
    {
      ...bare,
      id: 'fixture-with-site',
      website: 'https://example.com/fixture',
    },
  ];
  resetDemoSession();
  const store = useAppStore.getState();
  store.reset();
  store.setInterests(['records']);
  store.startPlan('fixture-demo-afternoon', DEMO_ORIGIN);
  store.completeOnboarding();
});

afterEach(async () => {
  await act(async () => setLocale('en'));
});

const openShop = async (id: string) => {
  await renderRouter('./app', { initialUrl: `/shop/${id}` });
};

describe('Shop card', () => {
  it('shows every field a shop has', async () => {
    await openShop('fixture-full');
    expect(await screen.findByText('Fixture Records Co.')).toBeOnTheScreen();
    expect(screen.getByText('Leimert Park')).toBeOnTheScreen();
    expect(
      screen.getByText('Matches: Records and music gear'),
    ).toBeOnTheScreen();
    expect(screen.getByText('Family-owned')).toBeOnTheScreen();
    expect(screen.getByText('Open now')).toBeOnTheScreen();
    expect(screen.getByText(/^Open until 6:00\sPM$/)).toBeOnTheScreen();
    expect(screen.getByText(/^10:00\sAM–6:00\sPM$/)).toBeOnTheScreen();
    expect(screen.getByText("Owner's pick")).toBeOnTheScreen();
    expect(screen.getByText('Ask for the fixture pressing.')).toBeOnTheScreen();
    expect(screen.getByText('$$')).toBeOnTheScreen();
    expect(
      screen.getByText(/^Staff speak English(,)? and Spanish$/),
    ).toBeOnTheScreen();
  });

  it('looks complete with every optional field null', async () => {
    await openShop('fixture-bare');
    expect(await screen.findByText('Fixture Bare Shop')).toBeOnTheScreen();
    expect(screen.getByText('Hours not listed')).toBeOnTheScreen();
    expect(screen.queryByText("Owner's pick")).toBeNull();
    expect(screen.queryByText('Price')).toBeNull();
    expect(screen.queryByText(/^Staff speak/)).toBeNull();
    expect(screen.queryByRole('button', { name: /website/ })).toBeNull();
    expect(
      screen.getByRole('image', { name: 'Fixture Bare Shop' }),
    ).toBeOnTheScreen();
    expect(
      screen.getByText(
        'Info from OpenStreetMap and LA City records. May be out of date.',
      ),
    ).toBeOnTheScreen();
    expect(screen.getByText('© OpenStreetMap contributors')).toBeOnTheScreen();
  });

  it('links the website when hours are not listed', async () => {
    const open = jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined);
    await openShop('fixture-with-site');
    await fireEvent.press(
      await screen.findByRole('button', {
        name: "Open Fixture Bare Shop's website",
      }),
    );
    expect(open).toHaveBeenCalledWith('https://example.com/fixture');
    open.mockRestore();
  });

  it.each([
    ['17:45', /^Closes soon, at 6:00\sPM$/, null],
    ['08:00', 'Closed now', /^Opens today at 10:00\sAM$/],
    ['19:00', 'Closed now', /^Opens Sunday at 10:00\sAM$/],
  ])('at %s says %s', async (time, state, detail) => {
    setDemoTime(new Date(`2028-07-22T${time}:00-07:00`));
    await openShop('fixture-full');
    expect(await screen.findByText(state)).toBeOnTheScreen();
    if (detail) expect(screen.getByText(detail)).toBeOnTheScreen();
  });

  it('renders in Spanish, with the owner pick falling back to English', async () => {
    await act(async () => setLocale('es'));
    await openShop('fixture-full');
    expect(
      await screen.findByText('Recomendación del dueño'),
    ).toBeOnTheScreen();
    expect(screen.getByText('Ask for the fixture pressing.')).toBeOnTheScreen();
    expect(screen.getByText('Abierto ahora')).toBeOnTheScreen();
    expect(
      screen.getByText('© colaboradores de OpenStreetMap'),
    ).toBeOnTheScreen();
  });

  it('renders a bare shop in Spanish', async () => {
    await act(async () => setLocale('es'));
    await openShop('fixture-bare');
    expect(await screen.findByText('Horario no publicado')).toBeOnTheScreen();
    expect(screen.queryByText('Recomendación del dueño')).toBeNull();
  });

  it('uses the Spanish owner pick when there is one', async () => {
    mockShops = [
      {
        ...full,
        ownersPick: { en: 'Ask for it.', es: 'Pide la edición de prueba.' },
      },
    ];
    await act(async () => setLocale('es'));
    await openShop('fixture-full');
    expect(
      await screen.findByText('Pide la edición de prueba.'),
    ).toBeOnTheScreen();
  });

  it('adds to and removes from my day, reflecting the store', async () => {
    await openShop('fixture-full');
    await fireEvent.press(
      await screen.findByRole('button', { name: 'Add to my day' }),
    );
    expect(
      useAppStore.getState().plan?.stops.map((stop) => stop.shopId),
    ).toEqual(['fixture-full']);
    await fireEvent.press(
      screen.getByRole('button', { name: 'Remove from my day' }),
    );
    expect(useAppStore.getState().plan?.stops).toEqual([]);
  });

  it('opens walking directions in the platform maps app', async () => {
    const open = jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined);
    await openShop('fixture-full');
    await fireEvent.press(
      await screen.findByRole('button', {
        name: 'Walking directions to Fixture Records Co.',
      }),
    );
    expect(open).toHaveBeenCalledWith(
      Platform.OS === 'ios'
        ? expect.stringMatching(/^https:\/\/maps\.apple\.com\//)
        : expect.stringMatching(/^https:\/\/www\.google\.com\/maps\/dir\//),
    );
    open.mockRestore();
  });

  it('says so for an id that does not exist', async () => {
    await openShop('no-such-shop');
    expect(
      await screen.findByText("We couldn't find this shop."),
    ).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Back' })).toBeOnTheScreen();
  });

  it('labels every pressable', async () => {
    await openShop('fixture-full');
    await screen.findByText('Fixture Records Co.');
    expect(unlabeledPressables()).toEqual([]);
  });
});
