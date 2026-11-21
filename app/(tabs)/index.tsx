// P6 fills this route.
import { Link } from 'expo-router';
import { Text } from 'react-native';
import en from '@/i18n/locales/en.json';

export default function MyDayScreen() {
  return (
    <Text>
      <Link href="/(tabs)/map" accessibilityRole="link" accessibilityLabel={en.placeholderRoutes.myDay}>
        {en.placeholderRoutes.myDay}
      </Link>
    </Text>
  );
}
