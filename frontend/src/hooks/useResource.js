import { useCallback, useEffect, useState } from 'react';
import { apiGet } from '../services/api.js';

/**
 * Carrega um recurso GET do backend e expõe estados de carregamento/erro.
 * Se o caminho mudar (troca de servidor), os dados são recarregados.
 */
export function useResource(path) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);

  const load = useCallback(async (silent = false) => {
    if (!path) return;
    if (silent) setRefreshing(true);
    else setLoading(true);
    setError(null);
    try {
      const response = await apiGet(path);
      setData(response);
    } catch (loadError) {
      setError(loadError.message || 'Não foi possível carregar os dados.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [path]);

  useEffect(() => {
    setData(null);
    load(false);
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
