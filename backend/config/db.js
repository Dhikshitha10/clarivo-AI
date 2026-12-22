import mongoose from 'mongoose';
import env from './env.js';

/**
 * Establishes a connection to MongoDB using Mongoose.
 * Returns connection metadata or null if MONGO_URI is not configured.
 */
export const connectDatabase = async () => {
  if (!env.mongoUri) {
    console.warn(
      '[Database] MONGO_URI is not set. Running API foundation without an active database connection.'
    );
    return null;
  }

  try {
    const conn = await mongoose.connect(env.mongoUri, {
      serverSelectionTimeoutMS: 5000,
    });
    console.log(`[Database] MongoDB connected: ${conn.connection.host}`);
    return conn;
  } catch (error) {
    console.error(`[Database] Connection error: ${error.message}`);
    return null;
  }
};

export const getDatabaseStatus = () => {
  const states = {
    0: 'disconnected',
    1: 'connected',
    2: 'connecting',
    3: 'disconnecting',
  };
  return states[mongoose.connection.readyState] || 'unknown';
};
