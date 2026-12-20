const tripsService = require('../services/trips.service');

async function loadTrip(req, res, next) {
  const trip = await tripsService.getTripById(req.params.id);
  if (!trip) {
    const err = new Error(`Trip not found: ${req.params.id}`);
    err.status = 404;
    return next(err);
  }
  req.item = trip;
  res.locals.item = trip;
  next();
}

module.exports = loadTrip;