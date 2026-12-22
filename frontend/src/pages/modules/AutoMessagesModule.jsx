import { useMemo, useState } from 'react';
import {
  Clock,
  Hash,
  MessageSquareText,
  Pencil,
  Plus,
  RefreshCw,
  Timer,
  Trash2,
} from 'lucide-react';
import ModuleShell from '../../components/ModuleShell.jsx';
import AutoMessageModal from '../../components/AutoMessageModal.jsx';
import EmbedPreview from '../../components/EmbedPreview.jsx';
import {
  Alert,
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
  TextInput,
} from '../../components/ui.jsx';
import { useGuild } from '../../contexts/GuildContext.jsx';
import { useToast } from '../../contexts/ToastContext.jsx';
import { useResource } from '../../hooks/useResource.js';
import { apiDelete } from '../../services/api.js';

function describeInterval(value) {
  const minutes = Number(value);
  if (!Number.isFinite(minutes) || minutes < 5) return 'Informe um valor entre 5 e 10080 minutos.';
  if (minutes > 10080) return 'O máximo permitido é 10080 minutos (7 dias).';
  if (minutes % 1440 === 0) {
    const days = minutes / 1440;
    return `Equivale a ${days === 1 ? '1 dia' : `${days} dias`}.`;
  }
  if (minutes % 60 === 0) {
    const hours = minutes / 60;
    return `Equivale a ${hours === 1 ? '1 hora' : `${hours} horas`}.`;
  }
  return `As mensagens serão alternadas a cada ${minutes} minutos.`;
}

function AutoMessagesManager({ m }) {
  const { guildId, channels, settings } = useGuild();
  const toast = useToast();
  const resource = useResource(`/servers/${guildId}/auto-messages`);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingMessage, setEditingMessage] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const messages = resource.data?.messages || [];
  const channelMap = useMemo(() => new Map(channels.map((channel) => [channel.id, channel])), [channels]);
  const nextSortOrder = messages.length > 0 ? Math.max(...messages.map((item) => Number(item.sortOrder) || 0)) + 1 : 0;
  const activeCount = messages.filter((item) => item.enabled).length;

  const interval = Number(m.config.intervalMinutes ?? 60);

  const openCreate = () => {
    setEditingMessage(null);
    setModalOpen(true);
  };

  const openEdit = (message) => {
    setEditingMessage(message);
    setModalOpen(true);
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await apiDelete(`/servers/${guildId}/auto-messages/${deleteTarget.id}`);
      resource.setData((current) => ({
        messages: (current?.messages || []).filter((item) => item.id !== deleteTarget.id),
      }));
      toast.success('Mensagem automática removida.');
      setDeleteTarget(null);
    } catch (deleteError) {
      toast.error(deleteError.message || 'Não foi possível remover a mensagem.');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <>
      <Card>
        <CardHeader
          title="Frequência de envio"
          description="Tempo de espera entre o envio de uma mensagem e a próxima."
          icon={Timer}
        />
        <div className="interval-setting">
          <Field label="Intervalo (em minutos)" hint={`${describeInterval(m.config.intervalMinutes)} Mínimo 5 • máximo 10080 (7 dias).`}>
            <div className="input-with-suffix">
              <TextInput
                type="number"
                min={5}
                max={10080}
                step={1}
                value={m.config.intervalMinutes ?? 60}
                onChange={(event) => {
                  const raw = event.target.value;
                  m.updateConfig({ intervalMinutes: raw === '' ? '' : Number(raw) });
                }}
              />
              <span>min</span>
            </div>
          </Field>
          <div className="interval-summary">
            <Clock size={22} aria-hidden="true" />
            <div>
              <strong>{Number.isFinite(interval) && interval > 0 ? `${interval} minuto(s)` : '—'}</strong>
              <small>
                {activeCount > 0
                  ? `${activeCount} mensagem(ns) ativa(s) no rodízio`
                  : 'Nenhuma mensagem ativa cadastrada'}
              </small>
            </div>
          </div>
        </div>
        {!m.enabled && (
          <Alert tone="info">
            O módulo está desativado: nada será enviado até você ativá-lo e salvar.
          </Alert>
        )}
        {m.enabled && activeCount === 0 && (
          <Alert tone="warning">
            O módulo está ativado, mas não há mensagens ativas. Cadastre pelo menos uma mensagem abaixo.
          </Alert>
        )}
      </Card>

      <Card>
        <CardHeader
          title="Mensagens automáticas"
          description="O bot envia uma mensagem ativa por vez, em rodízio, sempre respeitando o intervalo."
          icon={MessageSquareText}
          actions={(
            <>
              <Button variant="secondary" size="sm" icon={RefreshCw} onClick={resource.refresh} loading={resource.refreshing}>
                Atualizar
              </Button>
              <Button size="sm" icon={Plus} onClick={openCreate}>Nova mensagem</Button>
            </>
          )}
        />

        {resource.loading && !resource.data && <LoadingBlock label="Carregando mensagens automáticas..." />}
        {resource.error && !resource.data && <ErrorBlock message={resource.error} onRetry={resource.reload} />}

        {!resource.loading && !resource.error && messages.length === 0 && (
          <EmptyState
            compact
            icon={MessageSquareText}
            title="Nenhuma mensagem cadastrada"
            description="Crie mensagens com texto, embed ou ambos para manter o servidor ativo automaticamente."
            action={<Button icon={Plus} onClick={openCreate}>Criar mensagem</Button>}
          />
        )}

        {messages.length > 0 && (
          <div className="automessages-list">
            {messages.map((message) => {
              const channel = channelMap.get(message.channelId);
              return (
                <article key={message.id} className="automessage-card">
                  <header className="automessage-head">
                    <div className="automessage-meta">
                      <Badge tone={message.enabled ? 'success' : 'neutral'} dot>
                        {message.enabled ? 'Ativa' : 'Inativa'}
                      </Badge>
                      <span className="automessage-channel">
                        <Hash size={13} /> {channel ? channel.name : message.channelId}
                      </span>
                      <span className="automessage-order">Ordem #{message.sortOrder}</span>
                    </div>
                    <div className="automessage-actions">
                      <IconButton label="Editar mensagem" onClick={() => openEdit(message)}>
                        <Pencil size={16} />
                      </IconButton>
                      <IconButton label="Excluir mensagem" variant="danger" onClick={() => setDeleteTarget(message)}>
                        <Trash2 size={16} />
                      </IconButton>
                    </div>
                  </header>

                  {message.content && <p className="automessage-content">{message.content}</p>}
                  {message.embed && (
                    <div className="automessage-embed-preview">
                      <EmbedPreview embed={message.embed} colorFallback={settings.accentColor} />
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </Card>

      <AutoMessageModal
        open={modalOpen}
        message={editingMessage}
        nextSortOrder={nextSortOrder}
        onClose={() => setModalOpen(false)}
        onSaved={() => resource.refresh()}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Excluir mensagem automática"
        message="Tem certeza que deseja excluir esta mensagem? Ela deixará de ser enviada imediatamente."
        confirmLabel="Excluir mensagem"
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => !deleting && setDeleteTarget(null)}
      />
    </>
  );
}

export default function AutoMessagesModule() {
  const validate = ({ config }) => {
    const interval = Number(config.intervalMinutes);
    if (!Number.isInteger(interval) || interval < 5 || interval > 10080) {
      return 'O intervalo deve ser um número inteiro entre 5 e 10080 minutos.';
    }
    return null;
  };

  return (
    <ModuleShell moduleKey="automessages" validate={validate}>
      {(m) => <AutoMessagesManager m={m} />}
    </ModuleShell>
  );
}
