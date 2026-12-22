import { useEffect, useMemo, useState } from 'react';
import { ArrowDown, ArrowUp, Plus, Trash2 } from 'lucide-react';
import { useGuild } from '../contexts/GuildContext.jsx';
import { useToast } from '../contexts/ToastContext.jsx';
import { apiPost, apiPut } from '../services/api.js';
import { slugId } from '../services/format.js';
import { BUTTON_STYLE_LABELS, MODE_LABELS } from '../constants/modules.js';
import ChannelSelect from './ChannelSelect.jsx';
import { RoleSelect } from './RoleSelect.jsx';
import {
  Alert,
  Button,
  Field,
  IconButton,
  Modal,
  Select,
  TextInput,
  Textarea,
} from './ui.jsx';

const LIMITS = { buttons: 25, select: 25, reaction: 20 };

function emptyOption() {
  return {
    _key: slugId('opt'),
    roleId: '',
    label: '',
    emoji: '',
    description: '',
    style: 'secondary',
  };
}

function blankForm() {
  return {
    channelId: '',
    mode: 'buttons',
    title: 'Cargos',
    description: 'Escolha um cargo abaixo e personalize sua experiência no servidor.',
    placeholder: 'Selecione um cargo',
    options: [emptyOption()],
  };
}

function formFromPanel(panel) {
  return {
    channelId: panel.channelId || '',
    mode: panel.mode || 'buttons',
    title: panel.title || 'Cargos',
    description: panel.description || '',
    placeholder: panel.placeholder || 'Selecione um cargo',
    options: (panel.options || []).map((option) => ({
      _key: `opt-${option.id || slugId('opt')}`,
      roleId: option.roleId || '',
      label: option.label || '',
      emoji: option.emoji || '',
      description: option.description || '',
      style: option.style || 'secondary',
    })),
  };
}

export default function RolePanelModal({ open, panel, onClose, onSaved }) {
  const { guildId, roles } = useGuild();
  const toast = useToast();
  const [form, setForm] = useState(blankForm);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setForm(panel ? formFromPanel(panel) : blankForm());
    setError('');
    setSaving(false);
  }, [open, panel]);

  const limit = LIMITS[form.mode] || 25;
  const roleMap = useMemo(() => new Map(roles.map((role) => [role.id, role])), [roles]);

  const patch = (changes) => setForm((current) => ({ ...current, ...changes }));

  const patchOption = (index, changes) => {
    setForm((current) => ({
      ...current,
      options: current.options.map((option, optionIndex) => (
        optionIndex === index ? { ...option, ...changes } : option
      )),
    }));
  };

  const handleRoleChange = (index, roleId) => {
    setForm((current) => ({
      ...current,
      options: current.options.map((option, optionIndex) => {
        if (optionIndex !== index) return option;
        const previousRole = roleMap.get(option.roleId);
        const nextRole = roleMap.get(roleId);
        const shouldAutofill = !option.label.trim() || option.label === previousRole?.name;
        return {
          ...option,
          roleId: roleId || '',
          label: shouldAutofill ? String(nextRole?.name || '').slice(0, 80) : option.label,
        };
      }),
    }));
  };

  const addOption = () => {
    if (form.options.length >= limit) return;
    setForm((current) => ({ ...current, options: [...current.options, emptyOption()] }));
  };

  const removeOption = (index) => {
    setForm((current) => ({
      ...current,
      options: current.options.filter((_, optionIndex) => optionIndex !== index),
    }));
  };

  const moveOption = (index, direction) => {
    const target = index + direction;
    if (target < 0 || target >= form.options.length) return;
    setForm((current) => {
      const options = [...current.options];
      [options[index], options[target]] = [options[target], options[index]];
      return { ...current, options };
    });
  };

  const handleSave = async () => {
    setError('');

    if (!form.channelId) {
      setError('Selecione o canal onde o painel será publicado.');
      return;
    }

    if (!form.options.length) {
      setError('Adicione pelo menos um cargo ao painel.');
      return;
    }

    if (form.options.length > limit) {
      setError(`O formato "${MODE_LABELS[form.mode]}" aceita no máximo ${limit} cargos. Remova ${form.options.length - limit} opção(ões).`);
      return;
    }

    const emptyIndex = form.options.findIndex((option) => !option.roleId);
    if (emptyIndex !== -1) {
      setError(`Selecione o cargo da opção ${emptyIndex + 1} ou remova essa linha.`);
      return;
    }

    const roleIds = form.options.map((option) => option.roleId);
    if (new Set(roleIds).size !== roleIds.length) {
      setError('Um mesmo cargo não pode aparecer duas vezes no painel.');
      return;
    }

    const payload = {
      channelId: form.channelId,
      mode: form.mode,
      title: form.title.trim() || 'Cargos',
      description: form.description,
      placeholder: form.mode === 'select' ? form.placeholder : '',
      options: form.options.map((option) => ({
        roleId: option.roleId,
        label: option.label.trim(),
        emoji: option.emoji.trim(),
        description: form.mode === 'select' ? option.description.trim() : '',
        style: form.mode === 'buttons' ? option.style : 'secondary',
      })),
    };

    setSaving(true);
    try {
      const data = panel
        ? await apiPut(`/servers/${guildId}/role-panels/${panel.id}`, payload)
        : await apiPost(`/servers/${guildId}/role-panels`, payload);

      if (data.published) {
        toast.success(panel ? 'Painel atualizado e publicado no Discord.' : 'Painel criado e publicado no Discord.');
      } else {
        toast.info('Painel salvo, mas ainda não foi publicado no Discord.');
      }
      if (data.warning) toast.info(data.warning);

      onSaved?.(data);
      onClose?.();
    } catch (saveError) {
      setError(saveError.message || 'Não foi possível salvar o painel.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={saving ? undefined : onClose}
      title={panel ? 'Editar painel de cargos' : 'Novo painel de cargos'}
      description="O painel é publicado automaticamente no canal escolhido. Os membros usam os componentes para receber ou remover o cargo."
      size="xl"
      footer={(
        <>
          <Button variant="secondary" onClick={onClose} disabled={saving}>Cancelar</Button>
          <Button onClick={handleSave} loading={saving}>
            {panel ? 'Salvar e publicar' : 'Criar e publicar'}
          </Button>
        </>
      )}
    >
      <div className="panel-form">
        {error && <Alert tone="danger">{error}</Alert>}

        <div className="form-section">
          <h3 className="form-section-title">Formato do painel</h3>
          <div className="mode-picker" role="radiogroup" aria-label="Formato do painel">
            {['buttons', 'select', 'reaction'].map((mode) => (
              <button
                key={mode}
                type="button"
                role="radio"
                aria-checked={form.mode === mode}
                className={`mode-option ${form.mode === mode ? 'is-active' : ''}`.trim()}
                onClick={() => patch({ mode })}
              >
                <strong>{MODE_LABELS[mode]}</strong>
                <small>
                  {mode === 'buttons' && 'Até 25 cargos em botões clicáveis (alterna ao clicar).'}
                  {mode === 'select' && 'Até 25 cargos em um menu de seleção.'}
                  {mode === 'reaction' && 'Até 20 cargos por reações no embed.'}
                </small>
              </button>
            ))}
          </div>
          {form.mode === 'reaction' && form.options.length > LIMITS.reaction && (
            <Alert tone="warning">
              O modo de reações aceita no máximo {LIMITS.reaction} cargos. Remova {form.options.length - LIMITS.reaction} opção(ões) para continuar.
            </Alert>
          )}
        </div>

        <div className="form-section">
          <h3 className="form-section-title">Mensagem do painel</h3>
          <div className="form-grid two">
            <ChannelSelect
              label="Canal"
              value={form.channelId}
              onChange={(channelId) => patch({ channelId })}
              required
            />
            <Field label="Título" hint="Até 256 caracteres.">
              <TextInput
                value={form.title}
                onChange={(event) => patch({ title: event.target.value })}
                maxLength={256}
                placeholder="Cargos"
              />
            </Field>
          </div>
          <Field label="Descrição" hint="Exibida no embed acima dos componentes. Aceita Markdown do Discord.">
            <Textarea
              rows={3}
              value={form.description}
              onChange={(event) => patch({ description: event.target.value })}
              maxLength={4000}
              placeholder="Escolha um cargo abaixo..."
            />
          </Field>
          {form.mode === 'select' && (
            <Field label="Texto do menu" hint="Placeholder exibido antes de abrir o menu de seleção (até 150 caracteres).">
              <TextInput
                value={form.placeholder}
                onChange={(event) => patch({ placeholder: event.target.value })}
                maxLength={150}
                placeholder="Selecione um cargo"
              />
            </Field>
          )}
        </div>

        <div className="form-section">
          <div className="form-section-head">
            <div>
              <h3 className="form-section-title">Cargos do painel</h3>
              <p className="form-section-hint">
                {form.options.length} de {limit} opções. A ordem aqui é a ordem exibida no Discord.
              </p>
            </div>
            <Button
              variant="secondary"
              size="sm"
              icon={Plus}
              onClick={addOption}
              disabled={form.options.length >= limit}
            >
              Adicionar cargo
            </Button>
          </div>

          {form.options.length === 0 ? (
            <div className="panel-options-empty">
              Nenhum cargo adicionado. Clique em <strong>Adicionar cargo</strong> para começar.
            </div>
          ) : (
            <div className="panel-options-list">
              {form.options.map((option, index) => (
                <div key={option._key} className="panel-option-card">
                  <div className="panel-option-head">
                    <span className="panel-option-number">{index + 1}</span>
                    <span className="panel-option-title">Cargo da opção {index + 1}</span>
                    <div className="panel-option-actions">
                      <IconButton label="Mover para cima" onClick={() => moveOption(index, -1)} disabled={index === 0}>
                        <ArrowUp size={15} />
                      </IconButton>
                      <IconButton
                        label="Mover para baixo"
                        onClick={() => moveOption(index, 1)}
                        disabled={index === form.options.length - 1}
                      >
                        <ArrowDown size={15} />
                      </IconButton>
                      <IconButton label="Remover cargo" variant="danger" onClick={() => removeOption(index)}>
                        <Trash2 size={15} />
                      </IconButton>
                    </div>
                  </div>

                  <div className={`panel-option-grid mode-${form.mode}`}>
                    <RoleSelect
                      label="Cargo"
                      value={option.roleId}
                      onChange={(roleId) => handleRoleChange(index, roleId)}
                      noneLabel="Selecione o cargo..."
                    />
                    {form.mode !== 'reaction' && (
                      <Field label="Texto do botão" hint="Se ficar vazio, usamos o nome do cargo.">
                        <TextInput
                          value={option.label}
                          onChange={(event) => patchOption(index, { label: event.target.value })}
                          maxLength={80}
                          placeholder="Nome do cargo"
                        />
                      </Field>
                    )}
                    <Field
                      label="Emoji"
                      hint={form.mode === 'reaction' ? 'Vazio = números 1️⃣, 2️⃣...' : 'Unicode ou nome:id'}
                    >
                      <TextInput
                        value={option.emoji}
                        onChange={(event) => patchOption(index, { emoji: event.target.value })}
                        maxLength={100}
                        placeholder={form.mode === 'reaction' ? 'Automático' : 'Ex.: 🎮'}
                      />
                    </Field>
                    {form.mode === 'select' && (
                      <Field label="Descrição da opção" hint="Texto menor abaixo do nome no menu.">
                        <TextInput
                          value={option.description}
                          onChange={(event) => patchOption(index, { description: event.target.value })}
                          maxLength={100}
                          placeholder="Opcional"
                        />
                      </Field>
                    )}
                    {form.mode === 'buttons' && (
                      <Field label="Estilo do botão">
                        <Select
                          value={option.style}
                          onChange={(event) => patchOption(index, { style: event.target.value })}
                        >
                          {Object.entries(BUTTON_STYLE_LABELS).map(([value, label]) => (
                            <option key={value} value={value}>{label}</option>
                          ))}
                        </Select>
                      </Field>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </Modal>
  );
}
