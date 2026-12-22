'use strict';

const community = require('../systems/community');

module.exports = {
  name: 'messageCreate',
  async execute(message) {
    await community.handleMessage(message);
  },
};
