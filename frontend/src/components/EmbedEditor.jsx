import { ArrowDown, ArrowUp, Image as ImageIcon, Plus, Trash2 } from 'lucide-react';
import { normalizeEmbed } from '../constants/community.js';
import {
  Button,
  ColorField,
  Field,
  IconButton,
  TextInput,
  Textarea,
  Toggle,
} from './ui.jsx';
import EmbedPreview from './EmbedPreview.jsx';

/**
 * Editor completo de embed: conteúdo, aparência, autor/rodapé, campos e preview ao vivo.
 */
export default function EmbedEditor({ value, onChange, accentColor = '#5865F2', previewLabel = 'Pré-visualização' }) {
  const embed = normalizeEmbed(value);

  const update = (patch) => {
    onChange({ ...embed, ...patch });
  };

  const updateAuthor = (patch) => {
    update({ author: { ...embed.author, ...patch } });
  };

  const updateField = (index, patch) => {
    const fields = embed.fields.map((field, fieldIndex) => (
      fieldIndex === index ? { ...field, ...patch } : field
    ));
    update({ fields });
  };

  const addField = () => {
    if (embed.fields.length >= 25) return;
    update({ fields: [...embed.fields, { name: '', value: '', inline: false }] });
  };

  const removeField = (index) => {
    update({ fields: embed.fields.filter((_, fieldIndex) => fieldIndex !== index) });
  };

  const moveField = (index, direction) => {
    const target = index + direction;
    if (target < 0 || target >= embed.fields.length) return;
    const fields = [...embed.fields];
    [fields[index], fields[target]] = [fields[target], fields[index]];
    update({ fields });
  };

  return (
    <div className="embed-editor">
      <div className="embed-editor-form">
        <div className="form-section">
          <h3 className="form-section-title">Conteúdo</h3>
          <Field label="Título" hint={`${embed.title.length}/256 caracteres`}>
            <TextInput
              value={embed.title}
              onChange={(event) => update({ title: event.target.value })}
              maxLength={256}
              placeholder="Título do embed (opcional)"
            />
          </Field>
          <Field label="Descrição" hint={`${embed.description.length}/4096 caracteres • aceita Markdown do Discord`}>
            <Textarea
              value={embed.description}
              onChange={(event) => update({ description: event.target.value })}
              maxLength={4096}
              rows={6}
              placeholder="Escreva o conteúdo principal do embed..."
            />
          </Field>
        </div>

        <div className="form-section">
          <h3 className="form-section-title">Aparência</h3>
          <Field label="Cor da borda">
            <ColorField value={embed.color} onChange={(color) => update({ color })} />
          </Field>
          <div className="form-grid two">
            <Field label="URL da imagem" hint="Imagem grande exibida abaixo do conteúdo.">
              <TextInput
                value={embed.image}
                onChange={(event) => update({ image: event.target.value })}
                placeholder="https://..."
                inputMode="url"
              />
            </Field>
            <Field label="URL da miniatura" hint="Imagem pequena no canto superior direito.">
              <TextInput
                value={embed.thumbnail}
                onChange={(event) => update({ thumbnail: event.target.value })}
                placeholder="https://..."
                inputMode="url"
              />
            </Field>
          </div>
        </div>

        <div className="form-section">
          <h3 className="form-section-title">Autor e rodapé</h3>
          <div className="form-grid two">
            <Field label="Nome do autor">
              <TextInput
                value={embed.author.name}
                onChange={(event) => updateAuthor({ name: event.target.value })}
                maxLength={256}
                placeholder="Opcional"
              />
            </Field>
            <Field label="URL do ícone do autor">
              <TextInput
                value={embed.author.iconUrl}
                onChange={(event) => updateAuthor({ iconUrl: event.target.value })}
                placeholder="https://..."
                inputMode="url"
              />
            </Field>
          </div>
          <Field label="Rodapé" hint={`${embed.footer.length}/2048 caracteres`}>
            <TextInput
              value={embed.footer}
              onChange={(event) => update({ footer: event.target.value })}
              maxLength={2048}
              placeholder="Texto exibido no rodapé (opcional)"
            />
          </Field>
        </div>

        <div className="form-section">
          <div className="form-section-head">
            <div>
              <h3 className="form-section-title">Campos</h3>
              <p className="form-section-hint">Até 25 campos. Campos inline ficam lado a lado.</p>
            </div>
            <Button
              variant="secondary"
              size="sm"
              icon={Plus}
              onClick={addField}
              disabled={embed.fields.length >= 25}
            >
              Adicionar campo
            </Button>
          </div>

          {embed.fields.length === 0 ? (
            <div className="embed-fields-empty">
              <ImageIcon size={18} aria-hidden="true" />
              Nenhum campo adicionado. Use campos para destacar informações como data, local ou regras.
            </div>
          ) : (
            <div className="embed-fields-list">
              {embed.fields.map((field, index) => (
                <div key={index} className="embed-field-card">
                  <div className="embed-field-card-head">
                    <span className="embed-field-index">Campo {index + 1}</span>
                    <div className="embed-field-actions">
                      <IconButton
                        label="Mover para cima"
                        onClick={() => moveField(index, -1)}
                        disabled={index === 0}
                      >
                        <ArrowUp size={15} />
                      </IconButton>
                      <IconButton
                        label="Mover para baixo"
                        onClick={() => moveField(index, 1)}
                        disabled={index === embed.fields.length - 1}
                      >
                        <ArrowDown size={15} />
                      </IconButton>
                      <IconButton label="Remover campo" variant="danger" onClick={() => removeField(index)}>
                        <Trash2 size={15} />
                      </IconButton>
                    </div>
                  </div>
                  <div className="form-grid two">
                    <Field label="Nome do campo">
                      <TextInput
                        value={field.name}
                        onChange={(event) => updateField(index, { name: event.target.value })}
                        maxLength={256}
                        placeholder="Ex.: Data do evento"
                      />
                    </Field>
                    <Field label="Valor do campo">
                      <TextInput
                        value={field.value}
                        onChange={(event) => updateField(index, { value: event.target.value })}
                        maxLength={1024}
                        placeholder="Ex.: 25/12 às 20h"
                      />
                    </Field>
                  </div>
                  <Toggle
                    checked={field.inline}
                    onChange={(inline) => updateField(index, { inline })}
                    label="Exibir em linha"
                    description="Compartilha a linha com os próximos campos inline."
                  />
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <aside className="embed-editor-preview">
        <div className="preview-label">{previewLabel}</div>
        <div className="preview-stage">
          <div className="dc-channel-head">
            <span className="dc-channel-hash">#</span> pré-visualização
          </div>
          <div className="dc-message">
            <div className="dc-avatar" aria-hidden="true"><span>B</span></div>
            <div className="dc-message-main">
              <div className="dc-message-meta">
                <span className="dc-bot-name">BASIC</span>
                <span className="dc-bot-tag">APP</span>
                <span className="dc-message-time">Hoje às {new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}</span>
              </div>
              <EmbedPreview embed={embed} colorFallback={accentColor} />
            </div>
          </div>
        </div>
        <p className="preview-note">A aparência pode variar levemente conforme o tema e a plataforma do Discord.</p>
      </aside>
    </div>
  );
}
