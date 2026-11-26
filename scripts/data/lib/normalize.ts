const suffixes = /\b(inc|llc|ltd|co|corp|corporation|company|the)\b/g;

/** Lowercase, strip accents and punctuation, and drop "the" and company suffixes, so "The Fixture Café, LLC" → "fixture cafe". */
export function normalizeName(name: string): string {
  return name
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/['’]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .replace(suffixes, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function slug(text: string): string {
  return normalizeName(text).replace(/ /g, '-');
}

const earthRadiusM = 6371000;

export function distanceM(
  a: { lat: number; lng: number },
  b: { lat: number; lng: number },
): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * earthRadiusM * Math.asin(Math.sqrt(h));
}
