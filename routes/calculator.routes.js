const express = require('express');
const { showCalculator } = require('../controllers/calculator.controller');

const router = express.Router();

router.get('/', showCalculator);

module.exports = router;