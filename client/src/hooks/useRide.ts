import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { getQuote, getRoute, reverseGeocode } from '../services/api';
import type { CategoryId, LatLng, Place, Quote, RouteInfo } from '../types';
import type { GeoState } from './useGeolocation';
import { useBooking } from './useBooking';
import { useDriverSim } from './useDriverSim';
import type { Store } from '../store/AppStore';

export const DEMO_START: Place = { id: 'demo-start', label: 'Ban Jelačić Square', sublabel: 'Demo start point, Zagreb', lat: 45.8131, lon: 15.9775 };

type PlanState = 'idle' | 'loading' | 'ready' | 'error';

/** Owns the whole ride flow: pickup, destination, route, quote, nearby drivers and the booking. */
export function useRide(geo: GeoState, store: Pick<Store, 'notify' | 'addHistory' | 'addRecent'>) {
  const { notify, addHistory, addRecent } = store;

  const currentPlace = useMemo<Place>(
    () => (geo.position ? { id: 'current', label: 'Current location', ...geo.position } : DEMO_START),
    [geo.position],
  );
  const [manualPickup, setManualPickup] = useState<Place | null>(null);
  const [pickingPickup, setPickingPickup] = useState(false);
  const pickup = manualPickup ?? currentPlace;

  const [destination, setDestination] = useState<Place | null>(null);
  const [route, setRoute] = useState<RouteInfo | null>(null);
  const [quote, setQuote] = useState<Quote | null>(null);
  const [planState, setPlanState] = useState<PlanState>('idle');
  const [planError, setPlanError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [selected, setSelected] = useState<CategoryId>('city');

  const { sim, etas, error: simError, retry: retrySim } = useDriverSim(pickup);
  const { booking, trackerRef, book, cancel, dismiss } = useBooking({ sim, notify, addHistory });
  const bookingActive = useRef(false);
  bookingActive.current = booking !== null;

  const pickupKey = `${pickup.lat.toFixed(3)},${pickup.lon.toFixed(3)}`;
  useEffect(() => {
    if (bookingActive.current) return; // route is frozen while a ride is in progress
    if (!destination) {
      setRoute(null);
      setQuote(null);
      setPlanState('idle');
      return;
    }
    const controller = new AbortController();
    setPlanState('loading');
    setPlanError(null);
    (async () => {
      try {
        const nextRoute = await getRoute(pickup, destination, controller.signal);
        const nextQuote = await getQuote(nextRoute, controller.signal);
        setRoute(nextRoute);
        setQuote(nextQuote);
        setPlanState('ready');
      } catch (error) {
        if (controller.signal.aborted) return;
        setPlanError(error instanceof Error ? error.message : 'Could not plan this trip.');
        setPlanState('error');
      }
    })();
    return () => controller.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pickupKey, destination?.id, attempt]);

  const setPickupFromMap = useCallback(async (point: LatLng) => {
    const id = `pin-${point.lat.toFixed(5)},${point.lon.toFixed(5)}`;
    setManualPickup({ id, label: 'Locating address…', ...point });
    setPickingPickup(false);
    setManualPickup(await reverseGeocode(point));
  }, []);

  const setPickup = useCallback((place: Place) => {
    setManualPickup(place);
    setPickingPickup(false);
  }, []);

  const useCurrentLocation = useCallback(() => {
    setManualPickup(null);
    setPickingPickup(false);
    if (geo.status !== 'granted') geo.request();
  }, [geo]);

  const bookRide = useCallback(() => {
    const option = quote?.options.find((o) => o.id === selected);
    if (!option || !route || !destination || !quote) return;
    addRecent(destination);
    book({ pickup, destination, route, option, currency: quote.currency, category: selected });
  }, [quote, selected, route, destination, pickup, book, addRecent]);

  const finishBooking = useCallback(() => {
    dismiss();
    setDestination(null);
  }, [dismiss]);

  return {
    pickup, manualPickup, pickingPickup, setPickingPickup, setPickup, setPickupFromMap, useCurrentLocation,
    destination, setDestination, route, quote, planState, planError, retryPlan: () => setAttempt((n) => n + 1),
    selected, setSelected, etas, sim, simError, retrySim,
    booking, trackerRef, bookRide, cancelBooking: cancel, finishBooking,
  };
}

export type Ride = ReturnType<typeof useRide>;
