import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { 
  Calendar, 
  Clock, 
  CheckCircle, 
  MailOpen, 
  RefreshCw, 
  X, 
  CalendarDays,
  ChevronRight
} from 'lucide-react';
import DashboardLayout from '../../components/DashboardLayout';
import StatCard from '../../components/StatCard';
import api from '../../api/axiosInstance';
import { useAuth } from '../../context/AuthContext';
import { formatDate, formatMinutesToTime } from '../../utils/dateFormatter';

const statusBadge = (status) => {
  const map = {
    pending: 'badge-pending',
    confirmed: 'badge-confirmed',
    pending_payment: 'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400',
    cancelled: 'badge-cancelled',
    rejected: 'badge-rejected',
    completed: 'badge-completed',
  };
  return `badge ${map[status] || 'badge-pending'}`;
};

const CustomerDashboard = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState('');
  
  // Reschedule state
  const [rescheduleModal, setRescheduleModal] = useState(null);
  const [newDate, setNewDate] = useState('');
  const [newSlots, setNewSlots] = useState([]);
  const [newSlot, setNewSlot] = useState(null);
  const [slotsLoading, setSlotsLoading] = useState(false);

  const today = new Date().toISOString().split('T')[0];

  const fetchBookings = () => {
    setLoading(true);
    api
      .get('/bookings/my')
      .then((res) => setBookings(res.data.bookings))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchBookings();
  }, []);

  const handleCancel = async (id) => {
    if (!confirm('Are you sure you want to cancel this appointment?')) return;
    setActionLoading(id + 'cancel');
    try {
      const res = await api.patch(`/bookings/${id}/cancel`);
      alert(res.data.message);
      if (res.data.redirectUrl) {
        console.log(res.data.redirectUrl);
        navigate(res.data.redirectUrl);
      } else {
        // Find the serviceId to redirect to date picker
        const cancelledBooking = bookings.find(b => b._id === id);
        if (cancelledBooking?.service?._id) {
          navigate(`/customer/book/${cancelledBooking.service._id}`);
        } else {
          fetchBookings();
        }
      }
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to cancel');
    } finally {
      setActionLoading('');
    }
  };

  const openReschedule = (booking) => {
    setRescheduleModal(booking);
    setNewDate('');
    setNewSlots([]);
    setNewSlot(null);
  };

  const fetchNewSlots = async (d) => {
    setNewDate(d);
    setNewSlot(null);
    if (!d) return;
    setSlotsLoading(true);
    try {
      const res = await api.get(
        `/bookings/availability?serviceId=${rescheduleModal.service._id}&date=${d}`
      );
      setNewSlots(res.data.slots);
    } catch {
      setNewSlots([]);
    } finally {
      setSlotsLoading(false);
    }
  };

  const handleReschedule = async () => {
    if (!newSlot || !newDate) return;
    setActionLoading('reschedule');
    try {
      const res = await api.patch(`/bookings/${rescheduleModal._id}/reschedule`, {
        date: newDate,
        startTime: newSlot.startTime,
        endTime: newSlot.endTime,
      });
      setRescheduleModal(null);
      alert(res.data.message);
      if (res.data.redirectUrl) {
        navigate(res.data.redirectUrl);
      } else {
        fetchBookings();
      }
    } catch (err) {
      alert(err.response?.data?.message || 'Reschedule failed');
    } finally {
      setActionLoading('');
    }
  };

  const canAction = (b, type) => {
    const isAllowed = type === 'cancel' ? b.service?.allowCancellation : b.service?.allowReschedule;
    if (!isAllowed) return { allowed: false, reason: 'Disabled' };

    const hoursLimit = 1; // Enforce 1-hour rule per requirement
    
    const minutesToTimeStr = (minutes) => {
      const h = Math.floor(minutes / 60).toString().padStart(2, '0');
      const m = (minutes % 60).toString().padStart(2, '0');
      return `${h}:${m}`;
    };

    const bookingTime = new Date(`${new Date(b.date).toISOString().split('T')[0]}T${minutesToTimeStr(b.startTime)}`);
    const now = new Date();
    const diffHours = (bookingTime - now) / (1000 * 60 * 60);

    if (diffHours < hoursLimit) {
      return { 
        allowed: false, 
        reason: type === 'cancel' ? 'Cancellation allowed only up to 1 hour before appointment.' : 'Deadline passed' 
      };
    }
    return { allowed: true };
  };

  const upcoming = bookings.filter((b) => ['pending', 'confirmed'].includes(b.status));
  const past = bookings.filter((b) => ['cancelled', 'completed', 'rejected'].includes(b.status));

  return (
    <DashboardLayout title="Dashboard">
      <div className="space-y-6">
        {/* Welcome */}
        <div className="card p-6 bg-gradient-to-r from-blue-600 to-blue-700 dark:from-[#38bdf8]/20 dark:to-[#0ea5e9]/20 border-0">
          <h2 className="text-xl font-bold text-white dark:text-white">
            Welcome back, {user?.name?.split(' ')[0]}! 👋
          </h2>
          <p className="text-blue-100 mt-1">Manage your appointments from here.</p>
          <Link
            to="/customer/appointments"
            className="inline-block mt-4 bg-white text-blue-600 font-semibold px-5 py-2 rounded-xl hover:bg-odoo-primary/10 transition-colors text-sm shadow-sm"
          >
            + Book Appointment
          </Link>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <StatCard title="Total Bookings" value={bookings.length} icon={Calendar} color="blue" />
          <StatCard title="Upcoming" value={upcoming.length} icon={Clock} color="green" />
          <StatCard title="Past" value={past.length} icon={CheckCircle} color="purple" />
        </div>

        {/* Upcoming Appointments */}
        <div className="card p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold text-odoo-text text-lg">Upcoming Appointments</h3>
            <Link
              to="/customer/my-appointments"
              className="text-sm text-odoo-primary hover:underline font-medium flex items-center gap-1"
            >
              View all <ChevronRight className="h-4 w-4" />
            </Link>
          </div>

          {loading ? (
            <div className="space-y-3">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-16 rounded-xl bg-odoo-section animate-pulse" />
              ))}
            </div>
          ) : upcoming.length === 0 ? (
            <div className="text-center py-12">
              <div className="flex justify-center mb-3 text-odoo-muted">
                <MailOpen className="h-12 w-12" />
              </div>
              <p className="text-odoo-muted">No upcoming appointments</p>
              <Link to="/customer/appointments" className="btn-primary mt-4 inline-block text-sm">
                Browse Services
              </Link>
            </div>
          ) : (
            <div className="space-y-4">
              {upcoming.map((b) => {
                const cancelRule = canAction(b, 'cancel');
                const rescheduleRule = canAction(b, 'reschedule');
                
                return (
                  <div
                    key={b._id}
                    className="p-4 rounded-xl bg-odoo-section border border-transparent hover:border-odoo-border transition-all"
                  >
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                      <div className="flex-1">
                        <div className="flex items-center gap-3 mb-1">
                          <p className="font-bold text-odoo-text">{b.service?.title}</p>
                          <span className={statusBadge(b.status)}>
                            {b.status === 'pending_payment' ? 'Ready for Payment' : b.status}
                          </span>
                        </div>
                        <div className="text-sm text-odoo-muted flex flex-wrap gap-x-4 gap-y-1">
                          <span className="flex items-center gap-1.5"><Calendar className="h-3.5 w-3.5" /> {formatDate(b.date)}</span>
                          <span className="flex items-center gap-1.5"><Clock className="h-3.5 w-3.5" /> {formatMinutesToTime(b.startTime)}</span>
                          <span className="text-xs opacity-75 font-medium">by {b.organiser?.name}</span>
                        </div>
                      </div>
                      
                      <div className="flex flex-col items-end gap-2">
                        <Link 
                          to={`/customer/booking-confirmation/${b._id}`}
                          className="btn-secondary text-xs py-1.5 px-4 flex items-center gap-2"
                        >
                          View Details <ChevronRight className="h-4 w-4" />
                        </Link>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Reschedule Modal */}
      {rescheduleModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4 backdrop-blur-sm">
          <div className="card p-6 w-full max-w-md shadow-2xl animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-bold text-lg text-odoo-text">Reschedule Appointment</h3>
              <button
                onClick={() => setRescheduleModal(null)}
                className="p-1 rounded-lg hover:bg-odoo-section text-odoo-muted transition-colors"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <p className="text-sm text-odoo-muted mb-6 flex items-center gap-1.5 font-medium bg-odoo-section p-2 rounded-lg">
              <CalendarDays className="h-4 w-4 text-odoo-primary" /> {rescheduleModal.service?.title}
            </p>
            <div className="space-y-4">
              <div>
                <label className="label">Select New Date</label>
                <input
                  type="date"
                  className="input-field"
                  min={today}
                  value={newDate}
                  onChange={(e) => fetchNewSlots(e.target.value)}
                />
              </div>
              {newDate && (
                <div>
                  <label className="label">Available Slots</label>
                  {slotsLoading ? (
                    <div className="grid grid-cols-3 gap-2">
                      {[1, 2, 3].map((i) => (
                        <div key={i} className="h-10 rounded-lg bg-odoo-section animate-pulse" />
                      ))}
                    </div>
                  ) : newSlots.length === 0 ? (
                    <div className="p-4 text-center rounded-xl bg-odoo-section border border-dashed border-odoo-border">
                      <p className="text-sm text-odoo-muted">No slots available for this date.</p>
                    </div>
                  ) : (
                    <div className="grid grid-cols-3 gap-2">
                      {newSlots.map((s, i) => (
                        <button
                          key={i}
                          onClick={() => setNewSlot(s)}
                          className={`p-2 rounded-lg border-2 text-center text-sm font-medium transition-all ${
                            newSlot?.startTime === s.startTime
                              ? 'border-odoo-primary bg-odoo-primary/10 text-odoo-primary'
                              : 'border-odoo-border text-odoo-muted hover:border-odoo-primary/30'
                          }`}
                        >
                          {formatMinutesToTime(s.startTime)}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
            <div className="flex gap-3 mt-8">
              <button onClick={() => setRescheduleModal(null)} className="btn-secondary flex-1">
                Cancel
              </button>
              <button
                onClick={handleReschedule}
                disabled={!newSlot || !!actionLoading}
                className="btn-primary flex-1 flex items-center justify-center gap-2"
              >
                {actionLoading === 'reschedule' ? (
                  'Saving...'
                ) : (
                  <>
                    <RefreshCw className="h-4 w-4" /> Confirm
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
};

export default CustomerDashboard;
