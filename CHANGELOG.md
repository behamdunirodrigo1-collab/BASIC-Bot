# Changelog

Todas as mudanças notáveis do BASIC são documentadas neste arquivo. O formato
segue o [Keep a Changelog](https://keepachangelog.com/pt-BR/1.1.0/) e o
versionamento segue o [SemVer](https://semver.org/lang/pt-BR/).

## [1.1.1] - 2026-12-22

### Corrigido

- Isolamento por servidor (`guild_id`) nas escritas e consultas de painéis de
  cargos, mensagens automáticas, enquetes, sugestões e feedback no backend e no
  bot; IDs de outro servidor passam a ser rejeitados.
- `Validator` rejeita arrays, objetos e booleanos em campos escalares (IDs,
  cor, URL e imagem) com erro de validação em vez de erro interno.
- `ModuleService` preserva `enabled` e `config` quando apenas um dos campos é
  enviado em um `PUT` parcial.
- Painéis de cargos: limites de 20 cargos no modo reação e 25 nos demais,
  fallback de 20 emojis distintos para reações e bloqueio de cargos integrados
  e `@everyone` também ao reagir.
- Enquetes: criação com transação, votação unificada para botões e menu,
  limpeza do registro se o envio ao Discord falhar e validação de pergunta vazia.
- Sugestões e feedback: rejeição de texto só com espaços, escritas escopadas
  por servidor e limpeza do registro órfão se o envio ao Discord falhar.
- Mensagens automáticas: intervalo calculado no banco, rodízio que continua
  após mensagens inválidas, estado atualizado só após envio bem-sucedido e
  avisos de falha sem repetição.
- Status online do bot calculado no SQL em `/api/health`, na lista de
  servidores e na visão geral; `/status` do bot consulta o banco de verdade.
- API interna do bot: comparação de segredo em tempo constante e validação de
  corpo e `guildId` em `POST /reload`.
- Logout: cookie removido com os mesmos atributos (`HttpOnly`, `SameSite`,
  `Secure`) e validação de `Origin` aplicada também a `/auth/logout`.
- Frontend: respostas antigas ignoradas ao trocar de servidor/rota e falha ao
  carregar configurações gerais passa a ser informada no aviso de erro.

### Removido

- Código, estilos e exports sem uso no frontend e no bot.

## [1.1.0] - 2026-12-22

### Removido

- Sistema de planos e ativação por chaves: planos Bronze, Prata e Ouro, chaves
  permanentes, telas de ativação e administração de chaves, verificações de
  plano na API, no bot e no painel, além de `OWNER_DISCORD_ID`.
- Tabela `activation_keys`, colunas de ativação em `guilds` e índice
  `idx_guilds_plan` do schema.

### Alterado

- Todos os 11 módulos ficam disponíveis para qualquer servidor com o bot,
  bastando ativar o módulo no painel.
- `database/migrate.php` agora remove a estrutura antiga de ativação em bancos
  já existentes.
- Documentação, comentários e mensagens do código foram simplificados.

## [1.0.0] - 2026-12-21

### Adicionado

- Bot em **Node.js + discord.js v14** com 20 slash commands: 9 utilitários,
  7 de comunidade e 4 jogos.
- Painel administrativo em **React + Vite** com login OAuth2 do Discord,
  seleção de servidor, tema escuro, cor de destaque por servidor e layout
  responsivo.
- **11 módulos configuráveis pelo painel:** boas-vindas, despedida, autorole,
  cargos por botões, sugestões, enquetes, feedback, mensagens automáticas,
  comunidade, anúncios e registros.
- **Backend PHP 8.2+ sem framework** com API REST, OAuth2, sessão em cookie
  `HttpOnly`, proteção CSRF, verificação de `Origin`, autorização por
  dono/permissões do servidor e validação/sanitização por módulo.
- **Banco MySQL/MariaDB** com schema completo em `database/schema.sql` e
  migração idempotente em `database/migrate.php`.
- **Sincronização painel ↔ bot** sem reiniciar: API interna em `127.0.0.1` com
  `X-Internal-Secret` e recarga de cache por servidor.
- **Registros e auditoria:** histórico administrativo e registros de eventos do
  Discord (mensagens, membros, canais, cargos e moderação) com filtros no painel.
- **Instalação e operação:** `install.bat` e `start.bat` para Windows,
  `.env.example`, arquivos de deploy em `deploy/` (Nginx, systemd, backup
  diário e `.env` de produção), `LEIA-ME.txt` e `README.md` com o passo a passo
  de instalação e VPS.
- **CI no GitHub Actions:** lint de PHP, verificação de sintaxe do bot e build
  do painel React a cada push e pull request.
- **Documentação do projeto:** `LICENSE` proprietária, `SECURITY.md` e este
  `CHANGELOG.md`.
