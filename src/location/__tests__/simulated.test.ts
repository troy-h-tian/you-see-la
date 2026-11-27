import { DeviceLocationSource } from '../LocationSource';
import { SimulatedLocationSource } from '../simulated';

const path = [
  { position: { lat: 34, lng: -118.3 }, offsetSeconds: 0 },
  { position: { lat: 34.001, lng: -118.3 }, offsetSeconds: 10 },
  { position: { lat: 34.002, lng: -118.3 }, offsetSeconds: 30 },
];

describe('SimulatedLocationSource', () => {
  afterEach(() => jest.useRealTimers());

  it('steps through the path and tells subscribers', () => {
    const source = new SimulatedLocationSource(path);
    const seen: number[] = [];
    const stop = source.subscribe((position) => seen.push(position.lat));
    expect(source.current()).toEqual(path[0]!.position);
    expect(source.step()).toBe(true);
    expect(source.step()).toBe(true);
    expect(source.step()).toBe(false);
    stop();
    source.reset();
    expect(seen).toEqual([34.001, 34.002]);
    expect(source.current()).toEqual(path[0]!.position);
  });

  it('plays in real time at a chosen speed, and pauses', () => {
    jest.useFakeTimers();
    const source = new SimulatedLocationSource(path);
    source.play(10);
    expect(source.isPlaying).toBe(true);
    jest.advanceTimersByTime(999);
    expect(source.current().lat).toBe(34);
    jest.advanceTimersByTime(1);
    expect(source.current().lat).toBe(34.001);
    source.pause();
    jest.advanceTimersByTime(10_000);
    expect(source.current().lat).toBe(34.001);
    source.play(10);
    jest.advanceTimersByTime(2_000);
    expect(source.atEnd).toBe(true);
    expect(source.isPlaying).toBe(false);
    source.play();
    expect(source.isPlaying).toBe(false);
  });

  it('needs a path', () => {
    expect(() => new SimulatedLocationSource([])).toThrow(/at least one point/);
    expect(() => new SimulatedLocationSource(path).setPath([])).toThrow(
      /at least one point/,
    );
  });

  it('jumps to a point, clamped to the ends of the path', () => {
    const source = new SimulatedLocationSource(path);
    const seen: number[] = [];
    source.subscribe((position) => seen.push(position.lat));
    source.jumpTo(2);
    expect(source.stepIndex).toBe(2);
    source.jumpTo(99);
    expect(source.atEnd).toBe(true);
    source.jumpTo(-1);
    expect(source.stepIndex).toBe(0);
    expect(seen).toEqual([34.002, 34.002, 34]);
  });

  it('swaps in a new path from its start', () => {
    const source = new SimulatedLocationSource(path);
    source.step();
    const seen: number[] = [];
    source.subscribe((position) => seen.push(position.lat));
    source.setPath([
      { position: { lat: 33.9, lng: -118.3 }, offsetSeconds: 0 },
    ]);
    expect(source.stepCount).toBe(1);
    expect(source.stepIndex).toBe(0);
    expect(seen).toEqual([33.9]);
  });
});

describe('DeviceLocationSource', () => {
  it('is not part of the POC', () => {
    const device = new DeviceLocationSource();
    expect(() => device.current()).toThrow('not in POC');
    expect(() => device.subscribe()).toThrow('not in POC');
  });
});
