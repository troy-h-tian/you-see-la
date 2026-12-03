import { useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Text } from '@/design/components';
import { color, sheet } from '@/design/tokens';
import type { Shop } from '@/domain/types';
import { trackRecommended } from '@/analytics/client';
import { DemoTitle } from '@/features/demo/DemoTitle';
import { RouteMap } from '@/features/my-day/RouteMap';
import { SchedulePanel } from '@/features/my-day/SchedulePanel';
import { StopsPanel } from '@/features/my-day/StopsPanel';
import { useMyDay } from '@/features/my-day/useMyDay';
import { usePlanActions } from '@/features/my-day/usePlanActions';
import { YouPanel } from '@/features/you/YouPanel';
import { DEMO_ORIGIN } from '@/location/session';
import { HomeFooter, type Panel } from './HomeFooter';
import { MapSheet, type SheetIndex } from './MapSheet';

/** How long "Undo" stays after adding a stop. */
const UNDO_MS = 5_000;
const TITLE_KEYS = {
  schedule: 'nav.schedule',
  stops: 'nav.stops',
  you: 'you.title',
} as const satisfies Record<Panel, string>;

/**
 * The main screen: the route map fills it, the footer picks Schedule, Stops or You,
 * and the sheet between them shows the picked panel. The sheet starts collapsed.
 */
export function HomeScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const state = useMyDay();
  const view = state.status === 'ready' ? state.view : null;
  const actions = usePlanActions(view);
  const [panel, setPanel] = useState<Panel>('schedule');
  const [index, setIndex] = useState<SheetIndex>(0);
  const [selected, setSelected] = useState<Shop | null>(null);
  const [undo, setUndo] = useState<{ shop: Shop; eventId: string } | null>(
    null,
  );
  const [areaHeight, setAreaHeight] = useState(0);
  const [footerHeight, setFooterHeight] = useState(0);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Shop ids never contain a comma, so the joined list is a stable key.
  const suggested =
    view?.suggestions.map((stop) => stop.shop.id).join(',') ?? '';
  useEffect(() => {
    if (suggested) trackRecommended(suggested.split(','));
  }, [suggested]);
  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );

  const open = (shop: Shop) =>
    router.push({ pathname: '/shop/[id]', params: { id: shop.id } });
  const add = (shop: Shop) => {
    if (!view) return;
    actions.add(shop);
    setSelected(null);
    if (timer.current) clearTimeout(timer.current);
    setUndo({ shop, eventId: view.event.id });
    timer.current = setTimeout(() => setUndo(null), UNDO_MS);
  };
  const choose = (next: Panel) => {
    if (index > 0 && next === panel) return setIndex(0);
    setPanel(next);
    setIndex(index === 2 ? 2 : 1);
  };
  const select = (shop: Shop) => {
    setSelected(shop);
    setPanel('stops');
    setIndex(index === 2 ? 2 : 1);
  };

  const pending =
    view &&
    undo?.eventId === view.event.id &&
    view.stops.some((shop) => shop.id === undo.shop.id)
      ? undo.shop
      : null;
  const selection =
    view &&
    selected &&
    (view.stops.some((shop) => shop.id === selected.id) ||
      view.suggestions.some(({ shop }) => shop.id === selected.id))
      ? selected
      : null;
  const sheetHeight =
    index === 0 ? sheet.collapsed : index === 1 ? areaHeight / 2 : areaHeight;

  const content =
    panel === 'you' ? (
      <YouPanel />
    ) : !view ? (
      <>
        <DemoTitle>{t('myDay.title')}</DemoTitle>
        <Text variant="body" color="textMuted">
          {state.status === 'loading'
            ? t('common.loading')
            : state.status === 'error'
              ? t('common.error')
              : t('myDay.noEvent')}
        </Text>
      </>
    ) : panel === 'schedule' ? (
      <SchedulePanel view={view} actions={actions} onOpen={open} />
    ) : (
      <StopsPanel
        view={view}
        actions={actions}
        selection={selection}
        pending={pending}
        onAdd={add}
        onOpen={open}
        onCloseSelection={() => setSelected(null)}
        onUndo={(shop) => {
          actions.remove(shop.id);
          setUndo(null);
        }}
      />
    );

  return (
    <View style={styles.root}>
      <RouteMap
        view={view}
        center={DEMO_ORIGIN}
        bottomPadding={footerHeight + sheetHeight}
        onSelect={select}
        onDeselect={() => setSelected(null)}
      />
      <View
        style={styles.area}
        pointerEvents="box-none"
        onLayout={(event) => setAreaHeight(event.nativeEvent.layout.height)}
      >
        <MapSheet
          index={index}
          onIndexChange={setIndex}
          title={t(TITLE_KEYS[panel])}
        >
          {content}
        </MapSheet>
      </View>
      <HomeFooter
        selected={index === 0 ? null : panel}
        onPress={choose}
        onLayout={(event) => setFooterHeight(event.nativeEvent.layout.height)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: color.bg },
  area: { flex: 1 },
});
