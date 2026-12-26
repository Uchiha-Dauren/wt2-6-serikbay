const weatherClient = require('../services/open-meteo.client');
const ratesClient = require('../services/exchange-rate.client');
const countryService = require('../services/country.service');
const createHttpError = require('../lib/http-error');

function readQuery(req, pattern, message) {
  const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';
  if (!pattern.test(q)) throw createHttpError(400, message);
  return q;
}

function sendResult(res, { data, fromCache }) {
  res.set('X-Cache', fromCache ? 'HIT' : 'MISS').json(data);
}

async function weather(req, res) {
  const city = readQuery(req, /^.{2,100}$/, 'q must be a city name from 2 to 100 characters');
  sendResult(res, await weatherClient.getWeatherByCity(city));
}

async function country(req, res) {
  const code = readQuery(req, /^[a-z]{2}$/i, 'q must be a 2-letter country code');
  sendResult(res, await countryService.getCountryWithRate(code.toUpperCase()));
}

async function rate(req, res) {
  const currency = readQuery(req, /^[a-z]{3}$/i, 'q must be a 3-letter currency code');
  sendResult(res, await ratesClient.getRateToKzt(currency.toUpperCase()));
}

module.exports = { weather, country, rate };
