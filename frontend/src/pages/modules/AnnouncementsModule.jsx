import { useState } from 'react';
import { CheckCircle2, ExternalLink, Megaphone, RotateCcw, Send } from 'lucide-react';
import ModuleShell from '../../components/ModuleShell.jsx';
import ChannelSelect from '../../components/ChannelSelect.jsx';
import EmbedEditor from '../../components/EmbedEditor.jsx';
import {
  Alert,
  Button,
  Card,
  CardHeader,
  ConfirmDialog,
} from '../../components/ui.jsx';
import { useGuild } from '../../contexts/GuildContext.jsx';
import { useToast } from '../../contexts/ToastContext.jsx';
import { compactEmbed, embedHasContent, normalizeEmbed } from '../../constants/community.js';
import { apiPost } from '../../services/api.js';
import { formatDate } from '../../services/format.js';

function AnnouncementsContent({ m }) {
  const { guildId, channels, settings } = useGuild();
  const toast = useToast();
  const [embed, setEmbed] = useState(() => normalizeEmbed({ color: settings.accentColor || '#5865F2' }));
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [sending, setSending] = useState(false);
  const [lastSent, setLastSent] = useState(null);

  const channel = channels.find((item) => item.id === m.config.channelId);
  const hasEmbed = embedHasContent(embed);
  const canPublish = m.enabled && Boolean(m.config.channelId) && hasEmbed;

  const disabledReason = !m.enabled
    ? 'Ative o módulo e salve para liberar a publicação de anúncios.'
    : !m.config.channelId
      ? 'Selecione o canal de anúncios para liberar a publicação.'
      : !hasEmbed
        ? 'Preencha o embed (título, descrição, imagem, autor ou campos) para publicar.'
        : null;

  const resetDraft = () => {
    setEmbed(normalizeEmbed({ color: settings.accentColor || '#5865F2' }));
  };

  const openConfirm = () => {
    if (!canPublish) {
      if (disabledReason) toast.error(disabledReason);
      return;
    }
    setConfirmOpen(true);
  };

  const handlePublish = async () => {
    setSending(true);
    try {
      const result = await apiPost(`/servers/${guildId}/announcements`, {
        channelId: m.config.channelId,
        embed: compactEmbed(embed),
      });
      setLastSent({
        ...result,
        channelName: channel?.name || result.channelId,
        sentAt: new Date().toISOString(),
      });
      setConfirmOpen(false);
      toast.success('Anúncio publicado no Discord.');
    } catch (error) {
      toast.error(error.message || 'Não foi possível publicar o anúncio.');
      setConfirmOpen(false);
    } finally {
      setSending(false);
    }
  };

  return (
    <>
      <div className="editor-layout">
        <div className="editor-main">
          <Card>
            <CardHeader
              title="Canal de anúncios"
              description="Onde os anúncios criados aqui serão publicados. Também é o canal padrão para o comando /anunciar."
              icon={Megaphone}
            />
            <ChannelSelect
              label="Canal de anúncios"
              value={m.config.channelId}
              onChange={(channelId) => m.updateConfig({ channelId })}
              required
              hint="Apenas canais de texto e anúncios podem ser selecionados."
            />
            {!m.enabled && (
              <Alert tone="info" title="Módulo desativado">
                O editor já pode ser preparado, mas a publicação só é liberada com o módulo ativado e salvo.
              </Alert>
            )}
          </Card>

          <Card>
            <CardHeader
              title="Novo anúncio"
              description="Monte o embed que será enviado. O anúncio é publicado na hora pelo bot, sem precisar reiniciar."
              icon={Send}
              actions={(
                <Button variant="secondary" size="sm" icon={RotateCcw} onClick={resetDraft}>
                  Limpar editor
                </Button>
              )}
            />

            <EmbedEditor
              value={embed}
              onChange={setEmbed}
              accentColor={settings.accentColor}
              previewLabel="Pré-visualização do anúncio"
            />

            <div className="announcement-send-bar">
              <div className="announcement-send-info">
                {disabledReason ? (
                  <span>{disabledReason}</span>
                ) : (
                  <span>
                    Pronto para publicar em <strong>#{channel?.name || m.config.channelId}</strong>. A mensagem será
                    enviada com menções desativadas.
                  </span>
                )}
              </div>
              <Button icon={Send} onClick={openConfirm} disabled={!canPublish} loading={sending}>
                Publicar no Discord
              </Button>
            </div>
          </Card>
        </div>

        <aside className="editor-side">
          {lastSent && (
            <Alert
              tone="success"
              title="Último anúncio publicado"
              action={(
                <a className="btn btn-secondary btn-sm" href={lastSent.url} target="_blank" rel="noreferrer">
                  <ExternalLink size={14} aria-hidden="true" />
                  <span>Abrir</span>
                </a>
              )}
            >
              Enviado em <strong>#{lastSent.channelName}</strong>
              {lastSent.sentAt ? ` • ${formatDate(lastSent.sentAt)}` : ''}. ID da mensagem: <code>{lastSent.messageId}</code>
            </Alert>
          )}

          <Card>
            <CardHeader title="Boas práticas" icon={CheckCircle2} />
            <ul className="info-bullets">
              <li>Use títulos curtos e uma descrição objetiva com Markdown do Discord.</li>
              <li>Imagens e miniaturas precisam de URLs públicas <code>https://</code> válidas.</li>
              <li>O anúncio é publicado imediatamente e aparece para todos os membros com acesso ao canal.</li>
              <li>O envio fica registrado no histórico administrativo do módulo <strong>Registros</strong>.</li>
            </ul>
          </Card>

          <Card>
            <CardHeader title="Comando no Discord" icon={Megaphone} />
            <div className="command-example">/anunciar canal:#anúncios titulo:... mensagem:...</div>
            <p className="side-note">
              O comando usa o canal escolhido na opção e também exige que o módulo esteja ativo. Use o editor acima
              quando precisar de campos, imagens e rodapé.
            </p>
          </Card>
        </aside>
      </div>

      <ConfirmDialog
        open={confirmOpen}
        title="Publicar anúncio"
        message={`O anúncio será enviado agora para #${channel?.name || m.config.channelId}. Deseja continuar?`}
        confirmLabel="Publicar agora"
        tone="primary"
        loading={sending}
        onConfirm={handlePublish}
        onCancel={() => !sending && setConfirmOpen(false)}
      />
    </>
  );
}

export default function AnnouncementsModule() {
  const validate = ({ enabled, config }) => {
    if (enabled && !config.channelId) {
      return 'Selecione o canal de anúncios antes de ativar o módulo.';
    }
    return null;
  };

  return (
    <ModuleShell moduleKey="announcements" validate={validate}>
      {(m) => <AnnouncementsContent m={m} />}
    </ModuleShell>
  );
}
