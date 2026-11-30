import { Tabs } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Icon, type IconName } from '@/design/components';
import { borderWidth, color, fontFamily } from '@/design/tokens';
import { AlertHost } from '@/features/alerts/AlertHost';

function tabIcon(name: IconName) {
  return function TabIcon({ focused }: { focused: boolean }) {
    return <Icon name={name} color={focused ? 'text' : 'textMuted'} />;
  };
}

export default function TabLayout() {
  const { t } = useTranslation();
  return (
    <>
      <Tabs
        screenOptions={{
          headerShown: false,
          tabBarActiveTintColor: color.text,
          tabBarInactiveTintColor: color.textMuted,
          tabBarStyle: {
            backgroundColor: color.surface,
            borderTopColor: color.text,
            borderTopWidth: borderWidth.rule,
          },
          tabBarLabelStyle: { fontFamily: fontFamily.bodySemiBold },
        }}
      >
        <Tabs.Screen
          name="index"
          options={{ title: t('myDay.title'), tabBarIcon: tabIcon('calendar') }}
        />
        <Tabs.Screen
          name="map"
          options={{ title: t('map.title'), tabBarIcon: tabIcon('map') }}
        />
        <Tabs.Screen
          name="you"
          options={{ title: t('you.title'), tabBarIcon: tabIcon('user') }}
        />
      </Tabs>
      <AlertHost />
    </>
  );
}
