# Changelog

Todas as mudanças notáveis do BASIC são documentadas neste arquivo. O formato
segue o [Keep a Changelog](https://keepachangelog.com/pt-BR/1.1.0/) e o
versionamento segue o [SemVer](https://semver.org/lang/pt-BR/).

## [1.0.0] - 2026-12-21

### Adicionado

- Bot em **Node.js + discord.js v14** com 20 slash commands: 9 utilitários,
  7 de comunidade e 4 jogos.
- Painel administrativo em **React + Vite** com login OAuth2 do Discord,
  seleção de servidor, tema escuro, cor de destaque por servidor, layout
  responsivo e tratamento de bloqueio por plano.
- **11 módulos configuráveis pelo painel:** boas-vindas, despedida, autorole,
  cargos por botões, sugestões, enquetes, feedback, mensagens automáticas,
  comunidade, anúncios e registros.
- **Backend PHP 8.2+ sem framework** com API REST, OAuth2, sessão em cookie
  `HttpOnly`, proteção CSRF, verificação de `Origin`, autorização por
  dono/permissões do servidor e validação/sanitização por módulo.
- **Sistema de ativação por chaves permanentes** nos planos Bronze (6 módulos),
  Prata (9) e Ouro (11), com painel do proprietário em `/admin/keys` (gerar
  lotes, revogar, desvincular e listar chaves).
- **Banco MySQL/MariaDB** com 17 tabelas em `database/schema.sql` e migração
  idempotente em `database/migrate.php`.
- **Sincronização painel ↔ bot** sem reiniciar: API interna em `127.0.0.1` com
  `X-Internal-Secret` e recarga de cache por servidor.
- **Registros e auditoria:** histórico administrativo e registros de eventos do
  Discord (mensagens, membros, canais, cargos e moderação) com filtros no painel.
- **Instalação e operação:** `install.bat` e `start.bat` para Windows,
  `.env.example`, arquivos de deploy em `deploy/` (Nginx, systemd, backup
  diário, `.env` de produção), `LEIA-ME.txt` e `README.md` com o passo a passo
  de VPS, Discord Developer Portal e venda na GGMAX.
- **CI no GitHub Actions:** lint de PHP, verificação de sintaxe do bot e build
  do painel React a cada push e pull request.
- **Documentação do projeto:** `LICENSE` proprietária, `SECURITY.md` e este
  `CHANGELOG.md`.
