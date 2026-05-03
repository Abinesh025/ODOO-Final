import { useState, useRef, useEffect } from 'react';
import { Bell, Trash2, CheckSquare } from 'lucide-react';
import { useSocket } from '../context/SocketContext';

const NotificationBell = () => {
  const [isOpen, setIsOpen] = useState(false);
  const { notifications, unreadCount, markAllAsRead, clearNotifications } = useSocket();
  const dropdownRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const toggleDropdown = () => {
    setIsOpen(!isOpen);
    if (!isOpen && unreadCount > 0) {
      // Mark as read after a short delay so user can see the unread ones
      setTimeout(markAllAsRead, 3000);
    }
  };

  return (
    <div className="relative" ref={dropdownRef}>
      <button
        onClick={toggleDropdown}
        className="p-2 rounded-xl hover:bg-odoo-section transition-colors relative"
        aria-label="Notifications"
      >
        <Bell className="w-5 h-5 text-odoo-text" />
        {unreadCount > 0 && (
          <span className="absolute top-1.5 right-1.5 w-4 h-4 bg-red-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center border-2 border-odoo-bg">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {isOpen && (
        <div className="absolute right-0 mt-2 w-80 bg-white dark:bg-gray-800 rounded-2xl shadow-2xl border border-odoo-border z-50 overflow-hidden animate-in fade-in zoom-in-95 duration-200">
          <div className="p-4 border-b border-odoo-border flex items-center justify-between bg-odoo-bg/50">
            <h3 className="font-bold text-odoo-text">Notifications</h3>
            <div className="flex gap-2">
              <button 
                onClick={markAllAsRead}
                title="Mark all as read"
                className="p-1.5 rounded-lg hover:bg-odoo-section text-odoo-primary transition-colors"
              >
                <CheckSquare className="w-4 h-4" />
              </button>
              <button 
                onClick={clearNotifications}
                title="Clear all"
                className="p-1.5 rounded-lg hover:bg-odoo-section text-red-500 transition-colors"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="max-h-[400px] overflow-y-auto">
            {notifications.length === 0 ? (
              <div className="p-10 text-center">
                <div className="w-12 h-12 bg-odoo-section rounded-full flex items-center justify-center mx-auto mb-3">
                  <Bell className="w-6 h-6 text-gray-400" />
                </div>
                <p className="text-odoo-muted text-sm">No notifications yet</p>
              </div>
            ) : (
              <div className="divide-y divide-odoo-border">
                {notifications.map((n) => (
                  <div 
                    key={n.id} 
                    className={`p-4 transition-colors ${!n.read ? 'bg-odoo-primary/5' : 'hover:bg-odoo-section/50'}`}
                  >
                    <div className="flex gap-3">
                      <div className={`w-2 h-2 rounded-full mt-1.5 shrink-0 ${!n.read ? 'bg-odoo-primary' : 'bg-transparent'}`} />
                      <div className="flex-1 min-w-0">
                        <p className={`text-sm leading-relaxed ${!n.read ? 'font-semibold text-odoo-text' : 'text-odoo-muted'}`}>
                          {n.message}
                        </p>
                        <p className="text-[10px] text-gray-400 mt-1 flex items-center gap-1">
                          {new Date(n.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
          
          {notifications.length > 0 && (
            <div className="p-3 bg-odoo-section/30 text-center">
              <button className="text-[11px] font-bold text-odoo-primary hover:underline">
                View all activity
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default NotificationBell;
