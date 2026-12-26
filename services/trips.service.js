const repo = require('../models/trips.repository');
const weatherClient = require('./open-meteo.client');
const countryService = require('./country.service');
const createHttpError = require('../lib/http-error');

const ALLOWED_STATUSES = new Set(['planned', 'ongoing', 'done']);
const ALLOWED_SORT_FIELDS = new Set(['title', 'country', 'startDate', 'endDate', 'budget', 'status']);
const ALLOWED_ORDERS = new Set(['asc', 'desc']);
const DEFAULT_LIMIT = 10;
const MAX_LIMIT = 50;
const MAX_PAGE = 100000;

function checkDateRange(startDate, endDate) {
  if (new Date(endDate) < new Date(startDate)) {
    throw createHttpError(400, 'End date must be on or after start date', {
      endDate: 'End date must be on or after start date',
    });
  }
}

function parseListQuery(query) {
  const q = typeof query.q === 'string' ? query.q.trim() : '';
  const status = typeof query.status === 'string' ? query.status.trim() : '';
  const sort = typeof query.sort === 'string' && query.sort.trim() !== '' ? query.sort.trim() : 'startDate';
  const order = typeof query.order === 'string' && query.order.trim() !== '' ? query.order.trim() : 'asc';

  if (status && !ALLOWED_STATUSES.has(status)) {
    throw createHttpError(400, 'Invalid status filter', {
      status: 'Status must be planned, ongoing, or done',
    });
  }
  if (!ALLOWED_SORT_FIELDS.has(sort)) {
    throw createHttpError(400, `Invalid sort field: ${sort}`);
  }
  if (!ALLOWED_ORDERS.has(order)) {
    throw createHttpError(400, `Invalid sort order: ${order}`);
  }

  return { q, status, sort, order };
}

function parsePageNumber(value, name, defaultValue, max) {
  if (value === undefined) return defaultValue;
  const number = Number(value);
  if (!/^\d+$/.test(value) || number < 1 || number > max) {
    throw createHttpError(400, `${name} must be a whole number from 1 to ${max}`);
  }
  return number;
}

async function listTrips(query = {}) {
  return repo.findAll(parseListQuery(query));
}

async function listTripsPage(query = {}) {
  const filters = parseListQuery(query);
  const page = parsePageNumber(query.page, 'page', 1, MAX_PAGE);
  const limit = parsePageNumber(query.limit, 'limit', DEFAULT_LIMIT, MAX_LIMIT);

  const [data, total] = await Promise.all([
    repo.findAll({ ...filters, limit, offset: (page - 1) * limit }),
    repo.count(filters),
  ]);
  return { data, meta: { page, limit, total } };
}

async function getTripById(id) {
  return repo.findById(id);
}

async function orNull(promise) {
  try {
    return await promise;
  } catch {
    return null;
  }
}

async function addExternal(trip) {
  const [countryResult, destinations] = await Promise.all([
    orNull(countryService.getCountryWithRate(trip.country)),
    Promise.all(
      trip.destinations.map(async (destination) => ({
        ...destination,
        weather: await orNull(
          weatherClient.getCurrentWeather(destination.latitude, destination.longitude)
        ),
      }))
    ),
  ]);

  const country = countryResult ? countryResult.data : null;
  const budgetInLocalCurrency =
    country && country.rateToKzt ? Math.round(trip.budget / country.rateToKzt) : null;

  return { ...trip, destinations, external: { country, budgetInLocalCurrency } };
}

function toTripFields(data) {
  return { ...data, country: data.country.toUpperCase() };
}

async function createTrip(data) {
  checkDateRange(data.startDate, data.endDate);
  return repo.create(toTripFields(data));
}

async function updateTrip(id, data) {
  checkDateRange(data.startDate, data.endDate);
  const trip = await repo.update(id, toTripFields(data));
  if (!trip) throw createHttpError(404, `Trip not found: ${id}`);
  return trip;
}

async function deleteTrip(id) {
  const deleted = await repo.remove(id);
  if (!deleted) throw createHttpError(404, `Trip not found: ${id}`);
}

module.exports = {
  listTrips,
  listTripsPage,
  getTripById,
  addExternal,
  createTrip,
  updateTrip,
  deleteTrip,
};
