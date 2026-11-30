import { useRouter } from 'expo-router';
import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { RouteStep, Screen, Text } from '@/design/components';
import { space } from '@/design/tokens';
import { planConfig } from '@/domain/detour';
import type { Shop } from '@/domain/types';
import { trackRecommended } from '@/analytics/client';
import { formatTime, localized } from '@/i18n/format';
import { selectLocale, useAppStore } from '@/state/store';
import { DemoTitle } from '@/features/demo/DemoTitle';
import { StopControls } from './StopControls';
import { SuggestionCard } from './SuggestionCard';
import type { TimelineEntry } from './timeline';
import { UndoSnackbar } from './UndoSnackbar';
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
  const open = (shop: Shop) =>
    router.push({ pathname: '/shop/[id]', params: { id: shop.id } });

  return (
    <Screen
      edges={['top']}
      footer={
        actions.pending ? (
          <UndoSnackbar pending={actions.pending} onUndo={actions.undo} />
        ) : undefined
      }
    >
      <View style={styles.header}>
        <DemoTitle>{t('myDay.title')}</DemoTitle>
        <Text variant="body" color="textMuted">
          {t('myDay.forEvent', {
            event: localized(view.event.name, locale),
            venue: view.venue.name,
          })}
        </Text>
      </View>

      <View style={styles.section}>
        <View>
          {view.timeline.map((entry, index) => (
            <TimelineRow
              key={entry.kind === 'stop' ? entry.shop.id : entry.kind}
              entry={entry}
              view={view}
              stopIndex={index - firstStopIndex(view.timeline)}
              first={index === 0}
              last={index === view.timeline.length - 1}
              onOpen={open}
              actions={actions}
            />
          ))}
        </View>
        {view.stops.length === 0 ? (
          <Text variant="caption" color="textMuted">
            {t('myDay.noStops')}
          </Text>
        ) : null}
      </View>

      <View style={styles.section}>
        <Text variant="title">{t('myDay.suggestedTitle')}</Text>
        {view.suggestions.length === 0 ? (
          <Text variant="body">
            {view.shopCount === 0
              ? t('myDay.noShopData')
              : t('myDay.nothingOpen')}
          </Text>
        ) : (
          view.suggestions.map((stop) => (
            <SuggestionCard
              key={stop.shop.id}
              stop={stop}
              interests={view.interests}
              onAdd={() => actions.add(stop.shop)}
              onOpen={() => open(stop.shop)}
            />
          ))
        )}
      </View>

      <View style={styles.notes}>
        <Text variant="caption" color="textMuted">
          {t('myDay.estimate')}
        </Text>
        <Text variant="caption" color="textMuted">
          {t('common.dataCredit')}
        </Text>
      </View>
    </Screen>
  );
}

function firstStopIndex(timeline: readonly TimelineEntry[]): number {
  return timeline.findIndex((entry) => entry.kind === 'stop');
}

function TimelineRow({
  entry,
  view,
  stopIndex,
  first,
  last,
  onOpen,
  actions,
}: {
  entry: TimelineEntry;
  view: DayView;
  stopIndex: number;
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
    case 'leave':
      return (
        <RouteStep
          {...step}
          title={
            entry.late ? t('myDay.leaveNow') : t('myDay.leaveBy', { time })
          }
        />
      );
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
            index={stopIndex}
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
  notes: { gap: space.xs },
});
