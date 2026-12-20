const express = require('express');
const validate = require('../middlewares/validate');
const loadTrip = require('../middlewares/load-trip');
const controller = require('../controllers/trips.controller');

const router = express.Router();

router.get('/', controller.listPage);
router.get('/new', controller.newFormPage);
router.post('/', validate(controller.tripSchema), controller.createPage);

router.get('/:id', loadTrip, controller.showPage);
router.get('/:id/edit', loadTrip, controller.editFormPage);
router.post('/:id', loadTrip, validate(controller.tripSchema), controller.updatePage);
router.post('/:id/delete', loadTrip, controller.deletePage);

module.exports = router;