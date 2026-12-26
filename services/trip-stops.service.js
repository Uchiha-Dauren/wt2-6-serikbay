const repo = require('../models/trip-stops.repository');
const createHttpError = require('../lib/http-error');

async function listStops(tripId) {
  return repo.findByTrip(tripId);
}

async function addStop(tripId, data) {
  return repo.addToTrip(tripId, data);
}

async function removeStop(tripId, stopId) {
  const removed = await repo.removeFromTrip(tripId, stopId);
  if (!removed) throw createHttpError(404, `Stop not found: ${stopId}`);
}

module.exports = { listStops, addStop, removeStop };
