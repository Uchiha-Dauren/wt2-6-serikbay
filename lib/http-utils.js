'use strict';

const MAX_BODY_BYTES = 10 * 1024; 

class PayloadTooLargeError extends Error {
  constructor(maxBytes) {
    super(`Request body is larger than ${maxBytes} bytes`);
    this.name = 'PayloadTooLargeError';
    this.statusCode = 413;
  }
}

function send(res, statusCode, contentType, body, headers = {}) {
  res.writeHead(statusCode, {
    'Content-Type': contentType,
    'Content-Length': Buffer.byteLength(body),
    'X-Content-Type-Options': 'nosniff', // browser must trust our Content-Type
    ...headers,
  });
  res.end(body);
}


function sendHtml(res, statusCode, html, headers = {}) {
  send(res, statusCode, 'text/html; charset=utf-8', html, headers);
}

/** Send any JavaScript value as JSON. */
function sendJson(res, statusCode, data, headers = {}) {
  send(res, statusCode, 'application/json; charset=utf-8', JSON.stringify(data), headers);
}


function readBody(req, maxBytes = MAX_BODY_BYTES) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let received = 0;

   
    let tooLarge = Number(req.headers['content-length']) > maxBytes;
    if (tooLarge) reject(new PayloadTooLargeError(maxBytes));

    req.on('data', (chunk) => {
      if (tooLarge) return; 
      received += chunk.length;
      if (received > maxBytes) {
        tooLarge = true;
        chunks.length = 0; 
        reject(new PayloadTooLargeError(maxBytes));
        return;
      }
      chunks.push(chunk);
    });

    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
    req.on('error', reject);
  });
}


function parseQuery(queryString) {
  return Object.fromEntries(new URLSearchParams(queryString));
}

module.exports = {
  send,
  sendHtml,
  sendJson,
  readBody,
  parseQuery,
  PayloadTooLargeError,
  MAX_BODY_BYTES,
};
