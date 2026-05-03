import { createContext, useContext, useEffect, useState } from 'react';
import { initSocket, disconnectSocket } from '../socket';
import { useAuth } from './AuthContext';

const SocketContext = createContext();

export const SocketProvider = ({ children }) => {
  const { user } = useAuth();
  const [socket, setSocket] = useState(null);
  const [connected, setConnected] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    // Only connect if user is logged in
    if (user) {
      const token = localStorage.getItem('token');
      const s = initSocket(token);
      
      s.on('connect', () => {
        setConnected(true);
        // Automatically join admin room if admin
        if (user.role === 'admin') {
          s.emit('joinAdminRoom');
        }
        // Join personal user room
        const userId = user.id || user._id;
        s.emit('joinUserRoom', userId);
      });

      s.on('notification', (data) => {
        const newNotification = {
          ...data,
          id: Date.now(),
          timestamp: new Date(),
          read: false
        };
        setNotifications(prev => [newNotification, ...prev]);
        setUnreadCount(prev => prev + 1);
      });

      s.on('disconnect', () => setConnected(false));
      setSocket(s);
    } else {
      disconnectSocket();
      setSocket(null);
      setConnected(false);
    }

    return () => {
      disconnectSocket();
    };
  }, [user]);

  const markAllAsRead = () => {
    setNotifications(prev => prev.map(n => ({ ...n, read: true })));
    setUnreadCount(0);
  };

  const clearNotifications = () => {
    setNotifications([]);
    setUnreadCount(0);
  };

  const latestNotification = notifications[0] || null;

  return (
    <SocketContext.Provider value={{ 
      socket, 
      connected, 
      notifications, 
      unreadCount, 
      markAllAsRead, 
      clearNotifications 
    }}>
      {children}
      {latestNotification && !latestNotification.read && (
        <div className="fixed bottom-4 right-4 z-[100] animate-in fade-in slide-in-from-bottom-5 duration-300">
          <div className="bg-white dark:bg-gray-800 border-l-4 border-odoo-primary shadow-2xl rounded-xl p-4 flex items-start gap-4 max-w-sm">
            <div className="w-10 h-10 rounded-full bg-odoo-primary/10 flex items-center justify-center text-odoo-primary shrink-0">
              <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
              </svg>
            </div>
            <div className="flex-1 min-w-0">
              <p className="font-bold text-odoo-text text-sm">New Notification</p>
              <p className="text-odoo-muted text-xs mt-1 leading-relaxed">
                {latestNotification.message}
              </p>
            </div>
          </div>
        </div>
      )}
    </SocketContext.Provider>
  );
};

export const useSocket = () => useContext(SocketContext);
