import { useState, useEffect } from 'react';
import { Line, Bar, Doughnut } from 'react-chartjs-2';
import {
  Users,
  Building,
  Calendar,
  Hourglass,
  CheckCircle,
  XCircle,
  PartyPopper,
  CalendarDays,
  CreditCard,
} from 'lucide-react';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  LineElement,
  PointElement,
  ArcElement,
  Tooltip,
  Legend,
  Filler,
} from 'chart.js';
import DashboardLayout from '../../components/DashboardLayout';
import StatCard from '../../components/StatCard';
import api from '../../api/axiosInstance';
import { Link } from 'react-router-dom';
import { formatDate, formatMinutesToTime } from '../../utils/dateFormatter';

ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  LineElement,
  PointElement,
  ArcElement,
  Tooltip,
  Legend,
  Filler
);

const MONTHS_SHORT = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

const AdminDashboard = () => {
  const [dashboard, setDashboard] = useState(null);
  const [trends, setTrends] = useState([]);
  const [peakHours, setPeakHours] = useState([]);
  const [utilization, setUtilization] = useState([]);
  const [loading, setLoading] = useState(true);

  const [pendingBookings, setPendingBookings] = useState([]);

  useEffect(() => {
    Promise.all([
      api.get('/admin/dashboard'),
      api.get('/reports/monthly-trends'),
      api.get('/reports/peak-hours'),
      api.get('/reports/provider-utilization'),
      api.get('/bookings/pending'),
    ])
      .then(([d, t, p, u, pb]) => {
        setDashboard(d.data.dashboard);
        setTrends(t.data.trends);
        setPeakHours(p.data.peakHours);
        setUtilization(u.data.utilization);
        setPendingBookings(pb.data.bookings);
      })
      .finally(() => setLoading(false));
  }, []);

  const isDark = document.documentElement.classList.contains('dark');
  const gridColor = isDark ? '#1e293b' : '#e2e8f0';
  const textColor = isDark ? '#94a3b8' : '#64748b';

  const trendData = {
    labels: MONTHS_SHORT,
    datasets: [
      {
        label: 'Bookings',
        data: trends.map((t) => t.count),
        borderColor: '#38bdf8',
        backgroundColor: 'rgba(56,189,248,0.1)',
        fill: true,
        tension: 0.4,
        borderWidth: 2,
        pointBackgroundColor: '#38bdf8',
        pointRadius: 3,
        pointHoverRadius: 4,
      },
    ],
  };

  const peakData = {
    labels: peakHours.map((p) => `${p._id}:00`),
    datasets: [
      {
        label: 'Bookings',
        data: peakHours.map((p) => p.count),
        borderColor: '#6366f1',
        backgroundColor: 'rgba(99, 102, 241, 0.1)',
        fill: false,
        tension: 0.4,
        animation: false,
        borderWidth: 2,
        pointBackgroundColor: '#6366f1',
        pointRadius: 3,
      },
    ],
  };

  const utilizationData = {
    labels: utilization.map((u) => u.name?.split(' ')[0] || 'Provider'),
    datasets: [
      {
        label: 'Bookings',
        data: utilization.map((u) => u.totalBookings),
        borderColor: '#10b981',
        backgroundColor: 'rgba(16, 185, 129, 0.1)',
        fill: false,
        tension: 0.4,
        animation: false,
        borderWidth: 2,
        pointBackgroundColor: '#10b981',
        pointRadius: 3,
      },
    ],
  };

  const statusData = {
    labels: ['Confirmed', 'Pending', 'Cancelled', 'Rejected'],
    datasets: [
      {
        data: dashboard
          ? [
              dashboard.bookingStats.confirmed,
              dashboard.bookingStats.pending,
              dashboard.bookingStats.cancelled,
              dashboard.bookingStats.rejected,
            ]
          : [0, 0, 0, 0],
        backgroundColor: ['#10b981', '#f59e0b', '#ef4444', '#6b7280'],
        borderWidth: 0,
      },
    ],
  };

  const chartOpts = {
    responsive: true,
    maintainAspectRatio: false,
    animation: false,
    animations: false,
    transitions: {
      active: {
        animation: {
          duration: 0,
        },
      },
    },
    plugins: { legend: { display: false } },
    scales: {
      x: { grid: { color: gridColor }, ticks: { color: textColor } },
      y: { grid: { color: gridColor }, ticks: { color: textColor } },
    },
  };

  if (loading)
    return (
      <DashboardLayout title="Admin Dashboard">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-28 card bg-gray-100 dark:bg-gray-800" />
          ))}
        </div>
        <div className="grid lg:grid-cols-2 gap-6">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-64 card bg-gray-100 dark:bg-gray-800" />
          ))}
        </div>
      </DashboardLayout>
    );

  return (
    <DashboardLayout title="Admin Dashboard">
      <div className="space-y-6">
        {/* Stats */}
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
          <StatCard title="Total Customers" value={dashboard?.totalCustomers} icon={Users} color="blue" />
          <StatCard
            title="Organisers"
            value={dashboard?.totalOrganisers}
            icon={Building}
            color="purple"
          />
          <StatCard
            title="Total Bookings"
            value={dashboard?.totalBookings}
            icon={Calendar}
            color="green"
          />
          <StatCard
            title="Active Services"
            value={dashboard?.totalServices}
            icon={CheckCircle}
            color="blue"
          />
          <StatCard
            title="Pending"
            value={dashboard?.bookingStats?.pending}
            icon={Hourglass}
            color="orange"
          />
        </div>

        {/* Pending Approvals */}
        {pendingBookings.length > 0 && (
          <div className="card p-6 border-l-4 border-orange-500 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-semibold text-odoo-text flex items-center gap-2">
                <Hourglass className="h-5 w-5 text-orange-500" /> Pending Approvals ({pendingBookings.length})
              </h3>
              <Link to="/admin/bookings?filter=pending" className="text-sm text-odoo-primary hover:underline font-medium">Review all</Link>
            </div>
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {pendingBookings.slice(0, 4).map(b => (
                <div key={b._id} className="p-3 rounded-xl bg-orange-50/50 dark:bg-orange-900/10 border border-orange-100 dark:border-orange-900/30">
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

        {/* Charts Row 1 */}
        <div className="grid lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 card p-6">
            <h3 className="font-semibold text-odoo-text mb-4">Monthly Booking Trend</h3>
            <div className="h-[250px] w-full">
              <Line data={trendData} options={chartOpts} />
            </div>
          </div>
          <div className="card p-6">
            <h3 className="font-semibold text-odoo-text mb-4">Booking Status</h3>
            <div className="flex justify-center">
              <div style={{ width: 200, height: 200 }}>
                <Doughnut
                  data={statusData}
                  options={{
                    animation: false,
                    animations: false,
                    transitions: { active: { animation: { duration: 0 } } },
                    plugins: {
                      legend: {
                        position: 'bottom',
                        labels: { color: textColor, font: { size: 11 } },
                      },
                    },
                  }}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Charts Row 2 */}
        <div className="grid lg:grid-cols-2 gap-6">
          <div className="card p-6">
            <h3 className="font-semibold text-odoo-text mb-4">Peak Booking Hours</h3>
            {peakHours.length === 0 ? (
              <div className="h-48 flex items-center justify-center text-odoo-muted">
                No data yet
              </div>
            ) : (
              <div className="h-[250px] w-full">
                <Line data={peakData} options={chartOpts} />
              </div>
            )}
          </div>
          <div className="card p-6">
            <h3 className="font-semibold text-odoo-text mb-4">Provider Utilization</h3>
            {utilization.length === 0 ? (
              <div className="h-48 flex items-center justify-center text-odoo-muted">
                No data yet
              </div>
            ) : (
              <div className="h-[250px] w-full">
                <Line data={utilizationData} options={chartOpts} />
              </div>
            )}
          </div>
        </div>

        {/* Status Summary Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
          {[
            {
              label: 'Confirmed',
              value: dashboard?.bookingStats?.confirmed,
              color: 'green',
              icon: CheckCircle,
            },
            {
              label: 'Pending',
              value: dashboard?.bookingStats?.pending,
              color: 'orange',
              icon: Hourglass,
            },
            {
              label: 'Payment Req.',
              value: dashboard?.bookingStats?.pending_payment,
              color: 'purple',
              icon: CreditCard,
            },
            {
              label: 'Cancelled',
              value: dashboard?.bookingStats?.cancelled,
              color: 'red',
              icon: XCircle,
            },
            {
              label: 'Completed',
              value: dashboard?.bookingStats?.completed,
              color: 'blue',
              icon: PartyPopper,
            },
          ].map((s) => (
            <StatCard key={s.label} title={s.label} value={s.value} icon={s.icon} color={s.color} />
          ))}
        </div>
      </div>
    </DashboardLayout>
  );
};

export default AdminDashboard;
