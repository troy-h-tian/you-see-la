// P5 fills this route.
import { Link } from 'expo-router';
import { Text } from 'react-native';
import en from '@/i18n/locales/en.json';

export default function InterestsScreen() {
  return (
    <Text>
      <Link href="/(tabs)" replace accessibilityRole="link" accessibilityLabel={en.placeholderRoutes.interests}>
        {en.placeholderRoutes.interests}
      </Link>
    </Text>
  );
}
