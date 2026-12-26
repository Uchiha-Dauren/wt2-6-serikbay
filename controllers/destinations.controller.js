const destinationsRepository = require('../models/destinations.repository');

async function listApi(req, res) {
  res.json(await destinationsRepository.findAll());
}

module.exports = { listApi };
