import { useEffect, useRef, useState } from 'react';
import { haversineM } from '../lib/geo';
import { computeEtas, DriverSimulation } from '../lib/simulation';
import { getDrivers } from '../services/api';
import type { CategoryId, LatLng } from '../types';
import { useRaf } from './useRaf';

/** Spawns demo drivers around the pickup point and keeps them moving. Re-seeds if the pickup moves far away. */
export function useDriverSim(pickup: LatLng | null) {
  const simRef = useRef<DriverSimulation | null>(null);
  const pickupRef = useRef(pickup);
  pickupRef.current = pickup;

  const [sim, setSim] = useState<DriverSimulation | null>(null);
  const [etas, setEtas] = useState<Partial<Record<CategoryId, number>>>({});
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!pickup) {
      simRef.current = null;
      setSim(null);
      setEtas({});
      setError(null);
      return;
    }
    const current = simRef.current;
    if (current && haversineM(current.center, pickup) < 500) return;

    const controller = new AbortController();
    setError(null);
    getDrivers(pickup, controller.signal)
      .then((drivers) => {
        const next = new DriverSimulation(drivers, pickup);
        simRef.current = next;
        setSim(next);
        setEtas(computeEtas(next, pickup));
      })
      .catch((e: Error) => {
        if (!controller.signal.aborted) setError(e.message);
      });
    return () => controller.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pickup?.lat, pickup?.lon, attempt]);

  useRaf((dt) => simRef.current?.step(dt));

  useEffect(() => {
    const id = setInterval(() => {
      if (simRef.current && pickupRef.current) setEtas(computeEtas(simRef.current, pickupRef.current));
    }, 2000);
    return () => clearInterval(id);
  }, []);

  return { sim, etas, error, retry: () => setAttempt((n) => n + 1) };
}
