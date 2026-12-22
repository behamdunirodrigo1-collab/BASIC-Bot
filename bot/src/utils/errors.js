'use strict';

class UserError extends Error {
  constructor(message) {
    super(message);
    this.name = 'UserError';
    this.expected = true;
  }
}

module.exports = { UserError };
