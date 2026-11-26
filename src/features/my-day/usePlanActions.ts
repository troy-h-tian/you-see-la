// Adding, removing and reordering stops, with one short layout transition and a five-second Undo after an add.
import { useCallback, useEffect, useState } from 'react';
import { AccessibilityInfo, LayoutAnimation } from 'react-native';
import { useTranslation } from 'react-i18next';
import { motion } from '@/design/tokens';
import { useReduceMotion } from '@/design/useReduceMotion';
import { leaveBy } from '@/domain/detour';
import type { Shop } from '@/domain/types';
import { formatTime } from '@/i18n/format';
import { demoClock } from '@/location/session';
import { selectLocale, useAppStore } from '@/state/store';
import type { DayView } from './useMyDay';

/** How long the Undo offer stays up after adding a stop. */
export const UNDO_SECONDS = 5;

export interface PendingUndo {
  shopId: string;
  shopName: string;
  /** "Route updated. Leave by 4:47 PM." */
  message: string;
}

export function usePlanActions(view: DayView | null) {
  const { t } = useTranslation();
  const locale = useAppStore(selectLocale);
  const reduceMotion = useReduceMotion();
  const [pending, setPending] = useState<PendingUndo | null>(null);

  useEffect(() => {
    if (!pending) return;
    const timer = setTimeout(() => setPending(null), UNDO_SECONDS * 1000);
    return () => clearTimeout(timer);
  }, [pending]);

  const transition = useCallback(() => {
    if (reduceMotion) return;
    LayoutAnimation.configureNext(
      LayoutAnimation.create(
        motion.standard,
        LayoutAnimation.Types.easeInEaseOut,
        LayoutAnimation.Properties.opacity,
      ),
    );
  }, [reduceMotion]);

  const add = useCallback(
    (shop: Shop) => {
      if (!view) return;
      transition();
      const { addStop } = useAppStore.getState();
      addStop(
        {
          shopId: shop.id,
          location: shop.location,
          addedAt: demoClock.now().toISOString(),
        },
        view.venue.location,
      );
      const plan = useAppStore.getState().plan;
      if (!plan) return;
      const stops = plan.stops.flatMap((stop) => {
        const planned =
          stop.shopId === shop.id ? shop : view.shopsById.get(stop.shopId);
        return planned ? [planned.location] : [];
      });
      const time = formatTime(
        leaveBy({
          origin: plan.origin,
          stops,
          destination: view.venue.location,
          startsAt: new Date(view.event.startsAt),
        }),
        locale,
      );
      const message = t('map.routeUpdated', { time });
      AccessibilityInfo.announceForAccessibility(message);
      setPending({ shopId: shop.id, shopName: shop.name, message });
    },
    [view, transition, t, locale],
  );

  // Adding only inserts one stop, so removing it gives back exactly the plan from before.
  const undo = useCallback(() => {
    if (!pending) return;
    transition();
    useAppStore.getState().removeStop(pending.shopId);
    setPending(null);
  }, [pending, transition]);

  const remove = useCallback(
    (shopId: string) => {
      transition();
      useAppStore.getState().removeStop(shopId);
      setPending((current) => (current?.shopId === shopId ? null : current));
    },
    [transition],
  );

  const move = useCallback(
    (from: number, to: number) => {
      transition();
      useAppStore.getState().moveStop(from, to);
    },
    [transition],
  );

  const dismiss = useCallback(() => setPending(null), []);

  return { add, undo, remove, move, dismiss, pending };
}
