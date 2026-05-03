import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  Calendar,
  Clock,
  MapPin,
  User,
  CreditCard,
  ChevronRight,
  ChevronLeft,
  Frown,
  CheckCircle,
  Video,
} from 'lucide-react';
import api from '../../api/axiosInstance';
import ThemeToggle from '../../components/ThemeToggle';
import { useAuth } from '../../context/AuthContext';
import { formatDate, formatMinutesToTime } from '../../utils/dateFormatter';
import logo from '../../assets/odoo.png';

const steps = ['Select Date', 'Choose Slot', 'Your Details', 'Confirm'];

const PublicBookingPage = () => {
  const { shareSlug } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [step, setStep] = useState(0);
  const [service, setService] = useState(null);
  const [date, setDate] = useState('');
  const [slots, setSlots] = useState([]);
  const [selectedSlot, setSelectedSlot] = useState(null);
  const [capacity, setCapacity] = useState(1);
  const [answers, setAnswers] = useState([]);
  const [slotsLoading, setSlotsLoading] = useState(false);
  const [booking, setBooking] = useState(false);
  const [error, setError] = useState('');

  // Custom user details if not logged in (simplified for demo)
  // For a real app, you might want to create a guest booking or force login
  // Here we'll force login if required or assume user context
  const today = new Date().toISOString().split('T')[0];

  useEffect(() => {
    api
      .get(`/services/slug/${shareSlug}`)
      .then((res) => {
        setService(res.data.service);
        setAnswers(
          (res.data.service.questions || []).map((q) => ({ question: q.question, answer: '' }))
        );
      })
      .catch(() => {
        // fallback to id if slug doesn't work for backward compatibility
        api
          .get(`/services/${shareSlug}`)
          .then((res) => {
            setService(res.data.service);
            setAnswers(
              (res.data.service.questions || []).map((q) => ({ question: q.question, answer: '' }))
            );
          })
          .catch(() => navigate('/appointments'));
      });
  }, [shareSlug, navigate]);

  const fetchSlots = async (d) => {
    setSlotsLoading(true);
    setSlots([]);
    setSelectedSlot(null);
    try {
      const res = await api.get(`/bookings/availability?serviceId=${service._id}&date=${d}`);
      setSlots(res.data.slots);
    } catch {
      setSlots([]);
    } finally {
      setSlotsLoading(false);
    }
  };

  const handleDateChange = (d) => {
    setDate(d);
    if (d) fetchSlots(d);
  };

  const handleBook = async () => {
    if (!user) {
      // If user is not logged in, redirect to login with returnUrl
      // Simple way: alert them
      alert('Please login to book an appointment.');
      navigate('/login');
      return;
    }

    if (!selectedSlot || !date) return;
    setBooking(true);
    setError('');
    try {
      const res = await api.post('/bookings', {
        serviceId: service._id,
        date,
        startTime: selectedSlot.startTime,
        endTime: selectedSlot.endTime,
        capacity,
        answers,
      });
      navigate(`/booking-confirmation/${res.data.booking._id}`);
    } catch (err) {
      setError(err.response?.data?.message || 'Booking failed. Please try again.');
      setStep(1);
    } finally {
      setBooking(false);
    }
  };

  if (!service)
    return (
      <div className="min-h-screen bg-odoo-bg flex items-center justify-center">
        <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-odoo-primary" />
      </div>
    );

  return (
    <div className="min-h-screen bg-odoo-section text-odoo-text flex flex-col">
      <nav className="border-b border-odoo-border bg-odoo-bg sticky top-0 z-50">
        <div className="max-w-4xl mx-auto px-4 h-16 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-3">
            <img src={logo} alt="Odoo Appointments" className="h-9 w-9 rounded-xl shadow-sm object-contain" />
            <span className="font-bold hidden sm:block">Odoo Appointments</span>
          </Link>
          <div className="flex items-center gap-3">
            <ThemeToggle />
            {!user && (
              <Link to="/login" className="btn-secondary text-sm py-1.5 px-4">
                Login to Book
              </Link>
            )}
          </div>
        </div>
      </nav>

      <main className="flex-1 py-8 px-4">
        <div className="max-w-3xl mx-auto space-y-6">
          <div className="card p-6 flex flex-col sm:flex-row gap-5 items-start sm:items-center">
            <div className="w-16 h-16 rounded-2xl bg-odoo-primary/10 flex items-center justify-center text-odoo-primary flex-shrink-0">
              <Calendar className="h-10 w-10" />
            </div>
            <div>
              <h1 className="font-bold text-2xl mb-1">{service.title}</h1>
              <div className="flex flex-wrap gap-x-5 gap-y-2 text-sm text-odoo-muted">
                <span className="flex items-center gap-1.5">
                  <Clock className="h-4 w-4" /> {service.duration} mins
                </span>
                {service.venue && (
                  <span className="flex items-center gap-1.5">
                    {service.venue === 'Online' ? (
                      <Video className="h-4 w-4 text-blue-500" />
                    ) : (
                      <MapPin className="h-4 w-4" />
                    )}
                    {service.venue}
                  </span>
                )}
                <span className="flex items-center gap-1.5">
                  <User className="h-4 w-4" /> {service.organiser?.name}
                </span>
                {service.advancePaymentEnabled && (
                  <span className="flex items-center gap-1.5 text-orange-500 font-medium">
                    <CreditCard className="h-4 w-4" /> Payment Required
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {steps.map((s, i) => (
              <div key={i} className="flex items-center gap-2 flex-1">
                <div
                  className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold transition-all ${
                    i <= step ? 'bg-odoo-primary text-white' : 'bg-odoo-border text-odoo-muted'
                  }`}
                >
                  {i + 1}
                </div>
                <span
                  className={`text-xs font-medium hidden sm:block ${i <= step ? 'text-odoo-primary' : 'text-odoo-muted'}`}
                >
                  {s}
                </span>
                {i < steps.length - 1 && (
                  <div
                    className={`flex-1 h-0.5 ${i < step ? 'bg-odoo-primary' : 'bg-odoo-border'}`}
                  />
                )}
              </div>
            ))}
          </div>

          {error && (
            <div className="p-4 rounded-xl bg-red-50 dark:bg-red-900/20 border border-red-200 text-red-600 text-sm">
              {error}
            </div>
          )}

          {step === 0 && (
            <div className="card p-6">
              <h3 className="font-semibold text-lg mb-4">Select a Date</h3>
              <input
                type="date"
                className="input-field max-w-sm"
                min={today}
                value={date}
                onChange={(e) => handleDateChange(e.target.value)}
              />
              <div className="mt-6">
                <button
                  disabled={!date}
                  onClick={() => setStep(1)}
                  className="btn-primary w-full sm:w-auto px-8 flex items-center justify-center gap-2"
                >
                  Continue <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}

          {step === 1 && (
            <div className="card p-6">
              <div className="flex items-center justify-between mb-6">
                <h3 className="font-semibold text-lg">Available Slots — {formatDate(date)}</h3>
                <button
                  onClick={() => {
                    setStep(0);
                    setSelectedSlot(null);
                  }}
                  className="text-sm text-odoo-primary font-medium hover:underline flex items-center gap-1"
                >
                  <ChevronLeft className="h-4 w-4" /> Change Date
                </button>
              </div>

              {slotsLoading ? (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {[1, 2, 3, 4].map((i) => (
                    <div key={i} className="h-14 rounded-xl bg-odoo-section animate-pulse" />
                  ))}
                </div>
              ) : slots.length === 0 ? (
                <div className="text-center py-12 border-2 border-dashed border-odoo-border rounded-xl">
                  <div className="flex justify-center mb-3 text-odoo-muted">
                    <Frown className="h-12 w-12" />
                  </div>
                  <p className="text-odoo-muted">No available slots for this date.</p>
                  <button onClick={() => setStep(0)} className="btn-secondary mt-4 text-sm">
                    Pick Another Date
                  </button>
                </div>
              ) : (
                <>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
                    {slots.map((slot, i) => (
                      <button
                        key={i}
                        onClick={() => setSelectedSlot(slot)}
                        className={`p-3 rounded-xl border-2 text-center transition-all ${
                          selectedSlot?.startTime === slot.startTime
                            ? 'border-odoo-primary bg-odoo-primary/10 text-odoo-primary'
                            : 'border-odoo-border hover:border-odoo-primary/50'
                        }`}
                      >
                        <div className="font-semibold">{formatMinutesToTime(slot.startTime)}</div>
                        <div className="text-xs text-odoo-muted mt-1">to {formatMinutesToTime(slot.endTime)}</div>
                        {(service.maxBookingsPerSlot > 1 || service.capacity > 1) && (
                          <div className="text-[10px] text-green-600 font-medium mt-1">
                            {slot.spotsLeft} left
                          </div>
                        )}
                      </button>
                    ))}
                  </div>

                  {service.manageCapacity && selectedSlot && (
                    <div className="mb-6 max-w-xs">
                      <label className="label">Number of People</label>
                      <input
                        type="number"
                        className="input-field"
                        min={1}
                        max={selectedSlot.spotsLeft}
                        value={capacity}
                        onChange={(e) => setCapacity(Number(e.target.value))}
                      />
                    </div>
                  )}

                  <div className="mt-4">
                    <button
                      disabled={!selectedSlot}
                      onClick={() => setStep(2)}
                      className="btn-primary w-full sm:w-auto px-8 flex items-center justify-center gap-2"
                    >
                      Continue <ChevronRight className="h-4 w-4" />
                    </button>
                  </div>
                </>
              )}
            </div>
          )}

          {step === 2 && (
            <div className="card p-6">
              <div className="flex items-center justify-between mb-6">
                <h3 className="font-semibold text-lg">Booking Details</h3>
                <button
                  onClick={() => setStep(1)}
                  className="text-sm text-odoo-primary hover:underline"
                >
                  ← Back
                </button>
              </div>

              {!user ? (
                <div className="text-center py-8">
                  <p className="mb-4">You need to be logged in to complete this booking.</p>
                  <Link to="/login" className="btn-primary">
                    Login to Continue
                  </Link>
                </div>
              ) : (
                <>
                  {answers.length === 0 ? (
                    <p className="text-odoo-muted text-sm mb-6">
                      No additional information required. Please review and confirm.
                    </p>
                  ) : (
                    <div className="space-y-5 mb-6">
                      {service.questions?.map((q, i) => (
                        <div key={i}>
                          <label className="label">
                            {q.question}
                            {q.required && ' *'}
                          </label>
                          {q.type === 'select' ? (
                            <select
                              className="input-field"
                              value={answers[i]?.answer}
                              onChange={(e) => {
                                const a = [...answers];
                                a[i].answer = e.target.value;
                                setAnswers(a);
                              }}
                            >
                              <option value="">Select an option</option>
                              {q.options?.map((opt) => (
                                <option key={opt} value={opt}>
                                  {opt}
                                </option>
                              ))}
                            </select>
                          ) : (
                            <input
                              type="text"
                              className="input-field"
                              placeholder="Your answer..."
                              value={answers[i]?.answer}
                              onChange={(e) => {
                                const a = [...answers];
                                a[i].answer = e.target.value;
                                setAnswers(a);
                              }}
                            />
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                  <button
                    onClick={() => setStep(3)}
                    className="btn-primary w-full sm:w-auto px-8 flex items-center justify-center gap-2"
                  >
                    Review Booking <ChevronRight className="h-4 w-4" />
                  </button>
                </>
              )}
            </div>
          )}

          {step === 3 && (
            <div className="card p-6">
              <div className="flex items-center justify-between mb-6">
                <h3 className="font-semibold text-lg">Confirm Booking</h3>
                <button
                  onClick={() => setStep(2)}
                  className="text-sm text-odoo-primary font-medium hover:underline flex items-center gap-1"
                >
                  <ChevronLeft className="h-4 w-4" /> Back
                </button>
              </div>

              <div className="bg-odoo-section rounded-xl p-5 mb-6 space-y-3">
                {[
                  ['Service', service.title],
                  ['Provider', service.organiser?.name],
                  ['Date', formatDate(date)],
                  ['Time', `${formatMinutesToTime(selectedSlot?.startTime)} – ${formatMinutesToTime(selectedSlot?.endTime)}`],
                  ['Duration', `${service.duration} minutes`],
                  service.venue ? ['Venue', service.venue] : null,
                  service.manageCapacity ? ['People', capacity] : null,
                  [
                    'Payment',
                    service.advancePaymentEnabled
                      ? `Required (Demo Mode) - ${service.price || 0}`
                      : 'Not required',
                  ],
                  [
                    'Confirmation',
                    service.manualConfirmationEnabled ? 'Manual (awaiting organiser)' : 'Automatic',
                  ],
                ]
                  .filter(Boolean)
                  .map(([label, value]) => (
                    <div
                      key={label}
                      className="flex justify-between items-center py-2 border-b border-odoo-border last:border-0"
                    >
                      <span className="text-odoo-muted text-sm">{label}</span>
                      <span className="font-semibold text-sm">{value}</span>
                    </div>
                  ))}
              </div>

              {service.advancePaymentEnabled && (
                <div className="mb-6 p-4 rounded-xl bg-orange-50 border border-orange-200 text-orange-800 text-sm flex gap-3">
                  <CreditCard className="h-5 w-5 text-orange-600 flex-shrink-0 mt-0.5" />
                  <div>
                    <p className="font-semibold mb-1">Payment Required</p>
                    <p className="opacity-90">
                      This is a demo mode. Payment will be marked as pending and no actual charge
                      will be made.
                    </p>
                  </div>
                </div>
              )}

              <button
                onClick={handleBook}
                disabled={booking}
                className="btn-primary w-full text-center py-3 text-lg flex items-center justify-center gap-2"
              >
                {booking ? (
                  'Processing...'
                ) : (
                  <>
                    <CheckCircle className="h-5 w-5" /> Confirm Appointment
                  </>
                )}
              </button>
            </div>
          )}
        </div>
      </main>
    </div>
  );
};

export default PublicBookingPage;
