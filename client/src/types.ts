// API contract – mirrors the shapes returned by /server/src.

export interface LatLng {
  lat: number;
  lon: number;
}

export interface Place extends LatLng {
  id: string;
  label: string;
  sublabel?: string;
  demo?: boolean;
}

export type CategoryId = 'city' | 'comfort' | 'premium' | 'xl' | 'electric';

export interface RouteInfo {
  coords: [number, number][];
  distanceM: number;
  durationS: number;
  source: 'osrm' | 'estimate';
}

export interface FareLine {
  label: string;
  amount: number;
}

export interface RideOption {
  id: CategoryId;
  name: string;
  tagline: string;
  vehicle: string;
  seats: number;
  total: number;
  lines: FareLine[];
}

export interface Quote {
  currency: string;
  options: RideOption[];
}

export interface Driver extends LatLng {
  id: string;
  name: string;
  rating: number;
  trips: number;
  plate: string;
  vehicle: string;
  category: CategoryId;
  heading: number;
}

export interface ApiHealth {
  mode: 'demo';
  real: string[];
  simulated: string[];
}

// Client-only types

export type BookingStatus = 'searching' | 'en_route' | 'arrived' | 'in_trip' | 'completed' | 'cancelled';

export interface Booking {
  id: string;
  status: BookingStatus;
  option: RideOption;
  currency: string;
  pickup: Place;
  destination: Place;
  route: RouteInfo;
  driver: Driver;
  approach: RouteInfo | null;
  /** seconds until the current leg finishes, at demo speed */
  etaS: number | null;
}

export interface HistoryItem {
  id: string;
  at: number;
  from: string;
  to: string;
  fare: number;
  currency: string;
  category: CategoryId;
  status: 'completed' | 'cancelled';
  distanceM: number;
  driverName: string;
}

export type ThemePref = 'system' | 'light' | 'dark';

export interface Settings {
  theme: ThemePref;
  liveTracking: boolean;
}

export interface Profile {
  name: string;
  email: string;
}

export interface SavedPlaces {
  home?: Place;
  work?: Place;
}

export interface AppNotification {
  id: string;
  title: string;
  body: string;
  at: number;
  kind: 'info' | 'success' | 'warning';
  read: boolean;
}

export type ViewId = 'ride' | 'activity' | 'places' | 'account' | 'alerts';
