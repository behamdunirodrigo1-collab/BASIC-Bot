import { CheckCircle2, Inbox, MessageSquare, RefreshCw } from 'lucide-react';
import ModuleShell from '../../components/ModuleShell.jsx';
import ChannelSelect from '../../components/ChannelSelect.jsx';
import EmbedPreview from '../../components/EmbedPreview.jsx';
import {
  Alert,
  Badge,
  Button,
  Card,
  CardHeader,
  ColorField,
  EmptyState,
  ErrorBlock,
  Field,
  LoadingBlock,
  TextInput,
} from '../../components/ui.jsx';
import { useGuild } from '../../contexts/GuildContext.jsx';
import { useResource } from '../../hooks/useResource.js';
import { formatDate, isValidHex } from '../../services/format.js';

function FeedbackHistory() {
  const { guildId } = useGuild();
  const resource = useResource(`/servers/${guildId}/feedback`);
  const items = resource.data?.feedback || [];

  return (
    <Card>
      <CardHeader
        title="Feedbacks recebidos"
        description="Últimos 100 feedbacks. A equipe marca como resolvido pelo botão no Discord."
        icon={Inbox}
        actions={(
          <Button variant="secondary" size="sm" icon={RefreshCw} onClick={resource.refresh} loading={resource.refreshing}>
            Atualizar
          </Button>
        )}
      />

      {resource.loading && !resource.data && <LoadingBlock label="Carregando feedbacks..." />}
      {resource.error && !resource.data && <ErrorBlock message={resource.error} onRetry={resource.reload} />}

      {!resource.loading && !resource.error && items.length === 0 && (
        <EmptyState
          compact
          icon={MessageSquare}
          title="Nenhum feedback recebido"
          description="Quando um membro usar /feedback, a mensagem aparecerá aqui e no canal configurado."
        />
      )}

      {items.length > 0 && (
        <div className="feedback-list">
          {items.map((item) => {
            const resolved = item.status === 'resolved';
            return (
              <article key={item.id} className={`feedback-item ${resolved ? 'is-resolved' : ''}`.trim()}>
                <div className="feedback-item-head">
                  <div className="feedback-item-meta">
                    <strong>Feedback #{item.id}</strong>
                    <span>Autor: {item.authorId}</span>
                    <span>{formatDate(item.createdAt)}</span>
                  </div>
                  <Badge tone={resolved ? 'success' : 'warning'} dot>
                    {resolved ? 'Resolvido' : 'Aberto'}
                  </Badge>
                </div>
                <p className="feedback-item-content">{item.content}</p>
                {resolved && item.resolvedBy && (
                  <small className="feedback-resolved-by">
                    <CheckCircle2 size={14} /> Resolvido por {item.resolvedBy}
                  </small>
                )}
              </article>
            );
          })}
        </div>
      )}
    </Card>
  );
}

function FeedbackForm({ m }) {
  const { guild, settings } = useGuild();
  const { config, updateConfig } = m;
  const color = isValidHex(config.color) ? config.color : settings.accentColor;

  const previewEmbed = {
    title: config.title || 'Feedback recebido',
    description: 'Gostaria de sugerir mais canais de voz para jogos cooperativos. O servidor está excelente!',
    color,
    fields: [
      { name: 'Autor', value: '@MembroExemplo', inline: true },
      { name: 'Status', value: 'Aberto', inline: true },
    ],
    footer: `ID #123${guild?.name ? ` • ${guild.name}` : ''}`,
  };

  return (
    <>
      <div className="editor-layout">
        <div className="editor-main">
          <Card>
            <CardHeader
              title="Canal e mensagem de confirmação"
              description="Os feedbacks são enviados de forma privada pelo comando /feedback e publicados no canal da equipe."
              icon={MessageSquare}
            />
            <ChannelSelect
              label="Canal de feedback"
              value={config.channelId}
              onChange={(channelId) => updateConfig({ channelId })}
              required
              hint="Recomendamos um canal visível apenas para a equipe."
            />
            <Field
              label="Mensagem de confirmação"
              hint="Resposta privada exibida para quem enviou o feedback. Aceita até 1000 caracteres."
            >
              <TextInput
                value={config.message || ''}
                onChange={(event) => updateConfig({ message: event.target.value })}
                maxLength={1000}
                placeholder="Obrigado por enviar seu feedback!"
              />
            </Field>
          </Card>

          <Card>
            <CardHeader title="Aparência do card" icon={MessageSquare} />
            <div className="form-grid two">
              <Field label="Título do embed" hint="Até 256 caracteres.">
                <TextInput
                  value={config.title || ''}
                  onChange={(event) => updateConfig({ title: event.target.value })}
                  maxLength={256}
                  placeholder="Feedback recebido"
                />
              </Field>
              <Field label="Cor do embed">
                <ColorField value={color} onChange={(nextColor) => updateConfig({ color: nextColor })} />
              </Field>
            </div>
          </Card>

          <Alert tone="info" title="Como funciona">
            O membro executa <code>/feedback mensagem: ...</code>. O bot publica o embed no canal configurado com o botão
            <strong> Marcar como resolvido</strong>, visível apenas para quem tem Gerenciar Servidor. Ao resolver, o embed
            fica verde e registra quem resolveu.
          </Alert>
        </div>

        <aside className="editor-side">
          <div className="preview-panel">
            <div className="preview-label">Pré-visualização do feedback</div>
            <div className="preview-stage">
              <div className="dc-channel-head">
                <span className="dc-channel-hash">#</span> feedback-equipe
              </div>
              <div className="dc-message">
                <div className="dc-avatar" aria-hidden="true"><span>B</span></div>
                <div className="dc-message-main">
                  <div className="dc-message-meta">
                    <span className="dc-bot-name">BASIC</span>
                    <span className="dc-bot-tag">APP</span>
                  </div>
                  <EmbedPreview embed={previewEmbed} />
                  <div className="preview-components-row">
                    <span className="preview-button is-success">✅ Marcar como resolvido</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </aside>
      </div>

      <FeedbackHistory />
    </>
  );
}

export default function FeedbackModule() {
  const validate = ({ enabled, config }) => {
    if (enabled && !config.channelId) {
      return 'Selecione o canal de feedback antes de ativar o módulo.';
    }
    return null;
  };

  return (
    <ModuleShell moduleKey="feedback" validate={validate}>
      {(m) => <FeedbackForm m={m} />}
    </ModuleShell>
  );
}
