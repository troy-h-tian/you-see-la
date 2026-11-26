// Corridor and source settings for the open-data pipeline. Changes here must be mirrored in docs/DATA.md.

/** Crenshaw / K Line from Expo/Crenshaw to Westchester/Veterans, plus walking room around SoFi Stadium and the Kia Forum. */
export const CORRIDOR_BBOX = {
  south: 33.94,
  west: -118.385,
  north: 34.03,
  east: -118.32,
} as const;

/** City of LA ZIP codes the corridor touches. Inglewood (90301-90305) is its own city and isn't in the LA City listing. */
export const LACITY_ZIPS = [
  '90008',
  '90016',
  '90018',
  '90043',
  '90045',
  '90047',
  '90062',
] as const;

export const USER_AGENT =
  'YouSeeLA-student-project/0.1 (UCLA ENGR 170 course project; one corridor query per run)';

export const OVERPASS_URL = 'https://overpass-api.de/api/interpreter';

/** Socrata endpoint for the LA City Office of Finance "Listing of Active Businesses" (CC0). */
export const LACITY_URL = 'https://data.lacity.org/resource/6rrh-rzua.csv';

/** OSM to LA City matches need the same normalized name and a distance under this. */
export const MATCH_DISTANCE_M = 75;

/** A normalized name at this many LA City addresses counts as a chain. */
export const CHAIN_ADDRESS_COUNT = 3;

/** Target size of the kept list. */
export const KEEP_MIN = 15;
export const KEEP_MAX = 40;

/** Number of north-south bands the kept list is spread across. */
export const SPREAD_BANDS = 6;

/** Streets treated as main commercial strips for the community boost rubric (normalized, no suffix). */
export const MAIN_STRIPS = [
  'crenshaw',
  'la brea',
  'manchester',
  'century',
  'slauson',
  'jefferson',
  'martin luther king jr',
  'florence',
  'la cienega',
] as const;

/** Neighborhood reference points. A shop takes the name of the nearest one. */
export const NEIGHBORHOODS = [
  { name: 'Jefferson Park', lat: 34.0262, lng: -118.3175 },
  { name: 'West Adams', lat: 34.0315, lng: -118.3365 },
  { name: 'Baldwin Hills', lat: 34.0085, lng: -118.3535 },
  { name: 'Leimert Park', lat: 34.0047, lng: -118.3303 },
  { name: 'Crenshaw Manor', lat: 34.0136, lng: -118.3389 },
  { name: 'View Park-Windsor Hills', lat: 33.9925, lng: -118.3498 },
  { name: 'Hyde Park', lat: 33.9858, lng: -118.3306 },
  { name: 'Ladera Heights', lat: 33.9894, lng: -118.3712 },
  { name: 'Inglewood', lat: 33.9617, lng: -118.3531 },
  { name: 'Westchester', lat: 33.9597, lng: -118.3766 },
] as const;
