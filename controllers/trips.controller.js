const tripsService = require('../services/trips.service');
const mapDbError = require('../lib/db-errors');

const tripSchema = {
  title: { type: 'string', label: 'Title', required: true, min: 2, max: 120 },
  country: { type: 'string', label: 'Country code', required: true, min: 2, max: 2 },
  startDate: { type: 'date', label: 'Start date', required: true },
  endDate: { type: 'date', label: 'End date', required: true },
  budget: { type: 'number', label: 'Budget', required: true, min: 0, max: 100000000 },
  status: { type: 'enum', label: 'Status', required: true, values: ['planned', 'ongoing', 'done'] },
};

const MESSAGES = {
  created: 'Trip created successfully.',
  updated: 'Trip updated successfully.',
  deleted: 'Trip deleted successfully.',
};


async function listPage(req, res) {
  const trips = await tripsService.listTrips(req.query);
  const message = req.query.msg ? MESSAGES[req.query.msg] || null : null;

  res.render('trips/list', {
    title: 'Trips',
    trips,
    query: {
      q: typeof req.query.q === 'string' ? req.query.q : '',
      status: typeof req.query.status === 'string' ? req.query.status : '',
      sort: typeof req.query.sort === 'string' ? req.query.sort : 'startDate',
      order: typeof req.query.order === 'string' ? req.query.order : 'asc',
    },
    message,
  });
}

function newFormPage(req, res) {
  res.render('trips/form', {
    title: 'New Trip',
    action: '/trips',
    submitLabel: 'Create trip',
    trip: { status: 'planned', budget: '' },
    errors: null,
  });
}

async function createPage(req, res) {
  try {
    const trip = await tripsService.createTrip(req.validated);
    res.redirect(303, `/trips/${trip.id}?msg=created`);
  } catch (error) {
    const err = mapDbError(error);
    if (err.status === 400 || err.status === 409) {
      return res.status(err.status).render('trips/form', {
        title: 'New Trip',
        action: '/trips',
        submitLabel: 'Create trip',
        trip: req.body,
        errors: err.details || { form: err.message },
      });
    }
    throw err;
  }
}

function showPage(req, res) {
  const message = req.query.msg ? MESSAGES[req.query.msg] || null : null;
  res.render('trips/show', {
    title: req.item.title,
    trip: req.item,
    message,
  });
}

function editFormPage(req, res) {
  res.render('trips/form', {
    title: `Edit: ${req.item.title}`,
    action: `/trips/${req.item.id}`,
    submitLabel: 'Save changes',
    trip: req.item,
    errors: null,
  });
}

async function updatePage(req, res) {
  try {
    const updated = await tripsService.updateTrip(req.params.id, req.validated);
    res.redirect(303, `/trips/${updated.id}?msg=updated`);
  } catch (error) {
    const err = mapDbError(error);
    if (err.status === 400 || err.status === 409) {
      return res.status(err.status).render('trips/form', {
        title: `Edit: ${req.item.title}`,
        action: `/trips/${req.params.id}`,
        submitLabel: 'Save changes',
        trip: { ...req.body, id: req.params.id },
        errors: err.details || { form: err.message },
      });
    }
    throw err;
  }
}

async function deletePage(req, res) {
  await tripsService.deleteTrip(req.params.id);
  res.redirect(303, '/trips?msg=deleted');
}

async function listApi(req, res) {
  res.json(await tripsService.listTripsPage(req.query));
}

async function showApi(req, res) {
  const trip = req.query.include === 'external' ? await tripsService.addExternal(req.item) : req.item;
  res.json(trip);
}

async function createApi(req, res) {
  const trip = await tripsService.createTrip(req.validated);
  res.status(201).location(`/api/trips/${trip.id}`).json(trip);
}

async function updateApi(req, res) {
  res.json(await tripsService.updateTrip(req.params.id, req.validated));
}

async function deleteApi(req, res) {
  await tripsService.deleteTrip(req.params.id);
  res.status(204).end();
}

module.exports = {
  tripSchema,
  listPage,
  newFormPage,
  createPage,
  showPage,
  editFormPage,
  updatePage,
  deletePage,
  listApi,
  showApi,
  createApi,
  updateApi,
  deleteApi,
};
