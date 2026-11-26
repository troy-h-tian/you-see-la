import { Archivo_600SemiBold } from '@expo-google-fonts/archivo/600SemiBold';
import { Archivo_700Bold } from '@expo-google-fonts/archivo/700Bold';
import { IBMPlexSans_400Regular } from '@expo-google-fonts/ibm-plex-sans/400Regular';
import { IBMPlexSans_600SemiBold } from '@expo-google-fonts/ibm-plex-sans/600SemiBold';
import { fontFamily } from './tokens';

/** Font files keyed by the family names in tokens.ts, for expo-font's useFonts. */
export const fontAssets = {
  [fontFamily.displayBold]: Archivo_700Bold,
  [fontFamily.displaySemiBold]: Archivo_600SemiBold,
  [fontFamily.body]: IBMPlexSans_400Regular,
  [fontFamily.bodySemiBold]: IBMPlexSans_600SemiBold,
};
