const mysql = require('mysql2/promise');
const config = require('./env');
const fs = require('fs');

// Auto-detect UNIX domain socket on Linux / cPanel
let socketPath;
if (process.platform === 'linux') {
  const possibleSockets = [
    '/var/lib/mysql/mysql.sock',
    '/tmp/mysql.sock',
    '/run/mysqld/mysqld.sock'
  ];
  for (const s of possibleSockets) {
    if (fs.existsSync(s)) {
      socketPath = s;
      console.log(`[MySQL] Detected Linux cPanel socket at: ${socketPath}`);
      break;
    }
  }
}

const poolConfig = {
  user: process.env.MYSQL_USER || config.mysqlUser || 'baxtbfjf_app',
  password: process.env.MYSQL_PASSWORD || config.mysqlPassword || '',
  database: process.env.MYSQL_DATABASE || config.mysqlDatabase || 'baxtbfjf_research',
  waitForConnections: true,
  connectionLimit: 15,
  queueLimit: 0,
  charset: 'utf8mb4'
};

if (socketPath) {
  poolConfig.socketPath = socketPath;
} else {
  poolConfig.host = process.env.MYSQL_HOST || config.mysqlHost || '127.0.0.1';
  poolConfig.port = parseInt(process.env.MYSQL_PORT || config.mysqlPort || '3306', 10);
}

const pool = mysql.createPool(poolConfig);

/**
 * Execute query with automatic error logging
 */
async function query(sql, params = []) {
  try {
    const [rows, fields] = await pool.query(sql, params);
    return [rows, fields];
  } catch (err) {
    console.error(`[MySQL Query Error] ${err.message}\nSQL: ${sql ? sql.substring(0, 200) : ''}...`);
    throw err;
  }
}

/**
 * Run a callback within a managed transaction
 */
async function withTransaction(callback) {
  const connection = await pool.getConnection();
  await connection.beginTransaction();
  try {
    const result = await callback(connection);
    await connection.commit();
    return result;
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

/**
 * Test connectivity
 */
async function testConnection() {
  const connection = await pool.getConnection();
  await connection.ping();
  connection.release();
  return true;
}

module.exports = {
  pool,
  query,
  execute: query,
  withTransaction,
  testConnection
};
