import { useState, useEffect } from 'react';
import DashboardLayout from '../../components/DashboardLayout';
import api from '../../api/axiosInstance';
import { useAuth } from '../../context/AuthContext';
import { formatMinutesToTime } from '../../utils/dateFormatter';

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

const CalendarView = () => {
  const { user } = useAuth();
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [current, setCurrent] = useState(new Date());
  const [selected, setSelected] = useState(null);

  useEffect(() => {
    const endpoint = user?.role === 'admin' ? '/admin/bookings' : '/bookings/organiser';
    api
      .get(endpoint)
      .then((res) => setBookings(res.data.bookings))
      .finally(() => setLoading(false));
  }, [user]);

  const year = current.getFullYear();
  const month = current.getMonth();
  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const getBookingsForDay = (day) => {
    const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    return bookings.filter((b) => {
      const bDate = new Date(b.date).toISOString().split('T')[0];
      return bDate === dateStr && !['cancelled', 'rejected'].includes(b.status);
    });
  };

  const selectedDateStr = selected
    ? `${year}-${String(month + 1).padStart(2, '0')}-${String(selected).padStart(2, '0')}`
    : null;

  const selectedBookings = selectedDateStr
    ? bookings.filter((b) => new Date(b.date).toISOString().split('T')[0] === selectedDateStr)
    : [];

  const statusColor = {
    pending: 'bg-yellow-400',
    confirmed: 'bg-green-400',
    cancelled: 'bg-red-400',
    rejected: 'bg-gray-400',
  };

  return (
    <DashboardLayout title="Calendar">
      <div className="grid lg:grid-cols-3 gap-6">
        {/* Calendar */}
        <div className="lg:col-span-2 card p-6">
          {/* Header */}
          <div className="flex items-center justify-between mb-6">
            <button
              onClick={() => setCurrent(new Date(year, month - 1))}
              className="p-2 rounded-xl hover:bg-odoo-section transition-colors"
            >
              ←
            </button>
            <h2 className="font-bold text-lg text-odoo-text">
              {MONTHS[month]} {year}
            </h2>
            <button
              onClick={() => setCurrent(new Date(year, month + 1))}
              className="p-2 rounded-xl hover:bg-odoo-section transition-colors"
            >
              →
            </button>
          </div>

          {/* Day labels */}
          <div className="grid grid-cols-7 mb-2">
            {DAYS.map((d) => (
              <div key={d} className="text-center text-xs font-medium text-odoo-muted py-2">
                {d}
              </div>
            ))}
          </div>

          {/* Days grid */}
          {loading ? (
            <div className="grid grid-cols-7 gap-1">
              {Array(35)
                .fill(0)
                .map((_, i) => (
                  <div key={i} className="h-14 rounded-lg bg-odoo-section animate-pulse" />
                ))}
            </div>
          ) : (
            <div className="grid grid-cols-7 gap-1">
              {Array(firstDay)
                .fill(null)
                .map((_, i) => (
                  <div key={`empty-${i}`} />
                ))}
              {Array(daysInMonth)
                .fill(0)
                .map((_, i) => {
                  const day = i + 1;
                  const dayBookings = getBookingsForDay(day);
                  const isToday =
                    new Date().getDate() === day &&
                    new Date().getMonth() === month &&
                    new Date().getFullYear() === year;
                  const isSelected = selected === day;
                  return (
                    <button
                      key={day}
                      onClick={() => setSelected(day)}
                      className={`h-14 rounded-xl flex flex-col items-center justify-start pt-1.5 transition-all hover:bg-odoo-primary/10 dark:hover:bg-[#38bdf8]/10 relative ${
                        isSelected
                          ? 'bg-odoo-primary text-white'
                          : isToday
                            ? 'border-2 border-odoo-primary'
                            : ''
                      }`}
                    >
                      <span
                        className={`text-sm font-medium ${isSelected ? 'text-white' : 'text-odoo-text'}`}
                      >
                        {day}
                      </span>
                      {dayBookings.length > 0 && (
                        <div className="flex gap-0.5 mt-1 flex-wrap justify-center">
                          {dayBookings.slice(0, 3).map((b, i) => (
                            <div
                              key={i}
                              className={`w-1.5 h-1.5 rounded-full ${isSelected ? 'bg-white/80' : statusColor[b.status] || 'bg-blue-400'}`}
                            />
                          ))}
                        </div>
                      )}
                    </button>
                  );
                })}
            </div>
          )}
        </div>

        {/* Day Details */}
        <div className="card p-6">
          <h3 className="font-semibold text-odoo-text mb-4">
            {selected ? `${MONTHS[month]} ${selected}, ${year}` : 'Select a date'}
          </h3>
          {!selected ? (
            <p className="text-sm text-odoo-muted">Click a date to see bookings for that day.</p>
          ) : selectedBookings.length === 0 ? (
            <p className="text-sm text-odoo-muted">No bookings on this day.</p>
          ) : (
            <div className="space-y-3">
              {selectedBookings
                .sort((a, b) => a.startTime - b.startTime)
                .map((b) => (
                  <div
                    key={b._id}
                    className="p-3 rounded-xl bg-odoo-section border-l-4"
                    style={{
                      borderColor:
                        { pending: '#f59e0b', confirmed: '#10b981', cancelled: '#ef4444' }[
                          b.status
                        ] || '#6b7280',
                    }}
                  >
                    <div className="flex justify-between items-start">
                      <div>
                        <p className="font-medium text-sm text-odoo-text">{b.customer?.name}</p>
                        <p className="text-xs text-odoo-muted">{b.service?.title}</p>
                      </div>
                      <span className={`badge badge-${b.status} text-xs`}>{b.status}</span>
                    </div>
                    <p className="text-xs text-odoo-muted mt-1">
                      🕐 {formatMinutesToTime(b.startTime)} – {formatMinutesToTime(b.endTime)}
                    </p>
                  </div>
                ))}
            </div>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
};

export default CalendarView;
