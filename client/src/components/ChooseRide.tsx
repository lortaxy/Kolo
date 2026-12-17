import { useState } from 'react';
import { formatDistance, formatDuration, formatMoney } from '../lib/format';
import type { Ride } from '../hooks/useRide';
import { CarBadge } from './CarBadge';

export function ChooseRide({ ride }: { ride: Ride }) {
  const { route, quote, planState, planError, selected, etas, destination, pickup } = ride;
  const [showFare, setShowFare] = useState(false);

  if (planState === 'error') {
    return (
      <div className="stack">
        <p className="notice error" role="alert">{planError}</p>
        <div className="row">
          <button className="btn primary" onClick={ride.retryPlan}>Try again</button>
          <button className="btn ghost" onClick={() => ride.setDestination(null)}>Change destination</button>
        </div>
      </div>
    );
  }

  if (!route || !quote || planState === 'loading') {
    return (
      <div className="stack" aria-busy="true" aria-label="Planning your trip">
        <div className="skeleton" style={{ height: 52 }} />
        {[0, 1, 2].map((i) => <div key={i} className="skeleton" style={{ height: 68 }} />)}
      </div>
    );
  }

  const option = quote.options.find((o) => o.id === selected)!;
  const hasDriver = etas[selected] !== undefined;

  return (
    <div className="stack">
      <section className="trip-summary">
        <div className="grow">
          <small>{pickup?.label}</small>
          <strong>{destination?.label}</strong>
          <small>
            {formatDistance(route.distanceM)} · {formatDuration(route.durationS)}
            {route.source === 'estimate' && <span className="tag"> Estimated route</span>}
          </small>
        </div>
        <button className="chip" onClick={() => ride.setDestination(null)}>Change</button>
      </section>

      <div className="options" role="radiogroup" aria-label="Ride type">
        {quote.options.map((o) => {
          const eta = etas[o.id];
          return (
            <button
              key={o.id}
              role="radio"
              aria-checked={o.id === selected}
              className={`option ${o.id === selected ? 'selected' : ''}`}
              onClick={() => ride.setSelected(o.id)}
            >
              <span className="option-car"><CarBadge category={o.id} width={o.id === 'xl' ? 20 : 22} /></span>
              <span className="grow">
                <strong>{o.name} <small className="seats">· {o.seats} seats</small></strong>
                <small>{eta === undefined ? 'No drivers nearby' : `${eta} min away`} · {o.vehicle}</small>
              </span>
              <span className="price">{formatMoney(o.total, quote.currency)}</span>
            </button>
          );
        })}
      </div>

      <details className="fare" open={showFare} onToggle={(e) => setShowFare(e.currentTarget.open)}>
        <summary>Fare breakdown</summary>
        <dl>
          {option.lines.map((line) => (
            <div key={line.label}><dt>{line.label}</dt><dd>{formatMoney(line.amount, quote.currency)}</dd></div>
          ))}
          <div className="total"><dt>Total</dt><dd>{formatMoney(option.total, quote.currency)}</dd></div>
        </dl>
        <p className="fine">Demo pricing. No payment is taken.</p>
      </details>

      <button className="btn primary wide" onClick={ride.bookRide} disabled={!hasDriver}>
        {hasDriver ? `Book ${option.name} · ${formatMoney(option.total, quote.currency)}` : `No ${option.name} drivers nearby`}
      </button>
    </div>
  );
}
