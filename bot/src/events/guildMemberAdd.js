'use strict';

const welcome = require('../systems/welcome');
const autorole = require('../systems/autorole');
const logs = require('../systems/logs');

module.exports = {
  name: 'guildMemberAdd',
  async execute(member) {
    await welcome.handleMemberAdd(member);
    await autorole.handleMemberAdd(member);
    await logs.handleMemberAdd(member);
  },
};
