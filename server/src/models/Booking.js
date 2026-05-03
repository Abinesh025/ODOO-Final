const mongoose = require('mongoose');

const bookingSchema = new mongoose.Schema(
  {
    customer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    service: { type: mongoose.Schema.Types.ObjectId, ref: 'Service', required: true },
    appointmentType: { type: mongoose.Schema.Types.ObjectId, ref: 'Service' },
    organiser: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    provider: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    resource: { type: mongoose.Schema.Types.ObjectId, ref: 'Resource', default: null },
    date: { type: Date, required: true },
    startTime: { type: Number, required: true, min: 0, max: 1439 },
    endTime: { type: Number, required: true, min: 1, max: 1440 },
    venue: { type: String, trim: true, default: 'Online' },
    capacity: { type: Number, default: 1 },
    answers: [
      {
        question: String,
        answer: String,
      },
    ],
    status: {
      type: String,
      enum: ['pending', 'confirmed', 'cancelled', 'rejected', 'completed', 'pending_payment', 'draft'],
      default: 'pending',
    },
    paymentStatus: {
      type: String,
      enum: ['not_required', 'pending', 'paid', 'failed'],
      default: 'not_required',
    },
    paymentAmount: { type: Number, default: 0 },
    razorpayOrderId: { type: String },
    razorpayPaymentId: { type: String },
    razorpaySignature: { type: String },
    confirmationMessage: { type: String, default: '' },
    cancelReason: { type: String, default: '' },
    rescheduleHistory: [
      {
        previousDate: Date,
        previousStartTime: Number,
        previousEndTime: Number,
        rescheduledAt: { type: Date, default: Date.now },
      },
    ],
    reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    reviewedAt: { type: Date },
    rejectionReason: { type: String },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Booking', bookingSchema);
