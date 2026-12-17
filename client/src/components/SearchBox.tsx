import { useEffect, useId, useState } from 'react';
import { useDebounced } from '../hooks/useDebounced';
import { searchPlaces } from '../services/api';
import type { LatLng, Place } from '../types';
import { Icon } from './Icon';

interface Props {
  label: string;
  placeholder: string;
  near: LatLng | null;
  onSelect: (place: Place) => void;
  autoFocus?: boolean;
  initialValue?: string;
  value?: string;
  onValueChange?: (value: string) => void;
  onFocus?: () => boolean;
}

type State = { status: 'idle' | 'loading' | 'done' | 'error'; places: Place[]; error?: string };

/** Destination search with debounced autocomplete and keyboard navigation. */
export function SearchBox({ label, placeholder, near, onSelect, autoFocus, initialValue = '', value, onValueChange, onFocus }: Props) {
  const [internalQuery, setInternalQuery] = useState(initialValue);
  const query = value ?? internalQuery;
  const setQuery = (next: string) => value === undefined ? setInternalQuery(next) : onValueChange?.(next);
  const [state, setState] = useState<State>({ status: 'idle', places: [] });
  const [active, setActive] = useState(0);
  const debounced = useDebounced(query.trim(), 350);
  const listId = useId();

  useEffect(() => {
    if (value === undefined) setInternalQuery(initialValue);
  }, [initialValue, value]);

  useEffect(() => {
    if (debounced.length < 2 || debounced === initialValue.trim()) {
      setState({ status: 'idle', places: [] });
      return;
    }
    const controller = new AbortController();
    setState((s) => ({ ...s, status: 'loading' }));
    searchPlaces(debounced, near, controller.signal)
      .then((places) => {
        setState({ status: 'done', places });
        setActive(0);
      })
      .catch((e: Error) => {
        if (!controller.signal.aborted) setState({ status: 'error', places: [], error: e.message });
      });
    return () => controller.abort();
    // `near` is only a bias; re-running on every GPS tick would spam the geocoder.
  }, [debounced, initialValue]);

  const choose = (place: Place) => {
    setQuery(value === undefined ? '' : place.label);
    setState({ status: 'idle', places: [] });
    onSelect(place);
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    const count = state.places.length;
    if (e.key === 'ArrowDown' && count) setActive((a) => (a + 1) % count), e.preventDefault();
    if (e.key === 'ArrowUp' && count) setActive((a) => (a - 1 + count) % count), e.preventDefault();
    if (e.key === 'Enter' && state.places[active]) choose(state.places[active]!);
    if (e.key === 'Escape') setQuery('');
  };

  const showList = query.trim().length >= 2 && query.trim() !== initialValue.trim();

  return (
    <div className="search">
      <label className="search-field">
        <Icon name="search" size={18} />
        <input
          type="search"
          role="combobox"
          aria-label={label}
          aria-expanded={showList}
          aria-controls={listId}
          aria-autocomplete="list"
          placeholder={placeholder}
          value={query}
          autoFocus={autoFocus}
          autoComplete="off"
          onChange={(e) => setQuery(e.target.value)}
          onFocus={(e) => {
            if (onFocus && !onFocus()) e.currentTarget.blur();
          }}
          onKeyDown={onKeyDown}
        />
      </label>
      {showList && (
        <ul className="search-results" id={listId} role="listbox">
          {state.status === 'loading' && state.places.length === 0 && <li className="search-note">Searching…</li>}
          {state.status === 'error' && <li className="search-note error">{state.error}</li>}
          {state.status === 'done' && state.places.length === 0 && (
            <li className="search-note">No matches for “{debounced}”. Try a street, landmark or neighbourhood.</li>
          )}
          {state.places.map((place, i) => (
            <li key={place.id} role="option" aria-selected={i === active}>
              <button className={i === active ? 'active' : ''} onMouseEnter={() => setActive(i)} onClick={() => choose(place)}>
                <Icon name="pin" size={18} />
                <span>
                  <strong>{place.label}</strong>
                  {place.sublabel && <small>{place.sublabel}</small>}
                </span>
              </button>
            </li>
          ))}
          {state.places.some((p) => p.demo) && <li className="search-note">Offline demo list – the place search service is unreachable.</li>}
        </ul>
      )}
    </div>
  );
}
