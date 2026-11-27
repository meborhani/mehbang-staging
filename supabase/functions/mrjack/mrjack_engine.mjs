(function (root) {
  'use strict';
  var B = root.MrJackBoard;
  var chars = B.characters;
  var dirs = B.directions;
  var byId = function (id) { return B.byId(id); };
  var clone = function (x) { return JSON.parse(JSON.stringify(x)); };
  var random = function (a) { return a[Math.floor(Math.random() * a.length)]; };
  function log(s, type, data) {
    if (!Array.isArray(s.history)) s.history = [];
    s.history.push(Object.assign({ type: type, round: s.round, at: Date.now() }, data || {}));
  }

  function turnOrder(round) {
    return round % 2 ? ['detective', 'jack', 'jack', 'detective'] : ['jack', 'detective', 'detective', 'jack'];
  }
  function chooseCards() { return chars.map(function (c) { return c.id; }).sort(function () { return Math.random() - .5; }).slice(0, 4); }
  function newGame(options) {
    options = options || {};
    var role = options.role === 'jack' ? 'jack' : 'detective';
    var mode = options.mode === 'local' ? 'local' : 'cpu';
    var s = {
      version: 1, mode: mode, humanSide: role, round: 1, phase: 'activation', step: 0,
      jackId: random(chars).id, cards: chooseCards(), used: [],
      characters: chars.map(function (c, i) { return { id: c.id, pos: B.starts[i], suspect: true }; }),
      lamps: B.cells.filter(function (c) { return c.lamp; }).map(function (c) { return c.id; }),
      darkLamps: B.darkLamps.slice(), holes: B.cells.filter(function (c) { return c.hole; }).map(function (c) { return c.id; }),
      blockedExits: B.cells.filter(function (c) { return c.blocked; }).map(function (c) { return c.id; }),
      watsonDirection: 0, witness: 'seen', seen: true, lastWitness: true,
      winner: null, message: 'چهار کارت این دور را یکی‌یکی انتخاب کن.',
      alibi: null, history: []
    };
    log(s, 'start', { mode: mode, humanSide: role });
    return s;
  }
  function actor(s) { return turnOrder(s.round)[s.step] || null; }
  function character(s, id) { return s.characters.find(function (c) { return c.id === id; }); }
  function occupied(s, pos, except) { return s.characters.find(function (c) { return c.id !== except && c.pos === pos; }); }
  function activeLamp(s, pos) { return s.lamps.indexOf(pos) >= 0; }
  function isStreet(id) { var c = byId(id); return !!c && c.terrain === 'street'; }
  function distanceMap(s, origin, max, crossBuildings, charId) {
    var queue = [{ id: origin, n: 0 }], best = {}; best[origin] = 0;
    while (queue.length) {
      var cur = queue.shift(); if (cur.n >= max) continue;
      var next = B.adjacent(cur.id).filter(function (id) { return crossBuildings || isStreet(id); });
      if (s.holes.indexOf(cur.id) >= 0 && s.holes.length > 1) {
        s.holes.forEach(function (hole) { if (hole !== cur.id) next.push(hole); });
      }
      next.forEach(function (id) {
        var n = cur.n + 1;
        if (best[id] == null || n < best[id]) { best[id] = n; queue.push({ id: id, n: n }); }
      });
    }
    delete best[origin];
    return Object.keys(best).filter(function (id) { return isStreet(id) && best[id] <= max && !occupied(s, id, charId); });
  }
  function legalMoves(s, id) {
    var c = character(s, id), def = chars.find(function (x) { return x.id === id; });
    if (!c || !def) return [];
    return distanceMap(s, c.pos, def.move, id === 'stealthy', id);
  }
  function watsonRay(s) {
    var w = character(s, 'watson'), lit = [];
    if (!w) return lit;
    var d = dirs[s.watsonDirection || 0], c = byId(w.pos), q = c.q, r = c.r;
    for (var i = 0; i < 7; i++) {
      q += d[0]; r += d[1];
      var next = byId(q + ',' + r);
      if (!next || next.terrain !== 'street' || s.darkLamps.indexOf(next.id) >= 0) break;
      lit.push(next.id);
    }
    return lit;
  }
  function litCells(s) {
    var out = watsonRay(s);
    s.lamps.forEach(function (lamp) {
      B.adjacent(lamp).forEach(function (id) { if (isStreet(id) && out.indexOf(id) < 0) out.push(id); });
    });
    return out;
  }
  function isSeen(s, id) {
    var c = character(s, id); if (!c) return false;
    if (litCells(s).indexOf(c.pos) >= 0) return true;
    return s.characters.some(function (other) { return other.id !== id && B.adjacent(c.pos).indexOf(other.pos) >= 0; });
  }
  function setMessage(s, text) { s.message = text; return s; }
  function finish(s) {
    var played = s.activeCard, playingSide = actor(s);
    s.used.push(s.activeCard); s.activeCard = null; s.selected = null;
    log(s, 'turn-end', { side: playingSide, character: played });
    if (s.step < 3) { s.step++; s.phase = 'activation'; s.message = 'شخصیت بعدی را از کارت‌های باز انتخاب کن.'; return s; }
    s.phase = 'witness';
    s.seen = isSeen(s, s.jackId);
    s.lastWitness = s.seen;
    s.witness = s.seen ? 'seen' : 'hidden';
    log(s, 'witness', { side: 'jack', seen: s.seen });
    s.characters.forEach(function (c) { var visible = isSeen(s, c.id); if ((s.seen && !visible) || (!s.seen && visible)) c.suspect = false; });
    s.message = s.seen ? 'فراخوان شاهدان: جک دیده شد؛ مظنون‌های تاریکی بی‌گناه‌اند.' : 'فراخوان شاهدان: جک دیده نشد؛ مظنون‌های روشن بی‌گناه‌اند.';
    var lampToExtinguish = s.lamps.find(function (id) { return id === ['-1,0', '2,-1', '-3,1', '3,-1'][s.round - 1]; });
    if (lampToExtinguish) { s.lamps.splice(s.lamps.indexOf(lampToExtinguish), 1); if (s.darkLamps.indexOf(lampToExtinguish) < 0) s.darkLamps.push(lampToExtinguish); }
    if (s.round >= 8) { s.winner = 'jack'; s.phase = 'ended'; s.message = 'شب هشتم تمام شد؛ جک از دستگیری جان سالم به‌در برد.'; log(s, 'game-end', { winner: 'jack', reason: 'eighth-round' }); return s; }
    return s;
  }
  function startNextRound(s) {
    if (s.phase !== 'witness' || s.winner) return s;
    s.round++; s.step = 0; s.phase = 'activation'; s.used = []; s.cards = chooseCards();
    s.message = 'دور ' + s.round + ' آغاز شد؛ ترتیب انتخاب شخصیت‌ها عوض شده است.';
    log(s, 'round-start', { side: actor(s) });
    return s;
  }
  function choose(s, id) {
    if (s.phase !== 'activation' || s.winner || s.activeCard || s.cards.indexOf(id) < 0 || s.used.indexOf(id) >= 0) return false;
    s.activeCard = id; s.selected = id; s.phase = id === 'gull' ? 'gull-choice' : 'move';
    s.message = chars.find(function (c) { return c.id === id; }).name + ' را حداقل یک خانه حرکت بده.';
    log(s, 'choose', { side: actor(s), character: id });
    return true;
  }
  function move(s, id, to) {
    if (!s.activeCard || s.activeCard !== id || (s.phase !== 'move' && s.phase !== 'gull-move')) return { ok: false, error: 'ابتدا کارت شخصیت را انتخاب کن.' };
    var c = character(s, id), from = c && c.pos;
    var target = occupied(s, to, id);
    var possible = legalMoves(s, id);
    if (target && actor(s) === 'detective' && target.id === s.jackId) {
      var saved = target.pos; target.pos = null; possible = legalMoves(s, id); target.pos = saved;
    }
    if (!c || possible.indexOf(to) < 0) return { ok: false, error: 'این خانه در مسیر مجاز حرکت نیست.' };
    log(s, 'move', { side: actor(s), character: id, from: from, to: to });
    if (target && actor(s) === 'detective' && target.id === s.jackId) {
      s.winner = 'detective'; s.phase = 'ended'; s.message = 'کارآگاه جک را درست شناسایی و دستگیر کرد.'; c.pos = to;
      log(s, 'game-end', { winner: 'detective', reason: 'capture', character: id });
      return { ok: true, captured: true };
    }
    if (target) return { ok: false, error: 'دو شخصیت نمی‌توانند روی یک خانه بایستند.' };
    c.pos = to;
    if (actor(s) === 'jack' && id === s.jackId && byId(to).exit && s.lastWitness === false && s.blockedExits.indexOf(to) < 0) { s.winner = 'jack'; s.phase = 'ended'; s.message = 'جک در تاریکی از شهر گریخت.'; log(s, 'game-end', { winner: 'jack', reason: 'escape' }); return { ok: true, escaped: true }; }
    if (id === 'gull' && s.phase === 'gull-move') { finish(s); }
    else if (id === 'watson' || id === 'holmes') s.phase = 'ability';
    else if (id === 'smith' || id === 'lestrade' || id === 'goodley' || id === 'bert') s.phase = 'ability';
    else { finish(s); }
    return { ok: true, from: from, to: to, phase: s.phase };
  }
  function ability(s, action) {
    action = action || {};
    if ((s.phase !== 'ability' && !(s.phase === 'gull-choice' && s.activeCard === 'gull')) || !s.activeCard) return { ok: false, error: 'توانایی فعالی وجود ندارد.' };
    var id = s.activeCard;
    log(s, 'ability', { side: actor(s), character: id, from: action.from, to: action.to, direction: action.direction, other: action.other, moves: Array.isArray(action.moves) ? action.moves.map(function (m) { return { character: m.id, from: m.from, to: m.to }; }) : undefined });
    if (id === 'watson') {
      var d = Number(action.direction);
      if (!Number.isInteger(d) || d < 0 || d > 5) return { ok: false, error: 'جهت چراغ‌قوه را انتخاب کن.' };
      s.watsonDirection = d;
    } else if (id === 'smith') {
      if (s.lamps.indexOf(action.from) < 0 || s.darkLamps.indexOf(action.to) < 0) return { ok: false, error: 'یک چراغ روشن و یک جای چراغ خاموش انتخاب کن.' };
      s.lamps.splice(s.lamps.indexOf(action.from), 1); s.darkLamps.splice(s.darkLamps.indexOf(action.to), 1); s.lamps.push(action.to); s.darkLamps.push(action.from);
    } else if (id === 'lestrade') {
      var blocked = s.blockedExits.indexOf(action.from);
      if (blocked < 0 || !byId(action.to) || !byId(action.to).exit || s.blockedExits.indexOf(action.to) >= 0) return { ok: false, error: 'حصار را از خروجی مسدود به خروجی آزاد منتقل کن.' };
      s.blockedExits[blocked] = action.to;
    } else if (id === 'gull') {
      var me = character(s, 'gull'), other = character(s, action.other);
      if (!other || other.id === me.id) return { ok: false, error: 'شخصیت دیگری را برای جابه‌جایی انتخاب کن.' };
      var pos = me.pos; me.pos = other.pos; other.pos = pos;
    } else if (id === 'bert') {
      var h = s.holes.indexOf(action.from);
      if (h < 0 || s.holes.indexOf(action.to) >= 0 || !byId(action.to) || !isStreet(action.to)) return { ok: false, error: 'دریچهٔ باز و خانهٔ خیابان مقصد را انتخاب کن.' };
      s.holes[h] = action.to;
    } else if (id === 'goodley' && Array.isArray(action.moves)) {
      var remain = 3, anchor = character(s, 'goodley');
      for (var i = 0; i < action.moves.length && remain > 0; i++) {
        var m = action.moves[i], p = character(s, m.id), distBefore = p ? hexDistance(byId(p.pos), byId(anchor.pos)) : 0;
        if (!p || p.id === 'goodley' || !byId(m.to) || !isStreet(m.to) || B.adjacent(p.pos).indexOf(m.to) < 0 || occupied(s, m.to, p.id)) continue;
        p.pos = m.to;
        if (hexDistance(byId(p.pos), byId(anchor.pos)) < distBefore) remain--;
        else p.pos = m.from;
      }
    } else if (id === 'holmes') {
      var candidates = s.characters.filter(function (c) { return c.id !== s.jackId; });
      s.alibi = random(candidates).id;
    }
    finish(s);
    return { ok: true };
  }
  function hexDistance(a, b) { return a && b ? Math.max(Math.abs(a.q - b.q), Math.abs(a.r - b.r), Math.abs(a.q + a.r - b.q - b.r)) : 99; }
  function skipAbility(s) {
    if (s.phase === 'gull-choice') { s.phase = 'gull-move'; return true; }
    if (s.phase !== 'ability') return false;
    if (['holmes', 'goodley'].indexOf(s.activeCard) >= 0) { log(s, 'ability-skip', { side: actor(s), character: s.activeCard }); finish(s); return true; }
    return false;
  }
  function escape(s, charId) {
    var c = character(s, charId), cell = c && byId(c.pos);
    if (actor(s) !== 'jack' || s.lastWitness || !c || charId !== s.jackId || !cell || !cell.exit || s.blockedExits.indexOf(c.pos) >= 0) return { ok: false, error: 'فقط جک، در دوری که دیده نشده، می‌تواند از خروجی آزاد فرار کند.' };
    s.winner = 'jack'; s.phase = 'ended'; s.message = 'جک از شهر گریخت.'; log(s, 'game-end', { winner: 'jack', reason: 'escape' }); return { ok: true };
  }
  function accuse(s, charId) {
    if (actor(s) !== 'detective' || s.phase !== 'activation') return { ok: false, error: 'اتهام در نوبت کارآگاه انجام می‌شود.' };
    log(s, 'accuse', { side: 'detective', character: charId, correct: charId === s.jackId });
    if (charId === s.jackId) { s.winner = 'detective'; s.phase = 'ended'; s.message = 'اتهام درست بود؛ کارآگاه برنده شد.'; log(s, 'game-end', { winner: 'detective', reason: 'correct-accusation' }); return { ok: true }; }
    s.winner = 'jack'; s.phase = 'ended'; s.message = 'اتهام اشتباه بود؛ جک از آشفتگی استفاده کرد و گریخت.'; log(s, 'game-end', { winner: 'jack', reason: 'wrong-accusation' }); return { ok: true };
  }
  function cpuAction(s) {
    if (s.phase !== 'activation') return s;
    var side = actor(s);
    if (side === 'jack' && s.lastWitness === false) { var hidden = character(s, s.jackId), hiddenCell = hidden && byId(hidden.pos); if (hiddenCell && hiddenCell.exit && s.blockedExits.indexOf(hidden.pos) < 0) { s.winner = 'jack'; s.phase = 'ended'; s.message = 'جک در تاریکی از شهر گریخت.'; log(s, 'game-end', { winner: 'jack', reason: 'escape' }); return s; } }
    if (side === 'detective') { var candidates = s.characters.filter(function (c) { return c.suspect; }); if (candidates.length === 1) { accuse(s, candidates[0].id); return s; } }
    var available = s.cards.filter(function (id) { return s.used.indexOf(id) < 0; });
    if (!available.length) return finish(s);
    var pick = random(available); choose(s, pick);
    if (pick === 'gull') skipAbility(s);
    var moves = legalMoves(s, pick), target = null;
    if (side === 'jack') {
      var jc = character(s, s.jackId), exits = moves.filter(function (id) { return byId(id).exit && s.blockedExits.indexOf(id) < 0; });
      target = exits[0] || (moves.indexOf(jc.pos) >= 0 ? jc.pos : null);
    }
    if (!target) target = random(moves);
    if (!target) { finish(s); return s; }
    if (target) move(s, pick, target);
    if (s.phase === 'ability') {
      if (pick === 'watson') ability(s, { direction: Math.floor(Math.random() * 6) });
      else if (pick === 'smith' && s.darkLamps.length && s.lamps.length) ability(s, { from: random(s.lamps), to: random(s.darkLamps) });
      else if (pick === 'lestrade') { var exits2 = B.cells.filter(function (c) { return c.exit && s.blockedExits.indexOf(c.id) < 0; }); ability(s, { from: random(s.blockedExits), to: random(exits2).id }); }
      else if (pick === 'bert') { var destinations = B.cells.filter(function (c) { return c.terrain === 'street' && s.holes.indexOf(c.id) < 0 && !occupied(s, c.id); }); if (destinations.length && s.holes.length) ability(s, { from: random(s.holes), to: random(destinations).id }); else skipAbility(s); }
      else if (pick === 'holmes') ability(s, {});
      else skipAbility(s);
    }
    return s;
  }
  root.MrJackEngine = {
    newGame: newGame, actor: actor, turnOrder: turnOrder, character: character,
    legalMoves: legalMoves, litCells: litCells, isSeen: isSeen,
    choose: choose, move: move, ability: ability, skipAbility: skipAbility,
    startNextRound: startNextRound, escape: escape, accuse: accuse, cpuAction: cpuAction,
    clone: clone, finish: finish, characters: chars
  };
})(typeof window!=="undefined"?window:globalThis);
