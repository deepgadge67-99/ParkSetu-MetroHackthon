import { useEffect, useRef, useState } from 'react';
import { io } from 'socket.io-client';
import { useAuth } from '../context/AuthContext.jsx';
import { API_BASE_URL } from '../services/apiClient.js';

function resolveSocketUrl() {
  if (import.meta.env.VITE_SOCKET_URL) {
    return import.meta.env.VITE_SOCKET_URL;
  }
  return API_BASE_URL.replace(/\/api\/v1\/?$/, '');
}

export function useRealtimeAvailability(onAvailabilityUpdate, onNotification) {
  const { isAuthenticated } = useAuth();
  const [connected, setConnected] = useState(false);
  const [lastEventAt, setLastEventAt] = useState(null);
  const availabilityCallbackRef = useRef(onAvailabilityUpdate);
  const notificationCallbackRef = useRef(onNotification);

  useEffect(() => {
    availabilityCallbackRef.current = onAvailabilityUpdate;
  }, [onAvailabilityUpdate]);

  useEffect(() => {
    notificationCallbackRef.current = onNotification;
  }, [onNotification]);

  useEffect(() => {
    if (!isAuthenticated) {
      setConnected(false);
      return undefined;
    }

    const socket = io(resolveSocketUrl(), {
      withCredentials: true,
      transports: ['websocket', 'polling'],
    });

    socket.on('connect', () => {
      setConnected(true);
    });

    socket.on('disconnect', () => {
      setConnected(false);
    });

    socket.on('connect_error', () => {
      setConnected(false);
    });

    socket.on('parking:availability_updated', (payload) => {
      setLastEventAt(new Date().toISOString());
      if (availabilityCallbackRef.current) {
        availabilityCallbackRef.current(payload);
      }
    });

    socket.on('notification:new', (notification) => {
      if (notificationCallbackRef.current) {
        notificationCallbackRef.current(notification);
      }
    });

    return () => {
      socket.disconnect();
    };
  }, [isAuthenticated]);

  return { connected, lastEventAt };
}
