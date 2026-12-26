const { pool } = require('../db/pool');

const SORT_COLUMNS = {
  title: 'title',
  country: 'country',
  startDate: 'start_date',
  endDate: 'end_date',
  budget: 'budget',
  status: 'status',
};

const SORT_ORDERS = { asc: 'ASC', desc: 'DESC' };

function toTrip(row) {
  return {
    id: row.id,
    title: row.title,
    country: row.country,
    startDate: row.start_date,
    endDate: row.end_date,
    budget: row.budget,
    plannedCost: row.planned_cost,
    status: row.status,
    createdAt: row.created_at.toISOString(),
    updatedAt: row.updated_at.toISOString(),
  };
}

function buildWhere({ q, status }) {
  const conditions = [];
  const params = [];

  if (q) {
    params.push(`%${q.replace(/[\\%_]/g, '\\$&')}%`, q.toUpperCase());
    conditions.push(`(title ILIKE $${params.length - 1} OR country = $${params.length})`);
  }
  if (status) {
    params.push(status);
    conditions.push(`status = $${params.length}`);
  }

  const where = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
  return { where, params };
}

async function findAll({ q, status, sort, order, limit = null, offset = 0 } = {}) {
  const column = SORT_COLUMNS[sort] || 'start_date';
  const direction = SORT_ORDERS[order] || 'ASC';
  const { where, params } = buildWhere({ q, status });

  const { rows } = await pool.query(
    `SELECT * FROM trips
     ${where}
     ORDER BY ${column} ${direction}, id
     LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
    [...params, limit, offset]
  );
  return rows.map(toTrip);
}

async function count({ q, status } = {}) {
  const { where, params } = buildWhere({ q, status });
  const { rows } = await pool.query(`SELECT COUNT(*)::int AS total FROM trips ${where}`, params);
  return rows[0].total;
}

async function findById(id) {
  const { rows } = await pool.query(
    `SELECT t.*,
            d.id AS destination_id, d.name AS destination_name,
            d.country AS destination_country, d.latitude, d.longitude,
            td.visit_order, td.nights, td.cost
     FROM trips t
     LEFT JOIN trip_destinations td ON td.trip_id = t.id
     LEFT JOIN destinations d ON d.id = td.destination_id
     WHERE t.id = $1
     ORDER BY td.visit_order`,
    [id]
  );
  if (rows.length === 0) return null;

  const trip = toTrip(rows[0]);
  trip.destinations = rows
    .filter((row) => row.destination_id !== null)
    .map((row) => ({
      id: row.destination_id,
      name: row.destination_name,
      country: row.destination_country,
      latitude: row.latitude,
      longitude: row.longitude,
      visitOrder: row.visit_order,
      nights: row.nights,
      cost: row.cost,
    }));
  return trip;
}

async function create(trip) {
  const { rows } = await pool.query(
    `INSERT INTO trips (title, country, start_date, end_date, budget, status)
     VALUES ($1, $2, $3, $4, $5, $6)
     RETURNING *`,
    [trip.title, trip.country, trip.startDate, trip.endDate, trip.budget, trip.status]
  );
  return toTrip(rows[0]);
}

async function update(id, trip) {
  const { rows } = await pool.query(
    `UPDATE trips
     SET title = $1, country = $2, start_date = $3, end_date = $4,
         budget = $5, status = $6, updated_at = now()
     WHERE id = $7
     RETURNING *`,
    [trip.title, trip.country, trip.startDate, trip.endDate, trip.budget, trip.status, id]
  );
  return rows[0] ? toTrip(rows[0]) : null;
}

async function remove(id) {
  try {
    const { rowCount } = await pool.query('DELETE FROM trips WHERE id = $1', [id]);
    return rowCount > 0;
  } catch (err) {
    err.isDelete = true;
    throw err;
  }
}

module.exports = { findAll, count, findById, create, update, remove };
