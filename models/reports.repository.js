const { pool } = require('../db/pool');

async function costsByCountry({ from = null, to = null }) {
  const { rows } = await pool.query(
    `SELECT p.country,
            COUNT(DISTINCT t.id)::int AS "tripsCount",
            COUNT(s.id)::int AS "stopsCount",
            SUM(s.nights)::int AS "totalNights",
            SUM(s.cost) AS "totalCost",
            ROUND(AVG(s.cost), 2) AS "averageStopCost"
     FROM trip_stops s
     JOIN trips t ON t.id = s.trip_id
     JOIN places p ON p.id = s.place_id
     WHERE ($1::date IS NULL OR t.start_date >= $1::date)
       AND ($2::date IS NULL OR t.start_date <= $2::date)
     GROUP BY p.country
     ORDER BY "totalCost" DESC`,
    [from, to]
  );
  return rows;
}

module.exports = { costsByCountry };
