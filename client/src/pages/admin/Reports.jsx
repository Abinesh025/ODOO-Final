import { useState, useEffect } from 'react';
import { Line, Bar, Doughnut } from 'react-chartjs-2';
import {
  Calendar,
  Users,
  Building,
  Settings,
  ChevronLeft,
  ChevronRight,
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

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

const Reports = () => {
  const currentYear = new Date().getFullYear();
  const [overview, setOverview] = useState(null);
  const [peakHours, setPeakHours] = useState([]);
  const [utilization, setUtilization] = useState([]);
  const [trends, setTrends] = useState([]);
  const [year, setYear] = useState(currentYear);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    Promise.all([
      api.get('/reports/overview'),
      api.get('/reports/peak-hours'),
      api.get('/reports/provider-utilization'),
      api.get(`/reports/monthly-trends?year=${year}`),
    ])
      .then(([o, p, u, t]) => {
        setOverview(o.data.overview);
        setPeakHours(p.data.peakHours);
        setUtilization(u.data.utilization);
        setTrends(t.data.trends);
      })
      .finally(() => setLoading(false));
  }, [year]);

  const gridColor = '#1e293b';
  const textColor = '#94a3b8';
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

  const trendData = {
    labels: MONTHS,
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

  const statusBreakdown = overview?.statusBreakdown || [];
  const doughnutData = {
    labels: statusBreakdown.map((s) => s._id),
    datasets: [
      {
        data: statusBreakdown.map((s) => s.count),
        backgroundColor: ['#10b981', '#f59e0b', '#ef4444', '#6b7280', '#38bdf8'],
        borderWidth: 0,
      },
    ],
  };

  const years = Array.from({ length: 5 }, (_, i) => currentYear - i);

  return (
    <DashboardLayout title="Reports & Insights">
      <div className="space-y-6">
        {/* Overview */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard title="Total Bookings" value={overview?.totalBookings} icon={Calendar} color="blue" />
          <StatCard title="Total Customers" value={overview?.totalUsers} icon={Users} color="green" />
          <StatCard title="Organisers" value={overview?.totalOrganisers} icon={Building} color="purple" />
          <StatCard
            title="Active Services"
            value={overview?.totalServices}
            icon={Settings}
            color="orange"
          />
        </div>

        {/* Year selector + Trend */}
        <div className="card p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold text-odoo-text">Monthly Booking Trend</h3>
            <select
              value={year}
              onChange={(e) => setYear(Number(e.target.value))}
              className="input-field py-1 px-3 text-sm w-28"
            >
              {years.map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </select>
          </div>
          {loading ? (
            <div className="h-48 bg-odoo-section rounded-xl animate-pulse" />
          ) : (
            <div className="h-[250px] w-full">
              <Line data={trendData} options={chartOpts} />
            </div>
          )}
        </div>

        {/* Charts */}
        <div className="grid lg:grid-cols-2 gap-6">
          <div className="card p-6">
            <h3 className="font-semibold text-odoo-text mb-4">Peak Booking Hours</h3>
            {peakHours.length === 0 ? (
              <div className="h-48 flex items-center justify-center text-odoo-muted">
                No data available
              </div>
            ) : (
              <div className="h-[250px] w-full">
                <Line
                  data={{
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
                        pointHoverRadius: 4,
                      },
                    ],
                  }}
                  options={chartOpts}
                />
              </div>
            )}
          </div>

          <div className="card p-6">
            <h3 className="font-semibold text-odoo-text mb-4">Booking Status Breakdown</h3>
            {statusBreakdown.length === 0 ? (
              <div className="h-48 flex items-center justify-center text-odoo-muted">
                No data available
              </div>
            ) : (
              <div className="flex justify-center">
                <div style={{ width: 220, height: 220 }}>
                  <Doughnut
                    data={doughnutData}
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
            )}
          </div>
        </div>

        {/* Provider Utilization Table */}
        <div className="card p-6">
          <h3 className="font-semibold text-odoo-text mb-4">Top Providers by Utilization</h3>
          {utilization.length === 0 ? (
            <p className="text-odoo-muted text-sm">No provider data available yet.</p>
          ) : (
            <div className="space-y-3">
              {utilization.map((p, i) => (
                <div key={i} className="flex items-center gap-4">
                  <div className="w-8 h-8 rounded-full bg-odoo-primary/20 flex items-center justify-center text-sm font-bold text-odoo-primary">
                    {i + 1}
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center justify-between mb-1">
                      <span className="font-medium text-sm text-odoo-text">{p.name}</span>
                      <span className="text-sm text-odoo-muted">{p.totalBookings} bookings</span>
                    </div>
                    <div className="h-2 rounded-full bg-odoo-section">
                      <div
                        className="h-2 rounded-full bg-odoo-primary transition-all"
                        style={{
                          width: `${Math.min(100, (p.totalBookings / (utilization[0]?.totalBookings || 1)) * 100)}%`,
                        }}
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
};

export default Reports;
