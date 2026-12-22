import { Link, Navigate, useParams } from 'react-router-dom';
import { ArrowLeft, Lock, Sparkles } from 'lucide-react';
import { MODULE_MAP } from '../constants/modules.js';
import { PLANS, planIncludes, planName, plansIncluding } from '../constants/plans.js';
import { useGuild } from '../contexts/GuildContext.jsx';
import { Badge, Card } from '../components/ui.jsx';
import { PageHeader } from '../components/Layout.jsx';
import GreetingModule from './modules/GreetingModule.jsx';
import AutoroleModule from './modules/AutoroleModule.jsx';
import RolesModule from './modules/RolesModule.jsx';
import SuggestionsModule from './modules/SuggestionsModule.jsx';
import PollsModule from './modules/PollsModule.jsx';
import FeedbackModule from './modules/FeedbackModule.jsx';
import AutoMessagesModule from './modules/AutoMessagesModule.jsx';
import CommunityModule from './modules/CommunityModule.jsx';
import AnnouncementsModule from './modules/AnnouncementsModule.jsx';
import LogsModule from './modules/LogsModule.jsx';

const MODULE_COMPONENTS = {
  autorole: AutoroleModule,
  roles: RolesModule,
  suggestions: SuggestionsModule,
  polls: PollsModule,
  feedback: FeedbackModule,
  automessages: AutoMessagesModule,
  community: CommunityModule,
  announcements: AnnouncementsModule,
  logs: LogsModule,
};

function PlanLocked({ moduleKey }) {
  const { guild, guildId } = useGuild();
  const module = MODULE_MAP[moduleKey];
  const availablePlans = plansIncluding(moduleKey);
  const currentPlanName = planName(guild.plan) || 'atual';

  return (
    <div className="page">
      <PageHeader
        eyebrow={`Plano ${currentPlanName}`}
        title={module.name}
        description={module.description}
      />

      <Card>
        <div className="plan-locked">
          <span className="plan-locked-icon">
            <Lock size={26} aria-hidden="true" />
          </span>
          <div className="plan-locked-copy">
            <Badge tone="warning" dot>Bloqueado no plano atual</Badge>
            <h2>Este módulo não está incluído no plano {currentPlanName}</h2>
            <p>
              O servidor <strong>{guild.name}</strong> está ativado no plano {currentPlanName}, que não inclui{' '}
              <strong>{module.name}</strong>. Para liberar este recurso, fale com o suporte e solicite a troca de plano
              do servidor.
            </p>

            {availablePlans.length > 0 && (
              <div className="plan-locked-plans">
                <span>Disponível nos planos:</span>
                <div>
                  {availablePlans.map((key) => (
                    <Badge key={key} tone="neutral" className={`badge-plan badge-plan-${key}`}>
                      <Sparkles size={12} aria-hidden="true" /> {PLANS[key].name}
                    </Badge>
                  ))}
                </div>
              </div>
            )}

            <div className="plan-locked-actions">
              <Link to={`/app/${guildId}/dashboard`} className="btn btn-primary btn-md">
                <ArrowLeft size={16} aria-hidden="true" />
                <span>Voltar para a visão geral</span>
              </Link>
            </div>
          </div>
        </div>
      </Card>
    </div>
  );
}

export default function ModulePage() {
  const { moduleKey } = useParams();
  const { guild, guildId } = useGuild();

  if (!MODULE_MAP[moduleKey]) {
    return <Navigate to={`/app/${guildId}/dashboard`} replace />;
  }

  if (!planIncludes(guild.plan, moduleKey)) {
    return <PlanLocked moduleKey={moduleKey} />;
  }

  if (moduleKey === 'welcome' || moduleKey === 'leave') {
    return <GreetingModule moduleKey={moduleKey} />;
  }

  const Component = MODULE_COMPONENTS[moduleKey];
  if (!Component) {
    return <Navigate to={`/app/${guildId}/dashboard`} replace />;
  }

  return <Component />;
}
