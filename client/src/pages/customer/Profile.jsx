import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Calendar, Clock, MapPin, User, MailOpen, X, RefreshCw, CalendarDays, ChevronRight, CreditCard } from 'lucide-react';
import DashboardLayout from '../../components/DashboardLayout';
import api from '../../api/axiosInstance';
import { useAuth } from '../../context/AuthContext';
import { formatDate, formatMinutesToTime } from '../../utils/dateFormatter';

const statusBadge = (status) => {
  const map = {
    pending: 'badge-pending',
    pending_payment: 'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400',
    confirmed: 'badge-confirmed',
    cancelled: 'badge-cancelled',
    rejected: 'badge-rejected',
    completed: 'badge-completed',
  };
  return `badge ${map[status] || 'badge-pending'}`;
};

const Profile = () => {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState('upcoming');
  const [rescheduleModal, setRescheduleModal] = useState(null);
  const [newDate, setNewDate] = useState('');
  const [newSlots, setNewSlots] = useState([]);
  const [newSlot, setNewSlot] = useState(null);
  const [slotsLoading, setSlotsLoading] = useState(false);
  const [actionLoading, setActionLoading] = useState('');

  const [editMode, setEditMode] = useState(false);
  const [profileForm, setProfileForm] = useState({ name: '', phone: '' });
  const [photoLoading, setPhotoLoading] = useState(false);

  const today = new Date().toISOString().split('T')[0];

  const fetchBookings = () => {
    api
      .get('/bookings/my')
      .then((res) => setBookings(res.data.bookings))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchBookings();
    if (user) {
      setProfileForm({ name: user.name || '', phone: user.phone || '' });
    }
  }, [user]);

  const handleProfileUpdate = async (e) => {
    e.preventDefault();
    setActionLoading('profile');
    try {
      const res = await api.patch('/users/profile', profileForm);
      const token = localStorage.getItem('token');
      login(res.data.user, token);
      setEditMode(false);
      alert('Profile updated successfully');
    } catch (err) {
      alert(err.response?.data?.message || 'Update failed');
    } finally {
      setActionLoading('');
    }
  };

  const handlePhotoUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const formData = new FormData();
    formData.append('profilePhoto', file);

    setPhotoLoading(true);
    try {
      const res = await api.patch('/users/profile-photo', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      const token = localStorage.getItem('token');
      login(res.data.user, token);
      alert('Photo updated successfully');
    } catch (err) {
      alert(err.response?.data?.message || 'Photo upload failed');
    } finally {
      setPhotoLoading(false);
    }
  };

  const upcoming = bookings.filter((b) => ['pending', 'confirmed', 'pending_payment'].includes(b.status));
  const past = bookings.filter((b) => ['cancelled', 'completed', 'rejected'].includes(b.status));
  const displayed = tab === 'upcoming' ? upcoming : past;

  const handleCancel = async (id) => {
    if (!confirm('Are you sure you want to cancel this appointment?')) return;
    setActionLoading(id + 'cancel');
    try {
      const res = await api.patch(`/bookings/${id}/cancel`);
      alert(res.data.message);
      if (res.data.redirectUrl) {
        navigate(res.data.redirectUrl);
      } else {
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
      const res = await api.get(`/bookings/availability?serviceId=${rescheduleModal.service._id}&date=${d}`);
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
      fetchBookings();
    } catch (err) {
      alert(err.response?.data?.message || 'Reschedule failed');
    } finally {
      setActionLoading('');
    }
  };

  const canAction = (b, type) => {
    const isAllowed = type === 'cancel' ? b.service?.allowCancellation : b.service?.allowReschedule;
    if (!isAllowed) return { allowed: false, reason: 'Disabled' };
    return { allowed: true }; // Temporarily bypassed for testing
  };

  return (
    <DashboardLayout title="My Profile & Appointments">
      <div className="max-w-3xl mx-auto space-y-4 md:space-y-6">
        {/* Profile Card */}
        <div className="card p-4 md:p-6">
          <div className="flex flex-col sm:flex-row items-center sm:items-start gap-4 md:gap-6">
            <div className="relative">
              <div className="w-24 h-24 rounded-3xl bg-odoo-primary flex items-center justify-center text-white text-3xl font-bold overflow-hidden shadow-lg">
                {user?.profilePhoto ? (
                  <img src={user.profilePhoto} alt={user.name} className="w-full h-full object-cover" />
                ) : (
                  user?.name?.[0]?.toUpperCase()
                )}
                {photoLoading && (
                  <div className="absolute inset-0 bg-black/50 flex items-center justify-center">
                    <div className="w-6 h-6 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  </div>
                )}
              </div>
              <label className="absolute -bottom-2 -right-2 w-8 h-8 bg-white dark:bg-odoo-bg rounded-full shadow-md border border-odoo-border flex items-center justify-center cursor-pointer hover:bg-gray-50 transition-colors">
                <input type="file" className="hidden" accept="image/*" onChange={handlePhotoUpload} disabled={photoLoading} />
                <span className="text-lg">📷</span>
              </label>
            </div>

            <div className="flex-1 text-center sm:text-left">
              {editMode ? (
                <form onSubmit={handleProfileUpdate} className="space-y-3">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <input
                      type="text"
                      className="input-field py-1.5"
                      placeholder="Name"
                      value={profileForm.name}
                      onChange={(e) => setProfileForm({ ...profileForm, name: e.target.value })}
                      required
                    />
                    <input
                      type="text"
                      className="input-field py-1.5"
                      placeholder="Phone"
                      value={profileForm.phone}
                      onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })}
                    />
                  </div>
                  <div className="flex justify-center sm:justify-start gap-2">
                    <button type="submit" disabled={actionLoading === 'profile'} className="btn-primary text-xs py-1.5 px-4">
                      {actionLoading === 'profile' ? 'Saving...' : 'Save Changes'}
                    </button>
                    <button type="button" onClick={() => setEditMode(false)} className="btn-secondary text-xs py-1.5 px-4">
                      Cancel
                    </button>
                  </div>
                </form>
              ) : (
                <>
                  <div className="flex flex-col sm:flex-row sm:items-center gap-2 mb-1">
                    <h2 className="text-2xl font-bold text-odoo-text">{user?.name}</h2>
                    <span className="text-[10px] bg-odoo-primary/10 text-odoo-primary px-2 py-0.5 rounded-full font-bold uppercase tracking-wider w-fit mx-auto sm:mx-0">
                      {user?.role}
                    </span>
                  </div>
                  <p className="text-odoo-muted text-sm">{user?.email}</p>
                  {user?.phone && <p className="text-odoo-muted text-sm mt-1">📞 {user.phone}</p>}
                  <button onClick={() => setEditMode(true)} className="mt-3 text-xs font-bold text-odoo-primary hover:underline flex items-center gap-1 justify-center sm:justify-start">
                    Edit Profile Details →
                  </button>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex gap-2 border-b border-odoo-border">
          {[
            ['upcoming', `Upcoming (${upcoming.length})`],
            ['past', `Past (${past.length})`],
          ].map(([key, label]) => (
            <button
              key={key}
              onClick={() => setTab(key)}
              className={`pb-3 px-4 text-sm font-medium transition-colors ${
                tab === key ? 'border-b-2 border-odoo-primary text-odoo-primary' : 'text-odoo-muted hover:text-odoo-text'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {/* Bookings List */}
        {loading ? (
          <div className="space-y-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-28 card animate-pulse" />
            ))}
          </div>
        ) : displayed.length === 0 ? (
          <div className="card p-16 text-center">
            <div className="flex justify-center mb-3 text-odoo-muted">
              <MailOpen className="h-12 w-12" />
            </div>
            <p className="text-odoo-muted">No {tab} appointments</p>
          </div>
        ) : (
          <div className="space-y-3">
            {displayed.map((b) => (
              <div
                key={b._id}
                className="card p-5 hover:border-odoo-primary/50 transition-all group relative"
              >
                <Link to={`/customer/booking-confirmation/${b._id}`} className="absolute inset-0 z-0" />
                
                <div className="relative z-10">
                  <div className="flex items-start justify-between mb-3">
                    <div>
                      <h3 className="font-semibold text-odoo-text group-hover:text-odoo-primary transition-colors">
                        {b.service?.title}
                      </h3>
                      <p className="text-sm text-odoo-muted flex items-center gap-1.5">
                        <User className="h-4 w-4" /> {b.organiser?.name}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className={statusBadge(b.status)}>
                        {b.status === 'pending_payment' ? 'Ready for Payment' : b.status}
                      </span>
                      <ChevronRight className="h-4 w-4 text-odoo-border group-hover:text-odoo-primary transition-colors" />
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-x-5 gap-y-2 text-sm text-odoo-muted mb-4">
                    <span className="flex items-center gap-1.5">
                      <Calendar className="h-4 w-4" /> {formatDate(b.date)}
                    </span>
                    <span className="flex items-center gap-1.5">
                      <Clock className="h-4 w-4" /> {formatMinutesToTime(b.startTime)} –{' '}
                      {formatMinutesToTime(b.endTime)}
                    </span>
                    {b.service?.venue && (
                      <span className="flex items-center gap-1.5">
                        <MapPin className="h-4 w-4" /> {b.service.venue}
                      </span>
                    )}
                  </div>

                    <div className="mt-4 pt-4 border-t border-odoo-border">
                      <Link 
                        to={`/customer/booking-confirmation/${b._id}`}
                        className="btn-secondary text-[10px] py-1.5 px-3 inline-flex items-center gap-1.5"
                      >
                        View Details <ChevronRight className="h-3 w-3" />
                      </Link>
                    </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Reschedule Modal */}
      {rescheduleModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="card p-6 w-full max-w-md">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-bold text-lg text-odoo-text">Reschedule Appointment</h3>
              <button onClick={() => setRescheduleModal(null)} className="text-odoo-muted hover:text-odoo-text transition-colors">
                <X className="h-5 w-5" />
              </button>
            </div>
            <p className="text-sm text-odoo-muted mb-6 flex items-center gap-1.5 font-medium">
              <CalendarDays className="h-4 w-4" /> {rescheduleModal.service?.title}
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
                {actionLoading === 'reschedule' ? 'Saving...' : <><RefreshCw className="h-4 w-4" /> Confirm</>}              </button>
            </div>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
};

export default Profile;
