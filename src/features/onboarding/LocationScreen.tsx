// Asks for the phone's location in plain words, with a full path for visitors who say no: they
// pick the K Line station nearest them, and the app works the same from there.
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Button, Card, Chip, Icon, Screen, Text } from '@/design/components';
import { space } from '@/design/tokens';
import { demoEnabled } from '@/features/demo/flag';
import { START_AREAS } from '@/location/areas';
import {
  type PermissionResult,
  requestLocationPermission,
} from '@/location/device';
import {
  setManualLocation,
  startDemoWalk,
  startDeviceLocation,
} from '@/location/session';
import { BackButton } from './BackButton';

type Step =
  | { kind: 'ask'; asking: boolean }
  | { kind: 'pick'; reason: Exclude<PermissionResult, 'granted'> | null };

export function LocationScreen({
  requestPermission = requestLocationPermission,
}: {
  requestPermission?: () => Promise<PermissionResult>;
}) {
  const { t } = useTranslation();
  const router = useRouter();
  const [step, setStep] = useState<Step>({ kind: 'ask', asking: false });
  const [areaId, setAreaId] = useState<string | null>(null);
  const next = () => router.push('/(onboarding)/nearby');

  const allow = async () => {
    setStep({ kind: 'ask', asking: true });
    const result = await requestPermission();
    if (result === 'granted') {
      startDeviceLocation();
      next();
    } else {
      setStep({ kind: 'pick', reason: result });
    }
  };

  if (step.kind === 'ask') {
    return (
      <Screen
        footer={
          <>
            <Button
              label={t('location.allow')}
              icon="navigation"
              disabled={step.asking}
              onPress={allow}
            />
            <Button
              variant="secondary"
              label={t('location.pick')}
              disabled={step.asking}
              onPress={() => setStep({ kind: 'pick', reason: null })}
            />
            {demoEnabled ? (
              <Button
                variant="quiet"
                label={t('demo.useWalk')}
                disabled={step.asking}
                onPress={() => {
                  startDemoWalk();
                  next();
                }}
              />
            ) : null}
          </>
        }
      >
        <BackButton />
        <View style={styles.intro}>
          <Text variant="title">{t('location.title')}</Text>
          <Text variant="body" color="textMuted">
            {t('location.body')}
          </Text>
        </View>
        <Card>
          <View style={styles.fact}>
            <Icon name="info" color="accent" />
            <View style={styles.factText}>
              <Text variant="body">{t('location.privacy')}</Text>
            </View>
          </View>
        </Card>
      </Screen>
    );
  }

  const area = START_AREAS.find((candidate) => candidate.id === areaId);
  const reasonText =
    step.reason === 'blocked'
      ? t('location.blocked')
      : step.reason === 'denied'
        ? t('location.denied')
        : null;

  return (
    <Screen
      footer={
        <>
          {area ? null : (
            <Text variant="caption" color="textMuted" align="center">
              {t('location.pickFirst')}
            </Text>
          )}
          <Button
            label={t('common.continue')}
            disabled={!area}
            accessibilityHint={area ? undefined : t('location.pickFirst')}
            onPress={() => {
              if (!area) return;
              setManualLocation(area.location);
              next();
            }}
          />
        </>
      }
    >
      <BackButton />
      <View style={styles.intro}>
        <Text variant="title">{t('location.pickTitle')}</Text>
        {reasonText ? <Text variant="body">{reasonText}</Text> : null}
        <Text variant="body" color="textMuted">
          {t('location.pickBody')}
        </Text>
      </View>
      <View style={styles.chips}>
        {START_AREAS.map((candidate) => (
          <Chip
            key={candidate.id}
            label={candidate.name}
            selected={candidate.id === areaId}
            onToggle={() =>
              setAreaId(candidate.id === areaId ? null : candidate.id)
            }
          />
        ))}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  intro: { gap: space.sm },
  fact: { flexDirection: 'row', gap: space.md, alignItems: 'flex-start' },
  factText: { flex: 1 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
});
