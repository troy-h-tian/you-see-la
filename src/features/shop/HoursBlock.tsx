import { Linking, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Button, Text } from '@/design/components';
import { space } from '@/design/tokens';
import { todaysHours } from '@/domain/hours';
import type { LocaleCode, Shop } from '@/domain/types';
import { DISPLAY_TIME_ZONE } from '@/i18n/config';
import { formatTime } from '@/i18n/format';
import { hoursStatus } from './hoursStatus';

const localDate = (date: Date) =>
  new Intl.DateTimeFormat('en-CA', { timeZone: DISPLAY_TIME_ZONE }).format(
    date,
  );

/** Today's hours: whether it's open, and when that changes. Unknown hours say so and offer the website. */
export function HoursBlock({
  shop,
  now,
  locale,
}: {
  shop: Shop;
  now: Date;
  locale: LocaleCode;
}) {
  const { t } = useTranslation();
  const status = hoursStatus(shop.hours, now);
  const time = (date: Date) => formatTime(date, locale);

  let state: string;
  let tone: 'success' | 'danger' | 'textMuted';
  let detail: string | null = null;
  switch (status.kind) {
    case 'open':
      state = t('shop.openNow');
      tone = 'success';
      if (status.closes)
        detail = t('shop.openUntil', { time: time(status.closes) });
      break;
    case 'closing-soon':
      state = t('shop.closingSoon', { time: time(status.closes) });
      tone = 'danger';
      break;
    case 'closed':
      state = t('shop.closedNow');
      tone = 'danger';
      if (status.opens)
        detail =
          localDate(status.opens) === localDate(now)
            ? t('shop.opensToday', { time: time(status.opens) })
            : t('shop.opensAt', {
                day: new Intl.DateTimeFormat(locale, {
                  timeZone: DISPLAY_TIME_ZONE,
                  weekday: 'long',
                }).format(status.opens),
                time: time(status.opens),
              });
      break;
    case 'unknown':
      state = t('shop.hoursUnknown');
      tone = 'textMuted';
      break;
  }

  const hours = shop.hours ? todaysHours(shop.hours, now) : [];

  return (
    <View style={styles.block}>
      <Text variant="heading">{t('shop.hoursTitle')}</Text>
      <Text variant="label" color={tone}>
        {state}
      </Text>
      {detail ? <Text variant="body">{detail}</Text> : null}
      {hours.map(({ open, close }) => (
        <Text key={open.toISOString()} variant="body" color="textMuted">
          {t('shop.hoursWindow', { open: time(open), close: time(close) })}
        </Text>
      ))}
      {shop.website ? (
        <Button
          variant="quiet"
          icon="external-link"
          label={t('shop.website')}
          accessibilityLabel={t('shop.websiteNamed', { shop: shop.name })}
          onPress={() => {
            if (shop.website)
              void Linking.openURL(shop.website).catch(() => {});
          }}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  block: { gap: space.xs },
});
