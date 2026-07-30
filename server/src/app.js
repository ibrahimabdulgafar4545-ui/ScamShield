import 'dotenv/config';
import express from 'express';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';

import {
  helmet,
  cors,
  corsOptions,
  generalLimiter,
  authLimiter,
  authenticate,
  errorHandler,
  notFound,
} from './middleware/index.js';
import { connectDB } from './config/database.js';
import { initSocketIO, getConnectedClients } from './utils/websocket.js';
import { startWeeklyScheduler } from './utils/scheduler.js';
import { seedAdmin } from './utils/seed.js';

import authRoutes from './routes/auth.js';
import generalRoutes from './routes/general.js';
import investigationRoutes from './routes/investigations.js';
import adminRoutes from './routes/admin.js';
import notificationRoutes from './routes/notifications.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();

app.use(helmet());
app.use(cors(corsOptions));
app.use(express.json({ limit: '15mb' }));
app.use(express.urlencoded({ extended: true, limit: '15mb' }));

const publicDir = path.join(__dirname, '..', 'public');
app.use('/uploads', express.static(publicDir + '/uploads'));

app.use(generalLimiter);
app.use('/api/auth', authLimiter);

app.get('/api/health', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'ScamShield AI API is running',
    timestamp: new Date().toISOString(),
    websocketClients: getConnectedClients(),
  });
});

app.use('/api/auth', authRoutes);
app.use('/api/investigations', authenticate, investigationRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/notifications', authenticate, notificationRoutes);
app.use('/api', generalRoutes);

app.use(notFound);
app.use(errorHandler);

const PORT = process.env.PORT || 4000;
const server = http.createServer(app);

initSocketIO(server);

let dbReady = false;

async function connectWithRetry() {
  try {
    await connectDB();
    if (!dbReady) {
      dbReady = true;
      await seedAdmin();
      startWeeklyScheduler();
    }
    console.log('Server running on port ' + PORT);
    console.log('Environment: ' + (process.env.NODE_ENV || 'development'));
    console.log('Socket.IO ready for real-time notifications');
    return true;
  } catch (err) {
    console.error('MongoDB unavailable: ' + err.message);
    console.log('Retrying in 10s...');
    setTimeout(connectWithRetry, 10000);
    return false;
  }
}

server.listen(PORT, () => {
  console.log('HTTP server listening on port ' + PORT);
});

connectWithRetry();

export default app;