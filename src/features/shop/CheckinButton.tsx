import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { track } from '@/analytics/client';
import { isDemoBuild } from '@/features/demo/flag';
import { Button, Text } from '@/design/components';
import { space } from '@/design/tokens';
import { supabaseConfig } from '@/data/supabase';
import { systemClock } from '@/domain/clock';
import { distanceMeters } from '@/domain/geo';
import type { Shop } from '@/domain/types';
import { useCurrentLocation } from '@/location/session';
import {
  CHECKIN_RADIUS_METERS,
  type CheckinResult,
  recordCheckin,
} from './checkin';

/** Shown only when the backend is set up, since a check-in has nowhere else to go. */
export function CheckinButton({ shop }: { shop: Shop }) {
  const { t } = useTranslation();
  const here = useCurrentLocation();
  const [sending, setSending] = useState(false);
  const [result, setResult] = useState<CheckinResult | null>(null);
  const config = supabaseConfig();
  if (!config || isDemoBuild) return null;

  const near = distanceMeters(here, shop.location) <= CHECKIN_RADIUS_METERS;
  const finished = result === 'recorded' || result === 'already';
  const note = finished
    ? t(result === 'recorded' ? 'shop.checkin.done' : 'shop.checkin.already')
    : result === 'failed'
      ? t('shop.checkin.failed')
      : near
        ? null
        : t('shop.checkin.far');

  return (
    <View style={styles.block}>
      <Button
        variant="secondary"
        icon="check"
        label={t('shop.checkin.button')}
        accessibilityHint={t('shop.checkin.hint')}
        disabled={!near || sending || finished}
        onPress={async () => {
          setSending(true);
          const outcome = await recordCheckin(
            shop.id,
            systemClock.now(),
            config,
          );
          if (outcome === 'recorded')
            void track({ name: 'checkin', shopId: shop.id });
          setResult(outcome);
          setSending(false);
        }}
      />
      {note ? (
        <Text variant="caption" color="textMuted">
          {note}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  block: { gap: space.xs },
});
