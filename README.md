# Travel Planner (Variant 6)

Assignment 3: API and Database Integration with PostgreSQL
Course: Web Technologies 2 (Back End)
Student: Dauren Serikbay (`254423`, group SE-2524)

Express 5 + EJS application for planning road trips. The JSON file from Assignment 2 is replaced with PostgreSQL. A trip has a budget and an ordered list of destinations. Weather, country data and currency rates come from external APIs.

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
| `OPEN_METEO_GEOCODING_URL` | base URL of Open-Meteo geocoding |
| `OPEN_METEO_FORECAST_URL` | base URL of Open-Meteo forecast |
| `REST_COUNTRIES_URL` | base URL of REST Countries v5 |
| `REST_COUNTRIES_API_KEY` | free key from https://restcountries.com/sign-up |
| `EXCHANGE_RATE_URL` | base URL of ExchangeRate-API |

## ER diagram

```mermaid
erDiagram
    trips ||--o{ trip_destinations : "has"
    destinations ||--o{ trip_destinations : "is visited in"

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

    trip_destinations {
        uuid id PK
        uuid trip_id FK "UNIQUE with destination_id"
        uuid destination_id FK
        integer visit_order "UNIQUE with trip_id"
        integer nights
        numeric cost
        timestamptz created_at
    }

    destinations {
        uuid id PK
        varchar name "UNIQUE with country"
        char country
        numeric latitude
        numeric longitude
        timestamptz created_at
    }
```

- `trips` to `trip_destinations` is 1:N, `destinations` to `trip_destinations` is 1:N.
- `trips` to `destinations` is M:N through `trip_destinations`: a trip visits many destinations, a destination belongs to many trips. `visit_order` keeps the order of visits.

### ON DELETE

| Foreign key | Rule | Reason |
|---|---|---|
| `trip_destinations.trip_id` | `RESTRICT` | The rows hold the planned route and costs. A trip with a plan should not disappear because of one wrong click, so its destinations are removed first. |
| `trip_destinations.destination_id` | `RESTRICT` | A destination is shared by many trips. Deleting it would break the route and `planned_cost` of other trips. |

`CASCADE` would silently delete the plan. `SET NULL` does not fit because a visit without a trip or a destination has no meaning.

### Constraints and indexes

- `CHECK`: `end_date >= start_date`, `budget >= 0`, `planned_cost` between 0 and `budget`, `status IN ('planned', 'ongoing', 'done')`, country is two capital letters, `nights >= 0`, `cost >= 0`, `visit_order > 0`, coordinate ranges.
- `UNIQUE`: `(title, start_date)` in `trips`, `(name, country)` in `destinations`, `(trip_id, destination_id)` and `(trip_id, visit_order)` in `trip_destinations`.
- Indexes: both foreign keys, `trips.country`, `trips.start_date` and a trigram index on `trips.title`. A normal B-tree index does not help with `ILIKE '%text%'`, that is why `pg_trgm` is used.

`cost` and `planned_cost` are added to the variant tables to check the plan against the trip budget.

## Why pg and not Sequelize

The project has three tables and a few queries, and the report, the `FOR UPDATE` lock and the `JOIN` are easier to read as plain SQL. User values are always passed as `$1, $2, ...`. A sort column cannot be a parameter, so it is taken from a whitelist in `models/trips.repository.js`.

The pool is created once in `db/pool.js` and closed on `SIGINT` / `SIGTERM` in `server.js`.

## API

| Method | Path | Body / params | Success | Errors |
|---|---|---|---|---|
| GET | `/api/trips` | `q`, `status`, `sort`, `order`, `page`, `limit` (max 50) | 200 `{ data, meta }` | 400 |
| GET | `/api/trips/:id` | `include=external` adds weather, country and local budget | 200 | 400, 404 |
| POST | `/api/trips` | `title`, `country`, `startDate`, `endDate`, `budget`, `status` | 201 + `Location` | 400, 409 |
| PUT | `/api/trips/:id` | same as POST | 200 | 400, 404, 409 |
| DELETE | `/api/trips/:id` | | 204 | 400, 404, 409 |
| GET | `/api/trips/:id/destinations` | | 200 array | 400, 404 |
| POST | `/api/trips/:id/destinations` | `destinationId`, `cost`, `nights` (1 by default) | 201 | 400, 404, 409 |
| DELETE | `/api/trips/:id/destinations/:destinationId` | | 204 | 400, 404 |
| GET | `/api/destinations` | | 200 array | |
| GET | `/api/reports/costs-by-country` | `from`, `to` (trip start date) | 200 array | 400 |
| GET | `/api/external/weather` | `q` (city name) | 200 | 400, 404, 502, 504 |
| GET | `/api/external/country` | `q` (2-letter country code) | 200 | 400, 404, 502, 504 |
| GET | `/api/external/rate` | `q` (3-letter currency code) | 200 | 400, 404, 502, 504 |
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
- `views/trips/show.ejs`: planned cost and a table of destinations.

## Transaction

`POST /api/trips/:id/destinations` changes `trip_destinations` and `trips` together (`models/trip-destinations.repository.js`):

```sql
BEGIN;

SELECT id FROM trips WHERE id = $1 FOR UPDATE;

INSERT INTO trip_destinations (trip_id, destination_id, visit_order, nights, cost)
SELECT $1, $2, COALESCE(MAX(visit_order), 0) + 1, $3, $4
FROM trip_destinations
WHERE trip_id = $1
RETURNING *;

UPDATE trips
SET planned_cost = planned_cost + $1, updated_at = now()
WHERE id = $2 AND planned_cost + $1 <= budget;

COMMIT;
```

If the destination does not fit into the budget, the `UPDATE` changes no rows, the server runs `ROLLBACK` and answers 409. The row inserted one step earlier is not saved. `FOR UPDATE` makes parallel requests for the same trip wait for each other. Removing a destination uses a transaction too and gives the cost back.

## Report

`GET /api/reports/costs-by-country?from=2026-01-01&to=2026-12-31`

```sql
SELECT d.country,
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
ORDER BY "totalCost" DESC;
```

`INNER JOIN` is used because countries without planned visits have no costs to show.

## External APIs

| Endpoint | API | Fields |
|---|---|---|
| `/api/external/weather` | [Open-Meteo](https://open-meteo.com/), no key | `city`, `country`, `latitude`, `longitude`, `temperatureC`, `windSpeedKmh`, `precipitationMm`, `observedAt`, `roadRisk` |
| `/api/external/country` | [REST Countries](https://restcountries.com/) v5, free key | `code`, `name`, `capital`, `currency`, `currencyName`, `languages`, `rateToKzt` |
| `/api/external/rate` | [Rates By Exchange Rate API](https://www.exchangerate-api.com), no key | `currency`, `rateToKzt`, `updatedAt` |

Computed on the server: rounded `temperatureC`, `roadRisk` (`low`, `medium`, `high` from temperature, wind and precipitation), `rateToKzt` (KZT for one unit of the currency) and `budgetInLocalCurrency`.

The variant card says that REST Countries needs no key. The versions without a key were shut down, so v5 is used and the key is read from `.env`.

- Clients are `services/open-meteo.client.js`, `services/rest-countries.client.js` and `services/exchange-rate.client.js`. The timeout, the error mapping and the cache are shared in `lib/upstream.js`.
- Timeout is 5 seconds. Bad input gives 400, unknown value 404, upstream error or invalid JSON 502, timeout 504.
- Successful answers are kept in a `Map` for 10 minutes. The `X-Cache` header shows `HIT` or `MISS`.
- `GET /api/trips/:id?include=external` adds `weather` to every destination and `external` with the country and the budget in local currency. If an API is down, the trip is still returned with `null` in that place.

## Postman

Import both files from `postman/` and select the `Travel Planner local` environment. The 502 test needs a second server with a wrong API address:

```bash
npm start
PORT=3001 OPEN_METEO_GEOCODING_URL=http://localhost:5999 npm start
```

Run the whole collection from top to bottom, the ids are saved into collection variables.
