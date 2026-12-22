import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Ban,
  CheckCircle2,
  Copy,
  KeyRound,
  Link2,
  LogOut,
  Plus,
  RefreshCw,
  ShieldCheck,
  Unlink,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext.jsx';
import { useToast } from '../contexts/ToastContext.jsx';
import { LogoMark } from '../constants/icons.jsx';
import { PLANS, PLAN_ORDER } from '../constants/plans.js';
import { apiGet, apiPost } from '../services/api.js';
import { formatDate, userAvatarUrl } from '../services/format.js';
import {
  Badge,
  Button,
  Card,
  CardHeader,
  ConfirmDialog,
  EmptyState,
  ErrorBlock,
  Field,
  IconButton,
  LoadingBlock,
  Select,
  TextInput,
} from '../components/ui.jsx';

const STATUS_TONES = { available: 'success', used: 'accent', revoked: 'danger' };
const STATUS_LABELS = { available: 'Disponível', used: 'Utilizada', revoked: 'Revogada' };

async function copyToClipboard(text) {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Tenta o fallback abaixo.
  }

  try {
    const area = document.createElement('textarea');
    area.value = text;
    area.setAttribute('readonly', '');
    area.style.position = 'fixed';
    area.style.opacity = '0';
    document.body.appendChild(area);
    area.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(area);
    return ok;
  } catch {
    return false;
  }
}

function AdminKeysContent() {
  const { user, logout } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [data, setData] = useState({
    keys: [],
    stats: { total: 0, available: 0, used: 0, revoked: 0 },
  });
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);
  const [filters, setFilters] = useState({ status: '', plan: '', search: '' });

  const [form, setForm] = useState({ quantity: '10', plan: 'ouro', batch: '', note: '' });
  const [generating, setGenerating] = useState(false);
  const [generated, setGenerated] = useState([]);

  const [confirm, setConfirm] = useState(null);
  const [actionLoading, setActionLoading] = useState(false);

  const query = useMemo(() => {
    const params = new URLSearchParams();
    if (filters.status) params.set('status', filters.status);
    if (filters.plan) params.set('plan', filters.plan);
    if (filters.search.trim()) params.set('search', filters.search.trim());
    return params.toString();
  }, [filters]);

  const loadKeys = useCallback(async ({ silent = false } = {}) => {
    if (silent) setRefreshing(true);
    else setLoading(true);
    setError(null);

    try {
      const response = await apiGet(`/admin/keys${query ? `?${query}` : ''}`);
      setData({
        keys: Array.isArray(response?.keys) ? response.keys : [],
        stats: response?.stats || { total: 0, available: 0, used: 0, revoked: 0 },
      });
    } catch (loadError) {
      if (loadError.status === 403) {
        navigate('/servers', { replace: true });
        return;
      }
      setError(loadError.message || 'Não foi possível carregar as chaves.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [query, navigate]);

  useEffect(() => {
    const delay = filters.search.trim() ? 320 : 0;
    const timer = window.setTimeout(() => {
      loadKeys();
    }, delay);
    return () => window.clearTimeout(timer);
  }, [loadKeys, filters.search]);

  const handleLogout = async () => {
    await logout();
    navigate('/login', { replace: true });
  };

  const handleCopy = async (value, successMessage = 'Código copiado.') => {
    const ok = await copyToClipboard(value);
    if (ok) toast.success(successMessage);
    else toast.error('Não foi possível copiar. Selecione o código manualmente.');
  };

  const handleGenerate = async (event) => {
    event.preventDefault();
    const quantity = Number(form.quantity);
    if (!Number.isInteger(quantity) || quantity < 1 || quantity > 100) {
      toast.error('Informe uma quantidade entre 1 e 100 chaves por lote.');
      return;
    }

    setGenerating(true);
    try {
      const response = await apiPost('/admin/keys', {
        quantity,
        plan: form.plan,
        batch: form.batch,
        note: form.note,
      });
      setGenerated(Array.isArray(response?.keys) ? response.keys : []);
      toast.success(`${response?.created || quantity} chave(s) gerada(s) e prontas para venda.`);
      setForm((current) => ({ ...current, batch: '', note: '' }));
      await loadKeys({ silent: true });
    } catch (generateError) {
      toast.error(generateError.message || 'Não foi possível gerar as chaves.');
    } finally {
      setGenerating(false);
    }
  };

  const handleConfirmAction = async () => {
    if (!confirm) return;
    const { type, key } = confirm;

    setActionLoading(true);
    try {
      if (type === 'unlink') {
        await apiPost(`/admin/keys/${key.id}/unlink`);
        toast.success(
          `Chave desvinculada${key.usedByGuildName ? ` de ${key.usedByGuildName}` : ''}. Ela voltou a ficar disponível.`,
        );
      } else {
        await apiPost(`/admin/keys/${key.id}/revoke`);
        toast.success('Chave revogada. Ela não poderá mais ser ativada.');
      }
      setConfirm(null);
      await loadKeys({ silent: true });
    } catch (actionError) {
      toast.error(actionError.message || 'Não foi possível concluir a ação.');
    } finally {
      setActionLoading(false);
    }
  };

  const avatar = userAvatarUrl(user, 64);
  const displayName = user?.globalName || user?.username || 'Proprietário';
  const stats = data.stats;
  const hasFilters = Boolean(filters.status || filters.plan || filters.search.trim());

  const statCards = [
    { key: 'total', label: 'Total de chaves', value: stats.total, icon: KeyRound, tone: 'violet' },
    { key: 'available', label: 'Disponíveis', value: stats.available, icon: CheckCircle2, tone: 'green' },
    { key: 'used', label: 'Utilizadas', value: stats.used, icon: Link2, tone: 'blue' },
    { key: 'revoked', label: 'Revogadas', value: stats.revoked, icon: Ban, tone: 'pink' },
  ];

  const confirmKey = confirm?.key || null;
  const confirmMessage = confirm?.type === 'unlink'
    ? `O servidor ${confirmKey?.usedByGuildName || confirmKey?.usedByGuild || ''} perderá a ativação, todos os módulos serão desativados e a chave voltará a ficar disponível para uso em outro servidor.`
    : `A chave ${confirmKey?.code || ''} deixará de poder ser ativada. Esta ação não pode ser desfeita.`;

  return (
    <div className="servers-page admin-keys-page">
      <header className="servers-topbar">
        <div className="brand-link static">
          <LogoMark size={36} />
          <span className="brand-text">
            <strong>BASIC</strong>
            <small>Administração de chaves</small>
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

      <main className="admin-main">
        <div className="servers-heading">
          <div>
            <div className="page-eyebrow">Administração • proprietário</div>
            <h1 className="page-title">Chaves de ativação</h1>
            <p className="page-description">
              Gere lotes de chaves permanentes para vender na GGMAX, acompanhe o uso e gerencie vínculos de suporte.
              Cada chave ativa um único servidor para sempre.
            </p>
          </div>
          <div className="admin-heading-actions">
            <Badge tone="accent"><ShieldCheck size={12} /> Acesso restrito</Badge>
            <Button variant="secondary" icon={RefreshCw} onClick={() => loadKeys({ silent: true })} loading={refreshing}>
              Atualizar
            </Button>
          </div>
        </div>

        <div className="stats-grid">
          {statCards.map((card) => (
            <div key={card.key} className="stat-card">
              <span className={`stat-icon stat-icon-${card.tone}`}>
                <card.icon size={20} aria-hidden="true" />
              </span>
              <div className="stat-copy">
                <span className="stat-label">{card.label}</span>
                <strong className="stat-value">{card.value}</strong>
              </div>
            </div>
          ))}
        </div>

        <div className="admin-keys-grid">
          <Card>
            <CardHeader
              title="Gerar lote de chaves"
              description="As chaves são criadas como disponíveis e ainda não estão vinculadas a nenhum servidor."
              icon={Plus}
            />
            <form className="form-grid" onSubmit={handleGenerate}>
              <div className="form-grid two">
                <Field label="Quantidade" htmlFor="key-quantity" hint="De 1 a 100 chaves por lote." required>
                  <TextInput
                    id="key-quantity"
                    type="number"
                    min="1"
                    max="100"
                    step="1"
                    value={form.quantity}
                    onChange={(event) => setForm((current) => ({ ...current, quantity: event.target.value }))}
                    disabled={generating}
                    required
                  />
                </Field>
                <Field label="Plano" htmlFor="key-plan" hint="Define os módulos liberados." required>
                  <Select
                    id="key-plan"
                    value={form.plan}
                    onChange={(event) => setForm((current) => ({ ...current, plan: event.target.value }))}
                    disabled={generating}
                  >
                    {PLAN_ORDER.map((planKey) => (
                      <option key={planKey} value={planKey}>
                        {PLANS[planKey].name} — {PLANS[planKey].modules.length} módulos
                      </option>
                    ))}
                  </Select>
                </Field>
              </div>

              <div className="form-grid two">
                <Field label="Lote" htmlFor="key-batch" hint="Opcional. Ex.: lote-ggmax-01">
                  <TextInput
                    id="key-batch"
                    value={form.batch}
                    onChange={(event) => setForm((current) => ({ ...current, batch: event.target.value }))}
                    maxLength={80}
                    placeholder="lote-ggmax-01"
                    disabled={generating}
                  />
                </Field>
                <Field label="Observação" htmlFor="key-note" hint="Opcional. Uso interno.">
                  <TextInput
                    id="key-note"
                    value={form.note}
                    onChange={(event) => setForm((current) => ({ ...current, note: event.target.value }))}
                    maxLength={255}
                    placeholder="Ex.: pedido #123"
                    disabled={generating}
                  />
                </Field>
              </div>

              <div>
                <Button type="submit" icon={KeyRound} loading={generating}>
                  Gerar chaves
                </Button>
              </div>
            </form>
          </Card>

          <Card>
            <CardHeader
              title="Lote gerado agora"
              description="Copie os códigos para enviar aos compradores. Eles também ficam salvos na lista abaixo."
              icon={Copy}
              actions={generated.length > 0 ? (
                <Button
                  variant="secondary"
                  size="sm"
                  icon={Copy}
                  onClick={() => handleCopy(generated.map((item) => item.code).join('\n'), `${generated.length} chave(s) copiada(s).`)}
                >
                  Copiar todas
                </Button>
              ) : null}
            />
            {generated.length === 0 ? (
              <EmptyState
                compact
                icon={KeyRound}
                title="Nenhum lote gerado nesta sessão"
                description="As chaves criadas pelo formulário ao lado aparecem aqui para copiar e enviar."
              />
            ) : (
              <ul className="generated-key-list">
                {generated.map((item) => (
                  <li key={item.id} className="generated-key-item">
                    <code>{item.code}</code>
                    <Badge tone="neutral" className={`badge-plan badge-plan-${item.plan}`}>
                      {item.planName || item.plan}
                    </Badge>
                    <IconButton label="Copiar chave" onClick={() => handleCopy(item.code)}>
                      <Copy size={15} />
                    </IconButton>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>

        <Card>
          <CardHeader
            title="Chaves cadastradas"
            description="Use os filtros para encontrar uma chave, liberar um servidor ou revogar chaves não utilizadas."
            icon={KeyRound}
          />

          <div className="admin-filters">
            <TextInput
              type="search"
              className="admin-filter-search"
              placeholder="Buscar por código, lote, observação ou servidor..."
              value={filters.search}
              onChange={(event) => setFilters((current) => ({ ...current, search: event.target.value }))}
              aria-label="Buscar chaves"
            />
            <Select
              value={filters.status}
              onChange={(event) => setFilters((current) => ({ ...current, status: event.target.value }))}
              aria-label="Filtrar por situação"
            >
              <option value="">Todas as situações</option>
              <option value="available">Disponíveis</option>
              <option value="used">Utilizadas</option>
              <option value="revoked">Revogadas</option>
            </Select>
            <Select
              value={filters.plan}
              onChange={(event) => setFilters((current) => ({ ...current, plan: event.target.value }))}
              aria-label="Filtrar por plano"
            >
              <option value="">Todos os planos</option>
              {PLAN_ORDER.map((planKey) => (
                <option key={planKey} value={planKey}>{PLANS[planKey].name}</option>
              ))}
            </Select>
            {hasFilters && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setFilters({ status: '', plan: '', search: '' })}
              >
                Limpar filtros
              </Button>
            )}
          </div>

          {loading && data.keys.length === 0 && <LoadingBlock label="Carregando chaves..." />}

          {!loading && error && data.keys.length === 0 && (
            <ErrorBlock message={error} onRetry={() => loadKeys()} />
          )}

          {error && data.keys.length > 0 && (
            <div className="alert alert-warning admin-inline-alert" role="status">{error}</div>
          )}

          {!loading && !error && data.keys.length === 0 && (
            <EmptyState
              icon={KeyRound}
              title={hasFilters ? 'Nenhuma chave encontrada' : 'Nenhuma chave cadastrada'}
              description={hasFilters
                ? 'Tente ajustar a busca ou limpar os filtros.'
                : 'Gere o primeiro lote no formulário acima para começar a vender.'}
              action={hasFilters ? (
                <Button variant="secondary" onClick={() => setFilters({ status: '', plan: '', search: '' })}>
                  Limpar filtros
                </Button>
              ) : null}
            />
          )}

          {data.keys.length > 0 && (
            <div className="table-wrap">
              <table className="data-table admin-keys-table">
                <thead>
                  <tr>
                    <th>Código</th>
                    <th>Plano</th>
                    <th>Situação</th>
                    <th>Lote / observação</th>
                    <th>Servidor vinculado</th>
                    <th>Criada em</th>
                    <th>Ações</th>
                  </tr>
                </thead>
                <tbody>
                  {data.keys.map((key) => (
                    <tr key={key.id}>
                      <td>
                        <div className="admin-key-code">
                          <code>{key.code}</code>
                          <IconButton label="Copiar código" onClick={() => handleCopy(key.code)}>
                            <Copy size={14} />
                          </IconButton>
                        </div>
                      </td>
                      <td>
                        <Badge tone="neutral" className={`badge-plan badge-plan-${key.plan}`}>
                          {key.planName || key.plan}
                        </Badge>
                      </td>
                      <td>
                        <Badge tone={STATUS_TONES[key.status] || 'neutral'} dot>
                          {key.statusLabel || STATUS_LABELS[key.status] || key.status}
                        </Badge>
                        {key.status === 'used' && key.usedAt && (
                          <span className="cell-subtext">em {formatDate(key.usedAt)}</span>
                        )}
                        {key.status === 'revoked' && key.revokedAt && (
                          <span className="cell-subtext">em {formatDate(key.revokedAt)}</span>
                        )}
                      </td>
                      <td>
                        {key.batch ? (
                          <span className="cell-main-text">{key.batch}</span>
                        ) : (
                          <span className="cell-muted">Sem lote</span>
                        )}
                        {key.note && <span className="cell-subtext">{key.note}</span>}
                      </td>
                      <td>
                        {key.usedByGuild ? (
                          <>
                            <span className="cell-main-text">{key.usedByGuildName || 'Servidor'}</span>
                            <span className="cell-subtext"><code>{key.usedByGuild}</code></span>
                          </>
                        ) : (
                          <span className="cell-muted">—</span>
                        )}
                      </td>
                      <td className="cell-muted">{formatDate(key.createdAt)}</td>
                      <td>
                        <div className="admin-key-actions">
                          <Button
                            variant="secondary"
                            size="sm"
                            icon={Copy}
                            onClick={() => handleCopy(key.code)}
                          >
                            Copiar
                          </Button>
                          {key.status === 'available' && (
                            <Button
                              variant="danger"
                              size="sm"
                              icon={Ban}
                              onClick={() => setConfirm({ type: 'revoke', key })}
                            >
                              Revogar
                            </Button>
                          )}
                          {key.status === 'used' && (
                            <Button
                              variant="danger"
                              size="sm"
                              icon={Unlink}
                              onClick={() => setConfirm({ type: 'unlink', key })}
                            >
                              Desvincular
                            </Button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      </main>

      <ConfirmDialog
        open={Boolean(confirm)}
        title={confirm?.type === 'unlink' ? 'Desvincular chave do servidor?' : 'Revogar chave?'}
        message={confirmMessage}
        confirmLabel={confirm?.type === 'unlink' ? 'Desvincular chave' : 'Revogar chave'}
        tone="danger"
        loading={actionLoading}
        onConfirm={handleConfirmAction}
        onCancel={() => {
          if (!actionLoading) setConfirm(null);
        }}
      />
    </div>
  );
}

export default function AdminKeysPage() {
  const { isOwner, loading } = useAuth();

  if (loading) {
    return (
      <div className="app-splash" role="status" aria-live="polite">
        <LogoMark size={52} />
        <span className="app-splash-status">Verificando permissão...</span>
      </div>
    );
  }

  if (!isOwner) {
    return <Navigate to="/servers" replace />;
  }

  return <AdminKeysContent />;
}
