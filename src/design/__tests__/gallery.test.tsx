import { fireEvent, render, screen } from '@testing-library/react-native';
import { Dimensions, StyleSheet } from 'react-native';
import { Gallery } from '../Gallery';

function renderGallery() {
  return render(<Gallery />);
}

const initial = Dimensions.get('window');

afterEach(() => {
  Dimensions.set({ window: initial, screen: initial });
});

// The largest iOS accessibility size is about 3.1x; Android's largest is 2x.
it.each([1, 3.1])(
  'renders every component state at font scale %s without errors',
  async (fontScale) => {
    const error = jest
      .spyOn(console, 'error')
      .mockImplementation(() => undefined);
    const scaled = { ...initial, fontScale };
    Dimensions.set({ window: scaled, screen: scaled });
    await renderGallery();

    expect(
      screen.getByRole('header', { name: 'Component gallery' }),
    ).toBeOnTheScreen();
    expect(screen.getAllByRole('button').length).toBeGreaterThanOrEqual(7);
    expect(screen.getAllByRole('checkbox')).toHaveLength(3);
    expect(
      screen.getByRole('image', {
        name: 'No photo yet for Fixture Records Co.',
      }),
    ).toBeOnTheScreen();
    expect(error).not.toHaveBeenCalled();
    error.mockRestore();
  },
);

it('toggles a chip in the gallery', async () => {
  await renderGallery();
  const tacos = screen.getByRole('checkbox', { name: 'Tacos' });
  expect(tacos).not.toBeChecked();
  await fireEvent.press(tacos);
  expect(screen.getByRole('checkbox', { name: 'Tacos' })).toBeChecked();
});

it.each([
  [1, 'row'],
  [3.1, 'column'],
] as const)(
  'lays list rows out as a %s-scale %s',
  async (fontScale, direction) => {
    const scaled = { ...initial, fontScale };
    Dimensions.set({ window: scaled, screen: scaled });
    await renderGallery();
    let node = screen.getAllByText('Fixture Bakery')[0]?.parent ?? null;
    while (
      node &&
      StyleSheet.flatten(node.props.style)?.flexDirection === undefined
    )
      node = node.parent;
    expect(node).toHaveStyle({ flexDirection: direction });
  },
);
