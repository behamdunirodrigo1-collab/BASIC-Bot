import { useEffect } from 'react';
import { Navigate, Outlet, Route, Routes, useLocation, useParams } from 'react-router-dom';
import { useAuth } from './contexts/AuthContext.jsx';
import { GuildProvider } from './contexts/GuildContext.jsx';
import { LogoMark } from './constants/icons.jsx';
import { Spinner } from './components/ui.jsx';
import AppLayout from './components/Layout.jsx';
import LoginPage from './pages/LoginPage.jsx';
import ServersPage from './pages/ServersPage.jsx';
import DashboardPage from './pages/DashboardPage.jsx';
import GeneralSettingsPage from './pages/GeneralSettingsPage.jsx';
import ModulePage from './pages/ModulePage.jsx';
import ActivationPage from './pages/ActivationPage.jsx';
import AdminKeysPage from './pages/AdminKeysPage.jsx';

function Splash({ label = 'Carregando painel...' }) {
  return (
    <div className="app-splash" role="status" aria-live="polite">
      <LogoMark size={52} />
      <div className="app-splash-status">
        <Spinner size={16} />
        <span>{label}</span>
      </div>
    </div>
  );
}

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

function RootRedirect() {
  const { user, loading } = useAuth();
  if (loading) return <Splash />;
  return <Navigate to={user ? '/servers' : '/login'} replace />;
}

function RequireAuth() {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) return <Splash />;
  if (!user) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }
  return <Outlet />;
}

function GuildLayout() {
  const { guildId } = useParams();
  const { servers, selectedGuildId, selectGuild } = useAuth();
  const server = servers.find((item) => item.id === guildId) || null;

  useEffect(() => {
    if (server && selectedGuildId !== guildId) selectGuild(guildId);
  }, [server, selectedGuildId, guildId, selectGuild]);

  if (!server) {
    return <Navigate to="/servers" replace />;
  }

  // Servidores sem chave de ativação veem apenas a tela de ativação.
  if (!server.activated) {
    return <ActivationPage server={server} />;
  }

  return (
    <GuildProvider key={server.id} guild={server}>
      <AppLayout />
    </GuildProvider>
  );
}

export default function App() {
  return (
    <>
      <ScrollToTop />
      <Routes>
        <Route path="/" element={<RootRedirect />} />
        <Route path="/login" element={<LoginPage />} />

        <Route element={<RequireAuth />}>
          <Route path="/servers" element={<ServersPage />} />
          <Route path="/admin/keys" element={<AdminKeysPage />} />

          <Route path="/app/:guildId" element={<GuildLayout />}>
            <Route index element={<Navigate to="dashboard" replace />} />
            <Route path="dashboard" element={<DashboardPage />} />
            <Route path="settings" element={<GeneralSettingsPage />} />
            <Route path="modules/:moduleKey" element={<ModulePage />} />
            <Route path="*" element={<Navigate to="dashboard" replace />} />
          </Route>
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </>
  );
}
