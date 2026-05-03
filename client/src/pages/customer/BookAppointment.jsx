import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Calendar,
  Clock,
  MapPin,
  User,
  CreditCard,
  CheckCircle,
  ChevronRight,
  ChevronLeft,
  Frown,
  Video,
} from 'lucide-react';
import DashboardLayout from '../../components/DashboardLayout';
import api from '../../api/axiosInstance';
import { useAuth } from '../../context/AuthContext';
import { initSocket, disconnectSocket, getSocket } from '../../socket';
import { formatDate, formatMinutesToTime } from '../../utils/dateFormatter';

const steps = ['Select Date', 'Choose Slot', 'Your Details', 'Confirm'];

const BookAppointment = () => {
  const { serviceId } = useParams();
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
  const [paymentStatus, setPaymentStatus] = useState('pending');
  const [holdId, setHoldId] = useState(null);
  const [holdTimer, setHoldTimer] = useState(0);
  const [socketConnected, setSocketConnected] = useState(false);
  const [bookingCompleted, setBookingCompleted] = useState(false);
  const [selectedProviderId, setSelectedProviderId] = useState('');
  const [selectedResourceId, setSelectedResourceId] = useState('');

  const today = new Date().toISOString().split('T')[0];

  useEffect(() => {
    api
      .get(`/services/${serviceId}`)
      .then((res) => {
        setService(res.data.service);
        setAnswers(
          (res.data.service.questions || []).map((q) => ({ question: q.question, answer: '' }))
        );
      })
      .catch((err) => {
        console.error('Booking API Error:', err);
        navigate('/customer/appointments');
      });
  }, [serviceId, navigate]);

  // Socket Initialization & Cleanup
  useEffect(() => {
    if (step === 0) {
      disconnectSocket();
      setSocketConnected(false);
      return;
    }

    const token = localStorage.getItem('token');
    let socket = getSocket();
    if (!socket || !socket.connected) {
      socket = initSocket(token);
    }

    const onConnect = () => {
      setSocketConnected(true);
      socket.emit('joinServiceRoom', serviceId);
    };

    if (socket.connected) {
      onConnect();
    } else {
      socket.on('connect', onConnect);
    }

    const handleSlotHeld = (data) => {
      if (data.serviceId === serviceId && data.date === date) {
        setSlots((prev) =>
          prev.map((s) => (s.startTime === data.startTime ? { ...s, heldBy: data.heldBy } : s))
        );
      }
    };

    const handleSlotReleased = (data) => {
      if (data.serviceId === serviceId && data.date === date) {
        setSlots((prev) =>
          prev.map((s) => (s.startTime === data.startTime ? { ...s, heldBy: null } : s))
        );
      }
    };

    const handleSlotBooked = (data) => {
      if (data.serviceId === serviceId && data.date === date) {
        setSlots((prev) =>
          prev.map((s) => (s.startTime === data.startTime ? { ...s, isBooked: true } : s))
        );
      }
    };

    const handleHoldSuccess = (data) => {
      setHoldId(data.holdId);
      const secondsLeft = Math.floor((new Date(data.expiresAt) - new Date()) / 1000);
      setHoldTimer(secondsLeft);
    };

    const handleError = (data) => {
      setError(data.message);
      setSelectedSlot(null);
    };

    socket.on('slotHeld', handleSlotHeld);
    socket.on('slotReleased', handleSlotReleased);
    socket.on('slotBooked', handleSlotBooked);
    socket.on('holdSuccess', handleHoldSuccess);
    socket.on('error', handleError);

    return () => {
      socket.off('connect', onConnect);
      socket.off('slotHeld', handleSlotHeld);
      socket.off('slotReleased', handleSlotReleased);
      socket.off('slotBooked', handleSlotBooked);
      socket.off('holdSuccess', handleHoldSuccess);
      socket.off('error', handleError);
      if (socket.connected) {
        socket.emit('leaveServiceRoom', serviceId);
      }
    };
  }, [serviceId, date, step]);

  // Separate effect for Tab Close to avoid dependency issues
  useEffect(() => {
    const socket = getSocket();
    if (!socket) return;

    const handleBeforeUnload = (e) => {
      if (holdId && selectedSlot) {
        socket.emit('releaseSlot', {
          appointmentId: serviceId,
          date,
          startTime: selectedSlot.startTime,
        });
      }
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [holdId, selectedSlot, date, serviceId]);

  // Hold Timer Effect
  useEffect(() => {
    if (holdTimer <= 0 || bookingCompleted) return;
    const interval = setInterval(() => {
      setHoldTimer((prev) => {
        if (prev <= 1) {
          const socket = getSocket();
          if (socket && selectedSlot) {
            socket.emit('releaseSlot', {
              appointmentId: serviceId,
              date,
              startTime: selectedSlot.startTime,
            });
          }
          setHoldId(null);
          setSelectedSlot(null);
          setError('Reservation expired. Please select another slot.');
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [holdTimer, bookingCompleted]);

  const fetchSlots = async (d) => {
    setSlotsLoading(true);
    setSlots([]);
    setSelectedSlot(null);
    try {
      let url = `/bookings/availability?serviceId=${serviceId}&date=${d}`;
      if (selectedProviderId) url += `&providerId=${selectedProviderId}`;
      if (selectedResourceId) url += `&resourceId=${selectedResourceId}`;
      
      const res = await api.get(url);
      setSlots(res.data.slots);
    } catch {
      setSlots([]);
    } finally {
      setSlotsLoading(false);
    }
  };

  const handleDateChange = (d) => {
    setDate(d);
    setSelectedSlot(null);
    setHoldId(null);
    setHoldTimer(0);
    if (d) fetchSlots(d);
  };

  const handleSlotSelect = (slot) => {
    const currentUserId = user?.id || user?._id;
    if (slot.heldBy && slot.heldBy !== currentUserId) return;

    const socket = getSocket();
    
    // Prevent resetting timer if clicking the same slot
    if (selectedSlot?.startTime === slot.startTime) return;

    if (selectedSlot && socket) {
      socket.emit('releaseSlot', {
        appointmentId: serviceId,
        date,
        startTime: selectedSlot.startTime,
      });
    }

    setSelectedSlot(slot);
    if (socket) {
      socket.emit('holdSlot', {
        appointmentId: serviceId,
        date,
        startTime: slot.startTime,
        endTime: slot.endTime,
        providerId: slot.providerId,
        resourceId: slot.resourceId,
        capacity: capacity,
      });
    } else {
      console.warn('Socket not connected. Hold not emitted.');
    }
  };

  const handleSubmitDetails = () => {
    const missing = service.questions?.find((q, i) => q.required && !answers[i]?.answer);
    if (missing) {
      setError(`Please answer the required question: ${missing.question}`);
      return;
    }
    setError('');
    handleBook();
  };

  const loadRazorpayScript = () => {
    return new Promise((resolve) => {
      if (window.Razorpay) {
        resolve(true);
        return;
      }
      const script = document.createElement('script');
      script.src = 'https://checkout.razorpay.com/v1/checkout.js';
      script.onload = () => resolve(true);
      script.onerror = () => resolve(false);
      document.body.appendChild(script);
    });
  };

  const handleRazorpayPayment = async (existingBooking = null) => {
    try {
      const isScriptLoaded = await loadRazorpayScript();
      if (!isScriptLoaded) {
        alert('Razorpay SDK failed to load. Are you online?');
        return;
      }

      const { data: orderRes } = await api.post('/payment/create-order', {
        amount: service.price || service.paymentAmount || 0,
        serviceId: service._id,
      });

      const options = {
        key: import.meta.env.VITE_RAZORPAY_KEY_ID,
        amount: orderRes.order.amount,
        currency: orderRes.order.currency,
        name: 'Odoo Appointments',
        description: `Payment for ${service.title}`,
        order_id: orderRes.order.id,
        handler: async function (response) {
          try {
            const verifyPayload = {
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
            };

            if (existingBooking) {
              verifyPayload.bookingId = existingBooking._id;
            } else {
              verifyPayload.bookingData = {
                serviceId,
                date,
                startTime: selectedSlot.startTime,
                endTime: selectedSlot.endTime,
                capacity,
                answers,
                holdId,
                providerId: selectedSlot.providerId || selectedProviderId,
                resourceId: selectedSlot.resourceId,
              };
            }

            const { data: verifyRes } = await api.post('/payment/verify', verifyPayload);
            
            setBookingCompleted(true);
            setHoldId(null);
            setHoldTimer(0);
            alert('Payment successful!');
            navigate(`/customer/booking-confirmation/${verifyRes.booking._id}`);
          } catch (err) {
            alert(err.response?.data?.message || 'Verification failed. Please contact support.');
          }
        },
        prefill: {
          name: user?.name,
          email: user?.email,
          contact: user?.phone,
        },
        theme: {
          color: '#714b67',
        },
      };

      const rzp = new window.Razorpay(options);
      rzp.on('payment.failed', function (response) {
        alert('Payment failed: ' + response.error.description);
      });
      rzp.open();
    } catch (err) {
      setError(err.response?.data?.message || 'Could not initiate payment. Please try again.');
    }
  };

  const handleBook = async () => {
    if (!selectedSlot || !date) return;
    setBooking(true);
    setError('');

    // Instant payment flow (Always trigger if payment required)
    if (service.advancePaymentEnabled && (service.price || service.paymentAmount) > 0) {
       try {
         await handleRazorpayPayment();
       } finally {
         setBooking(false);
       }
       return;
    }

    // Normal booking flow (free or manual approval first)
    try {
      const res = await api.post('/bookings', {
        serviceId,
        date,
        startTime: selectedSlot.startTime,
        endTime: selectedSlot.endTime,
        capacity,
        answers,
        holdId,
        providerId: selectedSlot.providerId || selectedProviderId,
        resourceId: selectedSlot.resourceId,
      });
      
      const newBooking = res.data.booking;
      setBookingCompleted(true);
      setHoldId(null);
      setHoldTimer(0);
      navigate(`/customer/booking-confirmation/${newBooking._id}`);
    } catch (err) {
      setError(err.response?.data?.message || 'Booking failed. Please try again.');
      setStep(1); 
    } finally {
      setBooking(false);
    }
  };

  if (!service)
    return (
      <DashboardLayout title="Book Appointment">
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-odoo-primary" />
        </div>
      </DashboardLayout>
    );

  return (
    <DashboardLayout title={`Book: ${service.title}`}>
      <div className="max-w-2xl mx-auto space-y-6">
        {/* Service Info */}
        <div className="card p-5 flex gap-4 items-center">
          <div className="w-14 h-14 rounded-2xl bg-odoo-primary/10 flex items-center justify-center text-odoo-primary flex-shrink-0">
            <Calendar className="h-8 w-8" />
          </div>
          <div>
            <h2 className="font-bold text-odoo-text text-lg">{service.title}</h2>
            <div className="flex flex-wrap gap-x-5 gap-y-2 mt-1 text-sm text-odoo-muted">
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
                <span className="flex items-center gap-1.5 text-orange-500">
                  <CreditCard className="h-4 w-4" /> Payment required
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Step Progress */}
        <div className="flex items-center gap-2">
          {steps.map((s, i) => (
            <div key={i} className="flex items-center gap-2 flex-1">
              <div
                className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold transition-all ${
                  i <= step ? 'bg-odoo-primary text-white' : 'bg-odoo-section text-gray-400'
                }`}
              >
                {i + 1}
              </div>
              <span
                className={`text-xs font-medium hidden sm:block ${i <= step ? 'text-odoo-primary' : 'text-gray-400'}`}
              >
                {s}
              </span>
              {i < steps.length - 1 && (
                <div
                  className={`flex-1 h-0.5 ${i < step ? 'bg-odoo-primary' : 'bg-odoo-section'}`}
                />
              )}
            </div>
          ))}
        </div>

        {error && (
          <div className="p-3 rounded-xl bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 text-red-600 dark:text-red-400 text-sm">
            {error}
          </div>
        )}

        {/* Step 0: Date */}
        {step === 0 && (
          <div className="card p-6">
            <h3 className="font-semibold text-lg text-odoo-text mb-4 border-b pb-2">Select Your Appointment Details</h3>

            {/* Organizer Selection */}
            {service.appointmentMode === 'team' && (
              <div className="space-y-4">
                <div className="flex items-center gap-2 text-odoo-muted">
                  <User className="h-5 w-5 text-odoo-primary" />
                  <h3 className="font-bold text-odoo-text">Choose Organizer</h3>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-5 gap-3">
                  <button
                    onClick={() => { setSelectedProviderId(''); setDate(''); setSlots([]); }}
                    className={`p-3 rounded-xl border-2 text-center transition-all ${!selectedProviderId ? 'border-odoo-primary bg-odoo-primary/10 text-odoo-primary' : 'border-odoo-border bg-white shadow-sm'}`}
                  >
                    <div className="font-semibold text-sm">Any Organizer</div>
                  </button>
                  {(() => {
                    const providers = [...(service.providers || [])];
                    const organiserId = service.organiser?._id || service.organiser;
                    const organiserName = service.organiser?.name || 'Organiser';
                    
                    // If organiser is not in providers, add them
                    if (!providers.some(p => (p._id || p) === (organiserId._id || organiserId))) {
                      providers.unshift({
                        _id: organiserId,
                        name: organiserName,
                        isActive: true
                      });
                    }

                    return providers.filter(p => p && p.isActive !== false).map((p) => (
                      <button
                        key={p._id}
                        onClick={() => { setSelectedProviderId(p._id); setDate(''); setSlots([]); }}
                        className={`p-3 rounded-xl border-2 text-center transition-all ${selectedProviderId === p._id ? 'border-odoo-primary bg-odoo-primary/10 text-odoo-primary' : 'border-odoo-border bg-white shadow-sm'}`}
                      >
                        <div className="flex flex-col items-center gap-2">
                          <div className={`w-10 h-10 rounded-full flex items-center justify-center font-bold border uppercase transition-colors ${selectedProviderId === p._id ? 'bg-white text-odoo-primary border-odoo-primary' : 'bg-odoo-section text-odoo-muted border-odoo-border'}`}>
                            {p.name?.charAt(0)}
                          </div>
                          <div className="font-semibold text-[11px] truncate w-full text-odoo-text">{p.name}</div>
                        </div>
                      </button>
                    ));
                  })()}
                </div>
              </div>
            )}

            {service.appointmentMode === 'resource' && (
              <div className="mb-6">
                <label className="label">Choose Resource</label>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {service.resources?.map((r) => (
                    <button
                      key={r._id}
                      onClick={() => { setSelectedResourceId(r._id); setDate(''); setSlots([]); }}
                      className={`p-3 rounded-xl border-2 text-center transition-all ${selectedResourceId === r._id ? 'border-odoo-primary bg-odoo-primary/10 text-odoo-primary' : 'border-odoo-border'}`}
                    >
                      <div className="font-semibold text-sm">{r.name}</div>
                      <div className="text-[10px] text-odoo-muted">{r.type}</div>
                    </button>
                  ))}
                </div>
              </div>
            )}

            <h3 className="font-semibold text-odoo-text mb-4">Select a Date</h3>

            {service.scheduleType === 'flexible' ? (
              <div className="space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {(() => {
                    const flexibleSlots = [];
                    const schedule = service.flexibleSchedule || [];
                    schedule.forEach(day => {
                      if (!day.date) return;
                      // Handle both Date objects and YYYY-MM-DD strings
                      const dayDate = typeof day.date === 'string' ? day.date.split('T')[0] : new Date(day.date).toISOString().split('T')[0];
                      
                      if (dayDate >= today) {
                        const slots = day.slots || [];
                        slots.forEach(slot => {
                          // Support both start/end (raw) and startTime/endTime
                          const sStart = slot.start !== undefined ? slot.start : slot.startTimeNum;
                          const sEnd = slot.end !== undefined ? slot.end : slot.endTimeNum;
                          if (sStart !== undefined) {
                            flexibleSlots.push({ 
                              date: dayDate, 
                              ...slot, 
                              start: sStart, 
                              end: sEnd 
                            });
                          }
                        });
                      }
                    });

                    if (flexibleSlots.length === 0) {
                      return (
                        <div className="col-span-full py-12 text-center bg-odoo-section/50 rounded-2xl border-2 border-dashed border-odoo-border">
                          <Frown className="h-10 w-10 text-odoo-muted mx-auto mb-3 opacity-50" />
                          <p className="text-odoo-muted font-medium">No flexible availability configured</p>
                          <p className="text-[10px] text-odoo-muted mt-1 px-4">Please check back later or contact the organiser.</p>
                        </div>
                      );
                    }

                    return flexibleSlots
                      .sort((a, b) => a.date.localeCompare(b.date) || a.start - b.start)
                      .map((s, idx) => {
                        const isSelected = date === s.date && selectedSlot?.startTimeNum === s.start;
                        return (
                          <button
                            key={`${s.date}-${s.start}-${idx}`}
                            type="button"
                            onClick={() => {
                              setDate(s.date);
                              // For flexible, we can pre-calculate the slot object to avoid waiting for API
                              setSelectedSlot({
                                startTime: formatMinutesToTime(s.start),
                                endTime: formatMinutesToTime(s.end),
                                startTimeNum: s.start,
                                endTimeNum: s.end,
                                date: s.date
                              });
                            }}
                            className={`p-4 rounded-xl border-2 text-left transition-all ${
                              isSelected
                                ? 'border-odoo-primary bg-odoo-primary/10 text-odoo-primary shadow-lg shadow-odoo-primary/10'
                                : 'border-odoo-border hover:border-odoo-primary/50 bg-white'
                            }`}
                          >
                            <div className="flex items-center justify-between mb-2">
                              <div className="font-bold text-sm text-odoo-text">
                                {formatDate(s.date)}
                              </div>
                              <div className={`text-[9px] px-2 py-0.5 rounded-full border ${isSelected ? 'bg-white border-odoo-primary' : 'bg-odoo-section border-odoo-border'}`}>
                                Flexible
                              </div>
                            </div>
                            <div className={`text-xs flex items-center gap-1.5 ${isSelected ? 'text-odoo-primary' : 'text-odoo-muted'}`}>
                              <Clock className="h-3.5 w-3.5" />
                              <span className="font-medium">{formatMinutesToTime(s.start)} - {formatMinutesToTime(s.end)}</span>
                            </div>
                          </button>
                        );
                      });
                  })()}
                </div>
              </div>
            ) : (
              <input
                type="date"
                className="input-field"
                min={today}
                value={date}
                onChange={(e) => handleDateChange(e.target.value)}
              />
            )}

            <button
              disabled={!date || (service.scheduleType === 'flexible' && !selectedSlot)}
              onClick={() => setStep(service.scheduleType === 'flexible' ? 2 : 1)}
              className="btn-primary w-full mt-4 flex items-center justify-center gap-2"
            >
              Continue <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        )}

        {/* Step 1: Slot */}
        {step === 1 && (
          <div className="card p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-semibold text-odoo-text">Available Slots — {date}</h3>
              <button
                onClick={() => {
                  setStep(0);
                  setSelectedSlot(null);
                }}
                className="text-sm text-odoo-primary flex items-center gap-1"
              >
                <ChevronLeft className="h-4 w-4" /> Change Date
              </button>
            </div>
            {slotsLoading ? (
              <div className="grid grid-cols-3 gap-3">
                {[1, 2, 3, 4, 5, 6].map((i) => (
                  <div key={i} className="h-12 rounded-xl bg-odoo-section animate-pulse" />
                ))}
              </div>
            ) : slots.length === 0 ? (
              <div className="text-center py-10">
                <div className="flex justify-center mb-2 text-odoo-muted">
                  <Frown className="h-10 w-10" />
                </div>
                <p className="text-odoo-muted">No slots available for this date</p>
                <button onClick={() => setStep(0)} className="btn-secondary mt-3 text-sm">
                  Pick Another Date
                </button>
              </div>
            ) : (
              <>
                <div className="grid grid-cols-3 gap-3 mb-4">
                  {slots.map((slot, i) => {
                    const isHeldByMe = holdId && selectedSlot?.startTime === slot.startTime;
                    const isHeldByOther = slot.heldBy && !isHeldByMe;
                    const isBooked = slot.isBooked || slot.spotsLeft === 0;
                    
                    return (
                      <button
                        key={i}
                        onClick={() => handleSlotSelect(slot)}
                        disabled={isHeldByOther || isBooked}
                        className={`p-3 rounded-xl border-2 text-center transition-all relative ${
                          isHeldByMe
                            ? 'border-odoo-primary bg-odoo-primary/10 text-odoo-primary'
                            : isHeldByOther || isBooked
                            ? 'border-gray-200 bg-gray-50 text-gray-400 cursor-not-allowed opacity-75'
                            : 'border-odoo-border hover:border-blue-400 dark:hover:border-[#38bdf8]/50'
                        }`}
                      >
                        <div className="font-semibold text-sm">{slot.startTime}</div>
                        <div className="text-xs text-odoo-muted">to {slot.endTime}</div>
                        {isHeldByMe && (
                          <div className="text-[10px] font-bold mt-1 uppercase text-odoo-primary">Reserved for you</div>
                        )}
                        {isHeldByOther && (
                          <div className="text-[10px] font-bold mt-1 uppercase">On Hold</div>
                        )}
                        {isBooked && (
                          <div className="text-[10px] font-bold mt-1 uppercase text-red-400">Booked</div>
                        )}
                        {!isHeldByMe && !isHeldByOther && !isBooked && service.maxBookingsPerSlot > 1 && (
                          <div className="text-xs text-green-600 dark:text-green-400 mt-1">
                            {slot.spotsLeft} left
                          </div>
                        )}
                      </button>
                    );
                  })}
                </div>
                {holdTimer > 0 && !booking && (
                  <div className="mb-4 p-3 bg-blue-50 text-blue-700 rounded-xl text-sm flex items-center justify-between border border-blue-100">
                    <span className="flex items-center gap-2">
                      <Clock className="h-4 w-4" /> Slot reserved for
                    </span>
                    <span className="font-mono font-bold">
                      {Math.floor(holdTimer / 60)}:{(holdTimer % 60).toString().padStart(2, '0')}
                    </span>
                  </div>
                )}
                {service.manageCapacity && selectedSlot && (
                  <div className="mb-4">
                    <label className="label">Number of People</label>
                    <input
                      type="number"
                      className="input-field"
                      min={1}
                      max={selectedSlot.spotsLeft}
                      value={capacity}
                      onChange={(e) => {
                        const val = Number(e.target.value);
                        setCapacity(val);
                        if (selectedSlot) {
                          getSocket().emit('holdSlot', {
                            appointmentId: serviceId,
                            date,
                            startTime: selectedSlot.startTime,
                            endTime: selectedSlot.endTime,
                            providerId: selectedSlot.providerId,
                            resourceId: selectedSlot.resourceId,
                            capacity: val,
                          });
                        }
                      }}
                    />
                  </div>
                )}
                <button
                  disabled={!selectedSlot}
                  onClick={() => setStep(2)}
                  className="btn-primary w-full flex items-center justify-center gap-2"
                >
                  Continue <ChevronRight className="h-4 w-4" />
                </button>
              </>
            )}
          </div>
        )}

        {/* Step 2: Questions */}
        {step === 2 && (
          <div className="card p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-semibold text-odoo-text">Booking Details</h3>
              <button
                onClick={() => setStep(1)}
                className="text-sm text-odoo-primary flex items-center gap-1"
              >
                <ChevronLeft className="h-4 w-4" /> Back
              </button>
            </div>
            {answers.length === 0 ? (
              <p className="text-odoo-muted text-sm mb-4">No additional information required.</p>
            ) : (
              <div className="space-y-4 mb-4">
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
              onClick={handleSubmitDetails}
              disabled={booking}
              className="btn-primary w-full flex items-center justify-center gap-2"
            >
              {booking ? (
                'Processing...'
              ) : service.advancePaymentEnabled ? (
                <>
                  <CreditCard className="h-4 w-4" /> Pay & Book
                </>
              ) : (
                <>
                  <CheckCircle className="h-4 w-4" /> Confirm Booking
                </>
              )}
            </button>
          </div>
        )}

      </div>
    </DashboardLayout>
  );
};

export default BookAppointment;
