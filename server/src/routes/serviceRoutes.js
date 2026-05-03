const express = require('express');
const router = express.Router();
const {
  createService,
  getMyServices,
  getPublishedServices,
  getServiceById,
  getServiceBySlug,
  updateService,
  togglePublish,
  deleteService,
} = require('../controllers/serviceController');
const { protect } = require('../middleware/authMiddleware');
const { authorize } = require('../middleware/roleMiddleware');

router.get('/published', getPublishedServices);
router.get('/slug/:shareSlug', getServiceBySlug);
router.get('/:id', getServiceById);

router.use(protect);
router.post('/', authorize('organiser', 'admin'), createService);
router.get('/', authorize('organiser', 'admin'), getMyServices);
router.put('/:id', authorize('organiser', 'admin'), updateService);
router.patch('/:id/publish', authorize('organiser', 'admin'), togglePublish);
router.patch('/:id/unpublish', authorize('organiser', 'admin'), togglePublish);
router.delete('/:id', authorize('organiser', 'admin'), deleteService);

module.exports = router;
