(function () {
  'use strict';
  var E = window.MrJackEngine, B = window.MrJackBoard;
  var $ = function (s, root) { return (root || document).querySelector(s); };
  var $$ = function (s, root) { return Array.prototype.slice.call((root || document).querySelectorAll(s)); };
  var params = new URLSearchParams(location.search), profileName = params.get('player') || 'بازیکن';
  var online = params.get('online') === '1', onlineView = null, onlineOffset = 0, onlineTimer = 0;
  var mode = 'cpu', role = 'detective', game = null, tutorialMode = false, tutorialStep = 0;
  var selectedSuspect = null, lastActor = null, handoffOpen = false, goodleyMoves = [], goodleyPerson = null;
  var saveKey = 'mb-mr-jack-save-v1', historyKey = 'mb-mr-jack-history-v1', cpuTimer = 0, reportSent = false;
  var tutorialSteps = [
    ['دو نقش، دو هدف', 'یکی کارآگاه است و دیگری جک. کارآگاه دنبال هویت واقعی جک می‌گردد؛ جک می‌کوشد از دستگیری فرار کند یا شب هشتم را پشت سر بگذارد.', 'بازی نامتقارن است: هر دو طرف مهره‌های همان هشت شخصیت را حرکت می‌دهند، اما اطلاعات و هدفشان فرق دارد.'],
    ['هویت مخفی', 'جک یکی از هشت شخصیت را مخفیانه انتخاب می‌کند. مهرهٔ جداگانه‌ای برای جک وجود ندارد؛ او در قالب همان شخصیت حرکت می‌کند.', 'در برابر رایانه، هویت فقط به بازیکنی که نقش جک دارد نشان داده می‌شود. در بازی محلی، گوشی را هنگام تحویل نوبت بپوشان.'],
    ['کارت‌های هر دور', 'چهار کارت شخصیت این دور رو می‌شوند. هر کارت یک‌بار استفاده می‌شود. دورهای فرد با کارآگاه شروع می‌شوند و دورهای زوج با جک.', 'فرد: کارآگاه ۱، جک ۲، کارآگاه ۱. زوج: جک ۱، کارآگاه ۲، جک ۱.'],
    ['حرکت مهره', 'یک کارت را لمس کن، سپس یکی از خانه‌های سبز را انتخاب کن. بیشتر شخصیت‌ها ۱ تا ۳ خانه حرکت می‌کنند؛ خانم استلسی تا ۴ خانه.', 'برای حرکت، فاصله از مسیر خانه‌های خیابان شمرده می‌شود. از روی شخصیت‌ها می‌توان گذشت، اما روی آن‌ها نمی‌توان ایستاد.'],
    ['توانایی شخصیت', 'بعد از حرکت، توانایی کارت را اجرا کن. بعضی توانایی‌ها اجباری‌اند و دو توانایی ویژهٔ گال و استلسی اختیاری‌اند.', 'چراغ‌قوهٔ واتسون، چراغ‌های اسمیت، حصار لسترِید، سوت گودلی و دریچهٔ برت موقعیت و نور نقشه را تغییر می‌دهند.'],
    ['فراخوان شاهدان', 'پس از چهار حرکت، جک اعلام می‌کند دیده شده یا نه. خانهٔ کنار چراغ و خانهٔ همسایهٔ شخصیت دیگر دیده می‌شود؛ چراغ واتسون هم یک خط را روشن می‌کند.', 'اگر جک دیده شد، مهره‌های در سایه بی‌گناه‌اند. اگر دیده نشد، مهره‌های روشن بی‌گناه‌اند. همین پاسخ سرنخ اصلی کارآگاه است.'],
    ['فرار و دستگیری', 'جک فقط بعد از اعلام «دیده نشده» و از خروجی بدون حصار می‌تواند فرار کند. کارآگاه با رساندن یک شخصیت به خانهٔ جک او را دستگیر می‌کند.', 'اتهام اشتباه برد را به جک می‌دهد؛ اگر تا پایان دور هشتم دستگیری رخ ندهد نیز جک برنده می‌شود.'],
    ['نقشه و پایان دور', 'ساختمان مانع است؛ استلسی می‌تواند از آن عبور کند ولی باید روی خیابان بایستد. دریچهٔ باز با یک گام به دریچهٔ دیگر می‌رسد و حصارها خروجی‌ها را می‌بندند.', 'در پایان چهار دور اول، چراغ شماره‌دار همان دور خاموش می‌شود. سپس دور بعد با چهار کارت تازه شروع می‌شود.']
  ];

  function fa(n) { try { return new Intl.NumberFormat('fa-IR').format(n); } catch (_) { return String(n); } }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function char(id) { return E.characters.find(function (c) { return c.id === id; }); }
  function stateSave() { if (!game || tutorialMode || online) return; try { localStorage.setItem(saveKey, JSON.stringify(game)); } catch (_) {} }
  function showGame() { $('#setup').hidden = true; $('#game').hidden = false; $('#app').dataset.phase = 'game'; }
  function showSetup() { $('#game').hidden = true; $('#setup').hidden = false; $('#app').dataset.phase = 'setup'; }
  function toggleSelected(list, selector, key) { $$(selector, list).forEach(function (b) { b.classList.toggle('selected', b.dataset[key] === list.dataset.value); }); }
  $$('.mode-choice').forEach(function (b) { b.addEventListener('click', function () { mode = b.dataset.mode; $$('.mode-choice').forEach(function (x) { x.classList.toggle('selected', x === b); }); $('.role-picker').hidden = mode !== 'cpu'; }); });
  $$('.role-choice').forEach(function (b) { b.addEventListener('click', function () { role = b.dataset.role; $$('.role-choice').forEach(function (x) { x.classList.toggle('selected', x === b); }); }); });

  function startGame(asTutorial) {
    if (online && !asTutorial) return;
    tutorialMode = !!asTutorial; game = E.newGame({ mode: mode, role: role });
    game.gameId = 'mrjack-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 7); game.startedAt = Date.now(); game.playerName = profileName;
    if (tutorialMode) { game.mode = 'cpu'; game.humanSide = 'detective'; }
    selectedSuspect = null; goodleyMoves = []; goodleyPerson = null; lastActor = null; reportSent = false;
    showGame(); render();
    if (mode === 'local' && !tutorialMode) { lastActor = 'jack'; showHandoff('jack', true); }
    if (tutorialMode) { tutorialStep = 0; openHelp('tutorial'); }
    stateSave();
  }
  $('[data-start]').addEventListener('click', function () { startGame(false); });
  $('[data-start-tutorial]').addEventListener('click', function () { startGame(true); });
  $('[data-resume]').addEventListener('click', function () {
    try { var saved = JSON.parse(localStorage.getItem(saveKey) || 'null'); if (saved && saved.version === 1 && saved.characters && saved.cards && !saved.winner) { game = saved; if (!Array.isArray(game.history)) game.history = []; if (!game.history.length) game.history.push({ type: 'resume', round: game.round, at: Date.now() }); if (!game.gameId) game.gameId = 'mrjack-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 7); if (!game.startedAt) game.startedAt = Date.now(); game.playerName = game.playerName || profileName; mode = game.mode; role = game.humanSide; tutorialMode = false; reportSent = !!game.reportSent; showGame(); lastActor = game.mode === 'local' ? (E.actor(game) === 'jack' ? 'detective' : 'jack') : E.actor(game); render(); } } catch (_) {}
  });
  $$('[data-back]').forEach(function (b) { b.addEventListener('click', function () { if (game && !game.winner && !tutorialMode) stateSave(); if (parent !== window) parent.postMessage({ type: 'mrjack:back' }, location.origin); else showSetup(); }); });

  function makeHex(c, radius) {
    var arr = []; for (var i = 0; i < 6; i++) { var a = Math.PI / 180 * (30 + 60 * i); arr.push((c.x + Math.cos(a) * radius).toFixed(1) + ',' + (c.y + Math.sin(a) * radius).toFixed(1)); }
    return arr.join(' ');
  }
  function allLegalMoves(id) {
    var moves = E.legalMoves(game, id).slice();
    if (E.actor(game) === 'detective') {
      if (game.jackId) { var j = E.character(game, game.jackId); if (j) { var original = j.pos; j.pos = null; moves = moves.concat(E.legalMoves(game, id).filter(function (x) { return x === original; })); j.pos = original; } }
      else if (online) game.characters.forEach(function (p) { if (p.id !== id && moves.indexOf(p.pos) < 0) {var old=p.pos;p.pos=null;var can=E.legalMoves(game,id).indexOf(old)>=0;p.pos=old;if(can)moves.push(old);} });
    }
    return moves;
  }
  function renderBoard() {
    if (!game) return;
    var cells = $('#mapCells'), objects = $('#mapObjects'), tokens = $('#mapCharacters'), hints = $('#mapHints');
    var lit = E.litCells(game), legal = game.phase === 'move' || game.phase === 'gull-move' ? allLegalMoves(game.activeCard) : [];
    cells.innerHTML = B.cells.map(function (c) {
      var classes = ['map-cell', c.terrain, c.index % 2 ? 'tile-tone-b' : 'tile-tone-a'];
      if (lit.indexOf(c.id) >= 0) classes.push('lighted');
      if (c.exit) classes.push('exit');
      if (game.blockedExits.indexOf(c.id) >= 0) classes.push('blocked');
      if (legal.indexOf(c.id) >= 0) classes.push('legal');
      if (game.phase === 'move' && game.activeCard && E.character(game, game.activeCard).pos === c.id) classes.push('selected');
      return '<polygon class="' + classes.join(' ') + '" data-cell="' + c.id + '" points="' + makeHex(c, 27) + '"></polygon>' + (c.terrain === 'building' ? '<text class="map-building" x="' + c.x + '" y="' + (c.y + 5) + '" text-anchor="middle">⌂</text>' : '');
    }).join('');
    objects.innerHTML = game.lamps.map(function (id) { var c = B.byId(id); return '<g><circle cx="' + c.x + '" cy="' + c.y + '" r="7" fill="#f6d87d" opacity=".25"/><text class="map-lamp" x="' + c.x + '" y="' + (c.y + 5) + '" text-anchor="middle">✦</text></g>'; }).join('') + game.darkLamps.map(function (id) { var c = B.byId(id); return '<text class="map-lamp-dark" x="' + c.x + '" y="' + (c.y + 4) + '" text-anchor="middle">✧</text>'; }).join('') + game.holes.map(function (id) { var c = B.byId(id); return '<g><circle class="map-hole" cx="' + c.x + '" cy="' + c.y + '" r="8"/><text class="map-hole-mark" x="' + c.x + '" y="' + (c.y + 3) + '">↘</text></g>'; }).join('') + game.blockedExits.map(function (id) { var c = B.byId(id); return '<path class="map-cordon" d="M' + (c.x - 11) + ' ' + (c.y - 5) + 'l22 10"/>'; }).join('') + B.cells.filter(function (c) { return c.exit; }).map(function (c) { return '<text class="map-exit-mark" x="' + c.x + '" y="' + (c.y + 18) + '">خروج</text>'; }).join('');
    tokens.innerHTML = game.characters.map(function (p) {
      var def = char(p.id), c = B.byId(p.pos), classes = ['char-token'];
      if (!p.suspect) classes.push('innocent');
      if (game.selected === p.id || game.activeCard === p.id) classes.push('active');
      if (game.mode === 'cpu' && game.humanSide === 'jack' && p.id === game.jackId) classes.push('jack-self');
      return '<g class="' + classes.join(' ') + '" data-token="' + p.id + '" transform="translate(' + c.x + ' ' + c.y + ')"><circle r="22" fill="#101719" stroke="#e4bd71" stroke-width="2"></circle><image href="assets/characters/' + p.id + '.webp" x="-20" y="-20" width="40" height="40" preserveAspectRatio="xMidYMid slice" clip-path="url(#tokenPortraitClip)"></image><circle class="token-rim" r="20.5" fill="none" stroke="' + def.color + '" stroke-width="2"></circle>' + (p.suspect ? '' : '<path d="M-13 13l26-26" stroke="#f1d899" stroke-width="3"/>') + '</g>';
    }).join('');
    hints.innerHTML = game.phase === 'witness' ? '<g><rect x="155" y="445" width="190" height="31" rx="14" fill="#142a30" stroke="#d8b772"/><text x="250" y="465" text-anchor="middle" font-size="11" fill="#f4dfa8">' + (game.seen ? 'جک در نور دیده شد' : 'جک در سایه پنهان ماند') + '</text></g>' : '';
  }
  function renderSuspects() {
    var list = $('#suspectList');
    list.innerHTML = game.characters.map(function (p) { var d = char(p.id); return '<button class="suspect-chip' + (p.suspect ? '' : ' out') + (selectedSuspect === p.id ? ' selected' : '') + '" data-suspect="' + p.id + '" title="' + esc(d.name) + '"><img class="suspect-portrait" src="assets/characters/' + p.id + '.webp" alt=""><span>' + esc(d.short || d.name.split(' ').pop()) + '</span></button>'; }).join('');
    var remaining = game.characters.filter(function (p) { return p.suspect; }).length;
    $('#suspectCount').textContent = fa(remaining) + ' نفر باقی‌مانده';
  }
  function renderCards() {
    var list = $('#characterCards'), side = E.actor(game), isHuman = game.mode === 'local' || side === game.humanSide;
    list.innerHTML = game.cards.map(function (id) {
      var d = char(id), p = E.character(game, id), classes = ['character-card'];
      if (game.activeCard === id) classes.push('selected');
      if (game.used.indexOf(id) >= 0) classes.push('used');
      if (isHuman && game.phase === 'activation' && game.used.indexOf(id) < 0) classes.push('playable');
      return '<button class="' + classes.join(' ') + '" data-card="' + id + '" style="--card-color:' + d.color + '" ' + (!isHuman || game.phase !== 'activation' || game.used.indexOf(id) >= 0 ? 'disabled' : '') + '><img class="card-portrait" src="assets/characters/' + id + '.webp" alt=""><span class="card-name"><b>' + esc(d.name) + '</b><small>' + esc(d.ability) + '</small></span></button>';
    }).join('');
    $('#actionTitle').textContent = game.phase === 'activation' ? 'چهار شخصیت این دور' : game.phase === 'move' ? 'حرکت ' + (char(game.activeCard) || {}).name : game.phase === 'ability' || game.phase === 'gull-choice' || game.phase === 'gull-move' ? 'توانایی شخصیت' : game.phase === 'witness' ? 'فراخوان شاهدان' : 'پایان بازی';
    $('#actionHint').textContent = game.phase === 'activation' ? 'کارت فعال را لمس کن' : game.phase === 'move' ? 'خانهٔ سبز را برای حرکت انتخاب کن' : game.phase === 'ability' ? 'توانایی را اجرا کن' : game.phase === 'gull-choice' ? 'تعویض مکان یا حرکت عادی' : game.phase === 'witness' ? 'نتیجهٔ نور و سایه را ببین' : '';
  }
  function selectMarkup(items, value, label) { return '<label class="tool-select">' + label + '<select>' + items.map(function (x) { return '<option value="' + x.id + '"' + (value === x.id ? ' selected' : '') + '>' + esc(x.label || x.id) + '</option>'; }).join('') + '</select></label>'; }
  function renderAbility() {
    var box = $('#abilityTools'); box.hidden = true; box.innerHTML = '';
    if (!game || game.activeCard !== 'goodley') goodleyPerson = null;
    if (!game || ['ability', 'gull-choice', 'gull-move'].indexOf(game.phase) < 0) return;
    box.hidden = false;
    var id = game.activeCard, content = '';
    if (game.phase === 'gull-choice') {
      content = '<span>ویلیام گال:</span><button data-gull-move>حرکت عادی</button>' + game.characters.filter(function (p) { return p.id !== 'gull'; }).map(function (p) { return '<button data-gull-swap="' + p.id + '">تعویض با ' + esc(char(p.id).name.split(' ').pop()) + '</button>'; }).join('');
    } else if (game.phase === 'gull-move') content = '<span>خانهٔ سبز را انتخاب کن تا گال حرکت کند.</span>';
    else if (id === 'watson') content = '<span>جهت چراغ‌قوهٔ واتسون:</span>' + ['↘','→','↗','↖','←','↙'].map(function (x, i) { return '<button data-watson="' + i + '" aria-label="جهت ' + (i + 1) + '">' + x + '</button>'; }).join('');
    else if (id === 'smith') {
      var from = game.lamps.map(function (x) { return { id: x, label: 'چراغ روشن ' + x }; }), to = game.darkLamps.map(function (x) { return { id: x, label: 'چراغ خاموش ' + x }; });
      if (!to.length || !from.length) content = '<span>چراغی برای جابه‌جایی موجود نیست.</span><button data-skip-ability>ادامه</button>';
      else content = selectMarkup(from, from[0].id, 'از') + selectMarkup(to, to[0].id, 'به') + '<button data-smith>جابه‌جایی چراغ</button>';
    } else if (id === 'lestrade') {
      content = '<span>حصار را به خروجی آزاد منتقل کن:</span>' + B.cells.filter(function (c) { return c.exit && game.blockedExits.indexOf(c.id) < 0; }).map(function (c) { return '<button data-lestrade="' + c.id + '">خروجی ' + c.id + '</button>'; }).join('');
    } else if (id === 'bert') {
      var choices = B.cells.filter(function (c) { return c.terrain === 'street' && game.holes.indexOf(c.id) < 0 && !game.characters.some(function (p) { return p.pos === c.id; }); });
      content = '<span>یک دریچهٔ باز را به خیابان دیگری منتقل کن:</span>' + (choices.length ? selectMarkup(choices.map(function (c) { return { id: c.id, label: 'خیابان ' + c.id }; }), choices[0].id, 'مقصد') + '<button data-bert>بازکردن دریچه در این خانه</button>' : '<button data-skip-ability>ادامه</button>');
    } else if (id === 'holmes') content = '<span>کارت سرنخ را بردار؛ نتیجه فقط به بازیکنِ جاری نشان داده می‌شود.</span><button data-holmes>برداشتن کارت سرنخ</button>';
    else if (id === 'goodley') content = '<span>سوت گودلی: با لمس شخصیت و سپس خانهٔ مجاورِ نزدیک‌تر، تا سه گام ثبت کن.</span><button data-goodley-done>' + (goodleyMoves.length ? 'ثبت ' + fa(goodleyMoves.length) + ' گام' : 'پایان توانایی') + '</button>';
    box.innerHTML = content;
  }
  function historyActor(side) {
    if (!side) return '';
    if (game.mode === 'local') return side === 'jack' ? 'بازیکن جک' : 'بازیکن کارآگاه';
    if (game.mode === 'online') return side === game.humanSide ? (game.playerName || profileName) : ((game.opponentName || 'حریف'));
    return side === game.humanSide ? (game.playerName || profileName) : 'رایانه';
  }
  function cellName(id) { return String(id || '—').replace(/\d/g, function (d) { return '۰۱۲۳۴۵۶۷۸۹'[+d]; }); }
  function eventText(ev) {
    var who = historyActor(ev.side), name = ev.character && char(ev.character) ? char(ev.character).name : '';
    if (ev.type === 'start') return ev.mode === 'local' ? 'شروع بازی دونفرهٔ محلی · دو نقش کارآگاه و مستر جک' : ev.mode === 'online' ? 'شروع بازی آنلاین · نقش‌ها به‌صورت تصادفی تعیین شدند' : 'شروع بازی · نقش شما: ' + (ev.humanSide === 'jack' ? 'مستر جک' : 'کارآگاه') + ' · حریف: رایانه';
    if (ev.type === 'resume') return 'بازی ذخیره‌شده از این نقطه ادامه یافت.';
    if (ev.type === 'round-start') return 'شروع دور ' + fa(ev.round) + (who ? ' · آغازگر: ' + who : '');
    if (ev.type === 'choose') return (who ? who + ': ' : '') + 'انتخاب شخصیت «' + name + '»';
    if (ev.type === 'move') return (who ? who + ': ' : '') + 'حرکت «' + name + '» از خانهٔ ' + cellName(ev.from) + ' به خانهٔ ' + cellName(ev.to);
    if (ev.type === 'turn-end') return (who ? who + ': ' : '') + 'پایان نوبت شخصیت «' + name + '»';
    if (ev.type === 'ability-skip') return (who ? who + ': ' : '') + 'توانایی «' + name + '» را رد کرد';
    if (ev.type === 'ability') {
      var detail = '';
      if (ev.character === 'watson') detail = ' · جهت چراغ‌قوه ' + ['↘','→','↗','↖','←','↙'][+ev.direction || 0];
      else if (ev.character === 'smith') detail = ' · جابه‌جایی چراغ ' + cellName(ev.from) + ' ← ' + cellName(ev.to);
      else if (ev.character === 'lestrade') detail = ' · انتقال حصار به خروجی ' + cellName(ev.to);
      else if (ev.character === 'bert') detail = ' · جابه‌جایی دریچه به خانهٔ ' + cellName(ev.to);
      else if (ev.character === 'gull' && ev.other) detail = ' · تعویض مکان با «' + (char(ev.other) || {}).name + '»';
      else if (ev.character === 'goodley' && ev.moves && ev.moves.length) detail = ' · ' + ev.moves.map(function (m) { return (char(m.character) || {}).short + ' ' + cellName(m.from) + ' ← ' + cellName(m.to); }).join('، ');
      else if (ev.character === 'holmes') detail = ' · کارت سرنخ برداشته شد';
      return (who ? who + ': ' : '') + 'اجرای توانایی «' + name + '»' + detail;
    }
    if (ev.type === 'witness') return 'فراخوان شاهدان · جک ' + (ev.seen ? 'دیده شد' : 'دیده نشد');
    if (ev.type === 'accuse') return 'اتهام کارآگاه به «' + ((char(ev.character) || {}).name || '') + '» · ' + (ev.correct ? 'درست' : 'نادرست');
    if (ev.type === 'game-end') return 'پایان بازی · ' + (ev.winner === 'jack' ? 'مستر جک' : 'کارآگاه') + ' برنده شد' + (ev.reason === 'eighth-round' ? ' · پایان دور هشتم' : ev.reason === 'capture' ? ' · دستگیری جک' : ev.reason === 'escape' ? ' · فرار از شهر' : ev.reason === 'correct-accusation' ? ' · اتهام درست' : ev.reason === 'wrong-accusation' ? ' · اتهام اشتباه' : '');
    return ev.text || 'رویداد بازی';
  }
  function timelineEvents() { return (game && Array.isArray(game.history) ? game.history : []).map(function (ev) { return Object.assign({}, ev, { label: eventText(ev) }); }); }
  function renderHistory() {
    if (!game) return;
    var events = timelineEvents(), moves = events.filter(function (ev) { return ev.type === 'move'; }).length;
    $('#historySummary').textContent = 'دور ' + fa(game.round) + ' از ۸ · ' + fa(moves) + ' جابه‌جایی ثبت‌شده · ' + (game.winner ? 'بازی پایان یافته' : 'بازی در جریان است');
    $('#historyEvents').innerHTML = events.map(function (ev, i) {
      var time = ev.at ? new Date(ev.at).toLocaleTimeString('fa-IR', { hour: '2-digit', minute: '2-digit' }) : '';
      return '<li class="history-event" data-type="' + esc(ev.type) + '"><span>' + esc(ev.label) + '</span><small>دور ' + fa(ev.round || 1) + (time ? ' · ' + esc(time) : '') + '</small></li>';
    }).join('') || '<li class="history-event">هنوز رویدادی ثبت نشده است.</li>';
  }
  function makeReport() {
    var names = game.mode === 'cpu' ? [game.playerName || profileName, 'رایانه'] : ['کارآگاه', 'مستر جک'];
    var sides = game.mode === 'cpu' ? [game.humanSide, game.humanSide === 'jack' ? 'detective' : 'jack'] : ['detective', 'jack'];
    var humanIndex = sides.indexOf(game.winner);
    var sideMoves = sides.map(function (side) { return (game.history || []).filter(function (ev) { return ev.type === 'move' && ev.side === side; }).length; });
    var sideAbilities = sides.map(function (side) { return (game.history || []).filter(function (ev) { return ev.type === 'ability' && ev.side === side; }).length; });
    var points = sides.map(function (side) { return side === game.winner ? 1 : 0; });
    return { id: 'mrjack', gid: game.gameId, g: 'مستر جک لندن', t: Date.now(), dur: Date.now() - (game.startedAt || Date.now()), n: 2, names: names, ai: game.mode === 'cpu' ? [false, true] : [false, false], res: humanIndex, rows: [
      { l: 'نقش', v: sides.map(function (side) { return side === 'jack' ? 'مستر جک' : 'کارآگاه'; }) },
      { l: 'نتیجه', v: sides.map(function (side) { return side === game.winner ? 'برنده' : 'بازنده'; }) },
      { l: 'امتیاز برد', v: points, h: true },
      { l: 'دور پایان', v: [game.round, game.round] },
      { l: 'جابه‌جایی مهره‌ها', v: sideMoves },
      { l: 'توانایی‌های اجراشده', v: sideAbilities }
    ], sum: ['دور پایان: ' + fa(game.round) + ' از ۸', 'مستر جک: ' + char(game.jackId).name, 'تعداد رویدادها: ' + fa((game.history || []).length)], events: timelineEvents(), winner: game.winner };
  }
  function render() {
    if (!game) return;
    $('#roundLabel').textContent = fa(game.round) + ' / ۸';
    var clock=$('#onlineClock');clock.hidden=!online||!onlineView||!onlineView.sv||!onlineView.sv.dl; if(!clock.hidden){var left=Math.max(0,Math.ceil((onlineView.sv.dl-(Date.now()+onlineOffset))/1000));clock.textContent=fa(left);clock.dataset.low=left<=10?'1':'0';}
    $('#roleLabel').textContent = game.mode === 'local' ? 'دونفرهٔ محلی' : game.humanSide === 'jack' ? 'مستر جک' : 'کارآگاه';
    var side = E.actor(game), human = game.mode === 'local' || side === game.humanSide;
    $('#turnActor').textContent = game.phase === 'witness' ? 'فراخوان شاهدان' : side === 'jack' ? 'نوبت مستر جک' : 'نوبت کارآگاه';
    $('#witnessPill').textContent = 'شاهدان: ' + (game.witness === 'seen' ? 'جک دیده شد' : 'جک دیده نشد');
    $('#witnessPill').dataset.seen = game.witness === 'seen' ? 'seen' : 'hidden';
    $('#gameMessage').textContent = game.message || '';
    $('#nightStatus').textContent = game.round <= 4 ? 'چراغ ' + fa(game.round) + ' در پایان دور خاموش می‌شود' : 'چراغ‌های خاموش: ' + fa(game.darkLamps.length);
    $('#escapeButton').hidden = !(side === 'jack' && human && game.phase === 'activation' && game.lastWitness === false && (function () { var c = E.character(game, game.jackId); return B.byId(c.pos).exit && game.blockedExits.indexOf(c.pos) < 0; }()));
    $('#nextRoundButton').hidden = game.phase !== 'witness';
    $('#accuseButton').hidden = !(game.phase === 'activation' && side === 'detective' && human && !!selectedSuspect && E.character(game, selectedSuspect).suspect);
    $('#accuseButton').textContent = selectedSuspect ? 'اتهام به ' + char(selectedSuspect).name : 'اتهام به مظنون انتخاب‌شده';
    renderBoard(); renderSuspects(); renderCards(); renderAbility(); renderHistory();
    if (game.phase === 'ended' && !$('#resultDialog').open) showResult();
    if (!tutorialMode && !online && game.mode === 'cpu' && !human && game.phase === 'activation' && !game.winner) runCpu();
    if (game.mode === 'local' && side && lastActor && side !== lastActor && !handoffOpen && game.phase === 'activation') showHandoff(side, false);
    if (side) lastActor = side;
    stateSave();
  }
  function runCpu() {
    if (cpuTimer) return;
    $('#gameMessage').textContent = 'رایانه در حال انتخاب شخصیت…';
    cpuTimer = setTimeout(function () { cpuTimer = 0; if (!game || game.winner || E.actor(game) === game.humanSide || game.phase !== 'activation') return; E.cpuAction(game); render(); }, 850);
  }
  function showHandoff(side, first) {
    handoffOpen = true;
    $('#privateTitle').textContent = side === 'jack' ? 'نوبت مستر جک' : 'نوبت کارآگاه';
    $('#privateText').textContent = first ? 'بازیکن جک گوشی را بردارد و هویت مخفی را ببیند؛ سپس گوشی را به کارآگاه بدهد.' : 'برای حفظ راز بازی، گوشی را به بازیکن بعدی بده و پس از آماده‌شدن ادامه را بزن.';
    $('#privateCard').innerHTML = side === 'jack' ? '<div class="private-card">' + esc(char(game.jackId).name) + '<small style="display:block;color:#cbb98b;font-size:8px;margin-top:5px">هویت مخفی جک</small></div>' : '<div class="private-card">هویت جک محرمانه است</div>';
    if (!$('#privateDialog').open) $('#privateDialog').showModal();
  }
  $('[data-private-continue]').addEventListener('click', function () { $('#privateDialog').close(); handoffOpen = false; if (game && game.phase === 'ended') showResult(); else render(); });
  function showResult() {
    var didWin = game.winner === game.humanSide || (game.mode === 'local' && false);
    $('#resultTitle').textContent = game.winner === 'jack' ? 'مستر جک پیروز شد' : 'کارآگاه پیروز شد';
    var events = game.history || [], moves = events.filter(function (ev) { return ev.type === 'move'; }).length, won = game.winner === game.humanSide;
    $('#resultText').textContent = game.message + (game.mode === 'cpu' ? (didWin ? ' این بازی را تو بردی.' : ' این بازی را رایانه برد.') : '') + ' نتیجه: ' + (won ? '۱–۰' : '۰–۱') + ' · دور ' + fa(game.round) + ' · ' + fa(moves) + ' جابه‌جایی.';
    if (game.winner === 'jack' && game.jackId) $('#resultText').textContent += ' هویت جک: ' + char(game.jackId).name + ' بود.';
    if (!reportSent && !tutorialMode) {
      reportSent = true; game.reportSent = true;
      var report = game.report || makeReport(), record = { id: game.gameId, when: new Date().toLocaleDateString('fa-IR'), won: won, winner: game.winner, round: game.round, report: report };
      try { var prior = JSON.parse(localStorage.getItem(historyKey) || '[]'); if (!Array.isArray(prior)) prior = []; if (!prior.some(function (x) { return x.id === record.id; })) { prior.push(record); localStorage.setItem(historyKey, JSON.stringify(prior.slice(-30))); } } catch (_) {}
      if (parent !== window) parent.postMessage({ type: 'mrjack:report', report: report, result: game.winner === game.humanSide ? 'w' : 'l', gameId: game.gameId, opponents: report.names.filter(function(n){return n!==game.playerName;}), online: online }, location.origin);
      stateSave();
    }
    if (!$('#resultDialog').open) $('#resultDialog').showModal();
  }

  function openHelp(tab) {
    if (!$('#helpDialog').open) $('#helpDialog').showModal();
    setHelpTab(tab || 'guide');
  }
  function setHelpTab(tab) {
    $$('.help-tabs button').forEach(function (b) { b.classList.toggle('active', b.dataset.helpTab === tab); });
    $('#helpGuide').hidden = tab !== 'guide'; $('#helpPeople').hidden = tab !== 'people'; $('#helpTutorial').hidden = tab !== 'tutorial';
    if (tab === 'people') $('#helpPeople').innerHTML = E.characters.map(function (c) { return '<article class="person-help" style="--card-color:' + c.color + '"><i>' + esc(c.mark) + '</i><div><h3>' + esc(c.name) + ' · ' + esc(c.ability) + '</h3><p>' + esc(c.about) + '</p></div></article>'; }).join('');
    if (tab === 'tutorial') drawTutorial();
  }
  function drawTutorial() {
    var s = tutorialSteps[tutorialStep];
    $('#tutorialCard').innerHTML = '<small class="tutorial-step-no">مرحلهٔ ' + fa(tutorialStep + 1) + ' از ' + fa(tutorialSteps.length) + '</small><h3>' + esc(s[0]) + '</h3><p>' + esc(s[1]) + '</p><div class="tip">' + esc(s[2]) + '</div>';
    $('#tutorialProgress').style.width = ((tutorialStep + 1) / tutorialSteps.length * 100) + '%';
    $('[data-tutorial-prev]').disabled = tutorialStep === 0;
    $('[data-tutorial-next]').textContent = tutorialStep === tutorialSteps.length - 1 ? 'تمام' : 'ادامه';
  }
  $$('[data-help]').forEach(function (b) { b.addEventListener('click', function () { openHelp('guide'); }); });
  $$('[data-open-history]').forEach(function (b) { b.addEventListener('click', function () { renderHistory(); if (!$('#historyDialog').open) $('#historyDialog').showModal(); }); });
  $$('.help-tabs').forEach(function (nav) { nav.addEventListener('click', function (e) { var b = e.target.closest('[data-help-tab]'); if (b) setHelpTab(b.dataset.helpTab); }); });
  $$('[data-close]').forEach(function (b) { b.addEventListener('click', function () { var d = b.closest('dialog'); if (d) d.close(); }); });
  $('[data-tutorial-next]').addEventListener('click', function () { if (tutorialStep < tutorialSteps.length - 1) tutorialStep++; else { $('#helpDialog').close(); tutorialMode = false; } drawTutorial(); });
  $('[data-tutorial-prev]').addEventListener('click', function () { tutorialStep = Math.max(0, tutorialStep - 1); drawTutorial(); });

  function sendOnline(action) { if (!online || !parent || parent === window) return false; parent.postMessage({type:'mrjack:action',action:action},location.origin); return true; }
  function acceptOnlineView(v) {
    if (!v || !v.x) return; var oldAlibi=game&&game.alibi; onlineView=v; onlineOffset=(+v.now||Date.now())-Date.now();
    game=v.x; game.mode='online'; game.humanSide=v.role; game.playerName=(v.names||[])[v.you]||profileName;
    game.opponentName=(v.names||[]).filter(function(_,i){return i!==v.you})[0]||'حریف'; game.seat=v.you; game.gameId=(v.rp&&v.rp.gid)||('mrjack-room-'+v.you); game.reportSent=reportSent;
    selectedSuspect=null; if(v.rp)game.report=v.rp; showGame(); render(); if(game.alibi&&!oldAlibi&&game.phase!=='ended'&&game.humanSide===E.actor(game)){var aName=char(game.alibi);$('#privateTitle').textContent='کارت سرنخ شرلوک';$('#privateText').textContent='این اطلاعات خصوصی فقط برای نقش فعال نمایش داده می‌شود.';$('#privateCard').innerHTML='<div class="private-card">'+esc(aName&&aName.name||'سرنخ')+'</div>';if(!$('#privateDialog').open)$('#privateDialog').showModal();}
  }
  if (online) { window.addEventListener('message',function(ev){if(ev.origin!==location.origin||!ev.data)return;if(ev.data.type==='mrjack:state')acceptOnlineView(ev.data.view);if(ev.data.type==='mrjack:resumed'&&onlineView)parent.postMessage({type:'mrjack:ready'},location.origin);}); parent.postMessage({type:'mrjack:ready'},location.origin); onlineTimer=setInterval(function(){if(game&&onlineView){var c=$('#onlineClock');if(!c.hidden){var left=Math.max(0,Math.ceil((onlineView.sv.dl-(Date.now()+onlineOffset))/1000));c.textContent=fa(left);c.dataset.low=left<=10?'1':'0';}}},250); }

  $('#cityBoard').addEventListener('click', function (e) {
    if (!game || handoffOpen) return;
    var token = e.target.closest('[data-token]');
    if (token) {
      var id = token.dataset.token;
      if (game.phase === 'ability' && game.activeCard === 'goodley') { goodleyPerson = id === 'goodley' ? null : id; game.selected = goodleyPerson; renderBoard(); renderAbility(); return; }
      if ((game.phase === 'move' || game.phase === 'gull-move') && E.actor(game) === 'detective' && (id === game.jackId || (online && E.actor(game)===game.humanSide))) { if(online)sendOnline({a:'move',id:game.activeCard,to:E.character(game,id).pos}); else { var caught = E.move(game, game.activeCard, E.character(game, id).pos); if (!caught.ok) game.message = caught.error; render(); } return; }
      if (game.phase === 'activation' && game.cards.indexOf(id) >= 0) { if (game.mode === 'local' || E.actor(game) === game.humanSide) { if(online)sendOnline({a:'choose',id:id}); else if (E.choose(game, id)) render(); } return; }
      if (game.phase === 'activation') { selectedSuspect = id; renderSuspects(); return; }
    }
    var cell = e.target.closest('[data-cell]'); if (!cell) return;
    var pos = cell.dataset.cell;
    if ((game.phase === 'move' || game.phase === 'gull-move') && cell.classList.contains('legal')) {
      if(online)sendOnline({a:'move',id:game.activeCard,to:pos}); else {var result = E.move(game, game.activeCard, pos); if (!result.ok) game.message = result.error; render();} return;
    }
    if (game.phase === 'ability' && game.activeCard === 'goodley') {
      if (!goodleyPerson) { var who = game.characters.find(function (p) { return p.pos === pos && p.id !== 'goodley'; }); if (who) { goodleyPerson = who.id; game.selected = who.id; renderBoard(); } }
      else {
        var mover = E.character(game, goodleyPerson), anchor = E.character(game, 'goodley'), dest = B.byId(pos), from = B.byId(mover.pos), before = Math.max(Math.abs(from.q - anchor.q), Math.abs(from.r - anchor.r), Math.abs(from.q + from.r - anchor.q - anchor.r));
        var valid = B.adjacent(mover.pos).indexOf(pos) >= 0 && dest.terrain === 'street' && !game.characters.some(function (p) { return p.id !== mover.id && p.pos === pos; });
        var after = Math.max(Math.abs(dest.q - anchor.q), Math.abs(dest.r - anchor.r), Math.abs(dest.q + dest.r - anchor.q - dest.r));
        if (valid && after < before && goodleyMoves.length < 3) { goodleyMoves.push({ id: mover.id, from: mover.pos, to: pos }); game.characters.find(function (p) { return p.id === mover.id; }).pos = pos; game.selected = null; game.message = 'یک گام ثبت شد؛ می‌توانی تا دو گام دیگر برداری.'; }
        else game.message = 'مقصد باید یک خانهٔ مجاور و نزدیک‌تر به گودلی باشد.';
        goodleyPerson = null; game.selected = null; render();
      }
    }
  });
  $('#suspectList').addEventListener('click', function (e) { var b = e.target.closest('[data-suspect]'); if (!b || !game || !E.character(game, b.dataset.suspect).suspect) return; selectedSuspect = b.dataset.suspect; renderSuspects(); renderCards(); $('#accuseButton').hidden = !(game.phase === 'activation' && E.actor(game) === 'detective' && (game.mode === 'local' || E.actor(game) === game.humanSide)); $('#accuseButton').textContent = 'اتهام به ' + char(selectedSuspect).name; });
  $('#characterCards').addEventListener('click', function (e) { var b = e.target.closest('[data-card]'); if (b && !b.disabled) {if(online)sendOnline({a:'choose',id:b.dataset.card});else if(E.choose(game,b.dataset.card))render();} });
  $('#abilityTools').addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    if (b.hasAttribute('data-gull-move')) { if(online)sendOnline({a:'skip'});else E.skipAbility(game); render(); return; }
    if (b.dataset.gullSwap) { if(online)sendOnline({a:'ability',data:{other:b.dataset.gullSwap}});else {var r = E.ability(game, { other: b.dataset.gullSwap }); if (!r.ok) game.message = r.error;} render(); return; }
    if (b.dataset.watson != null) { if(online)sendOnline({a:'ability',data:{direction:+b.dataset.watson}});else E.ability(game, { direction: +b.dataset.watson }); render(); return; }
    if (b.hasAttribute('data-smith')) { var sels = $$('select', $('#abilityTools')); if(online)sendOnline({a:'ability',data:{from:sels[0].value,to:sels[1].value}});else {var r1 = E.ability(game, { from: sels[0].value, to: sels[1].value }); if (!r1.ok) game.message = r1.error;} render(); return; }
    if (b.dataset.lestrade) { if(online)sendOnline({a:'ability',data:{from:game.blockedExits[0],to:b.dataset.lestrade}});else {var r2 = E.ability(game, { from: game.blockedExits[0], to: b.dataset.lestrade }); if (!r2.ok) game.message = r2.error;} render(); return; }
    if (b.hasAttribute('data-bert')) { var dest = $('select', $('#abilityTools')).value; if(online)sendOnline({a:'ability',data:{from:game.holes[0],to:dest}});else {var r3 = E.ability(game, { from: game.holes[0], to: dest }); if (!r3.ok) game.message = r3.error;} render(); return; }
    if (b.hasAttribute('data-holmes')) { if(online){sendOnline({a:'ability',data:{}});return;} var r4 = E.ability(game, {}); if (r4.ok) { game.message = 'کارت سرنخ برداشته شد؛ این اطلاعات را برای خودت نگه دار.'; $('#privateTitle').textContent = 'کارت سرنخ شرلوک'; $('#privateText').textContent = 'این کارت یکی از شخصیت‌ها را نشان می‌دهد؛ در بازی دونفره گوشی را فقط به بازیکن جاری بده.'; $('#privateCard').innerHTML = '<div class="private-card">' + esc(char(game.alibi).name) + '</div>'; if (!$('#privateDialog').open) $('#privateDialog').showModal(); } render(); return; }
    if (b.hasAttribute('data-goodley-done')) { if(online){if(goodleyMoves.length)sendOnline({a:'ability',data:{moves:goodleyMoves}});else sendOnline({a:'skip'});}else if (goodleyMoves.length) { goodleyMoves.slice().reverse().forEach(function (m) { var p = E.character(game, m.id); if (p) p.pos = m.from; }); E.ability(game, { moves: goodleyMoves }); } else E.skipAbility(game); goodleyMoves = []; render(); return; }
    if (b.hasAttribute('data-skip-ability')) { if(online)sendOnline({a:'skip'});else E.skipAbility(game); render(); }
  });
  $('[data-next-round]').addEventListener('click', function () { if(online)sendOnline({a:'next-round'});else {E.startNextRound(game); selectedSuspect = null; render();} });
  $('[data-escape]').addEventListener('click', function () { if(online)sendOnline({a:'escape'});else {var r = E.escape(game, game.jackId); if (!r.ok) game.message = r.error; render();} });
  $('[data-accuse]').addEventListener('click', function () { if (!selectedSuspect) return; if(online)sendOnline({a:'accuse',id:selectedSuspect});else {var r = E.accuse(game, selectedSuspect); if (!r.ok) game.message = r.error; selectedSuspect = null; render();} });
  $('[data-new-game]').addEventListener('click', function () { $('#resultDialog').close(); startGame(false); });

  $('#helpPeople').innerHTML = E.characters.map(function (c) { return '<article class="person-help" style="--card-color:' + c.color + '"><i>' + esc(c.mark) + '</i><div><h3>' + esc(c.name) + ' · ' + esc(c.ability) + '</h3><p>' + esc(c.about) + '</p></div></article>'; }).join('');
  $('.role-picker').hidden = false;
  try { var prior = JSON.parse(localStorage.getItem(saveKey) || 'null'); if (prior && prior.version === 1 && !prior.winner) $('[data-resume]').hidden = false; } catch (_) {}
}());
