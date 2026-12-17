import { useCallback, useEffect, useState } from 'react';
import type { LatLng } from '../types';

export type GeoStatus = 'idle' | 'requesting' | 'granted' | 'denied' | 'unavailable';

export interface GeoState {
  status: GeoStatus;
  position: LatLng | null;
  accuracyM: number | null;
  request: () => void;
}

/**
 * Device GPS. Never prompts on its own: call `request()` from a user action.
 * If permission was already granted earlier, it resumes silently.
 * With `track` enabled, follows the device using watchPosition.
 */
export function useGeolocation(track: boolean): GeoState {
  const [status, setStatus] = useState<GeoStatus>(() => ('geolocation' in navigator ? 'idle' : 'unavailable'));
  const [position, setPosition] = useState<LatLng | null>(null);
  const [accuracyM, setAccuracyM] = useState<number | null>(null);

  const onSuccess = useCallback((p: GeolocationPosition) => {
    setPosition({ lat: p.coords.latitude, lon: p.coords.longitude });
    setAccuracyM(p.coords.accuracy);
    setStatus('granted');
  }, []);

  const onError = useCallback((error: GeolocationPositionError) => {
    setStatus(error.code === error.PERMISSION_DENIED ? 'denied' : 'unavailable');
  }, []);

  const request = useCallback(() => {
    if (!('geolocation' in navigator)) return setStatus('unavailable');
    setStatus('requesting');
    navigator.geolocation.getCurrentPosition(onSuccess, onError, { enableHighAccuracy: true, timeout: 12_000, maximumAge: 10_000 });
  }, [onSuccess, onError]);

  useEffect(() => {
    navigator.permissions
      ?.query({ name: 'geolocation' })
      .then((result) => {
        if (result.state === 'granted') request();
        else if (result.state === 'denied') setStatus('denied');
      })
      .catch(() => undefined);
  }, [request]);

  useEffect(() => {
    if (!track || status !== 'granted') return;
    const id = navigator.geolocation.watchPosition(onSuccess, onError, { enableHighAccuracy: true, maximumAge: 5000 });
    return () => navigator.geolocation.clearWatch(id);
  }, [track, status, onSuccess, onError]);

  return { status, position, accuracyM, request };
}
