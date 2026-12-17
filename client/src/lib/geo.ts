import type { LatLng } from '../types';

const EARTH_RADIUS_M = 6_371_000;
const rad = (d: number) => (d * Math.PI) / 180;
const deg = (r: number) => (r * 180) / Math.PI;

export function haversineM(a: LatLng, b: LatLng): number {
  const h = Math.sin(rad(b.lat - a.lat) / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(rad(b.lon - a.lon) / 2) ** 2;
  return 2 * EARTH_RADIUS_M * Math.asin(Math.sqrt(h));
}

export function bearingDeg(a: LatLng, b: LatLng): number {
  const y = Math.sin(rad(b.lon - a.lon)) * Math.cos(rad(b.lat));
  const x = Math.cos(rad(a.lat)) * Math.sin(rad(b.lat)) - Math.sin(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.cos(rad(b.lon - a.lon));
  return (deg(Math.atan2(y, x)) + 360) % 360;
}

export function offsetPoint(from: LatLng, bearing: number, distanceM: number): LatLng {
  const delta = distanceM / EARTH_RADIUS_M;
  const theta = rad(bearing);
  const phi1 = rad(from.lat);
  const phi2 = Math.asin(Math.sin(phi1) * Math.cos(delta) + Math.cos(phi1) * Math.sin(delta) * Math.cos(theta));
  const lambda2 = rad(from.lon) + Math.atan2(Math.sin(theta) * Math.sin(delta) * Math.cos(phi1), Math.cos(delta) - Math.sin(phi1) * Math.sin(phi2));
  return { lat: deg(phi2), lon: deg(lambda2) };
}

/** Signed shortest rotation (−180…180) from one heading to another. */
export const angleDiff = (from: number, to: number) => ((to - from + 540) % 360) - 180;

/** Moves a point along a route polyline by a given distance per call. */
export class PolylineMover {
  position: LatLng;
  heading = 0;
  private readonly cumulative: number[] = [0];
  private travelled = 0;
  private segment = 0;

  constructor(private readonly points: [number, number][]) {
    for (let i = 1; i < points.length; i++) {
      this.cumulative.push((this.cumulative[i - 1] ?? 0) + haversineM(toLatLng(points[i - 1]!), toLatLng(points[i]!)));
    }
    this.position = toLatLng(points[0] ?? [0, 0]);
    this.update();
  }

  get totalM() {
    return this.cumulative[this.cumulative.length - 1] ?? 0;
  }
  get remainingM() {
    return Math.max(0, this.totalM - this.travelled);
  }
  get done() {
    return this.travelled >= this.totalM;
  }

  advance(distanceM: number) {
    this.travelled = Math.min(this.totalM, this.travelled + distanceM);
    this.update();
  }

  private update() {
    const last = this.points.length - 1;
    if (last < 1) return;
    while (this.segment < last - 1 && (this.cumulative[this.segment + 1] ?? 0) < this.travelled) this.segment++;
    const start = this.points[this.segment]!;
    const end = this.points[this.segment + 1]!;
    const length = (this.cumulative[this.segment + 1] ?? 0) - (this.cumulative[this.segment] ?? 0);
    const t = length > 0 ? Math.min(1, (this.travelled - (this.cumulative[this.segment] ?? 0)) / length) : 1;
    this.position = { lat: start[0] + (end[0] - start[0]) * t, lon: start[1] + (end[1] - start[1]) * t };
    if (length > 0) this.heading = bearingDeg(toLatLng(start), toLatLng(end));
  }
}

const toLatLng = ([lat, lon]: [number, number]): LatLng => ({ lat, lon });
