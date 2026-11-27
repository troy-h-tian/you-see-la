// Shown in place of a screen that crashed. The crash is counted as an 'error' event (its kind
// and first line, no digits), which stands in for a paid crash service.
import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import type { ErrorBoundaryProps } from 'expo-router';
import { Button, Screen, Text } from '@/design/components';
import { space } from '@/design/tokens';
import { track, type Track } from './client';

export function ErrorScreen({
  error,
  retry,
  send = track,
}: ErrorBoundaryProps & { send?: Track }) {
  const { t } = useTranslation();
  useEffect(() => {
    void send({ name: 'error', error });
  }, [error, send]);
  return (
    <Screen>
      <View style={styles.body}>
        <Text variant="title">{t('errorScreen.title')}</Text>
        <Text variant="body">{t('errorScreen.body')}</Text>
        <Button
          icon="rotate-ccw"
          label={t('errorScreen.retry')}
          onPress={() => void retry()}
        />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  body: { gap: space.md },
});
