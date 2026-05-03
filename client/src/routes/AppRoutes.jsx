import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

// Public
import Landing from '../pages/public/Landing';
import Login from '../pages/auth/Login';
import Register from '../pages/auth/Register';
import VerifyOtp from '../pages/auth/VerifyOtp';
import ForgotPassword from '../pages/auth/ForgotPassword';
import PublicBookingPage from '../pages/public/PublicBookingPage';

// Customer
import CustomerDashboard from '../pages/customer/CustomerDashboard';
import AppointmentListing from '../pages/customer/AppointmentListing';
import BookAppointment from '../pages/customer/BookAppointment';
import BookingConfirmation from '../pages/customer/BookingConfirmation';
import Profile from '../pages/customer/Profile';

// Organiser
import OrganiserDashboard from '../pages/organiser/OrganiserDashboard';
import ServiceManagement from '../pages/organiser/ServiceManagement';
import CreateService from '../pages/organiser/CreateService';
import CalendarView from '../pages/organiser/CalendarView';
import OrganiserBookings from '../pages/organiser/Bookings';

// Admin
import AdminDashboard from '../pages/admin/AdminDashboard';
import UserManagement from '../pages/admin/UserManagement';
import AllBookings from '../pages/admin/AllBookings';
import Reports from '../pages/admin/Reports';

import ProfilePage from '../pages/ProfilePage';
import ProtectedRoute from '../components/ProtectedRoute';

const AppRoutes = () => {
  const { user } = useAuth();

  return (
    <Routes>
      {/* Public */}
      <Route path="/" element={<Landing />} />
      <Route
        path="/login"
        element={user ? <Navigate to={`/${user.role}/dashboard`} /> : <Login />}
      />
      <Route
        path="/register"
        element={user ? <Navigate to={`/${user.role}/dashboard`} /> : <Register />}
      />
      <Route path="/verify-otp" element={<VerifyOtp />} />
      <Route path="/forgot-password" element={<ForgotPassword />} />
      <Route path="/book/:shareSlug" element={<PublicBookingPage />} />

      {/* Customer */}
      <Route
        path="/customer/dashboard"
        element={
          <ProtectedRoute roles={['customer']}>
            <CustomerDashboard />
          </ProtectedRoute>
        }
      />
      <Route
        path="/customer/appointments"
        element={
          <ProtectedRoute roles={['customer']}>
            <AppointmentListing />
          </ProtectedRoute>
        }
      />
      <Route
        path="/customer/book/:serviceId"
        element={
          <ProtectedRoute roles={['customer']}>
            <BookAppointment />
          </ProtectedRoute>
        }
      />
      <Route
        path="/customer/booking-confirmation/:bookingId"
        element={
          <ProtectedRoute roles={['customer']}>
            <BookingConfirmation />
          </ProtectedRoute>
        }
      />
      <Route
        path="/customer/my-appointments"
        element={
          <ProtectedRoute roles={['customer']}>
            <Profile />
          </ProtectedRoute>
        }
      />

      {/* Organiser */}
      <Route
        path="/organiser/dashboard"
        element={
          <ProtectedRoute roles={['organiser']}>
            <OrganiserDashboard />
          </ProtectedRoute>
        }
      />
      <Route
        path="/organiser/services"
        element={
          <ProtectedRoute roles={['organiser']}>
            <ServiceManagement />
          </ProtectedRoute>
        }
      />
      <Route
        path="/organiser/services/create"
        element={
          <ProtectedRoute roles={['organiser']}>
            <CreateService />
          </ProtectedRoute>
        }
      />
      <Route
        path="/organiser/calendar"
        element={
          <ProtectedRoute roles={['organiser']}>
            <CalendarView />
          </ProtectedRoute>
        }
      />
      <Route
        path="/organiser/bookings"
        element={
          <ProtectedRoute roles={['organiser']}>
            <OrganiserBookings />
          </ProtectedRoute>
        }
      />

      {/* Admin */}
      <Route
        path="/admin/dashboard"
        element={
          <ProtectedRoute roles={['admin']}>
            <AdminDashboard />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/users"
        element={
          <ProtectedRoute roles={['admin']}>
            <UserManagement />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/services"
        element={
          <ProtectedRoute roles={['admin']}>
            <ServiceManagement />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/services/create"
        element={
          <ProtectedRoute roles={['admin']}>
            <CreateService />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/services/edit/:id"
        element={
          <ProtectedRoute roles={['admin']}>
            <CreateService />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/bookings"
        element={
          <ProtectedRoute roles={['admin']}>
            <AllBookings />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/calendar"
        element={
          <ProtectedRoute roles={['admin']}>
            <CalendarView />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/reports"
        element={
          <ProtectedRoute roles={['admin']}>
            <Reports />
          </ProtectedRoute>
        }
      />

      {/* Common Profile */}
      <Route
        path="/profile"
        element={
          <ProtectedRoute roles={['customer', 'organiser', 'admin']}>
            <ProfilePage />
          </ProtectedRoute>
        }
      />

      {/* Fallback */}
      <Route
        path="*"
        element={
          <div className="min-h-screen flex items-center justify-center flex-col gap-4">
            <h1 className="text-4xl font-bold text-odoo-text">404</h1>
            <p className="text-gray-400">Page not found</p>
            <a href="/" className="btn-primary">
              Go Home
            </a>
          </div>
        }
      />
    </Routes>
  );
};

export default AppRoutes;
