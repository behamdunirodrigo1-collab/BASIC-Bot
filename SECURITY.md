# Política de segurança

## Versões suportadas

Apenas a versão mais recente (linha `1.0.x`) recebe correções de segurança.

## Como reportar uma vulnerabilidade

**Não abra uma issue pública** para relatar problemas de segurança.

Use a aba **Security → Report a vulnerability** deste repositório no GitHub
(GitHub Security Advisories). O relato fica visível apenas para os mantenedores.

Inclua, se possível:

- descrição da vulnerabilidade e impacto;
- passos para reproduzir ou prova de conceito;
- versão/arquivo afetado e ambiente (Node.js, PHP, banco);
- sugestão de correção, se houver.

Nunca envie tokens reais, senhas, chaves de ativação válidas ou dados pessoais
de terceiros no relato.

## O que está no escopo

- API PHP (`backend/`): autenticação, OAuth2, sessão, CSRF, autorização por
  servidor, SQL injection, validação de entrada e upload de dados.
- Bot (`bot/`): permissões de comandos, validação de interações, API interna e
  isolamento entre servidores.
- Painel (`frontend/`): XSS, exposição de tokens e fluxo de login.
- Deploy (`deploy/`): configurações inseguras de Nginx, systemd e backup.

## O que não está no escopo

- Ataques de engenharia social, negação de serviço volumétrica ou problemas na
  infraestrutura do Discord.
- Vulnerabilidades em dependências de terceiros sem impacto demonstrável no
  projeto (nesses casos, prefira reportar ao mantenedor da dependência).

## Prazo de resposta

O titular buscará confirmar o recebimento em até **5 dias úteis** e manterá o
relator informado sobre a análise e a correção.
