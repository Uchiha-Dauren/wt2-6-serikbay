const repo = require('../models/trip-destinations.repository');
const createHttpError = require('../lib/http-error');

async function listDestinations(tripId) {
  return repo.findByTrip(tripId);
}

async function addDestination(tripId, data) {
  return repo.addToTrip(tripId, data);
}

async function removeDestination(tripId, destinationId) {
  const removed = await repo.removeFromTrip(tripId, destinationId);
  if (!removed) throw createHttpError(404, `Destination is not in the trip: ${destinationId}`);
}

module.exports = { listDestinations, addDestination, removeDestination };
