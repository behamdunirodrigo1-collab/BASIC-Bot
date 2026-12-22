import { useEffect, useState } from 'react';
import { Check, Info, Palette, Save, ShieldCheck, Terminal } from 'lucide-react';
import { useGuild } from '../contexts/GuildContext.jsx';
import { useToast } from '../contexts/ToastContext.jsx';
import { apiPut } from '../services/api.js';
import { formatNumber, isValidHex } from '../services/format.js';
import { Alert, Badge, Button, Card, CardHeader, ColorField, Field } from '../components/ui.jsx';
import { PageHeader } from '../components/Layout.jsx';

const COMMAND_GROUPS = [
  {
    label: 'Utilidades',
    commands: [
      ['/painel', 'Abre o link do painel administrativo (admin)'],
      ['/ajuda', 'Lista todos os comandos do bot'],
      ['/status', 'Mostra status e estatísticas do bot'],
      ['/servidor', 'Informações do servidor'],
      ['/usuario', 'Informações de um membro'],
      ['/avatar', 'Exibe o avatar de um usuário'],
      ['/cargos', 'Lista os cargos do servidor'],
      ['/canais', 'Lista os canais do servidor'],
      ['/membros', 'Mostra a contagem de membros'],
    ],
  },
  {
    label: 'Comunidade',
    commands: [
      ['/sugerir', 'Envia uma sugestão para votação'],
      ['/enquete', 'Cria uma enquete com opções'],
      ['/feedback', 'Envia um feedback para a equipe'],
      ['/anunciar', 'Publica um anúncio em embed (admin)'],
      ['/cargo-painel', 'Cria um painel de cargos (admin)'],
      ['/curiosidade', 'Envia uma curiosidade aleatória'],
      ['/frase', 'Envia uma frase motivacional'],
    ],
  },
  {
    label: 'Jogos',
    commands: [
      ['/dado', 'Rola um dado'],
      ['/moeda', 'Joga cara ou coroa'],
      ['/8ball', 'Pergunte à bola mágica'],
      ['/jokenpo', 'Jogue pedra, papel e tesoura'],
    ],
  },
];

export default function GeneralSettingsPage() {
  const { guild, guildId, settings, setSettings } = useGuild();
  const toast = useToast();
  const [accent, setAccent] = useState(settings.accentColor || '#5865F2');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setAccent(settings.accentColor || '#5865F2');
  }, [settings.accentColor]);

  const dirty = accent.toUpperCase() !== String(settings.accentColor || '#5865F2').toUpperCase();
  const previewColor = isValidHex(accent) ? accent : '#5865F2';

  const handleSave = async () => {
    if (!isValidHex(accent)) {
      toast.error('Informe uma cor hexadecimal válida no formato #RRGGBB.');
      return;
    }

    setSaving(true);
    try {
      const data = await apiPut(`/servers/${guildId}/settings`, { accentColor: accent });
      setSettings(data.settings);
      setAccent(data.settings.accentColor);
      toast.success('Configurações gerais salvas e aplicadas ao painel.');
    } catch (error) {
      toast.error(error.message || 'Não foi possível salvar as configurações.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="page">
      <PageHeader
        eyebrow="Sistema"
        title="Configurações do servidor"
        description="Personalize a aparência do painel e dos embeds gerados pelo BASIC neste servidor."
      />

      <div className="settings-grid">
        <div className="settings-main">
          <Card>
            <CardHeader
              title="Cor de destaque"
              description="Usada nos botões do painel e como cor padrão de embeds, painéis de cargos e enquetes."
              icon={Palette}
            />

            <div className="settings-color-layout">
              <div className="settings-color-form">
                <Field label="Cor hexadecimal" hint="Formato #RRGGBB. A pré-visualização é atualizada na hora.">
                  <ColorField value={accent} onChange={setAccent} />
                </Field>

                <Alert tone="info">
                  Os embeds de <strong>boas-vindas</strong>, <strong>despedida</strong> e <strong>sugestões</strong> têm
                  cor própria. Esta cor é usada como padrão quando eles não definem uma cor, além dos painéis de
                  cargos, enquetes, respostas do bot e registros.
                </Alert>

                <div className="settings-save-row">
                  <Button
                    variant="secondary"
                    onClick={() => setAccent(settings.accentColor || '#5865F2')}
                    disabled={!dirty || saving}
                  >
                    Restaurar
                  </Button>
                  <Button icon={Save} onClick={handleSave} loading={saving} disabled={!dirty || !isValidHex(accent)}>
                    Salvar configurações
                  </Button>
                </div>
              </div>

              <div className="settings-preview" style={{ '--preview-accent': previewColor }}>
                <div className="preview-label">Pré-visualização</div>
                <div className="theme-preview-card">
                  <div className="theme-preview-top">
                    <span className="theme-preview-dot" />
                    <strong>BASIC</strong>
                    <Badge tone="success" dot>Ativo</Badge>
                  </div>
                  <p>Veja como os elementos do painel ficam com a cor escolhida.</p>
                  <div className="theme-preview-actions">
                    <span className="preview-btn-primary"><Check size={14} /> Botão principal</span>
                    <span className="preview-btn-outline">Secundário</span>
                  </div>
                  <div className="theme-preview-input">
                    <span># canal-de-texto</span>
                    <small>Exemplo de destaque de campo</small>
                  </div>
                </div>
              </div>
            </div>
          </Card>

          <Card>
            <CardHeader
              title="Comandos do BASIC"
              description="Todos os comandos usam barra (/). Comandos administrativos exigem Gerenciar Servidor."
              icon={Terminal}
            />
            <div className="command-groups">
              {COMMAND_GROUPS.map((group) => (
                <div key={group.label} className="command-group">
                  <h3>{group.label}</h3>
                  <ul>
                    {group.commands.map(([command, description]) => (
                      <li key={command}>
                        <code>{command}</code>
                        <span>{description}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </Card>
        </div>

        <aside className="settings-side">
          <Card>
            <CardHeader title="Resumo do servidor" icon={Info} />
            <dl className="info-list">
              <div><dt>Nome</dt><dd>{guild?.name || '—'}</dd></div>
              <div><dt>ID do servidor</dt><dd><code>{guildId}</code></dd></div>
              <div><dt>Membros</dt><dd>{formatNumber(guild?.memberCount)}</dd></div>
              <div><dt>Idioma do painel</dt><dd>Português (Brasil)</dd></div>
            </dl>
          </Card>

          <Card>
            <CardHeader title="Segurança" icon={ShieldCheck} />
            <ul className="security-list">
              <li>O token do bot e o segredo OAuth2 ficam apenas no backend PHP.</li>
              <li>A sessão usa cookie HttpOnly e proteção CSRF em todas as escritas.</li>
              <li>Cada requisição verifica se você pode administrar este servidor.</li>
              <li>O bot é notificado a recarregar as configurações sem reiniciar.</li>
            </ul>
          </Card>
        </aside>
      </div>
    </div>
  );
}
