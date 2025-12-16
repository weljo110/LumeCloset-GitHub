import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import { useAuth } from './AuthContext';
import api from '../utils/api';

const NotificationContext = createContext(undefined);

export const NotificationProvider = ({ children }) => {
  const { user } = useAuth();
  const [unreadCount, setUnreadCount] = useState(0);
  const [recentNotifications, setRecentNotifications] = useState([]);
  const [isPolling, setIsPolling] = useState(false);
  const wsRef = useRef(null);
  const reconnectRef = useRef({ attempts: 0, timeoutId: null });

  // Fetch unread count
  const fetchUnreadCount = useCallback(async () => {
    if (!user) {
      setUnreadCount(0);
      return;
    }
    
    try {
      const response = await api.getNotificationCount();
      setUnreadCount(response.unread_count || 0);
    } catch (error) {
      console.error('Failed to fetch notification count:', error);
    }
  }, [user]);

  // Start polling when user is logged in
  useEffect(() => {
    if (!user) {
      setUnreadCount(0);
      return;
    }

    // Initial fetch
    fetchUnreadCount();

    // Set up polling interval (every 10 seconds for local/offline use)
    const intervalId = setInterval(() => {
      fetchUnreadCount();
    }, 10000);

    setIsPolling(true);

    return () => {
      clearInterval(intervalId);
      setIsPolling(false);
    };
  }, [user, fetchUnreadCount]);

  // WebSocket connection for real-time notifications
  useEffect(() => {
    if (!user) {
      // cleanup websocket when logged out
      if (wsRef.current) {
        try { wsRef.current.close(); } catch (e) {}
        wsRef.current = null;
      }
      return;
    }

    const token = localStorage.getItem('token');
    if (!token) return;

    const connect = () => {
      // Build websocket URL from backend env
      const backend = process.env.REACT_APP_BACKEND_URL || '';
      const wsUrl = backend.replace(/^http/, 'ws') + '/ws/notifications?token=' + encodeURIComponent(token);

      try {
        const ws = new WebSocket(wsUrl);
        wsRef.current = ws;

        ws.onopen = () => {
          reconnectRef.current.attempts = 0;
          console.info('Notification WebSocket connected');
        };

        ws.onmessage = (ev) => {
          try {
            const data = JSON.parse(ev.data);
            if (data?.type === 'notification' && data?.notification) {
              // Push into recent notifications and increment unread
              setRecentNotifications(prev => [data.notification, ...prev].slice(0, 50));
              setUnreadCount(c => (c || 0) + 1);
            } else if (data?.type === 'update' && typeof data.unread_count === 'number') {
              setUnreadCount(data.unread_count);
            }
          } catch (e) {
            console.error('Failed to parse WS message', e);
          }
        };

        ws.onclose = (ev) => {
          console.info('Notification WebSocket closed', ev.code, ev.reason);
          wsRef.current = null;
          // Try reconnect with backoff
          const attempts = ++reconnectRef.current.attempts;
          const delay = Math.min(30000, 1000 * Math.pow(2, attempts));
          reconnectRef.current.timeoutId = setTimeout(connect, delay);
        };

        ws.onerror = (err) => {
          console.error('WebSocket error', err);
          try { ws.close(); } catch (e) {}
        };
      } catch (e) {
        console.error('Failed to open WebSocket', e);
        const attempts = ++reconnectRef.current.attempts;
        const delay = Math.min(30000, 1000 * Math.pow(2, attempts));
        reconnectRef.current.timeoutId = setTimeout(connect, delay);
      }
    };

    connect();

    return () => {
      if (reconnectRef.current.timeoutId) clearTimeout(reconnectRef.current.timeoutId);
      if (wsRef.current) {
        try { wsRef.current.close(); } catch (e) {}
        wsRef.current = null;
      }
    };
  }, [user]);

  // Trigger a refresh (call after marking notifications as read, etc.)
  const refreshCount = useCallback(() => {
    fetchUnreadCount();
  }, [fetchUnreadCount]);

  // Generate new notifications and refresh
  const generateAndRefresh = useCallback(async () => {
    try {
      await api.generateNotifications();
      await fetchUnreadCount();
    } catch (error) {
      console.error('Failed to generate notifications:', error);
    }
  }, [fetchUnreadCount]);

  // Allow external push into notification state (used by WS handler if needed)
  const addIncomingNotification = useCallback((notif) => {
    setRecentNotifications(prev => [notif, ...prev].slice(0, 50));
    setUnreadCount(c => (c || 0) + 1);
  }, []);

  return (
    <NotificationContext.Provider 
      value={{ 
        unreadCount, 
        recentNotifications,
        refreshCount, 
        generateAndRefresh,
        addIncomingNotification,
        isPolling 
      }}
    >
      {children}
    </NotificationContext.Provider>
  );
};

export const useNotifications = () => {
  const context = useContext(NotificationContext);
  if (context === undefined) {
    throw new Error('useNotifications must be used within a NotificationProvider');
  }
  return context;
};
