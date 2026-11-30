// Dev-only catalogue of every component in every state. Sample text is fixed here because the
// gallery isn't user-facing; screens take their copy from src/i18n/locales.
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import {
  Button,
  Card,
  Chip,
  Divider,
  Icon,
  iconNames,
  ListRow,
  PhotoOrPlaceholder,
  RouteStep,
  Screen,
  Text,
} from './components';
import {
  borderWidth,
  color,
  space,
  type ColorToken,
  type TypeToken,
} from './tokens';

export const GALLERY_TITLE = 'Component gallery';

const sample = {
  title: GALLERY_TITLE,
  typeScale: 'Type scale',
  colors: 'Colors',
  buttons: 'Buttons',
  chips: 'Chips',
  cards: 'Cards',
  rows: 'List rows',
  route: 'Route steps',
  routeNow: 'Now, 12:00 PM',
  widePlaceholderLabel: 'Category plate without a photo',
  routeLeave: 'Leave by 12:20 PM',
  routeLeaveTime: '12:20 PM',
  routeNowTime: '12:00 PM',
  routeStopTime: '12:40 PM',
  routeEnd: 'Fixture event starts at 6:00 PM',
  routeEndTime: '6:00 PM',
  photos: 'Photo or placeholder',
  icons: 'Icons',
  dividers: 'Divider',
  sentence: 'Family-owned since 1987, two blocks off the K Line.',
  primary: 'Add to my day',
  secondary: 'Directions',
  quiet: 'Not now',
  disabled: 'Pick a ticket first',
  chipFood: 'Tacos',
  chipVintage: 'Vintage',
  chipRecords: 'Records',
  tagFamily: 'Family-owned',
  tagMatch: 'Matches: vintage',
  cardTitle: 'Fixture Records Co.',
  cardBody: 'Leimert Park · about 6 min extra',
  cardPressable: 'Open Fixture Records Co.',
  rowTitle: 'Fixture Bakery',
  rowSubtitle: 'Hyde Park',
  rowDetail: 'about 4 min',
  placeholderLabel: 'No photo yet for Fixture Records Co.',
} as const;

const swatches = Object.keys(color) as ColorToken[];
const variants: TypeToken[] = [
  'display',
  'title',
  'heading',
  'body',
  'label',
  'caption',
];

export function Gallery() {
  const [picked, setPicked] = useState<Record<string, boolean>>({
    [sample.chipVintage]: true,
  });
  const toggle = (key: string) =>
    setPicked((current) => ({ ...current, [key]: !current[key] }));
  const noop = () => undefined;

  return (
    <Screen>
      <Text variant="display">{sample.title}</Text>

      <Text variant="heading">{sample.typeScale}</Text>
      {variants.map((variant) => (
        <Text key={variant} variant={variant}>
          {`${variant}: ${sample.sentence}`}
        </Text>
      ))}

      <Text variant="heading">{sample.colors}</Text>
      <View style={styles.wrap}>
        {swatches.map((token) => (
          <View key={token} style={styles.swatch}>
            <View
              style={[styles.chipColor, { backgroundColor: color[token] }]}
            />
            <Text variant="caption">{token}</Text>
          </View>
        ))}
      </View>

      <Text variant="heading">{sample.buttons}</Text>
      <Button label={sample.primary} onPress={noop} icon="plus" />
      <Button
        label={sample.secondary}
        onPress={noop}
        variant="secondary"
        icon="navigation"
      />
      <Button label={sample.quiet} onPress={noop} variant="quiet" />
      <Button label={sample.disabled} onPress={noop} disabled />
      <Button
        label={sample.secondary}
        onPress={noop}
        variant="secondary"
        disabled
      />
      <Button label={sample.quiet} onPress={noop} variant="quiet" disabled />

      <Text variant="heading">{sample.chips}</Text>
      <View style={styles.wrap}>
        {[sample.chipFood, sample.chipVintage].map((label) => (
          <Chip
            key={label}
            label={label}
            selected={picked[label] === true}
            onToggle={() => toggle(label)}
          />
        ))}
        <Chip
          label={sample.chipRecords}
          selected={false}
          onToggle={noop}
          disabled
        />
        <Chip label={sample.tagFamily} icon="heart" />
        <Chip label={sample.tagMatch} />
      </View>

      <Text variant="heading">{sample.cards}</Text>
      <Card>
        <Text variant="heading">{sample.cardTitle}</Text>
        <Text color="textMuted">{sample.cardBody}</Text>
      </Card>
      <Card onPress={noop} accessibilityLabel={sample.cardPressable}>
        <Text variant="heading">{sample.cardTitle}</Text>
        <Text color="textMuted">{sample.cardBody}</Text>
      </Card>

      <Text variant="heading">{sample.rows}</Text>
      <ListRow title={sample.rowTitle} />
      <ListRow
        title={sample.rowTitle}
        subtitle={sample.rowSubtitle}
        icon="coffee"
        detail={sample.rowDetail}
      />
      <ListRow
        title={sample.rowTitle}
        subtitle={sample.rowSubtitle}
        icon="coffee"
        onPress={noop}
      />
      <ListRow
        title={sample.rowTitle}
        subtitle={sample.rowSubtitle}
        accessory={
          <Button label={sample.primary} onPress={noop} variant="secondary" />
        }
      />

      <Text variant="heading">{sample.route}</Text>
      <View>
        <RouteStep first time={sample.routeNowTime} title={sample.routeNow} />
        <RouteStep
          node="leave"
          time={sample.routeLeaveTime}
          title={sample.routeLeave}
        />
        <RouteStep
          node="stop"
          time={sample.routeStopTime}
          title={sample.cardTitle}
          subtitle={sample.rowDetail}
          onPress={noop}
          accessibilityLabel={sample.cardPressable}
        >
          <Button label={sample.quiet} onPress={noop} variant="quiet" />
        </RouteStep>
        <RouteStep
          last
          node="end"
          time={sample.routeEndTime}
          title={sample.routeEnd}
        />
      </View>

      <Text variant="heading">{sample.photos}</Text>
      <PhotoOrPlaceholder
        image={null}
        icon="disc"
        accessibilityLabel={sample.placeholderLabel}
      />
      <PhotoOrPlaceholder
        image={null}
        icon="disc"
        accessibilityLabel={sample.widePlaceholderLabel}
        categoryLabel={sample.cardTitle}
        widePlaceholder
      />

      <Text variant="heading">{sample.icons}</Text>
      <View style={styles.wrap}>
        {iconNames.map((name) => (
          <Icon key={name} name={name} accessibilityLabel={name} />
        ))}
      </View>

      <Text variant="heading">{sample.dividers}</Text>
      <Divider inset="md" />
    </Screen>
  );
}

const styles = StyleSheet.create({
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  swatch: { alignItems: 'center', gap: space.xs },
  chipColor: {
    width: space.xxxl,
    height: space.xxl,
    borderWidth: borderWidth.hairline,
    borderColor: color.border,
  },
});
