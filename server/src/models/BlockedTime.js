const mongoose = require('mongoose');

const blockedTimeSchema = new mongoose.Schema(
  {
    organiser: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    provider: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    resource: { type: mongoose.Schema.Types.ObjectId, ref: 'Resource', default: null },
    date: { type: String, required: true }, // "YYYY-MM-DD"
    startTime: { type: String, required: true }, // "09:00"
    endTime: { type: String, required: true }, // "10:00"
    reason: { type: String, trim: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model('BlockedTime', blockedTimeSchema);
