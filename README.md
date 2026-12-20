# Travel Planner (Variant 6)

Assignment 2 — **Web Application Architecture with Express**
Course: Web Technologies 2 (Back End)
Student: Dauren Serikbay (`254423`, Group SE-2524)

A server-rendered web application built with **Express 5** and **EJS** following the **MVC + Service/Repository** architecture. Users can create, read, update, delete, search, filter, and sort road trips stored in a JSON file (`data/trips.json`). The **Assignment 1 Road-Trip Cost Calculator** is preserved and integrated as a feature (`/calculator` and `/api/calculate`).

## Dependencies

- `express` (`5.x`) — routing, middleware chain, HTTP utilities
- `ejs` — server-side HTML templating with automatic XSS escaping

No third-party loggers, validators, or extra runtime packages are used.

## Install and run

Requires **Node.js 18 or newer** (`node --version`).

```bash
npm install        # installs express and ejs
npm start          # starts the server on http://localhost:3000
npm run dev        # starts with node --watch server.js (auto-restart)
npm test           # runs A1 unit tests (node --test)

PORT=4000 npm start              # macOS / Linux
$env:PORT=4000; npm start        # Windows PowerShell


Middleware order in app.js
Parsers & static files (express.urlencoded, express.json, express.static)

Custom request logger

Routers (/, /trips, /calculator, /api)

notFound (404 handler)

errorHandler (4-parameter central error handler)




Field,Type,Validation
id,UUID,Auto-generated via crypto.randomUUID()
title,string,"Required, 2–120 characters"
country,string,"Required, 2-letter ISO code (e.g. KZ, JP, CH)"
startDate,date,"Required, YYYY-MM-DD"
endDate,date,"Required, YYYY-MM-DD"
budget,number,"Required, 0 to 100000000 (KZT)"
status,enum,"Required, one of: planned, ongoing, done"
createdAt,ISO string,Auto-generated
updatedAt,ISO string,Auto-updated




Method,Path,Purpose,Success,Errors
GET,/,Home page with domain overview and links,200,—
GET,/trips,"List with search (?q=), filter (?status=), sort (?sort=&order=)",200,400 for invalid query values
GET,/trips/new,Empty create form,200,—
POST,/trips,Create a new trip,303 redirect to /trips/:id?msg=created,400 form with errors and entered values
GET,/trips/:id,Trip details,200,404 page
GET,/trips/:id/edit,Pre-filled edit form,200,404 page
POST,/trips/:id,Update trip,303 redirect to /trips/:id?msg=updated,"400, 404"
POST,/trips/:id/delete,Delete trip (with browser confirm()),303 redirect to /trips?msg=deleted,404
GET,/calculator,A1 Road-Trip Cost Calculator as an EJS view,200,400
GET,/about,"Name, Student ID (254423), Variant 6, Travel Planner",200,—



