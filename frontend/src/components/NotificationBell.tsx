import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bell, BellOff, BellRing, CreditCard, Info, PackageX, ShoppingBag, UserPlus } from 'lucide-react';
import { useNotifications, type NotificationData } from '../hooks/useNotifications';

const TYPE_STYLE: Record<string, { icon: typeof Bell; className: string }> = {
  order: { icon: ShoppingBag, className: 'bg-brand-50 text-brand-700' },
  payment: { icon: CreditCard, className: 'bg-emerald-50 text-emerald-700' },
  user: { icon: UserPlus, className: 'bg-sky-50 text-sky-700' },
  system: { icon: Info, className: 'bg-gray-100 text-gray-700' },
  stock: { icon: PackageX, className: 'bg-amber-50 text-amber-800' },
};

/** « à l'instant », « il y a 5 min », « il y a 3 h », puis la date. */
function ago(timestamp: string): string {
  const diff = (Date.now() - new Date(timestamp).getTime()) / 1000;
  const rtf = new Intl.RelativeTimeFormat('fr', { numeric: 'auto' });
  if (diff < 60) return 'à l’instant';
  if (diff < 3600) return rtf.format(-Math.round(diff / 60), 'minute');
  if (diff < 86400) return rtf.format(-Math.round(diff / 3600), 'hour');
  if (diff < 7 * 86400) return rtf.format(-Math.round(diff / 86400), 'day');
  return new Date(timestamp).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' });
}

/** Cloche des notifications de l'admin : nouvelles commandes, paiements, inscriptions, alertes. */
export default function NotificationBell() {
  const navigate = useNavigate();
  const { notifications, isConnected, markAsRead, markAllAsRead, requestNotificationPermission } = useNotifications();
  const [open, setOpen] = useState(false);
  const [permission, setPermission] = useState<NotificationPermission | 'unsupported'>(() =>
    'Notification' in window ? Notification.permission : 'unsupported'
  );
  const rootRef = useRef<HTMLDivElement>(null);

  const unread = notifications.filter((n) => !n.read).length;

  // Fermeture au clic extérieur et avec Échap
  useEffect(() => {
    if (!open) return;
    const onClick = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('mousedown', onClick);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onClick);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const openNotification = (n: NotificationData) => {
    markAsRead(n.id);
    setOpen(false);
    if ((n.type === 'order' || n.type === 'payment') && n.data?.orderId) navigate(`/admin/orders/${n.data.orderId}`);
  };

  const enableBrowserAlerts = async () => {
    const granted = await requestNotificationPermission();
    setPermission(granted ? 'granted' : 'Notification' in window ? Notification.permission : 'unsupported');
  };

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-haspopup="true"
        aria-label={unread > 0 ? `Notifications, ${unread} non lue${unread > 1 ? 's' : ''}` : 'Notifications'}
        className="relative grid h-10 w-10 place-items-center rounded-full text-gray-600 hover:bg-gray-100 hover:text-gray-900"
      >
        <Bell className="h-5 w-5" aria-hidden="true" />
        {unread > 0 && (
          <span className="absolute right-0.5 top-0.5 grid h-[18px] min-w-[18px] place-items-center rounded-full bg-brand px-1 text-[10px] font-bold text-white ring-2 ring-white">
            {unread > 99 ? '99+' : unread}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 top-12 z-50 w-[min(24rem,calc(100vw-2rem))] overflow-hidden rounded-2xl bg-white shadow-pop ring-1 ring-gray-900/5">
          <div className="flex items-center justify-between gap-3 border-b border-gray-100 px-4 py-3">
            <div>
              <h3 className="font-semibold text-gray-900">Notifications</h3>
              <p className="flex items-center gap-1.5 text-xs text-gray-500">
                <span className={`h-1.5 w-1.5 rounded-full ${isConnected ? 'bg-emerald-500' : 'bg-gray-300'}`} aria-hidden="true" />
                {isConnected ? 'En direct' : 'Reconnexion…'}
              </p>
            </div>
            {unread > 0 && (
              <button type="button" onClick={markAllAsRead} className="shrink-0 text-xs font-semibold text-gray-600 hover:text-gray-900">
                Tout marquer comme lu
              </button>
            )}
          </div>

          {permission === 'default' && (
            <button
              type="button"
              onClick={enableBrowserAlerts}
              className="flex w-full items-center gap-3 border-b border-gray-100 bg-brand-50 px-4 py-3 text-left text-sm text-gray-800 hover:bg-brand-100"
            >
              <BellRing className="h-4 w-4 shrink-0 text-brand-700" aria-hidden="true" />
              <span>
                <span className="font-semibold">Activer les alertes du navigateur</span>
                <span className="block text-xs text-gray-600">Soyez prévenu même quand l’onglet est en arrière-plan.</span>
              </span>
            </button>
          )}

          <ul className="max-h-[26rem] divide-y divide-gray-100 overflow-y-auto">
            {notifications.length === 0 ? (
              <li className="flex flex-col items-center gap-2 px-4 py-10 text-center text-sm text-gray-500">
                <BellOff className="h-6 w-6 text-gray-300" aria-hidden="true" />
                Aucune notification pour l’instant.
              </li>
            ) : (
              notifications.slice(0, 50).map((n) => {
                const style = TYPE_STYLE[n.type] ?? TYPE_STYLE.system;
                const Icon = style.icon;
                return (
                  <li key={n.id}>
                    <button
                      type="button"
                      onClick={() => openNotification(n)}
                      className={`flex w-full gap-3 px-4 py-3 text-left transition hover:bg-gray-50 ${n.read ? '' : 'bg-brand-50/40'}`}
                    >
                      <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-full ${style.className}`}>
                        <Icon className="h-4 w-4" aria-hidden="true" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="flex items-center justify-between gap-2">
                          <span className={`truncate text-sm ${n.read ? 'font-medium text-gray-700' : 'font-semibold text-gray-900'}`}>{n.title}</span>
                          {!n.read && <span className="h-2 w-2 shrink-0 rounded-full bg-brand" aria-label="Non lue" />}
                        </span>
                        <span className="mt-0.5 line-clamp-2 block text-sm text-gray-600">{n.message}</span>
                        <span className="mt-1 block text-xs text-gray-400">{ago(n.timestamp)}</span>
                      </span>
                    </button>
                  </li>
                );
              })
            )}
          </ul>
        </div>
      )}
    </div>
  );
}
