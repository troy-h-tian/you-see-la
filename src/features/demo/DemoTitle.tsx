import { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Text } from '@/design/components';
import { size } from '@/design/tokens';
import { DemoPanel } from './DemoPanel';
import { demoEnabled } from './flag';
import { HOLD_TO_OPEN_MS, STEP_PAUSE_MS } from './script';

/** A screen title that opens the demo controls when held, in builds where they exist. */
export function DemoTitle({ children }: { children: string }) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const pending = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (pending.current) clearTimeout(pending.current);
    },
    [],
  );

  if (!demoEnabled) return <Text variant="title">{children}</Text>;

  const close = (then?: () => void) => {
    setOpen(false);
    if (pending.current) clearTimeout(pending.current);
    pending.current = then ? setTimeout(then, STEP_PAUSE_MS) : null;
  };

  return (
    <>
      <Pressable
        accessibilityRole="header"
        accessibilityLabel={children}
        accessibilityHint={t('demo.openHint')}
        accessibilityActions={[{ name: 'longpress', label: t('demo.open') }]}
        onAccessibilityAction={(event) => {
          if (event.nativeEvent.actionName === 'longpress') setOpen(true);
        }}
        style={styles.title}
        delayLongPress={HOLD_TO_OPEN_MS}
        onLongPress={() => setOpen(true)}
      >
        <Text variant="title" accessible={false}>
          {children}
        </Text>
      </Pressable>
      {open ? <DemoPanel onClose={close} /> : null}
    </>
  );
}

const styles = StyleSheet.create({
  title: { minHeight: size.touchTarget, justifyContent: 'center' },
});
