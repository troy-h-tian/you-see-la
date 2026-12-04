import { useState } from 'react';
import { Alert, Modal, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Button, Chip, Divider, ListRow, Text } from '@/design/components';
import { space } from '@/design/tokens';
import { useReduceMotion } from '@/design/useReduceMotion';
import { useLoaded } from '@/data/hooks';
import {
  eventRepository,
  interestRepository,
  venueRepository,
} from '@/data/repository';
import type { LA28Event, LocaleCode } from '@/domain/types';
import { setLocale } from '@/i18n';
import { appLocation, setPlanningDate } from '@/location/session';
import {
  InterestsScreen,
  MAX_INTERESTS,
} from '@/features/onboarding/InterestsScreen';
import { TicketsScreen } from '@/features/onboarding/TicketsScreen';
import { LOCALES } from '@/i18n/config';
import { formatTime, formatWeekday, localized } from '@/i18n/format';
import { interestIcon } from '@/features/my-day/icons';
import { useStartOver } from '@/state/startOver';
import {
  selectEventIds,
  selectInterests,
  selectLocale,
  useAppStore,
} from '@/state/store';

async function loadAll() {
  const [events, venues, interests] = await Promise.all([
    eventRepository.getAll(),
    venueRepository.getAll(),
    interestRepository.getAll(),
  ]);
  return { events, venues, interests };
}

/** The You sheet: language, tickets, interests and privacy. */
export function YouPanel() {
  const { t } = useTranslation();
  const locale = useAppStore(selectLocale);
  const eventIds = useAppStore(selectEventIds);
  const chosen = useAppStore(selectInterests);
  const data = useLoaded(loadAll, []);
  const startOver = useStartOver();
  const reduceMotion = useReduceMotion();
  const [editor, setEditor] = useState<{
    mode: 'tickets' | 'interests';
    selected: string[];
  } | null>(null);
  // Each language is named in itself, as on the welcome screen.
  const names: Record<LocaleCode, string> = {
    en: t('welcome.languageEn'),
    es: t('welcome.languageEs'),
  };
  const events =
    data.status === 'ready'
      ? data.data.events
          .filter((event) => eventIds.includes(event.id))
          .sort((a, b) => a.startsAt.localeCompare(b.startsAt))
      : [];
  const interests =
    data.status === 'ready'
      ? data.data.interests.filter((interest) => chosen.includes(interest.id))
      : [];

  const confirmStartOver = () =>
    Alert.alert(t('you.startOver'), t('you.startOverBody'), [
      { text: t('common.cancel'), style: 'cancel' },
      { text: t('you.startOver'), style: 'destructive', onPress: startOver },
    ]);

  const editorProps = editor && {
    selected: editor.selected,
    onToggle: (id: string) =>
      setEditor((draft) => {
        if (!draft) return null;
        const alreadySelected = draft.selected.includes(id);
        if (
          draft.mode === 'interests' &&
          !alreadySelected &&
          draft.selected.length >= MAX_INTERESTS
        )
          return draft;
        const selected = alreadySelected
          ? draft.selected.filter((item) => item !== id)
          : [...draft.selected, id];
        return { ...draft, selected };
      }),
    onSave: (availableEvents: readonly LA28Event[] = []) => {
      const state = useAppStore.getState();
      if (editor.mode === 'tickets') {
        state.setTickets(editor.selected, appLocation.current());
        const eventId = useAppStore.getState().plan?.eventId;
        if (eventId !== state.plan?.eventId) {
          setPlanningDate(
            availableEvents.find((event) => event.id === eventId)?.startsAt,
          );
        }
      } else {
        state.setInterests(editor.selected);
      }
      setEditor(null);
    },
    onCancel: () => setEditor(null),
  };

  return (
    <>
      <Text variant="title">{t('you.title')}</Text>

      <View style={styles.section}>
        <Text variant="heading">{t('you.language')}</Text>
        <View style={styles.chips}>
          {LOCALES.map((code) => (
            <Chip
              key={code}
              label={names[code]}
              selected={locale === code}
              onToggle={() => setLocale(code)}
            />
          ))}
        </View>
      </View>

      <View style={styles.section}>
        <Text variant="heading">{t('you.tickets')}</Text>
        {events.length === 0 ? (
          <Text variant="body" color="textMuted">
            {t('you.noTickets')}
          </Text>
        ) : (
          events.map((event) => {
            const startsAt = new Date(event.startsAt);
            const venue =
              data.status === 'ready'
                ? data.data.venues.find((item) => item.id === event.venueId)
                : undefined;
            return (
              <ListRow
                key={event.id}
                icon="calendar"
                title={localized(event.name, locale)}
                subtitle={t('tickets.eventAt', {
                  venue: venue?.name ?? '',
                  time: formatTime(startsAt, locale),
                })}
                detail={formatWeekday(startsAt, locale)}
              />
            );
          })
        )}
        <Button
          variant="quiet"
          label={t('you.editTickets')}
          onPress={() => setEditor({ mode: 'tickets', selected: eventIds })}
        />
      </View>

      <View style={styles.section}>
        <Text variant="heading">{t('you.interests')}</Text>
        <Text variant="caption" color="textMuted">
          {t('you.interestCount', { count: interests.length })}
        </Text>
        <View style={styles.chips}>
          {interests.map((interest) => (
            <Chip
              key={interest.id}
              label={localized(interest.name, locale)}
              icon={interestIcon(interests, interest.id)}
            />
          ))}
        </View>
        <Button
          variant="quiet"
          label={t('you.editInterests')}
          onPress={() => setEditor({ mode: 'interests', selected: chosen })}
        />
      </View>

      <Divider />

      <View style={styles.section}>
        <ListRow
          icon="info"
          title={t('you.privacy')}
          subtitle={t('you.privacyHint')}
          onPress={() => router.push('/privacy')}
        />
      </View>

      <View style={styles.section}>
        <Text variant="body" color="textMuted">
          {t('you.startOverBody')}
        </Text>
        <Button
          variant="secondary"
          icon="rotate-ccw"
          label={t('you.startOver')}
          onPress={confirmStartOver}
        />
      </View>

      <Modal
        visible={editor !== null}
        animationType={reduceMotion ? 'none' : 'slide'}
        onRequestClose={() => setEditor(null)}
      >
        {editorProps && editor?.mode === 'tickets' ? (
          <TicketsScreen editor={editorProps} />
        ) : editorProps ? (
          <InterestsScreen editor={editorProps} />
        ) : null}
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  section: { gap: space.sm },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
});
