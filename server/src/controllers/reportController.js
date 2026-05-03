const Booking = require('../models/Booking');
const User = require('../models/User');
const Service = require('../models/Service');
const { asyncHandler } = require('../middleware/errorMiddleware');

// GET /api/reports/overview
const getOverview = asyncHandler(async (req, res) => {
  const [totalBookings, totalUsers, totalOrganisers, totalServices, statusBreakdown] =
    await Promise.all([
      Booking.countDocuments(),
      User.countDocuments({ role: 'customer' }),
      User.countDocuments({ role: 'organiser' }),
      Service.countDocuments({ isPublished: true }),
      Booking.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
    ]);

  res.json({
    success: true,
    overview: { totalBookings, totalUsers, totalOrganisers, totalServices, statusBreakdown },
  });
});

// GET /api/reports/peak-hours
const getPeakHours = asyncHandler(async (req, res) => {
  const peakHours = await Booking.aggregate([
    { $match: { status: { $nin: ['cancelled', 'rejected'] } } },
    { $addFields: { hour: { $substr: ['$startTime', 0, 2] } } },
    { $group: { _id: '$hour', count: { $sum: 1 } } },
    { $sort: { _id: 1 } },
  ]);

  res.json({ success: true, peakHours });
});

// GET /api/reports/provider-utilization
const getProviderUtilization = asyncHandler(async (req, res) => {
  const utilization = await Booking.aggregate([
    { $match: { status: { $nin: ['cancelled', 'rejected'] } } },
    { $group: { _id: '$organiser', totalBookings: { $sum: 1 } } },
    { $lookup: { from: 'users', localField: '_id', foreignField: '_id', as: 'organiserInfo' } },
    { $unwind: '$organiserInfo' },
    { $project: { name: '$organiserInfo.name', email: '$organiserInfo.email', totalBookings: 1 } },
    { $sort: { totalBookings: -1 } },
    { $limit: 10 },
  ]);

  res.json({ success: true, utilization });
});

// GET /api/reports/monthly-trends
const getMonthlyTrends = asyncHandler(async (req, res) => {
  
  const year = parseInt(req.query.year) || new Date().getFullYear();

  const trends = await Booking.aggregate([
    {
      $match: {
        date: {
          $gte: new Date(`${year}-01-01`),
          $lte: new Date(`${year}-12-31`),
        },
      },
    },
    { $group: { _id: { $month: '$date' }, count: { $sum: 1 } } },
    { $sort: { _id: 1 } },
  ]);

  // Fill in missing months with 0
  const months = Array.from({ length: 12 }, (_, i) => {
    const found = trends.find((t) => t._id === i + 1);
    return { month: i + 1, count: found ? found.count : 0 };
  });

  res.json({ success: true, year, trends: months });
});

module.exports = { getOverview, getPeakHours, getProviderUtilization, getMonthlyTrends };
