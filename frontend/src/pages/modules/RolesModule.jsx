import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ExternalLink,
  Hash,
  MousePointerClick,
  Pencil,
  Plus,
  RefreshCw,
  Send,
  ShieldAlert,
  Trash2,
} from 'lucide-react';
import ModuleShell from '../../components/ModuleShell.jsx';
import RolePanelModal from '../../components/RolePanelModal.jsx';
import {
  Alert,
  Badge,
  Button,
  Card,
  ConfirmDialog,
  EmptyState,
  ErrorBlock,
  IconButton,
  LoadingBlock,
} from '../../components/ui.jsx';
import { useGuild } from '../../contexts/GuildContext.jsx';
import { useToast } from '../../contexts/ToastContext.jsx';
import { MODE_LABELS } from '../../constants/modules.js';
import { apiDelete, apiGet, apiPost } from '../../services/api.js';

const NUMBER_EMOJI = ['1️⃣', '2️⃣', '3️⃣', '4️⃣', '5️⃣', '6️⃣', '7️⃣', '8️⃣', '9️⃣', '🔟'];
const STYLE_CLASS = {
  primary: 'is-primary',
  secondary: 'is-secondary',
  success: 'is-success',
  danger: 'is-danger',
};

function PanelPreview({ panel, roleMap }) {
  const options = panel.options || [];

  return (
    <div className={`role-panel-preview mode-${panel.mode}`}>
      <div className="role-panel-preview-embed">
        <strong className="role-panel-preview-title">{panel.title || 'Cargos'}</strong>
        {panel.description && <p>{panel.description}</p>}
        {panel.mode === 'reaction' && (
          <div className="role-panel-reactions">
            {options.map((option, index) => (
              <div key={option.id || index}>
                <span>{option.emoji || NUMBER_EMOJI[index] || '🔹'}</span>
                <em>@{(roleMap.get(option.roleId)?.name || 'cargo removido')}</em>
              </div>
            ))}
          </div>
        )}
      </div>

      {panel.mode === 'buttons' && options.length > 0 && (
        <div className="role-panel-preview-buttons">
          {options.map((option, index) => (
            <span
              key={option.id || index}
              className={`preview-button ${STYLE_CLASS[option.style] || 'is-secondary'}`}
            >
              {option.emoji && <span>{option.emoji}</span>}
              {option.label || roleMap.get(option.roleId)?.name || 'Cargo'}
            </span>
          ))}
        </div>
      )}

      {panel.mode === 'select' && (
        <div className="role-panel-preview-select">
          <div className="preview-select-trigger">
            <span>{panel.placeholder || 'Selecione um cargo'}</span>
            <small>▾</small>
          </div>
          <div className="preview-select-options">
            {options.map((option, index) => (
              <div key={option.id || index}>
                <strong>{option.label || roleMap.get(option.roleId)?.name || 'Cargo'}</strong>
                <small>{option.description || roleMap.get(option.roleId)?.name || 'Cargo removido'}</small>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function RolesContent({ moduleEnabled }) {
  const { guildId, roles, channels, settings } = useGuild();
  const toast = useToast();
  const [panels, setPanels] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingPanel, setEditingPanel] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [busyId, setBusyId] = useState(null);

  const roleMap = useMemo(() => new Map(roles.map((role) => [role.id, role])), [roles]);
  const channelMap = useMemo(() => new Map(channels.map((channel) => [channel.id, channel])), [channels]);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await apiGet(`/servers/${guildId}/role-panels`);
      setPanels(Array.isArray(data?.panels) ? data.panels : []);
    } catch (loadError) {
      setError(loadError.message || 'Não foi possível carregar os painéis de cargos.');
    } finally {
      setLoading(false);
    }
  }, [guildId]);

  useEffect(() => {
    load();
  }, [load]);

  const openCreate = () => {
    setEditingPanel(null);
    setModalOpen(true);
  };

  const openEdit = (panel) => {
    setEditingPanel(panel);
    setModalOpen(true);
  };

  const handleSaved = (data) => {
    if (!data?.panel) return;
    setPanels((current) => {
      const exists = current.some((panel) => panel.id === data.panel.id);
      return exists
        ? current.map((panel) => (panel.id === data.panel.id ? data.panel : panel))
        : [data.panel, ...current];
    });
  };

  const handlePublish = async (panel) => {
    setBusyId(panel.id);
    try {
      const data = await apiPost(`/servers/${guildId}/role-panels/${panel.id}/publish`, {});
      if (data?.panel) {
        setPanels((current) => current.map((item) => (item.id === panel.id ? data.panel : item)));
      }
      if (data?.published) {
        toast.success('Painel republicado no Discord.');
      } else {
        toast.error(data?.warning || 'Não foi possível publicar o painel no Discord.');
      }
    } catch (publishError) {
      toast.error(publishError.message || 'Não foi possível publicar o painel.');
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await apiDelete(`/servers/${guildId}/role-panels/${deleteTarget.id}`);
      setPanels((current) => current.filter((panel) => panel.id !== deleteTarget.id));
      toast.success('Painel removido do painel e do Discord.');
      setDeleteTarget(null);
    } catch (deleteError) {
      toast.error(deleteError.message || 'Não foi possível excluir o painel.');
    } finally {
      setDeleting(false);
    }
  };

  const accent = settings.accentColor || '#5865F2';

  return (
    <>
      {!moduleEnabled && (
        <Alert tone="warning" title="Ative o módulo para que os painéis funcionem">
          Você pode criar e publicar painéis agora, mas os botões, menus e reações só atribuem cargos com o módulo
          <strong> Cargos por botões</strong> ativado e salvo no topo da página.
        </Alert>
      )}

      <Card>
        <div className="panel-toolbar">
          <div>
            <h2 className="card-title">Painéis publicados</h2>
            <p className="card-description">
              Crie painéis pelo painel ou use o comando <code>/cargo-painel</code> no Discord. Aqui você edita,
              republica e remove os painéis existentes.
            </p>
          </div>
          <div className="panel-toolbar-actions">
            <Button variant="secondary" icon={RefreshCw} onClick={load} loading={loading && panels.length > 0}>
              Atualizar
            </Button>
            <Button icon={Plus} onClick={openCreate}>Novo painel</Button>
          </div>
        </div>
      </Card>

      {loading && panels.length === 0 && <LoadingBlock label="Carregando painéis de cargos..." />}
      {!loading && error && <ErrorBlock message={error} onRetry={load} />}

      {!loading && !error && panels.length === 0 && (
        <Card>
          <EmptyState
            icon={MousePointerClick}
            title="Nenhum painel de cargos criado"
            description="Crie um painel com botões, menu de seleção ou reações para que os membros escolham seus próprios cargos."
            action={<Button icon={Plus} onClick={openCreate}>Criar primeiro painel</Button>}
          />
        </Card>
      )}

      {panels.length > 0 && (
        <div className="panels-grid">
          {panels.map((panel) => {
            const channel = channelMap.get(panel.channelId);
            const busy = busyId === panel.id;
            const messageUrl = panel.published
              ? `https://discord.com/channels/${guildId}/${panel.channelId}/${panel.messageId}`
              : null;

            return (
              <article key={panel.id} className="panel-card">
                <div className="panel-card-head">
                  <div className="panel-card-title-wrap">
                    <div className="panel-card-meta">
                      <Badge tone="accent">{MODE_LABELS[panel.mode] || panel.mode}</Badge>
                      <Badge tone={panel.published ? 'success' : 'warning'} dot>
                        {panel.published ? 'Publicado' : 'Não publicado'}
                      </Badge>
                      <span className="panel-channel">
                        <Hash size={13} aria-hidden="true" />
                        {channel ? channel.name : `canal ${panel.channelId}`}
                      </span>
                    </div>
                    <h3 className="panel-card-title">{panel.title}</h3>
                  </div>

                  <div className="panel-card-actions">
                    {messageUrl && (
                      <a
                        className="icon-btn icon-btn-ghost"
                        href={messageUrl}
                        target="_blank"
                        rel="noreferrer"
                        title="Abrir mensagem no Discord"
                        aria-label="Abrir mensagem no Discord"
                      >
                        <ExternalLink size={16} />
                      </a>
                    )}
                    <IconButton
                      label={panel.published ? 'Republicar painel' : 'Publicar painel'}
                      onClick={() => handlePublish(panel)}
                      disabled={busy || deleting}
                    >
                      <Send size={16} className={busy ? 'spin' : ''} />
                    </IconButton>
                    <IconButton label="Editar painel" onClick={() => openEdit(panel)} disabled={busy || deleting}>
                      <Pencil size={16} />
                    </IconButton>
                    <IconButton
                      label="Excluir painel"
                      variant="danger"
                      onClick={() => setDeleteTarget(panel)}
                      disabled={busy || deleting}
                    >
                      <Trash2 size={16} />
                    </IconButton>
                  </div>
                </div>

                <PanelPreview panel={panel} roleMap={roleMap} accentColor={accent} />

                <div className="panel-card-footer">
                  <span>{panel.options.length} cargo(s)</span>
                  <span>ID #{panel.id}</span>
                  {!panel.published && (
                    <span className="panel-warning">
                      <ShieldAlert size={14} /> Publique para enviar ao Discord
                    </span>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      <RolePanelModal
        open={modalOpen}
        panel={editingPanel}
        onClose={() => setModalOpen(false)}
        onSaved={handleSaved}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Excluir painel de cargos"
        message={deleteTarget
          ? `Tem certeza que deseja excluir o painel "${deleteTarget.title}"? A mensagem publicada no Discord também será removida. Esta ação não pode ser desfeita.`
          : ''}
        confirmLabel="Excluir painel"
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => !deleting && setDeleteTarget(null)}
      />
    </>
  );
}

export default function RolesModule() {
  return (
    <ModuleShell moduleKey="roles">
      {(state) => <RolesContent moduleEnabled={state.enabled} />}
    </ModuleShell>
  );
}
