import React, { useState } from 'react';
import { Bell, CheckCheck } from 'lucide-react';
import { useApp } from '../../context/AppContext';

export const StudentNotifications: React.FC = () => {
  const { notifications, markNotificationRead, markAllNotificationsRead } = useApp();
  const [onlyUnread, setOnlyUnread] = useState(false);

  const list = notifications
    .filter((n) => n.recipientRole === 'student')
    .filter((n) => !onlyUnread || !n.read);

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Notifications</h1>
          <p className="text-sm mt-1" style={{ color: 'var(--text-secondary)' }}>
            Application updates, interview invitations, and campus drive announcements.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => setOnlyUnread((v) => !v)}
            className="rounded-lg border px-3.5 py-2 text-xs font-semibold cursor-pointer"
            style={{
              backgroundColor: onlyUnread ? 'var(--bg-card)' : 'var(--bg-secondary)',
              borderColor: onlyUnread ? 'var(--accent-primary)' : 'var(--border-color)',
              color: onlyUnread ? 'var(--accent-primary)' : 'var(--text-primary)',
            }}
          >
            {onlyUnread ? 'Showing Unread' : 'Filter Unread'}
          </button>
          <button
            type="button"
            onClick={() => markAllNotificationsRead('student')}
            className="inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold cursor-pointer"
            style={{
              backgroundColor: 'var(--accent-primary)',
              color: 'var(--accent-contrast)',
            }}
          >
            <CheckCheck className="w-3.5 h-3.5" />
            <span>Mark All Read</span>
          </button>
        </div>
      </div>

      <div
        className="rounded-xl border divide-y"
        style={{
          backgroundColor: 'var(--bg-card)',
          borderColor: 'var(--border-color)',
          boxShadow: 'var(--shadow-card)',
        }}
      >
        {list.length === 0 ? (
          <div className="p-10 text-center space-y-2">
            <Bell className="w-8 h-8 mx-auto opacity-50" />
            <p className="text-sm font-semibold">All caught up</p>
            <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
              No notifications match your current filter.
            </p>
          </div>
        ) : (
          list.map((n) => (
            <div
              key={n.id}
              className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              style={{
                backgroundColor: n.read ? 'transparent' : 'var(--bg-secondary)',
                borderColor: 'var(--border-color)',
              }}
            >
              <div className="space-y-1">
                <div className="flex items-center gap-2 text-xs">
                  <span
                    className="font-semibold uppercase tracking-wider text-[11px]"
                    style={{ color: 'var(--accent-primary)' }}
                  >
                    {n.category}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span style={{ color: 'var(--text-secondary)' }}>{n.timestamp}</span>
                  {!n.read && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="font-semibold" style={{ color: 'var(--accent-secondary)' }}>
                        Unread
                      </span>
                    </>
                  )}
                </div>
                <h2 className="text-sm font-bold">{n.title}</h2>
                <p className="text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                  {n.message}
                </p>
              </div>
              {!n.read && (
                <button
                  type="button"
                  onClick={() => markNotificationRead(n.id)}
                  className="rounded-lg border px-3 py-1.5 text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
                  style={{
                    backgroundColor: 'var(--bg-card)',
                    borderColor: 'var(--border-color)',
                  }}
                >
                  Mark Read
                </button>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
};
