const createHttpError = require('../lib/http-error');
const { readCache, writeCache, requestJson } = require('../lib/upstream');

const BASE_URL = process.env.REST_COUNTRIES_URL || 'https://api.restcountries.com/countries/v5';
const SERVICE = 'REST Countries';

async function getCountry(code) {
  const key = `country:${code}`;
  const cached = readCache(key);
  if (cached) return { data: cached, fromCache: true };

  const notFoundMessage = `Country not found: ${code}`;
  const params = new URLSearchParams({
    response_fields: 'names.common,codes.alpha_2,capitals,currencies,languages',
  });
  const body = await requestJson(SERVICE, `${BASE_URL}/codes.alpha_2/${code}?${params}`, {
    headers: { Authorization: `Bearer ${process.env.REST_COUNTRIES_API_KEY || ''}` },
    notFoundMessage,
  });

  const objects = body?.data?.objects;
  if (!Array.isArray(objects)) {
    throw createHttpError(502, `${SERVICE} returned an unexpected answer`);
  }
  if (objects.length === 0) {
    throw createHttpError(404, notFoundMessage);
  }

  const [country] = objects;
  const capitals = country.capitals || [];
  const capital = capitals.find((item) => item.primary) || capitals[0];
  const currency = (country.currencies || [])[0];
  const data = {
    code,
    name: country.names?.common || code,
    capital: capital?.name || null,
    currency: currency?.code || null,
    currencyName: currency?.name || null,
    languages: (country.languages || []).map((language) => language.name),
  };

  writeCache(key, data);
  return { data, fromCache: false };
}

module.exports = { getCountry };
