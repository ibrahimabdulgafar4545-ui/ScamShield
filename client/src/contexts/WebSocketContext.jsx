import { createContext, useContext, useEffect, useRef, useState, useCallback } from 'react';

const WebSocketContext = createContext();

const WS_BASE = import.meta.env.VITE_WS_URL || null;
const MAX_RECONNECT_ATTEMPTS = 10;
const MAX_RECONNECT_DELAY = 15000;

const buildWsUrl = () => {
  if (WS_BASE) return WS_BASE;
  const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
  const apiUrl = import.meta.env.VITE_API_URL || '/api';
  const host = apiUrl === '/api' ? window.location.hostname + ':5000' : apiUrl.replace(/^https?:\/\//, '').replace(/\/api$/, '');
  return `${proto}//${host}/ws`;
};

export const WebSocketProvider = ({ children }) => {
  const [status, setStatus] = useState('disconnected');
  const [lastMessage, setLastMessage] = useState(null);
  const [messages, setMessages] = useState([]);
  const wsRef = useRef(null);
  const reconnectRef = useRef(null);
  const reconnectAttempts = useRef(0);
  const listenersRef = useRef(new Set());

  const connect = useCallback(() => {
    if (wsRef.current && (wsRef.current.readyState === WebSocket.OPEN || wsRef.current.readyState === WebSocket.CONNECTING)) {
      return;
    }

    if (reconnectAttempts.current >= MAX_RECONNECT_ATTEMPTS) {
      setStatus('error');
      return;
    }

    try {
      const ws = new WebSocket(buildWsUrl());
      const cleanup = () => { ws.onopen = ws.onclose = ws.onerror = ws.onmessage = null; };
      wsRef.current = ws;
      setStatus('connecting');

      ws.onopen = () => {
        reconnectAttempts.current = 0;
        setStatus('connected');
        const token = localStorage.getItem('token');
        if (token) {
          ws.send(JSON.stringify({ type: 'auth', token }));
        }
      };

      ws.onmessage = (event) => {
        let parsed;
        try {
          parsed = JSON.parse(event.data);
        } catch {
          return;
        }
        setLastMessage(parsed);
        setMessages((prev) => {
          const next = [parsed, ...prev];
          return next.slice(0, 100);
        });
        listenersRef.current.forEach((cb) => cb(parsed));
      };

      ws.onclose = () => {
        cleanup();
        setStatus('disconnected');
        scheduleReconnect();
      };

      ws.onerror = () => {
        cleanup();
        ws.close();
      };
    } catch {
      setStatus('disconnected');
      scheduleReconnect();
    }
  }, []);

  const scheduleReconnect = useCallback(() => {
    if (reconnectRef.current) return;
    if (reconnectAttempts.current >= MAX_RECONNECT_ATTEMPTS) {
      setStatus('error');
      return;
    }
    const delay = Math.min(1000 * 2 ** reconnectAttempts.current, MAX_RECONNECT_DELAY);
    reconnectAttempts.current += 1;
    reconnectRef.current = setTimeout(() => {
      reconnectRef.current = null;
      connect();
    }, delay);
  }, [connect]);

  useEffect(() => {
    connect();
    return () => {
      if (reconnectRef.current) clearTimeout(reconnectRef.current);
      if (wsRef.current) {
        wsRef.current.onclose = null;
        wsRef.current.close();
      }
    };
  }, [connect]);

  const subscribe = useCallback((callback) => {
    listenersRef.current.add(callback);
    return () => listenersRef.current.delete(callback);
  }, []);

  const send = useCallback((data) => {
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      wsRef.current.send(typeof data === 'string' ? data : JSON.stringify(data));
    }
  }, []);

  const reconnect = useCallback(() => {
    reconnectAttempts.current = 0;
    if (wsRef.current) {
      wsRef.current.onclose = null;
      wsRef.current.close();
    }
    connect();
  }, [connect]);

  const value = {
    status,
    lastMessage,
    messages,
    subscribe,
    send,
    reconnect,
    isConnected: status === 'connected',
  };

  return (
    <WebSocketContext.Provider value={value}>
      {children}
    </WebSocketContext.Provider>
  );
};

export const useWebSocketContext = () => {
  const context = useContext(WebSocketContext);
  if (!context) {
    throw new Error('useWebSocketContext must be used within a WebSocketProvider');
  }
  return context;
};
