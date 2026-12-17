import { useCallback, useEffect, useRef, useState } from 'react';
import { getQuote, getRoute, reverseGeocode } from '../services/api';
import type { CategoryId, LatLng, Place, Quote, RouteInfo } from '../types';
import type { GeoState } from './useGeolocation';
import { useBooking } from './useBooking';
import { useDriverSim } from './useDriverSim';
import type { Store } from '../store/AppStore';

type PlanState = 'idle' | 'loading' | 'ready' | 'error';

/** Owns the whole ride flow: pickup, destination, route, quote, nearby drivers and the booking. */
export function useRide(geo: GeoState, store: Pick<Store, 'notify' | 'addHistory' | 'addRecent'>) {
  const { notify, addHistory, addRecent } = store;

  const [pickup, setPickup] = useState<Place | null>(null);
  const [pickupInput, setPickupInput] = useState('');
  const [destinationInput, setDestinationInput] = useState('');
  const [pickingPickup, setPickingPickup] = useState(false);
  const [destination, setDestination] = useState<Place | null>(null);
  const [followCurrentLocation, setFollowCurrentLocation] = useState(false);
  const pendingCurrentLocation = useRef(false);
  const pickupSelectionId = useRef(0);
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

  const pickupKey = pickup ? `${pickup.lat},${pickup.lon}` : '';
  useEffect(() => {
    if (bookingActive.current) return; // route is frozen while a ride is in progress
    if (!pickup || !destination) {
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

  useEffect(() => {
    if (pendingCurrentLocation.current && geo.position) {
      pendingCurrentLocation.current = false;
      setFollowCurrentLocation(true);
      setPickup({ id: 'current', label: 'Current location', ...geo.position });
      setPickupInput('Current location');
      setDestination(null);
      setDestinationInput('');
    } else if (pendingCurrentLocation.current && ['denied', 'unavailable'].includes(geo.status)) {
      pendingCurrentLocation.current = false;
      notify('Current location unavailable', 'Enter your pickup address or allow location access and try again.', 'warning');
    }
  }, [geo.position, geo.status, notify]);

  useEffect(() => {
    if (!followCurrentLocation || !geo.position) return;
    setPickup({ id: 'current', label: 'Current location', ...geo.position });
  }, [followCurrentLocation, geo.position]);

  const setPickupFromMap = useCallback(async (point: LatLng) => {
    const selectionId = ++pickupSelectionId.current;
    pendingCurrentLocation.current = false;
    const id = `pin-${point.lat.toFixed(5)},${point.lon.toFixed(5)}`;
    setFollowCurrentLocation(false);
    setPickup({ id, label: 'Locating address…', ...point });
    setPickupInput('Locating address…');
    setDestination(null);
    setDestinationInput('');
    setPickingPickup(false);
    const place = await reverseGeocode(point);
    if (selectionId !== pickupSelectionId.current) return;
    setPickup(place);
    setPickupInput(place.label);
  }, []);

  const selectPickup = useCallback((place: Place) => {
    pickupSelectionId.current += 1;
    pendingCurrentLocation.current = false;
    setFollowCurrentLocation(false);
    setPickup(place);
    setPickupInput(place.label);
    setDestination(null);
    setDestinationInput('');
    setPickingPickup(false);
  }, []);

  const useCurrentLocation = useCallback(() => {
    pickupSelectionId.current += 1;
    pendingCurrentLocation.current = false;
    setPickingPickup(false);
    if (geo.position) {
      setFollowCurrentLocation(true);
      setPickup({ id: 'current', label: 'Current location', ...geo.position });
      setPickupInput('Current location');
      setDestination(null);
      setDestinationInput('');
    } else {
      pendingCurrentLocation.current = true;
      geo.request();
    }
  }, [geo.position, geo.request]);

  const updatePickupInput = useCallback((value: string) => {
    pickupSelectionId.current += 1;
    pendingCurrentLocation.current = false;
    setPickupInput(value);
    setFollowCurrentLocation(false);
    if (pickup && value.trim() !== pickup.label) {
      setPickup(null);
      setDestination(null);
      setDestinationInput('');
    }
  }, [pickup]);

  const updateDestinationInput = useCallback((value: string) => {
    setDestinationInput(value);
    if (destination && value.trim() !== destination.label) setDestination(null);
  }, [destination]);

  const selectDestination = useCallback((place: Place | null) => {
    if (!place) {
      setDestination(null);
      setDestinationInput('');
      return;
    }
    if (!pickup) {
      notify('Pickup required', 'Enter or select your pickup location before choosing a destination.', 'warning');
      return;
    }
    setDestination(place);
    setDestinationInput(place.label);
  }, [pickup, notify]);

  const bookRide = useCallback(() => {
    const option = quote?.options.find((o) => o.id === selected);
    if (!option || !route || !pickup || !destination || !quote) return;
    addRecent(destination);
    book({ pickup, destination, route, option, currency: quote.currency, category: selected });
  }, [quote, selected, route, pickup, destination, book, addRecent]);

  const finishBooking = useCallback(() => {
    dismiss();
    setDestination(null);
    setDestinationInput('');
  }, [dismiss]);

  return {
    pickup, pickupInput, updatePickupInput, pickingPickup, setPickingPickup, setPickup: selectPickup, setPickupFromMap, useCurrentLocation,
    destination, destinationInput, updateDestinationInput, setDestination: selectDestination, route, quote, planState, planError, retryPlan: () => setAttempt((n) => n + 1),
    selected, setSelected, etas, sim, simError, retrySim,
    booking, trackerRef, bookRide, cancelBooking: cancel, finishBooking,
  };
}

export type Ride = ReturnType<typeof useRide>;
