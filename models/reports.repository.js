const { pool } = require('../db/pool');

async function costsByCountry({ from = null, to = null }) {
  const { rows } = await pool.query(
    `SELECT d.country,
            COUNT(DISTINCT t.id)::int AS "tripsCount",
            COUNT(td.id)::int AS "visitsCount",
            SUM(td.nights)::int AS "totalNights",
            SUM(td.cost) AS "totalCost",
            ROUND(AVG(td.cost), 2) AS "averageCost"
     FROM trip_destinations td
     JOIN trips t ON t.id = td.trip_id
     JOIN destinations d ON d.id = td.destination_id
     WHERE ($1::date IS NULL OR t.start_date >= $1::date)
       AND ($2::date IS NULL OR t.start_date <= $2::date)
     GROUP BY d.country
     ORDER BY "totalCost" DESC`,
    [from, to]
  );
  return rows;
}

module.exports = { costsByCountry };
