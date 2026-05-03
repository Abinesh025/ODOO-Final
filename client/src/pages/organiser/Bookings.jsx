import { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import {
  MailOpen,
  CreditCard,
  ClipboardList,
  Calendar,
  Clock,
  Users,
  CheckCircle,
  XCircle,
} from 'lucide-react';
import DashboardLayout from '../../components/DashboardLayout';
import api from '../../api/axiosInstance';
import { formatDate, formatMinutesToTime } from '../../utils/dateFormatter';

const statusBadge = (s) =>
  ({
    pending: 'badge-pending',
    confirmed: 'badge-confirmed',
    cancelled: 'badge-cancelled',
    rejected: 'badge-rejected',
    completed: 'badge-completed',
  })[s] || 'badge-pending';

const OrganiserBookings = () => {
  const location = useLocation();
  const queryParams = new URLSearchParams(location.search);
  const initialFilter = queryParams.get('filter') || 'all';

  const [bookings, setBookings] = useState([]);
  const [filtered, setFiltered] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState(initialFilter);
  const [actionLoading, setActionLoading] = useState('');
  const [msgModal, setMsgModal] = useState(null);
  const [msg, setMsg] = useState('');

  const fetchBookings = () => {
    api
      .get('/bookings/organiser')
      .then((res) => {
        setBookings(res.data.bookings);
        setFiltered(res.data.bookings);
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchBookings();
  }, []);

  useEffect(() => {
    setFiltered(filter === 'all' ? bookings : bookings.filter((b) => b.status === filter));
  }, [filter, bookings]);

  const handleAction = async (id, action) => {
    setActionLoading(id + action);
    try {
      await api.patch(`/bookings/${id}/${action}`, { message: msg, reason: msg });
      setMsgModal(null);
      setMsg('');
      fetchBookings();
    } catch (err) {
      alert(err.response?.data?.message || 'Action failed');
    } finally {
      setActionLoading('');
    }
  };

  const statuses = ['all', 'pending', 'pending_payment', 'confirmed', 'cancelled', 'rejected'];

  return (
    <DashboardLayout title="Bookings">
      <div className="space-y-5">
        {/* Filter tabs */}
        <div className="card p-2 flex gap-1 overflow-x-auto">
          {statuses.map((s) => (
            <button
              key={s}
              onClick={() => setFilter(s)}
              className={`flex-shrink-0 px-4 py-2 rounded-lg text-sm font-medium capitalize transition-all ${
                filter === s
                  ? 'bg-odoo-primary text-white'
                  : 'text-odoo-muted hover:bg-odoo-section'
              }`}
            >
              {s}{' '}
              {s === 'all'
                ? `(${bookings.length})`
                : `(${bookings.filter((b) => b.status === s).length})`}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="space-y-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-28 card animate-pulse" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="card p-16 text-center">
            <div className="flex justify-center mb-3 text-odoo-muted">
              <MailOpen className="h-12 w-12" />
            </div>
            <p className="text-odoo-muted">No {filter !== 'all' ? filter : ''} bookings found</p>
          </div>
        ) : (
          <div className="space-y-3">
            {filtered.map((b) => (
              <div key={b._id} className="card p-5">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-3 mb-1 flex-wrap">
                      <h3 className="font-semibold text-odoo-text">{b.customer?.name}</h3>
                      <span className={`badge ${statusBadge(b.status)}`}>{b.status}</span>
                      {b.paymentStatus !== 'not_required' && (
                        <span
                          className={`badge flex items-center gap-1 ${b.paymentStatus === 'paid' ? 'badge-confirmed' : 'badge-pending'}`}
                        >
                          <CreditCard className="h-3 w-3" /> {b.paymentStatus}
                        </span>
                      )}
                    </div>
                    <p className="text-sm text-odoo-muted">{b.customer?.email}</p>
                    <div className="flex flex-wrap gap-x-5 gap-y-2 mt-2 text-sm text-odoo-muted">
                      <span className="flex items-center gap-1.5">
                        <ClipboardList className="h-4 w-4" /> {b.service?.title}
                      </span>
                      <span className="flex items-center gap-1.5">
                        <Calendar className="h-4 w-4" /> {formatDate(b.date)}
                      </span>
                      <span className="flex items-center gap-1.5">
                        <Clock className="h-4 w-4" /> {formatMinutesToTime(b.startTime)} – {formatMinutesToTime(b.endTime)}
                      </span>
                      {b.capacity > 1 && (
                        <span className="flex items-center gap-1.5">
                          <Users className="h-4 w-4" /> {b.capacity} people
                        </span>
                      )}
                    </div>
                    {b.answers?.length > 0 && (
                      <div className="mt-2 p-2 rounded-lg bg-odoo-section text-xs space-y-1">
                        {b.answers.map((a, i) => (
                          <div key={i}>
                            <span className="text-odoo-muted">{a.question}:</span>{' '}
                            <span className="text-gray-700 ">{a.answer}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                  {b.status === 'pending' && (
                    <div className="flex flex-col gap-2 flex-shrink-0">
                      <button
                        onClick={() => setMsgModal({ id: b._id, action: 'approve' })}
                        disabled={!!actionLoading}
                        className="text-sm px-3 py-1.5 rounded-lg bg-green-50 dark:bg-green-900/20 text-green-600 dark:text-green-400 font-medium hover:bg-green-100 dark:hover:bg-green-900/30 transition-colors flex items-center gap-1.5"
                      >
                        <CheckCircle className="h-3.5 w-3.5" /> Approve
                      </button>
                      <button
                        onClick={() => setMsgModal({ id: b._id, action: 'reject' })}
                        disabled={!!actionLoading}
                        className="text-sm px-3 py-1.5 rounded-lg bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 font-medium hover:bg-red-100 dark:hover:bg-red-100 dark:hover:bg-red-900/30 transition-colors flex items-center gap-1.5"
                      >
                        <XCircle className="h-3.5 w-3.5" /> Reject
                      </button>
                    </div>
                  )}
                  {b.status === 'pending_payment' && (
                    <div className="flex flex-col gap-2 flex-shrink-0">
                      <button
                        onClick={() => handleAction(b._id, 'confirm-payment')}
                        disabled={!!actionLoading}
                        className="text-sm px-3 py-1.5 rounded-lg bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400 font-medium hover:bg-blue-100 dark:hover:bg-blue-900/30 transition-colors flex items-center gap-1.5"
                      >
                        <CreditCard className="h-3.5 w-3.5" /> Confirm Payment
                      </button>
                      <button
                        onClick={() => setMsgModal({ id: b._id, action: 'reject' })}
                        disabled={!!actionLoading}
                        className="text-sm px-3 py-1.5 rounded-lg bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 font-medium hover:bg-red-100 dark:hover:bg-red-900/30 transition-colors flex items-center gap-1.5"
                      >
                        <XCircle className="h-3.5 w-3.5" /> Reject
                      </button>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Approve/Reject Modal */}
      {msgModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="card p-6 w-full max-w-md">
            <h3 className="font-bold text-lg text-odoo-text mb-4 capitalize">
              {msgModal.action} Booking
            </h3>
            <div className="mb-4">
              <label className="label">
                {msgModal.action === 'reject'
                  ? 'Rejection Reason'
                  : 'Message to customer (optional)'}
              </label>
              <textarea
                className="input-field"
                rows={3}
                placeholder={
                  msgModal.action === 'reject'
                    ? 'Why is this booking being rejected?'
                    : 'Add a note for the customer...'
                }
                value={msg}
                onChange={(e) => setMsg(e.target.value)}
              />
            </div>
            <div className="flex gap-3">
              <button
                onClick={() => {
                  setMsgModal(null);
                  setMsg('');
                }}
                className="btn-secondary flex-1"
              >
                Cancel
              </button>
              <button
                onClick={() => handleAction(msgModal.id, msgModal.action)}
                disabled={actionLoading === msgModal.id + msgModal.action}
                className={`flex-1 font-semibold px-5 py-2.5 rounded-xl text-white transition-all flex items-center justify-center gap-2 ${
                  msgModal.action === 'approve'
                    ? 'bg-green-600 hover:bg-green-700'
                    : 'bg-red-600 hover:bg-red-700'
                }`}
              >
                {actionLoading ? (
                  'Processing...'
                ) : (
                  <>
                    {msgModal.action === 'approve' ? (
                      <CheckCircle className="h-4 w-4" />
                    ) : (
                      <XCircle className="h-4 w-4" />
                    )}
                    {msgModal.action === 'approve' ? 'Approve' : 'Reject'}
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

export default OrganiserBookings;
