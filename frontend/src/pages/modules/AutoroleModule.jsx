import { ShieldAlert, ShieldCheck, Sparkles } from 'lucide-react';
import ModuleShell from '../../components/ModuleShell.jsx';
import { RoleMultiSelect } from '../../components/RoleSelect.jsx';
import { Alert, Card, CardHeader, Toggle } from '../../components/ui.jsx';

function AutoroleForm({ m }) {
  const { config, updateConfig } = m;

  return (
    <div className="editor-layout">
      <div className="editor-main">
        <Card>
          <CardHeader
            title="Cargos automáticos"
            description="Escolha os cargos que todo novo membro receberá ao entrar no servidor."
            icon={ShieldCheck}
          />
          <RoleMultiSelect
            id="autorole-roles"
            label="Cargos para novos membros"
            value={Array.isArray(config.roleIds) ? config.roleIds : []}
            onChange={(roleIds) => updateConfig({ roleIds })}
            max={10}
            hint="Até 10 cargos. Cargos integrados (de bots) e @everyone não podem ser atribuídos."
          />
          <div className="form-stack">
            <Toggle
              checked={Boolean(config.includeBots)}
              onChange={(includeBots) => updateConfig({ includeBots })}
              label="Aplicar também a bots"
              description="Quando desativado, apenas membros humanos recebem os cargos automáticos."
            />
          </div>
        </Card>

        <Alert tone="warning" title="Hierarquia de cargos">
          O cargo do BASIC precisa estar <strong>acima</strong> dos cargos selecionados, e o bot precisa da permissão
          <strong> Gerenciar Cargos</strong> no servidor. Cargos acima do bot serão ignorados silenciosamente.
        </Alert>
      </div>

      <aside className="editor-side">
        <Card>
          <CardHeader title="Como funciona" icon={Sparkles} />
          <ul className="info-bullets">
            <li>O autorole é executado no momento em que um membro entra no servidor.</li>
            <li>Todos os cargos marcados são aplicados de uma vez, respeitando a hierarquia.</li>
            <li>Se o membro já tiver o cargo, nada acontece.</li>
            <li>Os cargos são salvos em <code>guild_modules</code> e aplicados sem reiniciar o bot.</li>
          </ul>
        </Card>
        <Card className="mini-tip-card">
          <div className="mini-tip">
            <ShieldAlert size={18} aria-hidden="true" />
            <p>Evite cargos administrativos no autorole. Prefira cargos de apresentação, avisos ou boas-vindas.</p>
          </div>
        </Card>
      </aside>
    </div>
  );
}

export default function AutoroleModule() {
  const validate = ({ enabled, config }) => {
    if (enabled && (!Array.isArray(config.roleIds) || config.roleIds.length === 0)) {
      return 'Selecione pelo menos um cargo antes de ativar o autorole.';
    }
    return null;
  };

  return (
    <ModuleShell moduleKey="autorole" validate={validate}>
      {(m) => <AutoroleForm m={m} />}
    </ModuleShell>
  );
}
