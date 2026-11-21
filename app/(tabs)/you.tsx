// P6 fills this route.
import { Link } from 'expo-router';
import { Text } from 'react-native';
import en from '@/i18n/locales/en.json';

export default function YouScreen() {
  return (
    <Text>
      <Link href="/shop/placeholder" accessibilityRole="link" accessibilityLabel={en.placeholderRoutes.you}>
        {en.placeholderRoutes.you}
      </Link>
    </Text>
  );
}
