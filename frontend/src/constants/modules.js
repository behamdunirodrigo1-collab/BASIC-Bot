export const MODULE_DEFINITIONS = [
  {
    key: 'welcome',
    name: 'Boas-vindas',
    description: 'Mensagem personalizada quando um membro entra no servidor.',
    icon: 'UserPlus',
    category: 'Membros',
    group: 'Membros',
  },
  {
    key: 'leave',
    name: 'Despedida',
    description: 'Mensagem personalizada quando um membro sai do servidor.',
    icon: 'LogOut',
    category: 'Membros',
    group: 'Membros',
  },
  {
    key: 'autorole',
    name: 'Autorole',
    description: 'Atribui cargos automaticamente aos novos membros.',
    icon: 'ShieldCheck',
    category: 'Membros',
    group: 'Membros',
  },
  {
    key: 'roles',
    name: 'Cargos por botões',
    description: 'Painéis de cargos por botões, menu de seleção ou reações.',
    icon: 'MousePointerClick',
    category: 'Membros',
    group: 'Membros',
  },
  {
    key: 'suggestions',
    name: 'Sugestões',
    description: 'Receba sugestões com votação, aprovação e rejeição.',
    icon: 'Lightbulb',
    category: 'Comunidade',
    group: 'Comunidade',
  },
  {
    key: 'polls',
    name: 'Enquetes',
    description: 'Crie enquetes com votação por botões ou menu.',
    icon: 'BarChart3',
    category: 'Comunidade',
    group: 'Comunidade',
  },
  {
    key: 'feedback',
    name: 'Feedback',
    description: 'Canal para membros enviarem feedback à equipe.',
    icon: 'MessageSquare',
    category: 'Comunidade',
    group: 'Comunidade',
  },
  {
    key: 'automessages',
    name: 'Mensagens automáticas',
    description: 'Envie mensagens em intervalos regulares.',
    icon: 'Clock',
    category: 'Comunidade',
    group: 'Comunidade',
  },
  {
    key: 'community',
    name: 'Comunidade',
    description: 'Curiosidades, frases, jogos e respostas personalizadas.',
    icon: 'Sparkles',
    category: 'Comunidade',
    group: 'Comunidade',
  },
  {
    key: 'announcements',
    name: 'Anúncios',
    description: 'Editor de embeds para publicar anúncios no Discord.',
    icon: 'Megaphone',
    category: 'Utilidades',
    group: 'Utilidades',
  },
  {
    key: 'logs',
    name: 'Registros',
    description: 'Envie o histórico de alterações administrativas para um canal.',
    icon: 'ScrollText',
    category: 'Sistema',
    group: 'Sistema',
  },
];

export const MODULE_MAP = Object.fromEntries(MODULE_DEFINITIONS.map((item) => [item.key, item]));

export const NAV_GROUPS = [
  {
    label: 'Geral',
    items: [{ key: 'dashboard', name: 'Visão geral', icon: 'LayoutDashboard', type: 'page' }],
  },
  {
    label: 'Membros',
    items: MODULE_DEFINITIONS.filter((item) => item.group === 'Membros').map((item) => ({
      ...item,
      type: 'module',
    })),
  },
  {
    label: 'Comunidade',
    items: MODULE_DEFINITIONS.filter((item) => item.group === 'Comunidade').map((item) => ({
      ...item,
      type: 'module',
    })),
  },
  {
    label: 'Utilidades',
    items: MODULE_DEFINITIONS.filter((item) => item.group === 'Utilidades').map((item) => ({
      ...item,
      type: 'module',
    })),
  },
  {
    label: 'Sistema',
    items: [
      ...MODULE_DEFINITIONS.filter((item) => item.group === 'Sistema').map((item) => ({
        ...item,
        type: 'module',
      })),
      { key: 'settings', name: 'Configurações', icon: 'Settings', type: 'page' },
    ],
  },
];

export const MODE_LABELS = {
  buttons: 'Botões',
  select: 'Menu de seleção',
  reaction: 'Reações',
};

export const BUTTON_STYLE_LABELS = {
  primary: 'Primário (azul)',
  secondary: 'Secundário (cinza)',
  success: 'Sucesso (verde)',
  danger: 'Perigo (vermelho)',
};
