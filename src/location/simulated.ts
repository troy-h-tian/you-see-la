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

  constructor(private readonly path: readonly PathPoint[]) {
    if (path.length === 0)
      throw new Error('SimulatedLocationSource needs at least one point');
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
