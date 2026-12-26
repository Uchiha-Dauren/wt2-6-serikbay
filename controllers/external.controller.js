const weatherClient = require('../services/open-meteo.client');
const createHttpError = require('../lib/http-error');

async function weather(req, res) {
  const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';
  if (q.length < 2 || q.length > 100) {
    throw createHttpError(400, 'q must be a city name from 2 to 100 characters');
  }

  const { data, fromCache } = await weatherClient.getWeatherByCity(q);
  res.set('X-Cache', fromCache ? 'HIT' : 'MISS').json(data);
}

module.exports = { weather };
