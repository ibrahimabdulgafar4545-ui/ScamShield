import mongoose from 'mongoose';

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/scamshield_db';

let isConnected = false;

export const connectDB = async () => {
  if (isConnected) {
    return mongoose.connection;
  }

  // Register event listeners once
  if (mongoose.connection.listeners('connected').length === 0) {
    mongoose.connection.on('connected', () => {
      isConnected = true;
    });

    mongoose.connection.on('error', (err) => {
      console.error('MongoDB connection error:', err.message?.substring(0, 120));
    });

    mongoose.connection.on('disconnected', () => {
      console.warn('MongoDB disconnected');
      isConnected = false;
    });
  }

  const opts = {
    serverSelectionTimeoutMS: 15000,
    socketTimeoutMS: 60000,
    heartbeatFrequencyMS: 10000,
    retryWrites: true,
    w: 'majority',
    maxPoolSize: 10,
    minPoolSize: 1,
  };
  if (!MONGODB_URI.includes('/?') && !MONGODB_URI.includes('/scamshield')) {
    opts.dbName = 'scamshield_db';
  }

  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const connection = await mongoose.connect(MONGODB_URI, opts);
      isConnected = connection.connection.readyState === 1;
      console.log('MongoDB connected successfully');
      return mongoose.connection;
    } catch (error) {
      console.error(`Failed to connect to MongoDB (attempt ${attempt}/3):`, error.message?.substring(0, 120));
      isConnected = false;
      if (attempt < 3) {
        await new Promise(r => setTimeout(r, 3000 * attempt));
      }
    }
  }

  throw new Error('Could not connect to MongoDB after 3 attempts');
};

export const disconnectDB = async () => {
  if (isConnected) {
    await mongoose.disconnect();
    isConnected = false;
  }
};

export const getDBStatus = () => ({
  connected: isConnected,
  readyState: mongoose.connection.readyState,
});

export default mongoose;
