<?php
declare(strict_types=1);

return [
    'welcome' => [
        'name' => 'Boas-vindas',
        'description' => 'Mensagem personalizada quando um membro entra no servidor.',
        'icon' => 'UserPlus',
        'category' => 'Membros',
        'defaultConfig' => [
            'channelId' => null,
            'message' => 'Olá {user}, seja bem-vindo(a) ao **{server}**!',
            'embed' => true,
            'title' => 'Bem-vindo(a)!',
            'color' => '#5865F2',
            'image' => '',
            'thumbnail' => '{user.avatar}',
            'footer' => '{server} • {memberCount} membros',
        ],
    ],
    'leave' => [
        'name' => 'Despedida',
        'description' => 'Mensagem personalizada quando um membro sai do servidor.',
        'icon' => 'LogOut',
        'category' => 'Membros',
        'defaultConfig' => [
            'channelId' => null,
            'message' => '**{user.name}** saiu do servidor. Até logo!',
            'embed' => true,
            'title' => 'Até logo!',
            'color' => '#ED4245',
            'image' => '',
            'thumbnail' => '{user.avatar}',
            'footer' => '{server} • {memberCount} membros',
        ],
    ],
    'autorole' => [
        'name' => 'Autorole',
        'description' => 'Atribui cargos automaticamente aos novos membros.',
        'icon' => 'ShieldCheck',
        'category' => 'Membros',
        'defaultConfig' => [
            'roleIds' => [],
            'includeBots' => false,
        ],
    ],
    'roles' => [
        'name' => 'Cargos por botões',
        'description' => 'Painéis de cargos por botões, menu de seleção ou reações.',
        'icon' => 'MousePointerClick',
        'category' => 'Membros',
        'defaultConfig' => [],
    ],
    'suggestions' => [
        'name' => 'Sugestões',
        'description' => 'Receba sugestões com votação, aprovação e rejeição.',
        'icon' => 'Lightbulb',
        'category' => 'Comunidade',
        'defaultConfig' => [
            'channelId' => null,
            'approvedChannelId' => null,
            'rejectedChannelId' => null,
            'upLabel' => 'Apoiar',
            'downLabel' => 'Não apoio',
            'message' => 'Nova sugestão de {user}',
            'color' => '#5865F2',
            'anonymous' => false,
            'staffReview' => true,
        ],
    ],
    'polls' => [
        'name' => 'Enquetes',
        'description' => 'Crie enquetes com votação por botões ou menu.',
        'icon' => 'BarChart3',
        'category' => 'Comunidade',
        'defaultConfig' => [
            'channelId' => null,
        ],
    ],
    'feedback' => [
        'name' => 'Feedback',
        'description' => 'Canal para membros enviarem feedback à equipe.',
        'icon' => 'MessageSquare',
        'category' => 'Comunidade',
        'defaultConfig' => [
            'channelId' => null,
            'title' => 'Feedback recebido',
            'message' => 'Obrigado por enviar seu feedback!',
            'color' => '#5865F2',
        ],
    ],
    'automessages' => [
        'name' => 'Mensagens automáticas',
        'description' => 'Envie mensagens em intervalos regulares.',
        'icon' => 'Clock',
        'category' => 'Comunidade',
        'defaultConfig' => [
            'intervalMinutes' => 60,
        ],
    ],
    'community' => [
        'name' => 'Comunidade',
        'description' => 'Curiosidades, frases, jogos e respostas personalizadas.',
        'icon' => 'Sparkles',
        'category' => 'Comunidade',
        'defaultConfig' => [
            'facts' => [],
            'quotes' => [],
            'gamesEnabled' => true,
            'customResponses' => [],
        ],
    ],
    'announcements' => [
        'name' => 'Anúncios',
        'description' => 'Editor de embeds para publicar anúncios no Discord.',
        'icon' => 'Megaphone',
        'category' => 'Utilidades',
        'defaultConfig' => [
            'channelId' => null,
        ],
    ],
    'logs' => [
        'name' => 'Registros',
        'description' => 'Envie o histórico de alterações administrativas para um canal.',
        'icon' => 'ScrollText',
        'category' => 'Sistema',
        'defaultConfig' => [
            'channelId' => null,
            'settings' => true,
            'members' => true,
        ],
    ],
];
