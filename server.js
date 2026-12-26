require('dotenv').config({ quiet: true });
const app = require('./app');
const { pool } = require('./db/pool');

const PORT = process.env.PORT || 3000;

const server = app.listen(PORT, () => {
  console.log(`Travel Planner running at http://localhost:${PORT}`);
});

let closing = false;

function shutdown(signal) {
  if (closing) return;
  closing = true;
  console.log(`${signal} received, shutting down`);
  server.close(async () => {
    await pool.end();
    console.log('PostgreSQL pool closed');
  });
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
