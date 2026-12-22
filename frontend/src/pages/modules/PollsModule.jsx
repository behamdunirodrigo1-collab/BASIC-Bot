import { BarChart3, Clock, Hash, RefreshCw } from 'lucide-react';
import ModuleShell from '../../components/ModuleShell.jsx';
import ChannelSelect from '../../components/ChannelSelect.jsx';
import EmbedPreview from '../../components/EmbedPreview.jsx';
import {
  Alert,
  Button,
  Card,
  CardHeader,
  EmptyState,
  ErrorBlock,
  LoadingBlock,
} from '../../components/ui.jsx';
import { useGuild } from '../../contexts/GuildContext.jsx';
import { useResource } from '../../hooks/useResource.js';
import { formatDate, formatNumber } from '../../services/format.js';

function PollsHistory() {
  const { guildId } = useGuild();
  const resource = useResource(`/servers/${guildId}/polls`);
  const polls = resource.data?.polls || [];

  return (
    <Card>
      <CardHeader
        title="Enquetes criadas"
        description="Acompanhe os votos das últimas 50 enquetes. Os membros votam diretamente no Discord."
        icon={BarChart3}
        actions={(
          <Button variant="secondary" size="sm" icon={RefreshCw} onClick={resource.refresh} loading={resource.refreshing}>
            Atualizar
          </Button>
        )}
      />

      {resource.loading && !resource.data && <LoadingBlock label="Carregando enquetes..." />}
      {resource.error && !resource.data && <ErrorBlock message={resource.error} onRetry={resource.reload} />}

      {!resource.loading && !resource.error && polls.length === 0 && (
        <EmptyState
          compact
          icon={BarChart3}
          title="Nenhuma enquete criada"
          description="Use /enquete no Discord para publicar a primeira enquete no canal padrão ou em um canal específico."
        />
      )}

      {polls.length > 0 && (
        <div className="polls-history-grid">
          {polls.map((poll) => (
            <article key={poll.id} className="poll-history-card">
              <header className="poll-history-head">
                <div>
                  <h3>{poll.question}</h3>
                  <small>
                    Enquete #{poll.id} • {formatDate(poll.createdAt)}
                  </small>
                </div>
                <span className="poll-total">{formatNumber(poll.totalVotes)} voto(s)</span>
              </header>

              <div className="poll-options-results">
                {poll.options.map((option, index) => {
                  const percent = poll.totalVotes > 0 ? Math.round((option.votes / poll.totalVotes) * 100) : 0;
                  return (
                    <div key={option.id} className="poll-result-row">
                      <div className="poll-result-label">
                        <span>
                          <span className="poll-result-emoji">{option.emoji || `${index + 1}.`}</span>
                          {option.label}
                        </span>
                        <strong>{percent}% <small>({option.votes})</small></strong>
                      </div>
                      <div className="poll-result-bar" role="presentation">
                        <span style={{ width: `${percent}%` }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            </article>
          ))}
        </div>
      )}
    </Card>
  );
}

function PollsForm({ m }) {
  const { guild, settings } = useGuild();
  const { config, updateConfig } = m;
  const accent = settings.accentColor || '#5865F2';

  const previewEmbed = {
    title: '📊 Qual o melhor horário para os eventos?',
    description: '1️⃣ **Sábado à tarde** — 4 voto(s)\n2️⃣ **Sábado à noite** — 7 voto(s)\n3️⃣ **Domingo à tarde** — 2 voto(s)',
    color: accent,
    footer: 'Total: 13 voto(s) • Enquete #123',
  };

  return (
    <>
      <div className="editor-layout">
        <div className="editor-main">
          <Card>
            <CardHeader
              title="Canal padrão das enquetes"
              description="Usado quando o comando /enquete é executado sem informar um canal."
              icon={Hash}
            />
            <ChannelSelect
              label="Canal padrão"
              value={config.channelId}
              onChange={(channelId) => updateConfig({ channelId })}
              required
              hint="O criador da enquete ainda pode escolher outro canal no próprio comando."
            />
          </Card>

          <Card>
            <CardHeader title="Como criar enquetes" icon={BarChart3} />
            <div className="command-example">
              <code>/enquete pergunta: Qual o melhor horário para os eventos? opcoes: Sábado à tarde, Sábado à noite, Domingo à tarde</code>
            </div>
            <ul className="info-bullets">
              <li>A enquete aceita de <strong>2 a 10 opções</strong>, separadas por vírgula.</li>
              <li>Com até 5 opções, o bot cria botões; com mais opções, cria um menu de seleção.</li>
              <li>Cada membro pode votar em uma opção e alterar ou remover o voto clicando novamente.</li>
              <li>Os resultados são atualizados na hora no embed do Discord.</li>
            </ul>
          </Card>

          <Alert tone="info" title="Dica">
            Enquetes não têm prazo automático: elas continuam abertas até a mensagem ser apagada. Use canais específicos
            de votação para manter o servidor organizado.
          </Alert>
        </div>

        <aside className="editor-side">
          <div className="preview-panel">
            <div className="preview-label">Pré-visualização da enquete</div>
            <div className="preview-stage">
              <div className="dc-channel-head">
                <span className="dc-channel-hash">#</span> enquetes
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
                    <span className="preview-button is-secondary">Sábado à tarde</span>
                    <span className="preview-button is-secondary">Sábado à noite</span>
                    <span className="preview-button is-secondary">Domingo à tarde</span>
                  </div>
                </div>
              </div>
            </div>
            <p className="preview-note">A cor do embed acompanha a cor de destaque configurada para o servidor.</p>
          </div>

          <Card className="mini-tip-card">
            <div className="mini-tip">
              <Clock size={18} aria-hidden="true" />
              <p>A enquete é publicada na hora e os votos contam assim que os membros clicam.</p>
            </div>
          </Card>
        </aside>
      </div>

      <PollsHistory />
    </>
  );
}

export default function PollsModule() {
  const validate = ({ enabled, config }) => {
    if (enabled && !config.channelId) {
      return 'Selecione o canal padrão das enquetes antes de ativar o módulo.';
    }
    return null;
  };

  return (
    <ModuleShell moduleKey="polls" validate={validate}>
      {(m) => <PollsForm m={m} />}
    </ModuleShell>
  );
}
