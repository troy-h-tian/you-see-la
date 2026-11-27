// Starting points for visitors who pick their area by hand: the K Line stations on the corridor.
// Coordinates are approximate (the station entrances, to about 100 m). Check them against
// OpenStreetMap on the first real data run, as for the venues.
import type { LatLng } from '../domain/types';

export interface StartArea {
  id: string;
  /** A place name, the same in every language. */
  name: string;
  location: LatLng;
}

export const START_AREAS: readonly StartArea[] = [
  {
    id: 'expo-crenshaw',
    name: 'Expo/Crenshaw',
    location: { lat: 34.0224, lng: -118.3351 },
  },
  {
    id: 'mlk',
    name: 'Martin Luther King Jr.',
    location: { lat: 34.0099, lng: -118.3355 },
  },
  {
    id: 'leimert-park',
    name: 'Leimert Park',
    location: { lat: 34.0039, lng: -118.3317 },
  },
  {
    id: 'hyde-park',
    name: 'Hyde Park',
    location: { lat: 33.9887, lng: -118.3309 },
  },
  {
    id: 'fairview-heights',
    name: 'Fairview Heights',
    location: { lat: 33.9746, lng: -118.3339 },
  },
  {
    id: 'downtown-inglewood',
    name: 'Downtown Inglewood',
    location: { lat: 33.9664, lng: -118.3516 },
  },
  {
    id: 'westchester-veterans',
    name: 'Westchester/Veterans',
    location: { lat: 33.9617, lng: -118.3757 },
  },
];
