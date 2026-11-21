// P6 fills this route.
import { Link } from 'expo-router';
import { Text } from 'react-native';
import en from '@/i18n/locales/en.json';

export default function MapScreen() {
  return (
    <Text>
      <Link href="/(tabs)/you" accessibilityRole="link" accessibilityLabel={en.placeholderRoutes.map}>
        {en.placeholderRoutes.map}
      </Link>
    </Text>
  );
}
