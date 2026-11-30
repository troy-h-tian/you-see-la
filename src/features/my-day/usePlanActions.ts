// Adding, removing and reordering stops, with one short layout transition.
import { useCallback } from 'react';
import { AccessibilityInfo, LayoutAnimation } from 'react-native';
import { useTranslation } from 'react-i18next';
import { motion } from '@/design/tokens';
import { useReduceMotion } from '@/design/useReduceMotion';
import { leaveBy } from '@/domain/detour';
import type { Shop } from '@/domain/types';
import { formatTime } from '@/i18n/format';
import { appClock } from '@/location/session';
import { selectLocale, useAppStore } from '@/state/store';
import type { DayView } from './useMyDay';

export function usePlanActions(view: DayView | null) {
  const { t } = useTranslation();
  const locale = useAppStore(selectLocale);
  const reduceMotion = useReduceMotion();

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
          addedAt: appClock.now().toISOString(),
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
      // Screen readers only: the new leave-by time is otherwise silent.
      AccessibilityInfo.announceForAccessibility(
        t('map.routeUpdated', { time }),
      );
    },
    [view, transition, t, locale],
  );

  const remove = useCallback(
    (shopId: string) => {
      transition();
      useAppStore.getState().removeStop(shopId);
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

  return { add, remove, move };
}
