import { useState, useRef, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { User, Settings, Moon, Sun, LogOut } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';

const ProfileDropdown = () => {
  const { user, logout } = useAuth();
  const { dark, toggle } = useTheme();
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef(null);
  const navigate = useNavigate();
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsOpen(false);
        setShowLogoutConfirm(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleLogoutConfirm = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="relative" ref={dropdownRef}>
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-2 p-1 rounded-full hover:bg-odoo-section transition-colors"
      >
        <div className="w-8 h-8 rounded-full bg-odoo-primary flex items-center justify-center text-white font-semibold text-sm overflow-hidden">
          {user?.profilePhoto ? (
            <img src={user.profilePhoto} alt={user?.name} className="w-full h-full object-cover" />
          ) : (
            user?.name?.[0]?.toUpperCase()
          )}
        </div>
      </button>

      {isOpen && (
        <div className="absolute right-0 mt-2 w-56 bg-white dark:bg-[#111827] border border-gray-200 dark:border-[#374151] rounded-xl shadow-lg py-1 z-50 transition-all">
          <div className="px-4 py-3 border-b border-gray-100 dark:border-[#374151]">
            <p className="text-sm font-semibold text-gray-900 dark:text-[#f9fafb] truncate">
              {user?.name}
            </p>
            <p className="text-xs text-gray-500 dark:text-[#9ca3af] truncate mt-0.5">
              {user?.role}
            </p>
          </div>

          <div className="py-1">
            <Link
              to="/profile"
              className="flex items-center gap-3 px-4 py-2 text-sm text-gray-700 dark:text-[#f9fafb] hover:bg-gray-100 dark:hover:bg-[#1f2937] transition-colors"
              onClick={() => setIsOpen(false)}
            >
              <User className="h-4 w-4 text-gray-400 dark:text-[#9ca3af]" /> Profile
            </Link>
            <Link
              to="/profile"
              className="flex items-center gap-3 px-4 py-2 text-sm text-gray-700 dark:text-[#f9fafb] hover:bg-gray-100 dark:hover:bg-[#1f2937] transition-colors"
              onClick={() => setIsOpen(false)}
            >
              <Settings className="h-4 w-4 text-gray-400 dark:text-[#9ca3af]" /> Edit Profile
            </Link>
          </div>

          <div className="border-t border-gray-100 dark:border-[#374151] my-1"></div>

          <div className="px-4 py-2 flex items-center justify-between">
            <div className="flex items-center gap-3 text-sm text-gray-700 dark:text-[#f9fafb]">
              {dark ? (
                <Moon className="h-4 w-4 text-[#9ca3af]" />
              ) : (
                <Sun className="h-4 w-4 text-gray-400" />
              )}
              <span>Theme</span>
            </div>
            <button
              onClick={toggle}
              className="flex items-center bg-gray-100 dark:bg-[#1f2937] p-1 rounded-lg border border-gray-200 dark:border-[#374151] transition-all"
            >
              <div
                className={`px-2 py-1 text-[10px] font-bold rounded-md transition-all ${!dark ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500'}`}
              >
                LIGHT
              </div>
              <div
                className={`px-2 py-1 text-[10px] font-bold rounded-md transition-all ${dark ? 'bg-[#714B67] text-white shadow-sm' : 'text-gray-500'}`}
              >
                DARK
              </div>
            </button>
          </div>

          <div className="border-t border-gray-100 dark:border-[#374151] my-1"></div>

          {!showLogoutConfirm ? (
            <button
              type="button"
              onClick={() => setShowLogoutConfirm(true)}
              className="w-full text-left px-4 py-2 text-sm text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 flex items-center gap-3 transition-colors"
            >
              <LogOut className="h-4 w-4" /> Logout
            </button>
          ) : (
            <div className="px-4 py-2 bg-red-50 dark:bg-red-900/10 transition-all">
              <p className="text-[10px] font-bold text-red-600 dark:text-red-400 uppercase tracking-widest mb-2">
                Confirm Logout?
              </p>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={handleLogoutConfirm}
                  className="flex-1 py-1 bg-red-500 text-white text-[10px] font-bold rounded shadow-sm"
                >
                  YES
                </button>
                <button
                  type="button"
                  onClick={() => setShowLogoutConfirm(false)}
                  className="flex-1 py-1 bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 text-[10px] font-bold rounded"
                >
                  NO
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default ProfileDropdown;
