const { pool, withTransaction } = require('../db/pool');
const createHttpError = require('../lib/http-error');

function toStop(row) {
  return {
    id: row.id,
    tripId: row.trip_id,
    placeId: row.place_id,
    position: row.position,
    nights: row.nights,
    cost: row.cost,
    createdAt: row.created_at.toISOString(),
  };
}

async function findByTrip(tripId) {
  const { rows } = await pool.query(
    `SELECT s.*, p.name AS place_name, p.country AS place_country
     FROM trip_stops s
     JOIN places p ON p.id = s.place_id
     WHERE s.trip_id = $1
     ORDER BY s.position`,
    [tripId]
  );
  return rows.map((row) => ({
    ...toStop(row),
    placeName: row.place_name,
    placeCountry: row.place_country,
  }));
}

function addToTrip(tripId, { placeId, nights, cost }) {
  return withTransaction(async (client) => {
    const trip = await client.query('SELECT id FROM trips WHERE id = $1 FOR UPDATE', [tripId]);
    if (trip.rowCount === 0) {
      throw createHttpError(404, `Trip not found: ${tripId}`);
    }

    const stop = await client.query(
      `INSERT INTO trip_stops (trip_id, place_id, position, nights, cost)
       SELECT $1, $2, COALESCE(MAX(position), 0) + 1, $3, $4
       FROM trip_stops
       WHERE trip_id = $1
       RETURNING *`,
      [tripId, placeId, nights, cost]
    );

    const updated = await client.query(
      `UPDATE trips
       SET planned_cost = planned_cost + $1, updated_at = now()
       WHERE id = $2 AND planned_cost + $1 <= budget`,
      [cost, tripId]
    );
    if (updated.rowCount === 0) {
      throw createHttpError(409, 'Stop cost does not fit into the trip budget');
    }

    return toStop(stop.rows[0]);
  });
}

function removeFromTrip(tripId, stopId) {
  return withTransaction(async (client) => {
    await client.query('SELECT id FROM trips WHERE id = $1 FOR UPDATE', [tripId]);

    const { rows } = await client.query(
      'DELETE FROM trip_stops WHERE id = $1 AND trip_id = $2 RETURNING cost',
      [stopId, tripId]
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
