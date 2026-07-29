import mongoose from 'mongoose';

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/scamshield_db';

let isConnected = false;

export const connectDB = async () => {
  if (isConnected) {
    return mongoose.connection;
  }

  try {
    // Register event listeners before calling connect
    mongoose.connection.on('connected', () => {
      console.log('MongoDB connected successfully');
    });

    mongoose.connection.on('error', (err) => {
      console.error('MongoDB connection error:', err);
      isConnected = false;
    });

    mongoose.connection.on('disconnected', () => {
      console.warn('MongoDB disconnected');
      isConnected = false;
    });

    const opts = {
      serverSelectionTimeoutMS: 15000,
      socketTimeoutMS: 60000,
      heartbeatFrequencyMS: 5000,
      retryWrites: true,
      w: 'majority',
      maxPoolSize: 10,
      minPoolSize: 1,
    };
    if (!MONGODB_URI.includes('/?') && !MONGODB_URI.includes('/scamshield')) {
      opts.dbName = 'scamshield_db';
    }
    const connection = await mongoose.connect(MONGODB_URI, opts);

    isConnected = connection.connection.readyState === 1;
    console.log('MongoDB connected successfully');

    return mongoose.connection;
  } catch (error) {
    console.error('Failed to connect to MongoDB:', error.message);
    isConnected = false;
    throw error;
  }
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
