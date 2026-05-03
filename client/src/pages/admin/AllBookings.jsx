import { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import DashboardLayout from '../../components/DashboardLayout';
import api from '../../api/axiosInstance';
import { formatDate, formatMinutesToTime } from '../../utils/dateFormatter';

import { initSocket, disconnectSocket } from '../../socket';
import { useAuth } from '../../context/AuthContext';

const AllBookings = () => {
  const { user } = useAuth();
  const location = useLocation();
  const queryParams = new URLSearchParams(location.search);
  const initialStatus = queryParams.get('filter') || '';

  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [status, setStatus] = useState(initialStatus);
  const [date, setDate] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [actionLoading, setActionLoading] = useState('');

  const fetchBookings = () => {
    setLoading(true);
    const params = new URLSearchParams({ page, limit: 15 });
    if (status) params.set('status', status);
    if (date) params.set('date', date);
    api
      .get(`/admin/bookings?${params}`)
      .then((res) => {
        setBookings(res.data.bookings);
        setTotalPages(res.data.pages);
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchBookings();
  }, [status, date, page]);

  useEffect(() => {
    const token = localStorage.getItem('token');
    const socket = initSocket(token);

    socket.on('connect', () => {
      socket.emit('joinAdminRoom');
    });

    socket.on('newBooking', () => {
      if (page === 1 && !status && !date) {
        fetchBookings();
      }
    });

    return () => {
      disconnectSocket();
    };
  }, [page, status, date]);

  const statusBadge = (s) => `badge badge-${s}`;

  return (
    <DashboardLayout title="All Bookings">
      <div className="space-y-5">
        {/* Filters */}
        <div className="card p-4 flex flex-col sm:flex-row gap-3">
          <select
            className="input-field sm:w-44"
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              setPage(1);
            }}
          >
            <option value="">All Statuses</option>
            {['pending', 'confirmed', 'cancelled', 'rejected', 'completed'].map((s) => (
              <option key={s} value={s} className="capitalize">
                {s}
              </option>
            ))}
          </select>
          <input
            type="date"
            className="input-field sm:w-44"
            value={date}
            onChange={(e) => {
              setDate(e.target.value);
              setPage(1);
            }}
          />
          {(status || date) && (
            <button
              onClick={() => {
                setStatus('');
                setDate('');
                setPage(1);
              }}
              className="btn-secondary text-sm"
            >
              Clear Filters
            </button>
          )}
        </div>

        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-odoo-border bg-odoo-section">
                  {['Customer', 'Service', 'Organiser', 'Date & Time', 'Status', 'Payment'].map(
                    (h) => (
                      <th
                        key={h}
                        className="text-left p-4 text-xs font-semibold text-odoo-muted uppercase tracking-wider"
                      >
                        {h}
                      </th>
                    )
                  )}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-[#1e293b]">
                {loading ? (
                  Array(5)
                    .fill(0)
                    .map((_, i) => (
                      <tr key={i}>
                        <td colSpan={6} className="p-4">
                          <div className="h-10 bg-odoo-section rounded bg-gray-100 dark:bg-gray-800" />
                        </td>
                      </tr>
                    ))
                ) : bookings.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="text-center py-16 text-odoo-muted">
                      No bookings found
                    </td>
                  </tr>
                ) : (
                  bookings.map((b) => (
                    <tr
                      key={b._id}
                      className="hover:bg-gray-50 dark:hover:bg-[#1e293b]/50 transition-colors"
                    >
                      <td className="p-4">
                        <p className="font-medium text-sm text-odoo-text">{b.customer?.name}</p>
                        <p className="text-xs text-odoo-muted">{b.customer?.email}</p>
                      </td>
                      <td className="p-4 text-sm text-gray-700 ">{b.service?.title}</td>
                      <td className="p-4 text-sm text-gray-700 ">{b.organiser?.name}</td>
                      <td className="p-4">
                        <p className="text-sm text-odoo-text">{formatDate(b.date)}</p>
                        <p className="text-xs text-odoo-muted">
                          {formatMinutesToTime(b.startTime)} – {formatMinutesToTime(b.endTime)}
                        </p>
                      </td>
                      <td className="p-4">
                        <span className={statusBadge(b.status)}>{b.status}</span>
                      </td>
                      <td className="p-4">
                        <span
                          className={`badge ${b.paymentStatus === 'paid' ? 'badge-confirmed' : b.paymentStatus === 'not_required' ? 'bg-odoo-section text-gray-500' : 'badge-pending'}`}
                        >
                          {b.paymentStatus}
                        </span>
                      </td>
                      <td className="p-4" />
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {totalPages > 1 && (
            <div className="p-4 border-t border-gray-100 flex items-center justify-between">
              <p className="text-sm text-odoo-muted">
                Page {page} of {totalPages}
              </p>
              <div className="flex gap-2">
                <button
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={page === 1}
                  className="btn-secondary text-sm py-1.5 px-3 flex items-center justify-center"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  disabled={page === totalPages}
                  className="btn-secondary text-sm py-1.5 px-3 flex items-center justify-center"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
};

export default AllBookings;
