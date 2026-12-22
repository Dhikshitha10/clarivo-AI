import { useEffect, useState, useCallback } from 'react';
import { fetchSystemHealth } from '../services/healthService';

export const useHealthCheck = () => {
  const [health, setHealth] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const check = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const payload = await fetchSystemHealth();
      setHealth(payload.data);
    } catch (err) {
      setError(err.message || 'API connection unavailable');
      setHealth(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    check();
  }, [check]);

  return { health, loading, error, refresh: check };
};
