import { fireEvent, render, screen } from '@testing-library/react-native';
import { act } from 'react';
import { setLocale } from '@/i18n';
import { ErrorScreen } from '../ErrorBoundary';

afterEach(async () => {
  await act(async () => setLocale('en'));
});

it('counts the crash, says what happened and offers a retry', async () => {
  const send = jest.fn(async () => undefined);
  const retry = jest.fn(async () => undefined);
  const error = new RangeError('Invalid time value');
  await render(<ErrorScreen error={error} retry={retry} send={send} />);
  expect(
    screen.getByRole('header', { name: 'Something went wrong' }),
  ).toBeOnTheScreen();
  expect(send).toHaveBeenCalledWith({ name: 'error', error });
  await fireEvent.press(screen.getByRole('button', { name: 'Try again' }));
  expect(retry).toHaveBeenCalledTimes(1);
});

it('speaks Spanish too', async () => {
  await act(async () => setLocale('es'));
  await render(
    <ErrorScreen
      error={new Error('x')}
      retry={async () => undefined}
      send={async () => undefined}
    />,
  );
  expect(
    screen.getByRole('button', { name: 'Intentar de nuevo' }),
  ).toBeOnTheScreen();
});
