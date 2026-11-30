import type { LatLng } from '../domain/types';
import type { LocationSource } from './LocationSource';

export interface PathPoint {
  position: LatLng;
  /** Seconds from the start of the path when the visitor reaches this point. */
  offsetSeconds: number;
}

/** Plays a scripted walk for the demo, one point at a time or in real time. */
export class SimulatedLocationSource implements LocationSource {
  private index = 0;
  private timer: ReturnType<typeof setTimeout> | null = null;
  private readonly listeners = new Set<(position: LatLng) => void>();
  private path: readonly PathPoint[];

  constructor(path: readonly PathPoint[]) {
    this.path = checked(path);
  }

  current(): LatLng {
    return this.path[this.index]!.position;
  }

  subscribe(listener: (position: LatLng) => void): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  get isPlaying(): boolean {
    return this.timer !== null;
  }

  get atEnd(): boolean {
    return this.index === this.path.length - 1;
  }

  /** Where on the path the walk is, counting from 0. */
  get stepIndex(): number {
    return this.index;
  }

  get stepCount(): number {
    return this.path.length;
  }

  /** Swaps in another walk and starts it from its first point. */
  setPath(path: readonly PathPoint[]): void {
    this.path = checked(path);
    this.reset();
  }

  /** Moves straight to a point on the path, clamped to its ends. */
  jumpTo(index: number, { notify = true } = {}): void {
    this.pause();
    this.index = Math.min(Math.max(0, index), this.path.length - 1);
    if (notify) this.emit();
  }

  /** Moves to the next point. Returns false at the end of the path. */
  step(): boolean {
    if (this.atEnd) return false;
    this.index += 1;
    this.emit();
    return true;
  }

  /** Walks the rest of the path, waiting each point's offset divided by `speed`. */
  play(speed = 1): void {
    if (this.timer || this.atEnd) return;
    const next = this.path[this.index + 1]!;
    const wait =
      ((next.offsetSeconds - this.path[this.index]!.offsetSeconds) * 1000) /
      speed;
    this.timer = setTimeout(
      () => {
        this.timer = null;
        this.step();
        this.play(speed);
      },
      Math.max(0, wait),
    );
  }

  pause(): void {
    if (this.timer) clearTimeout(this.timer);
    this.timer = null;
  }

  reset(): void {
    this.pause();
    this.index = 0;
    this.emit();
  }

  private emit(): void {
    const position = this.current();
    for (const listener of this.listeners) listener(position);
  }
}

function checked(path: readonly PathPoint[]): readonly PathPoint[] {
  if (path.length === 0)
    throw new Error('SimulatedLocationSource needs at least one point');
  return path;
}
