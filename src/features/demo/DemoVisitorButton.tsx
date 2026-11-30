import { useTranslation } from 'react-i18next';
import { Button } from '@/design/components';
import { useDemoVisitor } from './useDemoVisitor';

/** Skips onboarding as the demo visitor. Its own component, so the data loads only in demo builds. */
export function DemoVisitorButton() {
  const { t } = useTranslation();
  const loadVisitor = useDemoVisitor();
  return (
    <Button
      variant="quiet"
      label={t('demo.visitor')}
      accessibilityHint={t('demo.visitorBody')}
      disabled={!loadVisitor}
      onPress={() => loadVisitor?.()}
    />
  );
}
