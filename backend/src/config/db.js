/**
 * Database connection module (MySQL)
 * Provides compatibility with initDatabase & connection pool
 */
const { initDatabase } = require('./initDatabase');
const { pool } = require('./database');

const connectDB = async () => {
  await initDatabase();
  return pool;
};

const disconnectDB = async () => {
  try {
    await pool.end();
  } catch (err) {
    // Ignore if pool already closed
  }
};

module.exports = {
  connectDB,
  disconnectDB
};
