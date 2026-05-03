const mongoose = require('mongoose');

const resourceSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    type: { type: String, trim: true },
    description: { type: String, trim: true },
    email: { type: String, trim: true, lowercase: true },
    organiser: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    serviceIds: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Service' }],
    isActive: { type: Boolean, default: true },
    capacity: { type: Number, default: 1 },
    timezone: { type: String, default: 'UTC' },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Resource', resourceSchema);
