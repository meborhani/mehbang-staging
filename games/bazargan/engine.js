'use strict';

const GRID_SIZE = 4;
const START_PLACE = 7;
const RUBY_GOAL = 5;
const GOODS = ['پارچه', 'ادویه', 'خشکبار', 'سفال'];

const PLACE_DEFS = [
  ['گاری‌ساز', 'wainwright'],
  ['انبار ابریشم', 'warehouse-fabric'],
  ['انبار ادویه', 'warehouse-spice'],
  ['انبار خشکبار', 'warehouse-fruit'],
  ['چاپارخانه', 'post-office'],
  ['کاروانسرا', 'caravanserai'],
  ['آب‌انبار بازار', 'fountain'],
  ['بازار زیرزمینی', 'black-market'],
  ['قهوه‌خانه', 'tea-house'],
  ['بازارچه', 'small-market'],
  ['بازار بزرگ', 'large-market'],
  ['داروغه‌خانه', 'police-station'],
  ['خزانهٔ شاهی', 'sultan-palace'],
  ['مسجد بازار', 'small-mosque'],
  ['مسجد جامع', 'great-mosque'],
  ['جواهرفروشی', 'gemstone-dealer']
].map(([name, type], index) => ({ id: index + 1, name, type, row: Math.floor(index / GRID_SIZE), col: index % GRID_SIZE }));

function createPlayer(name, index) {
  return {
    id: index,
    name: String(name || `بازیکن ${index + 1}`),
    place: START_PLACE,
    assistantsInStack: 4,
    assistantPlaces: [],
    goods: [0, 0, 0, 0],
    capacity: 2,
    rubies: 0,
    coins: index + 2,
    bonusCards: [],
    mosqueTiles: [],
    familyPlace: 12,
    hasMoved: false,
    actionDone: false
  };
}

function createGame(playerCount = 2, names = []) {
  const count = Math.max(2, Math.min(5, Number(playerCount) || 2));
  return {
    phase: 'playing',
    turn: 0,
    round: 1,
    winner: null,
    places: PLACE_DEFS.map(place => ({ ...place })),
    players: Array.from({ length: count }, (_, index) => createPlayer(names[index], index)),
    rubiesAvailable: 5,
    rubyCost: 5,
    goods: GOODS.slice(),
    log: []
  };
}

function playerAt(game, playerIndex) {
  return game.players[playerIndex];
}

function distance(from, to) {
  return Math.abs(from.row - to.row) + Math.abs(from.col - to.col);
}

function placeById(game, id) {
  return game.places.find(place => place.id === Number(id)) || null;
}

function move(game, playerIndex, targetId) {
  if (!game || game.phase !== 'playing' || game.turn !== playerIndex) return false;
  const player = playerAt(game, playerIndex);
  if (player.hasMoved || player.actionDone) return false;
  const from = placeById(game, player.place);
  const target = placeById(game, targetId);
  const straight = from && target && (from.row === target.row || from.col === target.col);
  if (!from || !target || from.id === target.id || !straight || distance(from, target) < 1 || distance(from, target) > 2) return false;
  const assistantIndex = player.assistantPlaces.indexOf(target.id);
  if (assistantIndex >= 0) {
    player.assistantPlaces.splice(assistantIndex, 1);
    player.assistantsInStack += 1;
  } else {
    if (player.assistantsInStack <= 0) return false;
    player.assistantsInStack -= 1;
    player.assistantPlaces.push(from.id);
  }
  player.place = target.id;
  player.hasMoved = true;
  game.log.push(`${player.name} به ${target.name} رفت.`);
  return true;
}

function takeWarehouse(game, playerIndex) {
  if (!game || game.phase !== 'playing' || game.turn !== playerIndex) return false;
  const player = playerAt(game, playerIndex);
  if (player.actionDone) return false;
  const goodsIndex = { 2: 1, 3: 0, 4: 2 }[player.place];
  if (goodsIndex === undefined) return false;
  const availableCapacity = player.capacity - player.goods.reduce((sum, amount) => sum + amount, 0);
  if (availableCapacity <= 0) return false;
  player.goods[goodsIndex] += availableCapacity;
  player.actionDone = true;
  game.log.push(`${player.name} از انبار کالا برداشت.`);
  return true;
}

function buyRuby(game, playerIndex) {
  if (!game || game.phase !== 'playing' || game.turn !== playerIndex) return false;
  const player = playerAt(game, playerIndex);
  if (player.actionDone) return false;
  if (![13, 16].includes(player.place)) return false;
  const totalGoods = player.goods.reduce((sum, amount) => sum + amount, 0);
  if (totalGoods < game.rubyCost || game.rubiesAvailable <= 0) return false;
  player.goods = [0, 0, 0, 0];
  player.rubies += 1;
  player.actionDone = true;
  game.rubiesAvailable -= 1;
  game.rubyCost += 1;
  if (player.rubies >= RUBY_GOAL) {
    game.phase = 'finished';
    game.winner = playerIndex;
  }
  game.log.push(`${player.name} یک جواهر گرفت.`);
  return true;
}

function chooseAiAction(game, playerIndex) {
  const player = playerAt(game, playerIndex);
  const targets = player.goods.reduce((sum, amount) => sum + amount, 0) >= game.rubyCost ? [13, 16] : [2, 3, 4];
  const target = targets.reduce((best, id) => {
    const place = placeById(game, id);
    const bestPlace = best && placeById(game, best);
    return !best || distance(placeById(game, player.place), place) < distance(placeById(game, player.place), bestPlace) ? id : best;
  }, null);
  return { place: target, action: targets.includes(target) && [13, 16].includes(target) ? 'buy-ruby' : 'warehouse' };
}

function advanceTurn(game) {
  if (!game || game.phase !== 'playing') return false;
  game.turn = (game.turn + 1) % game.players.length;
  game.players[game.turn].hasMoved = false;
  game.players[game.turn].actionDone = false;
  if (game.turn === 0) game.round += 1;
  return true;
}

const api = { GOODS, PLACE_DEFS, RUBY_GOAL, createGame, move, takeWarehouse, buyRuby, chooseAiAction, advanceTurn };

if (typeof module !== 'undefined') module.exports = api;
if (typeof window !== 'undefined') window.BazarganEngine = api;
