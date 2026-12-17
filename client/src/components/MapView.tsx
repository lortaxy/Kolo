import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { useEffect, useRef, type MutableRefObject } from 'react';
import { CATEGORY_COLORS, carSvg } from '../lib/categories';
import type { PolylineMover } from '../lib/geo';
import { etaMinutes, type DriverSimulation } from '../lib/simulation';
import { useRaf } from '../hooks/useRaf';
import type { CategoryId, Driver, LatLng, RouteInfo } from '../types';

/**
 * Tiles work without any key by default (OpenStreetMap's public tile server, fine for development and light use;
 * dark mode is a CSS inversion of the same tiles). If VITE_CARTO_API_KEY is set, the nicer CARTO basemaps are used.
 */
const CARTO_KEY = import.meta.env.VITE_CARTO_API_KEY as string | undefined;
const TILES = CARTO_KEY
  ? {
      light: `https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png?key=${CARTO_KEY}`,
      dark: `https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png?key=${CARTO_KEY}`,
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>',
      subdomains: 'abcd',
    }
  : {
      light: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
      dark: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
      subdomains: 'abc',
    };

export interface MapInset {
  left: number;
  bottom: number;
}

interface Props {
  theme: 'light' | 'dark';
  user: LatLng | null;
  accuracyM: number | null;
  pickup: LatLng;
  destination: LatLng | null;
  route: RouteInfo | null;
  approach: RouteInfo | null;
  sim: DriverSimulation | null;
  /** Which category of nearby demo drivers to show (null hides them). */
  category: CategoryId | null;
  tracker: MutableRefObject<PolylineMover | null>;
  trackedDriver: Driver | null;
  pickingPickup: boolean;
  lockPickup: boolean;
  recenterToken: number;
  inset: MapInset;
  onPick: (point: LatLng) => void;
}

const divIcon = (html: string, size: [number, number], anchor: [number, number]) =>
  L.divIcon({ className: 'kolo-icon', html, iconSize: size, iconAnchor: anchor, popupAnchor: [0, -anchor[1] + 6] });

const ICONS = {
  user: divIcon('<div class="user-dot"><span class="pulse"></span><span class="dot"></span></div>', [24, 24], [12, 12]),
  pickup: divIcon('<div class="pin pin-pickup"></div>', [30, 40], [15, 38]),
  destination: divIcon('<div class="pin pin-dest"></div>', [30, 40], [15, 38]),
};

const carIcon = (category: CategoryId) =>
  divIcon(`<div class="car">${carSvg(category)}</div>`, [22, 46], [11, 23]);

const escapeHtml = (text: string) => text.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

const popupHtml = (d: Driver, etaMin: number | null) =>
  `<div class="driver-popup"><div class="dp-top"><strong>${escapeHtml(d.name)}</strong><span>★ ${d.rating.toFixed(2)}</span></div>
   <div>${escapeHtml(d.vehicle)} · ${escapeHtml(d.plate)}</div>
   ${etaMin === null ? '' : `<div class="dp-eta">${etaMin} min away</div>`}
   <div class="dp-demo" style="--c:${CATEGORY_COLORS[d.category]}">Demo driver · simulated</div></div>`;

const rotate = (marker: L.Marker, heading: number) => {
  const el = marker.getElement()?.firstElementChild as HTMLElement | null;
  if (el) el.style.transform = `rotate(${heading}deg)`;
};

export function MapView(props: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const tileRef = useRef<L.TileLayer | null>(null);
  const layers = useRef<{ user?: L.Marker; accuracy?: L.Circle; pickup?: L.Marker; destination?: L.Marker; route?: L.LayerGroup; approach?: L.LayerGroup; tracked?: L.Marker }>({});
  const driverMarkers = useRef(new Map<string, L.Marker>());
  // Latest props for long-lived Leaflet callbacks.
  const live = useRef(props);
  live.current = props;

  const { theme, user, accuracyM, pickup, destination, route, approach, sim, category, trackedDriver, pickingPickup, lockPickup, recenterToken } = props;

  const focus = (points: [number, number][], maxZoom = 16) => {
    const { inset } = live.current;
    mapRef.current?.fitBounds(L.latLngBounds(points), {
      paddingTopLeft: [inset.left + 32, 56],
      paddingBottomRight: [32, inset.bottom + 32],
      maxZoom,
      animate: true,
    });
  };

  // --- map lifecycle
  useEffect(() => {
    const map = L.map(containerRef.current!, { zoomControl: false, attributionControl: true }).setView([live.current.pickup.lat, live.current.pickup.lon], 15);
    L.control.zoom({ position: 'bottomright' }).addTo(map);
    map.on('click', (e) => live.current.pickingPickup && live.current.onPick({ lat: e.latlng.lat, lon: e.latlng.lng }));
    mapRef.current = map;
    const markers = driverMarkers.current;
    return () => {
      markers.clear();
      map.remove();
      mapRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current!;
    tileRef.current?.remove();
    tileRef.current = L.tileLayer(TILES[theme], { attribution: TILES.attribution, subdomains: TILES.subdomains, maxZoom: 19 }).addTo(map);
    containerRef.current?.classList.toggle('invert-tiles', theme === 'dark' && !CARTO_KEY);
  }, [theme]);

  useEffect(() => {
    containerRef.current?.classList.toggle('picking', pickingPickup);
  }, [pickingPickup]);

  // --- user position
  useEffect(() => {
    const map = mapRef.current!;
    const l = layers.current;
    if (!user) {
      l.user?.remove();
      l.accuracy?.remove();
      l.user = l.accuracy = undefined;
      return;
    }
    const latlng: L.LatLngExpression = [user.lat, user.lon];
    if (l.user) l.user.setLatLng(latlng);
    else l.user = L.marker(latlng, { icon: ICONS.user, interactive: false, zIndexOffset: 200 }).addTo(map);
    const radius = Math.min(accuracyM ?? 0, 200);
    if (l.accuracy) l.accuracy.setLatLng(latlng).setRadius(radius);
    else l.accuracy = L.circle(latlng, { radius, weight: 0, fillColor: '#3D5AFE', fillOpacity: 0.1, interactive: false }).addTo(map);
  }, [user, accuracyM]);

  // --- pickup (draggable) and destination markers
  useEffect(() => {
    const map = mapRef.current!;
    const l = layers.current;
    const latlng: L.LatLngExpression = [pickup.lat, pickup.lon];
    if (!l.pickup) {
      l.pickup = L.marker(latlng, { icon: ICONS.pickup, draggable: true, zIndexOffset: 300, title: 'Pickup – drag to move' }).addTo(map);
      l.pickup.on('dragend', () => {
        const p = l.pickup!.getLatLng();
        live.current.onPick({ lat: p.lat, lon: p.lng });
      });
    } else {
      l.pickup.setLatLng(latlng);
    }
    if (lockPickup) l.pickup.dragging?.disable();
    else l.pickup.dragging?.enable();
  }, [pickup, lockPickup]);

  useEffect(() => {
    const map = mapRef.current!;
    const l = layers.current;
    l.destination?.remove();
    l.destination = destination ? L.marker([destination.lat, destination.lon], { icon: ICONS.destination, zIndexOffset: 250 }).addTo(map) : undefined;
  }, [destination]);

  // --- route lines
  const drawPath = (key: 'route' | 'approach', info: RouteInfo | null, color: string, dashed: boolean) => {
    const l = layers.current;
    l[key]?.remove();
    l[key] = undefined;
    if (!info) return;
    const dash = dashed || info.source === 'estimate' ? '2 10' : undefined;
    l[key] = L.layerGroup([
      L.polyline(info.coords, { color: theme === 'dark' ? '#0B1220' : '#fff', weight: 9, opacity: 0.9, lineCap: 'round', interactive: false }),
      L.polyline(info.coords, { color, weight: 5, dashArray: dash, lineCap: 'round', lineJoin: 'round', interactive: false }),
    ]).addTo(mapRef.current!);
  };
  useEffect(() => drawPath('route', route, theme === 'dark' ? '#8EA0FF' : '#3D5AFE', false), [route, theme]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => drawPath('approach', approach, '#FFB020', true), [approach, theme]); // eslint-disable-line react-hooks/exhaustive-deps

  // --- camera
  const pickupKey = `${pickup.lat.toFixed(3)},${pickup.lon.toFixed(3)}`;
  useEffect(() => {
    if (route) focus(route.coords);
    else focus([[pickup.lat, pickup.lon]]);
  }, [route, pickupKey, props.inset.left, props.inset.bottom]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (approach) focus([...approach.coords, [pickup.lat, pickup.lon]]);
  }, [approach]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (recenterToken === 0) return;
    const target = user ?? pickup;
    focus([[target.lat, target.lon]], 17);
  }, [recenterToken]); // eslint-disable-line react-hooks/exhaustive-deps

  // --- animated cars (read straight from the simulation every frame)
  useRaf(() => {
    const map = mapRef.current;
    if (!map) return;
    const markers = driverMarkers.current;

    const wanted = new Map(sim && category ? sim.drivers.filter((d) => d.category === category).map((d) => [d.id, d]) : []);
    for (const [id, marker] of markers) {
      if (!wanted.has(id)) {
        marker.remove();
        markers.delete(id);
      }
    }
    for (const [id, d] of wanted) {
      let marker = markers.get(id);
      if (!marker) {
        marker = L.marker([d.lat, d.lon], { icon: carIcon(d.category), keyboard: false, zIndexOffset: 100 })
          .bindPopup(() => popupHtml(d, etaMinutes(d, live.current.pickup)), { className: 'kolo-popup', closeButton: false })
          .addTo(map);
        markers.set(id, marker);
      } else {
        marker.setLatLng([d.lat, d.lon]);
      }
      rotate(marker, d.heading);
    }

    const l = layers.current;
    const tracker = props.tracker.current;
    if (tracker && trackedDriver) {
      const latlng: L.LatLngExpression = [tracker.position.lat, tracker.position.lon];
      if (!l.tracked) {
        l.tracked = L.marker(latlng, { icon: carIcon(trackedDriver.category), zIndexOffset: 500, keyboard: false })
          .bindPopup(() => popupHtml(trackedDriver, null), { className: 'kolo-popup', closeButton: false })
          .addTo(map);
      } else {
        l.tracked.setLatLng(latlng);
      }
      rotate(l.tracked, tracker.heading);
    } else if (l.tracked) {
      l.tracked.remove();
      l.tracked = undefined;
    }
  });

  return <div ref={containerRef} className="map" role="application" aria-label="Map showing your location, route and nearby demo drivers" />;
}
