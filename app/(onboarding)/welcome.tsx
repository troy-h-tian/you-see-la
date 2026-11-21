// P5 fills this route.
import { Link } from 'expo-router';
import { Text } from 'react-native';
import en from '@/i18n/locales/en.json';

export default function WelcomeScreen() {
  return (
    <Text>
      <Link href="/(onboarding)/nearby" accessibilityRole="link" accessibilityLabel={en.placeholderRoutes.welcome}>
        {en.placeholderRoutes.welcome}
      </Link>
    </Text>
  );
}
