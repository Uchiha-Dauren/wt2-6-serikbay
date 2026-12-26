# AI usage

Tool: Claude (Anthropic).

Claude was given the assignment text and the Assignment 2 repository and generated the first version of this assignment:

- `db/schema.sql`, `db/seed.sql`, `db/setup.js`, `db/pool.js`
- repositories, services, controllers and routes for trips, stops, places and the report
- error mapping in `lib/db-errors.js`
- `services/open-meteo.client.js` and its tests
- the Postman collection and `README.md`

It also found and fixed the calculator bug left from Assignment 2.

Claude ran the unit tests and the Postman collection against a local PostgreSQL 16. Open-Meteo was replaced with a mock server in these runs.
