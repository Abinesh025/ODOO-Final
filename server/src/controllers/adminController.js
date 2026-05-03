const User = require('../models/User');
const Booking = require('../models/Booking');
const Service = require('../models/Service');
const Resource = require('../models/Resource');
const { ApiError, asyncHandler } = require('../middleware/errorMiddleware');

// GET /api/admin/dashboard
const getDashboard = asyncHandler(async (req, res) => {
  const [totalUsers, totalOrganisers, totalBookings, bookingStats, totalServices, distinctCustomers] = await Promise.all([
    User.countDocuments({ role: 'customer' }),
    User.countDocuments({ role: 'organiser' }),
    Booking.countDocuments(),
    Booking.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
    Service.countDocuments({ isPublished: true }),
    Booking.distinct('customer'),
  ]);

  const stats = { pending: 0, confirmed: 0, cancelled: 0, rejected: 0, completed: 0 };
  bookingStats.forEach((s) => {
    stats[s._id] = s.count;
  });

  res.json({
    success: true,
    dashboard: { 
      totalUsers, 
      totalOrganisers, 
      totalBookings, 
      bookingStats: stats, 
      totalServices,
      totalCustomers: distinctCustomers.length 
    },
  });
});

// GET /api/admin/users
const getAllUsers = asyncHandler(async (req, res) => {
  const { search, role, page = 1, limit = 20 } = req.query;
  const query = {};
  if (search)
    query.$or = [
      { name: { $regex: search, $options: 'i' } },
      { email: { $regex: search, $options: 'i' } },
    ];
  if (role) query.role = role;

  const users = await User.find(query)
    .select('-password')
    .sort('-createdAt')
    .skip((page - 1) * limit)
    .limit(Number(limit));
  const total = await User.countDocuments(query);

  res.json({ success: true, users, total, page: Number(page), pages: Math.ceil(total / limit) });
});

// PATCH /api/admin/users/:id/status
const toggleUserStatus = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) throw new ApiError(404, 'User not found');
  if (user.role === 'admin') throw new ApiError(403, 'Cannot deactivate admin accounts');
  user.isActive = !user.isActive;
  await user.save();
  res.json({  
    success: true,
    isActive: user.isActive,
    message: user.isActive ? 'User activated' : 'User deactivated',
  });
});

// PATCH /api/admin/users/:id/role
const changeUserRole = asyncHandler(async (req, res) => {
  const { role } = req.body;
  if (!['customer', 'organiser'].includes(role))
    throw new ApiError(400, 'Role must be customer or organiser');
  const user = await User.findByIdAndUpdate(req.params.id, { role }, { new: true }).select(
    '-password'
  );
  if (!user) throw new ApiError(404, 'User not found');
  res.json({ success: true, user, message: 'Role updated' });
});

// GET /api/admin/bookings
const getAllBookings = asyncHandler(async (req, res) => {
  const { status, date, page = 1, limit = 20 } = req.query;
  const query = {};
  if (status) query.status = status;
  if (date) query.date = date;

  const bookings = await Booking.find(query)
    .populate('customer', 'name email')
    .populate('service', 'title duration')
    .populate('organiser', 'name email')
    .sort('-createdAt')
    .skip((page - 1) * limit)
    .limit(Number(limit));
  const total = await Booking.countDocuments(query);

  res.json({ success: true, bookings, total, page: Number(page), pages: Math.ceil(total / limit) });
});

// GET /api/admin/organisers
const getAllOrganisers = asyncHandler(async (req, res) => {
  const organisers = await User.find({ role: 'organiser', isActive: true }).select('name email');
  res.json({ success: true, organisers });
});

module.exports = {
  getDashboard,
  getAllUsers,
  toggleUserStatus,
  changeUserRole,
  getAllBookings,
  getAllOrganisers,
};
