import { WebSocketServer } from 'ws';

let wss = null;
const clients = new Map();

export const initWebSocketServer = (server) => {
  wss = new WebSocketServer({ server, path: '/ws' });

  wss.on('connection', (ws, req) => {
    const clientId = `${Date.now()}-${Math.random().toString(36).slice(2)}`;
    const meta = { id: clientId, isAuthenticated: false, userId: null };
    clients.set(ws, meta);

    ws.on('message', (raw) => {
      try {
        const msg = JSON.parse(raw.toString());
        if (msg.type === 'auth' && msg.token) {
          handleAuth(ws, msg.token);
        } else if (msg.type === 'ping') {
          ws.send(JSON.stringify({ type: 'pong', timestamp: Date.now() }));
        }
      } catch {
        // ignore malformed frames
      }
    });

    ws.on('close', () => {
      clients.delete(ws);
    });

    ws.on('error', () => {
      clients.delete(ws);
    });

    ws.send(
      JSON.stringify({
        type: 'connected',
        clientId,
        message: 'Connected to ScamShield live threat feed',
      })
    );
  });

  return wss;
};

const handleAuth = async (ws, token) => {
  try {
    const { verifyToken } = await import('../utils/jwt.js');
    const decoded = verifyToken(token);
    const meta = clients.get(ws);
    if (meta) {
      meta.isAuthenticated = true;
      meta.userId = decoded.id;
    }
    ws.send(JSON.stringify({ type: 'authenticated', userId: decoded.id }));
  } catch {
    ws.send(JSON.stringify({ type: 'auth_error', message: 'Invalid token' }));
  }
};

export const broadcastThreat = (threat) => {
  if (!wss) return;
  const payload = JSON.stringify({ type: 'threat', data: threat, timestamp: Date.now() });
  for (const [ws, meta] of clients.entries()) {
    if (meta.isAuthenticated && ws.readyState === ws.OPEN) {
      ws.send(payload);
    }
  }
};

export const broadcastToAll = (event) => {
  if (!wss) return;
  const payload = JSON.stringify(event);
  for (const [ws] of clients.entries()) {
    if (ws.readyState === ws.OPEN) {
      ws.send(payload);
    }
  }
};

export const getConnectedClients = () => clients.size;

export const closeWebSocketServer = () => {
  if (wss) {
    wss.close();
    wss = null;
    clients.clear();
  }
};

export default {
  initWebSocketServer,
  broadcastThreat,
  broadcastToAll,
  getConnectedClients,
  closeWebSocketServer,
};
