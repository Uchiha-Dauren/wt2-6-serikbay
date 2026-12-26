const reportsService = require('../services/reports.service');

async function costsByCountry(req, res) {
  res.json(await reportsService.costsByCountry(req.query));
}

module.exports = { costsByCountry };
