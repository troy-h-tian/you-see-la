// Native modules the tests can't load, replaced with small stand-ins.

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
