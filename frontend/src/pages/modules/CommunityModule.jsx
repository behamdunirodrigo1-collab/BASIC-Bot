import { Filter, Gamepad2, ListPlus, MessageCircle, Plus, Sparkles, Trash2 } from 'lucide-react';
import ModuleShell from '../../components/ModuleShell.jsx';
import {
  Alert,
  Badge,
  Button,
  Card,
  CardHeader,
  Field,
  IconButton,
  Select,
  Textarea,
  TextInput,
  Toggle,
} from '../../components/ui.jsx';
import { DEFAULT_FACTS, DEFAULT_QUOTES } from '../../constants/community.js';

function ListEditor({
  title,
  description,
  items,
  onChange,
  placeholder,
  addLabel = 'Adicionar item',
  defaultExamples,
  emptyHint,
}) {
  const list = Array.isArray(items) ? items : [];
  const maxItems = 50;

  const addItem = () => {
    if (list.length >= maxItems) return;
    onChange([...list, '']);
  };

  const updateItem = (index, value) => {
    onChange(list.map((item, itemIndex) => (itemIndex === index ? value : item)));
  };

  const removeItem = (index) => {
    onChange(list.filter((_, itemIndex) => itemIndex !== index));
  };

  const fillDefaults = () => {
    const existing = new Set(list.map((item) => item.trim()).filter(Boolean));
    const merged = [...list.filter((item) => item.trim()), ...defaultExamples.filter((item) => !existing.has(item))];
    onChange(merged.slice(0, maxItems));
  };

  return (
    <div className="list-editor">
      <div className="list-editor-head">
        <div>
          <h3 className="form-section-title">{title}</h3>
          {description && <p className="form-section-hint">{description}</p>}
        </div>
        <Badge tone={list.length > 0 ? 'accent' : 'neutral'}>{list.length}/{maxItems}</Badge>
      </div>

      {list.length === 0 ? (
        <div className="list-editor-empty">{emptyHint}</div>
      ) : (
        <div className="list-editor-items">
          {list.map((item, index) => (
            <div key={index} className="list-editor-row">
              <span className="list-editor-index">{index + 1}</span>
              <Textarea
                rows={2}
                value={item}
                onChange={(event) => updateItem(index, event.target.value)}
                maxLength={500}
                placeholder={placeholder}
              />
              <IconButton label="Remover item" variant="danger" onClick={() => removeItem(index)}>
                <Trash2 size={15} />
              </IconButton>
            </div>
          ))}
        </div>
      )}

      <div className="list-editor-actions">
        <Button variant="secondary" size="sm" icon={Plus} onClick={addItem} disabled={list.length >= maxItems}>
          {addLabel}
        </Button>
        <Button variant="ghost" size="sm" icon={Sparkles} onClick={fillDefaults} disabled={list.length >= maxItems}>
          Preencher com exemplos padrão
        </Button>
      </div>
    </div>
  );
}

function CustomResponsesEditor({ items, onChange }) {
  const list = Array.isArray(items) ? items : [];
  const maxItems = 50;

  const addResponse = () => {
    if (list.length >= maxItems) return;
    onChange([...list, { trigger: '', response: '', match: 'contains' }]);
  };

  const updateResponse = (index, patch) => {
    onChange(list.map((item, itemIndex) => (itemIndex === index ? { ...item, ...patch } : item)));
  };

  const removeResponse = (index) => {
    onChange(list.filter((_, itemIndex) => itemIndex !== index));
  };

  return (
    <div className="custom-responses">
      <div className="form-section-head">
        <div>
          <h3 className="form-section-title">Respostas personalizadas</h3>
          <p className="form-section-hint">
            O bot responde automaticamente quando uma mensagem contém o gatilho (sem diferenciar maiúsculas) ou é
            exatamente igual a ele. Há um intervalo de 15 segundos por gatilho e canal.
          </p>
        </div>
        <Button variant="secondary" size="sm" icon={Plus} onClick={addResponse} disabled={list.length >= maxItems}>
          Adicionar resposta
        </Button>
      </div>

      {list.length === 0 ? (
        <div className="list-editor-empty">
          Nenhuma resposta personalizada configurada. Exemplo: gatilho <code>ping</code> → resposta <code>pong! 🏓</code>.
        </div>
      ) : (
        <div className="custom-response-list">
          {list.map((item, index) => (
            <div key={index} className="custom-response-card">
              <div className="custom-response-head">
                <span className="embed-field-index">Resposta {index + 1}</span>
                <IconButton label="Remover resposta" variant="danger" onClick={() => removeResponse(index)}>
                  <Trash2 size={15} />
                </IconButton>
              </div>
              <div className="form-grid three">
                <Field label="Gatilho" hint="Texto que dispara a resposta (até 100 caracteres).">
                  <TextInput
                    value={item.trigger || ''}
                    onChange={(event) => updateResponse(index, { trigger: event.target.value })}
                    maxLength={100}
                    placeholder="Ex.: bom dia"
                  />
                </Field>
                <Field label="Forma de comparação">
                  <Select
                    value={item.match === 'exact' ? 'exact' : 'contains'}
                    onChange={(event) => updateResponse(index, { match: event.target.value })}
                  >
                    <option value="contains">Contém o texto</option>
                    <option value="exact">Igual ao texto</option>
                  </Select>
                </Field>
                <Field label="Resposta" hint="Aceita variáveis como {user} e {server}.">
                  <TextInput
                    value={item.response || ''}
                    onChange={(event) => updateResponse(index, { response: event.target.value })}
                    maxLength={1000}
                    placeholder="Ex.: Bom dia, {user}!"
                  />
                </Field>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function CommunityForm({ m }) {
  const { config, updateConfig } = m;
  const facts = Array.isArray(config.facts) ? config.facts : [];
  const quotes = Array.isArray(config.quotes) ? config.quotes : [];
  const customResponses = Array.isArray(config.customResponses) ? config.customResponses : [];

  return (
    <div className="editor-layout">
      <div className="editor-main">
        <Card>
          <CardHeader
            title="Curiosidades e frases"
            description="Personalize o conteúdo dos comandos /curiosidade e /frase. Se uma lista ficar vazia, o bot usa as opções padrão."
            icon={Sparkles}
          />
          <div className="form-stack">
            <ListEditor
              title="Curiosidades"
              description="Exibidas aleatoriamente pelo comando /curiosidade."
              items={facts}
              onChange={(next) => updateConfig({ facts: next })}
              placeholder="Digite uma curiosidade..."
              addLabel="Adicionar curiosidade"
              defaultExamples={DEFAULT_FACTS}
              emptyHint="Nenhuma curiosidade personalizada. O bot usará as 10 curiosidades padrão enquanto a lista estiver vazia."
            />
            <ListEditor
              title="Frases"
              description="Exibidas aleatoriamente pelo comando /frase."
              items={quotes}
              onChange={(next) => updateConfig({ quotes: next })}
              placeholder="Digite uma frase..."
              addLabel="Adicionar frase"
              defaultExamples={DEFAULT_QUOTES}
              emptyHint="Nenhuma frase personalizada. O bot usará as 10 frases padrão enquanto a lista estiver vazia."
            />
          </div>
        </Card>

        <Card>
          <CardHeader
            title="Jogos e interações"
            description="Controle os jogos simples e as respostas automáticas do módulo Comunidade."
            icon={Gamepad2}
          />
          <Toggle
            checked={Boolean(config.gamesEnabled)}
            onChange={(gamesEnabled) => updateConfig({ gamesEnabled })}
            label="Habilitar jogos"
            description="Ativa /dado, /moeda, /8ball e /jokenpo para os membros."
          />

          <div className="divider" />

          <CustomResponsesEditor
            items={customResponses}
            onChange={(next) => updateConfig({ customResponses: next })}
          />
        </Card>
      </div>

      <aside className="editor-side">
        <Card>
          <CardHeader title="Comandos do módulo" icon={MessageCircle} />
          <div className="command-chip-list">
            <code>/curiosidade</code>
            <code>/frase</code>
            <code>/dado</code>
            <code>/moeda</code>
            <code>/8ball</code>
            <code>/jokenpo</code>
          </div>
          <p className="side-note">
            Os jogos só funcionam com o módulo ativado e a opção <strong>Habilitar jogos</strong> marcada.
          </p>
        </Card>

        <Card>
          <CardHeader title="Exemplo de resposta" icon={Filter} />
          <div className="chat-example">
            <div className="chat-bubble chat-bubble-user">
              <small>Membro</small>
              <p>bom dia pessoal!</p>
            </div>
            <div className="chat-bubble chat-bubble-bot">
              <small>BASIC</small>
              <p>Bom dia, @Membro! Que seu dia seja incrível. ☀️</p>
            </div>
          </div>
          <p className="side-note">
            Gatilho <code>bom dia</code> com comparação <strong>Contém o texto</strong>.
          </p>
        </Card>

        <Alert tone="info">
          Respostas são enviadas apenas uma vez a cada 15 segundos por gatilho e canal, evitando flood.
        </Alert>
      </aside>
    </div>
  );
}

export default function CommunityModule() {
  const validate = ({ config }) => {
    const responses = Array.isArray(config.customResponses) ? config.customResponses : [];
    const incomplete = responses.findIndex((item) => {
      const hasTrigger = Boolean(String(item?.trigger || '').trim());
      const hasResponse = Boolean(String(item?.response || '').trim());
      return hasTrigger !== hasResponse;
    });
    if (incomplete !== -1) {
      return `Preencha o gatilho e a resposta da resposta personalizada ${incomplete + 1}, ou remova-a.`;
    }
    return null;
  };

  return (
    <ModuleShell moduleKey="community" validate={validate}>
      {(m) => <CommunityForm m={m} />}
    </ModuleShell>
  );
}
