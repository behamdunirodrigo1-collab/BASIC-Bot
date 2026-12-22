import { useMemo, useState } from 'react';
import { Check, RefreshCw, Search, ShieldCheck, X } from 'lucide-react';
import { useGuild } from '../contexts/GuildContext.jsx';
import { Field, Select, Spinner } from './ui.jsx';

function RoleDot({ color }) {
  return <span className="role-dot" style={{ backgroundColor: color || '#99AAB5' }} aria-hidden="true" />;
}

function usableRoles(roles, allowManaged = false) {
  return roles.filter((role) => !role.isEveryone && (allowManaged || !role.managed));
}

/**
 * Seletor de um único cargo.
 */
export function RoleSelect({
  value,
  onChange,
  label = 'Cargo',
  hint,
  error,
  required = false,
  disabled = false,
  allowManaged = false,
  includeNone = true,
  noneLabel = 'Selecione um cargo...',
  id,
  className = '',
}) {
  const { roles, loading, discordError, refresh } = useGuild();
  const available = useMemo(() => usableRoles(roles, allowManaged), [roles, allowManaged]);
  const selected = value || '';
  const missing = selected && !available.some((role) => role.id === selected);

  return (
    <Field label={label} hint={hint} error={error} required={required} htmlFor={id} className={className}>
      <Select
        id={id}
        value={selected}
        onChange={(event) => onChange(event.target.value || null)}
        disabled={disabled || loading || Boolean(discordError)}
      >
        {includeNone && <option value="">{noneLabel}</option>}
        {missing && <option value={selected}>Cargo atual ({selected})</option>}
        {available.map((role) => (
          <option key={role.id} value={role.id}>
            {role.name}
          </option>
        ))}
      </Select>
      {loading && (
        <p className="field-hint inline-loading">
          <Spinner size={13} /> Carregando cargos...
        </p>
      )}
      {discordError && (
        <div className="inline-warning">
          <span>Não foi possível carregar os cargos do Discord.</span>
          <button type="button" className="link-btn" onClick={() => refresh().catch(() => {})}>
            <RefreshCw size={13} /> Tentar novamente
          </button>
        </div>
      )}
    </Field>
  );
}

/**
 * Seletor múltiplo de cargos com busca e limite máximo.
 */
export function RoleMultiSelect({
  value = [],
  onChange,
  max = 10,
  label = 'Cargos',
  hint,
  error,
  disabled = false,
  id,
}) {
  const { roles, loading, discordError, refresh } = useGuild();
  const [query, setQuery] = useState('');

  const available = useMemo(() => usableRoles(roles, false), [roles]);
  const selectedIds = useMemo(() => new Set(value), [value]);
  const selectedRoles = useMemo(
    () => value.map((roleId) => roles.find((role) => role.id === roleId) || { id: roleId, name: `Cargo ${roleId}`, color: '#99AAB5', missing: true }),
    [roles, value],
  );

  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase();
    return available.filter((role) => !term || role.name.toLowerCase().includes(term));
  }, [available, query]);

  const toggle = (roleId) => {
    if (disabled) return;
    if (selectedIds.has(roleId)) {
      onChange(value.filter((item) => item !== roleId));
      return;
    }
    if (value.length >= max) return;
    onChange([...value, roleId]);
  };

  return (
    <Field
      label={label}
      hint={hint || `Selecione até ${max} cargos. O bot precisa que o cargo dele esteja acima dos cargos escolhidos.`}
      error={error}
      htmlFor={id}
    >
      {selectedRoles.length > 0 && (
        <div className="role-chips">
          {selectedRoles.map((role) => (
            <span key={role.id} className={`role-chip ${role.missing ? 'is-missing' : ''}`.trim()}>
              <RoleDot color={role.color} />
              <span>{role.name}</span>
              <button
                type="button"
                onClick={() => toggle(role.id)}
                disabled={disabled}
                aria-label={`Remover ${role.name}`}
              >
                <X size={13} />
              </button>
            </span>
          ))}
        </div>
      )}

      <div className={`role-picker ${disabled ? 'is-disabled' : ''}`.trim()}>
        <div className="role-picker-search">
          <Search size={15} aria-hidden="true" />
          <input
            id={id}
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Buscar cargo pelo nome..."
            disabled={disabled || loading || Boolean(discordError)}
            aria-label="Buscar cargo"
          />
          <span className="role-picker-count">{value.length}/{max}</span>
        </div>

        <div className="role-picker-list" role="listbox" aria-multiselectable="true" aria-label={label}>
          {loading && (
            <div className="role-picker-message">
              <Spinner size={15} /> Carregando cargos...
            </div>
          )}
          {!loading && discordError && (
            <div className="role-picker-message">
              <span>Não foi possível carregar os cargos.</span>
              <button type="button" className="link-btn" onClick={() => refresh().catch(() => {})}>
                <RefreshCw size={13} /> Tentar novamente
              </button>
            </div>
          )}
          {!loading && !discordError && filtered.length === 0 && (
            <div className="role-picker-message">Nenhum cargo encontrado.</div>
          )}
          {!loading && !discordError && filtered.map((role) => {
            const selected = selectedIds.has(role.id);
            const reachedMax = !selected && value.length >= max;
            return (
              <button
                key={role.id}
                type="button"
                role="option"
                aria-selected={selected}
                className={`role-option ${selected ? 'is-selected' : ''}`.trim()}
                onClick={() => toggle(role.id)}
                disabled={disabled || reachedMax}
                title={reachedMax ? `Limite de ${max} cargos atingido` : role.name}
              >
                <span className="role-option-check">{selected && <Check size={13} />}</span>
                <RoleDot color={role.color} />
                <span className="role-option-name">{role.name}</span>
                {role.managed && <span className="role-option-tag">Integrado</span>}
              </button>
            );
          })}
        </div>
      </div>
    </Field>
  );
}

/**
 * Resumo compacto de cargos (usado em listas).
 */
export function RoleBadge({ roleId, roles }) {
  const role = roles.find((item) => item.id === roleId);
  if (!role) {
    return (
      <span className="role-chip is-missing">
        <ShieldCheck size={13} />
        <span>Cargo removido</span>
      </span>
    );
  }
  return (
    <span className="role-chip">
      <RoleDot color={role.color} />
      <span>{role.name}</span>
    </span>
  );
}
