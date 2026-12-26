# AI usage

Tool: Claude (Anthropic).

Claude was given the assignment text and the Assignment 2 repository and generated the first version of this assignment:

- `db/schema.sql`, `db/seed.sql`, `db/setup.js`, `db/pool.js`
- repositories, services, controllers and routes for trips, destinations and the report
- error mapping in `lib/db-errors.js`
- clients for Open-Meteo, REST Countries and ExchangeRate-API and their tests
- the Postman collection and `README.md`

I set up PostgreSQL 17 locally, ran the project and checked the trips page
and the three external endpoints (weather, country, rate) with the real APIs.