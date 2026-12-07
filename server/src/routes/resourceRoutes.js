const express = require('express');
const {
  listResources,
  getResourceById,
  createResource,
  updateResource,
  verifyResource,
  reportBrokenLink,
  addFeedback,
  deleteResource,
} = require('../controllers/resourceController');
const {
  validateObjectId,
  validateListQuery,
  validateCreateResource,
  validateUpdateResource,
  validateVerifyResource,
  validateReportBroken,
  validateFeedback,
} = require('../middleware/validate');

const router = express.Router();

router.get('/', validateListQuery, listResources);
router.post('/', validateCreateResource, createResource);
router.get('/:id', validateObjectId('id'), getResourceById);
router.patch('/:id', validateObjectId('id'), validateUpdateResource, updateResource);
router.delete('/:id', validateObjectId('id'), deleteResource);

// Verification & broken link workflows
router.post('/:id/verify', validateObjectId('id'), validateVerifyResource, verifyResource);
router.post('/:id/report-broken', validateObjectId('id'), validateReportBroken, reportBrokenLink);

// Learner feedback
router.post('/:id/feedback', validateObjectId('id'), validateFeedback, addFeedback);

module.exports = router;

