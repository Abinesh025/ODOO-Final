const Booking = require('../models/Booking');
const Service = require('../models/Service');
const SlotHold = require('../models/SlotHold');
const { ApiError, asyncHandler } = require('../middleware/errorMiddleware');
const { calculateAvailability } = require('../utils/calculateAvailability');
const { timeToMinutes } = require('../utils/timeHelpers');
const { getIO } = require('../socket');

const mongoose = require('mongoose');

// GET /api/bookings/availability?serviceId=&date=&providerId=&resourceId=
const getAvailability = asyncHandler(async (req, res) => {
  const { serviceId, date, providerId, resourceId } = req.query;
  if (!serviceId || !date) throw new ApiError(400, 'serviceId and date are required');
  
  if (!mongoose.Types.ObjectId.isValid(serviceId)) throw new ApiError(400, 'Invalid serviceId');
  const service = await Service.findById(serviceId);
  if (!service) throw new ApiError(404, 'Service not found');
  if (!service.isPublished) throw new ApiError(400, 'Service is not available');

  const slots = await calculateAvailability(service, date, null, providerId, resourceId);
  res.json({
    success: true,
    slots,
    service: {
      title: service.title,
      duration: service.duration,
      manageCapacity: service.manageCapacity,
      maxBookingsPerSlot: service.maxBookingsPerSlot,
    },
  });
});

// POST /api/bookings
const createBooking = asyncHandler(async (req, res) => {
  const {
    serviceId,
    date,
    startTime,
    endTime,
    capacity,
    answers,
    resourceId,
    providerId,
    paymentStatus,
    holdId,
  } = req.body;
  if (!serviceId || !date || !startTime || !endTime)
    throw new ApiError(400, 'Service, date, and time slot are required');

  const startMin = timeToMinutes(startTime);
  const endMin = timeToMinutes(endTime);

  const service = await Service.findById(serviceId);
  if (!service) throw new ApiError(404, 'Service not found');
  if (!service.isPublished) throw new ApiError(400, 'Service is not currently accepting bookings');

  // Validate date for flexible schedule
  if (service.scheduleType === 'flexible') {
    const targetDateStr = new Date(date).toISOString().split('T')[0];
    const isDateAllowed = service.flexibleSchedule.some(
      (f) => new Date(f.date).toISOString().split('T')[0] === targetDateStr
    );
    if (!isDateAllowed)
      throw new ApiError(400, 'Invalid date selection for this flexible schedule');
  }

  // Validate hold if provided
  if (holdId) {
    const hold = await SlotHold.findOne({
      _id: holdId,
      customerId: req.user._id,
      status: 'hold',
    });
    if (!hold) {
      throw new ApiError(400, 'Invalid or expired slot hold. Please select the slot again.');
    }
  }

  // Validate slot availability
  const availableSlots = await calculateAvailability(service, date, null, providerId, resourceId, holdId);
  const slotExists = availableSlots.find((s) => s.startTimeNum === startMin && s.endTimeNum === endMin);
  if (!slotExists)
    throw new ApiError(409, 'This time slot is no longer available. Please select another slot.');

  // Capacity validation
  if (service.manageCapacity && capacity) {
    if (capacity > slotExists.spotsLeft)
      throw new ApiError(409, `Only ${slotExists.spotsLeft} spots available for this slot.`);
  }

  // 5. Time validation
  if (startMin >= endMin) {
    throw new ApiError(400, 'End time must be after start time');
  }

  // 6. Custom questions validation
  const allServiceQuestions = [...(service.questions || []), ...(service.customQuestions || [])];
  for (const q of allServiceQuestions) {
    if (q.required) {
      const answer = (answers || []).find(a => a.question === q.question);
      if (!answer || !answer.answer || (typeof answer.answer === 'string' && !answer.answer.trim())) {
        throw new ApiError(400, `The question "${q.question}" is required.`);
      }
    }
  }

  const DEFAULT_LOCATION = 'Online';
  let resolvedVenue = req.body.venue || service.venue || DEFAULT_LOCATION;
  if (typeof resolvedVenue === 'string' && resolvedVenue.trim() === '') {
    resolvedVenue = DEFAULT_LOCATION;
  }

  const booking = await Booking.create({
    customer: req.user._id,
    service: serviceId,
    organiser: service.organiser,
    provider: slotExists.providerId || providerId || null,
    resource: slotExists.resourceId || resourceId || null,
    date,
    startTime: startMin,
    endTime: endMin,
    venue: resolvedVenue,
    capacity: capacity || 1,
    answers: answers || [],
    status: service.manualAssignment 
      ? 'draft' 
      : (service.advancePaymentEnabled ? 'pending_payment' : (service.manualConfirmationEnabled ? 'pending' : 'confirmed')),
    paymentStatus: service.advancePaymentEnabled ? 'pending' : 'not_required',
    paymentAmount: service.advancePaymentEnabled ? service.price || 0 : 0,
    razorpayOrderId: req.body.razorpayOrderId || null,
  });

  await booking.populate(['service', 'organiser', 'customer']);

  // If there was a hold, mark it as booked
  if (holdId) {
    await SlotHold.findByIdAndUpdate(holdId, { status: 'booked' });
  }

  // Notify other users that the slot is now permanently booked
  try {
    const io = getIO();
    io.to(`service:${serviceId}`).emit('slotBooked', {
      serviceId,
      date,
      startTime: slotExists.startTime,
      endTime: slotExists.endTime,
    });
    // Notify Organiser
    io.to(`user:${service.organiser}`).emit('notification', {
      type: 'new_booking',
      message: `New booking for "${service.title}" by ${booking.customer.name}`,
      bookingId: booking._id
    });
    // Notify Admins
    io.to('adminUpdates').emit('newBooking', { booking });
  } catch (err) {
    console.error('Socket notification error:', err);
  }

  res
    .status(201)
    .json({
      success: true,
      booking,
      message: service.manualConfirmation
        ? 'Booking submitted! Waiting for organiser confirmation.'
        : 'Appointment booked successfully!',
    });
});

// GET /api/bookings/my
const getMyBookings = asyncHandler(async (req, res) => {
  const bookings = await Booking.find({ customer: req.user._id })
    .populate('service', 'title duration venue')
    .populate('organiser', 'name email')
    .sort('-createdAt');
  res.json({ success: true, bookings });
});

// GET /api/bookings/organiser (organiser's bookings)
const getOrganiserBookings = asyncHandler(async (req, res) => {
  const bookings = await Booking.find({ organiser: req.user._id, status: { $ne: 'draft' } })
    .populate('service', 'title duration venue manualConfirmation')
    .populate('customer', 'name email')
    .sort('-createdAt');
  res.json({ success: true, bookings });
});

// GET /api/bookings/:id
const getBookingById = asyncHandler(async (req, res) => {
  const booking = await Booking.findById(req.params.id)
    .populate('service')
    .populate('organiser', 'name email')
    .populate('customer', 'name email')
    .populate('resource');
  if (!booking) throw new ApiError(404, 'Booking not found');

  // Auth check
  const userId = req.user._id.toString();
  const isOwner = booking.customer._id.toString() === userId;
  const isOrganiser = booking.organiser._id.toString() === userId;
  const isAdmin = req.user.role === 'admin';
  if (!isOwner && !isOrganiser && !isAdmin) throw new ApiError(403, 'Not authorized');

  res.json({ success: true, booking });
});

// PATCH /api/bookings/:id/cancel
const cancelBooking = asyncHandler(async (req, res) => {
  const booking = await Booking.findById(req.params.id).populate('service');
  if (!booking) throw new ApiError(404, 'Booking not found');

  const userId = req.user._id.toString();
  const isOwner = booking.customer.toString() === userId;
  const isOrganiser = booking.organiser.toString() === userId;
  if (!isOwner && !isOrganiser && req.user.role !== 'admin')
    throw new ApiError(403, 'Not authorized');

  if (['cancelled', 'completed'].includes(booking.status))
    throw new ApiError(400, `Booking is already ${booking.status}`);

  if (isOwner) {
    if (!booking.service) {
       throw new ApiError(404, 'Associated service not found. Please contact support.');
    }
    if (!booking.service.allowCancellation) {
      throw new ApiError(400, 'Cancellation is not allowed for this appointment type');
    }

    const hoursUntilBooking = (new Date(booking.date).getTime() + (booking.startTime * 60 * 1000) - Date.now()) / (1000 * 60 * 60);
    if (hoursUntilBooking < 1) {
      throw new ApiError(400, 'Cancellation allowed only up to 1 hour before appointment.');
    }
  }

  booking.status = 'cancelled';
  booking.cancelReason = req.body.reason || 'Cancelled by user';
  await booking.save();

  const redirectUrl = booking.service.shareSlug
    ? `/book/${booking.service.shareSlug}?step=date-picker`
    : `/customer/book/${booking.service._id}?step=date-picker`;

  res.json({
    success: true,
    message: 'Appointment cancelled successfully',
    booking,
    redirectUrl,
  });
});

// PATCH /api/bookings/:id/reschedule
const rescheduleBooking = asyncHandler(async (req, res) => {
  const { date, startTime, endTime } = req.body;
  
  // Block unauthorized fields
  const blockedFields = ['service', 'provider', 'resource', 'answers', 'capacity', 'paymentStatus', 'customer', 'status'];
  blockedFields.forEach(field => {
    if (req.body[field] !== undefined) {
      throw new ApiError(400, `Changing ${field} is not allowed during reschedule`);
    }
  });

  if (!date || !startTime || !endTime) throw new ApiError(400, 'New date and time are required');

  const startMin = timeToMinutes(startTime);
  const endMin = timeToMinutes(endTime);

  const booking = await Booking.findById(req.params.id).populate('service');
  if (!booking) throw new ApiError(404, 'Booking not found');
  const userId = req.user._id.toString();
  const isOwner = booking.customer.toString() === userId;
  const isOrganiser = booking.organiser.toString() === userId;
  const isAdmin = req.user.role === 'admin';

  if (!isOwner && !isOrganiser && !isAdmin)
    throw new ApiError(403, 'Not authorized');
  if (['cancelled', 'completed', 'rejected'].includes(booking.status))
    throw new ApiError(400, 'Cannot reschedule this booking');

  const service = booking.service;
  if (!service) {
    throw new ApiError(404, 'Associated service not found');
  }

  if (!service.allowReschedule) {
    throw new ApiError(400, 'Rescheduling is not allowed for this appointment type');
  }

  const hoursUntilBooking = (new Date(booking.date).getTime() + (booking.startTime * 60 * 1000) - Date.now()) / (1000 * 60 * 60);
  if (hoursUntilBooking < 1) {
    throw new ApiError(400, 'Rescheduling allowed only up to 1 hour before appointment.');
  }

  const availableSlots = await calculateAvailability(
    service,
    date,
    booking._id,
    booking.provider,
    booking.resource
  );
  const slotExists = availableSlots.find((s) => s.startTimeNum === startMin && s.endTimeNum === endMin);
  if (!slotExists) throw new ApiError(409, 'Selected slot is not available');

  booking.rescheduleHistory = booking.rescheduleHistory || [];
  booking.rescheduleHistory.push({
    previousDate: booking.date,
    previousStartTime: booking.startTime,
    previousEndTime: booking.endTime,
    rescheduledAt: new Date(),
  });

  booking.date = date;
  booking.startTime = startMin;
  booking.endTime = endMin;
  booking.status = service.manualConfirmationEnabled ? 'pending' : 'confirmed';
  await booking.save();

  res.json({
    success: true,
    message: 'Appointment rescheduled successfully',
    booking,
    redirectUrl: `/customer/booking-confirmation/${booking._id}`,
  });
});

// GET /api/bookings/pending
const getPendingBookings = asyncHandler(async (req, res) => {
  const query = req.user.role === 'admin' 
    ? { status: 'pending' } 
    : { organiser: req.user._id, status: 'pending' };
  const bookings = await Booking.find(query)
    .populate('service', 'title duration venue manualConfirmation')
    .populate('customer', 'name email')
    .sort('-createdAt');
  res.json({ success: true, bookings });
});

// PATCH /api/bookings/:id/approve
const approveBooking = asyncHandler(async (req, res) => {
  const booking = await Booking.findById(req.params.id);
  if (!booking) throw new ApiError(404, 'Booking not found');
  if (booking.organiser.toString() !== req.user._id.toString() && req.user.role !== 'admin')
    throw new ApiError(403, 'Not authorized');

  if (booking.status !== 'pending')
    throw new ApiError(400, `Cannot approve a ${booking.status} booking`);

  const service = await Service.findById(booking.service);
  if (service && service.advancePaymentEnabled && booking.paymentStatus === 'pending') {
    booking.status = 'pending_payment';
  } else {
    booking.status = 'confirmed';
  }

  booking.reviewedBy = req.user._id;
  booking.reviewedAt = new Date();
  booking.confirmationMessage = req.body.message || '';
  await booking.save();

  res.json({
    success: true,
    message: booking.status === 'pending_payment' ? 'Approved! Waiting for user payment.' : 'Booking approved successfully',
    booking,
  });

  // Notify Customer
  try {
    const io = getIO();
    io.to(`user:${booking.customer}`).emit('notification', {
      type: 'booking_approved',
      message: `Your booking for "${service.title}" has been approved!`,
      bookingId: booking._id
    });
  } catch (err) {}
});

// PATCH /api/bookings/:id/reject
const rejectBooking = asyncHandler(async (req, res) => {
  const booking = await Booking.findById(req.params.id);
  if (!booking) throw new ApiError(404, 'Booking not found');
  if (booking.organiser.toString() !== req.user._id.toString() && req.user.role !== 'admin')
    throw new ApiError(403, 'Not authorized');

  if (booking.status !== 'pending' && booking.status !== 'pending_payment')
    throw new ApiError(400, `Cannot reject a ${booking.status} booking`);

  booking.status = 'rejected';
  booking.reviewedBy = req.user._id;
  booking.reviewedAt = new Date();
  booking.rejectionReason = req.body.reason || req.body.message || '';
  await booking.save();
  res.json({ success: true, message: 'Booking rejected successfully', booking });

  // Notify Customer
  try {
    const io = getIO();
    io.to(`user:${booking.customer}`).emit('notification', {
      type: 'booking_rejected',
      message: `Your booking for "${booking.service?.title || 'Appointment'}" was rejected.`,
      bookingId: booking._id
    });
  } catch (err) {}
});

// PATCH /api/bookings/:id/confirm-payment (Manual confirmation by organiser)
const confirmPayment = asyncHandler(async (req, res) => {
  const booking = await Booking.findById(req.params.id);
  if (!booking) throw new ApiError(404, 'Booking not found');
  if (booking.organiser.toString() !== req.user._id.toString() && req.user.role !== 'admin')
    throw new ApiError(403, 'Not authorized');

  if (booking.status !== 'pending_payment')
    throw new ApiError(400, 'Only bookings waiting for payment can be manually confirmed');

  booking.paymentStatus = 'paid';
  booking.status = 'confirmed';
  booking.paymentMethod = 'manual';
  booking.reviewedBy = req.user._id;
  booking.reviewedAt = new Date();
  
  await booking.save();
  res.json({ success: true, message: 'Payment confirmed manually', booking });

  // Notify Customer
  try {
    const io = getIO();
    io.to(`user:${booking.customer}`).emit('notification', {
      type: 'payment_confirmed',
      message: `Your payment for "${booking.service?.title || 'Appointment'}" has been confirmed manually.`,
      bookingId: booking._id
    });
  } catch (err) {}
});

// PATCH /api/bookings/:id/submit
const submitBooking = asyncHandler(async (req, res) => {
  const booking = await Booking.findById(req.params.id).populate('service');
  if (!booking) throw new ApiError(404, 'Booking not found');
  if (booking.customer.toString() !== req.user._id.toString() && req.user.role !== 'admin')
    throw new ApiError(403, 'Not authorized');

  if (booking.status !== 'draft')
    throw new ApiError(400, `Cannot submit a ${booking.status} booking`);

  if (!booking.service?.manualAssignment) {
    throw new ApiError(400, 'Manual assignment is not enabled for this service');
  }

  // Update status to what it would have been if auto-submitted
  const service = booking.service;
  booking.status = service.advancePaymentEnabled ? 'pending_payment' : (service.manualConfirmationEnabled ? 'pending' : 'confirmed');
  await booking.save();

  res.json({ success: true, message: 'Work submitted to organiser successfully', booking });
});

module.exports = {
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
};
