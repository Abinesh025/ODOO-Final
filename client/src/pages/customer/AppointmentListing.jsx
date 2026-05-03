import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Clock, MapPin, User, Video, CreditCard } from 'lucide-react';
import DashboardLayout from '../../components/DashboardLayout';
import api from '../../api/axiosInstance';

const AppointmentListing = () => {
  const navigate = useNavigate();
  const [services, setServices] = useState([]);
  const [filtered, setFiltered] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/services/published')
      .then((res) => {
        setServices(res.data.services);
        setFiltered(res.data.services);
      })
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    const q = search.toLowerCase();
    setFiltered(
      services.filter(
        (s) =>
          s.title.toLowerCase().includes(q) ||
          s.description?.toLowerCase().includes(q) ||
          s.organiser?.name?.toLowerCase().includes(q)
      )
    );
  }, [search, services]);

  return (
    <DashboardLayout title="Browse Services">
      <div className="space-y-6">
        {/* Search */}
        <div className="card p-4">
          <input
            type="text"
            className="input-field"
            placeholder="🔍 Search services by name, description or organizer..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        {loading ? (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <div key={i} className="h-52 card animate-pulse" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-20">
            <div className="text-5xl mb-3">🔍</div>
            <p className="text-odoo-muted text-lg">No services found</p>
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {filtered.map((service) => (
              <div
                key={service._id}
                onClick={() => navigate(`/customer/book/${service._id}`)}
                className="card p-6 hover:shadow-lg transition-all hover:-translate-y-1 flex flex-col cursor-pointer"
              >
                <div className="flex items-start justify-between mb-3">
                  <div className="w-12 h-12 rounded-2xl bg-odoo-primary/10 flex items-center justify-center text-2xl">
                    📅
                  </div>
                  <span className="text-xs font-medium bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400 px-2 py-1 rounded-full">
                    Available
                  </span>
                </div>
                <h3 className="font-semibold text-odoo-text text-lg mb-1">{service.title}</h3>
                <p className="text-sm text-odoo-muted mb-3 flex-1 line-clamp-2">
                  {service.description || 'No description provided'}
                </p>
                <div className="space-y-2 mb-4">
                  <div className="flex items-center gap-2 text-sm text-odoo-muted">
                    <Clock className="h-4 w-4" />
                    <span>{service.duration} mins per slot</span>
                  </div>
                  {service.venue && (
                    <div className="flex items-center gap-2 text-sm text-odoo-muted">
                      {service.venue === 'Online' ? (
                        <Video className="h-4 w-4 text-blue-500" />
                      ) : (
                        <MapPin className="h-4 w-4" />
                      )}
                      <span>{service.venue}</span>
                    </div>
                  )}
                  <div className="flex items-center gap-2 text-sm text-odoo-muted">
                    <User className="h-4 w-4" />
                    <span>{service.organiser?.name}</span>
                  </div>
                  {service.advancePaymentEnabled && (
                    <div className="flex items-center gap-2 text-sm text-odoo-accent font-medium">
                      <CreditCard className="h-4 w-4" />
                      <span>Advance payment required</span>
                    </div>
                  )}
                </div>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    navigate(`/customer/book/${service._id}`);
                  }}
                  className="btn-primary text-center text-sm w-full"
                >
                  Book Now →
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
};

export default AppointmentListing;
