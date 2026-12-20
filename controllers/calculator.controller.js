const { calculateTrip } = require('../lib/calculator');
const { validateTripInput } = require('../lib/validate');

function showCalculator(req, res) {
  const hasInput =
    req.query.distance !== undefined ||
    req.query.consumption !== undefined ||
    req.query.fuelPrice !== undefined;

  if (!hasInput) {
    return res.render('calculator', {
      title: 'Road-Trip Calculator',
      values: { passengers: '1', tollCosts: '0' },
      result: null,
      errors: null,
    });
  }

  const validation = validateTripInput(req.query);
  if (!validation.valid) {
    return res.status(400).render('calculator', {
      title: 'Road-Trip Calculator',
      values: req.query,
      result: null,
      errors: validation.errors,
    });
  }

  const result = calculateTrip(validation.data);
  res.render('calculator', {
    title: 'Road-Trip Calculator',
    values: req.query,
    result,
    errors: null,
  });
}

function calculateApi(req, res) {
  const validation = validateTripInput(req.query);
  if (!validation.valid) {
    return res.status(400).json({
      error: 'ValidationError',
      details: validation.errors,
    });
  }

  const result = calculateTrip(validation.data);
  res.json({
    input: validation.data,
    result,
    calculatedAt: new Date().toISOString(),
  });
}

module.exports = { showCalculator, calculateApi };