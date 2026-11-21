// P7 fills this route.
import { Link } from 'expo-router';
import { Text } from 'react-native';
import en from '@/i18n/locales/en.json';

export default function ShopScreen() {
  return (
    <Text>
      <Link href="/(tabs)" replace accessibilityRole="link" accessibilityLabel={en.placeholderRoutes.shop}>
        {en.placeholderRoutes.shop}
      </Link>
    </Text>
  );
}
