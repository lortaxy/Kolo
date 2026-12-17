import { useCallback, useEffect, useRef, useState } from 'react';
import { PolylineMover } from '../lib/geo';
import type { DriverSimulation } from '../lib/simulation';
import { getRoute } from '../services/api';
import type { Booking, CategoryId, HistoryItem, Place, RideOption, RouteInfo } from '../types';
import { useRaf } from './useRaf';

// Demo speeds are faster than real life so a whole ride fits in a couple of minutes.
const APPROACH_SPEED_MPS = 25;
const TRIP_SPEED_MPS = 70;
const SEARCH_DELAY_MS = 2200;
const ARRIVED_PAUSE_MS = 4000;

type Notify = (title: string, body: string, kind?: 'info' | 'success' | 'warning') => void;

interface Options {
  sim: DriverSimulation | null;
  notify: Notify;
  addHistory: (item: HistoryItem) => void;
}

interface BookArgs {
  pickup: Place;
  destination: Place;
  route: RouteInfo;
  option: RideOption;
  currency: string;
  category: CategoryId;
}

/** Demo booking state machine: searching → en route → arrived → in trip → completed (or cancelled). */
export function useBooking({ sim, notify, addHistory }: Options) {
  const [booking, setBooking] = useState<Booking | null>(null);
  const bookingRef = useRef<Booking | null>(null);
  /** Read every frame by the map to draw the driver's car. */
  const trackerRef = useRef<PolylineMover | null>(null);
  const timers = useRef<number[]>([]);
  const lastUiUpdate = useRef(0);

  const patch = useCallback((changes: Partial<Booking>) => {
    if (!bookingRef.current) return;
    bookingRef.current = { ...bookingRef.current, ...changes };
    setBooking(bookingRef.current);
  }, []);

  const later = (fn: () => void, ms: number) => timers.current.push(window.setTimeout(fn, ms));
  const clearTimers = () => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
  };
  useEffect(() => clearTimers, []);

  const record = useCallback(
    (b: Booking, status: HistoryItem['status']) =>
      addHistory({
        id: b.id,
        at: Date.now(),
        from: b.pickup.label,
        to: b.destination.label,
        fare: status === 'completed' ? b.option.total : 0,
        currency: b.currency,
        category: b.option.id,
        status,
        distanceM: b.route.distanceM,
        driverName: b.driver.name,
      }),
    [addHistory],
  );

  const book = useCallback(
    (args: BookArgs) => {
      const driver = sim?.nearest(args.category, args.pickup);
      if (!sim || !driver) {
        notify('No drivers nearby', 'Try another ride type or move the pickup point.', 'warning');
        return;
      }
      sim.take(driver.id);

      const id = crypto.randomUUID();
      bookingRef.current = {
        id,
        status: 'searching',
        option: args.option,
        currency: args.currency,
        pickup: args.pickup,
        destination: args.destination,
        route: args.route,
        driver,
        approach: null,
        etaS: null,
      };
      setBooking(bookingRef.current);
      notify('Finding your driver', 'Matching you with a nearby demo driver…');

      later(async () => {
        if (bookingRef.current?.id !== id) return;
        const approach = await getRoute(driver, args.pickup).catch(() => null);
        if (bookingRef.current?.id !== id || bookingRef.current.status !== 'searching') return;
        const fallback: RouteInfo = {
          coords: [
            [driver.lat, driver.lon],
            [args.pickup.lat, args.pickup.lon],
          ],
          distanceM: 800,
          durationS: 120,
          source: 'estimate',
        };
        const path = approach ?? fallback;
        trackerRef.current = new PolylineMover(path.coords);
        patch({ status: 'en_route', approach: path, etaS: path.distanceM / APPROACH_SPEED_MPS });
        notify(`${driver.name} is on the way`, `${driver.vehicle} · ${driver.plate}`, 'success');
      }, SEARCH_DELAY_MS);
    },
    [sim, notify, patch],
  );

  const cancel = useCallback(() => {
    const current = bookingRef.current;
    if (!current || !['searching', 'en_route', 'arrived'].includes(current.status)) return;
    clearTimers();
    trackerRef.current = null;
    patch({ status: 'cancelled', etaS: null });
    record(current, 'cancelled');
    notify('Booking cancelled', 'No charge was made.');
  }, [patch, record, notify]);

  const dismiss = useCallback(() => {
    clearTimers();
    trackerRef.current = null;
    bookingRef.current = null;
    setBooking(null);
  }, []);

  const status = booking?.status;
  useRaf((dt) => {
    const tracker = trackerRef.current;
    const current = bookingRef.current;
    if (!tracker || !current || current.status === 'arrived') return;

    const speed = current.status === 'in_trip' ? TRIP_SPEED_MPS : APPROACH_SPEED_MPS;
    tracker.advance(speed * dt);

    const now = performance.now();
    if (now - lastUiUpdate.current > 500) {
      lastUiUpdate.current = now;
      patch({ etaS: tracker.remainingM / speed });
    }
    if (!tracker.done) return;

    if (current.status === 'en_route') {
      patch({ status: 'arrived', etaS: 0 });
      notify('Your driver has arrived', `Look for ${current.driver.vehicle}, plate ${current.driver.plate}.`, 'success');
      const id = current.id;
      later(() => {
        if (bookingRef.current?.id !== id || bookingRef.current.status !== 'arrived') return;
        trackerRef.current = new PolylineMover(current.route.coords);
        patch({ status: 'in_trip', etaS: current.route.distanceM / TRIP_SPEED_MPS });
        notify('Trip started', `Heading to ${current.destination.label}.`);
      }, ARRIVED_PAUSE_MS);
    } else if (current.status === 'in_trip') {
      trackerRef.current = null;
      patch({ status: 'completed', etaS: 0 });
      record(current, 'completed');
      notify('You’ve arrived', `${current.destination.label} · demo fare, nothing charged.`, 'success');
    }
  }, status === 'en_route' || status === 'in_trip' || status === 'arrived');

  return { booking, trackerRef, book, cancel, dismiss };
}
