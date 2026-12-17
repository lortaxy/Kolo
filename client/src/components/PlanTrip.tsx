import type { Ride } from '../hooks/useRide';
import type { Place, SavedPlaces, ViewId } from '../types';
import { Icon } from './Icon';

interface Props {
  ride: Ride;
  saved: SavedPlaces;
  recents: Place[];
  onNavigate: (view: ViewId) => void;
}

export function PlanTrip({ ride, saved, recents, onNavigate }: Props) {
  const savedEntries = [
    { key: 'home' as const, label: 'Home', icon: 'home' as const },
    { key: 'work' as const, label: 'Work', icon: 'work' as const },
  ];

  return (
    <div className="stack">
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
