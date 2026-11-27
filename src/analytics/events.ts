// The anonymous events the pilot counts, and exactly what each request sends to record_event.
// Nothing here takes a position, a name or a device id; docs/PRIVACY.md lists the fields.

export const EVENT_NAMES = [
  'app_open',
  'onboarding_complete',
  'stop_recommended',
  'stop_added',
  'stop_removed',
  'alert_shown',
  'checkin',
  'error',
] as const;
export type EventName = (typeof EVENT_NAMES)[number];

/** Events about one shop, which carry its id. */
export type ShopEventName = Extract<
  EventName,
  'stop_recommended' | 'stop_added' | 'stop_removed' | 'alert_shown' | 'checkin'
>;

export type AppEvent =
  | { name: 'app_open' | 'onboarding_complete' }
  | { name: ShopEventName; shopId: string }
  | { name: 'error'; error: unknown };

export interface EventPayload {
  p_name: EventName;
  p_install_hash: string;
  p_shop_id?: string;
  p_detail?: string;
}

const DETAIL_LIMIT = 120;

/**
 * The error's kind and the first line of its message, with every digit taken out so it can't
 * carry a coordinate, an id or a phone number, and any word with an @ or a :// (an email or a
 * link) cut. The database refuses any digit as well.
 */
export function errorDetail(error: unknown): string {
  const kind =
    error instanceof Error
      ? error.name
      : typeof error === 'string'
        ? 'Error'
        : 'Unknown';
  const message =
    error instanceof Error
      ? error.message
      : typeof error === 'string'
        ? error
        : '';
  const firstLine = message.split('\n')[0] ?? '';
  const text = `${kind}: ${firstLine}`
    .replace(/\S*(@|:\/\/)\S*/g, '…')
    .replace(/[0-9]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  return text.slice(0, DETAIL_LIMIT);
}

export function eventPayload(
  event: AppEvent,
  installHash: string,
): EventPayload {
  const base = { p_name: event.name, p_install_hash: installHash };
  if (event.name === 'error')
    return { ...base, p_detail: errorDetail(event.error) };
  if ('shopId' in event) return { ...base, p_shop_id: event.shopId };
  return base;
}
