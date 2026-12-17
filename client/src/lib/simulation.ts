import type { CategoryId, Driver, LatLng } from '../types';
import { angleDiff, bearingDeg, haversineM, offsetPoint } from './geo';

/** Demo drivers wander within this radius of where they were spawned. */
const ROAMING_RADIUS_M = 1600;
/** Rough city driving speed used for pre-booking ETAs. */
const ESTIMATE_SPEED_MPS = 8;
const DETOUR_FACTOR = 1.35;

export interface SimDriver extends Driver {
  baseHeading: number;
  targetHeading: number;
  speed: number;
  turnIn: number;
}

/**
 * Moves demo drivers in grid-like patterns (headings change in 90° steps, like city blocks).
 * Movement is NOT snapped to real road geometry.
 */
export class DriverSimulation {
  drivers: SimDriver[];

  constructor(
    drivers: Driver[],
    readonly center: LatLng,
  ) {
    this.drivers = drivers.map((d) => ({
      ...d,
      baseHeading: d.heading,
      targetHeading: d.heading,
      speed: 4 + Math.random() * 3,
      turnIn: 3 + Math.random() * 10,
    }));
  }

  step(dtSec: number) {
    for (const d of this.drivers) {
      d.turnIn -= dtSec;
      if (haversineM(d, this.center) > ROAMING_RADIUS_M) {
        d.targetHeading = bearingDeg(d, this.center);
        d.turnIn = 8;
      } else if (d.turnIn <= 0) {
        d.targetHeading = (d.baseHeading + 90 * Math.floor(Math.random() * 4)) % 360;
        d.turnIn = 6 + Math.random() * 10;
      }
      const maxTurn = 140 * dtSec;
      d.heading = (d.heading + Math.max(-maxTurn, Math.min(maxTurn, angleDiff(d.heading, d.targetHeading))) + 360) % 360;
      Object.assign(d, offsetPoint(d, d.heading, d.speed * dtSec));
    }
  }

  nearest(category: CategoryId, to: LatLng): SimDriver | undefined {
    return this.drivers
      .filter((d) => d.category === category)
      .sort((a, b) => haversineM(a, to) - haversineM(b, to))[0];
  }

  take(id: string): SimDriver | undefined {
    const index = this.drivers.findIndex((d) => d.id === id);
    return index >= 0 ? this.drivers.splice(index, 1)[0] : undefined;
  }
}

export const etaMinutes = (from: LatLng, to: LatLng) =>
  Math.max(1, Math.round((haversineM(from, to) * DETOUR_FACTOR) / ESTIMATE_SPEED_MPS / 60));

export function computeEtas(sim: DriverSimulation, pickup: LatLng): Partial<Record<CategoryId, number>> {
  const etas: Partial<Record<CategoryId, number>> = {};
  for (const d of sim.drivers) {
    const eta = etaMinutes(d, pickup);
    if (etas[d.category] === undefined || eta < etas[d.category]!) etas[d.category] = eta;
  }
  return etas;
}
