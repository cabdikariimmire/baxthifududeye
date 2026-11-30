/**
 * Database connection module (MongoDB Native Engine via Mongoose)
 */
const mongoose = require('mongoose');
const config = require('./env');

let memServer = null;

const connectDB = async (retries = 3) => {
  try {
    const mongoUri = config.mongoUri || 'mongodb://127.0.0.1:27017/academic_research';
    const displayUri = mongoUri.replace(/:([^:@]{3,})@/, ':****@');
    console.log(`[DB] Connecting to MongoDB at: ${displayUri}`);

    await mongoose.connect(mongoUri, {
      serverSelectionTimeoutMS: 5000
    });

    console.log(`[DB] MongoDB Connected Successfully! (Database: ${mongoose.connection.name})`);

    mongoose.connection.on('error', (err) => {
      console.error('[DB] MongoDB runtime error:', err.message);
    });

    return mongoose.connection;
  } catch (err) {
    console.warn(`[DB] MongoDB connection attempt warning: ${err.message}. (${retries} retries left)`);
    if (retries > 0) {
      await new Promise((r) => setTimeout(r, 2000));
      return connectDB(retries - 1);
    }

    // Optional fallback for resilience
    try {
      console.warn('[DB] Initializing fallback in-memory database...');
      const { MongoMemoryServer } = require('mongodb-memory-server');
      memServer = await MongoMemoryServer.create();
      const memUri = memServer.getUri();
      await mongoose.connect(memUri);
      console.log(`[DB] Connected to in-memory MongoDB at: ${memUri}`);
      return mongoose.connection;
    } catch (fallbackErr) {
      console.error('[DB] Fatal MongoDB connection error:', fallbackErr.message);
      throw err;
    }
  }
};

const disconnectDB = async () => {
  try {
    await mongoose.disconnect();
    if (memServer) {
      await memServer.stop();
    }
  } catch (_) {}
};

const testConnection = async () => {
  return mongoose.connection.readyState === 1;
};

module.exports = {
  connectDB,
  disconnectDB,
  initDatabase: connectDB,
  testConnection
};
