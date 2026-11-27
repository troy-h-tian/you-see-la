import * as Location from 'expo-location';
import {
  DeviceLocationSource,
  ManualLocationSource,
  requestLocationPermission,
  type WatchPosition,
} from '../device';

const fallback = { lat: 33.9887, lng: -118.3309 };
const near = { lat: 33.9622, lng: -118.3527 };

function fakeWatch() {
  const remove = jest.fn();
  let send: ((position: { lat: number; lng: number }) => void) | null = null;
  const watch: jest.MockedFunction<WatchPosition> = jest.fn((onPosition) => {
    send = onPosition;
    return Promise.resolve({ remove });
  });
  return { watch, remove, send: (position: typeof near) => send?.(position) };
}

describe('DeviceLocationSource', () => {
  it('reports the fallback until the first fix, then follows the phone', () => {
    const { watch, send } = fakeWatch();
    const source = new DeviceLocationSource(fallback, watch);
    expect(source.current()).toEqual(fallback);
    const seen: number[] = [];
    source.subscribe((position) => seen.push(position.lat));
    send(near);
    expect(source.current()).toEqual(near);
    expect(seen).toEqual([near.lat]);
  });

  it('watches only while someone listens', async () => {
    const { watch, remove } = fakeWatch();
    const source = new DeviceLocationSource(fallback, watch);
    expect(watch).not.toHaveBeenCalled();
    const stopA = source.subscribe(() => {});
    const stopB = source.subscribe(() => {});
    expect(watch).toHaveBeenCalledTimes(1);
    stopA();
    await Promise.resolve();
    expect(remove).not.toHaveBeenCalled();
    stopB();
    await new Promise((resolve) => setImmediate(resolve));
    expect(remove).toHaveBeenCalledTimes(1);
  });

  it('keeps the fallback when the watch fails', async () => {
    const source = new DeviceLocationSource(fallback, () =>
      Promise.reject(new Error('Location services are off')),
    );
    source.subscribe(() => {});
    await new Promise((resolve) => setImmediate(resolve));
    expect(source.current()).toEqual(fallback);
  });
});

describe('ManualLocationSource', () => {
  it('stays where it was put, and tells listeners when moved', () => {
    const source = new ManualLocationSource(fallback);
    const seen: number[] = [];
    source.subscribe((position) => seen.push(position.lat));
    source.set(near);
    expect(source.current()).toEqual(near);
    expect(seen).toEqual([near.lat]);
  });
});

describe('requestLocationPermission', () => {
  const ask = jest.mocked(Location.requestForegroundPermissionsAsync);

  it.each([
    [{ granted: true, canAskAgain: true }, 'granted'],
    [{ granted: false, canAskAgain: true }, 'denied'],
    [{ granted: false, canAskAgain: false }, 'blocked'],
  ])('maps %o to %s', async (response, expected) => {
    ask.mockResolvedValueOnce(
      response as Awaited<
        ReturnType<typeof Location.requestForegroundPermissionsAsync>
      >,
    );
    expect(await requestLocationPermission()).toBe(expected);
  });

  it('treats an error as a no', async () => {
    ask.mockRejectedValueOnce(new Error('unavailable'));
    expect(await requestLocationPermission()).toBe('denied');
  });
});
