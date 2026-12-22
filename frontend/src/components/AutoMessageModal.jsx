import { useEffect, useState } from 'react';
import { Image as ImageIcon } from 'lucide-react';
import { useGuild } from '../contexts/GuildContext.jsx';
import { useToast } from '../contexts/ToastContext.jsx';
import { apiPost, apiPut } from '../services/api.js';
import { compactEmbed, embedHasContent, normalizeEmbed } from '../constants/community.js';
import ChannelSelect from './ChannelSelect.jsx';
import EmbedEditor from './EmbedEditor.jsx';
import {
  Alert,
  Button,
  Field,
  Modal,
  TextInput,
  Textarea,
  Toggle,
} from './ui.jsx';

function blankMessage(accentColor, sortOrder) {
  return {
    channelId: '',
    content: '',
    embedEnabled: false,
    embed: normalizeEmbed({ color: accentColor || '#5865F2' }),
    enabled: true,
    sortOrder,
  };
}

function messageToForm(message, accentColor) {
  const hasEmbed = Boolean(message.embed && typeof message.embed === 'object');
  return {
    channelId: message.channelId || '',
    content: message.content || '',
    embedEnabled: hasEmbed,
    embed: normalizeEmbed(hasEmbed ? message.embed : { color: accentColor || '#5865F2' }),
    enabled: Boolean(message.enabled),
    sortOrder: Number(message.sortOrder) || 0,
  };
}

export default function AutoMessageModal({ open, message, nextSortOrder = 0, onClose, onSaved }) {
  const { guildId, settings } = useGuild();
  const toast = useToast();
  const [form, setForm] = useState(() => blankMessage(settings.accentColor, nextSortOrder));
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setForm(message ? messageToForm(message, settings.accentColor) : blankMessage(settings.accentColor, nextSortOrder));
    setError('');
    setSaving(false);
  }, [open, message, nextSortOrder, settings.accentColor]);

  const patch = (changes) => setForm((current) => ({ ...current, ...changes }));

  const handleSave = async () => {
    setError('');

    if (!form.channelId) {
      setError('Selecione o canal onde a mensagem será enviada.');
      return;
    }

    const hasText = Boolean(form.content.trim());
    const hasEmbed = form.embedEnabled && embedHasContent(form.embed);

    if (form.embedEnabled && !embedHasContent(form.embed)) {
      setError('Preencha o embed (título, descrição, imagem, autor ou campos) ou desative a opção "Incluir embed".');
      return;
    }

    if (!hasText && !hasEmbed) {
      setError('A mensagem precisa ter um texto ou um embed.');
      return;
    }

    const order = Number(form.sortOrder);
    if (!Number.isInteger(order) || order < 0 || order > 10000) {
      setError('A ordem de envio deve ser um número inteiro entre 0 e 10000.');
      return;
    }

    const payload = {
      channelId: form.channelId,
      content: form.content.trim(),
      embed: form.embedEnabled ? compactEmbed(form.embed) : null,
      enabled: form.enabled,
      sortOrder: order,
    };

    setSaving(true);
    try {
      if (message) {
        await apiPut(`/servers/${guildId}/auto-messages/${message.id}`, payload);
        toast.success('Mensagem automática atualizada.');
      } else {
        await apiPost(`/servers/${guildId}/auto-messages`, payload);
        toast.success('Mensagem automática criada.');
      }
      onSaved?.();
      onClose?.();
    } catch (saveError) {
      setError(saveError.message || 'Não foi possível salvar a mensagem automática.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={saving ? undefined : onClose}
      title={message ? 'Editar mensagem automática' : 'Nova mensagem automática'}
      description="As mensagens ativas são enviadas em rodízio, na ordem definida, respeitando o intervalo do módulo."
      size="xl"
      footer={(
        <>
          <Button variant="secondary" onClick={onClose} disabled={saving}>Cancelar</Button>
          <Button onClick={handleSave} loading={saving}>
            {message ? 'Salvar alterações' : 'Criar mensagem'}
          </Button>
        </>
      )}
    >
      <div className="automessage-form">
        {error && <Alert tone="danger">{error}</Alert>}

        <div className="form-grid two">
          <ChannelSelect
            label="Canal de envio"
            value={form.channelId}
            onChange={(channelId) => patch({ channelId })}
            required
          />
          <Field label="Ordem de envio" hint="0 é enviada primeiro. Em empate, vale o ID mais antigo.">
            <TextInput
              type="number"
              min={0}
              max={10000}
              step={1}
              value={form.sortOrder}
              onChange={(event) => patch({ sortOrder: event.target.value === '' ? '' : Number(event.target.value) })}
            />
          </Field>
        </div>

        <Toggle
          checked={form.enabled}
          onChange={(enabled) => patch({ enabled })}
          label="Mensagem ativa"
          description="Mensagens inativas são ignoradas pelo rodízio, mas continuam salvas."
        />

        <Field
          label="Texto da mensagem"
          hint={`${form.content.length}/2000 caracteres • opcional se houver embed • aceita Markdown e menções não são disparadas`}
        >
          <Textarea
            rows={4}
            value={form.content}
            onChange={(event) => patch({ content: event.target.value })}
            maxLength={2000}
            placeholder="Escreva o texto que será enviado..."
          />
        </Field>

        <div className="embed-toggle-box">
          <Toggle
            checked={form.embedEnabled}
            onChange={(embedEnabled) => patch({ embedEnabled })}
            label="Incluir embed"
            description="Adiciona um cartão rico abaixo do texto (ou como única mensagem, se o texto estiver vazio)."
          />
          {!form.embedEnabled && (
            <p className="embed-toggle-hint">
              <ImageIcon size={14} /> O embed é opcional. Ative para usar título, descrição, imagens e campos.
            </p>
          )}
        </div>

        {form.embedEnabled && (
          <EmbedEditor
            value={form.embed}
            onChange={(embed) => patch({ embed })}
            accentColor={settings.accentColor}
            previewLabel="Pré-visualização da mensagem"
          />
        )}
      </div>
    </Modal>
  );
}
