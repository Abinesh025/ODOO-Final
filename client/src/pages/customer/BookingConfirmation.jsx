import { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { 
  CheckCircle, 
  Clock, 
  Calendar, 
  MapPin, 
  CreditCard, 
  ClipboardList, 
  ArrowLeft,
  CalendarDays,
  User,
  History,
  Hourglass,
  Video,
  Layout,
  X,
  RefreshCw,
  ChevronRight,
  ChevronLeft,
  Rocket
} from 'lucide-react';
import DashboardLayout from '../../components/DashboardLayout';
import api from '../../api/axiosInstance';
import { formatDate, formatMinutesToTime } from '../../utils/dateFormatter';
import { useAuth } from '../../context/AuthContext';

const BookingConfirmation = () => {
  const { user } = useAuth();
  const { bookingId } = useParams();
  const navigate = useNavigate();
  const [booking, setBooking] = useState(null);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState('');

  // Reschedule state
  const [rescheduleModal, setRescheduleModal] = useState(null);
  const [newDate, setNewDate] = useState('');
  const [newSlots, setNewSlots] = useState([]);
  const [newSlot, setNewSlot] = useState(null);
  const [slotsLoading, setSlotsLoading] = useState(false);

  useEffect(() => {
    fetchBooking();
  }, [bookingId]);

  const fetchBooking = () => {
    api
      .get(`/bookings/${bookingId}`)
      .then((res) => setBooking(res.data.booking))
      .finally(() => setLoading(false));
  };

  const handleCancel = async () => {
    if (!confirm('Are you sure you want to cancel this appointment?')) return;
    setActionLoading('cancel');
    try {
      const res = await api.patch(`/bookings/${bookingId}/cancel`);
      alert(res.data.message);
      if (res.data.redirectUrl) {
        navigate(res.data.redirectUrl);
      } else if (booking.service?._id) {
        navigate(`/customer/book/${booking.service._id}`);
      } else {
        fetchBooking();
      }
    } catch (err) {
      alert(err.response?.data?.message || 'Cancellation failed');
    } finally {
      setActionLoading('');
    }
  };

  const openReschedule = () => {
    setRescheduleModal(booking);
    setNewDate('');
    setNewSlot(null);
    setNewSlots([]);
  };

  const fetchNewSlots = async (d) => {
    setNewDate(d);
    setNewSlot(null);
    if (!d) return;
    setSlotsLoading(true);
    try {
      const res = await api.get(`/bookings/availability?serviceId=${booking.service._id}&date=${d}`);
      setNewSlots(res.data.slots);
    } catch {
      setNewSlots([]);
    } finally {
      setSlotsLoading(false);
    }
  };

  const handleRescheduleSubmit = async () => {
    if (!newSlot || !newDate) return;
    setActionLoading('reschedule');
    try {
      const res = await api.patch(`/bookings/${bookingId}/reschedule`, {
        date: newDate,
        startTime: newSlot.startTime,
        endTime: newSlot.endTime,
      });
      alert(res.data.message);
      setRescheduleModal(null);
      fetchBooking();
    } catch (err) {
      alert(err.response?.data?.message || 'Reschedule failed');
    } finally {
      setActionLoading('');
    }
  };

  const handleSubmitWork = async () => {
    setActionLoading('submit');
    try {
      const res = await api.patch(`/bookings/${bookingId}/submit`);
      alert(res.data.message);
      fetchBooking();
    } catch (err) {
      alert(err.response?.data?.message || 'Submission failed');
    } finally {
      setActionLoading('');
    }
  };

  const handleLatePayment = async () => {
    try {
      setActionLoading('payment');
      const paymentAmount = booking.paymentAmount || booking.service?.price || 0;
      
      if (paymentAmount <= 0) {
        alert('The service does not have a valid price configured. Please contact the organiser to configure the service price.');
        setActionLoading('');
        return;
      }

      const { data: orderRes } = await api.post('/payment/create-order', {
        amount: paymentAmount,
        serviceId: booking.service?._id || booking.service,
      });

      const options = {
        key: import.meta.env.VITE_RAZORPAY_KEY_ID,
        amount: orderRes.order.amount,
        currency: orderRes.order.currency,
        name: 'Odoo Appointments',
        description: `Payment for ${booking.service?.title}`,
        order_id: orderRes.order.id,
        handler: async function (response) {
          try {
            await api.post('/payment/verify', {
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
              bookingId: booking._id,
            });
            alert('Payment successful!');
            fetchBooking();
          } catch (err) {
            alert('Verification failed. Please contact support.');
          }
        },
        prefill: {
          name: user?.name,
          email: user?.email,
        },
        theme: {
          color: '#714b67',
        },
      };

      const rzp = new window.Razorpay(options);
      rzp.open();
    } catch (err) {
      console.error('Late Payment Error:', err);
      alert(err.response?.data?.message || 'Could not initiate payment. Please try again.');
    } finally {
      setActionLoading('');
    }
  };

  const canAction = (type) => {
    if (!booking) return { allowed: false };
    const isAllowed = type === 'cancel' ? booking.service?.allowCancellation : booking.service?.allowReschedule;
    if (!isAllowed) return { allowed: false, reason: 'Disabled' };

    // Temporarily disabled for testing
    return { allowed: true };
    /*
    const hoursLimit = type === 'cancel' ? 1 : 1; // 1 hour rule as per requirement
    */
  };

  if (loading)
    return (
      <DashboardLayout title="Booking Confirmation">
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-odoo-primary" />
        </div>
      </DashboardLayout>
    );

  if (!booking)
    return (
      <DashboardLayout title="Booking Confirmation">
        <div className="text-center py-20">
          <p className="text-odoo-muted">Booking not found.</p>
          <Link to="/customer/dashboard" className="btn-primary mt-4 inline-block">
            <ArrowLeft className="inline-block mr-2 h-4 w-4" /> Go to Dashboard
          </Link>
        </div>
      </DashboardLayout>
    );

  const isConfirmed = booking.status === 'confirmed';
  const isPending = booking.status === 'pending';
  const isActive = ['pending', 'confirmed'].includes(booking.status);
  const cancelRule = canAction('cancel');
  const rescheduleRule = canAction('reschedule');
  const today = new Date().toISOString().split('T')[0];

  return (
    <DashboardLayout title="Booking Confirmation">
      <div className="max-w-lg mx-auto px-1 sm:px-0">
        {/* Status Banner */}
        <div
          className={`card p-6 sm:p-8 text-center mb-6 border-2 ${
            isConfirmed 
              ? 'border-green-100 dark:border-green-900/30 bg-green-50/30 dark:bg-green-900/10' 
              : booking.status === 'cancelled'
                ? 'border-red-100 dark:border-red-900/30 bg-red-50/30 dark:bg-red-900/10'
                : 'border-yellow-100 dark:border-yellow-900/30 bg-yellow-50/30 dark:bg-yellow-900/10'
          }`}
        >
          <div className="flex justify-center mb-4">
            {isConfirmed ? (
              <div className="w-16 h-16 rounded-full bg-green-100 dark:bg-green-900/50 flex items-center justify-center">
                <CheckCircle className="h-8 w-8 text-green-600 dark:text-green-400" />
              </div>
            ) : booking.status === 'cancelled' ? (
              <div className="w-16 h-16 rounded-full bg-red-100 dark:bg-red-900/50 flex items-center justify-center">
                <X className="h-8 w-8 text-red-600 dark:text-red-400" />
              </div>
            ) : (
              <div className="w-16 h-16 rounded-full bg-yellow-100 dark:bg-yellow-900/50 flex items-center justify-center">
                <Hourglass className="h-8 w-8 text-yellow-600 dark:text-yellow-400" />
              </div>
            )}
          </div>
          
          <h1 className="text-2xl font-bold text-odoo-text mb-2">
            {booking.status === 'cancelled' 
              ? 'Appointment Cancelled'
              : booking.status === 'draft'
                ? 'Work Ready for Submission'
                : booking.rescheduleHistory?.length > 0 
                  ? 'Appointment Rescheduled!' 
                  : isConfirmed 
                    ? 'Appointment confirmed.' 
                    : booking.status === 'pending_payment'
                      ? 'Payment Required'
                      : 'Appointment reserved.'}
          </h1>
          <p className="text-odoo-muted text-sm max-w-sm mx-auto">
            {isConfirmed
              ? 'Your appointment has been successfully confirmed and scheduled.'
              : isPending
                ? 'Your booking is waiting for organiser approval.'
                : booking.status === 'draft'
                  ? 'Please review your details and submit your work to the organiser.'
                  : booking.status === 'cancelled'
                    ? 'This appointment has been cancelled.'
                    : 'Your booking has been submitted.'}
          </p>
          
          <div
            className={`inline-flex items-center gap-2 mt-5 px-4 py-1.5 rounded-full text-xs font-bold uppercase tracking-wider ${
              isConfirmed
                ? 'bg-green-100 text-green-700'
                : booking.status === 'cancelled' || booking.status === 'rejected'
                  ? 'bg-red-100 text-red-700'
                  : booking.status === 'pending_payment'
                    ? 'bg-purple-100 text-purple-700'
                    : 'bg-yellow-100 text-yellow-700'
            }`}
          >
            {booking.status === 'pending_payment' 
              ? 'Ready for Payment' 
              : booking.status === 'draft'
                ? 'Draft - Not Submitted'
                : booking.status}
          </div>

          {booking.status === 'pending_payment' && (
            <div className="mt-6">
              <button
                onClick={() => {
                  if (window.Razorpay) {
                    handleLatePayment();
                  } else {
                    const script = document.createElement('script');
                    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
                    script.async = true;
                    script.onload = () => handleLatePayment();
                    document.body.appendChild(script);
                  }
                }}
                className="btn-primary w-full py-3 flex items-center justify-center gap-2 shadow-lg shadow-odoo-primary/20"
              >
                <CreditCard className="h-5 w-5" /> Pay Now
              </button>
            </div>
          )}

          {booking.status === 'draft' && (
            <div className="mt-6">
              <button
                onClick={handleSubmitWork}
                disabled={!!actionLoading}
                className="btn-primary w-full py-3 flex items-center justify-center gap-2 shadow-lg shadow-odoo-primary/20"
              >
                <Rocket className="h-5 w-5" /> {actionLoading === 'submit' ? 'Submitting...' : 'Submit to Organiser'}
              </button>
            </div>
          )}
        </div>
 

        {/* User Actions */}
        {isActive && booking.status !== 'pending_payment' && (
          <div className="card p-4 mb-4 flex flex-col sm:flex-row gap-3">
            <button
              onClick={openReschedule}
              className="btn-secondary flex-1 flex items-center justify-center gap-2 py-2.5"
            >
              <RefreshCw className="h-4 w-4" /> Reschedule
            </button>
            <button
              onClick={handleCancel}
              disabled={!!actionLoading}
              className="btn-secondary flex-1 flex items-center justify-center gap-2 py-2.5 text-red-600 border-red-100 hover:bg-red-50"
            >
              <X className="h-4 w-4" /> Cancel Appointment
            </button>
          </div>
        )}

        {/* Booking Details */}
        <div className="card p-6 mb-4">
          <div className="flex items-center gap-2 mb-6 pb-4 border-b border-odoo-border">
            <ClipboardList className="h-5 w-5 text-odoo-primary" />
            <h2 className="font-bold text-odoo-text">Appointment Details</h2>
          </div>
          
          <div className="space-y-4">
            {[
              { icon: CalendarDays, label: 'Service', value: booking.service?.title },
              { 
                icon: User, 
                label: 'Organiser', 
                value: booking.provider?.name || booking.organiser?.name 
              },
              booking.resource && { icon: Layout, label: 'Resource', value: booking.resource.name },
              { icon: Calendar, label: 'Date', value: formatDate(booking.date) },
              { icon: Clock, label: 'Time', value: `${formatMinutesToTime(booking.startTime)} – ${formatMinutesToTime(booking.endTime)}` },
              { icon: History, label: 'Duration', value: `${booking.service?.duration} minutes` },
              { 
                icon: (booking.venue || booking.service?.venue) === 'Online' ? Video : MapPin, 
                label: 'Venue', 
                value: booking.venue || booking.service?.venue 
              },
              { 
                icon: CreditCard, 
                label: 'Payment', 
                value: booking.paymentStatus === 'not_required' ? 'Not required' : booking.paymentStatus.toUpperCase() 
              },
            ]
              .filter(Boolean)
              .map((item, idx) => (
                <div key={idx} className="flex items-start justify-between">
                  <div className="flex items-center gap-2 text-odoo-muted">
                    <item.icon className="h-4 w-4" />
                    <span className="text-xs font-medium uppercase tracking-tight">{item.label}</span>
                  </div>
                  <span className="font-semibold text-odoo-text text-sm text-right">{item.value}</span>
                </div>
              ))}
          </div>
        </div>

        {/* Booking ID */}
        <div className="card p-4 mb-6 bg-odoo-section border-dashed">
          <p className="text-[10px] font-bold text-odoo-muted uppercase tracking-widest mb-1">Booking Reference</p>
          <p className="font-mono text-sm text-odoo-text break-all select-all">{booking._id}</p>
        </div>

        <div className="flex gap-3">
          <Link to="/customer/dashboard" className="btn-secondary flex-1 text-center py-2.5 flex items-center justify-center gap-2">
            <ArrowLeft className="h-4 w-4" /> Dashboard
          </Link>
          <Link to="/customer/my-appointments" className="btn-primary flex-1 text-center py-2.5">
            My Appointments
          </Link>
        </div>
      </div>

      {/* Reschedule Modal */}
      {rescheduleModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="card w-full max-w-md p-6 relative animate-in fade-in zoom-in duration-200">
            <button
              onClick={() => setRescheduleModal(null)}
              className="absolute top-4 right-4 p-2 rounded-xl hover:bg-odoo-section transition-colors"
            >
              <X className="h-5 w-5" />
            </button>

            <h3 className="text-xl font-bold mb-1">Reschedule Appointment</h3>
            <p className="text-sm text-odoo-muted mb-6">Choose a new date and time for your appointment.</p>

            <div className="space-y-5">
              <div className="p-3 rounded-xl bg-odoo-section border border-odoo-border">
                <p className="text-[10px] font-bold text-odoo-muted uppercase mb-1">Current Schedule</p>
                <p className="text-sm font-semibold">{formatDate(booking.date)} at {formatMinutesToTime(booking.startTime)}</p>
              </div>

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
                onClick={handleRescheduleSubmit}
                disabled={!newSlot || actionLoading === 'reschedule'}
                className="btn-primary flex-1 flex items-center justify-center gap-2"
              >
                {actionLoading === 'reschedule' ? (
                  'Saving...'
                ) : (
                  <>
                    Confirm <ChevronRight className="h-4 w-4" />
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

export default BookingConfirmation;
