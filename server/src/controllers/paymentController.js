const Razorpay = require('razorpay');
const crypto = require('crypto');
const { asyncHandler, ApiError } = require('../middleware/errorMiddleware');
const Booking = require('../models/Booking');
const Service = require('../models/Service');
const SlotHold = require('../models/SlotHold');
const { calculateAvailability } = require('../utils/calculateAvailability');
const { timeToMinutes } = require('../utils/timeHelpers');
const { getIO } = require('../socket');

const razorpay = process.env.RAZORPAY_KEY_ID ? new Razorpay({
  key_id: process.env.RAZORPAY_KEY_ID,
  key_secret: process.env.RAZORPAY_KEY_SECRET,
}) : null;

// POST /api/payment/create-order
const createOrder = asyncHandler(async (req, res) => {
  const { amount, serviceId } = req.body;

  const service = await Service.findById(serviceId);
  if (!service) {
    throw new ApiError(404, 'Service not found');
  }

  // Use amount from body, or fallback to service price/paymentAmount
  const finalAmount = amount || service.price || service.paymentAmount;

  if (!razorpay) {
    // Sandbox Mode: Simulate Razorpay order if keys are missing
    console.warn('RAZORPAY_KEY_ID not found. Running in SANDBOX MODE.');
    return res.status(201).json({
      success: true,
      sandbox: true,
      order: {
        id: `mock_order_${Date.now()}`,
        amount: Math.round(finalAmount * 100),
        currency: 'INR'
      }
    });
  }

  if (!finalAmount || finalAmount <= 0) {
    throw new ApiError(400, `The service "${service.title}" does not have a valid price configured. Please set a price greater than 0 to enable payments.`);
  }

  const options = {
    amount: Math.round(finalAmount * 100), // amount in the smallest currency unit
    currency: 'INR',
    receipt: `receipt_order_${Date.now()}`,
  };

  try {
    const order = await razorpay.orders.create(options);
    res.status(201).json({
      success: true,
      order,
    });
  } catch (error) {
    console.error('Razorpay Order Error:', error);
    throw new ApiError(500, 'Could not create Razorpay order');
  }
});

// POST /api/payment/verify
const verifyPayment = asyncHandler(async (req, res) => {
  const {
    razorpay_order_id,
    razorpay_payment_id,
    razorpay_signature,
    bookingId
  } = req.body;

  if (!razorpay) {
    // Sandbox Mode Verification
    if (razorpay_order_id.startsWith('mock_order_')) {
      if (bookingId) {
        const booking = await Booking.findById(bookingId);
        if (!booking) throw new ApiError(404, 'Booking not found');

        booking.paymentStatus = 'paid';
        booking.status = 'confirmed';
        booking.razorpayOrderId = razorpay_order_id;
        booking.razorpayPaymentId = `mock_pay_${Date.now()}`;
        
        await booking.save();
        return res.status(200).json({ success: true, message: "Sandbox Payment verified", booking });
      } else {
        // Create new booking in sandbox mode
        const { bookingData } = req.body;
        if (!bookingData) throw new ApiError(400, "Booking data is required for instant payment flow");

        const {
          serviceId, date, startTime, endTime, capacity, answers, resourceId, providerId, holdId
        } = bookingData;

        const startMin = timeToMinutes(startTime);
        const endMin = timeToMinutes(endTime);
        const service = await Service.findById(serviceId);
        if (!service) throw new ApiError(404, 'Service not found');

        const booking = await Booking.create({
          customer: req.user._id,
          service: serviceId,
          organiser: service.organiser,
          provider: providerId || null,
          resource: resourceId || null,
          date,
          startTime: startMin,
          endTime: endMin,
          venue: bookingData.venue || service.venue || 'Online',
          capacity: capacity || 1,
          answers: answers || [],
          status: service.manualAssignment 
            ? 'draft' 
            : (service.manualConfirmationEnabled ? 'pending' : 'confirmed'),
          paymentStatus: 'paid',
          paymentAmount: service.price || 0,
          razorpayOrderId: razorpay_order_id,
          razorpayPaymentId: `mock_pay_${Date.now()}`,
        });

        if (holdId) await SlotHold.findByIdAndUpdate(holdId, { status: 'booked' });

        return res.status(201).json({
          success: true,
          message: "Sandbox Payment verified and booking created!",
          booking
        });
      }
    }
    throw new ApiError(500, 'Razorpay keys are not configured');
  }

  const sign = razorpay_order_id + "|" + razorpay_payment_id;
  const expectedSign = crypto
    .createHmac("sha256", process.env.RAZORPAY_KEY_SECRET)
    .update(sign.toString())
    .digest("hex");

  if (razorpay_signature === expectedSign) {
    // 1. If bookingId is provided, it's an existing booking being paid (e.g. approved -> pay)
    if (bookingId) {
      const existingPayment = await Booking.findOne({ razorpayPaymentId: razorpay_payment_id });
      if (existingPayment) {
        throw new ApiError(400, "This payment has already been processed and verified.");
      }

      const booking = await Booking.findById(bookingId);
      if (!booking) {
        throw new ApiError(404, 'Booking not found. It may have expired or been cancelled.');
      }

      if (booking.paymentStatus === 'paid') {
        return res.status(200).json({ success: true, message: "Payment already verified", booking });
      }

      booking.paymentStatus = 'paid';
      // If manual confirmation was already done, keep it confirmed.
      // If it was pending_payment, it now becomes confirmed if no manual confirmation is needed, 
      // but wait, approveBooking already set it to pending_payment.
      booking.status = 'confirmed'; 
      booking.razorpayOrderId = razorpay_order_id;
      booking.razorpayPaymentId = razorpay_payment_id;
      booking.razorpaySignature = razorpay_signature;
      
      await booking.save();
      return res.status(200).json({ success: true, message: "Payment verified successfully", booking });
    }

    // 2. If no bookingId, we are creating a NEW booking (Instant Payment Flow)
    const { bookingData } = req.body;
    if (!bookingData) throw new ApiError(400, "Booking data is required for instant payment flow");

    const {
      serviceId, date, startTime, endTime, capacity, answers, resourceId, providerId, holdId
    } = bookingData;

    const startMin = timeToMinutes(startTime);
    const endMin = timeToMinutes(endTime);
    const service = await Service.findById(serviceId);
    if (!service) throw new ApiError(404, 'Service not found');

    // Final availability check
    const availableSlots = await calculateAvailability(service, date, null, providerId, resourceId, holdId);
    const slotExists = availableSlots.find((s) => s.startTimeNum === startMin && s.endTimeNum === endMin);
    if (!slotExists) throw new ApiError(409, 'Slot no longer available. Please contact support for refund.');

    const booking = await Booking.create({
      customer: req.user._id,
      service: serviceId,
      organiser: service.organiser,
      provider: slotExists.providerId || providerId || null,
      resource: slotExists.resourceId || resourceId || null,
      date,
      startTime: startMin,
      endTime: endMin,
      venue: bookingData.venue || service.venue || 'Online',
      capacity: capacity || 1,
      answers: answers || [],
      status: service.manualAssignment 
        ? 'draft' 
        : (service.manualConfirmationEnabled ? 'pending' : 'confirmed'),
      paymentStatus: 'paid',
      paymentAmount: service.price || 0,
      razorpayOrderId: razorpay_order_id,
      razorpayPaymentId: razorpay_payment_id,
      razorpaySignature: razorpay_signature,
    });

    if (holdId) await SlotHold.findByIdAndUpdate(holdId, { status: 'booked' });

    // Socket notifications
    try {
      const io = getIO();
      io.to(`service:${serviceId}`).emit('slotBooked', { serviceId, date, startTime, endTime });
      io.to('adminUpdates').emit('newBooking', { booking });
      // Notify Organiser
      io.to(`user:${service.organiser}`).emit('notification', {
        type: 'payment_received',
        message: `Payment received for "${service.title}" by ${booking.customer.name}`,
        bookingId: booking._id
      });
    } catch (err) {}

    return res.status(201).json({
      success: true,
      message: "Payment verified and booking created!",
      booking
    });
  } else {
    // Payment failed verification
    if (bookingId) {
      const booking = await Booking.findById(bookingId);
      if (booking) {
        booking.paymentStatus = 'failed';
        await booking.save();
      }
    }
    throw new ApiError(400, "Invalid payment signature");
  }
});

module.exports = {
  createOrder,
  verifyPayment,
};
