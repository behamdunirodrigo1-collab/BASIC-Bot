import { RotateCcw, Save } from 'lucide-react';
import { ICONS } from '../constants/icons.jsx';
import { MODULE_MAP } from '../constants/modules.js';
import { useModule } from '../hooks/useModule.js';
import { useToast } from '../contexts/ToastContext.jsx';
import { Alert, Badge, Button, ErrorBlock, LoadingBlock, Toggle } from './ui.jsx';

/**
 * Estrutura comum das páginas de módulo: cabeçalho, toggle de ativação,
 * conteúdo e barra de salvamento com detecção de alterações não salvas.
 */
export default function ModuleShell({ moduleKey, validate, children, disabled = false }) {
  const definition = MODULE_MAP[moduleKey];
  const toast = useToast();
  const state = useModule(moduleKey);
  const IconComponent = ICONS[definition?.icon || 'Sparkles'];

  if (state.loading) {
    return (
      <div className="page">
        <LoadingBlock label="Carregando configurações do módulo..." />
      </div>
    );
  }

  if (state.error) {
    return (
      <div className="page">
        <ErrorBlock message={state.error} onRetry={state.reload} />
      </div>
    );
  }

  const handleSave = async () => {
    if (disabled) return;
    if (validate) {
      const message = validate({ enabled: state.enabled, config: state.config });
      if (message) {
        toast.error(message);
        return;
      }
    }
    await state.save();
  };

  return (
    <div className="page module-page">
      <header className="module-header">
        <div className="module-header-title">
          <span className="module-icon">
            <IconComponent size={24} aria-hidden="true" />
          </span>
          <div>
            <div className="page-eyebrow">Módulo • {definition?.group || state.module?.category}</div>
            <h1 className="page-title">{state.module?.name || definition?.name}</h1>
            <p className="page-description">{state.module?.description || definition?.description}</p>
          </div>
        </div>

        <div className={`module-switch ${state.enabled ? 'is-on' : ''}`.trim()}>
          <div className="module-switch-copy">
            <span className="module-switch-label">{state.enabled ? 'Módulo ativado' : 'Módulo desativado'}</span>
            <span className="module-switch-hint">
              {state.enabled ? 'Em funcionamento no servidor' : 'Ative para começar a usar'}
            </span>
          </div>
          <Toggle
            checked={state.enabled}
            onChange={state.setEnabled}
            ariaLabel="Ativar ou desativar módulo"
            disabled={disabled}
          />
        </div>
      </header>

      {!state.enabled && (
        <Alert tone="info" title="Módulo desativado">
          As configurações abaixo podem ser preparadas com antecedência. Ative o módulo e salve para que o bot comece a utilizá-las.
        </Alert>
      )}

      <div className="module-content">{children(state)}</div>

      <div className={`save-bar ${state.dirty ? 'is-dirty' : ''}`.trim()}>
        <div className="save-bar-status">
          {state.dirty ? (
            <>
              <span className="dirty-dot" aria-hidden="true" />
              <span>Você tem alterações não salvas.</span>
            </>
          ) : (
            <>
              <Badge tone={state.enabled ? 'success' : 'neutral'} dot>
                {state.enabled ? 'Ativo e salvo' : 'Salvo'}
              </Badge>
              <span>Tudo certo por aqui.</span>
            </>
          )}
        </div>
        <div className="save-bar-actions">
          <Button variant="ghost" icon={RotateCcw} onClick={state.reset} disabled={!state.dirty || state.saving}>
            Descartar
          </Button>
          <Button icon={Save} onClick={handleSave} loading={state.saving} disabled={!state.dirty || disabled}>
            Salvar alterações
          </Button>
        </div>
      </div>
    </div>
  );
}
