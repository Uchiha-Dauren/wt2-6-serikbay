# Road-Trip Cost Calculator (Variant 6: Travel Planner)

Assignment 1 — **Server-Side Programming Fundamentals with Node.js**
Course: Web Technologies 2 (Back End)
Student: Dauren Serikbay — Student ID: `<YOUR_STUDENT_ID>`

A web app built with **pure Node.js** (built-in modules only: `http`, `fs/promises`, `url`, `crypto`, `path`, `node:test`, `node:assert`). There are **no runtime dependencies**: no Express, no body-parser, no third-party packages.

## Variant 6 details

**Domain:** Travel Planner (road-trip cost calculator). Money is in KZT.

| Input | Type | Rule |
|---|---|---|
| `distance` | number | > 0, km (max 100000) |
| `consumption` | number | > 0, L/100 km (max 100) |
| `fuelPrice` | number | > 0, KZT per litre (max 10000) |
| `passengers` | integer | >= 1 (max 100) |
| `tollCosts` | number | >= 0, KZT, default 0 (max 10000000) |

**Formulas** (intermediate values are never rounded; only the final outputs are rounded to 2 decimals):

```
fuelNeeded       = (distance / 100) * consumption
totalCost        = fuelNeeded * fuelPrice + tollCosts
costPerPassenger = totalCost / passengers
roundTripCost    = totalCost * 2
```

**Trip category** (shown as a coloured badge *and* a text label):

| Category | Colour | Rule |
|---|---|---|
| `budget` | green | `totalCost < 15000` |
| `standard` | yellow | `15000 <= totalCost <= 50000` |
| `expensive` | red | `totalCost > 50000` |

## Install and run

Requires **Node.js 18 or newer** (check with `node --version`).

```bash
npm install        # nothing to download (no dependencies), but it is harmless
npm start          # starts the server on http://localhost:3000
npm run dev        # same, but restarts automatically when a .js file changes
npm test           # runs the unit tests (node --test)
```

Use another port with the `PORT` environment variable:

```bash
PORT=4000 npm start              # macOS / Linux
$env:PORT=4000; npm start        # Windows PowerShell
```

## Project structure

```
server.js              HTTP server, route table, request logging, error handling
lib/calculator.js      pure calculateTrip(input), no I/O
lib/validate.js        server-side validation -> { ok, values, errors }
lib/storage.js         async data/history.json with a promise queue
lib/http-utils.js      sendHtml, sendJson, readBody (10 KB limit), parseQuery
lib/views.js           HTML pages built on the server (result, about, errors, form filling)
public/index.html      calculator form (template) + mandatory footer
public/style.css       responsive styles (works from 360 px wide screens)
tests/                 unit tests (node:test + node:assert)
data/history.json      created automatically on first use
```

## Endpoints

| Method | Path | Success | Errors |
|---|---|---|---|
| GET | `/` | `200` HTML calculator form + link to history | |
| GET | `/style.css` | `200` `text/css` | |
| POST | `/calculate` | `200` HTML result page (badge, "Calculate again", last 10 records) | `400` HTML form with messages and preserved input; `413` body > 10 KB |
| GET | `/api/calculate` | `200` JSON `{ input, result, calculatedAt }` | `400` JSON `{ "error": "ValidationError", "details": { field: message } }` |
| GET | `/api/history?limit=` | `200` JSON array, newest first (`limit` 1–100, default 20) | `400` for an invalid limit |
| DELETE | `/api/history` | `204` empty body | |
| GET | `/about` | `200` HTML: name, Student ID, Variant 6, Travel Planner | |
| any | unknown path | | `404` (JSON for `/api/*`, HTML otherwise) |
| any | known path, wrong method | | `405` with an `Allow` header |

Any unexpected server problem (for example a corrupted `history.json`) returns a generic `500`; details are written only to the server console.

### Try it with curl

```bash
# JSON API (valid)
curl "http://localhost:3000/api/calculate?distance=300&consumption=7.5&fuelPrice=280&passengers=3&tollCosts=2000"


```

The browser blocks invalid values before sending the form (client-side validation), so to see the server-side `400` page use `curl` as above or remove the `required` attribute in DevTools.

## Screenshots

> TODO: add your own screenshots to `docs/screenshots/` and keep these links.

| Page | Screenshot |
|---|---|
| Home page (empty form) | `![Home page](docs/screenshots/home.png)` |
| Validation errors (400) | `![Validation errors](docs/screenshots/errors.png)` |
| Result page with badge and history | `![Result page](docs/screenshots/result.png)` |
| About page | `![About page](docs/screenshots/about.png)` |
| Mobile view (360 px) | `![Mobile view](docs/screenshots/mobile.png)` |
| Unit tests passing (`npm test`) | `![Tests](docs/screenshots/tests.png)` |

## Decisions

I used CommonJS (`require` / `module.exports`) in every file so the module syntax is consistent, and I kept `calculateTrip` a pure function so it can be unit-tested without starting a server. Validation checks the raw strings before calling `Number()`, so an empty field is reported as missing instead of silently becoming 0, and all field errors are returned at once. Every read and write of `data/history.json` goes through one promise queue, so two requests at the same moment cannot overwrite each other's records. All routes live in one `Map`, which makes it easy to tell 404 (unknown path) from 405 (known path, wrong method) and to build the `Allow` header. Only the HTML form (`POST /calculate`) saves history, because `GET /api/calculate` should have no side effects.

## Notes

- Replace the `<YOUR_STUDENT_ID>` placeholder with your real ID: footer of `public/index.html`, `STUDENT_ID` in `lib/views.js`, and this README. (Search the project for `YOUR_STUDENT_ID`.)
- Extra tests for the validation module are in `tests/validate.test.js`.
# wt2-6-serikbay
