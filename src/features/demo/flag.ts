/** The demo controls exist in development builds, and in any build made with EXPO_PUBLIC_DEMO=1. */
export const demoEnabled = __DEV__ || process.env.EXPO_PUBLIC_DEMO === '1';
