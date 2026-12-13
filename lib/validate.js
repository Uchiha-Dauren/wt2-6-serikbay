'use strict';


const FIELDS = {
  distance: { label: 'Distance', min: 0, minExclusive: true, max: 100000 },
  consumption: { label: 'Fuel consumption', min: 0, minExclusive: true, max: 100 },
  fuelPrice: { label: 'Fuel price', min: 0, minExclusive: true, max: 10000 },
  passengers: { label: 'Passengers', min: 1, max: 100, integer: true },
  tollCosts: { label: 'Toll costs', min: 0, max: 10000000, default: 0 },
};

const DECIMAL_RE = /^[+-]?(\d+\.?\d*|\.\d+)$/;
const INTEGER_RE = /^[+-]?\d+$/;


function validateField(rawValue, rules) {
  
  const text = typeof rawValue === 'string' ? rawValue.trim() : '';

 
  if (text === '') {
    if (rules.default !== undefined) return { value: rules.default };
    return { error: `${rules.label} is required.` };
  }

  
  if (rules.integer) {
    if (!INTEGER_RE.test(text)) return { error: `${rules.label} must be a whole number.` };
  } else if (!DECIMAL_RE.test(text)) {
    return { error: `${rules.label} must be a number.` };
  }

  
  const value = Number(text);
  if (!Number.isFinite(value)) return { error: `${rules.label} must be a number.` };

  
  if (rules.minExclusive ? value <= rules.min : value < rules.min) {
    return {
      error: rules.minExclusive
        ? `${rules.label} must be greater than ${rules.min}.`
        : `${rules.label} must be at least ${rules.min}.`,
    };
  }
  if (value > rules.max) {
    return { error: `${rules.label} must be at most ${rules.max}.` };
  }

  return { value };
}

function validateTripInput(raw = {}) {
  const values = {};
  const errors = {};

  for (const [name, rules] of Object.entries(FIELDS)) {
    const outcome = validateField(raw[name], rules);
    if (outcome.error) {
      errors[name] = outcome.error;
    } else {
      values[name] = outcome.value;
    }
  }

  return { ok: Object.keys(errors).length === 0, values, errors };
}


const DEFAULT_LIMIT = 20;
const MIN_LIMIT = 1;
const MAX_LIMIT = 100;


function validateLimit(raw) {
  if (raw === undefined) return { ok: true, value: DEFAULT_LIMIT };

  const text = typeof raw === 'string' ? raw.trim() : '';
  const value = Number(text);
  if (!/^\d+$/.test(text) || value < MIN_LIMIT || value > MAX_LIMIT) {
    return { ok: false, error: `limit must be a whole number from ${MIN_LIMIT} to ${MAX_LIMIT}.` };
  }
  return { ok: true, value };
}

module.exports = { validateTripInput, validateLimit, FIELDS, DEFAULT_LIMIT };
