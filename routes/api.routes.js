const express = require('express');
const loadTrip = require('../middlewares/load-trip');
const validate = require('../middlewares/validate');
const tripsController = require('../controllers/trips.controller');
const tripDestinationsController = require('../controllers/trip-destinations.controller');
const destinationsController = require('../controllers/destinations.controller');
const reportsController = require('../controllers/reports.controller');
const externalController = require('../controllers/external.controller');
const calculatorController = require('../controllers/calculator.controller');

const router = express.Router();

router.get('/trips', tripsController.listApi);
router.post('/trips', validate(tripsController.tripSchema), tripsController.createApi);
router.get('/trips/:id', loadTrip, tripsController.showApi);
router.put('/trips/:id', loadTrip, validate(tripsController.tripSchema), tripsController.updateApi);
router.delete('/trips/:id', tripsController.deleteApi);

router.get('/trips/:id/destinations', loadTrip, tripDestinationsController.listApi);
router.post(
  '/trips/:id/destinations',
  loadTrip,
  validate(tripDestinationsController.tripDestinationSchema),
  tripDestinationsController.createApi
);
router.delete('/trips/:id/destinations/:destinationId', tripDestinationsController.deleteApi);

router.get('/destinations', destinationsController.listApi);
router.get('/reports/costs-by-country', reportsController.costsByCountry);
router.get('/external/weather', externalController.weather);
router.get('/external/country', externalController.country);
router.get('/external/rate', externalController.rate);
router.get('/calculate', calculatorController.calculateApi);

module.exports = router;
