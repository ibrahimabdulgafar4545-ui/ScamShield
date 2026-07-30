import { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Bell, Check, X, XCircle, Mail, CheckCircle2, AlertTriangle, MapPin, Shield, Phone, BookOpen, Megaphone } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { useNotifications } from '../../contexts/NotificationContext';

const ICONS = {
  check_circle: CheckCircle2,
  alert_triangle: AlertTriangle,
  x_circle: XCircle,
  map_pin: MapPin,
  shield: Shield,
  phone: Phone,
  mail: Mail,
  book_open: BookOpen,
  megaphone: Megaphone,
  bell: Bell,
};

export default function NotificationBell() {
  const { notifications, unreadCount, markAsRead, markAllAsRead, clearAll, requestPushPermission, permission, pushSupported } = useNotifications();
  const [open, setOpen] = useState(false);
  const [showPermissionPrompt, setShowPermissionPrompt] = useState(false);
  const bellRef = useRef(null);

  useEffect(() => {
    const handleClick = (e) => {
      if (bellRef.current && !bellRef.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, []);

  useEffect(() => {
    if (!showPermissionPrompt && pushSupported && permission === 'default') {
      const timer = setTimeout(() => setShowPermissionPrompt(true), 5000);
      return () => clearTimeout(timer);
    }
  }, [pushSupported, permission, showPermissionPrompt]);

  const handleNotificationClick = (notification) => {
    if (!notification.read) markAsRead(notification._id);
    if (notification.actionUrl) window.location.href = notification.actionUrl;
    setOpen(false);
  };

  return (
    <div ref={bellRef} className="relative">
      <button
        onClick={() => setOpen(!open)}
        className="relative p-2 rounded-lg text-gray-500 dark:text-[#94A3B8] hover:bg-gray-100 dark:hover:bg-[#1E293B] transition-colors"
        aria-label={`Notifications${unreadCount > 0 ? `, ${unreadCount} unread` : ''}`}
      >
        <Bell className="h-5 w-5" />
        {unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 w-5 h-5 bg-red-500 text-white text-xs font-bold rounded-full flex items-center justify-center">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -8, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.95 }}
            className="absolute right-0 mt-2 w-96 bg-white dark:bg-[#1E293B] border border-gray-200 dark:border-[#334155] rounded-xl shadow-xl overflow-hidden z-50"
          >
            <div className="flex items-center justify-between px-4 py-3 border-b border-gray-200 dark:border-[#334155]">
              <h3 className="font-semibold text-gray-900 dark:text-[#F1F5F9]">Notifications</h3>
              <div className="flex items-center gap-2">
                {unreadCount > 0 && (
                  <button onClick={markAllAsRead} className="text-xs text-primary-600 hover:underline">Mark all read</button>
                )}
                <button onClick={clearAll} className="text-xs text-gray-500 hover:text-gray-700 dark:hover:text-[#94A3B8]">Clear</button>
                <button onClick={() => setOpen(false)} className="p-1 text-gray-400 hover:text-gray-600">
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            {showPermissionPrompt && pushSupported && permission === 'default' && (
              <div className="px-4 py-3 border-b border-yellow-200 dark:border-yellow-800 bg-yellow-50 dark:bg-yellow-900/10">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Bell className="h-5 w-5 text-yellow-500" />
                    <span className="text-sm font-medium text-yellow-800 dark:text-yellow-300">Enable push notifications?</span>
                  </div>
                  <div className="flex gap-2">
                    <button onClick={() => { requestPushPermission(); setShowPermissionPrompt(false); }} className="text-xs px-3 py-1.5 bg-primary-600 text-white rounded-lg">Allow</button>
                    <button onClick={() => setShowPermissionPrompt(false)} className="text-xs px-3 py-1.5 text-gray-600 dark:text-[#94A3B8]">Later</button>
                  </div>
                </div>
              </div>
            )}

            <div className="max-h-[400px] overflow-y-auto">
              {notifications.length === 0 ? (
                <div className="px-6 py-8 text-center text-gray-500 dark:text-[#64748B]">
                  <Bell className="h-12 w-12 mx-auto mb-3 opacity-30" />
                  <p>No notifications yet</p>
                </div>
              ) : (
                <ul className="divide-y divide-gray-100 dark:divide-[#334155]">
                  {notifications.map((n) => {
                    const IconComp = ICONS[n.icon] || Bell;
                    const iconColor = n.read ? 'text-gray-500' : 'text-primary-600';
                    return (
                    <li key={n._id}>
                      <button
                        onClick={() => handleNotificationClick(n)}
                        className={`w-full px-4 py-3 text-left transition-colors ${n.read ? '' : 'bg-blue-50 dark:bg-blue-900/10'} hover:bg-gray-50 dark:hover:bg-[#273449]}`}
                      >
                        <div className="flex items-start gap-3">
                          <div className={`flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center ${n.read ? 'bg-gray-100 dark:bg-[#273449]' : 'bg-primary-100 dark:bg-primary-900/30'}`}>
                            <IconComp className={`h-4 w-4 ${iconColor}`} />
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-start justify-between gap-2">
                              <h4 className={`text-sm font-semibold ${n.read ? 'text-gray-900 dark:text-[#F1F5F9]' : 'text-gray-900 dark:text-[#F1F5F9] font-bold'}`}>
                                {n.title}
                              </h4>
                              <span className={`text-xs text-gray-400 dark:text-[#64748B] whitespace-nowrap`}>
                                {formatDistanceToNow(new Date(n.createdAt), { addSuffix: true })}
                              </span>
                            </div>
                            <p className={`text-sm mt-1 ${n.read ? 'text-gray-500' : 'text-gray-700 dark:text-[#94A3B8]'}`}>{n.message}</p>
                            {!n.read && <div className="mt-1.5 w-1.5 h-1.5 rounded-full bg-primary-600" />}
                          </div>
                        </div>
                      </button>
                    </li>
                    );
                  })}
                </ul>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}