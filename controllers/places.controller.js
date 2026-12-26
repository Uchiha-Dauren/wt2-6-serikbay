const placesRepository = require('../models/places.repository');

async function listApi(req, res) {
  res.json(await placesRepository.findAll());
}

module.exports = { listApi };
