import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Button, Icon, RouteStep, Screen, Text } from '@/design/components';
import { borderWidth, color, radius, size, space } from '@/design/tokens';
import { planConfig } from '@/domain/detour';
import type { Shop } from '@/domain/types';
import { trackRecommended } from '@/analytics/client';
import { formatTime, localized } from '@/i18n/format';
import { selectLocale, useAppStore } from '@/state/store';
import { DemoTitle } from '@/features/demo/DemoTitle';
import { StopControls } from './StopControls';
import { SuggestionCard } from './SuggestionCard';
import type { TimelineEntry } from './timeline';
import { useMyDay, type DayView } from './useMyDay';
import { usePlanActions } from './usePlanActions';

export function MyDayScreen() {
  const { t } = useTranslation();
  const state = useMyDay();
  const view = state.status === 'ready' ? state.view : null;
  const actions = usePlanActions(view);
  // Shop ids never contain a comma, so the joined list is a stable key.
  const suggested =
    view?.suggestions.map((stop) => stop.shop.id).join(',') ?? '';
  useEffect(() => {
    if (suggested) trackRecommended(suggested.split(','));
  }, [suggested]);

  if (state.status === 'loading' || state.status === 'error') {
    return (
      <Screen edges={['top']}>
        <DemoTitle>{t('myDay.title')}</DemoTitle>
        <Text variant="body" color="textMuted">
          {state.status === 'loading' ? t('common.loading') : t('common.error')}
        </Text>
      </Screen>
    );
  }
  if (state.status === 'no-event') {
    return (
      <Screen edges={['top']}>
        <DemoTitle>{t('myDay.title')}</DemoTitle>
        <Text variant="body">{t('myDay.noEvent')}</Text>
      </Screen>
    );
  }
  return <DayContent view={state.view} actions={actions} />;
}

function DayContent({
  view,
  actions,
}: {
  view: DayView;
  actions: ReturnType<typeof usePlanActions>;
}) {
  const { t } = useTranslation();
  const router = useRouter();
  const locale = useAppStore(selectLocale);
  const [showTimeline, setShowTimeline] = useState(false);
  const late = view.timeline.some(
    (entry) => entry.kind === 'leave' && entry.late,
  );
  const visible = view.timeline
    .filter((entry) => entry.kind !== 'leave')
    .filter(
      (entry) =>
        showTimeline || entry.kind === 'stop' || entry.kind === 'arrive',
    );
  const timelineLabel = t(
    showTimeline ? 'myDay.hideTimeline' : 'myDay.showTimeline',
  );
  const open = (shop: Shop) =>
    router.push({ pathname: '/shop/[id]', params: { id: shop.id } });

  return (
    <Screen edges={['top']}>
      <View style={styles.header}>
        <DemoTitle>{t('myDay.title')}</DemoTitle>
        <Text variant="body" color="textMuted">
          {t('myDay.forEvent', {
            event: localized(view.event.name, locale),
            venue: view.venue.name,
          })}
        </Text>
      </View>

      <View style={styles.ticket}>
        <View style={styles.ticketMain}>
          <Icon name="clock" color="textMuted" />
          <View style={styles.ticketText}>
            <Text variant="title">
              {late
                ? t('myDay.leaveNow')
                : t('myDay.leaveBy', {
                    time: formatTime(view.leaveBy, locale),
                  })}
            </Text>
          </View>
        </View>
        <View style={styles.steps}>
          {visible.map((entry, index) => (
            <TimelineRow
              key={entry.kind === 'stop' ? entry.shop.id : entry.kind}
              entry={entry}
              view={view}
              first={index === 0}
              last={index === visible.length - 1}
              onOpen={open}
              actions={actions}
            />
          ))}
        </View>
        <View style={styles.routeActions}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={timelineLabel}
            accessibilityState={{ expanded: showTimeline }}
            onPress={() => setShowTimeline((shown) => !shown)}
            style={({ pressed }) => [
              styles.timelineToggle,
              pressed && styles.pressed,
            ]}
          >
            <Icon
              name={showTimeline ? 'chevron-up' : 'chevron-down'}
              size="sm"
            />
            <Text variant="label">{timelineLabel}</Text>
          </Pressable>
          {view.stops.length ? (
            <Button
              variant="quiet"
              icon="map"
              label={t('myDay.viewMap')}
              onPress={() => router.navigate('/(tabs)/map')}
            />
          ) : null}
        </View>
      </View>

      <View style={styles.section}>
        <Text variant="title">{t('myDay.suggestedTitle')}</Text>
        {view.suggestions.length === 0 ? (
          <Text variant="body">
            {view.shopCount === 0
              ? t('myDay.noShopData')
              : view.allShopsClosed
                ? t('myDay.nothingOpen')
                : t('myDay.noMatches')}
          </Text>
        ) : (
          view.suggestions.map((stop, index) => (
            <SuggestionCard
              key={stop.shop.id}
              stop={stop}
              interests={view.interests}
              featured={index === 0}
              onAdd={() => actions.add(stop.shop)}
              onOpen={() => open(stop.shop)}
            />
          ))
        )}
      </View>

      <View style={styles.notes}>
        <Text variant="caption" color="textMuted">
          {t('common.dataCredit')}
        </Text>
      </View>
    </Screen>
  );
}

function TimelineRow({
  entry,
  view,
  first,
  last,
  onOpen,
  actions,
}: {
  entry: Exclude<TimelineEntry, { kind: 'leave' }>;
  view: DayView;
  first: boolean;
  last: boolean;
  onOpen: (shop: Shop) => void;
  actions: ReturnType<typeof usePlanActions>;
}) {
  const { t } = useTranslation();
  const locale = useAppStore(selectLocale);
  const time = formatTime(entry.at, locale);
  const step = { time, first, last };

  switch (entry.kind) {
    case 'now':
      return <RouteStep {...step} title={t('myDay.now', { time })} />;
    case 'stop':
      return (
        <RouteStep
          {...step}
          node="stop"
          title={entry.shop.name}
          subtitle={t('myDay.dwell', { count: entry.minutesThere })}
          onPress={() => onOpen(entry.shop)}
          accessibilityLabel={t('myDay.openShop', { shop: entry.shop.name })}
        >
          <StopControls
            shop={entry.shop}
            index={view.stops.findIndex(({ id }) => id === entry.shop.id)}
            count={view.stops.length}
            onMove={actions.move}
            onRemove={actions.remove}
          />
        </RouteStep>
      );
    case 'arrive':
      return (
        <RouteStep
          {...step}
          title={t('myDay.arriveBy', { venue: view.venue.name, time })}
        >
          {entry.late ? (
            <Text variant="caption" color="danger">
              {t('myDay.behind', {
                venue: view.venue.name,
                time,
                minutes: planConfig.arriveEarlyMinutes,
              })}
            </Text>
          ) : null}
        </RouteStep>
      );
    case 'event':
      return (
        <RouteStep
          {...step}
          node="end"
          title={t('myDay.eventStarts', {
            event: localized(view.event.name, locale),
            time,
          })}
        />
      );
  }
}

const styles = StyleSheet.create({
  header: { gap: space.xs },
  section: { gap: space.md },
  ticket: {
    backgroundColor: color.surface,
    borderWidth: borderWidth.hairline,
    borderColor: color.border,
    borderRadius: radius.md,
  },
  ticketMain: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    paddingHorizontal: space.lg,
    paddingVertical: space.md,
    backgroundColor: color.placeholder,
    borderBottomWidth: borderWidth.hairline,
    borderBottomColor: color.border,
  },
  ticketText: { flex: 1 },
  steps: { paddingHorizontal: space.lg },
  routeActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    paddingHorizontal: space.sm,
  },
  timelineToggle: {
    minHeight: size.touchTarget,
    minWidth: size.touchTarget,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.xs,
    paddingHorizontal: space.sm,
  },
  pressed: { backgroundColor: color.surfacePressed },
  notes: { gap: space.xs },
});
