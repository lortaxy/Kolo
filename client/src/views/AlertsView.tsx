import { useEffect } from 'react';
import { formatDate } from '../lib/format';
import type { AppNotification } from '../types';

interface Props {
  notifications: AppNotification[];
  markAllRead: () => void;
  clear: () => void;
}

export function AlertsView({ notifications, markAllRead, clear }: Props) {
  useEffect(() => {
    const id = setTimeout(markAllRead, 800);
    return () => clearTimeout(id);
  }, [markAllRead]);

  return (
    <div className="stack">
      <div className="row between">
        <h2>Notifications</h2>
        {notifications.length > 0 && <button className="link" onClick={clear}>Clear all</button>}
      </div>
      {notifications.length === 0 ? (
        <p className="empty">Booking updates, like “driver is on the way”, will appear here.</p>
      ) : (
        <ul className="list">
          {notifications.map((n) => (
            <li key={n.id} className={`list-item static note note-${n.kind}`}>
              <span className="grow"><strong>{n.title}</strong><small>{n.body}</small></span>
              <small>{formatDate(n.at)}</small>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
