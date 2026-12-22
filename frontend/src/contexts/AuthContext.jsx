import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { apiGet, logoutRequest, setCsrfToken } from '../services/api.js';

const AuthContext = createContext(null);
const STORAGE_KEY = 'basic.selectedGuild';

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [servers, setServers] = useState([]);
  const [serversLoading, setServersLoading] = useState(false);
  const [serversError, setServersError] = useState(null);
  const [selectedGuildId, setSelectedGuildId] = useState(() => {
    try {
      return localStorage.getItem(STORAGE_KEY) || null;
    } catch {
      return null;
    }
  });

  const clearSession = useCallback(() => {
    setUser(null);
    setServers([]);
    setServersLoading(false);
    setServersError(null);
    setSelectedGuildId(null);
    setCsrfToken('');
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Armazenamento indisponível.
    }
  }, []);

  const selectGuild = useCallback((guildId) => {
    setSelectedGuildId(guildId || null);
    try {
      if (guildId) localStorage.setItem(STORAGE_KEY, guildId);
      else localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Armazenamento indisponível.
    }
  }, []);

  const loadServers = useCallback(async () => {
    setServersLoading(true);
    setServersError(null);
    try {
      const data = await apiGet('/servers');
      const list = Array.isArray(data?.servers) ? data.servers : [];
      setServers(list);
      setSelectedGuildId((current) => {
        if (current && list.some((server) => server.id === current)) return current;
        if (current) {
          try {
            localStorage.removeItem(STORAGE_KEY);
          } catch {
            // Armazenamento indisponível.
          }
        }
        return null;
      });
      return list;
    } catch (error) {
      if (error.status === 401) return [];
      setServersError(error.message || 'Não foi possível carregar os servidores.');
      throw error;
    } finally {
      setServersLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;

    (async () => {
      try {
        const me = await apiGet('/me');
        if (cancelled) return;
        setUser(me.user);
        setCsrfToken(me.csrfToken);
        await loadServers();
      } catch {
        if (!cancelled) {
          setUser(null);
          setCsrfToken('');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [loadServers]);

  useEffect(() => {
    const onUnauthorized = () => clearSession();
    window.addEventListener('basic:unauthorized', onUnauthorized);
    return () => window.removeEventListener('basic:unauthorized', onUnauthorized);
  }, [clearSession]);

  const logout = useCallback(async () => {
    await logoutRequest();
    clearSession();
  }, [clearSession]);

  const selectedGuild = useMemo(
    () => servers.find((server) => server.id === selectedGuildId) || null,
    [servers, selectedGuildId],
  );

  const value = useMemo(() => ({
    user,
    loading,
    servers,
    serversLoading,
    serversError,
    selectedGuildId,
    selectedGuild,
    selectGuild,
    loadServers,
    logout,
  }), [user, loading, servers, serversLoading, serversError, selectedGuildId, selectedGuild, selectGuild, loadServers, logout]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth deve ser usado dentro de AuthProvider.');
  return context;
}
