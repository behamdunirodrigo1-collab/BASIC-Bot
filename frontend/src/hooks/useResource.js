import { useCallback, useEffect, useRef, useState } from 'react';
import { apiGet } from '../services/api.js';

export function useResource(path) {
  const requestRef = useRef(0);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);

  const load = useCallback(async (silent = false) => {
    if (!path) return;
    const requestId = ++requestRef.current;
    if (silent) setRefreshing(true);
    else setLoading(true);
    setError(null);
    try {
      const response = await apiGet(path);
      if (requestId !== requestRef.current) return;
      setData(response);
    } catch (loadError) {
      if (requestId !== requestRef.current) return;
      setError(loadError.message || 'Não foi possível carregar os dados.');
    } finally {
      if (requestId === requestRef.current) {
        setLoading(false);
        setRefreshing(false);
      }
    }
  }, [path]);

  useEffect(() => {
    setData(null);
    load(false);
    return () => {
      requestRef.current += 1;
    };
  }, [load]);

  return {
    data,
    loading,
    refreshing,
    error,
    reload: () => load(false),
    refresh: () => load(true),
    setData,
  };
}
