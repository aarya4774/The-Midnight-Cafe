import { Bell, CheckCheck, Trash2, X } from 'lucide-react';
import type { CafeNotification } from '../../types/cafe';

interface NotificationsDrawerProps {
  open: boolean;
  notifications: CafeNotification[];
  onMarkAllRead: () => void;
  onClearAll: () => void;
  onClose: () => void;
}

export function NotificationsDrawer({
  open,
  notifications,
  onMarkAllRead,
  onClearAll,
  onClose,
}: NotificationsDrawerProps) {
  if (!open) return null;

  return (
    <div className="fixed inset-y-0 right-0 z-50 w-full max-w-sm bg-[#160e0b]/95 border-l-2 border-[#543426] backdrop-blur-md shadow-2xl flex flex-col">
      <div className="flex items-center justify-between px-4 py-3.5 border-b border-[#4b2e21]">
        <div className="flex items-center gap-2">
          <Bell className="w-4 h-4 text-[#f2a65a]" />
          <h3 className="font-pixel text-xs text-[#f5e8da]">Café Notifications</h3>
        </div>
        <div className="flex items-center gap-1.5">
          {notifications.length > 0 && (
            <>
              <button
                type="button"
                onClick={onMarkAllRead}
                title="Mark all read"
                className="p-1.5 rounded-lg text-[#7eb088] hover:bg-[#2a1a12] cursor-pointer"
              >
                <CheckCheck className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={onClearAll}
                title="Clear notifications"
                className="p-1.5 rounded-lg text-[#e57c85] hover:bg-[#2a1a12] cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </>
          )}
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-[#d9b99b] hover:bg-[#2a1a12] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-2.5">
        {notifications.map((n) => (
          <div
            key={n.id}
            className={`rounded-xl p-3 border text-xs transition ${
              n.read
                ? 'bg-[#1d120e] border-[#3d251b] text-[#b89b82]'
                : 'bg-[#2a1b14] border-[#f2a65a] text-[#f5e8da]'
            }`}
          >
            <div className="flex items-center justify-between gap-2 mb-0.5">
              <span className="font-semibold">{n.title}</span>
              <span className="text-[10px] opacity-70">{new Date(n.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
            </div>
            <p className="text-[11px] opacity-90">{n.body}</p>
          </div>
        ))}
        {notifications.length === 0 && (
          <p className="text-center text-xs text-[#9b826c] py-12">
            No notifications right now. Enjoy your quiet night together!
          </p>
        )}
      </div>
    </div>
  );
}
