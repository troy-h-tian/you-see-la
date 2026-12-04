import { act, fireEvent } from '@testing-library/react-native';
import { Dimensions } from 'react-native';
import { renderRouter, screen, testRouter } from 'expo-router/testing-library';
import { setLocale } from '@/i18n';
import { appClock, locationMode, resetDemoSession } from '@/location/session';
import { useAppStore } from '@/state/store';
import { unlabeledPressables } from '../../../../tests/a11y';

jest.mock('@/data/repository', () => {
  const actual = jest.requireActual('@/data/repository');
  const schema = jest.requireActual('@/data/schema');
  return {
    ...actual,
    shopRepository: actual.createJsonRepository(
      'shop',
      schema.shopSchema,
      jest.requireActual('@/data/__fixtures__/shops.json'),
    ),
    eventRepository: actual.createJsonRepository(
      'event',
      schema.eventSchema,
      jest.requireActual('@/data/__fixtures__/events.json'),
    ),
  };
});

const initialWindow = Dimensions.get('window');
const initialScreen = Dimensions.get('screen');

beforeEach(() => {
  useAppStore.getState().reset();
  resetDemoSession();
});

afterEach(async () => {
  Dimensions.set({ window: initialWindow, screen: initialScreen });
  await act(async () => setLocale('en'));
});

const isDisabled = (label: string) =>
  screen.getByRole('button', { name: label }).props.accessibilityState
    ?.disabled === true;

describe('Welcome', () => {
  it('switches the whole screen to Spanish at once', async () => {
    await renderRouter('./app', { initialUrl: '/' });
    expect(await screen.findByText('Choose your language')).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('checkbox', { name: 'Español' }));
    expect(screen.getByText('Elige tu idioma')).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Empezar' })).toBeOnTheScreen();
    expect(useAppStore.getState().locale).toBe('es');
  });

  it('has no sign-in and goes on to the location question', async () => {
    await renderRouter('./app', { initialUrl: '/' });
    expect(screen.queryByText(/sign in/i)).toBeNull();
    await fireEvent.press(
      await screen.findByRole('button', { name: 'Get started' }),
    );
    expect(screen).toHavePathname('/location');
  });
});

describe('Tickets', () => {
  it('keeps Continue disabled, with a reason, until an event is picked', async () => {
    await renderRouter('./app', { initialUrl: '/tickets' });
    const event = await screen.findByRole('checkbox', {
      name: 'Fixture demo event, afternoon',
    });
    expect(isDisabled('Continue')).toBe(true);
    expect(
      screen.getByText('Pick at least one event to continue.'),
    ).toBeOnTheScreen();
    await fireEvent.press(event);
    expect(isDisabled('Continue')).toBe(false);
    expect(screen.getByText('1 event added')).toBeOnTheScreen();
    expect(useAppStore.getState().eventIds).toEqual(['fixture-demo-afternoon']);
  });

  it('shows the venue and the local date and time', async () => {
    await renderRouter('./app', { initialUrl: '/tickets' });
    expect(await screen.findByText('Saturday, July 22')).toBeOnTheScreen();
    expect(screen.getByText(/^SoFi Stadium, 6:00\sPM$/)).toBeOnTheScreen();
  });
});

describe('Interests', () => {
  it('needs one interest, allows up to five, and saves them', async () => {
    await renderRouter('./app', { initialUrl: '/interests' });
    const coffee = await screen.findByRole('checkbox', { name: 'Coffee' });
    expect(isDisabled('Show my day')).toBe(true);
    expect(
      screen.getByText('Pick at least one to continue.'),
    ).toBeOnTheScreen();
    for (const name of [
      'Coffee',
      'Bookstores',
      'Vintage and thrift',
      'Records and music gear',
      'Art galleries',
    ]) {
      await fireEvent.press(screen.getByRole('checkbox', { name }));
    }
    expect(coffee.props.accessibilityState).toMatchObject({ checked: true });
    expect(
      screen.getByText("That's 5, the most you can pick."),
    ).toBeOnTheScreen();
    expect(
      screen.getByRole('checkbox', { name: 'Bakeries and sweets' }).props
        .accessibilityState,
    ).toMatchObject({
      disabled: true,
    });
    expect(useAppStore.getState().interests).toHaveLength(5);
    expect(isDisabled('Show my day')).toBe(false);
  });

  it('finishes onboarding on My Day, and Back cannot return', async () => {
    useAppStore.getState().toggleEvent('fixture-demo-afternoon');
    await renderRouter('./app', { initialUrl: '/interests' });
    await fireEvent.press(
      await screen.findByRole('checkbox', { name: 'Coffee' }),
    );
    await fireEvent.press(screen.getByRole('button', { name: 'Show my day' }));
    expect(screen).toHavePathname('/');
    expect(useAppStore.getState().onboardingComplete).toBe(true);
    expect(useAppStore.getState().plan?.eventId).toBe('fixture-demo-afternoon');
    expect(screen.queryByText('What are you into?')).toBeNull();
  });
});

describe('the whole flow', () => {
  it('plans from noon on the ticket date after picking a station, and Back cannot return', async () => {
    await renderRouter('./app', { initialUrl: '/' });
    await fireEvent.press(
      await screen.findByRole('button', { name: 'Get started' }),
    );
    await fireEvent.press(
      await screen.findByRole('button', { name: 'Pick my area instead' }),
    );
    await fireEvent.press(screen.getByRole('checkbox', { name: 'Hyde Park' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Continue' }));
    await fireEvent.press(
      await screen.findByRole('button', { name: 'Continue' }),
    );
    await fireEvent.press(
      await screen.findByRole('checkbox', {
        name: 'Fixture demo event, morning',
      }),
    );
    await fireEvent.press(screen.getByRole('button', { name: 'Continue' }));
    await fireEvent.press(
      await screen.findByRole('checkbox', { name: 'Coffee' }),
    );
    await fireEvent.press(screen.getByRole('button', { name: 'Show my day' }));
    expect(screen).toHavePathname('/');
    expect(testRouter.canGoBack()).toBe(false);
    expect(appClock.now()).toEqual(new Date('2028-07-23T12:00:00-07:00'));

    await fireEvent(
      await screen.findByRole('header', { name: 'My Day' }),
      'longPress',
    );
    await fireEvent.press(
      await screen.findByRole('checkbox', { name: '3:00 PM' }),
    );
    expect(appClock.now()).toEqual(new Date('2028-07-23T15:00:00-07:00'));
    await fireEvent.press(
      screen.getByRole('button', { name: 'Set demo clock to noon' }),
    );
    expect(appClock.now()).toEqual(new Date('2028-07-23T12:00:00-07:00'));
    expect(locationMode()).toBe('manual');
  });
});

describe('accessibility', () => {
  it.each(['/', '/location', '/tickets', '/interests'])(
    'labels every pressable on %s',
    async (url) => {
      await renderRouter('./app', { initialUrl: url });
      await screen.findAllByRole('button');
      expect(unlabeledPressables()).toEqual([]);
    },
  );

  it.each(['/', '/location', '/tickets', '/interests'])(
    'renders %s at the largest text size',
    async (url) => {
      Dimensions.set({
        window: { ...initialWindow, fontScale: 3.1 },
        screen: { ...initialScreen, fontScale: 3.1 },
      });
      const error = jest.spyOn(console, 'error').mockImplementation(() => {});
      await renderRouter('./app', { initialUrl: url });
      expect((await screen.findAllByRole('button')).length).toBeGreaterThan(0);
      expect(error).not.toHaveBeenCalled();
      error.mockRestore();
    },
  );
});
