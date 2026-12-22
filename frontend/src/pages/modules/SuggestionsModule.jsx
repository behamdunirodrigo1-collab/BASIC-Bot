import { Lightbulb, MessageSquare, RefreshCw, ThumbsDown, ThumbsUp } from 'lucide-react';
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
  Toggle,
} from '../../components/ui.jsx';
import { useGuild } from '../../contexts/GuildContext.jsx';
import { useResource } from '../../hooks/useResource.js';
import { formatDate, isValidHex } from '../../services/format.js';

const STATUS_META = {
  pending: { label: 'Pendente', tone: 'warning' },
  approved: { label: 'Aprovada', tone: 'success' },
  rejected: { label: 'Rejeitada', tone: 'danger' },
};

function SuggestionsHistory() {
  const { guildId, guild } = useGuild();
  const resource = useResource(`/servers/${guildId}/suggestions`);
  const items = resource.data?.suggestions || [];

  return (
    <Card>
      <CardHeader
        title="Histórico de sugestões"
        description="Últimas 100 sugestões enviadas com /sugerir. A aprovação e rejeição acontecem pelos botões no Discord."
        icon={Lightbulb}
        actions={(
          <Button variant="secondary" size="sm" icon={RefreshCw} onClick={resource.refresh} loading={resource.refreshing}>
            Atualizar
          </Button>
        )}
      />

      {resource.loading && !resource.data && <LoadingBlock label="Carregando sugestões..." />}
      {resource.error && !resource.data && <ErrorBlock message={resource.error} onRetry={resource.reload} />}

      {!resource.loading && !resource.error && items.length === 0 && (
        <EmptyState
          compact
          icon={Lightbulb}
          title="Nenhuma sugestão recebida"
          description="Quando um membro usar /sugerir, a sugestão aparecerá aqui e no canal configurado."
        />
      )}

      {items.length > 0 && (
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>#</th>
                <th>Sugestão</th>
                <th>Status</th>
                <th>Votos</th>
                <th>Enviada em</th>
              </tr>
            </thead>
            <tbody>
              {items.map((item) => {
                const status = STATUS_META[item.status] || { label: item.status, tone: 'neutral' };
                return (
                  <tr key={item.id}>
                    <td className="cell-muted">#{item.id}</td>
                    <td className="cell-content">
                      <p className="cell-main-text">{item.content}</p>
                      <small className="cell-subtext">Autor: {item.authorId}</small>
                    </td>
                    <td><Badge tone={status.tone} dot>{status.label}</Badge></td>
                    <td>
                      <span className="vote-pill vote-up"><ThumbsUp size={13} /> {item.upvotes}</span>
                      <span className="vote-pill vote-down"><ThumbsDown size={13} /> {item.downvotes}</span>
                    </td>
                    <td className="cell-muted">{formatDate(item.createdAt)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </Card>
  );
}

function SuggestionsForm({ m }) {
  const { guild, settings } = useGuild();
  const { config, updateConfig } = m;
  const color = isValidHex(config.color) ? config.color : settings.accentColor;

  const previewEmbed = {
    title: 'Sugestão',
    description: 'Adicionar um canal de eventos semanais para a comunidade participar de atividades em grupo.',
    color,
    fields: [
      { name: 'Status', value: 'Pendente', inline: true },
      { name: 'Votos', value: '👍 0 • 👎 0', inline: true },
      ...(config.anonymous ? [] : [{ name: 'Autor', value: '@MembroExemplo', inline: true }]),
    ],
    footer: `ID #123${guild?.name ? ` • ${guild.name}` : ''}`,
  };

  return (
    <>
      <div className="editor-layout">
        <div className="editor-main">
          <Card>
            <CardHeader
              title="Canais de sugestões"
              description="O canal principal recebe as sugestões; os canais extras são opcionais."
              icon={MessageSquare}
            />
            <ChannelSelect
              label="Canal de sugestões"
              value={config.channelId}
              onChange={(channelId) => updateConfig({ channelId })}
              required
              hint="As sugestões enviadas com /sugerir serão publicadas aqui."
            />
            <div className="form-grid two">
              <ChannelSelect
                label="Canal de aprovadas"
                value={config.approvedChannelId}
                onChange={(approvedChannelId) => updateConfig({ approvedChannelId })}
                allowNone
                noneLabel="Não republicar aprovações"
                hint="Opcional. Recebe uma cópia quando a equipe aprovar."
              />
              <ChannelSelect
                label="Canal de rejeitadas"
                value={config.rejectedChannelId}
                onChange={(rejectedChannelId) => updateConfig({ rejectedChannelId })}
                allowNone
                noneLabel="Não republicar rejeições"
                hint="Opcional. Recebe uma cópia quando a equipe rejeitar."
              />
            </div>
          </Card>

          <Card>
            <CardHeader title="Textos e votação" icon={Lightbulb} />
            <div className="form-grid two">
              <Field label="Mensagem de apresentação" hint="Texto acima do embed. Aceita {user}, {user.name} e {server}.">
                <TextInput
                  value={config.message || ''}
                  onChange={(event) => updateConfig({ message: event.target.value })}
                  maxLength={1000}
                  placeholder="Nova sugestão de {user}"
                />
              </Field>
              <Field label="Cor das sugestões pendentes">
                <ColorField
                  value={color}
                  onChange={(nextColor) => updateConfig({ color: nextColor })}
                />
              </Field>
            </div>
            <div className="form-grid two">
              <Field label="Texto do botão de apoio" hint="Acompanha o emoji 👍 (até 80 caracteres).">
                <TextInput
                  value={config.upLabel || ''}
                  onChange={(event) => updateConfig({ upLabel: event.target.value })}
                  maxLength={80}
                  placeholder="Apoiar"
                />
              </Field>
              <Field label="Texto do botão de não apoio" hint="Acompanha o emoji 👎 (até 80 caracteres).">
                <TextInput
                  value={config.downLabel || ''}
                  onChange={(event) => updateConfig({ downLabel: event.target.value })}
                  maxLength={80}
                  placeholder="Não apoio"
                />
              </Field>
            </div>

            <div className="form-stack">
              <Toggle
                checked={Boolean(config.anonymous)}
                onChange={(anonymous) => updateConfig({ anonymous })}
                label="Sugestões anônimas"
                description="Oculta o autor no embed da sugestão. O ID continua registrado no banco para moderação."
              />
              <Toggle
                checked={Boolean(config.staffReview)}
                onChange={(staffReview) => updateConfig({ staffReview })}
                label="Revisão pela equipe"
                description="Exibe os botões Aprovar e Rejeitar para membros com Gerenciar Servidor."
              />
            </div>
          </Card>
        </div>

        <aside className="editor-side">
          <div className="preview-panel">
            <div className="preview-label">Pré-visualização da sugestão</div>
            <div className="preview-stage">
              <div className="dc-channel-head">
                <span className="dc-channel-hash">#</span> sugestoes
              </div>
              <div className="dc-message">
                <div className="dc-avatar" aria-hidden="true"><span>B</span></div>
                <div className="dc-message-main">
                  <div className="dc-message-meta">
                    <span className="dc-bot-name">BASIC</span>
                    <span className="dc-bot-tag">APP</span>
                  </div>
                  {config.message && <p className="dc-message-content">{config.message.replace('{user}', '@MembroExemplo')}</p>}
                  <EmbedPreview embed={previewEmbed} />
                  <div className="preview-components-row">
                    <span className="preview-button is-success">👍 {config.upLabel || 'Apoiar'}</span>
                    <span className="preview-button is-danger">👎 {config.downLabel || 'Não apoio'}</span>
                    {config.staffReview && (
                      <>
                        <span className="preview-button is-secondary">Aprovar</span>
                        <span className="preview-button is-secondary">Rejeitar</span>
                      </>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>

          <Alert tone="info" title="Como os membros participam">
            Use <code>/sugerir</code> no Discord. Qualquer membro pode votar; aprovar ou rejeitar exige a permissão
            <strong> Gerenciar Servidor</strong>.
          </Alert>
        </aside>
      </div>

      <SuggestionsHistory />
    </>
  );
}

export default function SuggestionsModule() {
  const validate = ({ enabled, config }) => {
    if (enabled && !config.channelId) {
      return 'Selecione o canal de sugestões antes de ativar o módulo.';
    }
    return null;
  };

  return (
    <ModuleShell moduleKey="suggestions" validate={validate}>
      {(m) => <SuggestionsForm m={m} />}
    </ModuleShell>
  );
}
