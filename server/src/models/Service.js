const mongoose = require('mongoose');
const { v4: uuidv4 } = require('uuid');

const questionSchema = new mongoose.Schema({
  question: { type: String, required: true },
  type: {
    type: String,
    enum: [
      'short text',
      'long text',
      'text',
      'number',
      'select',
      'dropdown',
      'radio',
      'checkbox',
      'date',
    ],
    default: 'text',
  },
  options: [String],
  required: { type: Boolean, default: false },
});

const timeRangeSchema = new mongoose.Schema({
  start: { type: Number, required: true, min: 0, max: 1439 },
  end: { type: Number, required: true, min: 1, max: 1440 },
});

const dayScheduleSchema = new mongoose.Schema({
  enabled: { type: Boolean, default: false },
  slots: [timeRangeSchema],
});

const serviceSchema = new mongoose.Schema(
  {
    title: { type: String, required: [true, 'Service title is required'], trim: true },
    description: { type: String, trim: true },
    organiser: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    duration: { type: Number, required: true, min: 15 }, // minutes
    venue: { type: String, trim: true, default: 'Online' },
    appointmentType: { type: String, enum: ['user', 'resource'], default: 'user' },
    appointmentMode: {
      type: String,
      enum: ['individual', 'team', 'resource'],
      default: 'individual',
    },
    providers: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
    resources: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Resource' }],
    scheduleType: { type: String, enum: ['weekly', 'flexible'], default: 'weekly' },
    weeklySchedule: {
      monday: { type: dayScheduleSchema, default: {} },
      tuesday: { type: dayScheduleSchema, default: {} },
      wednesday: { type: dayScheduleSchema, default: {} },
      thursday: { type: dayScheduleSchema, default: {} },
      friday: { type: dayScheduleSchema, default: {} },
      saturday: { type: dayScheduleSchema, default: {} },
      sunday: { type: dayScheduleSchema, default: {} },
    },
    flexibleSchedule: [
      {
        date: Date,
        slots: [timeRangeSchema],
      },
    ],
    questions: [questionSchema],
    customQuestions: [questionSchema],
    maxBookingsPerSlot: { type: Number, default: 1, min: 1 },
    manageCapacity: { type: Boolean, default: false },
    capacity: { type: Number, default: 1 },
    bufferBefore: { type: Number, default: 0 }, // minutes
    bufferAfter: { type: Number, default: 0 }, // minutes
    advancePayment: { type: Boolean, default: false },
    advancePaymentEnabled: { type: Boolean, default: false },
    paymentAmount: { type: Number, default: 0 },
    price: { type: Number, default: 0 },
    manualConfirmation: { type: Boolean, default: false },
    manualConfirmationEnabled: { type: Boolean, default: false },
    assignmentMode: { type: String, enum: ['auto', 'manual'], default: 'auto' },
    assignmentMethod: { type: String, enum: ['auto', 'manual'], default: 'auto' },
    allowCancellation: { type: Boolean, default: true },
    cancellationTimeLimit: { type: Number, default: 24 },
    allowReschedule: { type: Boolean, default: true },
    rescheduleTimeLimit: { type: Number, default: 24 },
    manualAssignment: { type: Boolean, default: false },
    isPublished: { type: Boolean, default: false },
    shareToken: { type: String, default: () => uuidv4() },
    shareSlug: { type: String, unique: true, sparse: true },
    allowUnpublishedShareLink: { type: Boolean, default: false },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Service', serviceSchema);
