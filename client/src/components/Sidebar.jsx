import { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import {
  Home,
  Search,
  Calendar,
  CalendarDays,
  Settings,
  Users,
  BarChart3,
  LogOut,
  ClipboardList,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import logo from '../assets/odoo.png';

const customerLinks = [
  { to: '/customer/dashboard', label: 'Dashboard', icon: <Home className="h-5 w-5" /> },
  { to: '/customer/appointments', label: 'Browse Services', icon: <Search className="h-5 w-5" /> },
  {
    to: '/customer/my-appointments',
    label: 'My Appointments',
    icon: <CalendarDays className="h-5 w-5" />,
  },
];

const organiserLinks = [
  { to: '/organiser/dashboard', label: 'Dashboard', icon: <Home className="h-5 w-5" /> },
  { to: '/organiser/services', label: 'Services', icon: <Settings className="h-5 w-5" /> },
  { to: '/organiser/bookings', label: 'Bookings', icon: <Calendar className="h-5 w-5" /> },
  { to: '/organiser/calendar', label: 'Calendar', icon: <CalendarDays className="h-5 w-5" /> },
];

const adminLinks = [
  { to: '/admin/dashboard', label: 'Dashboard', icon: <Home className="h-5 w-5" /> },
  { to: '/admin/bookings', label: 'All Bookings', icon: <ClipboardList className="h-5 w-5" /> },
  { to: '/admin/calendar', label: 'Calendar', icon: <CalendarDays className="h-5 w-5" /> },
  { to: '/admin/users', label: 'Users', icon: <Users className="h-5 w-5" /> },
  { to: '/admin/reports', label: 'Reports', icon: <BarChart3 className="h-5 w-5" /> },
];

const Sidebar = ({ onClose }) => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);

  const links =
    user?.role === 'customer'
      ? customerLinks
      : user?.role === 'organiser'
        ? organiserLinks
        : adminLinks;

  const handleLogoutConfirm = () => {
    logout();
    navigate('/login');
  };

  const roleBadge = { customer: 'Customer', organiser: 'Organiser', admin: 'Admin' };

  return (
    <div className="h-full flex flex-col bg-odoo-bg border-r border-odoo-border">
      {/* Logo */}
      <div className="p-6 border-b border-odoo-border">
        <div className="flex items-center gap-3">
          <img src={logo} alt="Odoo Appointments" className="h-10 w-10 rounded-xl shadow-sm object-contain" />
          <div>
            <p className="font-bold text-odoo-text text-sm">Odoo Appointments</p>
            <span className="text-xs text-odoo-primary font-medium">{roleBadge[user?.role]}</span>
          </div>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
        {links.map((link) => (
          <NavLink
            key={link.to}
            to={link.to}
            onClick={onClose}
            className={({ isActive }) =>
              `sidebar-link flex items-center gap-3 ${isActive ? 'active' : ''}`
            }
          >
            <span className="flex-shrink-0">{link.icon}</span>
            <span>{link.label}</span>
          </NavLink>
        ))}
      </nav>

      {/* Logout */}
      <div className="p-4 border-t border-odoo-border">
        {!showLogoutConfirm ? (
          <button
            type="button"
            onClick={() => setShowLogoutConfirm(true)}
            className="sidebar-link w-full text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 hover:text-red-600 flex items-center gap-3"
          >
            <LogOut className="h-5 w-5" />
            <span>Logout</span>
          </button>
        ) : (
          <div className="bg-red-50 dark:bg-red-900/10 p-3 rounded-xl border border-red-100 dark:border-red-900/30">
            <p className="text-xs font-semibold text-red-600 dark:text-red-400 mb-2 px-1">
              Logout?
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={handleLogoutConfirm}
                className="flex-1 py-1.5 bg-red-500 hover:bg-red-600 text-white text-xs font-bold rounded-lg transition-all"
              >
                Yes
              </button>
              <button
                type="button"
                onClick={() => setShowLogoutConfirm(false)}
                className="flex-1 py-1.5 bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-300 text-xs font-bold rounded-lg transition-all"
              >
                No
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default Sidebar;
