import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Check, KeyRound, LogOut, MousePointerClick, RefreshCw, SearchX, Server, Sparkles, Users } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext.jsx';
import { useToast } from '../contexts/ToastContext.jsx';
import { LogoMark } from '../constants/icons.jsx';
import { apiGet } from '../services/api.js';
import { formatNumber, guildIconUrl, userAvatarUrl } from '../services/format.js';
import { Badge, Button, EmptyState, ErrorBlock, LoadingBlock } from '../components/ui.jsx';

export default function ServersPage() {
  const {
    user,
    isOwner,
    servers,
    serversLoading,
    serversError,
    selectedGuildId,
    selectGuild,
    loadServers,
    logout,
  } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();
  const [health, setHealth] = useState(null);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    let cancelled = false;
    apiGet('/health')
      .then((data) => {
        if (!cancelled) setHealth(data);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      const list = await loadServers();
      toast.success(list.length > 0 ? 'Lista de servidores atualizada.' : 'Nenhum servidor disponível para gerenciar.');
    } catch (error) {
      toast.error(error.message || 'Não foi possível atualizar a lista.');
    } finally {
      setRefreshing(false);
    }
  };

  const openGuild = (server) => {
    selectGuild(server.id);
    navigate(`/app/${server.id}/dashboard`);
  };

  const handleLogout = async () => {
    await logout();
    navigate('/login', { replace: true });
  };

  const avatar = userAvatarUrl(user, 64);
  const displayName = user?.globalName || user?.username || 'Usuário';
  const inviteUrl = health?.inviteUrl;

  return (
    <div className="servers-page">
      <header className="servers-topbar">
        <div className="brand-link static">
          <LogoMark size={36} />
          <span className="brand-text">
            <strong>BASIC</strong>
            <small>Painel administrativo</small>
          </span>
        </div>
        <div className="servers-user">
          <div className="user-chip">
            {avatar ? <img src={avatar} alt="" /> : <span>{displayName.slice(0, 1).toUpperCase()}</span>}
            <div className="user-chip-copy">
              <strong>{displayName}</strong>
              <small>{user?.username ? `@${user.username}` : ''}</small>
            </div>
          </div>
          <Button variant="secondary" size="sm" icon={LogOut} onClick={handleLogout}>
            Sair
          </Button>
        </div>
      </header>

      <main className="servers-main">
        <div className="servers-heading">
          <div>
            <div className="page-eyebrow">Seus servidores</div>
            <h1 className="page-title">Escolha um servidor para gerenciar</h1>
            <p className="page-description">
              Aparecem aqui apenas os servidores em que você pode administrar e onde o BASIC está presente.
            </p>
          </div>
          <div className="servers-heading-actions">
            {isOwner && (
              <Link to="/admin/keys" className="btn btn-secondary btn-md">
                <KeyRound size={16} aria-hidden="true" />
                <span>Chaves de ativação</span>
              </Link>
            )}
            <Button variant="secondary" icon={RefreshCw} onClick={handleRefresh} loading={refreshing}>
              Atualizar lista
            </Button>
          </div>
        </div>

        {serversLoading && servers.length === 0 && <LoadingBlock label="Buscando seus servidores..." />}

        {!serversLoading && serversError && servers.length === 0 && (
          <ErrorBlock message={serversError} onRetry={handleRefresh} />
        )}

        {!serversLoading && !serversError && servers.length === 0 && (
          <EmptyState
            icon={SearchX}
            title="Nenhum servidor disponível"
            description="Você precisa ter a permissão Gerenciar Servidor em um servidor onde o BASIC foi adicionado. Se o bot acabou de entrar, aguarde alguns segundos e atualize a lista."
            action={inviteUrl ? (
              <a className="btn btn-primary" href={inviteUrl} target="_blank" rel="noreferrer">
                <MousePointerClick size={16} />
                <span>Adicionar o BASIC</span>
              </a>
            ) : null}
          />
        )}

        {servers.length > 0 && (
          <div className="server-grid">
            {servers.map((server) => {
              const icon = guildIconUrl(server, 128);
              const isLast = selectedGuildId === server.id;
              return (
                <article key={server.id} className={`server-card ${isLast ? 'is-selected' : ''}`.trim()}>
                  <div className="server-card-top">
                    {icon ? (
                      <img className="server-card-icon" src={icon} alt="" width={56} height={56} />
                    ) : (
                      <span className="server-card-icon server-card-icon-fallback">
                        {server.name.slice(0, 2).toUpperCase()}
                      </span>
                    )}
                    <div className="server-card-title">
                      <h2>{server.name}</h2>
                      <div className="server-card-badges">
                        <Badge tone={server.botOnline ? 'success' : 'neutral'} dot>
                          {server.botOnline ? 'Bot online' : 'Bot offline'}
                        </Badge>
                        {server.activated && server.planName ? (
                          <Badge tone="neutral" className={`badge-plan badge-plan-${server.plan}`}>
                            <Sparkles size={12} aria-hidden="true" /> Plano {server.planName}
                          </Badge>
                        ) : (
                          <Badge tone="warning" dot>Aguardando ativação</Badge>
                        )}
                        {isLast && <Badge tone="accent"><Check size={12} /> Último acesso</Badge>}
                      </div>
                    </div>
                  </div>

                  <div className="server-card-stats">
                    <div>
                      <Users size={15} aria-hidden="true" />
                      <span><strong>{formatNumber(server.memberCount)}</strong> membros</span>
                    </div>
                    {server.activated ? (
                      <div>
                        <Server size={15} aria-hidden="true" />
                        <span><strong>{formatNumber(server.enabledModules)}</strong> módulo(s) ativo(s)</span>
                      </div>
                    ) : (
                      <div>
                        <KeyRound size={15} aria-hidden="true" />
                        <span>Ativação necessária</span>
                      </div>
                    )}
                  </div>

                  <Button
                    className="btn-block"
                    variant={server.activated ? 'primary' : 'secondary'}
                    onClick={() => openGuild(server)}
                  >
                    {server.activated ? 'Abrir painel' : 'Ativar servidor'}
                    {server.activated ? <ArrowRight size={16} /> : <KeyRound size={16} />}
                  </Button>
                </article>
              );
            })}
          </div>
        )}

        <div className="servers-footer">
          <p>Não encontrou seu servidor? Verifique se o BASIC está nele e se você tem a permissão Gerenciar Servidor.</p>
          {inviteUrl && (
            <a className="link-btn" href={inviteUrl} target="_blank" rel="noreferrer">
              <MousePointerClick size={14} /> Adicionar o BASIC a outro servidor
            </a>
          )}
        </div>
      </main>
    </div>
  );
}
