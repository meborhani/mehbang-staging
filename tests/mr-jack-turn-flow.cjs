const assert = require('node:assert/strict');

global.window = global;
require('../games/mr-jack/board.js');
require('../games/mr-jack/engine.js');
const E = global.MrJackEngine;

const game = E.newGame({ mode: 'local' });
game.cards = ['stealthy', 'holmes', 'smith', 'watson'];
assert.equal(E.choose(game, 'stealthy'), true);
const destination = E.legalMoves(game, 'stealthy')[0];
assert(destination, 'the first character has at least one legal move');
assert.equal(E.move(game, 'stealthy', destination).ok, true);
assert.equal(game.step, 1, 'the first character action advances the round step');
assert.equal(game.phase, 'activation', 'the next action returns to character selection');
assert.equal(E.choose(game, 'holmes'), true, 'the next character can be selected immediately');
