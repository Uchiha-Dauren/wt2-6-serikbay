const createHttpError = require('../lib/http-error');
const { readCache, writeCache, requestJson } = require('../lib/upstream');

const GEOCODING_URL = process.env.OPEN_METEO_GEOCODING_URL || 'https://geocoding-api.open-meteo.com/v1';
const FORECAST_URL = process.env.OPEN_METEO_FORECAST_URL || 'https://api.open-meteo.com/v1';
const SERVICE = 'Open-Meteo';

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

  const params = new URLSearchParams({
    latitude,
    longitude,
    current: 'temperature_2m,precipitation,wind_speed_10m',
    timezone: 'auto',
  });
  const body = await requestJson(SERVICE, `${FORECAST_URL}/forecast?${params}`);
  if (typeof body?.current?.temperature_2m !== 'number') {
    throw createHttpError(502, `${SERVICE} returned an unexpected answer`);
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

  const params = new URLSearchParams({ name: city, count: 1 });
  const body = await requestJson(SERVICE, `${GEOCODING_URL}/search?${params}`);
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
