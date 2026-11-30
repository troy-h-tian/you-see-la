export const isDemoBuild = process.env.EXPO_PUBLIC_DEMO === '1';

/** The presenter controls also exist in ordinary development builds. */
export const demoEnabled = __DEV__ || isDemoBuild;
