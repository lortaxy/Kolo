import { useLayoutEffect, useRef, useState } from 'react';
import { ChooseRide } from './components/ChooseRide';
import { Icon, type IconName } from './components/Icon';
import { Logo } from './components/Logo';
import { MapView } from './components/MapView';
import { PlanTrip } from './components/PlanTrip';
import { SearchBox } from './components/SearchBox';
import { Toasts } from './components/Toasts';
import { TripCard } from './components/TripCard';
import { useGeolocation } from './hooks/useGeolocation';
import { useRide } from './hooks/useRide';
import { StoreProvider, useStore } from './store/AppStore';
import type { ViewId } from './types';
import { AccountView } from './views/AccountView';
import { ActivityView } from './views/ActivityView';
import { AlertsView } from './views/AlertsView';
import { PlacesView } from './views/PlacesView';

const TABS: { id: ViewId; label: string; icon: IconName }[] = [
  { id: 'ride', label: 'Ride', icon: 'car' },
  { id: 'activity', label: 'Activity', icon: 'clock' },
  { id: 'places', label: 'Places', icon: 'pin' },
  { id: 'account', label: 'Account', icon: 'user' },
];

const DESKTOP_QUERY = '(min-width: 900px)';
const DESKTOP_PANEL_WIDTH = 408 + 16;

function Shell() {
  const store = useStore();
  const { settings, setSettings, resolvedTheme, notifications } = store;
  const geo = useGeolocation(settings.liveTracking);
  const ride = useRide(geo, store);
  const [view, setView] = useState<ViewId>('ride');

  // Keep map padding in sync with the floating panel / bottom sheet.
  const panelRef = useRef<HTMLElement>(null);
  const [inset, setInset] = useState({ left: 0, bottom: 0 });
  useLayoutEffect(() => {
    const panel = panelRef.current;
    if (!panel) return;
    const measure = () => {
      const desktop = matchMedia(DESKTOP_QUERY).matches;
      const sheetH = panel.offsetHeight;
      document.documentElement.style.setProperty('--sheet-h', `${desktop ? 0 : sheetH}px`);
      setInset((prev) => {
        const next = desktop ? { left: DESKTOP_PANEL_WIDTH, bottom: 0 } : { left: 0, bottom: sheetH };
        return prev.left === next.left && Math.abs(prev.bottom - next.bottom) < 24 ? prev : next;
      });
    };
    const observer = new ResizeObserver(measure);
    observer.observe(panel);
    window.addEventListener('resize', measure);
    measure();
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, []);

  const { booking } = ride;
  const trackedDriver = booking && ['en_route', 'arrived', 'in_trip'].includes(booking.status) ? booking.driver : null;
  const unread = notifications.filter((n) => !n.read).length;

  const gpsLabel = { idle: 'Not asked', requesting: 'Asking…', granted: 'Allowed', denied: 'Blocked', unavailable: 'Unavailable' }[geo.status];

  const rideContent = booking ? <TripCard ride={ride} /> : ride.pickup && ride.destination ? <ChooseRide ride={ride} /> : (
    <PlanTrip
      ride={ride}
      saved={store.saved}
      recents={store.recents}
      onNavigate={setView}
    />
  );

  return (
    <div className="app">
      <MapView
        pickup={ride.pickup}
        destination={ride.destination}
        route={ride.route}
        approach={booking?.approach ?? null}
        sim={ride.sim}
        category={booking ? null : ride.selected}
        tracker={ride.trackerRef}
        trackedDriver={trackedDriver}
        pickingPickup={ride.pickingPickup}
        lockPickup={booking !== null}
        inset={inset}
        onPick={ride.setPickupFromMap}
      />

      <button className="fab" onClick={ride.useCurrentLocation} aria-label="Use my current location as pickup">
        <Icon name="locate" />
      </button>
      <span className="demo-badge">Demo · simulated drivers</span>
      <Toasts />

      <aside className="panel" ref={panelRef}>
        <header className="panel-head">
          <Logo />
          <div className="row">
            <button className="icon-btn" onClick={() => setView('alerts')} aria-label={`Notifications${unread ? `, ${unread} unread` : ''}`}>
              <Icon name="bell" />
              {unread > 0 && <span className="badge-dot" />}
            </button>
            <button className="icon-btn" onClick={() => setSettings({ ...settings, theme: resolvedTheme === 'dark' ? 'light' : 'dark' })} aria-label={`Switch to ${resolvedTheme === 'dark' ? 'light' : 'dark'} mode`}>
              <Icon name={resolvedTheme === 'dark' ? 'sun' : 'moon'} />
            </button>
          </div>
        </header>

        <main className="panel-body">
          {view === 'ride' && (
            <div className="stack">
              {!booking && (
                <>
                  <section className="pickup" aria-label="Pickup">
                    <span className="pickup-dot" />
                    <div className="pickup-text">
                      <SearchBox
                        label="Pickup"
                        placeholder="Pickup address"
                        near={null}
                        initialValue={ride.pickup?.label ?? ''}
                        value={ride.pickupInput}
                        onValueChange={ride.updatePickupInput}
                        onSelect={ride.setPickup}
                        onFocus={() => {
                          ride.setPickingPickup(false);
                          return true;
                        }}
                      />
                    </div>
                    <div className="pickup-actions">
                      <button className={`chip ${ride.pickingPickup ? 'on' : ''}`} onClick={() => ride.setPickingPickup(!ride.pickingPickup)}>
                        {ride.pickingPickup ? 'Tap the map…' : 'Set on map'}
                      </button>
                      <button className="chip" onClick={ride.useCurrentLocation}>
                        <Icon name="locate" size={14} /> Current
                      </button>
                    </div>
                  </section>
                  <SearchBox
                    label="Destination"
                    placeholder="Where to?"
                    near={ride.pickup}
                    initialValue={ride.destination?.label ?? ''}
                    value={ride.destinationInput}
                    onValueChange={ride.updateDestinationInput}
                    onSelect={ride.setDestination}
                    onFocus={() => {
                      if (ride.pickup) return true;
                      store.notify('Pickup required', 'Enter or select your pickup location before choosing a destination.', 'warning');
                      return false;
                    }}
                  />
                </>
              )}
              {rideContent}
            </div>
          )}
          {view === 'activity' && <ActivityView history={store.history} onBook={() => setView('ride')} />}
          {view === 'places' && <PlacesView saved={store.saved} setSaved={store.setSaved} recents={store.recents} clearRecents={store.clearRecents} near={ride.pickup} />}
          {view === 'account' && <AccountView store={store} gpsStatus={gpsLabel} />}
          {view === 'alerts' && <AlertsView notifications={notifications} markAllRead={store.markAllRead} clear={store.clearNotifications} />}
        </main>

        <nav className="tabs" aria-label="Primary">
          {TABS.map((tab) => (
            <button key={tab.id} className={view === tab.id ? 'on' : ''} aria-current={view === tab.id ? 'page' : undefined} onClick={() => setView(tab.id)}>
              <Icon name={tab.icon} size={22} />
              {tab.label}
            </button>
          ))}
        </nav>
      </aside>
    </div>
  );
}

export default function App() {
  return (
    <StoreProvider>
      <Shell />
    </StoreProvider>
  );
}
