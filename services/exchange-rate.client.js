const createHttpError = require('../lib/http-error');
const { readCache, writeCache, requestJson } = require('../lib/upstream');

const BASE_URL = process.env.EXCHANGE_RATE_URL || 'https://open.er-api.com/v6';
const SERVICE = 'ExchangeRate-API';
const CACHE_KEY = 'rates:KZT';

async function getRates() {
  const cached = readCache(CACHE_KEY);
  if (cached) return { rates: cached, fromCache: true };

  const body = await requestJson(SERVICE, `${BASE_URL}/latest/KZT`);
  if (body?.result !== 'success' || !body.rates) {
    throw createHttpError(502, `${SERVICE} returned an unexpected answer`);
  }

  const rates = { updatedAt: body.time_last_update_utc, values: body.rates };
  writeCache(CACHE_KEY, rates);
  return { rates, fromCache: false };
}

async function getRateToKzt(currency) {
  const { rates, fromCache } = await getRates();
  const rate = Object.hasOwn(rates.values, currency) ? rates.values[currency] : null;
  if (!rate) {
    throw createHttpError(404, `Currency not found: ${currency}`);
  }

  return {
    data: { currency, rateToKzt: Number((1 / rate).toFixed(4)), updatedAt: rates.updatedAt },
    fromCache,
  };
}

module.exports = { getRateToKzt };
