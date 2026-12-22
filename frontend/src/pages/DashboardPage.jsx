import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  BarChart3,
  ChevronRight,
  Clock,
  LayoutDashboard,
  Lightbulb,
  Lock,
  MessageSquare,
  MousePointerClick,
  RefreshCw,
  ScrollText,
  Settings,
  Sparkles,
  Users,
  Wifi,
  WifiOff,
} from 'lucide-react';
import { useGuild } from '../contexts/GuildContext.jsx';
import { useToast } from '../contexts/ToastContext.jsx';
import { Icon } from '../constants/icons.jsx';
import { apiGet } from '../services/api.js';
import { formatNumber, formatUptime, timeAgo } from '../services/format.js';
import { Badge, Button, Card, CardHeader, EmptyState, ErrorBlock, LoadingBlock } from '../components/ui.jsx';
import { PageHeader } from '../components/Layout.jsx';

const STAT_ICONS = [
  { key: 'members', label: 'Membros', icon: Users, tone: 'blue', format: (s) => formatNumber(s.members) },
  { key: 'modules', label: 'Módulos ativos', icon: LayoutDashboard, tone: 'violet', format: (s) => `${s.enabledModules}/${s.totalModules}` },
  { key: 'suggestions', label: 'Sugestões', icon: Lightbulb, tone: 'amber', format: (s) => formatNumber(s.suggestions) },
  { key: 'polls', label: 'Enquetes', icon: BarChart3, tone: 'green', format: (s) => formatNumber(s.polls) },
  { key: 'feedback', label: 'Feedback aberto', icon: MessageSquare, tone: 'pink', format: (s) => formatNumber(s.feedback) },
  { key: 'rolePanels', label: 'Painéis de cargos', icon: MousePointerClick, tone: 'cyan', format: (s) => formatNumber(s.rolePanels) },
];

export default function DashboardPage() {
  const { guildId, guild } = useGuild();
  const toast = useToast();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);

  const load = useCallback(async (silent = false) => {
    if (silent) setRefreshing(true);
    else setLoading(true);
    setError(null);
    try {
      const overview = await apiGet(`/servers/${guildId}/overview`);
      setData(overview);
      if (silent) toast.success('Dados atualizados.');
    } catch (loadError) {
      setError(loadError.message || 'Não foi possível carregar a visão geral.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [guildId, toast]);

  useEffect(() => {
    load(false);
  }, [load]);

  if (loading && !data) {
    return (
      <div className="page">
        <LoadingBlock label="Carregando visão geral do servidor..." />
      </div>
    );
  }

  if (error && !data) {
    return (
      <div className="page">
        <ErrorBlock message={error} onRetry={() => load(false)} />
      </div>
    );
  }

  const stats = data.stats;
  const bot = data.bot;
  const base = `/app/${guildId}`;

  return (
    <div className="page">
      <PageHeader
        eyebrow="Visão geral"
        title={guild?.name || 'Painel do servidor'}
        description="Acompanhe o status do bot, os módulos ativos e as últimas alterações administrativas."
        actions={(
          <>
            {guild?.planName && (
              <Badge tone="neutral" className={`badge-plan badge-plan-${guild.plan}`}>
                Plano {guild.planName}
              </Badge>
            )}
            <Button variant="secondary" icon={RefreshCw} onClick={() => load(true)} loading={refreshing}>
              Atualizar
            </Button>
            <Link to={`${base}/settings`} className="btn btn-primary btn-md">
              <Settings size={16} aria-hidden="true" />
              <span>Configurações</span>
            </Link>
          </>
        )}
      />

      {error && <div className="alert alert-warning" role="status">{error}</div>}

      <div className="stats-grid">
        {STAT_ICONS.map((item) => (
          <div key={item.key} className="stat-card">
            <span className={`stat-icon stat-icon-${item.tone}`}>
              <item.icon size={20} aria-hidden="true" />
            </span>
            <div className="stat-copy">
              <span className="stat-label">{item.label}</span>
              <strong className="stat-value">{item.format(stats)}</strong>
            </div>
          </div>
        ))}
      </div>

      <div className="dashboard-grid">
        <div className="dashboard-main">
          <Card>
            <CardHeader
              title="Módulos do servidor"
              description="Ative, desative e configure cada recurso individualmente."
              icon={Sparkles}
            />
            <div className="dash-modules-grid">
              {data.modules.map((module) => {
                const locked = module.available === false;
                return (
                  <Link
                    key={module.key}
                    to={`${base}/modules/${module.key}`}
                    className={`dash-module-row ${locked ? 'is-locked' : ''}`.trim()}
                    title={locked ? `Disponível em um plano superior ao ${guild?.planName || 'atual'}` : undefined}
                  >
                    <span className="dash-module-icon">
                      <Icon name={module.icon} size={17} />
                    </span>
                    <span className="dash-module-copy">
                      <strong>{module.name}</strong>
                      <small>{module.category}</small>
                    </span>
                    {locked ? (
                      <Badge tone="warning"><Lock size={11} aria-hidden="true" /> Bloqueado</Badge>
                    ) : (
                      <Badge tone={module.enabled ? 'success' : 'neutral'} dot>
                        {module.enabled ? 'Ativo' : 'Inativo'}
                      </Badge>
                    )}
                    <ChevronRight size={16} className="dash-module-arrow" aria-hidden="true" />
                  </Link>
                );
              })}
            </div>
          </Card>

          <Card>
            <CardHeader
              title="Atividade recente"
              description="Últimas alterações administrativas feitas pelo painel."
              icon={ScrollText}
              actions={(
                <Link to={`${base}/modules/logs`} className="link-btn">
                  Ver registros <ChevronRight size={14} />
                </Link>
              )}
            />
            {data.logs.length === 0 ? (
              <EmptyState
                compact
                icon={Activity}
                title="Nenhuma atividade ainda"
                description="As alterações feitas no painel aparecerão aqui."
              />
            ) : (
              <ul className="activity-list">
                {data.logs.map((log) => (
                  <li key={log.id} className="activity-item">
                    <span className="activity-dot" aria-hidden="true" />
                    <div className="activity-copy">
                      <strong>{log.action}</strong>
                      {log.details && <p>{log.details}</p>}
                      <small>{log.username} • {timeAgo(log.createdAt)}</small>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>

        <aside className="dashboard-side">
          <Card>
            <CardHeader title="Status do bot" icon={Activity} />
            <div className={`bot-status-hero ${bot.online ? 'is-online' : 'is-offline'}`.trim()}>
              <span className="bot-status-icon">
                {bot.online ? <Wifi size={22} aria-hidden="true" /> : <WifiOff size={22} aria-hidden="true" />}
              </span>
              <div>
                <strong>{bot.online ? 'BASIC online' : 'BASIC offline'}</strong>
                <small>
                  {bot.online
                    ? `Último sinal ${timeAgo(bot.lastHeartbeat)}`
                    : 'Inicie o bot para aplicar e executar os módulos.'}
                </small>
              </div>
            </div>

            <dl className="bot-metrics">
              <div>
                <dt>Ping</dt>
                <dd>{bot.online ? `${bot.ping} ms` : '—'}</dd>
              </div>
              <div>
                <dt>Uptime</dt>
                <dd>{bot.online ? formatUptime(bot.uptime) : '—'}</dd>
              </div>
              <div>
                <dt>Servidores</dt>
                <dd>{formatNumber(bot.guilds)}</dd>
              </div>
              <div>
                <dt>Último sinal</dt>
                <dd>{timeAgo(bot.lastHeartbeat)}</dd>
              </div>
            </dl>

            {!bot.online && (
              <p className="bot-status-note">
                Verifique se o processo do bot está em execução e se o token no <code>.env</code> é válido.
              </p>
            )}
          </Card>

          <Card>
            <CardHeader title="Atalhos" icon={Settings} />
            <div className="quick-links">
              <Link to={`${base}/modules/announcements`} className="quick-link">
                <span><MessageSquare size={16} /> Publicar anúncio</span>
                <ChevronRight size={15} />
              </Link>
              <Link to={`${base}/modules/welcome`} className="quick-link">
                <span><Sparkles size={16} /> Editar boas-vindas</span>
                <ChevronRight size={15} />
              </Link>
              <Link to={`${base}/modules/roles`} className="quick-link">
                <span><MousePointerClick size={16} /> Criar painel de cargos</span>
                <ChevronRight size={15} />
              </Link>
              <Link to={`${base}/settings`} className="quick-link">
                <span><Clock size={16} /> Cor de destaque do servidor</span>
                <ChevronRight size={15} />
              </Link>
            </div>
          </Card>
        </aside>
      </div>
    </div>
  );
}
