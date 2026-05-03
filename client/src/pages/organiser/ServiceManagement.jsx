import { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  Plus,
  Settings,
  Clock,
  MapPin,
  CalendarDays,
  Users,
  CreditCard,
  HandMetal,
  Link as LinkIcon,
  Pencil,
  Trash2,
} from 'lucide-react';
import DashboardLayout from '../../components/DashboardLayout';
import { useAuth } from '../../context/AuthContext';
import api from '../../api/axiosInstance';

const ServiceManagement = () => {
  const { user } = useAuth();
  const location = useLocation();
  const isAdmin = user?.role === 'admin';
  const rolePath = isAdmin ? '/admin' : '/organiser';

  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [toggling, setToggling] = useState('');
  const [deleting, setDeleting] = useState('');

  const fetchServices = () => {
    api
      .get('/services')
      .then((res) => setServices(res.data.services))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchServices();
  }, []);

  const handleTogglePublish = async (id) => {
    setToggling(id);
    try {
      const res = await api.patch(`/services/${id}/publish`);
      setServices((prev) =>
        prev.map((s) => (s._id === id ? { ...s, isPublished: res.data.isPublished } : s))
      );
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to toggle publish');
    } finally {
      setToggling('');
    }
  };

  const handleDelete = async (id) => {
    if (!confirm('Delete this service? This cannot be undone.')) return;
    setDeleting(id);
    try {
      await api.delete(`/services/${id}`);
      setServices((prev) => prev.filter((s) => s._id !== id));
    } catch (err) {
      alert(err.response?.data?.message || 'Delete failed');
    } finally {
      setDeleting('');
    }
  };

  const copyShareLink = (token) => {
    const link = `${window.location.origin}/book/token/${token}`;
    navigator.clipboard.writeText(link);
    alert('Share link copied to clipboard!');
  };

  return (
    <DashboardLayout title="Services">
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-xl font-bold text-odoo-text">
              {isAdmin ? 'All Services' : 'My Services'}
            </h2>
            <p className="text-sm text-odoo-muted">
              {services.length} service{services.length !== 1 ? 's' : ''} configured
            </p>
          </div>
          <Link to={`${rolePath}/services/create`} className="btn-primary flex items-center gap-2">
            <Plus className="h-4 w-4" /> New Service
          </Link>
        </div>

        {loading ? (
          <div className="space-y-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-36 card animate-pulse" />
            ))}
          </div>
        ) : services.length === 0 ? (
          <div className="card p-16 text-center">
            <div className="flex justify-center mb-4 text-odoo-muted">
              <Settings className="h-12 w-12" />
            </div>
            <h3 className="font-semibold text-odoo-text mb-2">No services yet</h3>
            <p className="text-odoo-muted mb-6">
              Create your first appointment service to start accepting bookings.
            </p>
            <Link
              to={`${rolePath}/services/create`}
              className="btn-primary inline-flex items-center gap-2"
            >
              <Plus className="h-4 w-4" /> Create Service
            </Link>
          </div>
        ) : (
          <div className="space-y-4">
            {services.map((service) => (
              <div key={service._id} className="card p-6">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-3 mb-1">
                      <h3 className="font-semibold text-odoo-text text-lg truncate">
                        {service.title}
                      </h3>
                      <span
                        className={`badge flex-shrink-0 ${service.isPublished ? 'badge-confirmed' : 'bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-400'}`}
                      >
                        {service.isPublished ? '● Published' : '○ Draft'}
                      </span>
                    </div>
                    <p className="text-sm text-odoo-muted mb-3 line-clamp-1">
                      {service.description || 'No description'}
                    </p>
                    <div className="flex flex-wrap gap-x-5 gap-y-2 text-sm text-odoo-muted">
                      <span className="flex items-center gap-1.5">
                        <Clock className="h-4 w-4" /> {service.duration} mins
                      </span>
                      {service.venue && (
                        <span className="flex items-center gap-1.5">
                          <MapPin className="h-4 w-4" /> {service.venue}
                        </span>
                      )}
                      <span className="flex items-center gap-1.5">
                        <CalendarDays className="h-4 w-4" /> {service.scheduleType}
                      </span>
                      <span className="flex items-center gap-1.5">
                        <Users className="h-4 w-4" /> Max {service.maxBookingsPerSlot}/slot
                      </span>
                      {service.advancePayment && (
                        <span className="flex items-center gap-1.5 text-orange-500">
                          <CreditCard className="h-4 w-4" /> Payment
                        </span>
                      )}
                      {service.manualConfirmation && (
                        <span className="flex items-center gap-1.5 text-yellow-500">
                          <HandMetal className="h-4 w-4" /> Manual confirm
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-col gap-2 flex-shrink-0">
                    <button
                      onClick={() => handleTogglePublish(service._id)}
                      disabled={toggling === service._id}
                      className={`text-sm px-3 py-1.5 rounded-lg font-medium transition-colors ${
                        service.isPublished
                          ? 'bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 hover:bg-red-100 dark:hover:bg-red-900/30'
                          : 'bg-green-50 dark:bg-green-900/20 text-green-600 dark:text-green-400 hover:bg-green-100 dark:hover:bg-green-900/30'
                      }`}
                    >
                      {toggling === service._id
                        ? '...'
                        : service.isPublished
                          ? 'Unpublish'
                          : 'Publish'}
                    </button>
                    {!service.isPublished && (
                      <button
                        onClick={() => copyShareLink(service.shareToken)}
                        className="text-sm px-3 py-1.5 rounded-lg bg-odoo-primary/10 text-odoo-primary font-medium hover:bg-blue-100 dark:hover:bg-[#38bdf8]/20 transition-colors flex items-center justify-center gap-1.5"
                      >
                        <LinkIcon className="h-3.5 w-3.5" /> Share
                      </button>
                    )}
                    {service.canEdit ? (
                      <Link
                        to={`${rolePath}/services/edit/${service._id}`}
                        className="text-sm px-3 py-1.5 rounded-lg bg-odoo-section text-gray-700 font-medium hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors text-center flex items-center justify-center gap-1.5"
                      >
                        <Pencil className="h-3.5 w-3.5" /> Edit
                      </Link>
                    ) : (
                      <button
                        disabled
                        title="This service cannot be edited because active bookings already exist."
                        className="text-sm px-3 py-1.5 rounded-lg bg-gray-100 dark:bg-gray-800 text-gray-400 dark:text-gray-500 font-medium cursor-not-allowed flex items-center justify-center gap-1.5"
                      >
                        <Pencil className="h-3.5 w-3.5" /> Edit
                      </button>
                    )}
                    <button
                      onClick={() => handleDelete(service._id)}
                      disabled={deleting === service._id}
                      className="text-sm px-3 py-1.5 rounded-lg bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 font-medium hover:bg-red-100 dark:hover:bg-red-900/30 transition-colors flex items-center justify-center gap-1.5"
                    >
                      <Trash2 className="h-3.5 w-3.5" />{' '}
                      {deleting === service._id ? '...' : 'Delete'}
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
};

export default ServiceManagement;
