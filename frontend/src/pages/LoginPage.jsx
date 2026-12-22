import { useEffect, useState } from 'react';
import { Link, Navigate, useSearchParams } from 'react-router-dom';
import {
  ArrowRight,
  BarChart3,
  CheckCircle2,
  Clock,
  LayoutDashboard,
  LogIn,
  MessageSquare,
  MousePointerClick,
  ShieldCheck,
  Sparkles,
  UserPlus,
  Wifi,
  WifiOff,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext.jsx';
import { LogoMark } from '../constants/icons.jsx';
import { apiGet } from '../services/api.js';

const FEATURES = [
  { icon: UserPlus, title: 'Boas-vindas e despedidas', text: 'Mensagens, embeds e imagens com variáveis automáticas.' },
  { icon: ShieldCheck, title: 'Cargos automáticos', text: 'Autorole e painéis de cargos por botões, menu ou reações.' },
  { icon: BarChart3, title: 'Comunidade ativa', text: 'Sugestões com votação, enquetes e canal de feedback.' },
  { icon: Clock, title: 'Mensagens automáticas', text: 'Roteiro de mensagens em intervalos configuráveis.' },
  { icon: Sparkles, title: 'Conteúdo e jogos', text: 'Curiosidades, frases, respostas personalizadas e jogos.' },
  { icon: MessageSquare, title: 'Anúncios e registros', text: 'Editor de embeds com preview e histórico administrativo.' },
];

const ERROR_MESSAGES = {
  access_denied: 'A autorização com o Discord foi cancelada. Tente novamente quando quiser.',
  db: 'Não foi possível conectar ao banco de dados. Verifique se o MySQL/MariaDB está em execução e tente novamente.',
  oauth: 'Não foi possível concluir o login com o Discord. Verifique as credenciais OAuth2 no .env e tente novamente.',
};

export default function LoginPage() {
  const { user, loading } = useAuth();
  const [searchParams] = useSearchParams();
  const [health, setHealth] = useState(null);
  const errorCode = searchParams.get('error');

  useEffect(() => {
    let cancelled = false;
    apiGet('/health')
      .then((data) => {
        if (!cancelled) setHealth(data);
      })
      .catch(() => {
        if (!cancelled) setHealth(null);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  if (!loading && user) return <Navigate to="/servers" replace />;

  return (
    <div className="auth-page">
      <div className="auth-glow auth-glow-one" aria-hidden="true" />
      <div className="auth-glow auth-glow-two" aria-hidden="true" />

      <header className="auth-topbar">
        <Link to="/" className="brand-link">
          <LogoMark size={38} />
          <span className="brand-text">
            <strong>BASIC</strong>
            <small>Bot para Discord</small>
          </span>
        </Link>

        <div className="auth-health">
          {health?.bot ? (
            health.bot.online ? (
              <span className="status-pill status-pill-online"><Wifi size={14} /> Bot online</span>
            ) : (
              <span className="status-pill status-pill-offline"><WifiOff size={14} /> Bot offline</span>
            )
          ) : null}
        </div>
      </header>

      <main className="auth-main">
        <section className="auth-hero">
          <span className="eyebrow-pill"><Sparkles size={14} /> Painel administrativo completo</span>
          <h1>
            Gerencie seu servidor com <span className="text-accent">simplicidade</span>.
          </h1>
          <p className="auth-lead">
            O BASIC reúne boas-vindas, cargos, sugestões, enquetes, anúncios e muito mais em um painel
            moderno. Entre com o Discord, escolha o servidor e configure tudo sem tocar em código.
          </p>

          <div className="auth-features">
            {FEATURES.map((feature) => (
              <div key={feature.title} className="auth-feature">
                <span className="auth-feature-icon"><feature.icon size={18} aria-hidden="true" /></span>
                <div>
                  <strong>{feature.title}</strong>
                  <p>{feature.text}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="auth-card-wrap">
          <div className="auth-card">
            <div className="auth-card-icon">
              <LayoutDashboard size={26} aria-hidden="true" />
            </div>
            <h2>Acesse o painel</h2>
            <p>
              Use sua conta do Discord para entrar. Só é possível gerenciar servidores em que você
              tem a permissão <strong>Gerenciar Servidor</strong> e onde o BASIC está presente.
            </p>

            {errorCode && (
              <div className="alert alert-danger auth-error" role="alert">
                <span>{ERROR_MESSAGES[errorCode] || 'Não foi possível entrar. Tente novamente.'}</span>
              </div>
            )}

            <a className="btn btn-primary btn-lg btn-block" href="/auth/discord">
              <LogIn size={19} aria-hidden="true" />
              <span>Entrar com Discord</span>
              <ArrowRight size={18} aria-hidden="true" />
            </a>

            {health?.inviteUrl && (
              <a className="btn btn-secondary btn-block" href={health.inviteUrl} target="_blank" rel="noreferrer">
                <MousePointerClick size={17} aria-hidden="true" />
                <span>Adicionar o BASIC a um servidor</span>
              </a>
            )}

            <ul className="auth-perks">
              <li><CheckCircle2 size={15} /> Autenticação oficial via Discord OAuth2</li>
              <li><CheckCircle2 size={15} /> Sessão protegida por cookie HttpOnly e CSRF</li>
              <li><CheckCircle2 size={15} /> Alterações aplicadas pelo bot sem reiniciar</li>
            </ul>
          </div>
          <p className="auth-footnote">
            Seus tokens do Discord ficam somente no servidor e nunca são enviados ao navegador.
          </p>
        </section>
      </main>
    </div>
  );
}
