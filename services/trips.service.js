const crypto = require('node:crypto');
const repo = require('../models/trips.repository');

const ALLOWED_STATUSES = new Set(['planned', 'ongoing', 'done']);
const ALLOWED_SORT_FIELDS = new Set(['title', 'country', 'startDate', 'endDate', 'budget', 'status']);
const ALLOWED_ORDERS = new Set(['asc', 'desc']);

function createHttpError(status, message, details = null) {
  const err = new Error(message);
  err.status = status;
  if (details) err.details = details;
  return err;
}

function checkDateRange(startDate, endDate) {
  if (new Date(endDate) < new Date(startDate)) {
    throw createHttpError(400, 'End date must be on or after start date', {
      endDate: 'End date must be on or after start date',
    });
  }
}

async function listTrips(query = {}) {
  const q = typeof query.q === 'string' ? query.q.trim().toLowerCase() : '';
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

  let trips = await repo.findAll();

  if (q) {
    trips = trips.filter(
      (t) =>
        t.title.toLowerCase().includes(q) ||
        t.country.toLowerCase().includes(q)
    );
  }

  if (status) {
    trips = trips.filter((t) => t.status === status);
  }

  trips.sort((a, b) => {
    const valA = a[sort];
    const valB = b[sort];
    let cmp = 0;
    if (typeof valA === 'number' && typeof valB === 'number') {
      cmp = valA - valB;
    } else {
      cmp = String(valA).localeCompare(String(valB));
    }
    return order === 'desc' ? -cmp : cmp;
  });

  return trips;
}

async function getTripById(id) {
  return repo.findById(id);
}

async function createTrip(data) {
  checkDateRange(data.startDate, data.endDate);
  const now = new Date().toISOString();
  const trip = {
    id: crypto.randomUUID(),
    title: data.title.trim(),
    country: data.country.trim().toUpperCase(),
    startDate: data.startDate,
    endDate: data.endDate,
    budget: Number(data.budget),
    status: data.status,
    createdAt: now,
    updatedAt: now,
  };
  return repo.create(trip);
}

async function updateTrip(id, data) {
  const existing = await repo.findById(id);
  if (!existing) return null;

  checkDateRange(data.startDate, data.endDate);
  const updated = {
    ...existing,
    title: data.title.trim(),
    country: data.country.trim().toUpperCase(),
    startDate: data.startDate,
    endDate: data.endDate,
    budget: Number(data.budget),
    status: data.status,
    updatedAt: new Date().toISOString(),
  };
  return repo.update(id, updated);
}

async function deleteTrip(id) {
  return repo.remove(id);
}

module.exports = {
  listTrips,
  getTripById,
  createTrip,
  updateTrip,
  deleteTrip,
};