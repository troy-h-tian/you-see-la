import { Modal, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Button, Chip, Divider, Screen, Text } from '@/design/components';
import { space } from '@/design/tokens';
import type { LocaleCode } from '@/domain/types';
import { setLocale } from '@/i18n';
import { LOCALES } from '@/i18n/config';
import { formatTime, localized } from '@/i18n/format';
import {
  demoLocation,
  setDemoTime,
  startDemoWalk,
  useCurrentLocation,
  useLocationMode,
  useNow,
} from '@/location/session';
import { useStartOver } from '@/state/startOver';
import { selectLocale, useAppStore } from '@/state/store';
import { previewDemoAlert } from './alertPreview';
import { CLOCK_PRESETS, DEMO_START } from './script';
import { useDemoScript } from './useDemoScript';
import { useDemoVisitor } from './useDemoVisitor';

/**
 * The presenter's controls. Steps that move the walk close the controls first, so the nearby
 * alert never has to open on top of them.
 */
export function DemoPanel({
  onClose,
}: {
  /** `then` runs a moment after the controls close. */
  onClose: (then?: () => void) => void;
}) {
  const { t } = useTranslation();
  const locale = useAppStore(selectLocale);
  const script = useDemoScript();
  const startOver = useStartOver();
  const loadVisitor = useDemoVisitor();
  const now = useNow();
  const mode = useLocationMode();
  // Re-renders on every step, so the step count stays current.
  useCurrentLocation();
  const names: Record<LocaleCode, string> = {
    en: t('welcome.languageEn'),
    es: t('welcome.languageEs'),
  };
  const other = LOCALES.find((code) => code !== locale) ?? locale;
  const beforeAlert = script?.beforeAlertStep ?? null;
  const alertShop = script?.alertShop;
  const hasMatch = useAppStore(
    (state) =>
      alertShop?.interests.some((id) => state.interests.includes(id)) ?? false,
  );
  const jump = (then?: () => void) => {
    if (beforeAlert === null) return;
    demoLocation.jumpTo(beforeAlert, { notify: false });
    startDemoWalk();
    onClose(then);
  };

  return (
    <Modal
      visible
      animationType="none"
      presentationStyle="pageSheet"
      onRequestClose={() => onClose()}
    >
      <Screen>
        <View style={styles.header}>
          <Text variant="title">{t('demo.title')}</Text>
          <Button
            variant="quiet"
            icon="x"
            label={t('common.close')}
            onPress={() => onClose()}
          />
        </View>

        <View style={styles.section}>
          <Text variant="heading">{t('demo.scriptTitle')}</Text>
          {script?.alertShop ? (
            <>
              <Text variant="body">
                {t('demo.alertShop', { shop: script.alertShop.name })}
              </Text>
              {script.interest ? (
                <Text variant="body" color="textMuted">
                  {t('demo.pickInterest', {
                    interest: localized(script.interest.name, locale),
                  })}
                </Text>
              ) : null}
            </>
          ) : (
            <Text variant="body" color="textMuted">
              {script ? t('demo.noAlertShop') : t('common.loading')}
            </Text>
          )}
        </View>

        <View style={styles.section}>
          <Text variant="heading">{t('demo.clockTitle')}</Text>
          <Text variant="body">
            {t('demo.clockNow', { time: formatTime(now, locale) })}
          </Text>
          <Button
            variant="secondary"
            label={t('demo.setClock')}
            onPress={() => {
              startDemoWalk();
              setDemoTime(DEMO_START);
            }}
          />
          <View style={styles.chips}>
            {CLOCK_PRESETS.map((preset) => (
              <Chip
                key={preset.getTime()}
                label={formatTime(preset, locale)}
                selected={preset.getTime() === now.getTime()}
                onToggle={() => {
                  startDemoWalk();
                  setDemoTime(preset);
                }}
              />
            ))}
          </View>
        </View>

        <View style={styles.section}>
          <Text variant="heading">{t('demo.walkTitle')}</Text>
          {mode === 'demo' ? null : (
            <Text variant="body" color="textMuted">
              {t('demo.liveLocation')}
            </Text>
          )}
          <Text variant="body">
            {t('demo.walkStep', {
              step: demoLocation.stepIndex + 1,
              total: demoLocation.stepCount,
            })}
          </Text>
          <Button
            label={t('demo.beforeAlert')}
            accessibilityHint={t('demo.beforeAlertHint')}
            disabled={beforeAlert === null}
            onPress={() => jump()}
          />
          <Button
            variant="secondary"
            label={t('demo.triggerAlert')}
            disabled={!alertShop || !hasMatch}
            onPress={() => {
              if (!alertShop || beforeAlert === null) return;
              demoLocation.jumpTo(beforeAlert + 1, { notify: false });
              startDemoWalk();
              onClose(() => previewDemoAlert(alertShop.id));
            }}
          />
          {alertShop && !hasMatch ? (
            <Text variant="body" color="textMuted">
              {t('demo.alertNeedsInterest')}
            </Text>
          ) : null}
          <Button
            variant="secondary"
            label={t('demo.nextStep')}
            accessibilityHint={t('demo.nextStepHint')}
            disabled={demoLocation.atEnd}
            onPress={() => {
              startDemoWalk();
              onClose(() => demoLocation.step());
            }}
          />
          <Button
            variant="quiet"
            icon="rotate-ccw"
            label={t('demo.restartWalk')}
            onPress={() => {
              startDemoWalk();
              demoLocation.reset();
              useAppStore.getState().clearAlertHistory();
            }}
          />
        </View>

        <View style={styles.section}>
          <Text variant="heading">{t('demo.languageTitle')}</Text>
          <Button
            variant="secondary"
            icon="globe"
            label={t('demo.switchLanguage', { language: names[other] })}
            onPress={() => setLocale(other)}
          />
        </View>

        <View style={styles.section}>
          <Text variant="heading">{t('demo.visitorTitle')}</Text>
          <Text variant="body" color="textMuted">
            {t('demo.visitorBody')}
          </Text>
          <Button
            variant="secondary"
            label={t('demo.visitor')}
            disabled={!loadVisitor}
            onPress={() => {
              if (!loadVisitor) return;
              onClose();
              loadVisitor();
            }}
          />
        </View>

        <Divider />

        <View style={styles.section}>
          <Text variant="heading">{t('demo.resetTitle')}</Text>
          <Text variant="body" color="textMuted">
            {t('demo.resetBody')}
          </Text>
          <Button
            variant="secondary"
            label={t('demo.reset')}
            onPress={() => {
              onClose();
              startOver();
            }}
          />
        </View>
      </Screen>
    </Modal>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space.sm,
  },
  section: { gap: space.sm },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
});
