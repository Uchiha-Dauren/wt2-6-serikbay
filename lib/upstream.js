const createHttpError = require('./http-error');

const TIMEOUT_MS = 5000;
const CACHE_TTL_MS = 10 * 60 * 1000;
const CACHE_MAX_SIZE = 500;

const cache = new Map();

function readCache(key) {
  const entry = cache.get(key);
  if (!entry) return null;
  if (Date.now() - entry.savedAt > CACHE_TTL_MS) {
    cache.delete(key);
    return null;
  }
  return entry.data;
}

function writeCache(key, data) {
  if (cache.size >= CACHE_MAX_SIZE) {
    cache.delete(cache.keys().next().value);
  }
  cache.set(key, { data, savedAt: Date.now() });
}

async function requestJson(service, url, { headers = {}, notFoundMessage } = {}) {
  try {
    const response = await fetch(url, { headers, signal: AbortSignal.timeout(TIMEOUT_MS) });
    if (response.status === 404 && notFoundMessage) {
      throw createHttpError(404, notFoundMessage);
    }
    if (!response.ok) {
      throw new Error(`answered with status ${response.status}`);
    }
    return await response.json();
  } catch (err) {
    if (err.status === 404) throw err;
    console.error(`[${service}] ${err.name}: ${err.message}`);
    if (err.name === 'TimeoutError') {
      throw createHttpError(504, `${service} did not answer in time`);
    }
    throw createHttpError(502, `${service} is unavailable`);
  }
}

module.exports = { readCache, writeCache, requestJson };
