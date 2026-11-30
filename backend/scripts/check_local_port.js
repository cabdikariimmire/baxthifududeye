const net = require('net');
const s = net.createConnection(3306, '127.0.0.1');
s.on('connect', () => {
  console.log('Local MySQL is RUNNING');
  s.end();
  process.exit(0);
});
s.on('error', (e) => {
  console.log('Local MySQL NOT running:', e.message);
  process.exit(0);
});

