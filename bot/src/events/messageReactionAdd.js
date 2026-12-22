'use strict';

const rolePanels = require('../systems/rolePanels');

module.exports = {
  name: 'messageReactionAdd',
  async execute(reaction, user) {
    await rolePanels.handleReaction(reaction, user, true);
  },
};
