// P5 fills this route.
import { Link } from 'expo-router';
import { Text } from 'react-native';
import en from '@/i18n/locales/en.json';

export default function NearbyScreen() {
  return (
    <Text>
      <Link href="/(onboarding)/tickets" accessibilityRole="link" accessibilityLabel={en.placeholderRoutes.nearby}>
        {en.placeholderRoutes.nearby}
      </Link>
    </Text>
  );
}
