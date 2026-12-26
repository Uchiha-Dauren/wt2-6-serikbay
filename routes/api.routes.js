const express = require('express');
const loadTrip = require('../middlewares/load-trip');
const validate = require('../middlewares/validate');
const tripsController = require('../controllers/trips.controller');
const stopsController = require('../controllers/trip-stops.controller');
const placesController = require('../controllers/places.controller');
const reportsController = require('../controllers/reports.controller');
const externalController = require('../controllers/external.controller');
const calculatorController = require('../controllers/calculator.controller');

const router = express.Router();

router.get('/trips', tripsController.listApi);
router.post('/trips', validate(tripsController.tripSchema), tripsController.createApi);
router.get('/trips/:id', loadTrip, tripsController.showApi);
router.put('/trips/:id', loadTrip, validate(tripsController.tripSchema), tripsController.updateApi);
router.delete('/trips/:id', tripsController.deleteApi);

router.get('/trips/:id/stops', loadTrip, stopsController.listApi);
router.post('/trips/:id/stops', loadTrip, validate(stopsController.stopSchema), stopsController.createApi);
router.delete('/trips/:id/stops/:stopId', stopsController.deleteApi);

router.get('/places', placesController.listApi);
router.get('/reports/costs-by-country', reportsController.costsByCountry);
router.get('/external/weather', externalController.weather);
router.get('/calculate', calculatorController.calculateApi);

module.exports = router;
