import { Navigate, useParams } from 'react-router-dom';
import { MODULE_MAP } from '../constants/modules.js';
import { useGuild } from '../contexts/GuildContext.jsx';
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

export default function ModulePage() {
  const { moduleKey } = useParams();
  const { guildId } = useGuild();

  if (!MODULE_MAP[moduleKey]) {
    return <Navigate to={`/app/${guildId}/dashboard`} replace />;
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
