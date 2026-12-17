import { formatCountdown, formatDistance, formatMoney } from '../lib/format';
import type { Ride } from '../hooks/useRide';
import type { BookingStatus } from '../types';
import { CarBadge } from './CarBadge';
import { Icon } from './Icon';

const STEPS: { status: BookingStatus; label: string }[] = [
  { status: 'searching', label: 'Finding driver' },
  { status: 'en_route', label: 'On the way' },
  { status: 'arrived', label: 'Arrived' },
  { status: 'in_trip', label: 'In trip' },
];

const HEADLINES: Record<BookingStatus, string> = {
  searching: 'Finding your driver…',
  en_route: 'Your driver is on the way',
  arrived: 'Your driver has arrived',
  in_trip: 'Heading to your destination',
  completed: 'You’ve arrived',
  cancelled: 'Booking cancelled',
};

export function TripCard({ ride }: { ride: Ride }) {
  const { booking } = ride;
  if (!booking) return null;
  const { status, driver, option, currency } = booking;
  const stepIndex = STEPS.findIndex((s) => s.status === status);
  const finished = status === 'completed' || status === 'cancelled';
  const canCancel = status === 'searching' || status === 'en_route' || status === 'arrived';

  return (
    <div className="stack" aria-live="polite">
      <header className="trip-head">
        <h2>{HEADLINES[status]}</h2>
        {booking.etaS !== null && (status === 'en_route' || status === 'in_trip') && (
          <span className="eta">{formatCountdown(booking.etaS)}</span>
        )}
      </header>

      {!finished && (
        <ol className="steps" aria-label="Booking status">
          {STEPS.map((step, i) => (
            <li key={step.status} className={i < stepIndex ? 'done' : i === stepIndex ? 'current' : ''} aria-current={i === stepIndex ? 'step' : undefined}>
              <span />
              {step.label}
            </li>
          ))}
        </ol>
      )}

      {status !== 'searching' && status !== 'cancelled' && (
        <section className="card driver">
          <span className="avatar">{driver.name[0]}</span>
          <div className="grow">
            <strong>{driver.name}</strong>
            <small><Icon name="star" size={12} filled /> {driver.rating.toFixed(2)} · {driver.trips.toLocaleString()} trips</small>
          </div>
          <div className="driver-car">
            <CarBadge category={driver.category} width={16} />
            <strong>{driver.plate}</strong>
            <small>{driver.vehicle}</small>
          </div>
        </section>
      )}

      {status === 'searching' && <div className="skeleton" style={{ height: 72 }} aria-hidden="true" />}

      <section className="trip-route">
        <div><span className="dot from" /><span>{booking.pickup.label}</span></div>
        <div><span className="dot to" /><span>{booking.destination.label}</span></div>
      </section>

      {status === 'completed' && (
        <section className="card receipt">
          <div className="receipt-total">
            <span>Demo fare · nothing charged</span>
            <strong>{formatMoney(option.total, currency)}</strong>
          </div>
          <small>{option.name} · {formatDistance(booking.route.distanceM)} with {driver.name}</small>
        </section>
      )}
      {status === 'cancelled' && <p className="empty">No charge was made. Book again whenever you’re ready.</p>}

      {canCancel && <button className="btn danger wide" onClick={ride.cancelBooking}>Cancel booking</button>}
      {finished && <button className="btn primary wide" onClick={ride.finishBooking}>{status === 'completed' ? 'Done' : 'Back to map'}</button>}
      <p className="fine">Simulated driver and trip. The car moves faster than real traffic so you can see the whole ride.</p>
    </div>
  );
}
