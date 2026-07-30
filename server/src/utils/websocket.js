import { Server } from 'socket.io';
import jwt from 'jsonwebtoken';

let io = null;
const userSockets = new Map();

export const initSocketIO = (server) => {
  io = new Server(server, {
    cors: {
      origin: process.env.FRONTEND_URL || 'http://localhost:5173',
      credentials: true,
    },
  });

  io.on('connection', (socket) => {
    const clientId = socket.id;
    console.log(`Socket connected: ${clientId}`);

    socket.on('auth', async (token) => {
      try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        socket.userId = decoded.id;
        userSockets.set(decoded.id, socket.id);
        socket.emit('authenticated', { userId: decoded.id });
        console.log(`Socket authenticated for user: ${decoded.id}`);
      } catch {
        socket.emit('auth_error', { message: 'Invalid token' });
      }
    });

    socket.on('disconnect', () => {
      if (socket.userId) {
        userSockets.delete(socket.userId);
      }
      console.log(`Socket disconnected: ${clientId}`);
    });

    socket.on('ping', () => {
      socket.emit('pong', { timestamp: Date.now() });
    });
  });

  return io;
};

export const getIO = () => io;

export const sendNotificationToUser = (userId, notification) => {
  if (!io) return;
  const socketId = userSockets.get(userId);
  if (socketId) {
    io.to(socketId).emit('notification', notification);
  }
};

export const broadcastToAll = (event, data) => {
  if (!io) return;
  io.emit(event, data);
};

export const getConnectedClients = () => (io ? io.engine.clientsCount : 0);

export const closeSocketIO = () => {
  if (io) {
    io.close();
    io = null;
    userSockets.clear();
  }
};

export default {
  initSocketIO,
  getIO,
  sendNotificationToUser,
  broadcastToAll,
  getConnectedClients,
  closeSocketIO,
};