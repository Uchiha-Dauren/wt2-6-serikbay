const fs = require('node:fs/promises');
const path = require('node:path');
const { pool } = require('./pool');

async function setup() {
  for (const file of ['schema.sql', 'seed.sql']) {
    const sql = await fs.readFile(path.join(__dirname, file), 'utf8');
    await pool.query(sql);
    console.log(`${file} done`);
  }
}

setup()
  .catch((err) => {
    console.error('Database setup failed:', err.message || err.code);
    process.exitCode = 1;
  })
  .finally(() => pool.end());
