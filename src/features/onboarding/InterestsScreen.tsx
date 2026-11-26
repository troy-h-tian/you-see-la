import { useRouter } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import {
  Button,
  Chip,
  Screen,
  Text,
  iconNames,
  type IconName,
} from '@/design/components';
import { space } from '@/design/tokens';
import { useLoaded } from '@/data/hooks';
import { interestRepository } from '@/data/repository';
import type { Interest } from '@/domain/types';
import { demoLocation } from '@/location/session';
import { selectInterests, selectLocale, useAppStore } from '@/state/store';
import { localized } from '@/i18n/format';
import { BackButton } from './BackButton';

/** Visitors pick between one and this many interests, so recommendations stay focused. */
export const MAX_INTERESTS = 5;

const GROUPS: {
  id: Interest['group'];
  title:
    | 'interests.groupFood'
    | 'interests.groupShopping'
    | 'interests.groupExperiences';
}[] = [
  { id: 'food', title: 'interests.groupFood' },
  { id: 'shopping', title: 'interests.groupShopping' },
  { id: 'experiences', title: 'interests.groupExperiences' },
];

function iconFor(interest: Interest): IconName {
  return (iconNames as readonly string[]).includes(interest.icon)
    ? (interest.icon as IconName)
    : 'tag';
}

export function InterestsScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const locale = useAppStore(selectLocale);
  const picked = useAppStore(selectInterests);
  const toggleInterest = useAppStore((state) => state.toggleInterest);
  const interests = useLoaded(() => interestRepository.getAll(), []);
  const full = picked.length >= MAX_INTERESTS;
  const ready = picked.length > 0;

  const finish = () => {
    const state = useAppStore.getState();
    const firstEvent = state.eventIds[0];
    if (!state.plan && firstEvent)
      state.startPlan(firstEvent, demoLocation.current());
    state.completeOnboarding();
    // Replace, not push, so Back from My Day can't return to onboarding.
    router.replace('/(tabs)');
  };

  return (
    <Screen
      footer={
        <>
          <Text variant="caption" color="textMuted" align="center">
            {!ready
              ? t('interests.needOne')
              : full
                ? t('interests.limit', { count: MAX_INTERESTS })
                : t('interests.selected', { count: picked.length })}
          </Text>
          <Button
            label={t('interests.done')}
            disabled={!ready}
            accessibilityHint={ready ? undefined : t('interests.needOne')}
            onPress={finish}
          />
        </>
      }
    >
      <BackButton />
      <View style={styles.intro}>
        <Text variant="title">{t('interests.title')}</Text>
        <Text variant="body" color="textMuted">
          {t('interests.body')}
        </Text>
      </View>
      {interests.status === 'ready'
        ? GROUPS.map((group) => (
            <View key={group.id} style={styles.group}>
              <Text variant="heading">{t(group.title)}</Text>
              <View style={styles.chips}>
                {interests.data
                  .filter((interest) => interest.group === group.id)
                  .map((interest) => {
                    const selected = picked.includes(interest.id);
                    return (
                      <Chip
                        key={interest.id}
                        label={localized(interest.name, locale)}
                        icon={iconFor(interest)}
                        selected={selected}
                        disabled={full && !selected}
                        onToggle={() => toggleInterest(interest.id)}
                      />
                    );
                  })}
              </View>
            </View>
          ))
        : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  intro: { gap: space.sm },
  group: { gap: space.md },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
});
