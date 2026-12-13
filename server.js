'use strict';



const http = require('node:http');
const fs = require('node:fs/promises');
const path = require('node:path');

const { calculateTrip } = require('./lib/calculator');
const { validateTripInput, validateLimit } = require('./lib/validate');
const storage = require('./lib/storage');
const views = require('./lib/views');
const {
  send,
  sendHtml,
  sendJson,
  readBody,
  parseQuery,
  PayloadTooLargeError,
} = require('./lib/http-utils');

const PORT = process.env.PORT || 3000;
const PUBLIC_DIR = path.join(__dirname, 'public');


const ERROR_NAMES = {
  400: 'BadRequest',
  404: 'NotFound',
  405: 'MethodNotAllowed',
  413: 'PayloadTooLarge',
  500: 'InternalServerError',
};
const ERROR_TITLES = {
  400: 'Bad request',
  404: 'Page not found',
  405: 'Method not allowed',
  413: 'Payload too large',
  500: 'Server error',
};

function sendError(res, pathname, status, message, headers = {}) {
  if (pathname.startsWith('/api/')) {
    return sendJson(res, status, { error: ERROR_NAMES[status], message }, headers);
  }
  return sendHtml(res, status, views.renderError(status, ERROR_TITLES[status], message), headers);
}

function handleError(err, res, pathname) {
  if (res.headersSent) {
    res.destroy();
    return;
  }

  if (err instanceof PayloadTooLargeError) {
    return sendError(res, pathname, 413, 'The request body is larger than 10 KB.', {
      Connection: 'close',
    });
  }

  console.error(`[error] ${err.name}: ${err.message}`, err.cause ?? '');
  return sendError(res, pathname, 500, 'Something went wrong on the server.');
}



async function handleHome(req, res) {
  const template = await fs.readFile(path.join(PUBLIC_DIR, 'index.html'), 'utf8');
  sendHtml(res, 200, views.renderForm(template, { passengers: '1', tollCosts: '0' }));
}

async function handleStyle(req, res) {
  const css = await fs.readFile(path.join(PUBLIC_DIR, 'style.css'));
  send(res, 200, 'text/css; charset=utf-8', css);
}

async function handleCalculateForm(req, res) {
  const body = await readBody(req); 
  const raw = parseQuery(body); 
  const { ok, values, errors } = validateTripInput(raw);

  if (!ok) {
    const template = await fs.readFile(path.join(PUBLIC_DIR, 'index.html'), 'utf8');
    return sendHtml(res, 400, views.renderForm(template, raw, errors));
  }

  const result = calculateTrip(values);
  await storage.addEntry(values, result);
  const recent = await storage.getHistory(10); 
  sendHtml(res, 200, views.renderResult(values, result, recent));
}


function handleApiCalculate(req, res, url) {
  const { ok, values, errors } = validateTripInput(parseQuery(url.search));

  if (!ok) {
    return sendJson(res, 400, { error: 'ValidationError', details: errors });
  }

  const result = calculateTrip(values);
  sendJson(res, 200, { input: values, result, calculatedAt: new Date().toISOString() });
}


async function handleApiHistory(req, res, url) {
  const limit = validateLimit(parseQuery(url.search).limit);

  if (!limit.ok) {
    return sendJson(res, 400, { error: 'ValidationError', details: { limit: limit.error } });
  }

  sendJson(res, 200, await storage.getHistory(limit.value));
}

async function handleApiHistoryClear(req, res) {
  await storage.clearHistory();
  res.writeHead(204);
  res.end();
}

// GET /about
function handleAbout(req, res) {
  sendHtml(res, 200, views.renderAbout());
}



const routes = new Map([
  ['/', { GET: handleHome }],
  ['/style.css', { GET: handleStyle }],
  ['/calculate', { POST: handleCalculateForm }],
  ['/api/calculate', { GET: handleApiCalculate }],
  ['/api/history', { GET: handleApiHistory, DELETE: handleApiHistoryClear }],
  ['/about', { GET: handleAbout }],
]);


async function handleRequest(req, res) {
  const startedAt = Date.now();
  let url = null;
  res.on('finish', () => {
    const shownPath = url ? url.pathname : req.url;
    console.log(
      `${new Date().toISOString()} ${req.method} ${shownPath} ${res.statusCode} ${Date.now() - startedAt}ms`
    );
  });

  try {
    url = new URL(req.url, 'http://localhost'); 
  } catch {
    return sendError(res, '/', 400, 'The request URL is not valid.');
  }

  try {
    const route = routes.get(url.pathname);
    if (!route) {
      return sendError(res, url.pathname, 404, 'The page you asked for does not exist.');
    }

    const handler = Object.hasOwn(route, req.method) ? route[req.method] : undefined;
    if (!handler) {
      return sendError(
        res,
        url.pathname,
        405,
        `Method ${req.method} is not allowed for ${url.pathname}.`,
        { Allow: Object.keys(route).join(', ') }
      );
    }

    await handler(req, res, url);
  } catch (err) {
    handleError(err, res, url.pathname);
  }
}

const server = http.createServer(handleRequest);

server.listen(PORT, () => {
  console.log(`Server is running at http://localhost:${PORT}`);
});
