'use strict';

/**
 * Valores padrão dos módulos.
 * IMPORTANTE: mantenha este arquivo em sincronia com backend/config/modules.php.
 */
const MODULE_DEFAULTS = {
  welcome: {
    defaultEnabled: false,
    config: {
      channelId: null,
      message: 'Olá {user}, seja bem-vindo(a) ao **{server}**!',
      embed: true,
      title: 'Bem-vindo(a)!',
      color: '#5865F2',
      image: '',
      thumbnail: '{user.avatar}',
      footer: '{server} • {memberCount} membros',
    },
  },
  leave: {
    defaultEnabled: false,
    config: {
      channelId: null,
      message: '**{user.name}** saiu do servidor. Até logo!',
      embed: true,
      title: 'Até logo!',
      color: '#ED4245',
      image: '',
      thumbnail: '{user.avatar}',
      footer: '{server} • {memberCount} membros',
    },
  },
  autorole: {
    defaultEnabled: false,
    config: {
      roleIds: [],
      includeBots: false,
    },
  },
  roles: {
    defaultEnabled: false,
    config: {},
  },
  suggestions: {
    defaultEnabled: false,
    config: {
      channelId: null,
      approvedChannelId: null,
      rejectedChannelId: null,
      upLabel: 'Apoiar',
      downLabel: 'Não apoio',
      message: 'Nova sugestão de {user}',
      color: '#5865F2',
      anonymous: false,
      staffReview: true,
    },
  },
  polls: {
    defaultEnabled: false,
    config: {
      channelId: null,
    },
  },
  feedback: {
    defaultEnabled: false,
    config: {
      channelId: null,
      title: 'Feedback recebido',
      message: 'Obrigado por enviar seu feedback!',
      color: '#5865F2',
    },
  },
  automessages: {
    defaultEnabled: false,
    config: {
      intervalMinutes: 60,
    },
  },
  community: {
    defaultEnabled: false,
    config: {
      facts: [],
      quotes: [],
      gamesEnabled: true,
      customResponses: [],
    },
  },
  announcements: {
    defaultEnabled: false,
    config: {
      channelId: null,
    },
  },
  logs: {
    defaultEnabled: false,
    config: {
      channelId: null,
      settings: true,
      members: true,
    },
  },
};

const DEFAULT_FACTS = [
  'O mel é o único alimento produzido por insetos que os humanos consomem.',
  'Um dia em Vênus dura mais do que um ano venusiano.',
  'Os polvos têm três corações.',
  'O som viaja cerca de quatro vezes mais rápido na água do que no ar.',
  'Bananas são tecnicamente bagas, mas morangos não são.',
  'A Torre Eiffel pode ficar cerca de 15 cm mais alta no verão por causa da dilatação térmica.',
  'Formigas não têm pulmões; elas respiram por pequenos orifícios chamados espiráculos.',
  'O cérebro humano usa cerca de 20% de toda a energia do corpo.',
  'Existem mais estrelas no universo observável do que grãos de areia na Terra.',
  'O coração de uma baleia-azul pode pesar mais de 600 kg.',
];

const DEFAULT_QUOTES = [
  'A persistência é o caminho do êxito. — Charles Chaplin',
  'Não é o mais forte que sobrevive, nem o mais inteligente, mas o que melhor se adapta. — Leon Megginson',
  'A melhor forma de prever o futuro é criá-lo. — Peter Drucker',
  'Tudo o que um sonho precisa para ser realizado é alguém que acredite que ele possa ser realizado. — Roberto Shinyashiki',
  'A jornada de mil milhas começa com um único passo. — Lao-Tsé',
  'O sucesso é a soma de pequenos esforços repetidos dia após dia. — Robert Collier',
  'Não espere por oportunidades, crie-as. — George Bernard Shaw',
  'Acredite que você pode e você já estará no meio do caminho. — Theodore Roosevelt',
  'A disciplina é a ponte entre metas e realizações. — Jim Rohn',
  'Grandes coisas nunca vêm de zonas de conforto. — Autor desconhecido',
];

const EIGHTBALL = [
  'Com certeza.',
  'Sem dúvidas.',
  'Sim, definitivamente.',
  'Pode contar com isso.',
  'Sim.',
  'Provavelmente sim.',
  'Tudo indica que sim.',
  'As perspectivas são boas.',
  'Pergunte novamente mais tarde.',
  'Melhor não responder agora.',
  'Não posso prever agora.',
  'Concentre-se e pergunte de novo.',
  'Não conte com isso.',
  'Minha resposta é não.',
  'Provavelmente não.',
  'As perspectivas não são boas.',
  'Muito duvidoso.',
  'Definitivamente não.',
];

module.exports = {
  MODULE_DEFAULTS,
  DEFAULT_FACTS,
  DEFAULT_QUOTES,
  EIGHTBALL,
};
