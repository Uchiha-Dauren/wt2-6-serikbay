const createHttpError = require('./http-error');

const STATUS_BY_CODE = {
  23505: 409,
  23503: 400,
  23001: 409,
  23514: 400,
  '22P02': 400,
  22003: 400,
  22007: 400,
  22008: 400,
  22021: 400,
};

const DEFAULT_MESSAGES = {
  23505: 'Such a record already exists',
  23503: 'Referenced record does not exist',
  23001: 'Record is used by other records and cannot be deleted',
  23514: 'Value breaks a data rule',
  '22P02': 'Invalid id or value format',
};

const CONSTRAINT_MESSAGES = {
  trips_title_start_unique: 'A trip with this title and start date already exists',
  trips_country_check: 'Country must be a 2-letter ISO code',
  trips_dates_check: 'End date must be on or after start date',
  trips_planned_cost_check: 'Budget cannot be lower than the cost of planned destinations',
  trip_destinations_trip_destination_unique: 'This destination is already in the trip',
};

function mapDbError(err) {
  let code = err.code;
  if (code === '23503' && err.isDelete) code = '23001';

  const status = STATUS_BY_CODE[code];
  if (!status) return err;

  console.error(`[db] ${err.code} ${err.constraint || ''} ${err.message}`);

  const constraintMessage = code === '23001' ? null : CONSTRAINT_MESSAGES[err.constraint];
  return createHttpError(status, constraintMessage || DEFAULT_MESSAGES[code] || 'Invalid value');
}

module.exports = mapDbError;
