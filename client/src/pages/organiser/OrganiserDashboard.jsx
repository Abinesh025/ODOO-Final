import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Bar, Doughnut } from 'react-chartjs-2';
import { Settings, Calendar, Hourglass, CalendarDays, Plus, ClipboardList } from 'lucide-react';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  ArcElement,
  Tooltip,
  Legend,
} from 'chart.js';
import DashboardLayout from '../../components/DashboardLayout';
import StatCard from '../../components/StatCard';
import api from '../../api/axiosInstance';
import { formatDate, formatMinutesToTime } from '../../utils/dateFormatter';

ChartJS.register(CategoryScale, LinearScale, BarElement, ArcElement, Tooltip, Legend);

const OrganiserDashboard = () => {
  const [bookings, setBookings] = useState([]);
  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([api.get('/bookings/organiser'), api.get('/services')])
      .then(([b, s]) => {
        setBookings(b.data.bookings);
        setServices(s.data.services);
      })
      .finally(() => setLoading(false));
  }, []);

  const today = new Date().toISOString().split('T')[0];
  const todayBookings = bookings.filter((b) => b.date === today);
  const pending = bookings.filter((b) => ['pending', 'pending_payment'].includes(b.status));
  const confirmed = bookings.filter((b) => b.status === 'confirmed');

  // Status chart data
  const statusData = {
    labels: ['Pending', 'Confirmed', 'Cancelled', 'Rejected'],
    datasets: [
      {
        data: [
          bookings.filter((b) => b.status === 'pending').length,
          bookings.filter((b) => b.status === 'confirmed').length,
          bookings.filter((b) => b.status === 'cancelled').length,
          bookings.filter((b) => b.status === 'rejected').length,
        ],
        backgroundColor: ['#f59e0b', '#10b981', '#ef4444', '#6b7280'],
        borderWidth: 0,
      },
    ],
  };

  // Service-wise chart
  const serviceNames = services.slice(0, 6).map((s) => s.title.slice(0, 15));
  const serviceCounts = services
    .slice(0, 6)
    .map((s) => bookings.filter((b) => b.service?._id === s._id).length);
  const serviceData = {
    labels: serviceNames,
    datasets: [
      {
        label: 'Bookings',
        data: serviceCounts,
        backgroundColor: '#38bdf8',
        borderRadius: 6,
      },
    ],
  };

  const chartOptions = {
    responsive: true,
    animation: {
      duration: 1500,
      easing: 'easeInOutQuart',
    },
    plugins: { legend: { display: false } },
    scales: { x: { grid: { display: false } }, y: { grid: { color: '#1e293b' } } },
  };

  return (
    <DashboardLayout title="Organiser Dashboard">
      <div className="space-y-6">
        {/* Stats */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard title="Total Services" value={services.length} icon={Settings} color="blue" />
          <StatCard title="Total Bookings" value={bookings.length} icon={Calendar} color="green" />
          <StatCard title="Pending" value={pending.length} icon={Hourglass} color="orange" />
          <StatCard title="Today" value={todayBookings.length} icon={CalendarDays} color="purple" />
        </div>

        {/* Quick Actions */}
        <div className="grid sm:grid-cols-2 gap-4">
          <Link
            to="/organiser/services/create"
            className="card p-5 hover:shadow-lg transition-all flex items-center gap-4 hover:-translate-y-0.5"
          >
            <div className="w-12 h-12 rounded-2xl bg-odoo-primary/10 flex items-center justify-center text-odoo-primary">
              <Plus className="h-6 w-6" />
            </div>
            <div>
              <p className="font-semibold text-odoo-text">Create Service</p>
              <p className="text-sm text-odoo-muted">Set up a new appointment type</p>
            </div>
          </Link>
          <Link
            to="/organiser/bookings"
            className="card p-5 hover:shadow-lg transition-all flex items-center gap-4 hover:-translate-y-0.5"
          >
            <div className="w-12 h-12 rounded-2xl bg-orange-50 dark:bg-orange-900/20 flex items-center justify-center text-orange-600">
              <ClipboardList className="h-6 w-6" />
            </div>
            <div>
              <p className="font-semibold text-odoo-text">Manage Bookings</p>
              <p className="text-sm text-odoo-muted">{pending.length} pending confirmation</p>
            </div>
          </Link>
        </div>

        {/* Charts */}
        {!loading && bookings.length > 0 && (
          <div className="grid lg:grid-cols-2 gap-6">
            <div className="card p-6">
              <h3 className="font-semibold text-odoo-text mb-4">Booking Status</h3>
              <div className="flex justify-center">
                <div style={{ width: 220, height: 220 }}>
                  <Doughnut
                    data={statusData}
                    options={{ responsive: true, plugins: { legend: { position: 'bottom' } } }}
                  />
                </div>
              </div>
            </div>
            <div className="card p-6">
              <h3 className="font-semibold text-odoo-text mb-4">Bookings by Service</h3>
              <Bar data={serviceData} options={chartOptions} />
            </div>
          </div>
        )}

        {/* Pending Approvals */}
        {pending.length > 0 && (
          <div className="card p-6 border-l-4 border-orange-500 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-semibold text-odoo-text flex items-center gap-2">
                <Hourglass className="h-5 w-5 text-orange-500" /> Pending Actions (
                {pending.length})
              </h3>
              <Link
                to="/organiser/bookings?filter=pending"
                className="text-sm text-odoo-primary hover:underline font-medium"
              >
                Review all
              </Link>
            </div>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {pending.slice(0, 3).map((b) => (
                <div
                  key={b._id}
                  className="p-3 rounded-xl bg-orange-50/50 dark:bg-orange-900/10 border border-orange-100 dark:border-orange-900/30"
                >
                  <p className="font-bold text-sm text-odoo-text truncate">{b.customer?.name}</p>
                  <p className="text-xs text-odoo-muted truncate">{b.service?.title}</p>
                  <div className="flex items-center gap-2 mt-2 text-[10px] text-orange-700 dark:text-orange-400 font-bold uppercase">
                    <CalendarDays className="h-3 w-3" /> {formatDate(b.date)} • {formatMinutesToTime(b.startTime)}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Recent Bookings */}
        <div className="card p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold text-odoo-text">Recent Bookings</h3>
            <Link to="/organiser/bookings" className="text-sm text-odoo-primary hover:underline">
              View all
            </Link>
          </div>
          {loading ? (
            <div className="space-y-3">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-14 rounded-xl bg-odoo-section animate-pulse" />
              ))}
            </div>
          ) : bookings.length === 0 ? (
            <div className="text-center py-10 text-odoo-muted">No bookings yet</div>
          ) : (
            <div className="space-y-2">
              {bookings.slice(0, 5).map((b) => (
                <div
                  key={b._id}
                  className="flex items-center justify-between p-3 rounded-xl bg-odoo-section"
                >
                  <div>
                    <p className="font-medium text-sm text-odoo-text">{b.customer?.name}</p>
                    <p className="text-xs text-odoo-muted">
                      {b.service?.title} • {formatDate(b.date)} {formatMinutesToTime(b.startTime)}
                    </p>
                  </div>
                  <span className={`badge badge-${b.status}`}>{b.status}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
};

export default OrganiserDashboard;
