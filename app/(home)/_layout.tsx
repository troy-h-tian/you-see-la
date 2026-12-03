import { Stack } from 'expo-router';
import { AlertHost } from '@/features/alerts/AlertHost';

export default function HomeLayout() {
  return (
    <>
      <Stack screenOptions={{ headerShown: false }} />
      <AlertHost />
    </>
  );
}
