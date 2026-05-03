const express = require('express');
const router = express.Router();
const {
  getAvailability,
  createBooking,
  getMyBookings,
  getOrganiserBookings,
  getBookingById,
  cancelBooking,
  rescheduleBooking,
  getPendingBookings,
  approveBooking,
  rejectBooking,
  confirmPayment,
  submitBooking,
} = require('../controllers/bookingController');
const { protect } = require('../middleware/authMiddleware');
const { authorize } = require('../middleware/roleMiddleware');

router.get('/availability', getAvailability);

router.use(protect);
router.post('/', authorize('customer'), createBooking);
router.get('/my', authorize('customer'), getMyBookings);
router.get('/pending', authorize('organiser', 'admin'), getPendingBookings);
router.get('/organiser', authorize('organiser', 'admin'), getOrganiserBookings);
router.get('/:id', getBookingById);
router.patch('/:id/cancel', cancelBooking);
router.patch('/:id/reschedule', authorize('customer'), rescheduleBooking);
router.patch('/:id/approve', authorize('organiser', 'admin'), approveBooking);
router.patch('/:id/reject', authorize('organiser', 'admin'), rejectBooking);
router.patch('/:id/confirm-payment', authorize('organiser', 'admin'), confirmPayment);
router.patch('/:id/submit', authorize('customer'), submitBooking);

module.exports = router;
