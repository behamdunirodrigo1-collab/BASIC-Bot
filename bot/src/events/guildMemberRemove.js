'use strict';

const leave = require('../systems/leave');
const logs = require('../systems/logs');

module.exports = {
  name: 'guildMemberRemove',
  async execute(member) {
    await leave.handleMemberRemove(member);
    await logs.handleMemberRemove(member);
  },
};
