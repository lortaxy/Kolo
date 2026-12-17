import { haversineM } from '../lib/geo';
import type { LatLng, RouteInfo } from '../types';
import { fetchJson, TtlCache } from './http';

const OSRM = 'https://router.project-osrm.org';
const ESTIMATE_DETOUR = 1.35;
const ESTIMATE_SPEED_MPS = 8;

interface OsrmResponse {
  code: string;
  routes?: { distance: number; duration: number; geometry: { coordinates: [number, number][] } }[];
}

const cache = new TtlCache<RouteInfo>(5 * 60_000);

function estimateRoute(from: LatLng, to: LatLng): RouteInfo {
  const distanceM = haversineM(from, to) * ESTIMATE_DETOUR;
  return {
    coords: [
      [from.lat, from.lon],
      [to.lat, to.lon],
    ],
    distanceM,
    durationS: distanceM / ESTIMATE_SPEED_MPS,
    source: 'estimate',
  };
}

export async function getRoute(from: LatLng, to: LatLng, signal?: AbortSignal): Promise<RouteInfo> {
  const key = [from.lat, from.lon, to.lat, to.lon].map((n) => n.toFixed(5)).join(',');
  const cached = cache.get(key);
  if (cached) return cached;

  try {
    const url = `${OSRM}/route/v1/driving/${from.lon},${from.lat};${to.lon},${to.lat}?overview=full&geometries=geojson`;
    const route = (await fetchJson<OsrmResponse>(url, signal)).routes?.[0];
    if (!route) throw new Error('No route');
    const result: RouteInfo = {
      coords: route.geometry.coordinates.map(([lon, lat]) => [lat, lon]),
      distanceM: route.distance,
      durationS: route.duration,
      source: 'osrm',
    };
    cache.set(key, result);
    return result;
  } catch (error) {
    if (signal?.aborted) throw error;
    // Demo fallback: keep the flow usable even when the routing service is down.
    return estimateRoute(from, to);
  }
}
