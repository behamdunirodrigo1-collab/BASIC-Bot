'use strict';

/** Erro esperado, cuja mensagem pode ser exibida ao usuário do Discord. */
class UserError extends Error {
  constructor(message) {
    super(message);
    this.name = 'UserError';
    this.expected = true;
  }
}

module.exports = { UserError };
