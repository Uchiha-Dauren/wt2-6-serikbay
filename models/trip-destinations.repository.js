const { pool, withTransaction } = require('../db/pool');
const createHttpError = require('../lib/http-error');

function toTripDestination(row) {
  return {
    tripId: row.trip_id,
    destinationId: row.destination_id,
    visitOrder: row.visit_order,
    nights: row.nights,
    cost: row.cost,
    createdAt: row.created_at.toISOString(),
  };
}

async function findByTrip(tripId) {
  const { rows } = await pool.query(
    `SELECT td.*, d.name, d.country
     FROM trip_destinations td
     JOIN destinations d ON d.id = td.destination_id
     WHERE td.trip_id = $1
     ORDER BY td.visit_order`,
    [tripId]
  );
  return rows.map((row) => ({ ...toTripDestination(row), name: row.name, country: row.country }));
}

function addToTrip(tripId, { destinationId, nights, cost }) {
  return withTransaction(async (client) => {
    const trip = await client.query('SELECT id FROM trips WHERE id = $1 FOR UPDATE', [tripId]);
    if (trip.rowCount === 0) {
      throw createHttpError(404, `Trip not found: ${tripId}`);
    }

    const inserted = await client.query(
      `INSERT INTO trip_destinations (trip_id, destination_id, visit_order, nights, cost)
       SELECT $1, $2, COALESCE(MAX(visit_order), 0) + 1, $3, $4
       FROM trip_destinations
       WHERE trip_id = $1
       RETURNING *`,
      [tripId, destinationId, nights, cost]
    );

    const updated = await client.query(
      `UPDATE trips
       SET planned_cost = planned_cost + $1, updated_at = now()
       WHERE id = $2 AND planned_cost + $1 <= budget`,
      [cost, tripId]
    );
    if (updated.rowCount === 0) {
      throw createHttpError(409, 'Destination cost does not fit into the trip budget');
    }

    return toTripDestination(inserted.rows[0]);
  });
}

function removeFromTrip(tripId, destinationId) {
  return withTransaction(async (client) => {
    await client.query('SELECT id FROM trips WHERE id = $1 FOR UPDATE', [tripId]);

    const { rows } = await client.query(
      'DELETE FROM trip_destinations WHERE trip_id = $1 AND destination_id = $2 RETURNING cost',
      [tripId, destinationId]
    );
    if (rows.length === 0) return false;

    await client.query(
      'UPDATE trips SET planned_cost = planned_cost - $1, updated_at = now() WHERE id = $2',
      [rows[0].cost, tripId]
    );
    return true;
  });
}

module.exports = { findByTrip, addToTrip, removeFromTrip };
