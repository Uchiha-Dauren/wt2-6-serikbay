const stopsService = require('../services/trip-stops.service');

const stopSchema = {
  placeId: { type: 'string', label: 'Place id', required: true },
  nights: { type: 'integer', label: 'Nights', min: 0, max: 365, default: 1 },
  cost: { type: 'number', label: 'Cost', required: true, min: 0, max: 100000000 },
};

async function listApi(req, res) {
  res.json(await stopsService.listStops(req.params.id));
}

async function createApi(req, res) {
  const stop = await stopsService.addStop(req.params.id, req.validated);
  res.status(201).json(stop);
}

async function deleteApi(req, res) {
  await stopsService.removeStop(req.params.id, req.params.stopId);
  res.status(204).end();
}

module.exports = { stopSchema, listApi, createApi, deleteApi };
