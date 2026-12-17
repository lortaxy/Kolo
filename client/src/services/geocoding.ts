import type { LatLng, Place } from '../types';
import { fetchJson, TtlCache } from './http';

const NOMINATIM = 'https://nominatim.openstreetmap.org';

interface NominatimItem {
  place_id: number;
  lat: string;
  lon: string;
  name?: string;
  display_name: string;
  address?: { road?: string; house_number?: string };
}

const cache = new TtlCache<Place[]>(10 * 60_000);

/** Used only when Nominatim is unreachable, so the demo keeps working offline. */
const OFFLINE_PLACES: Place[] = [
  { id: 'demo-jelacic', label: 'Ban Jelačić Square', sublabel: 'Zagreb', lat: 45.813, lon: 15.9772 },
  { id: 'demo-station', label: 'Zagreb Main Station', sublabel: 'Zagreb', lat: 45.8046, lon: 15.9783 },
  { id: 'demo-cathedral', label: 'Zagreb Cathedral', sublabel: 'Kaptol, Zagreb', lat: 45.8144, lon: 15.9795 },
  { id: 'demo-maksimir', label: 'Maksimir Park', sublabel: 'Zagreb', lat: 45.823, lon: 16.018 },
  { id: 'demo-jarun', label: 'Lake Jarun', sublabel: 'Zagreb', lat: 45.7874, lon: 15.9231 },
  { id: 'demo-arena', label: 'Arena Zagreb', sublabel: 'Zagreb', lat: 45.7747, lon: 15.9406 },
  { id: 'demo-airport', label: 'Zagreb Airport', sublabel: 'Velika Gorica', lat: 45.7429, lon: 16.0688 },
  { id: 'demo-mirogoj', label: 'Mirogoj', sublabel: 'Zagreb', lat: 45.8317, lon: 16.0053 },
].map((place) => ({ ...place, demo: true }));

function toPlace(item: NominatimItem): Place {
  const [first = item.display_name, ...rest] = item.display_name.split(', ');
  return {
    id: `osm-${item.place_id}`,
    label: item.name || first,
    sublabel: rest.slice(0, 3).join(', '),
    lat: Number(item.lat),
    lon: Number(item.lon),
  };
}

export async function searchPlaces(query: string, near: LatLng | null, signal?: AbortSignal): Promise<Place[]> {
  const key = `${query.toLowerCase()}|${near ? `${near.lat.toFixed(1)},${near.lon.toFixed(1)}` : ''}`;
  const cached = cache.get(key);
  if (cached) return cached;

  const params = new URLSearchParams({ format: 'jsonv2', q: query, limit: '6', 'accept-language': 'en' });
  if (near) {
    const d = 0.3; // ~30 km box, only used to bias results towards the rider
    params.set('viewbox', `${near.lon - d},${near.lat + d},${near.lon + d},${near.lat - d}`);
  }

  try {
    const places = (await fetchJson<NominatimItem[]>(`${NOMINATIM}/search?${params}`, signal)).map(toPlace);
    cache.set(key, places);
    return places;
  } catch (error) {
    if (signal?.aborted) throw error;
    const needle = query.toLowerCase();
    return OFFLINE_PLACES.filter((p) => p.label.toLowerCase().includes(needle));
  }
}

export async function reverseGeocode(point: LatLng): Promise<Place> {
  const id = `pin-${point.lat.toFixed(5)},${point.lon.toFixed(5)}`;
  try {
    const params = new URLSearchParams({ format: 'jsonv2', lat: String(point.lat), lon: String(point.lon), zoom: '18', 'accept-language': 'en' });
    const item = await fetchJson<NominatimItem>(`${NOMINATIM}/reverse?${params}`);
    const road = item.address?.road;
    const street = road ? `${road}${item.address?.house_number ? ` ${item.address.house_number}` : ''}` : undefined;
    return { ...toPlace(item), id, label: street ?? toPlace(item).label, lat: point.lat, lon: point.lon };
  } catch {
    return { id, label: 'Dropped pin', sublabel: `${point.lat.toFixed(4)}, ${point.lon.toFixed(4)}`, ...point };
  }
}
