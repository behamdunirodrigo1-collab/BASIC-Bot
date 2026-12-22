<?php
declare(strict_types=1);

/**
 * Planos de ativação permanentes.
 * IMPORTANTE: mantenha em sincronia com:
 *   - bot/src/utils/plans.js
 *   - frontend/src/constants/plans.js
 *   - database/schema.sql (coluna plan)
 */
return [
    'bronze' => [
        'name' => 'Bronze',
        'description' => 'Para começar com organização e boas-vindas.',
        'modules' => [
            'welcome',
            'leave',
            'autorole',
            'roles',
            'announcements',
            'logs',
        ],
    ],
    'prata' => [
        'name' => 'Prata',
        'description' => 'Tudo do Bronze + engajamento da comunidade.',
        'modules' => [
            'welcome',
            'leave',
            'autorole',
            'roles',
            'announcements',
            'logs',
            'suggestions',
            'polls',
            'feedback',
        ],
    ],
    'ouro' => [
        'name' => 'Ouro',
        'description' => 'Todos os módulos, incluindo automações e comunidade.',
        'modules' => [
            'welcome',
            'leave',
            'autorole',
            'roles',
            'announcements',
            'logs',
            'suggestions',
            'polls',
            'feedback',
            'automessages',
            'community',
        ],
    ],
];
