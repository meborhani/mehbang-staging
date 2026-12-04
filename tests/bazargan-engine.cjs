const assert = require('node:assert/strict');
const E = require('../games/bazargan/engine.js');

{
  const game = E.createGame(4, ['تو', 'الف', 'ب', 'ج']);
  assert.equal(game.places.length, 16);
  assert.equal(game.players.length, 4);
  assert.equal(game.turn, 0);
  assert.equal(game.players[0].place, 7, 'all merchants start at the fountain');
  assert.equal(game.players[0].assistantsInStack, 4);
  assert.deepEqual(game.players[0].goods, [0, 0, 0, 0]);
}

{
  const game = E.createGame(2, ['تو', 'رایانه']);
  assert.equal(E.move(game, 0, 5), true, 'a merchant can move two orthogonal places');
  assert.equal(game.players[0].place, 5);
  assert.equal(game.players[0].assistantsInStack, 3);
  assert.equal(game.players[0].assistantPlaces.includes(7), true, 'an assistant stays at the place left');
  assert.equal(E.move(game, 0, 6), false, 'a merchant moves only once per turn');
  assert.equal(E.move(game, 0, 10), false, 'diagonal movement is rejected');
  assert.equal(E.move(game, 0, 16), false, 'movement longer than two places is rejected');
}

{
  const game = E.createGame(2, ['تو', 'رایانه']);
  E.move(game, 0, 3);
  assert.equal(E.takeWarehouse(game, 0), true);
  assert.deepEqual(game.players[0].goods, [2, 0, 0, 0]);
  assert.equal(E.takeWarehouse(game, 0), false, 'a warehouse action is only available at a warehouse');
}

{
  const game = E.createGame(2, ['تو', 'رایانه']);
  game.players[0].goods = [1, 0, 0, 0];
  game.players[0].place = 3;
  assert.equal(E.takeWarehouse(game, 0), true);
  assert.deepEqual(game.players[0].goods, [2, 0, 0, 0], 'warehouse respects cart capacity');
  E.advanceTurn(game);
  E.advanceTurn(game);
  game.players[0].goods = [2, 0, 0, 0];
  game.players[0].place = 3;
  assert.equal(E.takeWarehouse(game, 0), false, 'a full cart cannot take more goods');
}

{
  const game = E.createGame(2, ['تو', 'رایانه']);
  game.players[0].goods = [2, 2, 1, 0];
  game.players[0].place = 13;
  assert.equal(E.buyRuby(game, 0), true);
  assert.equal(game.players[0].rubies, 1);
  assert.equal(game.players[0].goods.reduce((a, b) => a + b, 0), 0);
}

{
  const game = E.createGame(2, ['تو', 'رایانه']);
  const action = E.chooseAiAction(game, 1);
  assert.equal(typeof action, 'object');
  assert.equal(typeof action.place, 'number');
  assert.equal(E.advanceTurn(game), true);
  assert.equal(game.turn, 1);
}

console.log('bazargan engine contract: PASS');
