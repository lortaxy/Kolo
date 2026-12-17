import type { GeoState } from '../hooks/useGeolocation';
import type { Ride } from '../hooks/useRide';
import type { Place, SavedPlaces, ViewId } from '../types';
import { Icon } from './Icon';
import { SearchBox } from './SearchBox';

interface Props {
  ride: Ride;
  geo: GeoState;
  demoLocation: boolean;
  onUseDemoLocation: () => void;
  saved: SavedPlaces;
  recents: Place[];
  onNavigate: (view: ViewId) => void;
}

function LocationGate({ geo, onUseDemoLocation }: Pick<Props, 'geo' | 'onUseDemoLocation'>) {
  const copy = {
    idle: ['Find rides near you', 'Kolo uses your device location to set your pickup and show nearby drivers. It is only used while the app is open.'],
    requesting: ['Waiting for permission…', 'Choose “Allow” in your browser’s location prompt.'],
    denied: ['Location is blocked', 'Enable location for this site in your browser settings, then try again. You can also explore with a demo location.'],
    unavailable: ['Can’t find your location', 'Your device didn’t return a position. Check that GPS is on, or explore with a demo location.'],
    granted: ['', ''],
  }[geo.status];

  return (
    <section className="card gate">
      <h2>{copy[0]}</h2>
      <p>{copy[1]}</p>
      <div className="row">
        <button className="btn primary" onClick={geo.request} disabled={geo.status === 'requesting'}>
          <Icon name="locate" size={18} /> {geo.status === 'denied' || geo.status === 'unavailable' ? 'Try again' : 'Use my location'}
        </button>
        <button className="btn ghost" onClick={onUseDemoLocation}>
          Use demo location
        </button>
      </div>
    </section>
  );
}

export function PlanTrip({ ride, geo, demoLocation, onUseDemoLocation, saved, recents, onNavigate }: Props) {
  const showGate = geo.status !== 'granted' && !demoLocation;
  const savedEntries = [
    { key: 'home' as const, label: 'Home', icon: 'home' as const },
    { key: 'work' as const, label: 'Work', icon: 'work' as const },
  ];

  return (
    <div className="stack">
      {showGate && <LocationGate geo={geo} onUseDemoLocation={onUseDemoLocation} />}

      <section className="pickup" aria-label="Pickup">
        <span className="pickup-dot" />
        <div className="pickup-text">
          <SearchBox
            label="Pickup"
            placeholder="Pickup address"
            near={ride.pickup}
            initialValue={ride.pickup.label}
            onSelect={ride.setPickup}
          />
        </div>
        <div className="pickup-actions">
          <button className={`chip ${ride.pickingPickup ? 'on' : ''}`} onClick={() => ride.setPickingPickup(!ride.pickingPickup)}>
            {ride.pickingPickup ? 'Tap the map…' : 'Set on map'}
          </button>
          {ride.manualPickup && (
            <button className="chip" onClick={ride.useCurrentLocation}>
              <Icon name="locate" size={14} /> Current
            </button>
          )}
        </div>
      </section>

      <SearchBox label="Destination" placeholder="Where to?" near={ride.pickup} onSelect={ride.setDestination} />

      <div className="chips" aria-label="Saved places">
        {savedEntries.map(({ key, label, icon }) => (
          <button key={key} className="chip big" onClick={() => (saved[key] ? ride.setDestination(saved[key]!) : onNavigate('places'))}>
            <Icon name={icon} size={16} /> {saved[key] ? label : `Add ${label.toLowerCase()}`}
          </button>
        ))}
      </div>

      <section aria-label="Recent destinations">
        <h3 className="section-title">Recent</h3>
        {recents.length === 0 ? (
          <p className="empty">Places you book rides to will show up here for one-tap rebooking.</p>
        ) : (
          <ul className="list">
            {recents.map((place) => (
              <li key={place.id}>
                <button className="list-item" onClick={() => ride.setDestination(place)}>
                  <span className="list-icon"><Icon name="clock" size={18} /></span>
                  <span className="grow">
                    <strong>{place.label}</strong>
                    {place.sublabel && <small>{place.sublabel}</small>}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      {ride.simError && (
        <p className="notice error" role="alert">
          Nearby drivers couldn’t load: {ride.simError}{' '}
          <button className="link" onClick={ride.retrySim}>Retry</button>
        </p>
      )}
    </div>
  );
}
