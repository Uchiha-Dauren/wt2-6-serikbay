const mapDbError = require('../lib/db-errors');

const ERROR_NAMES = {
  400: 'BadRequest',
  404: 'NotFound',
  409: 'Conflict',
  502: 'BadGateway',
  504: 'GatewayTimeout',
};

function errorHandler(error, req, res, next) {
  if (res.headersSent) return next(error);

  const err = mapDbError(error);
  const status = err.status || 500;
  const isApi = req.originalUrl.startsWith('/api/');

  if (status >= 500) {
    console.error(err.stack || err);
  }

  const message = status === 500 ? 'Internal Server Error' : err.message;

  if (isApi) {
    const payload = { error: ERROR_NAMES[status] || 'ServerError', message };
    if (err.details) payload.details = err.details;
    return res.status(status).json(payload);
  }

  res.status(status).render('error', {
    title: `Error ${status}`,
    status,
    message,
    details: err.details || null,
  });
}

module.exports = errorHandler;
