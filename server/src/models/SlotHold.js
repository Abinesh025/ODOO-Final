const mongoose = require('mongoose');

const slotHoldSchema = new mongoose.Schema(
  {
    appointmentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Service',
      required: true,
    },
    serviceId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Service',
      required: true,
    },
    customerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    date: {
      type: Date,
      required: true,
    },
    startTime: {
      type: Number,
      required: true,
    },
    endTime: {
      type: Number,
      required: true,
    },
    providerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    resourceId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Resource',
    },
    capacity: {
      type: Number,
      default: 1,
    },
    status: {
      type: String,
      enum: ['hold', 'released', 'booked'],
      default: 'hold',
    },
    expiresAt: {
      type: Date,
      required: true,
      index: { expires: 0 }, // TTL index
    },
    socketId: {
      type: String,
      required: true,
    },
  },
  { timestamps: true }
);

// Compound index to prevent double holding of the same slot
slotHoldSchema.index({ appointmentId: 1, date: 1, startTime: 1, providerId: 1, resourceId: 1 }, { unique: true });

module.exports = mongoose.model('SlotHold', slotHoldSchema);
