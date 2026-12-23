# BASIC — Bot para Discord com painel administrativo

[![CI](https://github.com/behamdunirodrigo1-collab/BASIC-Bot/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/behamdunirodrigo1-collab/BASIC-Bot/actions/workflows/ci.yml)
[![Licença](https://img.shields.io/badge/licen%C3%A7a-propriet%C3%A1ria-red)](LICENSE)
[![Node.js](https://img.shields.io/badge/Node.js-%3E%3D18-339933?logo=node.js&logoColor=white)](https://nodejs.org)
[![PHP](https://img.shields.io/badge/PHP-%3E%3D8.2-777BB4?logo=php&logoColor=white)](https://www.php.net)
[![React](https://img.shields.io/badge/React-18-61DAFB?logo=react&logoColor=black)](https://react.dev)
[![discord.js](https://img.shields.io/badge/discord.js-v14-5865F2?logo=discord.js&logoColor=white)](https://discord.js.org)
[![MySQL/MariaDB](https://img.shields.io/badge/MySQL%2FMariaDB-4479A1?logo=mysql&logoColor=white)](https://mariadb.org)

O BASIC é um bot multifuncional para Discord com um painel web. Pelo painel você
configura boas-vindas, despedida, autorole, painéis de cargos, sugestões, enquetes,
feedback, mensagens automáticas, conteúdo de comunidade, anúncios e registros sem
editar arquivos nem reiniciar o bot.

**Stack:** Node.js + Discord.js v14 (JavaScript) · React + JSX + CSS3 + Lucide Icons ·
PHP 8.2+ (API REST + OAuth2, sem framework) · MySQL/MariaDB.

---

## Sumário

- [Como funciona](#como-funciona)
- [Funcionalidades](#funcionalidades)
- [Comandos do bot](#comandos-do-bot)
- [Estrutura de pastas](#estrutura-de-pastas)
- [Requisitos](#requisitos)
- [Instalação rápida (Windows)](#instalação-rápida-windows)
- [Configuração do Discord Developer Portal](#configuração-do-discord-developer-portal)
- [Banco de dados](#banco-de-dados)
- [Variáveis de ambiente](#variáveis-de-ambiente)
- [Execução manual](#execução-manual)
- [Primeiros passos no painel](#primeiros-passos-no-painel)
- [API REST](#api-rest)
- [Segurança](#segurança)
- [Solução de problemas](#solução-de-problemas)
- [Produção — Deploy em VPS (passo a passo)](#produção--deploy-em-vps-passo-a-passo)
- [Changelog](CHANGELOG.md)
- [Licença](#licença)

---

## Como funciona

```text
Navegador
   │  http://localhost:5173
   ▼
Painel React (Vite :5173) ── /api e /auth (proxy) ──▶ API PHP (:8000) ──▶ MySQL
                                                          │
                                                          ├─ REST do Discord (token do bot)
                                                          └─ POST /reload (X-Internal-Secret)
                                                                 ▲
Discord ◀── Gateway/REST ──▶ Bot Node.js (discord.js) ──▶ MySQL   │
                                   └── API interna (:3001) ───────┘
```

- **Login:** o OAuth2 do Discord (`identify guilds`) é feito pela API PHP. A sessão fica
  em um cookie `BASIC_SESSION` (`HttpOnly`, `SameSite=Lax`) e os tokens nunca chegam ao
  navegador.
- **Acesso aos servidores:** o painel lista apenas servidores em que o usuário é dono ou
  tem as permissões `Administrador`/`Gerenciar Servidor` e onde o bot está presente. O
  bot cadastra o servidor ao entrar e mantém a lista sincronizada.
- **Configuração por servidor:** cada servidor tem seus próprios módulos e configurações
  salvos no banco pelo `guild_id`. Todos os 11 módulos ficam disponíveis; cada um é
  ligado ou desligado individualmente no painel.
- **Sem reiniciar:** ao salvar algo, a API PHP chama a API interna do bot
  (`POST /reload` com `X-Internal-Secret`) para limpar o cache daquele servidor. Se a
  chamada falhar, o cache expira sozinho em até 60 segundos.
- **Ações no Discord:** a API usa o token do bot para publicar anúncios e criar/editar
  painéis de cargos. O bot mantém os `customId` persistentes e responde às interações
  (botões, menus e reações).
- **Desenvolvimento:** o Vite faz proxy de `/api` e `/auth` para `http://127.0.0.1:8000`,
  então painel e API ficam na mesma origem e o cookie de sessão funciona sem CORS.

---

## Funcionalidades

### Módulos do painel

Todos os módulos vêm desativados por padrão e são configurados em páginas próprias:

| Módulo | Chave | O que faz |
| --- | --- | --- |
| Boas-vindas | `welcome` | Mensagem personalizada quando um membro entra: texto, embed, título, cor, imagem, miniatura, rodapé e variáveis. |
| Despedida | `leave` | Mesmo editor de boas-vindas, enviado quando um membro sai. |
| Autorole | `autorole` | Atribui cargos automaticamente a novos membros (com opção de incluir bots). |
| Cargos por botões | `roles` | Cria painéis de cargos nos modos botões, menu de seleção e reações, com publicação e republicação pelo painel. |
| Sugestões | `suggestions` | Canal de sugestões com votos, revisão pela equipe e canais de aprovadas/rejeitadas. |
| Enquetes | `polls` | Enquetes com votação por botões ou menu e resultados no painel. |
| Feedback | `feedback` | Membros enviam feedback pelo comando `/feedback`; a equipe acompanha no painel e marca como resolvido por um botão no Discord. |
| Mensagens automáticas | `automessages` | Sequência de mensagens (texto e/ou embed) enviadas em rodízio em um intervalo configurável (5 min a 7 dias). |
| Comunidade | `community` | Curiosidades, frases, jogos e respostas personalizadas a mensagens do chat. |
| Anúncios | `announcements` | Editor de embed com pré-visualização e publicação imediata no canal. |
| Registros | `logs` | Envia ao canal registros de alterações administrativas e de entradas/saídas de membros (opcional) e mantém o histórico administrativo no painel. |

### Painel administrativo

- Login com Discord, seleção de servidor, tema escuro e cor de destaque por servidor.
- Visão geral com estatísticas, estado do bot, módulos, atalhos e atividades recentes.
- Seletores de canal (apenas canais de texto/anúncios) e de cargos, com validação e busca.
- Editor de embeds com pré-visualização em estilo Discord e Markdown.
- Botões de ativar/desativar por módulo, formulários com rascunho, detecção de alterações
  não salvas, descarte e confirmação antes de ações destrutivas.
- Toasts de sucesso/erro, estados de carregamento, erros e listas vazias.
- Layout responsivo para desktop, tablet e celular.

### Recursos do bot

- Slash commands registrados automaticamente ao iniciar (globais ou em um servidor via
  `GUILD_ID`).
- `/painel` com verificação de permissão, embed e botão **Abrir painel**.
- Configurações em cache (60 s) com recarga imediata pela API interna autenticada.
- Agendador de mensagens automáticas persistido no banco.
- Registro de status do bot (`bot_status`) exibido no painel.
- Tratamento centralizado de erros e respostas amigáveis nas interações.

---

## Comandos do bot

Comandos marcados com 🔒 exigem a permissão **Gerenciar Servidor**. Os comandos de
comunidade dependem do módulo correspondente estar ativo no servidor. Os comandos de
**Utilidades** funcionam sempre.

### Utilidades

| Comando | Descrição |
| --- | --- |
| `/ajuda` | Lista todos os comandos disponíveis do BASIC. |
| `/painel` 🔒 | Envia o embed com o botão **Abrir painel**. |
| `/usuario [membro]` | Mostra informações sobre um membro. |
| `/servidor` | Mostra informações detalhadas do servidor. |
| `/canais` | Lista os canais do servidor por categoria. |
| `/cargos` | Lista os cargos do servidor. |
| `/membros` | Mostra a contagem de membros do servidor. |
| `/avatar [usuario]` | Exibe o avatar (e o banner) de um usuário. |
| `/status` | Mostra o status e as estatísticas do bot. |

### Comunidade

| Comando | Descrição | Depende de |
| --- | --- | --- |
| `/sugerir sugestao` | Envia uma sugestão para o servidor. | Módulo **Sugestões** ativo |
| `/enquete pergunta [opcoes] [canal]` | Cria uma enquete com votação por botões ou menu. | Módulo **Enquetes** ativo |
| `/feedback mensagem` | Envia um feedback para a equipe. | Módulo **Feedback** ativo |
| `/curiosidade` | Mostra uma curiosidade aleatória. | Módulo **Comunidade** ativo |
| `/frase` | Mostra uma frase aleatória. | Módulo **Comunidade** ativo |
| `/anunciar canal titulo mensagem [cor] [imagem]` 🔒 | Publica um anúncio em formato de embed. | Canal informado |
| `/cargo-painel canal tipo titulo cargos [descricao] [placeholder]` 🔒 | Cria um painel de cargos (botões, menu ou reações). | Permissão de gerenciar cargos |

### Jogos

| Comando | Descrição |
| --- | --- |
| `/moeda` | Joga uma moeda para o alto. |
| `/dado [faces]` | Rola um dado com a quantidade de faces escolhida. |
| `/jokenpo escolha` | Joga pedra, papel e tesoura contra o bot. |
| `/8ball pergunta` | Faz uma pergunta para a bola mágica. |

Os jogos fazem parte do módulo **Comunidade** e precisam da opção **Habilitar jogos**
marcada.

### Variáveis de mensagem (boas-vindas, despedida, sugestões)

`{user}` · `{user.name}` · `{user.tag}` · `{user.id}` · `{user.avatar}` · `{server}` ·
`{server.id}` · `{server.icon}` · `{memberCount}` · `{createdAt}` · `{joinedAt}`

---

## Estrutura de pastas

```text
BASIC/
├─ .github/workflows/ci.yml    CI: lint de PHP, sintaxe do bot e build do painel
├─ bot/                       Bot Discord.js v14 (CommonJS, JavaScript)
│  ├─ index.js                Ponto de entrada: carrega comandos/eventos e conecta ao Discord
│  ├─ package.json
│  └─ src/
│     ├─ commands/            utility/, community/, games/
│     ├─ events/              ready, interactionCreate, guildCreate/Delete, membros, ...
│     ├─ handlers/            loadCommands, loadEvents, deployCommands
│     ├─ services/            config (cache + TTL), database, guilds, internalServer, scheduler
│     ├─ systems/             welcome, leave, autorole, rolePanels, suggestions, polls,
│     │                       feedback, automessages, community, logs
│     └─ utils/               defaults, embeds, variables, channels, logger, errors
├─ backend/                   API PHP 8.2+ (sem framework, autoload PSR-4 próprio)
│  ├─ public/index.php        Front controller (CORS, CSRF, sessão, rotas)
│  ├─ router.php              Router para o servidor embutido do PHP
│  ├─ config/modules.php      Metadados e padrões dos módulos
│  └─ src/
│     ├─ Controllers/         Auth, Server, Module, RolePanel, Announcement, AutoMessage,
│     │                       Content, Health
│     ├─ Services/            Auth, DiscordApi, Module, Settings, RolePanel, Announcement,
│     │                       AutoMessage, Log, BotNotifier, Validator, Env, ...
│     ├─ Middleware/Auth.php  Sessão, CSRF e autorização por servidor
│     ├─ Http/                Request, Response, Router
│     ├─ Database/Database.php
│     └─ Routes/api.php       Definição de todas as rotas
├─ frontend/                  Painel React + Vite
│  ├─ src/
│  │  ├─ pages/               Login, Servers, Dashboard, GeneralSettings, ModulePage e modules/
│  │  ├─ components/          Layout, ui, EmbedEditor, EmbedPreview, ChannelSelect, RoleSelect, modais
│  │  ├─ contexts/            AuthContext, GuildContext, ToastContext
│  │  ├─ hooks/               useModule, useResource
│  │  ├─ services/            api.js, format.js
│  │  ├─ constants/           modules, community, icons
│  │  └─ styles/              base.css, layout.css, components.css, pages.css
│  ├─ vite.config.js          Proxy /api e /auth → 127.0.0.1:8000
│  └─ package.json
├─ database/
│  ├─ schema.sql              Estrutura completa do banco (16 tabelas)
│  └─ migrate.php             Migração idempotente para bancos já existentes (CLI)
├─ deploy/                    Arquivos de produção para VPS
│  ├─ env.production.example  Modelo de .env de produção
│  ├─ nginx-basic.conf        Site Nginx (painel + /api + /auth → PHP-FPM)
│  ├─ basic-bot.service       Serviço systemd do bot
│  ├─ backup-basic.sh         Script de backup diário do banco
│  ├─ basic-backup.service    Unidade systemd do backup
│  └─ basic-backup.timer      Timer diário (03:00) do backup
├─ .env.example               Modelo de variáveis de ambiente
├─ CHANGELOG.md               Histórico de versões
├─ LICENSE                    Licença proprietária (todos os direitos reservados)
├─ SECURITY.md                Política de segurança e canal de denúncia
├─ install.bat                Instalação no Windows (dependências, .env e build)
├─ start.bat                  Inicia API PHP, bot e painel no Windows
├─ LEIA-ME.txt                Guia rápido de instalação
└─ README.md
```

---

## Requisitos

- **Node.js 18+** e npm.
- **PHP 8.2+** com as extensões `pdo`, `pdo_mysql`, `curl`, `json`, `mbstring` e `openssl`.
  O projeto não usa framework nem Composer; o autoload é próprio.
- **MySQL 8+** ou **MariaDB 10.5+**.
- Uma aplicação no **Discord Developer Portal** com bot e OAuth2 configurados.
- No Windows, o XAMPP em `C:\xampp` é detectado automaticamente (`install.bat`/`start.bat`)
  quando `php` não está no `PATH`.

---

## Instalação rápida (Windows)

1. **Execute `install.bat`** (duplo clique). Ele verifica Node.js, npm e PHP (incluindo
   `pdo_mysql`), cria `.env` a partir de `.env.example`, instala as dependências de
   `bot/` e `frontend/` e gera o build em `frontend/dist`.

2. **Edite o `.env`** na raiz do projeto com os dados do bot e do banco (veja
   [Variáveis de ambiente](#variáveis-de-ambiente)). Gere um `INTERNAL_SECRET` longo e
   aleatório:

   ```powershell
   powershell -Command "[guid]::NewGuid().ToString('N') + [guid]::NewGuid().ToString('N')"
   ```

3. **Importe o banco** (o schema cria o banco `basic_bot` e as 16 tabelas). No Prompt de
   Comando (`cmd`):

   ```bat
   mysql -u root -p < database\schema.sql
   ```

   Se usar o XAMPP e o `mysql` não estiver no `PATH`:

   ```bat
   C:\xampp\mysql\bin\mysql.exe -u root < database\schema.sql
   ```

   Também dá para importar `database/schema.sql` pelo phpMyAdmin. Se o banco já existia
   de uma versão anterior, rode também a migração (idempotente):

   ```bat
   php database\migrate.php
   ```

4. **Inicie tudo com `start.bat`** (MySQL/MariaDB precisa estar em execução). Ele abre
   três janelas — API PHP (`:8000`), bot e painel Vite (`:5173`) — e abre
   `http://localhost:5173` no navegador. Feche as três janelas para encerrar.

5. **Adicione o bot ao servidor** pelo link de convite exibido na página de login (ou em
   "Servidores") quando `DISCORD_CLIENT_ID` é um ID válido, use `/painel` no Discord e
   escolha o servidor no painel.

> Dica: se o PowerShell bloquear `npm` por política de execução, use `npm.cmd`, execute
> pelo Prompt de Comando (`cmd`) ou use os arquivos `.bat`.

---

## Configuração do Discord Developer Portal

1. Acesse <https://discord.com/developers/applications>, clique em **New Application** e
   dê um nome. Copie o **Application ID** para `DISCORD_CLIENT_ID`.
2. Em **OAuth2 → General**:
   - copie o **Client Secret** para `DISCORD_CLIENT_SECRET` (use **Reset Secret** se
     necessário);
   - em **Redirects**, adicione exatamente `http://localhost:5173/auth/callback` (ou a URL
     de produção correspondente, igual a `DISCORD_REDIRECT_URI`);
   - o login usa os escopos `identify` e `guilds`.
3. Em **Bot**:
   - clique em **Reset Token** e copie o token para `DISCORD_TOKEN`;
   - ative as **Privileged Gateway Intents**: **Server Members Intent** e
     **Message Content Intent**. Sem elas, eventos de membros (boas-vindas, autorole,
     registros de membros) e respostas personalizadas não funcionam;
   - se outras pessoas forem convidar o bot para os servidores delas, ative **Public Bot**.
4. **Convite do bot:** com `DISCORD_CLIENT_ID` preenchido no `.env`, o endpoint
   `/api/health` gera o link de convite (permissões `268520544`: Ver Canais, Enviar
   Mensagens, Inserir Links, Ler Histórico, Adicionar Reações, Gerenciar Servidor e
   Gerenciar Cargos; escopos `bot` e `applications.commands`). O link só aparece se o
   client ID for numérico.
5. Para os **painéis de cargos** funcionarem, o cargo do bot precisa estar acima dos
   cargos que ele gerencia e o bot precisa da permissão **Gerenciar Cargos**.

---

## Banco de dados

- `database/schema.sql` cria o banco `basic_bot` (utf8mb4) com as **16 tabelas** e
  índices. É idempotente (`CREATE TABLE IF NOT EXISTS`).
- Tabelas: `users`, `guilds`, `guild_settings`, `guild_modules` (configurações JSON por
  módulo), `auto_messages`, `auto_message_state`, `role_panels`, `role_panel_options`,
  `suggestions`, `suggestion_votes`, `polls`, `poll_options`, `poll_votes`, `feedback`,
  `admin_logs` e `bot_status`.
- **Bancos já existentes:** rode `php database/migrate.php` (no XAMPP,
  `C:\xampp\php\php.exe database\migrate.php`). O script é idempotente e ajusta a
  estrutura ao schema atual.
- Para usar outro nome de banco, altere o `CREATE DATABASE`/`USE` no schema e o `DB_NAME`
  no `.env`.

---

## Variáveis de ambiente

Copie `.env.example` para `.env` (o `install.bat` já faz isso) e ajuste:

| Variável | Descrição | Padrão / exemplo |
| --- | --- | --- |
| `DISCORD_TOKEN` | Token do bot. | `SEU_TOKEN_DO_BOT` |
| `DISCORD_CLIENT_ID` | Application/Client ID (OAuth2 e link de convite). | `SEU_CLIENT_ID` |
| `DISCORD_CLIENT_SECRET` | Client Secret do OAuth2. | `SEU_CLIENT_SECRET` |
| `DISCORD_REDIRECT_URI` | URL de callback cadastrada no Developer Portal. | `http://localhost:5173/auth/callback` |
| `FRONTEND_URL` | Origem do painel. Usada nos redirecionamentos pós-OAuth, CORS e validação de `Origin`. | `http://localhost:5173` |
| `PANEL_URL` | URL colocada no botão **Abrir painel** do comando `/painel`. | `http://localhost:5173` |
| `API_URL` | URL pública da API (referência/integrações). | `http://localhost:8000` |
| `BOT_INTERNAL_URL` | Endereço da API interna do bot, usada pela API PHP para invalidar o cache. | `http://127.0.0.1:3001` |
| `BOT_INTERNAL_PORT` | Porta da API interna do bot (escuta apenas em `127.0.0.1`). | `3001` |
| `INTERNAL_SECRET` | Segredo compartilhado PHP ↔ bot (`X-Internal-Secret`). Troque o valor de exemplo. | string longa e aleatória |
| `DB_HOST` | Host do MySQL/MariaDB. | `127.0.0.1` |
| `DB_PORT` | Porta do banco. | `3306` |
| `DB_NAME` | Nome do banco. | `basic_bot` |
| `DB_USER` | Usuário do banco. | `root` |
| `DB_PASS` | Senha do banco. | vazio |
| `GUILD_ID` | Opcional. Se preenchido, registra os slash commands apenas neste servidor (ideal para testes). | vazio |
| `DEPLOY_COMMANDS` | `true` registra os comandos automaticamente ao iniciar; `false` desativa. | `true` |
| `SESSION_SECURE` | `true` em produção com HTTPS (cookie `Secure`). | `false` |
| `APP_DEBUG` | `true` exibe detalhes de erros da API/Discord; use `false` em produção. | `true` |

O mesmo `.env` da raiz é lido pelo PHP (`backend/src/bootstrap.php`) e pelo bot
(`bot/index.js`). O arquivo está no `.gitignore` e não deve ser versionado.

---

## Execução manual

Caso prefira não usar os `.bat`, abra três terminais:

```bat
:: 1) API PHP (porta 8000)
cd backend
php -S 127.0.0.1:8000 -t public router.php

:: 2) Bot
cd bot
npm install
npm start

:: 3) Painel (porta 5173, com proxy para a API)
cd frontend
npm install
npm run dev
```

Acesse `http://localhost:5173`. Para gerar o build de produção do painel:
`cd frontend && npm run build` (saída em `frontend/dist`).

No XAMPP, se `php` não estiver no `PATH`, use `C:\xampp\php\php.exe` no lugar de `php`.

---

## Primeiros passos no painel

1. Suba os três serviços e abra `http://localhost:5173`.
2. Clique em **Entrar com Discord** e autorize. Você verá apenas servidores em que é dono
   ou tem `Gerenciar Servidor`/`Administrador` e onde o BASIC está presente.
3. Se a lista estiver vazia, confirme que o bot está online, que foi convidado pelo link do
   painel e clique em **Atualizar lista**.
4. Escolha o servidor para abrir a **Visão geral** (estatísticas, estado do bot, módulos,
   atalhos e atividades recentes).
5. Abra um módulo na barra lateral, configure, ative o switch e clique em
   **Salvar alterações**. O bot aplica a configuração na hora.
6. Em **Configurações** você altera a cor de destaque do painel para aquele servidor.
7. No Discord, use `/painel` para gerar o embed com o botão **Abrir painel** para a equipe.

---

## API REST

Todas as rotas ficam sob `/api` (exceto `/auth/*`). Requisições de escrita exigem o header
`X-CSRF-Token` (obtido em `GET /api/me`) e `Origin` igual a `FRONTEND_URL`.

| Método | Rota | Descrição |
| --- | --- | --- |
| `GET` | `/api/health` | Saúde da API/banco, status do bot, `clientId` e `inviteUrl` (público). |
| `GET` | `/auth/discord` | Inicia o OAuth2 (redireciona para o Discord). |
| `GET` | `/auth/callback` | Callback OAuth2: cria a sessão e redireciona para o painel. |
| `POST` | `/auth/logout` | Encerra a sessão (requer CSRF). |
| `GET` | `/api/me` | Usuário autenticado e token CSRF. |
| `GET` | `/api/servers` | Servidores que o usuário pode gerenciar, com status do bot e módulos ativos. |
| `GET` | `/api/servers/{id}/overview` | Estatísticas, módulos, status do bot e atividades recentes. |
| `GET` | `/api/servers/{id}/channels` | Canais de texto/anúncios do servidor. |
| `GET` | `/api/servers/{id}/roles` | Cargos do servidor. |
| `GET` / `PUT` | `/api/servers/{id}/settings` | Configurações gerais (cor de destaque, idioma). |
| `GET` | `/api/servers/{id}/modules` | Lista de módulos com estado e configuração. |
| `GET` / `PUT` | `/api/servers/{id}/modules/{module}` | Lê ou salva um módulo (ativa/desativa + configuração). |
| `GET` / `POST` | `/api/servers/{id}/role-panels` | Lista ou cria painéis de cargos. |
| `PUT` / `DELETE` | `/api/servers/{id}/role-panels/{panelId}` | Edita ou remove um painel. |
| `POST` | `/api/servers/{id}/role-panels/{panelId}/publish` | Publica/república o painel no canal. |
| `POST` | `/api/servers/{id}/announcements` | Publica um anúncio (embed) no canal informado. |
| `GET` / `POST` | `/api/servers/{id}/auto-messages` | Lista ou cria mensagens automáticas. |
| `PUT` / `DELETE` | `/api/servers/{id}/auto-messages/{messageId}` | Edita ou remove uma mensagem automática. |
| `GET` | `/api/servers/{id}/suggestions` | Histórico de sugestões e votos. |
| `GET` | `/api/servers/{id}/polls` | Histórico de enquetes e resultados. |
| `GET` | `/api/servers/{id}/feedback` | Feedback recebido. |
| `GET` | `/api/servers/{id}/logs` | Histórico administrativo (últimos 100 registros). |

---

## Segurança

- **Tokens somente no servidor:** bot token, client secret e tokens OAuth ficam no `.env`
  e na sessão PHP; o navegador recebe apenas dados públicos do usuário e o token CSRF.
- **Sessão:** cookie `BASIC_SESSION` `HttpOnly`, `SameSite=Lax` e `Secure` em produção; o
  ID da sessão é regenerado no login e a sessão é destruída no logout.
- **OAuth2:** `state` aleatório por login, validado com `hash_equals`; `prompt=consent`.
- **CSRF:** token por sessão exigido em `POST`/`PUT`/`DELETE` (`X-CSRF-Token`) e
  verificação de `Origin` contra `FRONTEND_URL` em toda escrita, inclusive `/auth/logout`.
- **Autorização por servidor:** checagem de dono/`ADMINISTRATOR`/`MANAGE_GUILD` e
  confirmação de que o servidor existe no banco com `bot_present = 1`.
- **SQL:** todas as consultas usam PDO com prepared statements; configurações JSON são
  validadas e sanitizadas por módulo (`Validator`).
- **Integração PHP ↔ bot:** a API interna do bot exige `X-Internal-Secret` e escuta apenas
  em `127.0.0.1`.
- **Erros:** detalhes técnicos só aparecem com `APP_DEBUG=true`; em produção use `false`.

> Para relatar uma vulnerabilidade, não abra uma issue pública: siga a
> [Política de Segurança](SECURITY.md) e use a aba **Security → Report a vulnerability** no
> GitHub.

---

## Solução de problemas

| Sintoma | O que verificar |
| --- | --- |
| Login retorna `?error=db` | O Discord autorizou o login, mas o banco recusou a gravação. Inicie o MySQL/MariaDB e confira `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER` e `DB_PASS` no `.env`. |
| Login retorna `?error=oauth` | `DISCORD_CLIENT_ID`, `DISCORD_CLIENT_SECRET` e `DISCORD_REDIRECT_URI` devem ser iguais aos do Developer Portal; a redirect URI precisa ser exatamente a origem do painel + `/auth/callback`. Use sempre `http://localhost:5173` (não troque para `127.0.0.1`) e tente de novo em uma janela anônima. O motivo exato fica em `backend/storage/logs/php-error.log`. |
| Login retorna `?error=access_denied` | A autorização foi cancelada na tela do Discord; tente novamente. |
| Lista de servidores vazia | O bot precisa estar online, convidado para o servidor e o usuário precisa ser dono ou ter `Gerenciar Servidor`/`Administrador`. Aguarde a sincronização e clique em **Atualizar lista**. |
| Botão "Adicionar o BASIC" não aparece | Preencha um `DISCORD_CLIENT_ID` numérico real no `.env`. |
| Bot não inicia | Confira as janelas abertas pelo `start.bat`: token inválido, `DISCORD_CLIENT_ID` ausente, MySQL desligado ou intents privilegiadas desativadas. |
| `npm` bloqueado no PowerShell | Use `npm.cmd` ou execute `install.bat`/`start.bat` pelo Prompt de Comando. |
| Erro de `pdo_mysql` no PHP | Ative `extension=pdo_mysql` no `php.ini` e reinicie a API. |
| Mudança salva não aparece no Discord | Confirme se o módulo está ativado e salvo; veja no log do bot se a chamada `POST /reload` chegou; o cache expira em até 60 s de qualquer forma. |
| Comandos não aparecem no Discord | Comandos globais podem levar alguns minutos; para testes, defina `GUILD_ID` no `.env` (registro instantâneo) e reinicie o bot. Confirme `DEPLOY_COMMANDS=true`. |
| Painel de cargos não publica | Verifique as permissões do bot no canal e se o cargo do bot está acima dos cargos do painel (Gerenciar Cargos). |
| Portas ocupadas | 5173 (painel), 8000 (API PHP) e 3001 (API interna do bot) precisam estar livres. |
| `/painel` abre endereço errado | Ajuste `PANEL_URL` no `.env` para a URL pública do painel e reinicie o bot. |

---

## Produção — Deploy em VPS (passo a passo)

Esta seção mostra como colocar o BASIC no ar em uma **VPS Linux (Ubuntu)** com Nginx,
PHP-FPM, MariaDB e o bot como serviço systemd. Uma única instância atende vários servidores.

### Como funciona

```text
Navegador
        │ HTTPS
        ▼
https://painel.seudominio.com ──▶ Nginx (:443, Certbot) ──▶ painel React (frontend/dist)
                                        ├─ /api/*  ──▶ PHP-FPM ──▶ MySQL/MariaDB (config por guild)
                                        └─ /auth/* ──▶ PHP-FPM (OAuth2 do Discord)
                                     │
                                     └─ POST /reload (X-Internal-Secret)
Discord ◀── Gateway/REST ──▶ Bot Node.js (systemd, API interna em 127.0.0.1:3001) ──▶ MySQL
```

- Uma aplicação do Discord no Developer Portal; token, client ID e client secret ficam
  somente no `.env` da VPS.
- Cada servidor tem configurações e módulos isolados pelo `guild_id`. Ao entrar em um
  servidor novo, o evento `guildCreate` cadastra o servidor com todos os módulos
  desativados.
- Nunca compartilhe o `.env`, o token ou o client secret. Rode apenas **uma instância** do
  bot com o mesmo token: duas conexões de gateway causam respostas duplicadas.

### O que você precisa antes de começar

- VPS Linux Ubuntu 24.04 LTS (recomendado) ou 22.04, acesso `root` ou usuário com `sudo`.
  Sugestão inicial: 1–2 vCPUs, 2 GB de RAM e 20 GB de disco.
- Domínio/subdomínio (ex.: `painel.seudominio.com`) com registro **A** apontando para o IP
  da VPS. Se usar Cloudflare, deixe o proxy desligado (nuvem cinza) durante a instalação.
- Aplicação no Discord Developer Portal com token, client ID e client secret, intents
  **Server Members Intent** e **Message Content Intent** ativadas.
- O projeto BASIC (pasta `BASIC/`) no seu computador, incluindo a pasta `deploy/`.

Os comandos abaixo são executados na VPS, via SSH (`ssh root@SEU_IP`). Troque
`painel.seudominio.com` pelo seu domínio, `SEU_IP` pelo IP da VPS e `SENHA_FORTE` por uma
senha forte.

### Passo 1 — Preparar o sistema e instalar os programas

```bash
sudo apt update && sudo apt upgrade -y
sudo apt install -y nginx mariadb-server curl git unzip ufw certbot python3-certbot-nginx software-properties-common
```

**Node.js 20 LTS** (bot + build do painel):

```bash
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt install -y nodejs
node -v   # v20.x ou superior
```

**PHP 8.3 com PHP-FPM e extensões** (sem Composer/framework):

No **Ubuntu 24.04**:

```bash
sudo apt install -y php8.3-fpm php8.3-mysql php8.3-curl php8.3-mbstring php8.3-xml
```

No **Ubuntu 22.04**, adicione antes o repositório com PHP 8.3:

```bash
sudo add-apt-repository -y ppa:ondrej/php
sudo apt update
sudo apt install -y php8.3-fpm php8.3-mysql php8.3-curl php8.3-mbstring php8.3-xml
```

Confira:

```bash
php -v
php -m | grep -E 'pdo_mysql|curl|mbstring|openssl'
ls /run/php/    # deve existir php8.3-fpm.sock
```

### Passo 2 — Enviar o projeto para a VPS

No **Windows (PowerShell)**, na pasta que contém a pasta `BASIC`, compacte o projeto sem
`node_modules`, o build antigo e o `.env` local (o `.env` de produção será criado na VPS):

```powershell
cd C:\Users\SeuUsuario
tar -czf basic.tar.gz --exclude "BASIC/bot/node_modules" --exclude "BASIC/frontend/node_modules" --exclude "BASIC/frontend/dist" --exclude "BASIC/.env" BASIC
scp basic.tar.gz root@SEU_IP:/tmp/
```

Na VPS, extraia em `/var/www/basic`:

```bash
sudo mkdir -p /var/www/basic
sudo tar -xzf /tmp/basic.tar.gz -C /var/www/basic --strip-components=1
ls /var/www/basic   # backend  bot  database  deploy  frontend  README.md  ...
```

Ajuste as permissões (o PHP-FPM e o bot rodam como `www-data`):

```bash
sudo chown -R www-data:www-data /var/www/basic
sudo find /var/www/basic -type d -exec chmod 755 {} \;
sudo find /var/www/basic -type f -exec chmod 644 {} \;
```

> Alternativas: enviar por SFTP/WinSCP as pastas `backend`, `bot`, `frontend` (sem
> `node_modules` e `frontend/dist`), `database`, `deploy` e `README.md`; ou usar um
> repositório Git privado (`git clone`).

### Passo 3 — Criar o banco de dados

O `database/schema.sql` cria o banco `basic_bot` com as **16 tabelas**:

```bash
sudo mysql < /var/www/basic/database/schema.sql
sudo mysql -e "SHOW TABLES FROM basic_bot;"   # deve listar 16 tabelas
```

Se o banco já existia de uma versão anterior, rode a migração idempotente depois de criar
o `.env` da VPS (Passo 5):

```bash
sudo -u www-data php /var/www/basic/database/migrate.php
```

Crie o usuário exclusivo do BASIC (troque `SENHA_FORTE`):

```bash
sudo mysql -e "CREATE USER IF NOT EXISTS 'basic'@'localhost' IDENTIFIED BY 'SENHA_FORTE'; CREATE USER IF NOT EXISTS 'basic'@'127.0.0.1' IDENTIFIED BY 'SENHA_FORTE'; GRANT ALL PRIVILEGES ON basic_bot.* TO 'basic'@'localhost'; GRANT ALL PRIVILEGES ON basic_bot.* TO 'basic'@'127.0.0.1'; FLUSH PRIVILEGES;"
```

O MariaDB já escuta apenas em `127.0.0.1` por padrão — não o exponha na internet.

### Passo 4 — Instalar dependências e gerar o build do painel

```bash
cd /var/www/basic/bot
sudo npm ci --omit=dev

cd /var/www/basic/frontend
sudo npm ci
sudo npm run build      # gera /var/www/basic/frontend/dist
```

O painel de produção é servido pelo Nginx a partir de `frontend/dist`; o Vite
(`npm run dev`) não roda na VPS.

### Passo 5 — Configurar o `.env` de produção

Use o modelo pronto da pasta `deploy/`:

```bash
cd /var/www/basic
sudo cp deploy/env.production.example .env
openssl rand -hex 32    # copie o resultado para INTERNAL_SECRET
sudo nano .env
```

Conteúdo (sem espaços ao redor do `=`):

```env
DISCORD_TOKEN=SEU_TOKEN_REAL_DO_BOT
DISCORD_CLIENT_ID=SEU_CLIENT_ID
DISCORD_CLIENT_SECRET=SEU_CLIENT_SECRET_REAL
DISCORD_REDIRECT_URI=https://painel.seudominio.com/auth/callback

FRONTEND_URL=https://painel.seudominio.com
PANEL_URL=https://painel.seudominio.com
API_URL=https://painel.seudominio.com

BOT_INTERNAL_URL=http://127.0.0.1:3001
BOT_INTERNAL_PORT=3001
INTERNAL_SECRET=COLE_AQUI_A_CHAVE_GERADA_PELO_OPENSSL

DB_HOST=127.0.0.1
DB_PORT=3306
DB_NAME=basic_bot
DB_USER=basic
DB_PASS=SENHA_FORTE

GUILD_ID=
DEPLOY_COMMANDS=true

SESSION_SECURE=true
APP_DEBUG=false
```

Proteja o arquivo (apenas o `www-data`, que roda o PHP e o bot, precisa ler):

```bash
sudo chown www-data:www-data /var/www/basic/.env
sudo chmod 600 /var/www/basic/.env
```

- `DISCORD_REDIRECT_URI`, `FRONTEND_URL` e `PANEL_URL` usam o domínio **HTTPS** — o OAuth2
  só funciona assim.
- `INTERNAL_SECRET` autentica as chamadas PHP → bot (`POST /reload`) e precisa ser igual
  nos dois lados (o mesmo `.env` é lido por ambos).
- `SESSION_SECURE=true` faz o cookie de sessão só trafegar em HTTPS; `APP_DEBUG=false`
  esconde detalhes técnicos dos erros.
- `GUILD_ID` deve ficar vazio para registrar os comandos globalmente (todos os servidores).

Se o banco veio de uma versão anterior, rode agora a migração idempotente:

```bash
sudo -u www-data php /var/www/basic/database/migrate.php
```

### Passo 6 — Configurar o Nginx

O modelo pronto está em `deploy/nginx-basic.conf`:

```bash
sudo cp /var/www/basic/deploy/nginx-basic.conf /etc/nginx/sites-available/basic
sudo nano /etc/nginx/sites-available/basic   # ajuste server_name, root e fastcgi_pass se preciso
sudo ln -sf /etc/nginx/sites-available/basic /etc/nginx/sites-enabled/basic
sudo rm -f /etc/nginx/sites-enabled/default
sudo nginx -t
sudo systemctl reload nginx
```

O arquivo já configura:

- `/` → painel React (`frontend/dist`) com fallback para `index.html` nas rotas do React
  Router;
- `/api/*` e `/auth/*` → `backend/public/index.php` via PHP-FPM
  (`/run/php/php8.3-fpm.sock`);
- `/assets/*` com cache longo; arquivos `.php` diretos e ocultos bloqueados; cabeçalhos
  básicos de segurança.

Se o seu socket não for `php8.3-fpm.sock`, confira `ls /run/php/` e ajuste as duas linhas
`fastcgi_pass`.

### Passo 7 — Ativar HTTPS com Certbot

```bash
sudo certbot --nginx -d painel.seudominio.com
```

Escolha a opção de redirecionar HTTP para HTTPS quando perguntado. O Certbot configura o
certificado e a renovação automática. Teste:

```bash
sudo certbot renew --dry-run
```

### Passo 8 — Criar o serviço do bot (systemd)

O modelo pronto está em `deploy/basic-bot.service`:

```bash
sudo cp /var/www/basic/deploy/basic-bot.service /etc/systemd/system/basic-bot.service
sudo systemctl daemon-reload
sudo systemctl enable --now basic-bot
sudo systemctl enable --now mariadb nginx php8.3-fpm
sudo systemctl restart php8.3-fpm
```

O unit roda o bot como `www-data`, em `/var/www/basic/bot`, com `Restart=always`; o bot lê
o `.env` da raiz do projeto. Logs:

```bash
sudo journalctl -u basic-bot -n 60 --no-pager
```

### Passo 9 — Backup automático do banco

Os modelos `deploy/backup-basic.sh`, `deploy/basic-backup.service` e
`deploy/basic-backup.timer` fazem um dump diário às 03:00 em `/var/backups/basic` e removem
backups com mais de 30 dias:

```bash
sudo cp /var/www/basic/deploy/backup-basic.sh /usr/local/sbin/basic-backup.sh
sudo chmod 750 /usr/local/sbin/basic-backup.sh
sudo cp /var/www/basic/deploy/basic-backup.service /etc/systemd/system/basic-backup.service
sudo cp /var/www/basic/deploy/basic-backup.timer /etc/systemd/system/basic-backup.timer
sudo systemctl daemon-reload
sudo systemctl enable --now basic-backup.timer
sudo systemctl start basic-backup.service       # teste imediato
ls -lh /var/backups/basic/
sudo systemctl list-timers basic-backup.timer --no-pager
```

O script usa o `mysqldump` como root (autenticação local do MariaDB). Guarde também uma
cópia segura do `.env` fora da VPS. Para mudar diretório/prazo, edite
`BACKUP_DIR`/`KEEP_DAYS` no script ou use `sudo systemctl edit basic-backup.service` com
`Environment=`.

### Passo 10 — Conferir se está tudo funcionando

```bash
curl -s https://painel.seudominio.com/api/health
```

A resposta deve ser parecida com:

```json
{"ok":true,"database":true,"bot":{"online":true,"ping":42,"uptime":120,"guilds":1,"lastHeartbeat":"..."},"clientId":"123456789012345678","inviteUrl":"https://discord.com/api/oauth2/authorize?client_id=123456789012345678&permissions=268520544&scope=bot%20applications.commands"}
```

- `"ok":true,"database":true` → API e banco funcionando.
- `"bot":{"online":true}` → o bot está conectado (o heartbeat é gravado a cada 30 s; o
  painel considera online se o último tiver menos de 2 minutos).
- `inviteUrl` é o link de convite da sua aplicação (também aparece na tela de login e na
  lista de servidores).

Status dos serviços e teste da API interna:

```bash
sudo systemctl status nginx php8.3-fpm mariadb basic-bot --no-pager
curl -s -H "X-Internal-Secret: SUA_CHAVE_INTERNA" http://127.0.0.1:3001/health
```

### Passo 11 — Configurar o Discord Developer Portal para produção

1. Acesse <https://discord.com/developers/applications> → sua aplicação do BASIC.
2. **OAuth2 → Redirects**: adicione exatamente
   `https://painel.seudominio.com/auth/callback` e clique em **Save Changes**. Pode manter
   `http://localhost:5173/auth/callback` se for continuar testando na sua máquina.
3. **Bot**:
   - **Server Members Intent** e **Message Content Intent** ativados em *Privileged Gateway
     Intents*;
   - **Requires OAuth2 Code Grant** desativado;
   - **Public Bot** ativado se outras pessoas forem convidar o bot para os servidores
     delas pelo link de convite do painel.
4. **General Information**: ajuste nome, avatar e descrição como preferir.
5. **Limite:** sem verificação o bot entra em até **100 servidores**. Ao chegar perto
   disso, solicite a verificação do bot no Developer Portal.
6. **Token:** se precisar resetar, atualize `DISCORD_TOKEN` no `.env` e reinicie o bot
   (`sudo systemctl restart basic-bot`).

### Passo 12 — Atualizações futuras

Depois de enviar os arquivos novos para a VPS (novo `tar`/`scp` ou `git pull`):

```bash
sudo chown -R www-data:www-data /var/www/basic

cd /var/www/basic/bot
sudo npm ci --omit=dev

cd /var/www/basic/frontend
sudo npm ci
sudo npm run build

# se o banco/schema mudou (idempotente):
sudo -u www-data php /var/www/basic/database/migrate.php

sudo systemctl restart basic-bot
sudo systemctl reload php8.3-fpm
```

- O `.env` não faz parte do pacote enviado (`--exclude "BASIC/.env"`), então não é
  sobrescrito.
- Se você alterar os modelos em `deploy/`, copie-os novamente para `/etc/nginx/...`,
  `/etc/systemd/system/...` e rode `sudo nginx -t` / `sudo systemctl daemon-reload`.

### Passo 13 — Segurança da VPS

```bash
sudo ufw allow OpenSSH
sudo ufw allow 'Nginx Full'
sudo ufw enable
sudo ufw status
```

- Só as portas **22 (SSH), 80 e 443 (Nginx)** devem estar abertas. Não abra `3306`
  (MariaDB), `3001` (API interna do bot), `8000` ou `5173`.
- A API interna (`127.0.0.1:3001`) só aceita requisições locais com o `X-Internal-Secret`.
- Use senhas fortes e, de preferência, chave SSH no lugar de senha; mantenha o sistema
  atualizado (`sudo apt update && sudo apt upgrade -y`).
- Nunca compartilhe o `.env`; se o token ou o client secret vazarem, faça **Reset** no
  Developer Portal e atualize o `.env` na VPS.
- Mantenha o MariaDB escutando apenas em `127.0.0.1` e o usuário `basic` com acesso
  somente ao banco `basic_bot`.
- Faça backup do banco (Passo 9) e guarde uma cópia do `.env` fora da VPS.

### Solução de problemas na VPS

| Sintoma | O que verificar |
| --- | --- |
| Página em branco ou 404 no painel | Confirme que `frontend/dist/index.html` existe (`sudo npm run build` em `frontend/`) e que o `root` do Nginx aponta para `/var/www/basic/frontend/dist`. |
| `502 Bad Gateway` em `/api/*` | `sudo systemctl status php8.3-fpm`; confira se o socket em `fastcgi_pass` existe (`ls /run/php/`); veja `sudo tail -n 50 /var/log/nginx/error.log`. |
| `redirect_uri de OAuth2 inválido` | A URL em `DISCORD_REDIRECT_URI` precisa ser idêntica à cadastrada em OAuth2 → Redirects (`https://painel.seudominio.com/auth/callback`). |
| Login volta para a tela de login ou dá 401 | Acesse pelo domínio HTTPS correto; `FRONTEND_URL` deve ser exatamente `https://painel.seudominio.com`; `SESSION_SECURE=true` só funciona com HTTPS; após mudar o `.env`, reinicie o PHP-FPM (`sudo systemctl restart php8.3-fpm`). |
| Bot aparece offline no painel | `sudo journalctl -u basic-bot -n 100 --no-pager`; verifique token, intents ativadas e `DB_USER`/`DB_PASS`. |
| Erro de banco (`Access denied`) | O usuário `basic` foi criado com a mesma senha do `.env` e tem `GRANT` em `basic_bot.*` nos hosts `localhost` e `127.0.0.1`. |
| Servidor não aparece no painel | O bot precisa estar online, presente no servidor (`SELECT guild_id, name, bot_present FROM basic_bot.guilds;`) e o usuário precisa ser dono ou ter Gerenciar Servidor/Administrador. |
| Alterações salvas não chegam ao Discord | Confirme `INTERNAL_SECRET` e `BOT_INTERNAL_URL` (o mesmo `.env` para PHP e bot); o cache também expira em 60 s. |
| Comandos não aparecem no Discord | Eles são registrados globalmente ao iniciar o bot; aguarde alguns minutos. |
| Outras pessoas não conseguem convidar o bot | Ative **Public Bot** no Developer Portal (Bot) e use o link de convite do painel. |
| Limite de servidores atingido | Bots sem verificação entram em até 100 servidores; solicite a verificação do bot no Developer Portal. |
| Backup não gerado | `sudo systemctl status basic-backup.service` e `sudo journalctl -u basic-backup.service -n 50 --no-pager`; rode `sudo /usr/local/sbin/basic-backup.sh` manualmente para ver o erro. |

---

## Licença

Este projeto é distribuído sob **licença proprietária — todos os direitos reservados**. O
código está disponível publicamente apenas para visualização, avaliação e referência
pessoal. Não é permitido copiar, modificar, redistribuir, hospedar, revender ou usar
comercialmente o BASIC, no todo ou em parte, sem autorização prévia e por escrito do
titular.

Veja o texto completo em [LICENSE](LICENSE). Para licenciamento comercial, entre em contato
pelo perfil no GitHub do titular.

As alterações de cada versão estão documentadas no [CHANGELOG.md](CHANGELOG.md); para
relatar vulnerabilidades, siga a [Política de Segurança](SECURITY.md).
