import { useCallback, useEffect, useState } from 'react';

export function useGeolocation({ autoRequest = true } = {}) {
  const isSupported = typeof navigator !== 'undefined' && 'geolocation' in navigator;

  const [status, setStatus] = useState(isSupported ? 'idle' : 'unsupported');
  const [position, setPosition] = useState(null);
  const [error, setError] = useState('');

  const requestLocation = useCallback(() => {
    if (!isSupported) {
      setStatus('unsupported');
      setError('Geolocation is not supported by your browser.');
      return;
    }

    setStatus('requesting');
    setError('');

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setPosition({
          latitude: pos.coords.latitude,
          longitude: pos.coords.longitude,
          accuracy: Math.round(pos.coords.accuracy),
        });
        setStatus('granted');
      },
      (err) => {
        setPosition(null);
        if (err.code === err.PERMISSION_DENIED) {
          setStatus('denied');
          setError(
            'Location permission was denied. Showing Sitabuldi (Nagpur) as the search center.'
          );
        } else {
          setStatus('error');
          setError('Unable to determine your current location. Showing Sitabuldi, Nagpur.');
        }
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 60000,
      }
    );
  }, [isSupported]);

  useEffect(() => {
    if (autoRequest && isSupported) {
      requestLocation();
    }
  }, [autoRequest, isSupported, requestLocation]);

  return {
    isSupported,
    status,
    position,
    error,
    requestLocation,
  };
}
