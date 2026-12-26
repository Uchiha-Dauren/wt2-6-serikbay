const test = require('node:test');
const assert = require('node:assert');
const client = require('../services/open-meteo.client');

const realFetch = global.fetch;

function json(body, status = 200) {
  return new Response(JSON.stringify(body), { status });
}

function mockFetch(handler) {
  const calls = [];
  global.fetch = async (url) => {
    calls.push(url);
    return handler(url);
  };
  return calls;
}

test.beforeEach((t) => t.mock.method(console, 'error', () => {}));
test.afterEach(() => {
  global.fetch = realFetch;
});

test('returns cleaned fields and uses the cache on the second call', async () => {
  const calls = mockFetch((url) =>
    url.includes('/search')
      ? json({ results: [{ name: 'Almaty', country_code: 'KZ', latitude: 43.25, longitude: 76.92, population: 1 }] })
      : json({ current: { time: '2026-12-26T12:00', temperature_2m: -3.6, precipitation: 0.4, wind_speed_10m: 7.2 } })
  );

  const first = await client.getWeatherByCity('Almaty');
  const second = await client.getWeatherByCity('almaty');

  assert.deepStrictEqual(first.data, {
    city: 'Almaty',
    country: 'KZ',
    latitude: 43.25,
    longitude: 76.92,
    temperatureC: -4,
    windSpeedKmh: 7.2,
    precipitationMm: 0.4,
    observedAt: '2026-12-26T12:00',
    roadRisk: 'high',
  });
  assert.strictEqual(first.fromCache, false);
  assert.strictEqual(second.fromCache, true);
  assert.strictEqual(calls.length, 2);
});

test('unknown city gives 404', async () => {
  mockFetch(() => json({}));
  await assert.rejects(client.getWeatherByCity('Nowhere'), { status: 404 });
});

test('upstream 500 gives 502', async () => {
  mockFetch(() => json({}, 500));
  await assert.rejects(client.getWeatherByCity('Paris'), { status: 502 });
});

test('invalid JSON gives 502', async () => {
  mockFetch(() => new Response('<html>'));
  await assert.rejects(client.getWeatherByCity('Berlin'), { status: 502 });
});

test('timeout gives 504', async () => {
  mockFetch(() => {
    throw new DOMException('timeout', 'TimeoutError');
  });
  await assert.rejects(client.getWeatherByCity('Rome'), { status: 504 });
});
