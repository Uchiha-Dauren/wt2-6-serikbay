const test = require('node:test');
const assert = require('node:assert');
const { getCountryWithRate } = require('../services/country.service');
const { getRateToKzt } = require('../services/exchange-rate.client');

const realFetch = global.fetch;

const japan = {
  names: { common: 'Japan' },
  capitals: [{ name: 'Tokyo', primary: true }],
  currencies: [{ code: 'JPY', name: 'Japanese yen' }],
  languages: [{ name: 'Japanese' }],
};

test.beforeEach((t) => t.mock.method(console, 'error', () => {}));
test.afterEach(() => {
  global.fetch = realFetch;
});

test('a failed rate request does not break country data', async () => {
  global.fetch = async (url) =>
    url.includes('/latest/')
      ? new Response('', { status: 500 })
      : Response.json({ data: { objects: [japan] } });

  const { data } = await getCountryWithRate('JP');
  assert.strictEqual(data.capital, 'Tokyo');
  assert.strictEqual(data.rateToKzt, null);
});

test('country data is joined with the rate to KZT', async () => {
  global.fetch = async () =>
    Response.json({ result: 'success', time_last_update_utc: 'today', rates: { KZT: 1, JPY: 0.32 } });

  const { data, fromCache } = await getCountryWithRate('JP');
  assert.deepStrictEqual(data, {
    code: 'JP',
    name: 'Japan',
    capital: 'Tokyo',
    currency: 'JPY',
    currencyName: 'Japanese yen',
    languages: ['Japanese'],
    rateToKzt: 3.125,
  });
  assert.strictEqual(fromCache, true);
});

test('unknown currency gives 404', async () => {
  await assert.rejects(getRateToKzt('ZZZ'), { status: 404 });
});

test('unknown country gives 404 and a rejected key gives 502', async () => {
  global.fetch = async () => Response.json({ data: { objects: [] } });
  await assert.rejects(getCountryWithRate('ZZ'), { status: 404 });

  global.fetch = async () => Response.json({ errors: [] }, { status: 401 });
  await assert.rejects(getCountryWithRate('FR'), { status: 502 });
});
