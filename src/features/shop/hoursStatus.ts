import { closesAt, opensNext, openStatusAt } from '@/domain/hours';
import type { WeeklyHours } from '@/domain/types';

/** Within this many minutes of closing, the card says it closes soon. */
export const CLOSING_SOON_MINUTES = 30;

export type HoursStatus =
  | { kind: 'open'; closes: Date | null }
  | { kind: 'closing-soon'; closes: Date }
  | { kind: 'closed'; opens: Date | null }
  | { kind: 'unknown' };

/** What the shop card says about today's hours at `now`. Unknown hours stay unknown. */
export function hoursStatus(hours: WeeklyHours | null, now: Date): HoursStatus {
  const status = openStatusAt(hours, now);
  if (status === 'unknown') return { kind: 'unknown' };
  if (status === 'closed')
    return { kind: 'closed', opens: opensNext(hours, now) };
  const closes = closesAt(hours, now);
  if (
    closes &&
    closes.getTime() - now.getTime() <= CLOSING_SOON_MINUTES * 60_000
  )
    return { kind: 'closing-soon', closes };
  return { kind: 'open', closes };
}
