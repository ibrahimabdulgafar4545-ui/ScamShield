import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { authAPI } from '../utils/api';
import { io } from 'socket.io-client';

const NotificationContext = createContext(null);

export function NotificationProvider({ children }) {
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const [socket, setSocket] = useState(null);
  const [pushSupported, setPushSupported] = useState(false);
  const [permission, setPermission] = useState('default');

  const fetchNotifications = useCallback(async () => {
    try {
      const res = await authAPI.get('/notifications?limit=20');
      setNotifications(res.data.data.notifications || []);
      setUnreadCount(res.data.data.unreadCount || 0);
    } catch {
      // ignore
    }
  }, []);

  const markAsRead = useCallback(async (id) => {
    try {
      await authAPI.patch(`/notifications/${id}/read`);
      setNotifications((prev) => prev.map((n) => (n._id === id ? { ...n, read: true } : n)));
      setUnreadCount((prev) => Math.max(0, prev - 1));
    } catch {
      // ignore
    }
  }, []);

  const markAllAsRead = useCallback(async () => {
    try {
      await authAPI.patch('/notifications/read-all');
      setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
      setUnreadCount(0);
    } catch {
      // ignore
    }
  }, []);

  const clearAll = useCallback(async () => {
    try {
      await authAPI.delete('/notifications');
      setNotifications([]);
      setUnreadCount(0);
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    if ('serviceWorker' in navigator && 'PushManager' in window) {
      setPushSupported(true);
      navigator.serviceWorker.ready.then(() => {
        navigator.permissions.query({ name: 'notifications' }).then((p) => setPermission(p.state));
      });
    }
    fetchNotifications();
  }, [fetchNotifications]);

  useEffect(() => {
    if (!socket) {
      const token = localStorage.getItem('token');
      if (!token) return;
      const newSocket = io('/', {
        transports: ['websocket'],
        auth: { token },
      });
      newSocket.on('connect', () => {
        newSocket.emit('auth', token);
      });
      newSocket.on('notification', (notification) => {
        setNotifications((prev) => [notification, ...prev].slice(0, 50));
        setUnreadCount((prev) => prev + 1);
      });
      newSocket.on('authenticated', () => {
        console.log('Socket authenticated for notifications');
      });
      setSocket(newSocket);
    }
    return () => socket?.close();
  }, [socket]);

  const requestPushPermission = useCallback(async () => {
    if (!pushSupported) return false;
    try {
      const reg = await navigator.serviceWorker.ready;
      const perm = await Notification.requestPermission();
      setPermission(perm);
      if (perm !== 'granted') return false;
      const sub = await reg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array('BEl62iUYgUivxIkv69yViEuiBIa-Ib9-SkvMeAtA3LFgDzkrxZJjSgSnfckjBJuBkr3qBUYIHBQFLXYp5Nksh8U'),
      });
      await authAPI.post('/notifications/push/subscribe', { subscription: sub });
      return true;
    } catch {
      return false;
    }
  }, [pushSupported]);

  return (
    <NotificationContext.Provider
      value={{
        notifications,
        unreadCount,
        loading,
        fetchNotifications,
        markAsRead,
        markAllAsRead,
        clearAll,
        requestPushPermission,
        pushSupported,
        permission,
      }}
    >
      {children}
    </NotificationContext.Provider>
  );
}

export function useNotifications() {
  const ctx = useContext(NotificationContext);
  if (!ctx) throw new Error('useNotifications must be used within NotificationProvider');
  return ctx;
}

function urlBase64ToUint8Array(base64String) {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const rawData = window.atob(base64);
  return Uint8Array.from([...rawData].map((c) => c.charCodeAt(0)));
}