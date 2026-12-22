import { Fragment } from 'react';
import { normalizeEmbed } from '../constants/community.js';

function renderInline(text, keyPrefix = 'i') {
  const value = String(text ?? '');
  if (!value) return null;

  const pattern = /(\*\*[\s\S]+?\*\*|__[\s\S]+?__|~~[\s\S]+?~~|\*[^*\n]+?\*|`[^`\n]+?`|<@!?\d+>|<@&\d+>|<#\d+>)/g;
  const parts = value.split(pattern).filter((part) => part !== '');

  return parts.map((part, index) => {
    const key = `${keyPrefix}-${index}`;
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return <strong key={key}>{renderInline(part.slice(2, -2), key)}</strong>;
    }
    if (part.startsWith('__') && part.endsWith('__') && part.length > 4) {
      return <u key={key}>{renderInline(part.slice(2, -2), key)}</u>;
    }
    if (part.startsWith('~~') && part.endsWith('~~') && part.length > 4) {
      return <s key={key}>{renderInline(part.slice(2, -2), key)}</s>;
    }
    if (part.startsWith('*') && part.endsWith('*') && part.length > 2) {
      return <em key={key}>{renderInline(part.slice(1, -1), key)}</em>;
    }
    if (part.startsWith('`') && part.endsWith('`') && part.length > 2) {
      return <code key={key} className="dc-inline-code">{part.slice(1, -1)}</code>;
    }
    if (/^<@!?\d+>$/.test(part)) {
      return <span key={key} className="dc-mention">@usuário</span>;
    }
    if (/^<@&\d+>$/.test(part)) {
      return <span key={key} className="dc-mention">@cargo</span>;
    }
    if (/^<#\d+>$/.test(part)) {
      return <span key={key} className="dc-mention">#canal</span>;
    }
    return <Fragment key={key}>{part}</Fragment>;
  });
}

export function DiscordMarkdown({ text, className = '' }) {
  const lines = String(text ?? '').split('\n');
  return (
    <div className={`dc-markdown ${className}`.trim()}>
      {lines.map((line, index) => (
        <Fragment key={index}>
          {line === '' ? <br /> : renderInline(line, `l${index}`)}
          {index < lines.length - 1 && line !== '' ? <br /> : null}
        </Fragment>
      ))}
    </div>
  );
}

function formatPreviewTime() {
  return new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
}

/**
 * Pré-visualização fiel de um embed no estilo do Discord (tema escuro).
 */
export default function EmbedPreview({ embed, colorFallback = '#5865F2', className = '' }) {
  const data = normalizeEmbed(embed);
  const color = data.color || colorFallback || '#5865F2';
  const fields = data.fields.filter((field) => field.name.trim() || field.value.trim());
  const hasBody = Boolean(data.title.trim() || data.description.trim());
  const hasEmbed = Boolean(
    hasBody
      || data.author.name.trim()
      || fields.length > 0
      || data.image.trim()
      || data.thumbnail.trim()
      || data.footer.trim(),
  );

  if (!hasEmbed) {
    return (
      <div className={`dc-embed dc-embed-empty ${className}`.trim()}>
        <span>O embed aparecerá aqui conforme você preencher os campos.</span>
      </div>
    );
  }

  return (
    <article
      className={`dc-embed ${className}`.trim()}
      style={{ borderLeftColor: color, '--embed-color': color }}
    >
      <div className={`dc-embed-body ${data.thumbnail.trim() ? 'has-thumbnail' : ''}`.trim()}>
        {data.thumbnail.trim() && (
          <img className="dc-thumbnail" src={data.thumbnail.trim()} alt="" loading="lazy" />
        )}

        {data.author.name.trim() && (
          <div className="dc-author">
            {data.author.iconUrl.trim() && (
              <img className="dc-author-icon" src={data.author.iconUrl.trim()} alt="" loading="lazy" />
            )}
            <span>{data.author.name.trim()}</span>
          </div>
        )}

        {data.title.trim() && <h3 className="dc-title">{renderInline(data.title.trim(), 'title')}</h3>}

        {data.description.trim() && (
          <DiscordMarkdown text={data.description} className="dc-description" />
        )}

        {fields.length > 0 && (
          <div className="dc-fields">
            {fields.map((field, index) => (
              <div key={index} className={`dc-field ${field.inline ? 'is-inline' : ''}`.trim()}>
                <div className="dc-field-name">{renderInline(field.name, `fn${index}`)}</div>
                <DiscordMarkdown text={field.value} className="dc-field-value" />
              </div>
            ))}
          </div>
        )}

        {data.image.trim() && (
          <img className="dc-image" src={data.image.trim()} alt="" loading="lazy" />
        )}
      </div>

      {(data.footer.trim() || true) && (
        <footer className="dc-footer">
          {data.footer.trim() && <span>{renderInline(data.footer, 'footer')}</span>}
          <span className="dc-footer-time">Hoje às {formatPreviewTime()}</span>
        </footer>
      )}
    </article>
  );
}

/**
 * Pré-visualização de mensagem completa (avatar do bot + embed).
 */
export function DiscordMessagePreview({ embed, content, botName = 'BASIC', colorFallback, className = '' }) {
  return (
    <div className={`dc-message ${className}`.trim()}>
      <div className="dc-avatar" aria-hidden="true">
        <span>B</span>
      </div>
      <div className="dc-message-main">
        <div className="dc-message-meta">
          <span className="dc-bot-name">{botName}</span>
          <span className="dc-bot-tag">APP</span>
          <span className="dc-message-time">Hoje às {formatPreviewTime()}</span>
        </div>
        {content && (
          <DiscordMarkdown text={content} className="dc-message-content" />
        )}
        {embed && <EmbedPreview embed={embed} colorFallback={colorFallback} />}
      </div>
    </div>
  );
}
