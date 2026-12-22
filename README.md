# BASIC — Bot para Discord com painel administrativo

[![CI](https://github.com/behamdunirodrigo1-collab/BASIC-Bot/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/behamdunirodrigo1-collab/BASIC-Bot/actions/workflows/ci.yml)
[![Licença](https://img.shields.io/badge/licen%C3%A7a-propriet%C3%A1ria-red)](LICENSE)
[![Node.js](https://img.shields.io/badge/Node.js-%3E%3D18-339933?logo=node.js&logoColor=white)](https://nodejs.org)
[![PHP](https://img.shields.io/badge/PHP-%3E%3D8.2-777BB4?logo=php&logoColor=white)](https://www.php.net)
[![React](https://img.shields.io/badge/React-18-61DAFB?logo=react&logoColor=black)](https://react.dev)
[![discord.js](https://img.shields.io/badge/discord.js-v14-5865F2?logo=discord&logoColor=white)](https://discord.js.org)
[![MySQL/MariaDB](https://img.shields.io/badge/MySQL%2FMariaDB-4479A1?logo=mysql&logoColor=white)](https://mariadb.org)

O **BASIC** é um bot multifuncional para Discord com um painel web completo. Pelo painel é possível
configurar boas-vindas, despedidas, autorole, painéis de cargos, sugestões, enquetes, feedback,
mensagens automáticas, conteúdo de comunidade, anúncios e registros — **sem editar arquivos e sem
reiniciar o bot**.

**Stack:** Node.js + Discord.js v14 (JavaScript) · React + JSX + CSS3 + Lucide Icons · PHP 8.2+
(API REST + OAuth2, sem framework) · MySQL/MariaDB.

O BASIC foi feito para ser **hospedado em uma VPS e vendido na GGMAX**: uma única instância (painel +
bot + banco) atende vários servidores e cada cliente ativa o próprio servidor com uma **chave
permanente** (planos Bronze, Prata e Ouro), sem mensalidade e sem gateway de pagamento no código.
Veja [Ativação e planos](#ativação-e-planos) e
[Produção — Deploy em VPS (passo a passo)](#produção--deploy-em-vps-passo-a-passo).

---

## Sumário

- [Arquitetura](#arquitetura)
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
- [Ativação e planos](#ativação-e-planos)
- [API REST](#api-rest)
- [Segurança](#segurança)
- [Solução de problemas](#solução-de-problemas)
- [Produção — Deploy em VPS (passo a passo)](#produção--deploy-em-vps-passo-a-passo)
- [Changelog](CHANGELOG.md)
- [Licença](#licença)

---

## Arquitetura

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

- **Autenticação:** OAuth2 do Discord (`identify guilds`) via PHP. A sessão fica em cookie
  `BASIC_SESSION` (`HttpOnly`, `SameSite=Lax`) e os tokens **nunca** chegam ao navegador.
- **Autorização por servidor:** o usuário precisa ser dono do servidor ou ter as permissões
  `ADMINISTRATOR` ou `MANAGE_GUILD`, e o servidor precisa estar cadastrado com o bot presente.
- **Sincronização sem reiniciar:** ao salvar algo, o PHP chama a API interna do bot
  (`POST /reload` com `X-Internal-Secret`) para invalidar o cache daquele servidor. Se a chamada
  falhar, o bot recarrega sozinho em no máximo 60 segundos (TTL do cache).
- **Ações no Discord:** o PHP usa o token do bot (REST) para publicar anúncios e criar/editar
  painéis de cargos; o bot mantém os `customId` persistentes e responde às interações.
- **Ativação e planos:** cada servidor precisa de uma chave permanente (`BASIC-XXXX-XXXX-XXXX-XXXX`)
  vinculada a ele para liberar os módulos do plano (Bronze, Prata ou Ouro). O PHP valida a chave em
  transação (`SELECT ... FOR UPDATE`) e aplica os bloqueios nos endpoints; o bot usa a mesma regra
  (cache de 60 s, limpo por `POST /reload`).
- **Desenvolvimento:** o Vite faz proxy de `/api` e `/auth` para `http://127.0.0.1:8000`, então
  frontend e API ficam na mesma origem e o cookie de sessão funciona sem CORS.

---

## Funcionalidades

### Módulos do painel

Todos os módulos vêm **desativados** por padrão, são configurados em páginas próprias e só podem ser
usados em servidores **ativados** com uma chave permanente. A coluna **Plano** indica o plano mínimo
que inclui o módulo (veja [Ativação e planos](#ativação-e-planos)):

| Módulo | Chave | Plano | O que faz |
| --- | --- | --- | --- |
| Boas-vindas | `welcome` | Bronze | Mensagem personalizada quando um membro entra: texto, embed, título, cor, imagem, miniatura, rodapé e variáveis. |
| Despedida | `leave` | Bronze | Mesmo editor de boas-vindas, enviado quando um membro sai. |
| Autorole | `autorole` | Bronze | Atribui cargos automaticamente a novos membros (com opção de incluir bots). |
| Cargos por botões | `roles` | Bronze | Cria painéis de cargos nos modos **botões**, **menu de seleção** e **reações**, com publicação e republicação pelo painel. |
| Sugestões | `suggestions` | Prata | Canal de sugestões com votos (apoio/não apoio), revisão pela equipe e canais de aprovadas/rejeitadas. |
| Enquetes | `polls` | Prata | Enquetes com votação por botões ou menu, com resultados no painel. |
| Feedback | `feedback` | Prata | Membros enviam feedback pelo comando `/feedback`; a equipe acompanha no painel e marca como resolvido por um botão no Discord. |
| Mensagens automáticas | `automessages` | Ouro | Sequência de mensagens (texto e/ou embed) enviadas em um intervalo configurável (5 min a 7 dias). |
| Comunidade | `community` | Ouro | Curiosidades, frases, jogos e respostas personalizadas a mensagens do chat. |
| Anúncios | `announcements` | Bronze | Editor de embed com pré-visualização e publicação imediata no canal. |
| Registros | `logs` | Bronze | Envia ao canal registros de alterações administrativas e de entradas/saídas de membros (opcional) e mantém o histórico administrativo no painel. |

### Painel administrativo

- Login com Discord, seleção de servidor e layout com barra lateral, tema escuro e cor de destaque
  configurável por servidor.
- **Tela de ativação** para servidores ainda sem chave: mostra os planos, o campo da chave e as
  instruções; enquanto não ativar, o painel do servidor fica bloqueado.
- **Bloqueio por plano:** itens do menu fora do plano aparecem com cadeado, a visão geral marca os
  módulos como **Bloqueado** e o acesso direto a um módulo fora do plano exibe a tela de bloqueio.
- **Página de chaves (`/admin/keys`)** restrita ao proprietário (`OWNER_DISCORD_ID`): gera lotes de
  chaves, acompanha estatísticas (total, disponíveis, utilizadas, revogadas), filtra por situação,
  plano, lote ou busca, copia códigos, revoga chaves não utilizadas e desvincula chaves de servidores.
- Visão geral com estatísticas, estado do bot, atalhos e atividades recentes (inclui o plano atual).
- Seletores de canal (apenas canais de texto/anúncios) e de cargos, com validação e busca.
- Editor de embeds com pré-visualização em estilo Discord e Markdown.
- Botões de ativar/desativar por módulo, formulários com rascunho, detecção de alterações não
  salvas, descarte e confirmação antes de ações destrutivas.
- Toasts de sucesso/erro, estados de carregamento, erros e listas vazias.
- Layout responsivo (desktop, tablet e celular).

### Recursos do bot

- Slash commands registrados automaticamente ao iniciar (globais ou em um servidor via `GUILD_ID`).
- `/painel` com verificação de permissão, embed e botão **Abrir painel**.
- Configurações em cache (60 s) com recarga imediata via API interna autenticada.
- **Ativação e planos no bot:** cache de 60 s (limpo por `POST /reload`), bloqueio de comandos,
  botões, seletores, módulos e mensagens automáticas quando o servidor não está ativado ou o módulo
  não pertence ao plano, com resposta efêmera explicando o motivo (fail-closed em erro de banco).
- Agendador de mensagens automáticas persistido no banco.
- Registro de status do bot (`bot_status`) exibido no painel.
- Tratamento centralizado de erros e respostas amigáveis nas interações.

---

## Comandos do bot

Comandos marcados com 🔒 exigem a permissão **Gerenciar Servidor**. Os comandos de comunidade, jogos
e moderação dependem de o servidor estar **ativado** e do **plano** incluir o módulo correspondente
(veja [Ativação e planos](#ativação-e-planos)); fora disso o bot responde de forma efêmera
explicando o bloqueio. Os comandos de **Utilidades** funcionam em qualquer servidor, mesmo sem
ativação.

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
| `/sugerir sugestao` | Envia uma sugestão para o servidor. | Servidor ativado + módulo **Sugestões** ativo + plano **Prata** ou **Ouro** |
| `/enquete pergunta [opcoes] [canal]` | Cria uma enquete com votação por botões ou menu. | Servidor ativado + módulo **Enquetes** ativo + plano **Prata** ou **Ouro** |
| `/feedback mensagem` | Envia um feedback para a equipe. | Servidor ativado + módulo **Feedback** ativo + plano **Prata** ou **Ouro** |
| `/curiosidade` | Mostra uma curiosidade aleatória. | Servidor ativado + módulo **Comunidade** ativo + plano **Ouro** |
| `/frase` | Mostra uma frase aleatória. | Servidor ativado + módulo **Comunidade** ativo + plano **Ouro** |
| `/anunciar canal titulo mensagem [cor] [imagem]` 🔒 | Publica um anúncio em formato de embed. | Servidor ativado + plano com o módulo **Anúncios** (todos os planos) |
| `/cargo-painel canal tipo titulo cargos [descricao] [placeholder]` 🔒 | Cria um painel de cargos (botões, menu ou reações). | Servidor ativado + plano com o módulo **Cargos por botões** (todos os planos) |

### Jogos

| Comando | Descrição |
| --- | --- |
| `/moeda` | Joga uma moeda para o alto. |
| `/dado [faces]` | Rola um dado com a quantidade de faces escolhida. |
| `/jokenpo escolha` | Joga pedra, papel e tesoura contra o bot. |
| `/8ball pergunta` | Faz uma pergunta para a bola mágica. |

Os jogos exigem servidor ativado, plano **Ouro** (módulo **Comunidade**) e o módulo **Comunidade**
ativo com a opção de jogos habilitada.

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
│     ├─ events/              ready, interactionCreate (bloqueio por ativação/plano), guildCreate/Delete, ...
│     ├─ handlers/            loadCommands, loadEvents, deployCommands
│     ├─ services/            activation (cache de ativação), config (cache + TTL), database, guilds,
│     │                       internalServer, scheduler
│     ├─ systems/             welcome, leave, autorole, rolePanels, suggestions, polls,
│     │                       feedback, automessages, community, logs
│     └─ utils/               defaults, embeds, variables, channels, logger, errors, plans
├─ backend/                   API PHP 8.2+ (sem framework, autoload PSR-4 próprio)
│  ├─ public/index.php        Front controller (CORS, CSRF, sessão, rotas)
│  ├─ router.php              Router para o servidor embutido do PHP
│  ├─ config/modules.php      Metadados e padrões dos módulos
│  ├─ config/plans.php        Planos (Bronze, Prata, Ouro) e módulos de cada um
│  └─ src/
│     ├─ Controllers/         Auth, Server, Module, RolePanel, Announcement, AutoMessage, Content,
│     │                       Health, Activation, AdminKey
│     ├─ Services/            Activation, Auth, DiscordApi, Module, Settings, RolePanel, Announcement,
│     │                       AutoMessage, Log, BotNotifier, Validator, Env, ...
│     ├─ Middleware/Auth.php  Sessão, CSRF, autorização por servidor e do proprietário (OWNER_DISCORD_ID)
│     ├─ Http/                Request, Response, Router
│     ├─ Database/Database.php
│     └─ Routes/api.php       Definição de todas as rotas
├─ frontend/                  Painel React + Vite
│  ├─ src/
│  │  ├─ pages/               Login, Servers, Activation, Dashboard, AdminKeys, GeneralSettings,
│  │  │                       ModulePage e modules/
│  │  ├─ components/          Layout, ui, EmbedEditor, EmbedPreview, ChannelSelect, RoleSelect, modais
│  │  ├─ contexts/            AuthContext (isOwner, loadServers), GuildContext, ToastContext
│  │  ├─ hooks/               useModule, useResource
│  │  ├─ services/            api.js, format.js
│  │  ├─ constants/           modules, community, icons, plans
│  │  └─ styles/              base.css, layout.css, components.css, pages.css
│  ├─ vite.config.js          Proxy /api e /auth → 127.0.0.1:8000
│  └─ package.json
├─ database/
│  ├─ schema.sql              Estrutura completa do banco (17 tabelas, inclui activation_keys)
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
├─ LEIA-ME.txt                Guia rápido de instalação (primeiros passos)
└─ README.md
```

---

## Requisitos

- **Node.js 18+** e npm (testado com Node 26).
- **PHP 8.2+** com as extensões `pdo`, `pdo_mysql`, `curl`, `json`, `mbstring` e `openssl`.
  O projeto **não usa framework nem Composer**; o autoload é próprio.
- **MySQL 8+** ou **MariaDB 10.5+** (testado com MariaDB 10.11 do XAMPP).
- Uma aplicação no **Discord Developer Portal** com bot e OAuth2 configurados.
- No Windows, o XAMPP em `C:\xampp` é detectado automaticamente (`install.bat`/`start.bat`)
  quando `php` não está no `PATH`.

---

## Instalação rápida (Windows)

1. **Execute `install.bat`** (duplo clique). Ele:
   - verifica Node.js, npm e PHP (e a extensão `pdo_mysql`);
   - cria `.env` a partir de `.env.example`, se ainda não existir;
   - instala as dependências de `bot/` e `frontend/`;
   - gera o build de produção em `frontend/dist`.

2. **Edite o `.env`** na raiz do projeto com os dados do seu bot e do seu banco (veja
   [Variáveis de ambiente](#variáveis-de-ambiente)). Gere um `INTERNAL_SECRET` longo e aleatório:

   ```powershell
   powershell -Command "[guid]::NewGuid().ToString('N') + [guid]::NewGuid().ToString('N')"
   ```

3. **Importe o banco** (o schema cria o banco `basic_bot` e todas as tabelas). No Prompt de
   Comando (`cmd`), rode:

   ```bat
   mysql -u root -p < database\schema.sql
   ```

   Se usar o XAMPP e o `mysql` não estiver no `PATH`:

   ```bat
   C:\xampp\mysql\bin\mysql.exe -u root < database\schema.sql
   ```

   Outra opção é importar `database/schema.sql` pelo phpMyAdmin. O schema usa
   `CREATE DATABASE IF NOT EXISTS basic_bot`, então não é preciso criá-lo antes. Se o banco
   já existia de uma versão anterior, rode também a migração (idempotente):

   ```bat
   php database\migrate.php
   ```

4. **Inicie tudo com `start.bat`** (MySQL/MariaDB precisa estar em execução). Ele abre três
   janelas — API PHP (`:8000`), bot e painel Vite (`:5173`) — e abre `http://localhost:5173` no
   navegador. Feche as três janelas para encerrar os serviços.

5. **Configure o proprietário** no `.env`: preencha `OWNER_DISCORD_ID` com o seu ID numérico do
   Discord (modo Desenvolvedor → **Copiar ID do usuário**). Só essa conta verá a página
   **Chaves de ativação** (`/admin/keys`) para gerar as chaves permanentes.

6. **Adicione o bot ao servidor** pelo link de convite que aparece na página de login (ou em
   "Servidores") quando `DISCORD_CLIENT_ID` é um ID válido, use `/painel` no Discord e, no painel,
   ative o servidor com uma chave gerada em **Chaves de ativação** (veja
   [Ativação e planos](#ativação-e-planos)).

> Dica: se o PowerShell bloquear `npm` por política de execução, use `npm.cmd` ou execute os
> comandos pelo Prompt de Comando (`cmd`), ou simplesmente use os arquivos `.bat`.

---

## Configuração do Discord Developer Portal

1. Acesse <https://discord.com/developers/applications>, clique em **New Application** e dê um
   nome. Copie o **Application ID** para `DISCORD_CLIENT_ID`.
2. Em **OAuth2 → General**:
   - copie o **Client Secret** para `DISCORD_CLIENT_SECRET` (use **Reset Secret** se necessário);
   - em **Redirects**, adicione exatamente `http://localhost:5173/auth/callback`
     (ou a URL de produção correspondente, igual a `DISCORD_REDIRECT_URI`).
   - O login usa os escopos `identify` e `guilds`.
3. Em **Bot**:
   - clique em **Reset Token** e copie o token para `DISCORD_TOKEN`;
   - ative as **Privileged Gateway Intents**: **Server Members Intent** e **Message Content Intent**.
     Sem elas, eventos de membros (boas-vindas, autorole, registros de membros) e respostas
     personalizadas não funcionam;
   - no **modelo hospedado**, ative também **Public Bot** para que os clientes consigam convidar o
     bot pelo link de convite do painel (veja o Passo 11 do deploy).
4. **Convite do bot:** com `DISCORD_CLIENT_ID` preenchido no `.env`, o endpoint `/api/health`
   gera automaticamente o link de convite (permissões `268520544`: Ver Canais, Enviar Mensagens,
   Inserir Links, Ler Histórico, Adicionar Reações, Gerenciar Servidor e Gerenciar Cargos; escopos
   `bot` e `applications.commands`), exibido no painel. O link só aparece se o client ID for
   numérico (placeholders como `SEU_CLIENT_ID` são ocultados).
5. Para os **painéis de cargos** funcionarem, o cargo do bot precisa estar acima dos cargos que ele
   gerencia e o bot precisa da permissão **Gerenciar Cargos** no servidor.

---

## Banco de dados

- O arquivo `database/schema.sql` cria o banco `basic_bot` (utf8mb4), as **17 tabelas** e os índices.
  Ele é idempotente (`CREATE TABLE IF NOT EXISTS`).
- Tabelas principais: `users`, `guilds` (inclui `plan`, `activated_at`, `activation_key_id`,
  `activated_by`), `activation_keys` (chaves permanentes: código, plano, situação, lote, observação,
  servidor/usuário que usou e revogação), `guild_settings`, `guild_modules` (configurações JSON por
  módulo), `auto_messages`, `auto_message_state`, `role_panels`, `role_panel_options`,
  `suggestions`, `suggestion_votes`, `polls`, `poll_options`, `poll_votes`, `feedback`,
  `admin_logs` e `bot_status`.
- **Bancos já existentes:** rode `php database/migrate.php` (no XAMPP,
  `C:\xampp\php\php.exe database\migrate.php`). O script é idempotente e cria a tabela
  `activation_keys`, as colunas de ativação/plano em `guilds` e o índice `idx_guilds_plan`.
- As chaves ficam com situação `available` (disponível), `used` (utilizada) ou `revoked` (revogada).
  A ativação e o desvínculo são feitos em transação com bloqueio (`FOR UPDATE`).
- Se quiser outro nome de banco, altere o `CREATE DATABASE`/`USE` no schema e o `DB_NAME` no `.env`
  e rode `php database/migrate.php` para o novo banco.

---

## Variáveis de ambiente

Copie `.env.example` para `.env` (o `install.bat` já faz isso) e ajuste:

| Variável | Descrição | Padrão / exemplo |
| --- | --- | --- |
| `DISCORD_TOKEN` | Token do bot. | `SEU_TOKEN_DO_BOT` |
| `DISCORD_CLIENT_ID` | Application/Client ID (usado no OAuth2 e no link de convite). | `SEU_CLIENT_ID` |
| `DISCORD_CLIENT_SECRET` | Client Secret do OAuth2. | `SEU_CLIENT_SECRET` |
| `DISCORD_REDIRECT_URI` | URL de callback cadastrada no Developer Portal. | `http://localhost:5173/auth/callback` |
| `FRONTEND_URL` | Origem do painel. Usada nos redirecionamentos pós-OAuth, CORS e validação de `Origin`. | `http://localhost:5173` |
| `PANEL_URL` | URL colocada no botão **Abrir painel** do comando `/painel`. | `http://localhost:5173` |
| `API_URL` | URL pública da API (referência/integrações; o painel usa caminhos relativos). | `http://localhost:8000` |
| `BOT_INTERNAL_URL` | Endereço da API interna do bot, usado pelo PHP para invalidar o cache. | `http://127.0.0.1:3001` |
| `BOT_INTERNAL_PORT` | Porta da API interna do bot (escuta apenas em `127.0.0.1`). | `3001` |
| `INTERNAL_SECRET` | Segredo compartilhado PHP ↔ bot (`X-Internal-Secret`). **Troque o valor de exemplo.** | string longa e aleatória |
| `DB_HOST` | Host do MySQL/MariaDB. | `127.0.0.1` |
| `DB_PORT` | Porta do banco. | `3306` |
| `DB_NAME` | Nome do banco. | `basic_bot` |
| `DB_USER` | Usuário do banco. | `root` |
| `DB_PASS` | Senha do banco. | vazio |
| `GUILD_ID` | Opcional. Se preenchido, registra os slash commands apenas neste servidor (ideal para testes). | vazio |
| `DEPLOY_COMMANDS` | `true` registra os comandos automaticamente ao iniciar; `false` desativa. | `true` |
| `OWNER_DISCORD_ID` | ID numérico do Discord do proprietário do BASIC. Somente esta conta acessa `/admin/keys` e gera/revoga/desvincula chaves. Vazio ou inválido bloqueia o acesso administrativo. | vazio (ou seu ID) |
| `SESSION_SECURE` | `true` em produção com HTTPS (cookie `Secure`). | `false` |
| `APP_DEBUG` | `true` exibe detalhes de erros da API/Discord; use `false` em produção. | `true` |

> O mesmo `.env` da raiz é lido pelo PHP (`backend/src/bootstrap.php`) e pelo bot
> (`bot/index.js`). O arquivo está no `.gitignore` e não deve ser versionado.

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
2. Clique em **Entrar com Discord** e autorize. Você verá apenas servidores em que é dono ou tem
   `Gerenciar Servidor`/`Administrador` **e** onde o BASIC está presente.
3. Se a lista estiver vazia, confirme que o bot está online, que foi convidado pelo link do painel
   e clique em **Atualizar lista** (o bot sincroniza os servidores ao entrar e no evento
   `guildCreate`).
4. **Ative o servidor:** enquanto ele não tem chave, o painel mostra a tela de ativação com os
   planos e o campo da chave. Gere uma chave em **Chaves de ativação** (botão visível apenas para o
   `OWNER_DISCORD_ID`) ou use a chave comprada na GGMAX e cole no campo. A chave fica vinculada
   permanentemente ao servidor e libera os módulos do plano.
5. Escolha o servidor para abrir a **Visão geral** (estatísticas, plano atual, estado do bot,
   atalhos e atividades recentes).
6. Abra um módulo na barra lateral, configure, ative o switch e clique em **Salvar alterações**.
   O bot aplica a configuração na hora, sem reiniciar. Módulos fora do plano aparecem com cadeado
   no menu e na visão geral.
7. Em **Configurações** você altera a cor de destaque do painel para aquele servidor.
8. No Discord, use `/painel` para gerar o embed com o botão **Abrir painel** para a equipe.

---

## Ativação e planos

O BASIC usa **chaves de ativação permanentes** vinculadas a um único servidor. Não há mensalidade,
assinatura nem cobrança automática dentro do sistema: no modelo de revenda, o pagamento acontece na
**GGMAX** e o comprador recebe um código `BASIC-XXXX-XXXX-XXXX-XXXX` para ativar o servidor.

### Planos

Os planos ficam em `backend/config/plans.php` e são espelhados em `bot/src/utils/plans.js` e
`frontend/src/constants/plans.js` — altere os três arquivos juntos se mudar a composição.

| Plano | Módulos incluídos | Indicado para |
| --- | --- | --- |
| **Bronze** | Boas-vindas, Despedida, Autorole, Cargos por botões, Anúncios e Registros (6) | Organização essencial |
| **Prata** | Todos os do Bronze + Sugestões, Enquetes e Feedback (9) | Comunidade engajada |
| **Ouro** | Todos os 11 módulos (inclui Mensagens automáticas e Comunidade) | Automação completa |

Não há limite de membros por plano. A chave define o plano e a ativação é permanente; para mudar de
plano, o suporte desvincula a chave atual do servidor e o administrador ativa uma chave do novo plano.

### Formato e regras da chave

- Formato: `BASIC-XXXX-XXXX-XXXX-XXXX` (4 grupos de 4 caracteres).
- Alfabeto sem caracteres ambíguos (`I`, `O`, `0`, `1`): `ABCDEFGHJKLMNPQRSTUVWXYZ23456789`.
- A digitação aceita minúsculas, espaços e a chave sem hífens ou sem o prefixo `BASIC`; o sistema
  normaliza para o formato canônico.
- Cada chave nasce **disponível**, pode ser **utilizada** em um único servidor ou **revogada**
  (somente enquanto disponível). Uma chave utilizada não pode ser revogada diretamente.
- Nos logs administrativos e no status de ativação o código aparece mascarado
  (`BASIC-****-****-****-XXXX`); a lista administrativa mostra o código completo para cópia.
- O servidor precisa ter o bot presente (`bot_present = 1`) para ativar, e não pode estar ativado
  duas vezes.

### Como vender e ativar (fluxo GGMAX)

1. O proprietário (`OWNER_DISCORD_ID`) abre **Servidores → Chaves de ativação** (`/admin/keys`).
2. Gera um lote por plano (1 a 100 chaves por vez), opcionalmente com lote/observação, e copia os
   códigos.
3. Publica as chaves na GGMAX e entrega o código ao comprador após a compra (a GGMAX cuida do
   pagamento; o BASIC não processa pagamentos).
4. O comprador entra no painel com o Discord, convida o bot pelo link de convite, abre o servidor e
   ativa com a chave na **tela de ativação**.
5. Na hora o plano é liberado no painel e o bot recebe `POST /reload` interno; em até 60 s o cache
   do bot expira sozinho se o reload falhar.

### Ações do proprietário (`/admin/keys`)

- **Gerar chaves:** escolhe plano, quantidade (1–100), lote e observação; as chaves criadas aparecem
  na hora para copiar (inclusive **Copiar todas**).
- **Filtrar:** por situação (disponível, utilizada, revogada), plano e texto (código, lote,
  observação, ID/nome do servidor).
- **Revogar:** válido só para chaves disponíveis; a chave revogada não ativa nenhum servidor.
- **Desvincular (suporte):** libera o servidor da chave. O servidor perde a ativação, **todos os
  módulos são desativados**, o bot é recarregado e a chave volta a ficar disponível para uso. Use
  esse fluxo para trocar o plano de um servidor (desvincule a chave antiga e ative uma chave do novo
  plano) ou para corrigir uma ativação no servidor errado.

### O que acontece sem ativação ou fora do plano

- **Painel:** servidor sem ativação vê apenas a tela de ativação; módulos fora do plano aparecem
  com cadeado no menu e como **Bloqueado** na visão geral, e o acesso direto mostra a tela de plano
  bloqueado.
- **API:** endpoints de módulos, painéis de cargos, mensagens automáticas, anúncios e configurações
  gerais respondem `403` com código `guild_not_activated` (servidor inativo) ou `module_not_in_plan`
  (módulo fora do plano).
- **Bot:** em servidor inativo, comandos de comunidade/moderação, botões, seletores e mensagens
  automáticas são bloqueados com uma resposta efêmera pedindo a ativação; comandos utilitários
  (`/ajuda`, `/painel`, `/avatar`, `/status` etc.) continuam funcionando. Em servidor ativo, o que
  estiver fora do plano é bloqueado com uma resposta indicando o módulo e o plano atual. Os
  sistemas do bot (boas-vindas, despedida, autorole, logs, sugestões, enquetes, feedback, painéis de
  cargos, comunidade) leem a configuração pelo mesmo serviço e por isso herdam o bloqueio
  (inclusive em caso de erro de banco, fail-closed).
- **Tela de ativação:** mostra os três planos, passo a passo e o campo da chave; após ativar, o
  painel recarrega a lista de servidores e libera o layout completo.

### Configuração mínima

- Defina `OWNER_DISCORD_ID` no `.env` (ID numérico do seu usuário). Sem isso, `/admin/keys` fica
  indisponível (`owner_not_configured`); com outro usuário logado, a API responde
  `403 forbidden_owner` e a página redireciona para `/servers`.
- Depois de mudar o `.env` em produção, reinicie o PHP-FPM (e o bot, se mudar variáveis lidas por
  ele).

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
| `GET` | `/api/me` | Usuário autenticado, token CSRF e `isOwner` (verdadeiro só para o `OWNER_DISCORD_ID`). |
| `GET` | `/api/servers` | Servidores que o usuário pode gerenciar, com `activated`, `plan` e `planName`. |
| `GET` | `/api/servers/{id}/overview` | Estatísticas, ativação/plano, módulos (com `available`), status do bot e atividades. |
| `GET` | `/api/servers/{id}/activation` | Situação de ativação: `activated`, `plan`, `planName`, `planModules`, `activatedAt`, `keyMasked`. |
| `POST` | `/api/servers/{id}/activate` | Ativa o servidor com `{ "code": "BASIC-XXXX-XXXX-XXXX-XXXX" }` (chave permanente). |
| `GET` | `/api/admin/keys` | **Proprietário.** Lista chaves e estatísticas; filtros `status`, `plan`, `batch`, `search`. |
| `POST` | `/api/admin/keys` | **Proprietário.** Gera lote (`quantity` 1–100, `plan`, `batch`, `note`). |
| `POST` | `/api/admin/keys/{id}/revoke` | **Proprietário.** Revoga uma chave disponível. |
| `POST` | `/api/admin/keys/{id}/unlink` | **Proprietário.** Desvincula uma chave utilizada (servidor perde a ativação). |
| `GET` | `/api/servers/{id}/channels` | Canais de texto/anúncios do servidor. |
| `GET` | `/api/servers/{id}/roles` | Cargos do servidor. |
| `GET` / `PUT` | `/api/servers/{id}/settings` | Configurações gerais (cor de destaque, idioma). O `PUT` exige servidor ativado. |
| `GET` | `/api/servers/{id}/modules` | Lista de módulos com estado e configuração (exige servidor ativado). |
| `GET` / `PUT` | `/api/servers/{id}/modules/{module}` | Lê ou salva um módulo (ativa/desativa + configuração); exige o módulo incluído no plano. |
| `GET` / `POST` | `/api/servers/{id}/role-panels` | Lista ou cria painéis de cargos (módulo `roles`). |
| `PUT` / `DELETE` | `/api/servers/{id}/role-panels/{panelId}` | Edita ou remove um painel (módulo `roles`). |
| `POST` | `/api/servers/{id}/role-panels/{panelId}/publish` | Publica/república o painel no canal (módulo `roles`). |
| `POST` | `/api/servers/{id}/announcements` | Publica um anúncio (embed) no canal configurado (módulo `announcements`). |
| `GET` / `POST` | `/api/servers/{id}/auto-messages` | Lista ou cria mensagens automáticas (módulo `automessages`). |
| `PUT` / `DELETE` | `/api/servers/{id}/auto-messages/{messageId}` | Edita ou remove uma mensagem automática (módulo `automessages`). |
| `GET` | `/api/servers/{id}/suggestions` | Histórico de sugestões e votos. |
| `GET` | `/api/servers/{id}/polls` | Histórico de enquetes e resultados. |
| `GET` | `/api/servers/{id}/feedback` | Feedback recebido. |
| `GET` | `/api/servers/{id}/logs` | Histórico administrativo (últimos 100 registros). |

Erros de ativação/plano retornam `403` com `error.code` igual a `guild_not_activated` ou
`module_not_in_plan`; os endpoints `/api/admin/keys*` retornam `403 owner_not_configured` ou
`forbidden_owner` quando o usuário não é o proprietário configurado.

---

## Segurança

- **Tokens somente no servidor:** bot token, client secret, access/refresh tokens ficam no `.env`
  e na sessão PHP; o navegador recebe apenas dados públicos do usuário e o token CSRF.
- **Sessão:** cookie `BASIC_SESSION` `HttpOnly`, `SameSite=Lax` e `Secure` em produção; o ID da
  sessão é regenerado no login e a sessão é destruída no logout.
- **OAuth2:** `state` aleatório por login, validado com `hash_equals`; `prompt=consent`.
- **CSRF:** token por sessão exigido em `POST`/`PUT`/`DELETE` (`X-CSRF-Token`) e verificação de
  `Origin` contra `FRONTEND_URL` em toda escrita da API.
- **Autorização por servidor:** checagem de dono/`ADMINISTRATOR`/`MANAGE_GUILD` e confirmação de
  que o servidor existe no banco com `bot_present = 1`.
- **SQL:** todas as consultas usam PDO com prepared statements; configurações JSON são validadas e
  sanitizadas por módulo (`Validator`).
- **Integração PHP ↔ bot:** a API interna do bot exige `X-Internal-Secret` e escuta apenas em
  `127.0.0.1`.
- **Ativação validada no servidor:** o PHP verifica ativação e plano em cada endpoint de módulo
  (`ActivationService::assertActivated/assertModule`) e o bot repete a checagem antes de executar
  comandos, botões, seletores e mensagens automáticas; em erro de banco o cache do bot falha
  fechado (bloqueia).
- **Chaves de ativação:** geradas com `random_int`, únicas, normalizadas e validadas em transação
  com `SELECT ... FOR UPDATE`; não podem ser reutilizadas em outro servidor nem ativadas em
  servidor com o bot ausente. O gerenciamento (`/admin/keys`) exige sessão autenticada +
  `OWNER_DISCORD_ID` válido e igual ao ID do usuário logado.
- **Erros:** detalhes técnicos só aparecem com `APP_DEBUG=true`; em produção use `false`.

> Para relatar uma vulnerabilidade, **não abra uma issue pública**: siga a
> [Política de Segurança](SECURITY.md) e use a aba **Security → Report a vulnerability** no GitHub.

---

## Solução de problemas

| Sintoma | O que verificar |
| --- | --- |
| Login retorna `?error=db` | O Discord autorizou o login, mas o banco recusou a gravação. Inicie o MySQL/MariaDB (no XAMPP, botão **Start** do MySQL) e tente novamente; confira `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER` e `DB_PASS` no `.env`. |
| Login retorna `?error=oauth` | `DISCORD_CLIENT_ID`, `DISCORD_CLIENT_SECRET` e `DISCORD_REDIRECT_URI` devem ser iguais aos do Developer Portal; a redirect URI precisa ser exatamente a origem do painel + `/auth/callback`. Use sempre `http://localhost:5173` (não troque para `127.0.0.1`) e tente de novo em uma janela anônima. O motivo exato do último erro fica em `backend/storage/logs/php-error.log`. |
| Login retorna `?error=access_denied` | A autorização foi cancelada na tela do Discord; tente novamente. |
| Lista de servidores vazia | O bot precisa estar online, convidado para o servidor e o usuário precisa ser dono ou ter `Gerenciar Servidor`/`Administrador`. Aguarde a sincronização e clique em **Atualizar lista**. |
| Botão "Adicionar o BASIC" não aparece | Preencha um `DISCORD_CLIENT_ID` numérico real no `.env` (placeholders são ocultados de propósito). |
| Bot não inicia | Confira as janelas abertas pelo `start.bat`: token inválido, `DISCORD_CLIENT_ID` ausente, MySQL desligado ou intents privilegiadas desativadas. |
| `npm` bloqueado no PowerShell | Use `npm.cmd` ou execute `install.bat`/`start.bat` pelo Prompt de Comando. |
| Erro de `pdo_mysql` no PHP | Ative `extension=pdo_mysql` no `php.ini` e reinicie a API. |
| Mudança salva não aparece no Discord | Confirme se o módulo está ativado e salvo; veja no log do bot se a chamada `POST /reload` chegou; o cache expira em até 60 s de qualquer forma. |
| Comandos não aparecem no Discord | Comandos globais podem levar alguns minutos; para testes, defina `GUILD_ID` no `.env` (registro instantâneo) e reinicie o bot. Confirme `DEPLOY_COMMANDS=true`. |
| Painel de cargos não publica | Verifique as permissões do bot no canal e se o cargo do bot está acima dos cargos do painel (Gerenciar Cargos). |
| Servidor aparece como "Aguardando ativação" | O servidor ainda não tem chave. Defina `OWNER_DISCORD_ID` no `.env`, reinicie a API, gere uma chave em **Chaves de ativação** (`/admin/keys`) e ative na tela de ativação do servidor (em produção, use a chave vendida na GGMAX). |
| Módulo bloqueado / `403 module_not_in_plan` | O módulo não pertence ao plano do servidor (ex.: Mensagens automáticas e Comunidade são só do Ouro; Sugestões, Enquetes e Feedback são Prata/Ouro). Para trocar de plano, o proprietário desvincula a chave atual e o servidor ativa uma chave do novo plano. |
| Botão **Chaves de ativação** não aparece ou `/admin/keys` volta para `/servers` | `OWNER_DISCORD_ID` está vazio, inválido (precisa ter 15 a 25 dígitos) ou é de outra conta. Preencha com o ID do usuário logado no Discord e reinicie o PHP-FPM. |
| Chave recusada na ativação | Veja a mensagem: `key_not_found` (código errado), `key_used` (já vinculada a outro servidor — o suporte pode desvincular), `key_revoked` (revogada), `already_activated` (o servidor já tem plano), `bot_absent` (convide o bot antes) ou `invalid_key` (formato inválido). |
| Ativação/plano não refletem no bot na hora | A API chama `POST /reload` no bot (`BOT_INTERNAL_URL` + `INTERNAL_SECRET`); se falhar, o cache do bot expira em até 60 s. Confira os logs do bot e teste a API interna. |
| Servidor ativado some/bloqueia módulos depois de desvincular | O desvínculo (suporte) desativa **todos** os módulos e remove o plano; basta ativar novamente com a chave (que volta a ficar disponível) ou com outra chave. |
| Portas ocupadas | 5173 (painel), 8000 (API PHP) e 3001 (API interna do bot) precisam estar livres. |
| `/painel` abre endereço errado | Ajuste `PANEL_URL` no `.env` para a URL pública do painel e reinicie o bot. |

---

## Produção — Deploy em VPS (passo a passo)

Esta seção mostra como colocar o BASIC no ar em uma **VPS Linux (Ubuntu)** no **modelo hospedado**:
uma única instância (painel + bot + banco) atende todos os servidores clientes e você vende
**chaves de ativação permanentes** na GGMAX. Cada cliente ativa o próprio servidor no painel.

> Se preferir o modelo com token próprio (cada cliente instala o BASIC e usa a própria aplicação do
> Discord), o roteiro de instalação é o mesmo — veja a seção
> [Alternativa: token próprio](#alternativa-token-próprio) no final.

### Como funciona (modelo hospedado)

```text
Clientes / proprietário
        │ HTTPS
        ▼
https://painel.seudominio.com ──▶ Nginx (:443, Certbot) ──▶ painel React (frontend/dist)
                                        ├─ /api/*  ──▶ PHP-FPM ──▶ MySQL/MariaDB (config por guild)
                                        └─ /auth/* ──▶ PHP-FPM (OAuth2 do Discord)
                                     │
                                     └─ POST /reload (X-Internal-Secret)
Discord ◀── Gateway/REST ──▶ Bot Node.js (systemd, API interna em 127.0.0.1:3001) ──▶ MySQL
```

- **Uma única aplicação do Discord** (sua, criada no Developer Portal): token, client ID e client
  secret ficam somente no `.env` da VPS. O bot é **um só** para todos os servidores clientes.
- **Clientes compram chaves na GGMAX** (uma chave por servidor). O pagamento é feito fora do BASIC;
  você entrega o código `BASIC-XXXX-XXXX-XXXX-XXXX` ao comprador.
- O cliente entra no painel com o Discord, convida o bot (link de convite do `/api/health` / tela de
  login), abre o servidor e ativa com a chave. A chave fica vinculada para sempre àquele servidor.
- **Você (proprietário)** é definido por `OWNER_DISCORD_ID` e é o único que vê **Chaves de ativação**
  (`/admin/keys`), onde gera lotes, acompanha o uso, revoga chaves não usadas e desvincula chaves
  para suporte/troca de plano.
- Cada servidor tem plano e configurações isolados pelo `guild_id`; ao entrar em um servidor novo, o
  evento `guildCreate` cadastra o servidor **sem ativação e com todos os módulos desativados**.
- **Limite do Discord:** bots sem verificação podem entrar em até **100 servidores**. Para vender
  além disso, será preciso verificar o bot no Developer Portal. Para começar, 100 servidores já
  permitem operar uma carteira inicial de clientes.

> **Importante:** nunca compartilhe o `.env`, o token ou o client secret da sua aplicação. Rode
> apenas **uma instância** do bot com o mesmo token (uma VPS só): duas conexões de gateway causam
> respostas duplicadas e conflitos.

### O que você precisa antes de começar

- VPS Linux **Ubuntu 24.04 LTS** (recomendado) ou 22.04, acesso `root` ou usuário com `sudo`.
  Sugestão: 1–2 vCPUs, 2 GB de RAM e 20 GB de disco (para começar; dimensione conforme o número de
  servidores).
- Domínio/subdomínio (ex.: `painel.seudominio.com`) com registro **A** apontando para o IP da VPS.
  Se usar Cloudflare, deixe o proxy desligado (nuvem cinza) durante a instalação.
- Aplicação do BASIC no Discord Developer Portal com token, client ID e client secret, intents
  **Server Members Intent** e **Message Content Intent** ativadas.
- O projeto BASIC (pasta `BASIC/`) no seu computador, incluindo a pasta `deploy/`.
- Conta na GGMAX para publicar as ofertas e combinar a entrega das chaves com os compradores.

Todos os comandos abaixo são executados **na VPS**, via SSH (`ssh root@SEU_IP`). Troque
`painel.seudominio.com` pelo seu domínio, `SEU_IP` pelo IP da VPS e `SENHA_FORTE` por uma senha
forte.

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

No **Windows (PowerShell)**, na pasta que contém a pasta `BASIC` (ex.: `C:\Users\SeuUsuario`),
compacte o projeto **sem** as pastas `node_modules`, o build antigo e o `.env` local (o `.env` de
produção será criado na VPS):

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

> Alternativas: enviar por SFTP/WinSCP as pastas `backend`, `bot`, `frontend` (sem `node_modules` e
> `frontend/dist`), `database`, `deploy` e `README.md`; ou usar um repositório Git privado
> (`git clone`).

### Passo 3 — Criar o banco de dados (e migrar bancos existentes)

O `database/schema.sql` cria o banco `basic_bot` com as **17 tabelas** (incluindo
`activation_keys`):

```bash
sudo mysql < /var/www/basic/database/schema.sql
sudo mysql -e "SHOW TABLES FROM basic_bot;"   # deve listar 17 tabelas
```

**Se o banco já existia de uma versão anterior** (sem ativação), a migração idempotente deve ser
rodada **depois** de criar o `.env` da VPS (Passo 5):

```bash
sudo -u www-data php /var/www/basic/database/migrate.php
```

Ela cria a tabela `activation_keys`, as colunas `plan`, `activated_at`, `activation_key_id` e
`activated_by` em `guilds` e o índice `idx_guilds_plan`, mostrando `[OK]` em cada passo. Em
instalação nova (como esta), o `schema.sql` já criou tudo e não é preciso rodar a migração.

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

O painel de produção é servido pelo Nginx a partir de `frontend/dist`; o Vite (`npm run dev`) não
roda na VPS.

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

OWNER_DISCORD_ID=SEU_DISCORD_ID_NUMERICO

SESSION_SECURE=true
APP_DEBUG=false
```

Proteja o arquivo (apenas o `www-data`, que roda o PHP e o bot, precisa ler):

```bash
sudo chown www-data:www-data /var/www/basic/.env
sudo chmod 600 /var/www/basic/.env
```

- `DISCORD_REDIRECT_URI`, `FRONTEND_URL` e `PANEL_URL` usam o domínio **HTTPS** — o OAuth2 só
  funciona assim.
- `OWNER_DISCORD_ID` é o ID numérico do **seu** usuário no Discord (ative o Modo Desenvolvedor em
  Configurações → Avançado e use **Copiar ID do usuário**). Só essa conta acessa `/admin/keys`.
- `INTERNAL_SECRET` autentica as chamadas PHP → bot (`POST /reload`) e precisa ser igual nos dois
  lados (o mesmo `.env` é lido por ambos).
- `SESSION_SECURE=true` faz o cookie de sessão só trafegar em HTTPS; `APP_DEBUG=false` esconde
  detalhes técnicos dos erros.
- `GUILD_ID` deve ficar vazio para registrar os comandos globalmente (todos os servidores).

Se você está migrando um banco de uma versão anterior do BASIC (sem ativação), rode agora a
migração idempotente — ela lê o `.env` que acabou de ser criado:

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

- `/` → painel React (`frontend/dist`) com fallback para `index.html` nas rotas do React Router;
- `/api/*` e `/auth/*` → `backend/public/index.php` via PHP-FPM (`/run/php/php8.3-fpm.sock`);
- `/assets/*` com cache longo; arquivos `.php` diretos e ocultos bloqueados; cabeçalhos básicos de
  segurança.

Se o seu socket não for `php8.3-fpm.sock`, confira `ls /run/php/` e ajuste as duas linhas
`fastcgi_pass`.

### Passo 7 — Ativar HTTPS com Certbot

```bash
sudo certbot --nginx -d painel.seudominio.com
```

Escolha a opção de **redirecionar HTTP para HTTPS** quando perguntado. O Certbot configura o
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

O unit roda o bot como `www-data`, em `/var/www/basic/bot`, com `Restart=always`; o bot lê o `.env`
da raiz do projeto. Logs:

```bash
sudo journalctl -u basic-bot -n 60 --no-pager
```

Procure mensagens como `Bot conectado como ...`, `comando(s) registrado(s) globalmente` e
`API interna do bot ouvindo em http://127.0.0.1:3001`.

### Passo 9 — Backup automático do banco

Os modelos `deploy/backup-basic.sh`, `deploy/basic-backup.service` e `deploy/basic-backup.timer`
fazem um dump diário às 03:00 em `/var/backups/basic` e removem backups com mais de 30 dias:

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

O script usa o `mysqldump` como root (autenticação local do MariaDB). Guarde também uma cópia segura
do `.env` fora da VPS. Para mudar diretório/prazo, edite `BACKUP_DIR`/`KEEP_DAYS` no script ou use
`sudo systemctl edit basic-backup.service` com `Environment=`.

### Passo 10 — Conferir se está tudo funcionando

```bash
curl -s https://painel.seudominio.com/api/health
```

A resposta deve ser parecida com:

```json
{"ok":true,"database":true,"bot":{"online":true,"ping":42,"uptime":120,"guilds":1,"lastHeartbeat":"..."},"clientId":"123456789012345678","inviteUrl":"https://discord.com/api/oauth2/authorize?client_id=123456789012345678&permissions=268520544&scope=bot%20applications.commands"}
```

- `"ok":true,"database":true` → API e banco funcionando.
- `"bot":{"online":true}` → o bot está conectado (o heartbeat é gravado a cada 30 s; o painel
  considera online se o último tiver menos de 2 minutos).
- `inviteUrl` é o link de convite da **sua** aplicação (também aparece na tela de login e na lista
  de servidores).

Status dos serviços e teste da API interna:

```bash
sudo systemctl status nginx php8.3-fpm mariadb basic-bot --no-pager
curl -s -H "X-Internal-Secret: SUA_CHAVE_INTERNA" http://127.0.0.1:3001/health
```

### Passo 11 — Configurar o Discord Developer Portal para o modelo hospedado

1. Acesse <https://discord.com/developers/applications> → **sua** aplicação do BASIC.
2. **OAuth2 → Redirects**: adicione exatamente
   `https://painel.seudominio.com/auth/callback` e clique em **Save Changes**. Pode manter
   `http://localhost:5173/auth/callback` se for continuar testando na sua máquina.
3. **Bot**:
   - **Server Members Intent** e **Message Content Intent** ativados em *Privileged Gateway
     Intents*;
   - **Requires OAuth2 Code Grant** desativado;
   - **Public Bot** **ativado** — é o que permite que os clientes convidem o bot para os servidores
     deles pelo link de convite do painel.
4. **General Information**: ajuste nome, avatar e descrição como preferir.
5. **Limite:** sem verificação o bot entra em até **100 servidores**. Ao chegar perto disso,
   solicite a verificação do bot no Developer Portal para continuar vendendo.
6. **Token:** se precisar resetar, atualize `DISCORD_TOKEN` no `.env` e reinicie o bot
   (`sudo systemctl restart basic-bot`).

### Passo 12 — Gerar chaves e vender na GGMAX

1. Acesse **`https://painel.seudominio.com`**, clique em **Entrar com Discord** e autorize com a
   conta que está em `OWNER_DISCORD_ID`.
2. Na tela de servidores aparece o botão **Chaves de ativação** (só para o proprietário). Abra
   `/admin/keys`.
3. Gere um lote por plano (Bronze, Prata, Ouro), quantidade de 1 a 100, com lote/observação para
   controle (ex.: `ggmax-ouro-01`). Copie os códigos (**Copiar** ou **Copiar todas**).
4. Teste o fluxo completo no seu próprio servidor: convide o bot, abra o servidor (aparece a tela de
   ativação), ative com uma chave e confirme que os módulos do plano foram liberados e que os
   módulos de planos superiores aparecem bloqueados.
5. Publique as ofertas na GGMAX. A GGMAX cuida do pagamento; após a compra, entregue o código ao
   comprador (conforme o fluxo de entrega que você usar na plataforma).
6. O comprador entra no painel com o Discord, convida o bot (botão **Adicionar o BASIC** / link de
   convite), abre o servidor, cola a chave e clica em **Ativar servidor**.
7. Para dar suporte, use os filtros de `/admin/keys`: **Revogar** uma chave disponível (ex.: código
   extraviado) ou **Desvincular** uma chave utilizada (corrige servidor errado ou permite trocar de
   plano). Ao desvincular, o servidor perde a ativação e os módulos são desativados; a chave volta a
   ficar disponível.
8. Acompanhe as estatísticas no topo da página de chaves (total, disponíveis, utilizadas, revogadas)
   para saber quantas chaves ainda há para vender.

> O BASIC não processa pagamentos nem se integra automaticamente à GGMAX: o controle de quais
> chaves foram vendidas é seu (use os campos **lote** e **observação** para organizar os pedidos).

### Passo 13 — Atualizações futuras

Depois de enviar os arquivos novos para a VPS (novo `tar`/`scp` ou `git pull`):

```bash
sudo chown -R www-data:www-data /var/www/basic

cd /var/www/basic/bot
sudo npm ci --omit=dev

cd /var/www/basic/frontend
sudo npm ci
sudo npm run build

# somente se database/schema.sql mudou (idempotente):
sudo -u www-data php /var/www/basic/database/migrate.php

sudo systemctl restart basic-bot
sudo systemctl reload php8.3-fpm
```

- O `.env` não faz parte do pacote enviado (`--exclude "BASIC/.env"`), então não é sobrescrito.
- Se você alterar os modelos em `deploy/`, copie-os novamente para `/etc/nginx/...`,
  `/etc/systemd/system/...` e rode `sudo nginx -t` / `sudo systemctl daemon-reload`.
- Se alterar a composição dos planos, mude os três arquivos em sincronia
  (`backend/config/plans.php`, `bot/src/utils/plans.js`, `frontend/src/constants/plans.js`) e
  recompile o painel + reinicie o bot.

### Passo 14 — Segurança da VPS

```bash
sudo ufw allow OpenSSH
sudo ufw allow 'Nginx Full'
sudo ufw enable
sudo ufw status
```

- Só as portas **22 (SSH), 80 e 443 (Nginx)** devem estar abertas. **Não** abra `3306` (MariaDB),
  `3001` (API interna do bot), `8000` ou `5173`.
- A API interna (`127.0.0.1:3001`) só aceita requisições locais com o `X-Internal-Secret`.
- Use senhas fortes e, de preferência, chave SSH no lugar de senha; mantenha o sistema atualizado
  (`sudo apt update && sudo apt upgrade -y`).
- Nunca compartilhe o `.env`; se o token ou o client secret vazarem, faça **Reset** no Developer
  Portal e atualize o `.env` na VPS.
- Mantenha o MariaDB escutando apenas em `127.0.0.1` e o usuário `basic` com acesso somente ao
  banco `basic_bot`.
- Faça backup do banco (Passo 9) e guarde uma cópia do `.env` e das chaves vendidas fora da VPS.
- **Limite do Discord:** bots sem verificação podem entrar em até **100 servidores**.

### Solução de problemas na VPS

| Sintoma | O que verificar |
| --- | --- |
| Página em branco ou 404 no painel | Confirme que `frontend/dist/index.html` existe (`sudo npm run build` em `frontend/`) e que o `root` do Nginx aponta para `/var/www/basic/frontend/dist`. |
| `502 Bad Gateway` em `/api/*` | `sudo systemctl status php8.3-fpm`; confira se o socket em `fastcgi_pass` existe (`ls /run/php/`); veja `sudo tail -n 50 /var/log/nginx/error.log`. |
| `redirect_uri de OAuth2 inválido` | A URL em `DISCORD_REDIRECT_URI` precisa ser **idêntica** à cadastrada em OAuth2 → Redirects (`https://painel.seudominio.com/auth/callback`). |
| Login volta para a tela de login ou dá 401 | Acesse pelo domínio **HTTPS** correto; `FRONTEND_URL` deve ser exatamente `https://painel.seudominio.com`; `SESSION_SECURE=true` só funciona com HTTPS; após mudar o `.env`, reinicie o PHP-FPM (`sudo systemctl restart php8.3-fpm`). |
| Bot aparece offline no painel | `sudo journalctl -u basic-bot -n 100 --no-pager`; verifique token, intents ativadas e `DB_USER`/`DB_PASS`. |
| Erro de banco (`Access denied`) | O usuário `basic` foi criado com a mesma senha do `.env` e tem `GRANT` em `basic_bot.*` nos hosts `localhost` e `127.0.0.1`. |
| Servidor não aparece no painel | O bot precisa estar online, presente no servidor (`SELECT guild_id, name, bot_present FROM basic_bot.guilds;`) e o usuário precisa ser dono ou ter Gerenciar Servidor/Administrador. |
| Tabela/coluna de ativação não existe (`activation_keys`, `plan`) | Rode a migração: `sudo -u www-data php /var/www/basic/database/migrate.php` (idempotente). Em instalação nova, importe `database/schema.sql`. |
| Página **Chaves de ativação** some ou dá 403 | `OWNER_DISCORD_ID` precisa ser o ID numérico da conta logada; depois de alterar o `.env`, reinicie o PHP-FPM. |
| Chave não ativa | Confira a mensagem exibida: `key_used` (já vinculada a outro servidor — use **Desvincular** se for suporte), `key_revoked`, `already_activated`, `bot_absent` (o bot precisa estar no servidor) ou `key_not_found`. |
| Ativação não reflete no bot | Teste `curl -s -H "X-Internal-Secret: SUA_CHAVE" http://127.0.0.1:3001/health` e confira `BOT_INTERNAL_URL=http://127.0.0.1:3001`; o bot recarrega sozinho em até 60 s. |
| Alterações salvas não chegam ao Discord | Confirme `INTERNAL_SECRET` e `BOT_INTERNAL_URL` (o mesmo `.env` para PHP e bot); o cache também expira em 60 s. |
| Comandos não aparecem no Discord | Eles são registrados globalmente ao iniciar o bot; aguarde alguns minutos. Veja nos logs `comando(s) registrado(s) globalmente`. |
| Clientes não conseguem convidar o bot | Ative **Public Bot** no Developer Portal (Bot) e use o link de convite do painel. |
| Limite de servidores atingido | Bots sem verificação entram em até 100 servidores; solicite a verificação do bot no Developer Portal. |
| Backup não gerado | `sudo systemctl status basic-backup.service` e `sudo journalctl -u basic-backup.service -n 50 --no-pager`; rode `sudo /usr/local/sbin/basic-backup.sh` manualmente para ver o erro. |

### Alternativa: token próprio

O roteiro acima continua válido para uma instalação **independente** (cada cliente na própria VPS,
com a própria aplicação do Discord), mudando apenas:

- Cada instalação usa **o próprio** `DISCORD_TOKEN`, `DISCORD_CLIENT_ID` e
  `DISCORD_CLIENT_SECRET` (nunca compartilhe tokens entre instalações).
- O dono da instalação define o próprio `OWNER_DISCORD_ID` e gera as chaves que quiser em
  `/admin/keys` — inclusive para ativar o próprio servidor, já que o BASIC sempre exige ativação por
  chave. Nesse modelo, `Public Bot` pode ficar desativado se o bot for usado só nos servidores do
  dono.
- A pasta `deploy/` (Nginx, systemd, backup) e a migração `database/migrate.php` funcionam da mesma
  forma.

---

## Licença

Este projeto é distribuído sob **licença proprietária — todos os direitos reservados**. O código
está disponível publicamente apenas para visualização, avaliação e referência pessoal. Não é
permitido copiar, modificar, redistribuir, hospedar, revender ou usar comercialmente o BASIC, no
todo ou em parte, sem autorização prévia e por escrito do titular.

Veja o texto completo em [LICENSE](LICENSE). Para licenciamento comercial, entre em contato pelo
perfil no GitHub do titular.

As alterações de cada versão estão documentadas no [CHANGELOG.md](CHANGELOG.md); para relatar
vulnerabilidades, siga a [Política de Segurança](SECURITY.md).
