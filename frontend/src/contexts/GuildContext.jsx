import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { apiGet } from '../services/api.js';
import { useToast } from './ToastContext.jsx';

const GuildContext = createContext(null);

export function GuildProvider({ guild, children }) {
  const guildId = guild.id;
  const toast = useToast();
  const [loading, setLoading] = useState(true);
  const [channels, setChannels] = useState([]);
  const [roles, setRoles] = useState([]);
  const [settings, setSettingsState] = useState({ accentColor: '#5865F2', language: 'pt-BR' });
  const [discordError, setDiscordError] = useState(null);

  const fetchAll = useCallback(async () => {
    const [channelsResult, rolesResult, settingsResult] = await Promise.allSettled([
      apiGet(`/servers/${guildId}/channels`),
      apiGet(`/servers/${guildId}/roles`),
      apiGet(`/servers/${guildId}/settings`),
    ]);

    const failures = [];
    if (channelsResult.status === 'fulfilled') {
      setChannels(Array.isArray(channelsResult.value?.channels) ? channelsResult.value.channels : []);
    } else {
      setChannels([]);
      failures.push(channelsResult.reason?.message || 'Falha ao carregar canais.');
    }

    if (rolesResult.status === 'fulfilled') {
      setRoles(Array.isArray(rolesResult.value?.roles) ? rolesResult.value.roles : []);
    } else {
      setRoles([]);
      failures.push(rolesResult.reason?.message || 'Falha ao carregar cargos.');
    }

    if (settingsResult.status === 'fulfilled' && settingsResult.value?.settings) {
      setSettingsState((current) => ({ ...current, ...settingsResult.value.settings }));
    } else if (settingsResult.status === 'rejected') {
      failures.push(settingsResult.reason?.message || 'Falha ao carregar as configurações gerais.');
    }

    const discordFailures = [];
    if (channelsResult.status === 'rejected') discordFailures.push(channelsResult.reason?.message);
    if (rolesResult.status === 'rejected') discordFailures.push(rolesResult.reason?.message);
    setDiscordError(discordFailures.length > 0 ? discordFailures[0] : null);

    return failures;
  }, [guildId]);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setDiscordError(null);
    fetchAll().finally(() => {
      if (!cancelled) setLoading(false);
    });
    return () => {
      cancelled = true;
    };
  }, [fetchAll]);

  const refresh = useCallback(async () => {
    const failures = await fetchAll();
    if (failures.length > 0) toast.error(failures[0]);
    return failures.length === 0;
  }, [fetchAll, toast]);

  const setSettings = useCallback((next) => {
    setSettingsState((current) => ({ ...current, ...next }));
  }, []);

  const textChannels = useMemo(
    () => channels.filter((channel) => [0, 5].includes(Number(channel.type))),
    [channels],
  );

  const value = useMemo(() => ({
    guild,
    guildId,
    loading,
    channels,
    textChannels,
    roles,
    settings,
    setSettings,
    discordError,
    refresh,
  }), [guild, guildId, loading, channels, textChannels, roles, settings, setSettings, discordError, refresh]);

  return <GuildContext.Provider value={value}>{children}</GuildContext.Provider>;
}

export function useGuild() {
  const context = useContext(GuildContext);
  if (!context) throw new Error('useGuild deve ser usado dentro de GuildProvider.');
  return context;
}
