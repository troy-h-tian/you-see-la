import { useRouter } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Button, Card, Chip, Screen, Text } from '@/design/components';
import { space } from '@/design/tokens';
import { useLoaded } from '@/data/hooks';
import { eventRepository, venueRepository } from '@/data/repository';
import type { LA28Event } from '@/domain/types';
import { formatDay, formatTime, localized } from '@/i18n/format';
import { setPlanningDate } from '@/location/session';
import { selectEventIds, selectLocale, useAppStore } from '@/state/store';
import { BackButton } from './BackButton';

interface TicketEditor {
  selected: readonly string[];
  onToggle: (id: string) => void;
  onSave: (events: readonly LA28Event[]) => void;
  onCancel: () => void;
}

export function TicketsScreen({ editor }: { editor?: TicketEditor } = {}) {
  const { t } = useTranslation();
  const router = useRouter();
  const locale = useAppStore(selectLocale);
  const chosen = useAppStore(selectEventIds);
  const eventIds = editor?.selected ?? chosen;
  const toggleEvent = useAppStore((state) => state.toggleEvent);
  const data = useLoaded(async () => {
    const [events, venues] = await Promise.all([
      eventRepository.getAll(),
      venueRepository.getAll(),
    ]);
    return {
      events,
      venues: new Map(venues.map((venue) => [venue.id, venue])),
    };
  }, []);
  const events: LA28Event[] =
    data.status === 'ready'
      ? [...data.data.events].sort((a, b) =>
          a.startsAt.localeCompare(b.startsAt),
        )
      : [];
  const activeTicket = events.find((event) => event.id === eventIds[0]);
  const ready = editor ? data.status === 'ready' : Boolean(activeTicket);

  return (
    <Screen
      edges={editor ? ['top'] : undefined}
      footer={
        <>
          {editor ? null : !ready ? (
            <Text variant="caption" color="textMuted" align="center">
              {t('tickets.needOne')}
            </Text>
          ) : (
            <Text variant="caption" color="textMuted" align="center">
              {t('tickets.selected', { count: eventIds.length })}
            </Text>
          )}
          <Button
            label={editor ? t('you.save') : t('common.continue')}
            disabled={!ready}
            accessibilityHint={
              ready || editor ? undefined : t('tickets.needOne')
            }
            onPress={() => {
              if (editor) {
                editor.onSave(events);
              } else if (activeTicket) {
                setPlanningDate(activeTicket.startsAt);
                router.push('/(onboarding)/interests');
              }
            }}
          />
        </>
      }
    >
      {editor ? (
        <View style={styles.back}>
          <Button
            variant="quiet"
            icon="chevron-left"
            label={t('common.cancel')}
            onPress={editor.onCancel}
          />
        </View>
      ) : (
        <BackButton />
      )}
      <View style={styles.intro}>
        <Text variant="title">
          {t(editor ? 'you.editTickets' : 'tickets.title')}
        </Text>
      </View>
      {data.status === 'ready' && events.length === 0 ? (
        <Text variant="body">{t('tickets.empty')}</Text>
      ) : null}
      {events.map((event) => {
        const start = new Date(event.startsAt);
        const venue =
          data.status === 'ready'
            ? data.data.venues.get(event.venueId)
            : undefined;
        return (
          <Card key={event.id}>
            <View style={styles.event}>
              <Chip
                label={localized(event.name, locale)}
                selected={eventIds.includes(event.id)}
                onToggle={() => (editor?.onToggle ?? toggleEvent)(event.id)}
              />
              <Text variant="body">{formatDay(start, locale)}</Text>
              <Text variant="caption" color="textMuted">
                {t('tickets.eventAt', {
                  venue: venue?.name ?? t('tickets.venueUnavailable'),
                  time: formatTime(start, locale),
                })}
              </Text>
              {event.isDemo ? <Chip label={t('common.demo')} /> : null}
            </View>
          </Card>
        );
      })}
    </Screen>
  );
}

const styles = StyleSheet.create({
  back: { alignSelf: 'flex-start' },
  intro: { gap: space.sm },
  event: { gap: space.sm },
});
