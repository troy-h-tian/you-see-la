// Watches the visitor's position and shows the nearby alert whenever shouldAlert picks a shop.
// Alerts are in-app only: they show while the app is open and in front, never in the background.
import { useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { useLoaded } from '@/data/hooks';
import {
  eventRepository,
  interestRepository,
  shopRepository,
  venueRepository,
} from '@/data/repository';
import { shouldAlert } from '@/domain/alerts';
import type { Clock } from '@/domain/clock';
import { distanceMeters } from '@/domain/geo';
import type { LatLng } from '@/domain/types';
import type { LocationSource } from '@/location/LocationSource';
import { appClock, appLocation } from '@/location/session';
import { subscribeToDemoAlert } from '@/features/demo/alertPreview';
import { demoEnabled } from '@/features/demo/flag';
import { selectPlan, useAppStore } from '@/state/store';
import { NearbySheet, type NearbyAlert } from './NearbySheet';

async function loadAll() {
  const [shops, interests, events, venues] = await Promise.all([
    shopRepository.getAll(),
    interestRepository.getAll(),
    eventRepository.getAll(),
    venueRepository.getAll(),
  ]);
  return { shops, interests, events, venues };
}

type Data = Awaited<ReturnType<typeof loadAll>>;

export function AlertHost({
  location = appLocation,
  clock = appClock,
}: {
  location?: LocationSource;
  clock?: Clock;
}) {
  const router = useRouter();
  const loaded = useLoaded(loadAll, []);
  const plan = useAppStore(selectPlan);
  const data = useRef<Data | null>(null);
  const [active, setActive] = useState<NearbyAlert | null>(null);

  useEffect(() => {
    data.current = loaded.status === 'ready' ? loaded.data : null;
  }, [loaded]);

  useEffect(() => {
    const check = (position: LatLng) => {
      if (!data.current || AppState.currentState === 'background') return;
      const state = useAppStore.getState();
      if (!state.plan) return;
      const now = clock.now();
      const shop = shouldAlert(position, now, data.current.shops, {
        interests: state.interests,
        plannedShopIds: state.plan.stops.map((stop) => stop.shopId),
        alertsShown: state.alertsShown,
        lastAlertAt: state.lastAlertAt,
      });
      if (!shop) return;
      state.recordAlert(shop.id, now.toISOString());
      setActive({ shop, meters: distanceMeters(position, shop.location) });
    };
    return location.subscribe(check);
  }, [location, clock]);

  useEffect(() => {
    if (!demoEnabled) return;
    return subscribeToDemoAlert((shopId) => {
      const shop = data.current?.shops.find((record) => record.id === shopId);
      if (!shop) return;
      useAppStore.getState().recordAlert(shop.id, clock.now().toISOString());
      setActive({
        shop,
        meters: distanceMeters(location.current(), shop.location),
      });
    });
  }, [location, clock]);

  if (!active || loaded.status !== 'ready') return null;
  const { events, venues, interests } = loaded.data;
  const event = events.find((candidate) => candidate.id === plan?.eventId);
  const venue = venues.find((candidate) => candidate.id === event?.venueId);
  const { shop } = active;

  return (
    <NearbySheet
      key={shop.id}
      alert={active}
      interests={interests}
      canAdd={Boolean(plan && venue)}
      onView={() => {
        setActive(null);
        router.push({ pathname: '/shop/[id]', params: { id: shop.id } });
      }}
      onAdd={() => {
        if (venue)
          useAppStore.getState().addStop(
            {
              shopId: shop.id,
              location: shop.location,
              addedAt: clock.now().toISOString(),
            },
            venue.location,
          );
        setActive(null);
      }}
      onDismiss={() => setActive(null)}
    />
  );
}
