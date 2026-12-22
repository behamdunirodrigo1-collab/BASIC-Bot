import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, Check, KeyRound, LogOut, ShieldCheck, Sparkles } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext.jsx';
import { useToast } from '../contexts/ToastContext.jsx';
import { LogoMark } from '../constants/icons.jsx';
import { MODULE_MAP } from '../constants/modules.js';
import { PLANS, PLAN_ORDER } from '../constants/plans.js';
import { apiPost } from '../services/api.js';
import { guildIconUrl, userAvatarUrl } from '../services/format.js';
import { Alert, Badge, Button, Card, CardHeader, Field } from '../components/ui.jsx';

const PLAN_TONES = { bronze: 'bronze', prata: 'prata', ouro: 'ouro' };

export default function ActivationPage({ server }) {
  const { user, loadServers, logout } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [code, setCode] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const avatar = userAvatarUrl(user, 64);
  const displayName = user?.globalName || user?.username || 'Usuário';
  const icon = guildIconUrl(server, 128);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');

    if (!code.trim()) {
      setError('Digite a chave de ativação que você recebeu.');
      return;
    }

    setSubmitting(true);
    try {
      const data = await apiPost(`/servers/${server.id}/activate`, { code: code.trim() });
      const planName = data?.activation?.planName || 'escolhido';
      toast.success(`Servidor ativado no plano ${planName}! Os módulos já estão liberados.`);
      await loadServers();
    } catch (submitError) {
      setError(submitError.message || 'Não foi possível ativar o servidor com esta chave.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate('/login', { replace: true });
  };

  return (
    <div className="servers-page activation-page">
      <header className="servers-topbar">
        <div className="brand-link static">
          <LogoMark size={36} />
          <span className="brand-text">
            <strong>BASIC</strong>
            <small>Ativação do servidor</small>
          </span>
        </div>
        <div className="servers-user">
          <Link to="/servers" className="btn btn-secondary btn-sm">
            <ArrowLeft size={15} aria-hidden="true" />
            <span>Meus servidores</span>
          </Link>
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

      <main className="activation-main">
        <section className="activation-hero">
          <div className="activation-hero-icon">
            {icon ? <img src={icon} alt="" width={64} height={64} /> : <span>{server.name.slice(0, 2).toUpperCase()}</span>}
          </div>
          <div className="activation-hero-copy">
            <div className="page-eyebrow">Ativação necessária</div>
            <h1 className="page-title">Ative o BASIC em {server.name}</h1>
            <p className="page-description">
              O bot já está neste servidor, mas os módulos ainda não foram liberados. Cada chave de ativação é
              permanente, libera os módulos do plano contratado e fica vinculada para sempre a <strong>um único servidor</strong>.
            </p>
            <div className="activation-hero-badges">
              <Badge tone="warning" dot>Servidor aguardando ativação</Badge>
              <Badge tone="neutral"><ShieldCheck size={12} /> Sem mensalidade</Badge>
              <Badge tone="neutral"><KeyRound size={12} /> Chave permanente</Badge>
            </div>
          </div>
        </section>

        <div className="activation-layout">
          <Card>
            <CardHeader
              title="Planos disponíveis"
              description="A chave que você comprou define o plano liberado neste servidor."
              icon={Sparkles}
            />
            <div className="plan-grid">
              {PLAN_ORDER.map((planKey) => {
                const plan = PLANS[planKey];
                return (
                  <article key={planKey} className={`plan-card plan-card-${planKey}`}>
                    <header className="plan-card-head">
                      <div>
                        <span className="plan-card-tag">{plan.tagline}</span>
                        <h3>{plan.name}</h3>
                      </div>
                      <Badge tone="neutral" className={`badge-plan badge-plan-${PLAN_TONES[planKey]}`}>
                        {plan.modules.length} módulos
                      </Badge>
                    </header>
                    <p className="plan-card-description">{plan.description}</p>
                    <ul className="plan-modules">
                      {plan.modules.map((moduleKey) => (
                        <li key={moduleKey}>
                          <Check size={14} aria-hidden="true" />
                          <span>{MODULE_MAP[moduleKey]?.name || moduleKey}</span>
                        </li>
                      ))}
                    </ul>
                    <footer className="plan-card-foot">
                      Ativação única • sem expiração
                    </footer>
                  </article>
                );
              })}
            </div>
          </Card>

          <div className="activation-side">
            <Card>
              <CardHeader
                title="Ativar com chave"
                description="Cole abaixo a chave no formato BASIC-XXXX-XXXX-XXXX-XXXX."
                icon={KeyRound}
              />
              <form className="activation-form" onSubmit={handleSubmit}>
                <Field
                  label="Chave de ativação"
                  htmlFor="activation-code"
                  hint="A chave é vinculada permanentemente a este servidor. Confira o servidor escolhido antes de confirmar."
                >
                  <input
                    id="activation-code"
                    className="input activation-code-input"
                    value={code}
                    onChange={(event) => {
                      setCode(event.target.value.toUpperCase());
                      if (error) setError('');
                    }}
                    placeholder="BASIC-XXXX-XXXX-XXXX-XXXX"
                    autoComplete="off"
                    autoCapitalize="characters"
                    spellCheck={false}
                    maxLength={64}
                    disabled={submitting}
                  />
                </Field>

                {error && (
                  <Alert tone="danger" title="Não foi possível ativar">
                    {error}
                  </Alert>
                )}

                <Button type="submit" size="lg" className="btn-block" icon={KeyRound} loading={submitting}>
                  Ativar servidor
                </Button>
              </form>
            </Card>

            <Card>
              <CardHeader title="Como funciona" icon={ShieldCheck} />
              <ol className="activation-steps">
                <li>
                  <span>1</span>
                  <div>
                    <strong>Compre sua chave na GGMAX</strong>
                    <p>Você recebe um código único no formato BASIC-XXXX-XXXX-XXXX-XXXX.</p>
                  </div>
                </li>
                <li>
                  <span>2</span>
                  <div>
                    <strong>Ative com a chave</strong>
                    <p>Cole o código no campo ao lado e confirme. A chave fica vinculada para sempre a este servidor.</p>
                  </div>
                </li>
                <li>
                  <span>3</span>
                  <div>
                    <strong>Módulos liberados na hora</strong>
                    <p>O painel é desbloqueado com os módulos do plano e o bot passa a responder aos comandos liberados.</p>
                  </div>
                </li>
              </ol>
              <p className="activation-support-note">
                Precisa trocar o plano ou desvincular uma chave? Fale com o suporte do BASIC informando o nome deste servidor.
              </p>
            </Card>
          </div>
        </div>
      </main>
    </div>
  );
}
