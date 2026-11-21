// P5 fills this route.
import { Link } from 'expo-router';
import { Text } from 'react-native';
import en from '@/i18n/locales/en.json';

export default function TicketsScreen() {
  return (
    <Text>
      <Link href="/(onboarding)/interests" accessibilityRole="link" accessibilityLabel={en.placeholderRoutes.tickets}>
        {en.placeholderRoutes.tickets}
      </Link>
    </Text>
  );
}
