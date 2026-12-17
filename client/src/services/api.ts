// Single entry point for data the UI needs. Everything runs in the browser, so the app can be hosted as static files
// (for example on GitHub Pages). Each provider lives in its own file and can be swapped independently.
import type { ApiHealth, Driver, LatLng, Quote, RouteInfo } from '../types';
import { generateDrivers } from './drivers';
import { buildQuote } from './pricing';

export { searchPlaces, reverseGeocode } from './geocoding';
export { getRoute } from './routing';

export const getHealth = (): Promise<ApiHealth> =>
  Promise.resolve({
    mode: 'demo',
    real: ['Map tiles (OpenStreetMap)', 'Device GPS', 'Place search (OpenStreetMap Nominatim)', 'Routing (OSRM)'],
    simulated: ['Drivers and their movement', 'Fares', 'Bookings', 'Payments'],
  });

export const getQuote = (route: RouteInfo, _signal?: AbortSignal): Promise<Quote> =>
  Promise.resolve(buildQuote(route.distanceM, route.durationS));

export const getDrivers = (center: LatLng, _signal?: AbortSignal): Promise<Driver[]> =>
  Promise.resolve(generateDrivers(center, 5));
