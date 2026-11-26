import { SimulatedClock, SystemClock } from '../clock';

describe('clocks', () => {
  it('the system clock reads the real time', () => {
    const before = Date.now();
    const now = new SystemClock().now().getTime();
    expect(now).toBeGreaterThanOrEqual(before);
    expect(now).toBeLessThanOrEqual(Date.now());
  });

  it('the simulated clock only moves when set or advanced', () => {
    const clock = new SimulatedClock(new Date('2028-07-22T12:00:00-07:00'));
    expect(clock.now().toISOString()).toBe('2028-07-22T19:00:00.000Z');
    clock.advance(90);
    expect(clock.now().toISOString()).toBe('2028-07-22T20:30:00.000Z');
    clock.set(new Date('2028-07-23T00:00:00Z'));
    expect(clock.now().toISOString()).toBe('2028-07-23T00:00:00.000Z');
  });

  it('hands out copies, so callers cannot move it', () => {
    const clock = new SimulatedClock(new Date(0));
    clock.now().setTime(5_000);
    expect(clock.now().getTime()).toBe(0);
  });
});
