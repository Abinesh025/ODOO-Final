const express = require('express');
const adminRouter = express.Router();
const reportRouter = express.Router();
const {
  getDashboard,
  getAllUsers,
  toggleUserStatus,
  changeUserRole,
  getAllBookings,
  getAllOrganisers,
} = require('../controllers/adminController');

const {
  getOverview,
  getPeakHours,
  getProviderUtilization,
  getMonthlyTrends,
} = require('../controllers/reportController');

const { protect } = require('../middleware/authMiddleware');
const { authorize } = require('../middleware/roleMiddleware');

adminRouter.use(protect, authorize('admin'));
adminRouter.get('/dashboard', getDashboard);
adminRouter.get('/users', getAllUsers);
adminRouter.patch('/users/:id/status', toggleUserStatus);
adminRouter.patch('/users/:id/role', changeUserRole);
adminRouter.get('/bookings', getAllBookings);
adminRouter.get('/organisers', getAllOrganisers);

// Resources - (Removed, handled by resourceRoutes)

reportRouter.use(protect, authorize('admin'));
reportRouter.get('/overview', getOverview);
reportRouter.get('/peak-hours', getPeakHours);
reportRouter.get('/provider-utilization', getProviderUtilization);
reportRouter.get('/monthly-trends', getMonthlyTrends);

module.exports = { adminRouter, reportRouter };
