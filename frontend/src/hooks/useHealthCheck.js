import { useCallback, useEffect, useState } from 'react';
import { fetchHealthStatus } from '../services/healthService.js';

export function useHealthCheck() {
  const [health, setHealth] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const checkHealth = useCallback(async (signal) => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchHealthStatus(signal);
      setHealth(data);
    } catch (err) {
      if (err.name === 'CanceledError' || err.name === 'AbortError') {
        return;
      }
      setHealth(null);
      setError(err.message || 'Health check failed');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    checkHealth(controller.signal);
    return () => controller.abort();
  }, [checkHealth]);

  const refresh = useCallback(() => {
    checkHealth();
  }, [checkHealth]);

  return { health, loading, error, refresh };
}
