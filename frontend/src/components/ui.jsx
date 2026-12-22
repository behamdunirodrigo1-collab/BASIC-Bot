import { useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Info,
  Loader2,
  RefreshCw,
  X,
} from 'lucide-react';
import { isValidHex } from '../services/format.js';

const PRESET_COLORS = ['#5865F2', '#8B5CF6', '#EC4899', '#EF4444', '#F59E0B', '#22C55E', '#06B6D4', '#94A3B8'];

export function Button({
  children,
  variant = 'primary',
  size = 'md',
  loading = false,
  icon: IconComponent,
  className = '',
  type = 'button',
  disabled = false,
  ...props
}) {
  return (
    <button
      type={type}
      className={`btn btn-${variant} btn-${size} ${className}`.trim()}
      disabled={disabled || loading}
      {...props}
    >
      {loading ? <Loader2 size={16} className="spin" aria-hidden="true" /> : IconComponent ? <IconComponent size={16} aria-hidden="true" /> : null}
      {children != null && <span>{children}</span>}
    </button>
  );
}

export function IconButton({ label, children, variant = 'ghost', className = '', type = 'button', ...props }) {
  return (
    <button
      type={type}
      className={`icon-btn icon-btn-${variant} ${className}`.trim()}
      aria-label={label}
      title={label}
      {...props}
    >
      {children}
    </button>
  );
}

export function Card({ children, className = '', padded = true, ...props }) {
  return (
    <section className={`card ${padded ? 'card-padded' : ''} ${className}`.trim()} {...props}>
      {children}
    </section>
  );
}

export function CardHeader({ title, description, icon: IconComponent, actions, className = '' }) {
  return (
    <header className={`card-header ${className}`.trim()}>
      <div className="card-header-main">
        {IconComponent && (
          <span className="card-header-icon">
            <IconComponent size={19} aria-hidden="true" />
          </span>
        )}
        <div>
          <h2 className="card-title">{title}</h2>
          {description && <p className="card-description">{description}</p>}
        </div>
      </div>
      {actions && <div className="card-actions">{actions}</div>}
    </header>
  );
}

export function Badge({ children, tone = 'neutral', dot = false, className = '' }) {
  return (
    <span className={`badge badge-${tone} ${className}`.trim()}>
      {dot && <span className="badge-dot" aria-hidden="true" />}
      {children}
    </span>
  );
}

export function Toggle({ checked, onChange, disabled = false, label, description, ariaLabel }) {
  const control = (
    <button
      type="button"
      role="switch"
      aria-checked={Boolean(checked)}
      aria-label={ariaLabel || label || 'Alternar'}
      className={`toggle ${checked ? 'is-on' : ''}`.trim()}
      onClick={() => !disabled && onChange(!checked)}
      disabled={disabled}
    >
      <span className="toggle-thumb" />
    </button>
  );

  if (!label && !description) return control;

  return (
    <div className={`toggle-row ${disabled ? 'is-disabled' : ''}`.trim()}>
      <button
        type="button"
        className="toggle-copy"
        onClick={() => !disabled && onChange(!checked)}
        disabled={disabled}
        tabIndex={-1}
      >
        {label && <span className="toggle-label">{label}</span>}
        {description && <span className="toggle-description">{description}</span>}
      </button>
      {control}
    </div>
  );
}

export function Field({ label, hint, error, required = false, children, htmlFor, className = '' }) {
  return (
    <div className={`field ${error ? 'has-error' : ''} ${className}`.trim()}>
      {label && (
        <label className="field-label" htmlFor={htmlFor}>
          {label}
          {required && <span className="field-required">*</span>}
        </label>
      )}
      {children}
      {error ? <p className="field-error">{error}</p> : hint ? <p className="field-hint">{hint}</p> : null}
    </div>
  );
}

export function TextInput({ className = '', ...props }) {
  return <input className={`input ${className}`.trim()} {...props} />;
}

export function Textarea({ className = '', ...props }) {
  return <textarea className={`input textarea ${className}`.trim()} {...props} />;
}

export function Select({ className = '', children, ...props }) {
  return (
    <select className={`input select ${className}`.trim()} {...props}>
      {children}
    </select>
  );
}

export function ColorField({ value, onChange, disabled = false, id }) {
  const fallbackId = useId();
  const inputId = id || fallbackId;
  const safeValue = isValidHex(value) ? value.toUpperCase() : '#5865F2';
  const [text, setText] = useState(safeValue);

  useEffect(() => {
    setText(safeValue);
  }, [safeValue]);

  const handleText = (event) => {
    const next = event.target.value;
    setText(next);
    if (isValidHex(next)) onChange(next.toUpperCase());
  };

  return (
    <div className="color-field">
      <div className="color-field-main">
        <input
          type="color"
          className="color-native"
          value={safeValue}
          onChange={(event) => onChange(event.target.value.toUpperCase())}
          disabled={disabled}
          aria-label="Selecionar cor"
        />
        <input
          id={inputId}
          className="input color-hex"
          value={text}
          onChange={handleText}
          onBlur={() => setText(safeValue)}
          maxLength={7}
          spellCheck={false}
          disabled={disabled}
          aria-label="Cor em hexadecimal"
        />
      </div>
      <div className="color-presets" role="group" aria-label="Cores sugeridas">
        {PRESET_COLORS.map((color) => (
          <button
            key={color}
            type="button"
            className={`color-preset ${safeValue === color ? 'is-active' : ''}`.trim()}
            style={{ backgroundColor: color }}
            onClick={() => onChange(color)}
            disabled={disabled}
            aria-label={`Usar cor ${color}`}
            title={color}
          />
        ))}
      </div>
    </div>
  );
}

export function Alert({ tone = 'info', title, children, action, className = '' }) {
  const icons = { info: Info, success: CheckCircle2, warning: AlertTriangle, danger: AlertCircle };
  const IconComponent = icons[tone] || Info;
  return (
    <div className={`alert alert-${tone} ${className}`.trim()} role={tone === 'danger' ? 'alert' : 'status'}>
      <IconComponent size={18} className="alert-icon" aria-hidden="true" />
      <div className="alert-body">
        {title && <strong className="alert-title">{title}</strong>}
        {children && <div className="alert-text">{children}</div>}
      </div>
      {action && <div className="alert-action">{action}</div>}
    </div>
  );
}

export function Spinner({ size = 18, className = '' }) {
  return <Loader2 size={size} className={`spin ${className}`.trim()} aria-hidden="true" />;
}

export function LoadingBlock({ label = 'Carregando...' }) {
  return (
    <div className="loading-block" role="status">
      <Spinner size={22} />
      <span>{label}</span>
    </div>
  );
}

export function ErrorBlock({ message, onRetry, retryLabel = 'Tentar novamente' }) {
  return (
    <div className="error-block" role="alert">
      <span className="error-block-icon">
        <AlertCircle size={22} aria-hidden="true" />
      </span>
      <div className="error-block-copy">
        <strong>Algo não saiu como esperado</strong>
        <p>{message || 'Não foi possível carregar estas informações.'}</p>
      </div>
      {onRetry && (
        <Button variant="secondary" size="sm" icon={RefreshCw} onClick={onRetry}>
          {retryLabel}
        </Button>
      )}
    </div>
  );
}

export function EmptyState({ icon: IconComponent, title, description, action, compact = false }) {
  return (
    <div className={`empty-state ${compact ? 'is-compact' : ''}`.trim()}>
      {IconComponent && (
        <span className="empty-state-icon">
          <IconComponent size={compact ? 20 : 26} aria-hidden="true" />
        </span>
      )}
      <div className="empty-state-copy">
        <strong>{title}</strong>
        {description && <p>{description}</p>}
      </div>
      {action && <div className="empty-state-action">{action}</div>}
    </div>
  );
}

export function Modal({
  open,
  title,
  description,
  onClose,
  children,
  footer,
  size = 'md',
  closeOnOverlay = true,
}) {
  const panelRef = useRef(null);
  const titleId = useId();

  useEffect(() => {
    if (!open) return undefined;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const focusTimer = window.setTimeout(() => panelRef.current?.focus(), 30);

    const onKeyDown = (event) => {
      if (event.key === 'Escape' && onClose) onClose();
    };

    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.clearTimeout(focusTimer);
      window.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [open, onClose]);

  if (!open) return null;

  return createPortal(
    <div
      className="modal-overlay"
      onMouseDown={(event) => {
        if (closeOnOverlay && event.target === event.currentTarget) onClose?.();
      }}
    >
      <div
        ref={panelRef}
        className={`modal modal-${size}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
      >
        <header className="modal-header">
          <div>
            <h2 id={titleId} className="modal-title">{title}</h2>
            {description && <p className="modal-description">{description}</p>}
          </div>
          <IconButton label="Fechar" onClick={onClose} disabled={!onClose}>
            <X size={19} />
          </IconButton>
        </header>
        <div className="modal-body">{children}</div>
        {footer && <footer className="modal-footer">{footer}</footer>}
      </div>
    </div>,
    document.body,
  );
}

export function ConfirmDialog({
  open,
  title = 'Confirmar ação',
  message,
  confirmLabel = 'Confirmar',
  cancelLabel = 'Cancelar',
  tone = 'danger',
  loading = false,
  onConfirm,
  onCancel,
}) {
  return (
    <Modal
      open={open}
      title={title}
      onClose={loading ? undefined : onCancel}
      size="sm"
      footer={(
        <>
          <Button variant="secondary" onClick={onCancel} disabled={loading}>
            {cancelLabel}
          </Button>
          <Button variant={tone === 'danger' ? 'danger' : 'primary'} onClick={onConfirm} loading={loading}>
            {confirmLabel}
          </Button>
        </>
      )}
    >
      <p className="confirm-message">{message}</p>
    </Modal>
  );
}
