'use strict';

const rolePanels = require('../systems/rolePanels');

module.exports = {
  name: 'messageReactionRemove',
  async execute(reaction, user) {
    await rolePanels.handleReaction(reaction, user, false);
  },
};
