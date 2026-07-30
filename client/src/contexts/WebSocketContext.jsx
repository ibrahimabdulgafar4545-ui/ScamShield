import { createContext, useContext, useEffect, useRef, useState, useCallback } from 'react';
import { io } from 'socket.io-client';

const WebSocketContext = createContext();

export const WebSocketProvider = ({ children }) => {
  const [status, setStatus] = useState('disconnected');
  const [lastMessage, setLastMessage] = useState(null);
  const [messages, setMessages] = useState([]);
  const socketRef = useRef(null);
  const listenersRef = useRef(new Set());

  const connect = useCallback(() => {
    if (socketRef.current) {
      return;
    }

    const token = localStorage.getItem('token');
    if (!token) {
      setStatus('disconnected');
      return;
    }

    const wsUrl = import.meta.env.VITE_WS_URL || '/';
    const socket = io(wsUrl, {
      transports: ['websocket'],
      auth: { token },
      reconnection: true,
      reconnectionAttempts: 10,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 15000,
    });

    socketRef.current = socket;

    socket.on('connect', () => {
      setStatus('connected');
      socket.emit('auth', token);
    });

    socket.on('disconnect', (reason) => {
      setStatus('disconnected');
      if (reason === 'io server not found' || reason === 'unauthorized') {
        socket.close();
        socketRef.current = null;
      }
    });

    socket.on('connect_error', (err) => {
      setStatus('error');
      console.error('Socket connection error:', err.message);
    });

    socket.on('authenticated', () => {
      setStatus('connected');
    });

    socket.on('threat', (data) => {
      const parsed = { type: 'threat', data, timestamp: Date.now() };
      setLastMessage(parsed);
      setMessages((prev) => [parsed, ...prev].slice(0, 100));
      listenersRef.current.forEach((cb) => cb(parsed));
    });

    socket.on('notification', (data) => {
      const parsed = { type: 'notification', data, timestamp: Date.now() };
      setLastMessage(parsed);
      listenersRef.current.forEach((cb) => cb(parsed));
    });

    socket.on('pong', (data) => {
      const parsed = { type: 'pong', ...data };
      setLastMessage(parsed);
    });

    setStatus('connecting');
  }, []);

  const disconnect = useCallback(() => {
    if (socketRef.current) {
      socketRef.current.close();
      socketRef.current = null;
    }
    setStatus('disconnected');
  }, []);

  useEffect(() => {
    connect();
    return () => disconnect();
  }, [connect, disconnect]);

  const subscribe = useCallback((callback) => {
    listenersRef.current.add(callback);
    return () => listenersRef.current.delete(callback);
  }, []);

  const send = useCallback((data) => {
    if (socketRef.current) {
      socketRef.current.emit(typeof data === 'string' ? data : data.type || 'message', data);
    }
  }, []);

  const reconnect = useCallback(() => {
    disconnect();
    setTimeout(connect, 1000);
  }, [connect, disconnect]);

  const ping = useCallback(() => {
    if (socketRef.current) {
      socketRef.current.emit('ping');
    }
  }, []);

  const value = {
    status,
    lastMessage,
    messages,
    subscribe,
    send,
    reconnect,
    disconnect,
    ping,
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
