const mysql = require('mysql2/promise');

(async () => {
  const hosts = ['baxthifududeye.online', 'server71.web-hosting.com'];
  for (const host of hosts) {
    try {
      console.log(`Testing connection to ${host}...`);
      const connection = await mysql.createConnection({
        host,
        port: 3306,
        user: 'baxtbfjf_app',
        password: process.env.MYSQL_PASSWORD || '',
        database: 'baxtbfjf_research',
        connectTimeout: 5000
      });
      console.log(`SUCCESS! Connected to ${host}!`);
      const [rows] = await connection.query('SELECT count(*) as count FROM users');
      console.log('Users count:', rows[0].count);
      const [rRows] = await connection.query('SELECT count(*) as count FROM researches');
      console.log('Researches count:', rRows[0].count);
      await connection.end();
      process.exit(0);
    } catch (err) {
      console.log(`Failed connecting to ${host}:`, err.message);
    }
  }
  process.exit(0);
})();

