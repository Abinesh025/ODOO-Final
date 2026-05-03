import { useState } from 'react';
import ThemeToggle from './ThemeToggle';
import Sidebar from './Sidebar';
import ProfileDropdown from './ProfileDropdown';
import NotificationBell from './NotificationBell';

const Navbar = ({ title }) => {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <>
      <header className="h-16 bg-odoo-bg border-b border-odoo-border flex items-center justify-between px-4 lg:px-6 sticky top-0 z-30">
        <div className="flex items-center gap-4">
          <button
            onClick={() => setSidebarOpen(true)}
            className="lg:hidden p-2 rounded-xl hover:bg-odoo-section transition-colors"
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M4 6h16M4 12h16M4 18h16"
              />
            </svg>
          </button>
          {title && <h1 className="font-semibold text-odoo-text text-lg">{title}</h1>}
        </div>
        <div className="flex items-center gap-2 lg:gap-4">
          <NotificationBell />
          <ProfileDropdown />
        </div>
      </header>

      {/* Mobile sidebar overlay */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-black/50" onClick={() => setSidebarOpen(false)} />
          <div className="absolute left-0 top-0 bottom-0 w-72">
            <Sidebar onClose={() => setSidebarOpen(false)} />
          </div>
        </div>
      )}
    </>
  );
};

export default Navbar;
