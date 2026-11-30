import * as Haptics from 'expo-haptics';
import { useEffect, useState } from 'react';
import {
  AccessibilityInfo,
  Modal,
  ScrollView,
  StyleSheet,
  useWindowDimensions,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import ConfettiCannon from 'react-native-confetti-cannon';
import { useTranslation } from 'react-i18next';
import { Button, Text } from '@/design/components';
import { borderWidth, color, motion, radius, space } from '@/design/tokens';
import type { Interest, Shop } from '@/domain/types';
import { localized } from '@/i18n/format';
import { selectInterests, selectLocale, useAppStore } from '@/state/store';

/** Pieces in the one burst. Enough to read as confetti, few enough to stay brief on an older phone. */
const CONFETTI_COUNT = 80;
/** Distances are rounded to this many meters, since the position is an estimate. */
const METER_STEP = 10;

export interface NearbyAlert {
  shop: Shop;
  meters: number;
}

/**
 * The nearby alert, the app's one celebration: a bottom sheet with a light haptic and one brief
 * burst of confetti. With Reduce Motion on, the sheet appears without motion and without confetti.
 */
export function NearbySheet({
  alert,
  interests,
  canAdd,
  onView,
  onAdd,
  onDismiss,
}: {
  alert: NearbyAlert;
  interests: readonly Interest[];
  canAdd: boolean;
  onView: () => void;
  onAdd: () => void;
  onDismiss: () => void;
}) {
  const { t } = useTranslation();
  const locale = useAppStore(selectLocale);
  const chosen = useAppStore(selectInterests);
  const { width } = useWindowDimensions();
  // null until the system says whether Reduce Motion is on, so nothing moves before we know.
  const [motionAllowed, setMotionAllowed] = useState<boolean | null>(null);

  useEffect(() => {
    let active = true;
    AccessibilityInfo.isReduceMotionEnabled().then(
      (reduce) => active && setMotionAllowed(!reduce),
      () => active && setMotionAllowed(false),
    );
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const interest = interests.find(
    (candidate) =>
      chosen.includes(candidate.id) &&
      alert.shop.interests.includes(candidate.id),
  );
  const meters = Math.max(
    METER_STEP,
    Math.round(alert.meters / METER_STEP) * METER_STEP,
  );

  if (motionAllowed === null) return null;
  return (
    <Modal transparent visible animationType="none" onRequestClose={onDismiss}>
      <View style={styles.backdrop}>
        <SafeAreaView
          edges={['bottom']}
          style={styles.sheet}
          accessibilityViewIsModal
        >
          <ScrollView bounces={false} contentContainerStyle={styles.content}>
            <Text variant="title">
              {t('alert.title', { shop: alert.shop.name })}
            </Text>
            <Text variant="body">
              {t('alert.bodyMatched', {
                meters,
                interest: interest ? localized(interest.name, locale) : '',
              })}
            </Text>
            <View style={styles.actions}>
              <Button label={t('alert.view')} onPress={onView} />
              {canAdd ? (
                <Button
                  variant="secondary"
                  icon="plus"
                  label={t('alert.add')}
                  onPress={onAdd}
                />
              ) : null}
              <Button
                variant="quiet"
                label={t('alert.dismiss')}
                onPress={onDismiss}
              />
            </View>
          </ScrollView>
        </SafeAreaView>
      </View>
      {motionAllowed ? (
        <ConfettiCannon
          count={CONFETTI_COUNT}
          origin={{ x: width / 2, y: 0 }}
          explosionSpeed={motion.standard}
          fallSpeed={motion.celebrate}
          fadeOut
          colors={[
            color.accent,
            color.accentPressed,
            color.borderStrong,
            color.text,
          ]}
        />
      ) : null}
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, justifyContent: 'flex-end' },
  sheet: {
    maxHeight: '90%',
    backgroundColor: color.surface,
    borderColor: color.text,
    borderTopWidth: borderWidth.rule,
    borderTopLeftRadius: radius.lg,
    borderTopRightRadius: radius.lg,
  },
  content: { gap: space.md, padding: space.xl },
  actions: { gap: space.sm },
});
