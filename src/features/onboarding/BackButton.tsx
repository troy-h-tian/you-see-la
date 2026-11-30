import { useRouter } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Button } from '@/design/components';

export function BackButton() {
  const { t } = useTranslation();
  const router = useRouter();
  return (
    <View style={styles.wrap}>
      <Button
        variant="quiet"
        icon="chevron-left"
        label={t('common.back')}
        onPress={() =>
          router.canGoBack()
            ? router.back()
            : router.replace('/(onboarding)/welcome')
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({ wrap: { alignSelf: 'flex-start' } });
