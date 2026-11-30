import { fireEvent, render, screen } from '@testing-library/react-native';
import {
  Button,
  Card,
  Chip,
  Divider,
  Icon,
  ListRow,
  PhotoOrPlaceholder,
  RouteStep,
  Text,
} from '../components';
import { color, type } from '../tokens';

describe('Text', () => {
  it('applies the variant style and caps font scaling per variant', async () => {
    await render(<Text variant="title">Shop</Text>);
    const node = screen.getByText('Shop');
    expect(node).toHaveStyle({
      fontSize: type.title.fontSize,
      fontFamily: type.title.fontFamily,
      color: color.text,
    });
    expect(node.props.maxFontSizeMultiplier).toBe(
      type.title.maxFontSizeMultiplier,
    );
    expect(node.props.allowFontScaling).toBe(true);
  });

  it('marks heading variants as headers and leaves body text alone', async () => {
    await render(
      <>
        <Text variant="display">Big</Text>
        <Text>Small</Text>
      </>,
    );
    expect(screen.getByRole('header', { name: 'Big' })).toBeOnTheScreen();
    expect(screen.getByText('Small').props.accessibilityRole).toBeUndefined();
  });

  it('uses the requested color token', async () => {
    await render(<Text color="textMuted">Muted</Text>);
    expect(screen.getByText('Muted')).toHaveStyle({ color: color.textMuted });
  });
});

describe('Button', () => {
  it.each(['primary', 'secondary', 'quiet'] as const)(
    '%s calls onPress and meets the touch target',
    async (variant) => {
      const onPress = jest.fn();
      await render(<Button label="Add" variant={variant} onPress={onPress} />);
      const button = screen.getByRole('button', { name: 'Add' });
      await fireEvent.press(button);
      expect(onPress).toHaveBeenCalledTimes(1);
      expect(button).toHaveStyle({ minHeight: 48, minWidth: 44 });
    },
  );

  it('fills primary with the accent and secondary with the surface', async () => {
    await render(
      <>
        <Button label="One" onPress={jest.fn()} />
        <Button label="Two" variant="secondary" onPress={jest.fn()} />
      </>,
    );
    expect(screen.getByRole('button', { name: 'One' })).toHaveStyle({
      backgroundColor: color.accent,
    });
    expect(screen.getByRole('button', { name: 'Two' })).toHaveStyle({
      backgroundColor: color.surface,
    });
  });

  it('is announced as disabled and ignores presses when disabled', async () => {
    const onPress = jest.fn();
    await render(
      <Button
        label="Continue"
        onPress={onPress}
        disabled
        accessibilityHint="Pick a ticket first"
      />,
    );
    const button = screen.getByRole('button', { name: 'Continue' });
    expect(button).toBeDisabled();
    expect(button.props.accessibilityHint).toBe('Pick a ticket first');
    await fireEvent.press(button);
    expect(onPress).not.toHaveBeenCalled();
  });

  it('accepts a fuller accessibility label', async () => {
    await render(
      <Button
        label="Add"
        accessibilityLabel="Add Fixture Bakery to my day"
        onPress={jest.fn()}
      />,
    );
    expect(
      screen.getByRole('button', { name: 'Add Fixture Bakery to my day' }),
    ).toBeOnTheScreen();
  });
});

describe('Chip', () => {
  it('toggles a selectable chip and reports its checked state', async () => {
    const onToggle = jest.fn();
    const { rerender } = await render(
      <Chip label="Vintage" selected={false} onToggle={onToggle} />,
    );
    const chip = screen.getByRole('checkbox', { name: 'Vintage' });
    expect(chip).not.toBeChecked();
    expect(chip).toHaveStyle({ minHeight: 44 });
    await fireEvent.press(chip);
    expect(onToggle).toHaveBeenCalledTimes(1);
    await rerender(<Chip label="Vintage" selected onToggle={onToggle} />);
    expect(screen.getByRole('checkbox', { name: 'Vintage' })).toBeChecked();
    expect(screen.getByRole('checkbox', { name: 'Vintage' })).toHaveStyle({
      backgroundColor: color.accent,
    });
  });

  it('can be disabled', async () => {
    const onToggle = jest.fn();
    await render(
      <Chip label="Records" selected={false} onToggle={onToggle} disabled />,
    );
    const chip = screen.getByRole('checkbox', { name: 'Records' });
    expect(chip).toBeDisabled();
    await fireEvent.press(chip);
    expect(onToggle).not.toHaveBeenCalled();
  });

  it('renders a static tag chip that is not a control', async () => {
    await render(<Chip label="Family-owned" />);
    expect(screen.getByText('Family-owned')).toBeOnTheScreen();
    expect(screen.queryByRole('checkbox')).toBeNull();
    expect(screen.queryByRole('button')).toBeNull();
  });
});

describe('Card', () => {
  it('renders static content without a control', async () => {
    await render(
      <Card>
        <Text>Inside</Text>
      </Card>,
    );
    expect(screen.getByText('Inside')).toBeOnTheScreen();
    expect(screen.queryByRole('button')).toBeNull();
  });

  it('is one labelled button when pressable', async () => {
    const onPress = jest.fn();
    await render(
      <Card onPress={onPress} accessibilityLabel="Open Fixture Records Co.">
        <Text>Inside</Text>
      </Card>,
    );
    await fireEvent.press(
      screen.getByRole('button', { name: 'Open Fixture Records Co.' }),
    );
    expect(onPress).toHaveBeenCalledTimes(1);
  });
});

describe('ListRow', () => {
  it('shows title, subtitle and detail', async () => {
    await render(
      <ListRow
        title="Fixture Bakery"
        subtitle="Hyde Park"
        detail="about 4 min"
        icon="coffee"
      />,
    );
    expect(screen.getByText('Fixture Bakery')).toBeOnTheScreen();
    expect(screen.getByText('Hyde Park')).toBeOnTheScreen();
    expect(screen.getByText('about 4 min')).toBeOnTheScreen();
    expect(screen.queryByRole('button')).toBeNull();
  });

  it('builds an accessibility label when pressable', async () => {
    const onPress = jest.fn();
    await render(
      <ListRow title="Fixture Bakery" subtitle="Hyde Park" onPress={onPress} />,
    );
    await fireEvent.press(
      screen.getByRole('button', { name: 'Fixture Bakery, Hyde Park' }),
    );
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('renders an accessory control', async () => {
    await render(
      <ListRow
        title="Fixture Bakery"
        accessory={<Button label="Add" onPress={jest.fn()} />}
      />,
    );
    expect(screen.getByRole('button', { name: 'Add' })).toBeOnTheScreen();
  });
});

describe('PhotoOrPlaceholder', () => {
  it('shows a neutral placeholder when there is no photo', async () => {
    await render(
      <PhotoOrPlaceholder
        image={null}
        icon="disc"
        accessibilityLabel="No photo yet"
      />,
    );
    const placeholder = screen.getByRole('image', { name: 'No photo yet' });
    expect(placeholder).toHaveStyle({
      backgroundColor: color.surface,
      aspectRatio: 4 / 3,
    });
  });

  it('labels the wide category plate when a shop has no approved photo', async () => {
    await render(
      <PhotoOrPlaceholder
        image={null}
        icon="book-open"
        accessibilityLabel="Fixture Books"
        categoryLabel="Bookstores"
        widePlaceholder
      />,
    );
    expect(
      screen.getByRole('image', { name: 'Fixture Books' }),
    ).toBeOnTheScreen();
    expect(screen.getByText('Bookstores')).toBeOnTheScreen();
  });

  it('shows the photo with its credit, as a rectangle', async () => {
    await render(
      <PhotoOrPlaceholder
        image={{
          source: { uri: 'fixture://photo.jpg' },
          credit: 'Photo: Fixture Records Co.',
        }}
        icon="disc"
        accessibilityLabel="The front counter"
      />,
    );
    const photo = screen.getByRole('image', { name: 'The front counter' });
    expect(photo).toHaveStyle({ aspectRatio: 4 / 3 });
    expect(photo).not.toHaveStyle({ borderRadius: 9999 });
    expect(screen.getByText('Photo: Fixture Records Co.')).toBeOnTheScreen();
  });
});

describe('Icon and Divider', () => {
  it('exposes a labelled icon and hides a decorative one', async () => {
    await render(
      <>
        <Icon name="clock" accessibilityLabel="Hours" />
        <Icon name="map-pin" />
        <Divider inset="sm" />
      </>,
    );
    expect(screen.getByRole('image', { name: 'Hours' })).toBeOnTheScreen();
    expect(screen.getAllByRole('image')).toHaveLength(1);
  });
});

describe('RouteStep', () => {
  it('shows the time, title and subtitle without becoming a control', async () => {
    await render(
      <RouteStep
        time="12:40 PM"
        title="Fixture Bakery"
        subtitle="about 20 min here"
      />,
    );
    expect(screen.getByText('12:40 PM')).toBeOnTheScreen();
    expect(screen.getByText('Fixture Bakery')).toBeOnTheScreen();
    expect(screen.getByText('about 20 min here')).toBeOnTheScreen();
    expect(screen.queryByRole('button')).toBeNull();
  });

  it('opens from its title and keeps its children as separate controls', async () => {
    const onPress = jest.fn();
    const onRemove = jest.fn();
    await render(
      <RouteStep
        node="stop"
        time="12:40 PM"
        title="Fixture Bakery"
        onPress={onPress}
        accessibilityLabel="Open Fixture Bakery"
      >
        <Button label="Remove" onPress={onRemove} />
      </RouteStep>,
    );
    const open = screen.getByRole('button', { name: 'Open Fixture Bakery' });
    expect(open).toHaveStyle({ minHeight: 44 });
    await fireEvent.press(open);
    await fireEvent.press(screen.getByRole('button', { name: 'Remove' }));
    expect(onPress).toHaveBeenCalledTimes(1);
    expect(onRemove).toHaveBeenCalledTimes(1);
  });

  it('builds an accessibility label from its text when pressable', async () => {
    await render(
      <RouteStep
        time="6:00 PM"
        title="Doors open"
        node="end"
        onPress={jest.fn()}
      />,
    );
    expect(
      screen.getByRole('button', { name: '6:00 PM, Doors open' }),
    ).toBeOnTheScreen();
  });
});
