// Native modules the tests can't load, replaced with small stand-ins.

// Gesture handler: its own stand-ins for the native gesture module.
import 'react-native-gesture-handler/jestSetup';

// AsyncStorage: the in-memory mock that ships with the package.
jest.mock('@react-native-async-storage/async-storage', () =>
  jest.requireActual(
    '@react-native-async-storage/async-storage/jest/async-storage-mock',
  ),
);

// expo-crypto: the same digests from Node's crypto.
jest.mock('expo-crypto', () => {
  const crypto = jest.requireActual('node:crypto');
  return {
    CryptoDigestAlgorithm: { SHA256: 'SHA-256' },
    randomUUID: () => crypto.randomUUID(),
    digestStringAsync: (_algorithm: string, data: string) =>
      Promise.resolve(crypto.createHash('sha256').update(data).digest('hex')),
  };
});

// expo-location: denied unless a test says otherwise, and no positions until a test sends one.
jest.mock('expo-location', () => ({
  Accuracy: { High: 4 },
  requestForegroundPermissionsAsync: jest.fn(() =>
    Promise.resolve({ granted: false, canAskAgain: true, status: 'denied' }),
  ),
  watchPositionAsync: jest.fn(() => Promise.resolve({ remove: jest.fn() })),
}));

// Bottom sheet: the package's mock, which renders the sheet's children in place.
jest.mock('@gorhom/bottom-sheet', () => ({
  __esModule: true,
  ...jest.requireActual('@gorhom/bottom-sheet/mock'),
}));

// react-native-maps: plain views that keep the props screen tests look at.
jest.mock('react-native-maps', () => {
  const React = jest.requireActual('react');
  const { View } = jest.requireActual('react-native');
  type MockProps = Record<string, unknown> & { children?: unknown };
  const MapView = React.forwardRef(function MapView(
    { children, accessibilityLabel }: MockProps,
    ref: unknown,
  ) {
    React.useImperativeHandle(ref, () => ({ animateToRegion: () => {} }));
    return React.createElement(
      View,
      { testID: 'map', accessibilityLabel },
      children,
    );
  });
  const Marker = ({
    children,
    identifier,
    accessibilityLabel,
    onPress,
  }: MockProps) =>
    React.createElement(
      View,
      { testID: `marker-${identifier}`, accessibilityLabel, onPress },
      children,
    );
  const Polyline = ({ coordinates, lineDashPattern }: MockProps) =>
    React.createElement(View, { testID: 'leg', coordinates, lineDashPattern });
  return { __esModule: true, default: MapView, Marker, Polyline };
});
