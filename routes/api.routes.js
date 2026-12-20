const express = require('express');
const loadTrip = require('../middlewares/load-trip');
const tripsController = require('../controllers/trips.controller');
const calculatorController = require('../controllers/calculator.controller');

const router = express.Router();

router.get('/trips', tripsController.listApi);
router.get('/trips/:id', loadTrip, tripsController.showApi);
router.get('/calculate', calculatorController.calculateApi);

module.exports = router;