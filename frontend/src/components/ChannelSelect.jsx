import { useMemo } from 'react';
import { Hash, RefreshCw } from 'lucide-react';
import { useGuild } from '../contexts/GuildContext.jsx';
import { Field, Select, Spinner } from './ui.jsx';

/**
 * Seletor de canais de texto do servidor, agrupado por categoria.
 */
export default function ChannelSelect({
  value,
  onChange,
  label = 'Canal',
  hint,
  error,
  allowNone = false,
  noneLabel = 'Nenhum canal selecionado',
  required = false,
  disabled = false,
  id,
  className = '',
}) {
  const { textChannels, loading, discordError, refresh } = useGuild();

  const groups = useMemo(() => {
    const byParent = new Map();
    for (const channel of textChannels) {
      const parent = channel.parentName || 'Sem categoria';
      if (!byParent.has(parent)) byParent.set(parent, []);
      byParent.get(parent).push(channel);
    }
    return [...byParent.entries()].sort(([a], [b]) => a.localeCompare(b, 'pt-BR'));
  }, [textChannels]);

  const selectedValue = value || '';
  const missingSelected = selectedValue && !textChannels.some((channel) => channel.id === selectedValue);

  return (
    <Field label={label} hint={hint} error={error} required={required} htmlFor={id} className={className}>
      <div className="channel-select">
        <span className="channel-select-icon" aria-hidden="true">
          <Hash size={15} />
        </span>
        <Select
          id={id}
          value={selectedValue}
          onChange={(event) => onChange(event.target.value || null)}
          disabled={disabled || loading || Boolean(discordError)}
        >
          {(allowNone || !selectedValue) && (
            <option value="">{allowNone ? noneLabel : 'Selecione um canal...'}</option>
          )}
          {missingSelected && (
            <option value={selectedValue}>Canal atual ({selectedValue})</option>
          )}
          {groups.map(([parent, channels]) => (
            <optgroup key={parent} label={parent}>
              {channels.map((channel) => (
                <option key={channel.id} value={channel.id}>
                  #{channel.name}{channel.type === 5 ? ' (anúncios)' : ''}
                </option>
              ))}
            </optgroup>
          ))}
        </Select>
        {loading && (
          <span className="channel-select-status" aria-label="Carregando canais">
            <Spinner size={15} />
          </span>
        )}
      </div>
      {discordError && (
        <div className="inline-warning">
          <span>Não foi possível carregar os canais do Discord.</span>
          <button type="button" className="link-btn" onClick={() => refresh().catch(() => {})}>
            <RefreshCw size={13} /> Tentar novamente
          </button>
        </div>
      )}
      {!loading && !discordError && textChannels.length === 0 && (
        <p className="field-hint">Nenhum canal de texto foi encontrado neste servidor.</p>
      )}
    </Field>
  );
}
