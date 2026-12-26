const createHttpError = require('../lib/http-error');

const GEOCODING_URL = process.env.OPEN_METEO_GEOCODING_URL || 'https://geocoding-api.open-meteo.com/v1';
const FORECAST_URL = process.env.OPEN_METEO_FORECAST_URL || 'https://api.open-meteo.com/v1';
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

async function requestJson(baseUrl, path, params) {
  const url = `${baseUrl}${path}?${new URLSearchParams(params)}`;
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(TIMEOUT_MS) });
    if (!response.ok) {
      throw new Error(`Open-Meteo answered with status ${response.status}`);
    }
    return await response.json();
  } catch (err) {
    console.error(`[open-meteo] ${err.name}: ${err.message}`);
    if (err.name === 'TimeoutError') {
      throw createHttpError(504, 'Weather service did not answer in time');
    }
    throw createHttpError(502, 'Weather service is unavailable');
  }
}

function getRoadRisk({ temperatureC, windSpeedKmh, precipitationMm }) {
  if (windSpeedKmh >= 60 || precipitationMm >= 5 || (temperatureC <= 0 && precipitationMm > 0)) {
    return 'high';
  }
  if (windSpeedKmh >= 35 || precipitationMm > 0 || temperatureC <= -20) {
    return 'medium';
  }
  return 'low';
}

async function getCurrentWeather(latitude, longitude) {
  const key = `weather:${latitude},${longitude}`;
  const cached = readCache(key);
  if (cached) return cached;

  const body = await requestJson(FORECAST_URL, '/forecast', {
    latitude,
    longitude,
    current: 'temperature_2m,precipitation,wind_speed_10m',
    timezone: 'auto',
  });
  if (typeof body?.current?.temperature_2m !== 'number') {
    throw createHttpError(502, 'Weather service returned an unexpected answer');
  }

  const weather = {
    temperatureC: Math.round(body.current.temperature_2m),
    windSpeedKmh: body.current.wind_speed_10m,
    precipitationMm: body.current.precipitation,
    observedAt: body.current.time,
  };
  weather.roadRisk = getRoadRisk(weather);

  writeCache(key, weather);
  return weather;
}

async function getWeatherByCity(city) {
  const key = `city:${city.toLowerCase()}`;
  const cached = readCache(key);
  if (cached) return { data: cached, fromCache: true };

  const body = await requestJson(GEOCODING_URL, '/search', { name: city, count: 1 });
  const place = body?.results?.[0];
  if (!place) {
    throw createHttpError(404, `City not found: ${city}`);
  }

  const weather = await getCurrentWeather(place.latitude, place.longitude);
  const data = {
    city: place.name,
    country: place.country_code || null,
    latitude: place.latitude,
    longitude: place.longitude,
    ...weather,
  };

  writeCache(key, data);
  return { data, fromCache: false };
}

module.exports = { getCurrentWeather, getWeatherByCity, getRoadRisk };
