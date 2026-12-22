import { useCallback, useEffect, useMemo, useState } from 'react';
import { apiGet, apiPut } from '../services/api.js';
import { useGuild } from '../contexts/GuildContext.jsx';
import { useToast } from '../contexts/ToastContext.jsx';

const clone = (value) => JSON.parse(JSON.stringify(value ?? null));

/**
 * Carrega e salva a configuração de um módulo do servidor selecionado.
 * Mantém o rascunho (enabled + config), detecta alterações não salvas e notifica o bot.
 */
export function useModule(moduleKey) {
  const { guildId } = useGuild();
  const toast = useToast();

  const [module, setModule] = useState(null);
  const [enabled, setEnabled] = useState(false);
  const [config, setConfig] = useState({});
  const [baseline, setBaseline] = useState({ enabled: false, config: {} });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [saving, setSaving] = useState(false);

  const applyModule = useCallback((next) => {
    const nextEnabled = Boolean(next?.enabled);
    const nextConfig = next?.config && typeof next.config === 'object' ? next.config : {};
    setModule(next);
    setEnabled(nextEnabled);
    setConfig(clone(nextConfig));
    setBaseline({ enabled: nextEnabled, config: clone(nextConfig) });
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await apiGet(`/servers/${guildId}/modules/${moduleKey}`);
      applyModule(data?.module);
    } catch (loadError) {
      setError(loadError.message || 'Não foi possível carregar o módulo.');
    } finally {
      setLoading(false);
    }
  }, [guildId, moduleKey, applyModule]);

  useEffect(() => {
    load();
  }, [load]);

  const dirty = useMemo(
    () => JSON.stringify({ enabled, config }) !== JSON.stringify(baseline),
    [enabled, config, baseline],
  );

  const updateConfig = useCallback((patch) => {
    setConfig((current) => (typeof patch === 'function' ? patch(current) : { ...current, ...patch }));
  }, []);

  const reset = useCallback(() => {
    setEnabled(baseline.enabled);
    setConfig(clone(baseline.config));
  }, [baseline]);

  const save = useCallback(async () => {
    setSaving(true);
    try {
      const data = await apiPut(`/servers/${guildId}/modules/${moduleKey}`, { enabled, config });
      applyModule(data?.module);
      toast.success(`Configurações de ${data?.module?.name || 'módulo'} salvas. O bot já foi notificado.`);
      return data?.module || null;
    } catch (saveError) {
      toast.error(saveError.message || 'Não foi possível salvar as configurações.');
      return null;
    } finally {
      setSaving(false);
    }
  }, [guildId, moduleKey, enabled, config, applyModule, toast]);

  return {
    module,
    enabled,
    setEnabled,
    config,
    setConfig,
    updateConfig,
    dirty,
    loading,
    error,
    saving,
    save,
    reset,
    reload: load,
  };
}
