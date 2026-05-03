const express = require('express');
const router = express.Router();
const {
  getAllResources,
  getResourceById,
  createResource,
  updateResource,
  deleteResource,
} = require('../controllers/resourceController');
const { protect } = require('../middleware/authMiddleware');
const { authorize } = require('../middleware/roleMiddleware');

router.use(protect);

// Accessible to all users (Customer, Organiser, Admin)
router.get('/', getAllResources);
router.get('/:id', getResourceById);

// Restricted to Organiser and Admin
router.post('/', authorize('organiser', 'admin'), createResource);
router.put('/:id', authorize('organiser', 'admin'), updateResource);
router.delete('/:id', authorize('organiser', 'admin'), deleteResource);

module.exports = router;
