import { Activity, RefreshCw, ScrollText, Settings, ShieldCheck, Users } from 'lucide-react';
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
  Toggle,
} from '../../components/ui.jsx';
import { useGuild } from '../../contexts/GuildContext.jsx';
import { useResource } from '../../hooks/useResource.js';
import { formatDate, timeAgo } from '../../services/format.js';

function LogsHistory() {
  const { guildId } = useGuild();
  const resource = useResource(`/servers/${guildId}/logs`);
  const logs = resource.data?.logs || [];

  return (
    <Card>
      <CardHeader
        title="Histórico administrativo"
        description="Últimas 100 alterações feitas pelo painel neste servidor. O histórico fica salvo mesmo com o módulo desativado."
        icon={ScrollText}
        actions={(
          <Button variant="secondary" size="sm" icon={RefreshCw} onClick={resource.refresh} loading={resource.refreshing}>
            Atualizar
          </Button>
        )}
      />

      {resource.loading && !resource.data && <LoadingBlock label="Carregando registros..." />}
      {resource.error && !resource.data && <ErrorBlock message={resource.error} onRetry={resource.reload} />}

      {!resource.loading && !resource.error && logs.length === 0 && (
        <EmptyState
          compact
          icon={Activity}
          title="Nenhum registro ainda"
          description="Ative um módulo, altere uma configuração ou publique um anúncio para ver as ações aparecerem aqui."
        />
      )}

      {logs.length > 0 && (
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Ação</th>
                <th>Administrador</th>
                <th>Quando</th>
              </tr>
            </thead>
            <tbody>
              {logs.map((log) => (
                <tr key={log.id}>
                  <td className="cell-content">
                    <p className="cell-main-text">{log.action}</p>
                    {log.details && <small className="cell-subtext">{log.details}</small>}
                  </td>
                  <td>
                    <p className="cell-main-text">{log.username}</p>
                    <small className="cell-subtext">ID {log.userId}</small>
                  </td>
                  <td className="cell-muted" title={formatDate(log.createdAt)}>
                    {timeAgo(log.createdAt)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Card>
  );
}

function LogsForm({ m }) {
  const { guild, settings } = useGuild();
  const { config, updateConfig } = m;
  const accent = settings.accentColor || '#5865F2';
  const nothingSelected = !config.settings && !config.members;

  const previewEmbed = {
    title: 'Alteração administrativa',
    description: 'Módulo atualizado: Boas-vindas',
    color: accent,
    fields: [
      { name: 'Administrador', value: '<@000000000000000000> (`admin`)', inline: true },
      { name: 'Detalhes', value: 'Sistema ativado.', inline: false },
    ],
    footer: 'BASIC • Registros',
  };

  return (
    <>
      <div className="editor-layout">
        <div className="editor-main">
          <Card>
            <CardHeader
              title="Canal de registros"
              description="Canal onde o bot publica os registros em embed. Recomendamos um canal privado para a equipe."
              icon={ScrollText}
            />
            <ChannelSelect
              label="Canal de registros"
              value={config.channelId}
              onChange={(channelId) => updateConfig({ channelId })}
              required
              hint="Apenas canais de texto e anúncios podem ser selecionados."
            />
            {!m.enabled && (
              <Alert tone="info" title="Módulo desativado">
                Nada será enviado ao Discord enquanto o módulo estiver desativado. O histórico desta página continua
                sendo registrado normalmente.
              </Alert>
            )}
          </Card>

          <Card>
            <CardHeader
              title="O que registrar"
              description="Escolha quais eventos serão enviados ao canal quando o módulo estiver ativo."
              icon={Settings}
            />
            <div className="form-stack">
              <Toggle
                checked={Boolean(config.settings)}
                onChange={(settingsFlag) => updateConfig({ settings: settingsFlag })}
                label="Alterações administrativas"
                description="Módulos, configurações gerais, painéis de cargos, mensagens automáticas e anúncios feitos pelo painel."
              />
              <Toggle
                checked={Boolean(config.members)}
                onChange={(members) => updateConfig({ members })}
                label="Entradas e saídas de membros"
                description="Avisa no canal quando um membro entra ou sai do servidor. Bots não são registrados."
              />
            </div>

            {m.enabled && nothingSelected && (
              <Alert tone="warning" title="Nenhum evento selecionado">
                O módulo está ativado, mas nenhum tipo de registro está marcado. Selecione ao menos uma opção acima e
                salve para que o canal receba registros.
              </Alert>
            )}
          </Card>
        </div>

        <aside className="editor-side">
          <div className="preview-panel">
            <div className="preview-label">Pré-visualização do registro</div>
            <div className="preview-stage">
              <div className="dc-channel-head">
                <span className="dc-channel-hash">#</span> registros
              </div>
              <div className="dc-message">
                <div className="dc-avatar" aria-hidden="true"><span>B</span></div>
                <div className="dc-message-main">
                  <div className="dc-message-meta">
                    <span className="dc-bot-name">BASIC</span>
                    <span className="dc-bot-tag">APP</span>
                  </div>
                  <EmbedPreview embed={previewEmbed} colorFallback={accent} />
                </div>
              </div>
            </div>
            <p className="preview-note">
              Exemplo de registro de alteração administrativa enviado em {guild?.name || 'seu servidor'}.
            </p>
          </div>

          <Card className="mini-tip-card">
            <div className="mini-tip">
              <ShieldCheck size={18} aria-hidden="true" />
              <p>
                O bot precisa das permissões <strong>Ver canal</strong>, <strong>Enviar mensagens</strong> e{' '}
                <strong>Inserir links</strong> no canal escolhido para entregar os registros.
              </p>
            </div>
          </Card>

          <Card className="mini-tip-card">
            <div className="mini-tip">
              <Users size={18} aria-hidden="true" />
              <p>
                O histórico administrativo abaixo é a fonte oficial dos registros e inclui também ações feitas por
                comandos do Discord.
              </p>
            </div>
          </Card>
        </aside>
      </div>

      <LogsHistory />
    </>
  );
}

export default function LogsModule() {
  const validate = ({ enabled, config }) => {
    if (enabled && !config.channelId) {
      return 'Selecione o canal de registros antes de ativar o módulo.';
    }
    if (enabled && !config.settings && !config.members) {
      return 'Ative pelo menos um tipo de registro (alterações administrativas ou membros) antes de ativar o módulo.';
    }
    return null;
  };

  return (
    <ModuleShell moduleKey="logs" validate={validate}>
      {(m) => <LogsForm m={m} />}
    </ModuleShell>
  );
}
