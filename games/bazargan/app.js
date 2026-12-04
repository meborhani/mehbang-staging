(() => {
  const E = window.BazarganEngine;
  const fa = value => new Intl.NumberFormat('fa-IR').format(value);
  const $ = selector => document.querySelector(selector);
  const placeAssets = Array.from({ length: 16 }, (_, index) => ({
    id: index + 1,
    asset: `design/places/place-${String(index + 1).padStart(2, '0')}.webp`,
    name: E.PLACE_DEFS[index].name
  }));
  let game = null;
  let playerCount = 2;

  $('#player-count').addEventListener('click', event => {
    const button = event.target.closest('[data-count]');
    if (!button) return;
    playerCount = Number(button.dataset.count);
    document.querySelectorAll('[data-count]').forEach(item => item.classList.toggle('selected', item === button));
  });

  $('#start-game').addEventListener('click', () => {
    const names = ['تو', ...Array.from({ length: playerCount - 1 }, (_, index) => `رایانه ${fa(index + 1)}`)];
    game = E.createGame(playerCount, names);
    $('#setup').hidden = true;
    $('#setup').style.display = 'none';
    $('#game').hidden = false;
    $('#game').style.display = 'block';
    render();
  });

  $('#back-to-setup').addEventListener('click', () => {
    $('#game').hidden = true;
    $('#game').style.display = 'none';
    $('#setup').hidden = false;
    $('#setup').style.display = 'grid';
  });
  $('#warehouse-action').addEventListener('click', () => { if (E.takeWarehouse(game, 0)) { notify('کالاهای انبار به گاری اضافه شد.'); render(); } });
  $('#ruby-action').addEventListener('click', () => { if (E.buyRuby(game, 0)) { notify('جواهر با موفقیت خریداری شد.'); render(); } else notify('برای خرید جواهر به خانهٔ خزانه یا جواهرفروشی و کالای کافی نیاز داری.'); });
  $('#end-turn').addEventListener('click', () => { if (!E.advanceTurn(game)) return; render(); runAiTurns(); });

  function legalTargets(player) {
    const from = E.PLACE_DEFS[player.place - 1];
    return E.PLACE_DEFS.filter(target => target.id !== player.place && (target.row === from.row || target.col === from.col) && Math.abs(target.row - from.row) + Math.abs(target.col - from.col) <= 2).map(target => target.id);
  }

  function render() {
    const human = game.players[0];
    $('#turn-label').textContent = game.turn === 0 ? 'تو' : game.players[game.turn].name;
    $('#player-name').textContent = human.name;
    $('#player-status').textContent = game.phase === 'finished' ? `برنده: ${game.players[game.winner].name}` : game.turn === 0 ? 'حرکت یا عمل خودت را انتخاب کن' : 'رایانه در حال بازی است';
    $('#board').innerHTML = placeAssets.map(asset => {
      const place = game.places[asset.id - 1];
      const legal = game.turn === 0 && legalTargets(human).includes(asset.id) && !human.hasMoved && !human.actionDone;
      const current = human.place === asset.id;
      const pawns = game.players.filter(p => p.place === asset.id).map(p => `<span class="pawn ${p.id ? 'ai' : ''}">${p.id ? 'ر' : 'ت'}</span>`).join('');
      return `<button class="place-tile ${legal ? 'legal' : ''} ${current ? 'current' : ''}" data-place="${asset.id}" aria-label="${asset.name}"><img src="${asset.asset}" alt="${asset.name}"><span class="place-number">${fa(asset.id)}</span><span class="place-label">${asset.name}</span>${pawns}</button>`;
    }).join('');
    $('#board').querySelectorAll('[data-place]').forEach(button => button.addEventListener('click', () => {
      if (game.turn !== 0 || !E.move(game, 0, Number(button.dataset.place))) return;
      notify('حرکت انجام شد؛ حالا عمل خانه را انتخاب کن.');
      render();
    }));
    $('#resource-row').innerHTML = game.goods.map((name, index) => `<span class="resource-chip"><span>${['🧵','🌶️','🍇','🏺'][index]}</span><b>${fa(human.goods[index])}</b><small>${name}</small></span>`).join('') + `<span class="resource-chip"><span>🪙</span><b>${fa(human.coins)}</b><small>سکه</small></span>`;
    $('#jewel-row').innerHTML = Array.from({ length: E.RUBY_GOAL }, (_, index) => `<span class="jewel-chip"><span>${index < human.rubies ? '💎' : '◇'}</span><b>${index < human.rubies ? 'جواهر' : 'خالی'}</b></span>`).join('');
    $('#warehouse-action').disabled = game.turn !== 0 || human.actionDone || ![2, 3, 4].includes(human.place);
    $('#ruby-action').disabled = game.turn !== 0 || human.actionDone || ![13, 16].includes(human.place);
    $('#end-turn').disabled = game.turn !== 0 || game.phase === 'finished';
    const last = game.log[game.log.length - 1];
    $('#log').textContent = last || 'برای حرکت، یکی از خانه‌های فیروزه‌ای را انتخاب کن.';
  }

  function runAiTurns() {
    if (!game || game.phase === 'finished' || game.turn === 0) return;
    const index = game.turn;
    const ai = game.players[index];
    const choice = E.chooseAiAction(game, index);
    const reachable = legalTargets(ai);
    const target = reachable.includes(choice.place) ? choice.place : reachable[0];
    if (target) E.move(game, index, target);
    if ([2, 3, 4].includes(ai.place)) E.takeWarehouse(game, index);
    if ([13, 16].includes(ai.place)) E.buyRuby(game, index);
    E.advanceTurn(game);
    render();
    if (game.turn !== 0) setTimeout(runAiTurns, 350);
  }

  function notify(message) {
    const node = $('#notice'); node.textContent = message; node.hidden = false;
    clearTimeout(notify.timer); notify.timer = setTimeout(() => { node.hidden = true; }, 2200);
  }
})();
