const countriesClient = require('./rest-countries.client');
const ratesClient = require('./exchange-rate.client');

async function getCountryWithRate(code) {
  const { data: country, fromCache } = await countriesClient.getCountry(code);

  let rateToKzt = null;
  if (country.currency) {
    try {
      const { data } = await ratesClient.getRateToKzt(country.currency);
      rateToKzt = data.rateToKzt;
    } catch {
      rateToKzt = null;
    }
  }

  return { data: { ...country, rateToKzt }, fromCache };
}

module.exports = { getCountryWithRate };
