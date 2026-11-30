const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');
const { pool } = require('./database');
const crypto = require('crypto');
const config = require('./env');

async function initDatabase() {
  const host = process.env.MYSQL_HOST || config.mysqlHost || '127.0.0.1';
  const port = parseInt(process.env.MYSQL_PORT || config.mysqlPort || '3306', 10);
  const user = process.env.MYSQL_USER || config.mysqlUser || 'baxtbfjf_app';
  const password = process.env.MYSQL_PASSWORD || config.mysqlPassword || '';
  const database = process.env.MYSQL_DATABASE || config.mysqlDatabase || 'baxtbfjf_research';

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
        break;
      }
    }
  }

  const connConfig = {
    user,
    password,
    database,
    multipleStatements: true,
    connectTimeout: 10000
  };

  if (socketPath) {
    connConfig.socketPath = socketPath;
  } else {
    connConfig.host = host;
    connConfig.port = port;
  }

  try {
    const tempConn = await mysql.createConnection(connConfig);

    // Ensure schema tables exist (CREATE TABLE IF NOT EXISTS)
    const schemaPath = path.join(__dirname, 'schema.sql');
    if (fs.existsSync(schemaPath)) {
      const sql = fs.readFileSync(schemaPath, 'utf8');
      await tempConn.query(sql);
    }
    await tempConn.end();

    // 2.1 Migrate users.role column if needed
    try {
      await pool.query("ALTER TABLE users MODIFY COLUMN role ENUM('user', 'admin', 'super_admin', 'editor') NOT NULL DEFAULT 'user'");
    } catch (_) {}

    // 2.2 Add payment settings columns to existing installations
    for (const column of ['support_settings', 'pdf_payment']) {
      try {
        await pool.query(`ALTER TABLE site_settings ADD COLUMN ${column} LONGTEXT`);
      } catch (err) {
        if (err.code !== 'ER_DUP_FIELDNAME') console.warn(`[MySQL] Could not add ${column}: ${err.message}`);
      }
    }

    console.log(`[MySQL] Successfully initialized and verified connection to ${database}`);
    return pool;
  } catch (err) {
    console.warn(`[MySQL Init Warning] Could not initialize MySQL (${err.message}). Application will retry dynamically.`);
    return pool;
  }
}

module.exports = { initDatabase };
