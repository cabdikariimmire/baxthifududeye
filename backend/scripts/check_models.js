const fs = require('fs');
const path = require('path');

const modelsDir = path.join(__dirname, '../src/models');
const files = fs.readdirSync(modelsDir);
files.forEach(f => {
  if (f.endsWith('.js')) {
    const content = fs.readFileSync(path.join(modelsDir, f), 'utf8');
    const isMysql = content.includes('mysql');
    console.log(`${f.padEnd(25)}: ${isMysql ? 'MYSQL' : 'MONGOOSE'}`);
  }
});

