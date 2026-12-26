const { pool } = require('../db/pool');

async function findAll() {
  const { rows } = await pool.query(
    'SELECT id, name, country, latitude, longitude FROM destinations ORDER BY country, name'
  );
  return rows;
}

module.exports = { findAll };
