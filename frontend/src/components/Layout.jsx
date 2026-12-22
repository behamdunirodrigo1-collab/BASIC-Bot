import { useEffect, useMemo, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { ChevronRight, Crown, Lock, LogOut, Menu, Server, X } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext.jsx';
import { useGuild } from '../contexts/GuildContext.jsx';
import { Icon, LogoMark } from '../constants/icons.jsx';
import { MODULE_MAP, NAV_GROUPS } from '../constants/modules.js';
import { PLANS, planModules, plansIncluding } from '../constants/plans.js';
import { formatNumber, guildIconUrl, hexToRgb, isValidHex, userAvatarUrl } from '../services/format.js';
import { IconButton } from './ui.jsx';

export function PageHeader({ eyebrow, title, description, icon: IconComponent, actions }) {
  return (
    <header className="page-head">
      <div className="page-head-main">
        {IconComponent && (
          <span className="page-head-icon">
            <IconComponent size={22} aria-hidden="true" />
          </span>
        )}
        <div>
          {eyebrow && <div className="page-eyebrow">{eyebrow}</div>}
          <h1 className="page-title">{title}</h1>
          {description && <p className="page-description">{description}</p>}
        </div>
      </div>
      {actions && <div className="page-head-actions">{actions}</div>}
    </header>
  );
}

function GuildAvatar({ guild, size = 38 }) {
  const url = guildIconUrl(guild, 128);
  if (url) {
    return <img className="guild-avatar" src={url} alt="" width={size} height={size} style={{ width: size, height: size }} />;
  }
  return (
    <span className="guild-avatar guild-avatar-fallback" style={{ width: size, height: size, fontSize: size * 0.34 }}>
      {(guild?.name || 'S').slice(0, 2).toUpperCase()}
    </span>
  );
}

function Sidebar({ guild, open, onClose }) {
  const location = useLocation();
  const base = `/app/${guild.id}`;
  const allowedModules = planModules(guild.plan);

  return (
    <>
      <div
        className={`sidebar-overlay ${open ? 'is-visible' : ''}`.trim()}
        onClick={onClose}
        aria-hidden="true"
      />
      <aside className={`sidebar ${open ? 'is-open' : ''}`.trim()} aria-label="Navegação do painel">
        <div className="sidebar-brand">
          <Link to="/servers" className="brand-link" aria-label="BASIC — trocar servidor">
            <LogoMark size={36} />
            <span className="brand-text">
              <strong>BASIC</strong>
              <small>Painel administrativo</small>
            </span>
          </Link>
          <IconButton label="Fechar menu" className="sidebar-close" onClick={onClose}>
            <X size={19} />
          </IconButton>
        </div>

        <Link to="/servers" className="server-switcher" title="Trocar de servidor">
          <GuildAvatar guild={guild} size={38} />
          <span className="server-switcher-copy">
            <strong>{guild.name}</strong>
            <small>{formatNumber(guild.memberCount)} membros</small>
          </span>
          <ChevronRight size={16} aria-hidden="true" />
        </Link>

        <nav className="sidebar-nav">
          {NAV_GROUPS.map((group) => (
            <div key={group.label} className="nav-group">
              <div className="nav-group-label">{group.label}</div>
              <div className="nav-group-items">
                {group.items.map((item) => {
                  const to = item.type === 'module'
                    ? `${base}/modules/${item.key}`
                    : `${base}/${item.key}`;
                  const locked = item.type === 'module' && !allowedModules.includes(item.key);
                  const requiredPlans = locked
                    ? plansIncluding(item.key).map((key) => PLANS[key].name).join(' ou ')
                    : '';
                  return (
                    <NavLink
                      key={`${group.label}-${item.key}`}
                      to={to}
                      end
                      title={locked ? `Disponível no plano ${requiredPlans}` : undefined}
                      className={({ isActive }) => `nav-item ${isActive ? 'is-active' : ''} ${locked ? 'is-locked' : ''}`.trim()}
                      onClick={onClose}
                    >
                      <Icon name={item.icon} size={17} />
                      <span>{item.name}</span>
                      {locked && (
                        <>
                          <Lock size={13} className="nav-lock" aria-hidden="true" />
                          <span className="sr-only">Bloqueado no plano atual</span>
                        </>
                      )}
                    </NavLink>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        <div className="sidebar-footer">
          <div className={`sidebar-plan sidebar-plan-${guild.plan || 'none'}`}>
            <span className="sidebar-plan-icon">
              <Crown size={16} aria-hidden="true" />
            </span>
            <div>
              <strong>Plano {guild.planName || 'não ativado'}</strong>
              <small>Ativação permanente • {allowedModules.length} módulos</small>
            </div>
          </div>
          <div className="sidebar-footer-badge">
            <span className="status-dot status-dot-online" aria-hidden="true" />
            <div>
              <strong>BASIC v1.0</strong>
              <small>Configuração sincronizada com o bot</small>
            </div>
          </div>
        </div>
      </aside>
    </>
  );
}

function Topbar({ onOpenMenu }) {
  const { user, logout } = useAuth();
  const { guild, settings } = useGuild();
  const navigate = useNavigate();
  const location = useLocation();
  const [loggingOut, setLoggingOut] = useState(false);

  const locationLabel = useMemo(() => {
    const moduleMatch = location.pathname.match(/\/modules\/([^/]+)/);
    if (moduleMatch && MODULE_MAP[moduleMatch[1]]) return MODULE_MAP[moduleMatch[1]].name;
    if (location.pathname.endsWith('/settings')) return 'Configurações';
    if (location.pathname.endsWith('/dashboard')) return 'Visão geral';
    return 'Painel';
  }, [location.pathname]);

  const handleLogout = async () => {
    setLoggingOut(true);
    try {
      await logout();
      navigate('/login', { replace: true });
    } finally {
      setLoggingOut(false);
    }
  };

  const avatar = userAvatarUrl(user, 64);
  const displayName = user?.globalName || user?.username || 'Usuário';

  return (
    <header className="topbar">
      <div className="topbar-left">
        <IconButton label="Abrir menu" className="topbar-menu" onClick={onOpenMenu}>
          <Menu size={20} />
        </IconButton>
        <div className="topbar-context">
          <span className="topbar-guild">{guild.name}</span>
          <ChevronRight size={14} aria-hidden="true" />
          <span className="topbar-page">{locationLabel}</span>
        </div>
      </div>

      <div className="topbar-right">
        <span
          className="accent-dot"
          style={{ backgroundColor: isValidHex(settings.accentColor) ? settings.accentColor : '#5865F2' }}
          title="Cor de destaque do servidor"
          aria-hidden="true"
        />
        <div className="user-chip" title={displayName}>
          {avatar ? <img src={avatar} alt="" /> : <span>{displayName.slice(0, 1).toUpperCase()}</span>}
          <div className="user-chip-copy">
            <strong>{displayName}</strong>
            <small>{user?.username ? `@${user.username}` : 'Administrador'}</small>
          </div>
        </div>
        <IconButton label="Sair da conta" onClick={handleLogout} disabled={loggingOut}>
          <LogOut size={18} />
        </IconButton>
      </div>
    </header>
  );
}

export default function AppLayout() {
  const { guild, settings } = useGuild();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  useEffect(() => {
    setSidebarOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    const moduleMatch = location.pathname.match(/\/modules\/([^/]+)/);
    const label = moduleMatch && MODULE_MAP[moduleMatch[1]] ? MODULE_MAP[moduleMatch[1]].name : 'Painel';
    document.title = `${label} • BASIC`;
  }, [location.pathname]);

  const accent = isValidHex(settings.accentColor) ? settings.accentColor.toUpperCase() : '#5865F2';
  const { r, g, b } = hexToRgb(accent);

  return (
    <div
      className="app-shell"
      style={{ '--accent': accent, '--accent-rgb': `${r} ${g} ${b}` }}
    >
      <Sidebar guild={guild} open={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      <div className="app-main">
        <Topbar onOpenMenu={() => setSidebarOpen(true)} />
        <main className="app-content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

export { Server };
