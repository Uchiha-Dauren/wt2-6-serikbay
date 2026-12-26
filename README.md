# Travel Planner (Variant 6)

Assignment 3: API and Database Integration with PostgreSQL
Course: Web Technologies 2 (Back End)
Student: Dauren Serikbay (`254423`, group SE-2524)

Express 5 + EJS application for planning road trips. The JSON file from Assignment 2 is replaced with PostgreSQL. A trip has a budget and a list of stops, every stop is a visit to a place. Weather for the places comes from Open-Meteo.

## Setup

Requires Node.js 18+ and PostgreSQL 13+.

```bash
npm install
createdb travel_planner
cp .env.example .env
npm run db:setup
npm start
```

Put your own user and password into `DATABASE_URL` in `.env` before `npm run db:setup`. The script drops the three tables and creates them again with seed data, so it can be run at any time to reset the database.

`npm test` runs the unit tests, they do not need a database.

| Variable | Meaning |
|---|---|
| `PORT` | server port, 3000 by default |
| `DATABASE_URL` | PostgreSQL connection string |
| `OPEN_METEO_GEOCODING_URL` | base URL of the geocoding API |
| `OPEN_METEO_FORECAST_URL` | base URL of the forecast API |

## ER diagram

```mermaid
erDiagram
    trips ||--o{ trip_stops : "has"
    places ||--o{ trip_stops : "is visited in"

    trips {
        uuid id PK
        varchar title "UNIQUE with start_date"
        char country
        date start_date
        date end_date
        numeric budget
        numeric planned_cost
        varchar status
        timestamptz created_at
        timestamptz updated_at
    }

    trip_stops {
        uuid id PK
        uuid trip_id FK "UNIQUE with place_id"
        uuid place_id FK
        integer position
        integer nights
        numeric cost
        timestamptz created_at
    }

    places {
        uuid id PK
        varchar name "UNIQUE with country"
        char country
        numeric latitude
        numeric longitude
        timestamptz created_at
    }
```

- `trips` to `trip_stops` is 1:N, `places` to `trip_stops` is 1:N.
- `trips` to `places` is M:N through `trip_stops`: a trip visits many places, a place belongs to many trips.

### ON DELETE

| Foreign key | Rule | Reason |
|---|---|---|
| `trip_stops.trip_id` | `RESTRICT` | Stops hold planned costs. A trip with a plan should not disappear because of one wrong click, so its stops are removed first. |
| `trip_stops.place_id` | `RESTRICT` | A place is shared by many trips. Deleting it would break the route and `planned_cost` of other trips. |

`CASCADE` would silently delete the plan. `SET NULL` does not fit because a stop without a trip or a place has no meaning.

### Constraints and indexes

- `CHECK`: `end_date >= start_date`, `budget >= 0`, `planned_cost` between 0 and `budget`, `status IN ('planned', 'ongoing', 'done')`, country is two capital letters, `nights >= 0`, `cost >= 0`, `position > 0`, coordinate ranges.
- `UNIQUE`: `(title, start_date)` in `trips`, `(name, country)` in `places`, `(trip_id, place_id)` in `trip_stops`.
- Indexes: both foreign keys, `trips.country`, `trips.start_date` and a trigram index on `trips.title`. A normal B-tree index does not help with `ILIKE '%text%'`, that is why `pg_trgm` is used.

## Why pg and not Sequelize

The project has three tables and a few queries, and the report, the `FOR UPDATE` lock and the `JOIN` are easier to read as plain SQL. User values are always passed as `$1, $2, ...`. A sort column cannot be a parameter, so it is taken from a whitelist in `models/trips.repository.js`.

The pool is created once in `db/pool.js` and closed on `SIGINT` / `SIGTERM` in `server.js`.

## API

| Method | Path | Body / params | Success | Errors |
|---|---|---|---|---|
| GET | `/api/trips` | `q`, `status`, `sort`, `order`, `page`, `limit` (max 50) | 200 `{ data, meta }` | 400 |
| GET | `/api/trips/:id` | `include=external` adds weather to stops | 200 | 400, 404 |
| POST | `/api/trips` | `title`, `country`, `startDate`, `endDate`, `budget`, `status` | 201 + `Location` | 400, 409 |
| PUT | `/api/trips/:id` | same as POST | 200 | 400, 404, 409 |
| DELETE | `/api/trips/:id` | | 204 | 400, 404, 409 |
| GET | `/api/trips/:id/stops` | | 200 array | 400, 404 |
| POST | `/api/trips/:id/stops` | `placeId`, `cost`, `nights` (1 by default) | 201 | 400, 404, 409 |
| DELETE | `/api/trips/:id/stops/:stopId` | | 204 | 400, 404 |
| GET | `/api/places` | | 200 array | |
| GET | `/api/reports/costs-by-country` | `from`, `to` (trip start date) | 200 array | 400 |
| GET | `/api/external/weather` | `q` (city name) | 200 | 400, 404, 502, 504 |
| GET | `/api/calculate` | calculator values from Assignment 1 | 200 | 400 |

`sort` is one of `title`, `country`, `startDate`, `endDate`, `budget`, `status`.

Pages from Assignment 2 (`/trips`, `/trips/new`, `/trips/:id`, `/trips/:id/edit`, `/calculator`, `/about`) work on top of the database.

### Database errors

| Code | HTTP |
|---|---|
| `23505` unique violation | 409 |
| `23503` foreign key violation | 400 for an unknown reference, 409 on delete |
| `23001` restrict violation (used instead of `23503` by newer PostgreSQL versions) | 409 |
| `23514` check violation | 400 |
| `22P02` invalid input syntax | 400 |

The mapping is in `lib/db-errors.js` and is called by the error handler. The original message is only written to the server log.

### Changes in Assignment 2 code

- `controllers/trips.controller.js`: new JSON handlers. The create and update pages map database errors, so a duplicate trip shows the form again with a message.
- `services/trips.service.js`: search, filter and sort moved from JavaScript to SQL.
- `controllers/calculator.controller.js`: read wrong property names from `lib/validate.js`, so every calculation returned 400. Fixed.
- `views/trips/show.ejs`: planned cost and a table of stops.

## Transaction

`POST /api/trips/:id/stops` changes `trip_stops` and `trips` together (`models/trip-stops.repository.js`):

```sql
BEGIN;

SELECT id FROM trips WHERE id = $1 FOR UPDATE;

INSERT INTO trip_stops (trip_id, place_id, position, nights, cost)
SELECT $1, $2, COALESCE(MAX(position), 0) + 1, $3, $4
FROM trip_stops
WHERE trip_id = $1
RETURNING *;

UPDATE trips
SET planned_cost = planned_cost + $1, updated_at = now()
WHERE id = $2 AND planned_cost + $1 <= budget;

COMMIT;
```

If the stop does not fit into the budget, the `UPDATE` changes no rows, the server runs `ROLLBACK` and answers 409. The stop inserted one step earlier is not saved. `FOR UPDATE` makes parallel requests for the same trip wait for each other. Deleting a stop uses a transaction too and gives the cost back.

## Report

`GET /api/reports/costs-by-country?from=2026-01-01&to=2026-12-31`

```sql
SELECT p.country,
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
ORDER BY "totalCost" DESC;
```

`INNER JOIN` is used because countries without stops have no costs to show.

## External API

[Open-Meteo](https://open-meteo.com/) geocoding and forecast, no key is needed. The client is `services/open-meteo.client.js`.

| Field | Source |
|---|---|
| `city`, `country`, `latitude`, `longitude` | geocoding |
| `temperatureC` | forecast, rounded on the server |
| `windSpeedKmh`, `precipitationMm`, `observedAt` | forecast |
| `roadRisk` | computed on the server from temperature, wind and precipitation: `low`, `medium` or `high` |

- Timeout is 5 seconds. Bad input gives 400, unknown city 404, upstream error or invalid JSON 502, timeout 504.
- Successful answers are kept in a `Map` for 10 minutes. The `X-Cache` header shows `HIT` or `MISS`.
- `GET /api/trips/:id?include=external` adds `weather` to every stop. If Open-Meteo is down, the trip is still returned and `weather` is `null`.

## Postman

Import both files from `postman/` and select the `Travel Planner local` environment. The 502 test needs a second server with a wrong API address:

```bash
npm start
PORT=3001 OPEN_METEO_GEOCODING_URL=http://localhost:5999 npm start
```

Run the whole collection from top to bottom, the ids are saved into collection variables.
