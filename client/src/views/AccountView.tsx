import { useEffect, useState } from 'react';
import { getHealth } from '../services/api';
import type { Store } from '../store/AppStore';
import type { ApiHealth, ThemePref } from '../types';

const THEMES: { id: ThemePref; label: string }[] = [
  { id: 'system', label: 'System' },
  { id: 'light', label: 'Light' },
  { id: 'dark', label: 'Dark' },
];

export function AccountView({ store, gpsStatus }: { store: Store; gpsStatus: string }) {
  const { profile, setProfile, settings, setSettings, resetAll } = store;
  const [health, setHealth] = useState<ApiHealth | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  useEffect(() => {
    getHealth().then(setHealth);
  }, []);

  return (
    <div className="stack">
      <h2>Account</h2>

      <section className="card stack tight">
        <label className="field">Name
          <input value={profile.name} maxLength={40} onChange={(e) => setProfile({ ...profile, name: e.target.value })} />
        </label>
        <label className="field">Email
          <input type="email" value={profile.email} placeholder="you@example.com" onChange={(e) => setProfile({ ...profile, email: e.target.value })} />
        </label>
        <div className="row between"><span>Payment</span><span className="tag">Demo card •••• 4242</span></div>
      </section>

      <section className="card stack tight">
        <h3 className="section-title">Settings</h3>
        <div role="radiogroup" aria-label="Theme" className="segmented">
          {THEMES.map((t) => (
            <button key={t.id} role="radio" aria-checked={settings.theme === t.id} onClick={() => setSettings({ ...settings, theme: t.id })}>
              {t.label}
            </button>
          ))}
        </div>
        <label className="row between switch-row">
          <span>Follow my GPS live<small>Updates your pickup after you choose Current</small></span>
          <input type="checkbox" role="switch" checked={settings.liveTracking} onChange={(e) => setSettings({ ...settings, liveTracking: e.target.checked })} />
        </label>
        <div className="row between"><span>Location access</span><span className="tag">{gpsStatus}</span></div>
      </section>

      <section className="card stack tight">
        <h3 className="section-title">What’s real in this demo</h3>
        {health === null && <div className="skeleton" style={{ height: 80 }} />}
        {health && (
          <>
            <p className="fine strong">Real</p>
            <ul className="bullets">{health.real.map((r) => <li key={r}>{r}</li>)}</ul>
            <p className="fine strong">Simulated</p>
            <ul className="bullets">{health.simulated.map((r) => <li key={r}>{r}</li>)}</ul>
          </>
        )}
      </section>

      {confirmReset ? (
        <div className="row">
          <button className="btn danger" onClick={() => { resetAll(); setConfirmReset(false); }}>Yes, erase demo data</button>
          <button className="btn ghost" onClick={() => setConfirmReset(false)}>Keep it</button>
        </div>
      ) : (
        <button className="btn ghost" onClick={() => setConfirmReset(true)}>Reset demo data</button>
      )}
    </div>
  );
}
