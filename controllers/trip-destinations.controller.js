const service = require('../services/trip-destinations.service');

const tripDestinationSchema = {
  destinationId: { type: 'string', label: 'Destination id', required: true },
  nights: { type: 'integer', label: 'Nights', min: 0, max: 365, default: 1 },
  cost: { type: 'number', label: 'Cost', required: true, min: 0, max: 100000000 },
};

async function listApi(req, res) {
  res.json(await service.listDestinations(req.params.id));
}

async function createApi(req, res) {
  const tripDestination = await service.addDestination(req.params.id, req.validated);
  res.status(201).json(tripDestination);
}

async function deleteApi(req, res) {
  await service.removeDestination(req.params.id, req.params.destinationId);
  res.status(204).end();
}

module.exports = { tripDestinationSchema, listApi, createApi, deleteApi };
