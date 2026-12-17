import { CarBadge } from '../components/CarBadge';
import { formatDate, formatDistance, formatMoney } from '../lib/format';
import type { HistoryItem } from '../types';

export function ActivityView({ history, onBook }: { history: HistoryItem[]; onBook: () => void }) {
  return (
    <div className="stack">
      <h2>Ride history</h2>
      {history.length === 0 ? (
        <div className="empty-state">
          <p>No rides yet. Your completed and cancelled demo rides will appear here.</p>
          <button className="btn primary" onClick={onBook}>Book your first ride</button>
        </div>
      ) : (
        <ul className="list">
          {history.map((item) => (
            <li key={item.id} className="list-item static">
              <span className="list-icon"><CarBadge category={item.category} width={14} /></span>
              <span className="grow">
                <strong>{item.to}</strong>
                <small>{formatDate(item.at)} · from {item.from}</small>
                <small>{formatDistance(item.distanceM)} · {item.driverName}</small>
              </span>
              <span className="history-fare">
                {item.status === 'completed' ? formatMoney(item.fare, item.currency) : <span className="tag">Cancelled</span>}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
