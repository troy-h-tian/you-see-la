// Starting points for visitors who pick their area by hand: the K Line stations on the corridor.
// Coordinates are the stations' OpenStreetMap nodes, checked 2026-11-28.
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
    location: { lat: 34.022, lng: -118.3349 },
  },
  {
    id: 'mlk',
    name: 'Martin Luther King Jr.',
    location: { lat: 34.0099, lng: -118.3355 },
  },
  {
    id: 'leimert-park',
    name: 'Leimert Park',
    location: { lat: 34.0046, lng: -118.3327 },
  },
  {
    id: 'hyde-park',
    name: 'Hyde Park',
    location: { lat: 33.9887, lng: -118.3309 },
  },
  {
    id: 'fairview-heights',
    name: 'Fairview Heights',
    location: { lat: 33.9752, lng: -118.3363 },
  },
  {
    id: 'downtown-inglewood',
    name: 'Downtown Inglewood',
    location: { lat: 33.9673, lng: -118.3514 },
  },
  {
    id: 'westchester-veterans',
    name: 'Westchester/Veterans',
    location: { lat: 33.962, lng: -118.3746 },
  },
];
