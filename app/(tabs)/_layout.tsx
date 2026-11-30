import { StyleSheet, View } from 'react-native';
import { Tabs } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Icon, type IconName } from '@/design/components';
import {
  borderWidth,
  color,
  fontFamily,
  radius,
  size,
  space,
} from '@/design/tokens';
import { AlertHost } from '@/features/alerts/AlertHost';

function tabIcon(name: IconName) {
  return function TabIcon({ focused }: { focused: boolean }) {
    return (
      <View style={[styles.glyph, focused && styles.selected]}>
        <Icon name={name} size="sm" color={focused ? 'text' : 'textMuted'} />
      </View>
    );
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

const styles = StyleSheet.create({
  glyph: {
    width: size.tabGlyphWidth,
    paddingVertical: space.xs,
    alignItems: 'center',
    borderRadius: radius.sm,
  },
  selected: { backgroundColor: color.placeholder },
});
