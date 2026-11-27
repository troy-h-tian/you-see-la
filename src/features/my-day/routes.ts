// The precomputed walking routes from src/data/routes.json (scripts/precompute-routes.ts writes
// it). The app makes no routing requests: a pair without a route uses the straight-line estimate.
import { z } from 'zod';
import routesJson from '@/data/routes.json';
import { createRouteIndex, type RouteIndex } from '@/domain/routes';

const pointSchema = z.tuple([z.number(), z.number()]);

export const routesFileSchema = z.object({
  /** Where the routes came from, for the credit line, e.g. "FOSSGIS OSRM, OpenStreetMap data". */
  source: z.string().nullable(),
  generatedOn: z.string().nullable(),
  routes: z.array(
    z.object({
      from: pointSchema,
      to: pointSchema,
      seconds: z.number().nonnegative(),
      meters: z.number().nonnegative(),
      path: z.array(pointSchema).min(2),
    }),
  ),
});

export type RoutesFile = z.infer<typeof routesFileSchema>;

const toPoint = ([lat, lng]: [number, number]) => ({ lat, lng });

export function loadRouteIndex(file: unknown): RouteIndex {
  const parsed = routesFileSchema.safeParse(file);
  return createRouteIndex(
    parsed.success
      ? parsed.data.routes.map((route) => ({
          from: toPoint(route.from),
          to: toPoint(route.to),
          minutes: route.seconds / 60,
          path: route.path.map(toPoint),
        }))
      : [],
  );
}

export const walkingRoutes: RouteIndex = loadRouteIndex(routesJson);
