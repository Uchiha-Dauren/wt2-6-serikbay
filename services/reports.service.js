const repo = require('../models/reports.repository');
const createHttpError = require('../lib/http-error');

function parseDate(value, name) {
  if (value === undefined || value === '') return null;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || Number.isNaN(Date.parse(value))) {
    throw createHttpError(400, `${name} must be a valid date (YYYY-MM-DD)`);
  }
  return value;
}

async function costsByCountry(query) {
  const from = parseDate(query.from, 'from');
  const to = parseDate(query.to, 'to');
  if (from && to && from > to) {
    throw createHttpError(400, 'from must be on or before to');
  }
  return repo.costsByCountry({ from, to });
}

module.exports = { costsByCountry };
