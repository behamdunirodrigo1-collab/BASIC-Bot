import { useMemo } from 'react';
import { Image as ImageIcon, MessageSquareText, Palette, Variable } from 'lucide-react';
import ModuleShell from '../../components/ModuleShell.jsx';
import ChannelSelect from '../../components/ChannelSelect.jsx';
import EmbedPreview, { DiscordMessagePreview } from '../../components/EmbedPreview.jsx';
import {
  Alert,
  Card,
  CardHeader,
  ColorField,
  Field,
  Textarea,
  TextInput,
  Toggle,
} from '../../components/ui.jsx';
import { useGuild } from '../../contexts/GuildContext.jsx';
import {
  SUPPORTED_VARIABLES,
  isValidHex,
  renderPreviewVariables,
} from '../../services/format.js';

function GreetingForm({ m, moduleKey }) {
  const { guild, settings } = useGuild();
  const { config, updateConfig } = m;
  const isWelcome = moduleKey === 'welcome';

  const sampleUser = useMemo(() => ({
    id: '123456789012345678',
    username: isWelcome ? 'NovoMembro' : 'MembroAntigo',
    tag: isWelcome ? 'novomembro' : 'membroantigo',
    avatarUrl: 'https://cdn.discordapp.com/embed/avatars/2.png',
  }), [isWelcome]);

  const preview = useMemo(() => {
    const render = (value) => renderPreviewVariables(value, { guild, sampleUser });
    const message = render(config.message);
    const accent = isValidHex(settings.accentColor) ? settings.accentColor : '#5865F2';

    if (!config.embed) {
      return { embed: null, content: message };
    }

    const image = render(config.image || '');
    const thumbnail = render(config.thumbnail || '');
    return {
      content: '',
      embed: {
        title: render(config.title || ''),
        description: message,
        color: config.color || accent,
        image: /^https?:\/\//i.test(image) ? image : '',
        thumbnail: /^https?:\/\//i.test(thumbnail) ? thumbnail : '',
        footer: render(config.footer || ''),
        author: { name: '', iconUrl: '' },
        fields: [],
      },
    };
  }, [config, guild, sampleUser, settings.accentColor]);

  const appendVariable = (token) => {
    updateConfig({ message: `${config.message || ''}${config.message ? ' ' : ''}${token}` });
  };

  return (
    <div className="editor-layout">
      <div className="editor-main">
        <Card>
          <CardHeader
            title="Canal e mensagem"
            description={isWelcome ? 'Onde e como os novos membros serão recebidos.' : 'Onde e como os membros que saírem serão lembrados.'}
            icon={MessageSquareText}
          />
          <ChannelSelect
            label="Canal de envio"
            value={config.channelId}
            onChange={(channelId) => updateConfig({ channelId })}
            required
            hint="Apenas canais de texto e anúncios podem ser selecionados."
          />
          <Field
            label="Mensagem"
            hint={`${(config.message || '').length}/2000 caracteres • aceita Markdown e variáveis`}
          >
            <Textarea
              rows={4}
              value={config.message || ''}
              onChange={(event) => updateConfig({ message: event.target.value })}
              maxLength={2000}
              placeholder={isWelcome ? 'Olá {user}, seja bem-vindo(a)!' : 'Até logo, {user.name}!'}
            />
          </Field>
          <div className="variable-chips">
            {SUPPORTED_VARIABLES.slice(0, 8).map((variable) => (
              <button
                key={variable.token}
                type="button"
                className="variable-chip"
                onClick={() => appendVariable(variable.token)}
                title={`${variable.description} — clique para adicionar à mensagem`}
              >
                {variable.token}
              </button>
            ))}
          </div>
        </Card>

        <Card>
          <CardHeader title="Formato da mensagem" icon={Palette} />
          <Toggle
            checked={Boolean(config.embed)}
            onChange={(embed) => updateConfig({ embed })}
            label="Enviar como embed"
            description="Exibe a mensagem dentro de um cartão com título, cor, imagem e rodapé."
          />

          {!config.embed && (
            <Alert tone="info">
              Com o embed desativado, apenas o texto da mensagem será enviado. As opções de aparência ficam ocultas.
            </Alert>
          )}

          {config.embed && (
            <div className="form-stack">
              <div className="form-grid two">
                <Field label="Título do embed" hint="Aceita variáveis • até 256 caracteres">
                  <TextInput
                    value={config.title || ''}
                    onChange={(event) => updateConfig({ title: event.target.value })}
                    maxLength={256}
                    placeholder={isWelcome ? 'Bem-vindo(a)!' : 'Até logo!'}
                  />
                </Field>
                <Field label="Cor do embed" hint="Se ficar inválida, o bot usa a cor do servidor.">
                  <ColorField
                    value={isValidHex(config.color) ? config.color : '#5865F2'}
                    onChange={(color) => updateConfig({ color })}
                  />
                </Field>
              </div>

              <div className="form-grid two">
                <Field label="URL da imagem" hint="Aceita URL http(s) ou variável, como {user.avatar}">
                  <TextInput
                    value={config.image || ''}
                    onChange={(event) => updateConfig({ image: event.target.value })}
                    maxLength={500}
                    placeholder="https://... (opcional)"
                  />
                </Field>
                <Field label="URL da miniatura" hint="Imagem pequena no canto do embed.">
                  <TextInput
                    value={config.thumbnail || ''}
                    onChange={(event) => updateConfig({ thumbnail: event.target.value })}
                    maxLength={500}
                    placeholder="{user.avatar}"
                  />
                </Field>
              </div>

              <Field label="Rodapé" hint="Aceita variáveis • até 2048 caracteres">
                <TextInput
                  value={config.footer || ''}
                  onChange={(event) => updateConfig({ footer: event.target.value })}
                  maxLength={2048}
                  placeholder="{server} • {memberCount} membros"
                />
              </Field>
            </div>
          )}
        </Card>

        <Card>
          <CardHeader
            title="Variáveis disponíveis"
            description="Substituídas automaticamente pelos dados reais quando o evento acontecer."
            icon={Variable}
          />
          <div className="variable-list">
            {SUPPORTED_VARIABLES.map((variable) => (
              <div key={variable.token} className="variable-row">
                <code>{variable.token}</code>
                <span>{variable.description}</span>
              </div>
            ))}
          </div>
        </Card>
      </div>

      <aside className="editor-side">
        <div className="preview-panel">
          <div className="preview-label">Pré-visualização</div>
          <div className="preview-stage">
            <div className="dc-channel-head">
              <span className="dc-channel-hash">#</span> {isWelcome ? 'boas-vindas' : 'despedida'}
            </div>
            <DiscordMessagePreview
              content={preview.content}
              embed={preview.embed}
              colorFallback={settings.accentColor}
            />
          </div>
          <p className="preview-note">
            Exemplo com dados fictícios. As variáveis são substituídas no momento do envio.
          </p>
        </div>
      </aside>
    </div>
  );
}

export default function GreetingModule({ moduleKey }) {
  const isWelcome = moduleKey === 'welcome';

  const validate = ({ enabled, config }) => {
    if (!config.message || !String(config.message).trim()) {
      return 'Escreva a mensagem que será enviada.';
    }
    if (enabled && !config.channelId) {
      return 'Selecione o canal de envio antes de ativar o módulo.';
    }
    if (!isValidHex(config.color) && config.embed) {
      return 'Informe uma cor hexadecimal válida para o embed.';
    }
    return null;
  };

  return (
    <ModuleShell moduleKey={moduleKey} validate={validate}>
      {(m) => <GreetingForm m={m} moduleKey={moduleKey} />}
    </ModuleShell>
  );
}

export function EmbedNotice() {
  return (
    <div className="embed-notice">
      <ImageIcon size={18} />
      <EmbedPreview embed={{ color: '#5865F2' }} />
    </div>
  );
}
