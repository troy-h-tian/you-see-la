// The app's fonts, bundled with the site so the page loads nothing from other hosts.
import archivoBold from '@expo-google-fonts/archivo/700Bold/Archivo_700Bold.ttf?url';
import archivoSemiBold from '@expo-google-fonts/archivo/600SemiBold/Archivo_600SemiBold.ttf?url';
import plexRegular from '@expo-google-fonts/ibm-plex-sans/400Regular/IBMPlexSans_400Regular.ttf?url';
import plexSemiBold from '@expo-google-fonts/ibm-plex-sans/600SemiBold/IBMPlexSans_600SemiBold.ttf?url';

export function fontFaces(): string {
  const face = (family: string, weight: number, url: string) =>
    `@font-face { font-family: '${family}'; font-weight: ${weight}; font-display: swap; src: url('${url}') format('truetype'); }`;
  return [
    face('Archivo', 700, archivoBold),
    face('Archivo', 600, archivoSemiBold),
    face('IBM Plex Sans', 400, plexRegular),
    face('IBM Plex Sans', 600, plexSemiBold),
  ].join('\n');
}
