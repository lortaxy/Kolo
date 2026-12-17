import { Icon, type IconName } from '../components/Icon';
import { SearchBox } from '../components/SearchBox';
import type { LatLng, Place, SavedPlaces } from '../types';

interface Props {
  saved: SavedPlaces;
  setSaved: (next: SavedPlaces) => void;
  recents: Place[];
  clearRecents: () => void;
  near: LatLng | null;
}

const SLOTS: { key: keyof SavedPlaces; label: string; icon: IconName }[] = [
  { key: 'home', label: 'Home', icon: 'home' },
  { key: 'work', label: 'Work', icon: 'work' },
];

export function PlacesView({ saved, setSaved, recents, clearRecents, near }: Props) {
  return (
    <div className="stack">
      <h2>Saved places</h2>
      {SLOTS.map(({ key, label, icon }) => (
        <section key={key} className="card place-slot">
          <div className="row between">
            <strong><Icon name={icon} size={18} /> {label}</strong>
            {saved[key] && (
              <button className="link" onClick={() => setSaved({ ...saved, [key]: undefined })}>Remove</button>
            )}
          </div>
          {saved[key] ? (
            <p>{saved[key]!.label}<small>{saved[key]!.sublabel}</small></p>
          ) : (
            <SearchBox label={`Search for ${label.toLowerCase()} address`} placeholder={`Add your ${label.toLowerCase()} address`} near={near} onSelect={(place) => setSaved({ ...saved, [key]: place })} />
          )}
        </section>
      ))}

      <div className="row between">
        <h3 className="section-title">Recent destinations</h3>
        {recents.length > 0 && <button className="link" onClick={clearRecents}>Clear</button>}
      </div>
      {recents.length === 0 ? (
        <p className="empty">Nothing here yet. Destinations from booked rides are kept on this device.</p>
      ) : (
        <ul className="list">
          {recents.map((p) => (
            <li key={p.id} className="list-item static">
              <span className="list-icon"><Icon name="clock" size={18} /></span>
              <span className="grow"><strong>{p.label}</strong><small>{p.sublabel}</small></span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
