const Service = require('../models/Service');
const Resource = require('../models/Resource');
const Booking = require('../models/Booking');
const { ApiError, asyncHandler } = require('../middleware/errorMiddleware');
const mongoose = require('mongoose');
const { timeToMinutes, minutesToTime } = require('../utils/timeHelpers');

const transformService = (service) => {
  if (!service) return service;
  const s = service.toObject ? service.toObject() : { ...service };

  // Convert weekly schedule
  if (s.weeklySchedule) {
    Object.keys(s.weeklySchedule).forEach((day) => {
      if (s.weeklySchedule[day] && s.weeklySchedule[day].slots) {
        s.weeklySchedule[day].slots = s.weeklySchedule[day].slots.map((slot) => ({
          ...slot,
          start: minutesToTime(slot.start),
          end: minutesToTime(slot.end),
        }));
      }
    });
  }

  // Convert flexible schedule
  if (s.flexibleSchedule) {
    s.flexibleSchedule = s.flexibleSchedule.map((f) => ({
      ...f,
      date: f.date ? new Date(f.date).toISOString().split('T')[0] : f.date,
      slots: (f.slots || []).map((slot) => ({
        ...slot,
        startTime: minutesToTime(slot.start),
        endTime: minutesToTime(slot.end),
        // Keep raw start/end for frontend if needed
      })),
    }));
  }

  return s;
};

const processScheduleBody = (body) => {
  if (body.weeklySchedule) {
    Object.keys(body.weeklySchedule).forEach((day) => {
      if (body.weeklySchedule[day] && body.weeklySchedule[day].slots) {
        body.weeklySchedule[day].slots = body.weeklySchedule[day].slots.map((slot) => ({
          ...slot,
          start: timeToMinutes(slot.start),
          end: timeToMinutes(slot.end),
        }));
      }
    });
  }
  if (body.flexibleSchedule) {
    body.flexibleSchedule = body.flexibleSchedule.map((f) => ({
      ...f,
      slots: (f.slots || []).map((slot) => ({
        ...slot,
        start: timeToMinutes(slot.start),
        end: timeToMinutes(slot.end),
      })),
    }));
  }
};

// POST /api/services
const createService = asyncHandler(async (req, res) => {
  const organiser =
    req.user.role === 'admin' && req.body.organiser ? req.body.organiser : req.user._id;

  const { title } = req.body;
  if (title) {
    // Check if title is just a number (positive or negative)
    const isNumeric = /^-?\d+$/.test(title.trim());
    if (isNumeric) {
      throw new ApiError(400, 'Service title cannot be just a number. Please provide a descriptive title.');
    }
  }

  if (!req.body.venue || req.body.venue.trim() === '') {
    req.body.venue = 'Online';
  }

  processScheduleBody(req.body);

  const service = await Service.create({ ...req.body, organiser });
  res.status(201).json({ success: true, service: transformService(service) });
});

// GET /api/services (organiser's own services or all for admin)
const getMyServices = asyncHandler(async (req, res) => {
  const query = req.user.role === 'admin' ? {} : { organiser: req.user._id };
  const servicesRaw = await Service.find(query)
    .populate('organiser', 'name email')
    .populate('providers', 'name email isActive')
    .sort('-createdAt');

  // Calculate booking counts for each service
  const services = await Promise.all(
    servicesRaw.map(async (s) => {
      const activeBookingCount = await Booking.countDocuments({
        service: s._id,
        status: { $in: ['pending', 'confirmed', 'completed'] },
      });

      const serviceObj = transformService(s);
      serviceObj.activeBookingCount = activeBookingCount;
      serviceObj.canEdit = req.user && req.user.role === 'admin';
      return serviceObj;
    })
  );

  res.json({ success: true, services });
});

// GET /api/services/published (public)
const getPublishedServices = asyncHandler(async (req, res) => {
  const servicesRaw = await Service.find({ isPublished: true })
    .populate('organiser', 'name email')
    .sort('-createdAt');
  const services = servicesRaw.map(transformService);
  res.json({ success: true, services });
});

// GET /api/services/:id
const getServiceById = asyncHandler(async (req, res) => {
  if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
    throw new ApiError(400, 'Invalid service ID format');
  }
  const serviceRaw = await Service.findById(req.params.id)
    .populate('organiser', 'name email')
    .populate('providers', 'name email isActive')
    .populate('resources');
  if (!serviceRaw) throw new ApiError(404, 'Service not found');

  if (!serviceRaw.isPublished && !serviceRaw.allowUnpublishedShareLink) {
    const isOwner =
      req.user &&
      serviceRaw.organiser &&
      serviceRaw.organiser._id.toString() === req.user._id.toString();
    const isAdmin = req.user && req.user.role === 'admin';
    if (!isOwner && !isAdmin) throw new ApiError(403, 'This service is not available for booking.');
  }

  const activeBookingCount = await Booking.countDocuments({
    service: serviceRaw._id,
    status: { $in: ['pending', 'confirmed', 'completed'] },
  });

  const service = transformService(serviceRaw);
  service.activeBookingCount = activeBookingCount;
  service.canEdit = req.user && req.user.role === 'admin';

  res.json({ success: true, service });
});

// GET /api/services/slug/:shareSlug
const getServiceBySlug = asyncHandler(async (req, res) => {
  const serviceRaw = await Service.findOne({ shareSlug: req.params.shareSlug })
    .populate('organiser', 'name email')
    .populate('providers', 'name email isActive')
    .populate('resources');
  if (!serviceRaw) throw new ApiError(404, 'Service not found');
  if (!serviceRaw.isPublished && !serviceRaw.allowUnpublishedShareLink) {
    throw new ApiError(403, 'This service is not available for booking.');
  }

  const activeBookingCount = await Booking.countDocuments({
    service: serviceRaw._id,
    status: { $in: ['pending', 'confirmed', 'completed'] },
  });

  const service = transformService(serviceRaw);
  service.activeBookingCount = activeBookingCount;
  service.canEdit = req.user && req.user.role === 'admin';

  res.json({ success: true, service });
});

// PUT /api/services/:id
const updateService = asyncHandler(async (req, res) => {
  const query =
    req.user.role === 'admin'
      ? { _id: req.params.id }
      : { _id: req.params.id, organiser: req.user._id };
  const service = await Service.findOne(query);
  if (!service) throw new ApiError(404, 'Service not found or not authorized');

  // Check for active bookings before allowing edit
  const activeBookingCount = await Booking.countDocuments({
    service: service._id,
    status: { $in: ['pending', 'confirmed', 'completed'] },
  });

  if (activeBookingCount > 0) {
    // Check if critical fields are being changed
    // The user instruction says: "Allow Publish/Unpublish if required, but do not allow changing duration, schedule, provider, resources, capacity, or rules after booking exists."
    const criticalFields = [
      'duration',
      'scheduleType',
      'weeklySchedule',
      'flexibleSchedule',
      'providers',
      'resources',
      'capacity',
      'maxBookingsPerSlot',
      'allowCancellation',
      'allowReschedule',
      'cancellationDeadlineHours',
      'rescheduleDeadlineHours',
    ];

    const isChangingCriticalField = criticalFields.some((field) => {
      if (req.body[field] === undefined) return false;
      // Simple comparison for non-objects
      if (typeof req.body[field] !== 'object') {
        return req.body[field] !== service[field];
      }
      // For objects/arrays, we might need deeper comparison, but let's assume if it's sent, it's an intent to change
      return JSON.stringify(req.body[field]) !== JSON.stringify(service[field]);
    });

    if (isChangingCriticalField) {
      throw new ApiError(
        409,
        'Service cannot be edited because active bookings already exist. You can only toggle status or edit basic info.'
      );
    }
  }

  if (req.body.title) {
    const isNumeric = /^-?\d+$/.test(req.body.title.trim());
    if (isNumeric) {
      throw new ApiError(400, 'Service title cannot be just a number. Please provide a descriptive title.');
    }
  }

  if (req.body.venue !== undefined && (!req.body.venue || req.body.venue.trim() === '')) {
    req.body.venue = 'Online';
  }

  processScheduleBody(req.body);

  Object.assign(service, req.body);
  await service.save();
  res.json({ success: true, service: transformService(service) });
});

// PATCH /api/services/:id/publish
const togglePublish = asyncHandler(async (req, res) => {
  const query =
    req.user.role === 'admin'
      ? { _id: req.params.id }
      : { _id: req.params.id, organiser: req.user._id };
  const service = await Service.findOne(query);
  if (!service) throw new ApiError(404, 'Service not found or not authorized');
  service.isPublished = !service.isPublished;
  await service.save();
  res.json({
    success: true,
    isPublished: service.isPublished,
    message: service.isPublished ? 'Service published' : 'Service unpublished',
  });
});

// DELETE /api/services/:id
const deleteService = asyncHandler(async (req, res) => {
  const query =
    req.user.role === 'admin'
      ? { _id: req.params.id }
      : { _id: req.params.id, organiser: req.user._id };
  const service = await Service.findOneAndDelete(query);
  if (!service) throw new ApiError(404, 'Service not found or not authorized');
  res.json({ success: true, message: 'Service deleted successfully' });
});

module.exports = {
  createService,
  getMyServices,
  getPublishedServices,
  getServiceById,
  getServiceBySlug,
  updateService,
  togglePublish,
  deleteService,
};
