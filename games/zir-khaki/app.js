const CARD_TYPES = [
  { id: 'astrolabe', name: 'اسطرلاب', effect: 'کارت روی دسته را ببین؛ آن را رو کن یا نوبت را با جمع‌آوری تمام کن.' },
  { id: 'pistol', name: 'تپانچه', effect: 'بالاترین کارت یک نماد را از زمین بازیکن دیگری بردار و بسوزان.' },
  { id: 'dagger', name: 'خنجر', effect: 'بالاترین کارت یک نماد را از زمین بازیکن دیگری بدزد و قابلیت آن را اجرا کن.' },
  { id: 'carpet', name: 'فرش', effect: 'اگر بسوزی، کارت‌های پیش از فرش را نگه می‌داری؛ خود فرش و کارت‌های پس از آن می‌سوزند.' },
  { id: 'snake', name: 'مار', effect: 'دو کارت دیگر را به اجبار رو کن و قابلیت هرکدام را اجرا کن.' },
  { id: 'horseshoe', name: 'نعل', effect: 'یک کارت از زمین خودت به منطقهٔ گنج بیاور و قابلیت آن را اجرا کن.' },
  { id: 'coin', name: 'سکه', effect: 'قابلیت ویژه ندارد؛ ارزش سکه‌ها از ۴ تا ۹ است.' },
  { id: 'chest', name: 'صندوقچه', effect: 'اگر هنگام جمع‌آوری همراه کلید باشد، از سوخته‌ها کارت پاداش می‌گیری.' },
  { id: 'map', name: 'نقشه', effect: 'یکی از حداکثر سه کارت سوخته را انتخاب کن و قابلیت آن را اجرا کن.' },
  { id: 'key', name: 'کلید', effect: 'اگر هنگام جمع‌آوری همراه صندوقچه باشد، از سوخته‌ها کارت پاداش می‌گیری.' }
];
const RINGS = [
  { id: 'snake-charmer', name: 'مارگیر', text: 'با رو شدن مار، همان کارت را به زمین خودت ببر و دو کارت اجباری را نکش.' },
  { id: 'strongman', name: 'زورگیر', text: 'کارتی که با تپانچه از زمین بازیکن دیگری می‌سوزانی، به زمین خودت اضافه کن.' },
  { id: 'dagger-master', name: 'تیغ‌زن', text: 'با خنجر می‌توانی از هر نمادی بدزدی، حتی نمادی که در زمین خودت داری.' },
  { id: 'treasure-lover', name: 'مال‌دوست', text: 'با جمع‌آوری کلید و صندوقچه، دو برابر کارت‌های جمع‌شده از سوخته‌ها بردار.' },
  { id: 'goldsmith', name: 'زرگر', text: 'اگر در پایان بازی سکه داشته باشی، ۵ امتیاز اضافه بگیر.' },
  { id: 'map-reader', name: 'نقشه‌خوان', text: 'اگر در پایان بازی نقشه داشته باشی، ۵ امتیاز اضافه بگیر.' },
  { id: 'trickster', name: 'رند', text: 'با رو شدن نعل، به‌جای یک کارت باید دو کارت از زمین خودت بازی کنی.' },
  { id: 'fortune-teller', name: 'طالع‌بین', text: 'با رو شدن اسطرلاب، سه کارت بالای دسته را ببین و به همان ترتیب برگردان.' }
];
const VALUES = [2, 3, 4, 5, 6, 7];
const $ = (id) => document.getElementById(id);
const fa = (n) => String(n).replace(/[0-9]/g, d => '۰۱۲۳۴۵۶۷۸۹'[d]);
const params = new URLSearchParams(location.search);
const appProfile = (() => { try { return window.parent !== window && window.parent.__mbProfile ? window.parent.__mbProfile() : null; } catch { return null; } })();
const playerName = (appProfile?.name && appProfile.name !== 'بازیکن' ? appProfile.name : params.get('player') || 'شما').slice(0, 24);
const playerCount = Math.max(2, Math.min(4, Number(params.get('players')) || 4));
const onlineMode = params.get('online') === '1';
const onlineSeat = Math.max(0, Number(params.get('seat')) || 0);
let onlineView = null, onlinePromptKey = '', onlineEndShown = false;
const advanced = params.get('rules') === 'advanced';
const human = { name: playerName, human: true, avatar: appProfile?.avatar ?? -1, vault: [], ring: null };
const defaultBotNames = ['سحر', 'بهرام', 'مهسا'];
let idCounter = 0;
let modalGesture = null;
let swallowModalClickUntil = 0;
const state = {
  players: [human, ...defaultBotNames.slice(0, playerCount - 1).map((name, index) => ({ name, human: false, avatar: (index + 3) % 10, vault: [], ring: null }))],
  deck: [], burn: [], treasure: [], history: [], turn: 1, active: 0,
  busy: false, ended: false, advanced, startTime: 0, timer: null, turnDeadline: 0, turnVersion: 0, turnExpiring: false, pendingBusted: false, turnHadReveal: false, lastDrawCard: null,
  choiceResolver: null, modalLocked: false, mode: 'base', lastAnimatedDrawUid: null, lastAnimatedTreasureUid: null
};

function shuffle(items) {
  const a = [...items];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
function makeCard(type, value) { return { type, value, uid: `zk-${++idCounter}` }; }
function typeInfo(id) { return CARD_TYPES.find(type => type.id === id); }
function ringInfo(id) { return RINGS.find(ring => ring.id === id); }
function newDeck() {
  const cards = [];
  CARD_TYPES.forEach(type => (type.id === 'coin' ? [4, 5, 6, 7, 8, 9] : VALUES).forEach(value => cards.push(makeCard(type.id, value))));
  const starters = CARD_TYPES.map(type => cards.find(card => card.type === type.id && card.value === (type.id === 'coin' ? 4 : 2)));
  const starterIds = new Set(starters.map(card => card.uid));
  state.burn = shuffle(starters);
  state.deck = shuffle(cards.filter(card => !starterIds.has(card.uid)));
}
function peekNextCard() { return state.deck.at(-1) || null; }
function takeDeckCard(uid = null) {
  const index = uid ? state.deck.findIndex(card => card.uid === uid) : state.deck.length - 1;
  return index < 0 ? null : state.deck.splice(index, 1)[0];
}
function topCard(cards, typeId) { return cards.filter(card => card.type === typeId).reduce((best, card) => !best || card.value > best.value ? card : best, null); }
function score(player, final = false) {
  let total = CARD_TYPES.reduce((sum, type) => sum + (topCard(player.vault, type.id)?.value || 0), 0);
  if (final && player.ring === 'goldsmith' && player.vault.some(card => card.type === 'coin')) total += 5;
  if (final && player.ring === 'map-reader' && player.vault.some(card => card.type === 'map')) total += 5;
  return total;
}
function faName(player) { if(state.online)return `${escapeHtml(player.name)}${player.ai?' · رایانه':player.seat===state.onlineSeat?' · شما':''}`;return player.human ? `${escapeHtml(player.name)} · شما` : `${escapeHtml(player.name)} · رایانه`; }
function escapeHtml(s) { return String(s).replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch])); }
function avatarSource(player, index) {
  const avatar = player?.avatar;
  if (typeof avatar === 'string' && /^(data:image\/|https?:\/\/)/.test(avatar)) return avatar;
  const n = Number(avatar);
  const fallback = ((index + 3) % 10) + 1;
  return `../../assets/img/avnew_${Number.isInteger(n) && n >= 0 && n <= 9 ? n + 1 : fallback}.webp`;
}
function cardMarkup(card, extra = '') {
  const type = typeInfo(card.type);
  return `<div class="mini-card ${extra}" title="${type.name}، ${fa(card.value)}"><img src="assets/cards/${card.type}.webp" alt="${type.name}" decoding="async" loading="eager"><span class="mini-name">${escapeHtml(type.name)}</span><span class="value">${fa(card.value)}</span></div>`;
}
function log(text, playerIndex = state.active) {
  state.history.unshift({ turn: state.turn, player: state.players[playerIndex]?.name || 'بازی', text, time: Date.now() });
}
function activeIsHuman() { return state.online ? state.active===state.onlineSeat&&!state.players[state.active]?.ai : !!state.players[state.active]?.human; }
function renderPlayers() {
  $('players').innerHTML = state.players.map((player, index) => {
    const ring = player.ring ? ringInfo(player.ring) : null;
    const stateText = state.ended ? 'پایان بازی' : index === state.active ? (player.human ? 'نوبت شما' : 'در حال بازی') : 'آماده';
    const groups = CARD_TYPES.map(type => ({ type, top: topCard(player.vault, type.id), count: player.vault.filter(card => card.type === type.id).length })).filter(group => group.top);
    const visibleGroups = groups.sort((a,b) => b.top.value - a.top.value).slice(0, 5);
    const preview = visibleGroups.length ? `<div class="player-vault-preview" aria-label="کارت‌های مخزن ${escapeHtml(player.name)}">${visibleGroups.map(({type,top,count}) => `<span class="vault-thumb" title="${type.name}، ارزش ${fa(top.value)}، ${fa(count)} کارت"><img src="assets/cards/${type.id}.webp" alt="${type.name}"><b>${fa(top.value)}</b></span>`).join('')}${groups.length > 5 ? `<span class="vault-thumb-more">+${fa(groups.length - 5)}</span>` : ''}</div>` : '<div class="player-vault-empty">مخزن خالی</div>';
    return `<button type="button" class="player-card ${index === state.active && !state.ended ? 'active' : ''} ${ring ? 'has-ring' : ''}" data-player-vault="${index}" aria-label="دیدن زمین ${escapeHtml(player.name)}">
      <img class="avatar" src="${avatarSource(player,index)}" alt=""><div class="player-meta"><div class="player-headline"><b class="player-name">${faName(player)}</b><span class="player-score" title="امتیاز">${fa(score(player, state.ended))}</span><span class="player-state">${stateText}</span></div>${preview}</div>
      ${ring ? `<span class="player-ring" data-player-ring="${index}" role="button" tabindex="0" aria-label="قابلیت انگشتر ${ring.name}"><img src="assets/rings/${ring.id}.webp" alt=""><b>${ring.name}</b></span>` : ''}</button>`;
  }).join('');
}
function renderVault() {
  const player = state.players[0];
  const groups = CARD_TYPES.map(type => ({ type, top: topCard(player.vault, type.id), count: player.vault.filter(card => card.type === type.id).length })).filter(group => group.top);
  $('vaultCards').innerHTML = groups.length ? groups.map(({type, top, count}) => `<div class="vault-entry">${cardMarkup(top, 'vault-card')}<span class="vault-count">×${fa(count)}</span></div>`).join('') : '<div class="empty-note">کارت‌های جمع‌شدهٔ تو با همین طرح کارت‌ها اینجا می‌مانند.</div>';
}
function renderTreasure() {
  const newestTreasure = state.treasure.at(-1) || null;
  const animateTreasure = !!newestTreasure && newestTreasure.uid !== state.lastAnimatedTreasureUid;
  $('revealedCards').innerHTML = state.treasure.length ? state.treasure.map(card => cardMarkup(card, animateTreasure && card.uid === newestTreasure.uid ? 'newest last-card-shift' : '')).join('') : '<div class="empty-note">کارت‌های رو شدهٔ این نوبت اینجا دیده می‌شوند.</div>';
  const total = state.treasure.reduce((sum, card) => sum + card.value, 0);
  $('roundValue').textContent = `${fa(state.treasure.length)} کارت${state.treasure.length ? ` · ارزش ${fa(total)}` : ''}`;
  const last = state.lastDrawCard || state.treasure.at(-1);
  const animateDraw = !!last && last.uid !== state.lastAnimatedDrawUid;
  $('lastDraw').className = `last-draw ${last ? (animateDraw ? 'last-card-shift' : '') : 'empty'}`;
  $('lastDraw').innerHTML = last ? cardMarkup(last) : '<span>هنوز کارتی رو نشده</span>';
  if (animateTreasure) state.lastAnimatedTreasureUid = newestTreasure.uid;
  if (animateDraw) state.lastAnimatedDrawUid = last.uid;
}
function render() {
  renderPlayers(); renderVault(); renderTreasure();
  $('deckCount').textContent = $('drawDeckCount').textContent = fa(state.deck.length);
  $('burnCount').textContent = fa(state.burn.length);
  $('turnNo').textContent = fa(state.turn);
  $('vaultTitle').textContent = state.active === 0 ? 'مخزن گنج شما' : `زمین ${state.players[0].name}`;
  const canAct = !state.ended && !state.busy && activeIsHuman();
  $('drawBtn').disabled = !canAct || state.deck.length === 0;
  $('deckCard').disabled = $('drawBtn').disabled;
  $('collectBtn').disabled = !canAct || (!state.treasure.length && !state.turnHadReveal);
  if (state.ended) $('turnLabel').textContent = 'بازی تمام شد؛ امتیازها را ببین.';
  else if (state.busy) $('turnLabel').textContent = state.players[state.active].human ? 'در حال اجرای قابلیت کارت…' : `نوبت ${state.players[state.active].name} است…`;
  else if (activeIsHuman()) $('turnLabel').textContent = state.deck.length ? 'کارت بعدی را رو کن یا گنج را جمع‌آوری کن.' : 'دسته تمام شده؛ گنج این نوبت را جمع‌آوری کن.';
  else $('turnLabel').textContent = `نوبت ${state.players[state.active].name} است.`;
}
function modalOpen(title, html, locked = false) {
  $('modalTitle').textContent = title; $('modalBody').innerHTML = html; state.modalLocked = locked;
  $('closeModal').hidden = locked;
  if (!$('modal').open) $('modal').showModal();
}
function modalClose(value = null) {
  if (state.choiceResolver) { const resolve = state.choiceResolver; state.choiceResolver = null; resolve(value); }
  state.modalLocked = false; $('closeModal').hidden = false;
  if ($('modal').open) $('modal').close();
}
function ask(actorIndex, title, description, choices, botPicker = null, choiceRenderer = null) {
  if (!choices.length) return Promise.resolve(null);
  if (!state.players[actorIndex].human) {
    return new Promise(resolve => setTimeout(() => resolve(choices[botPicker ? botPicker(choices) : 0] || null), 360));
  }
  state.pendingChoices = choices;
  return new Promise(resolve => {
    state.choiceResolver = resolve;
    const needsRevealed = actorIndex === 0 && ['خنجر','اسطرلاب','نقشه','نعل','رند و نعل'].includes(title);
    const revealed = needsRevealed ? `<section class="decision-vault decision-revealed"><b>کارت‌های رو شدهٔ تو در این نوبت</b><div class="decision-vault-row">${state.treasure.map(card => cardMarkup(card)).join('') || '<small>هنوز کارتی رو نشده</small>'}</div></section>` : '';
    const playerVault = actorIndex === 0 && ['خنجر','نعل','رند و نعل'].includes(title) ? (() => {
      const player = state.players[actorIndex];
      const groups = CARD_TYPES.map(type => ({ type, top: topCard(player.vault, type.id), count: player.vault.filter(card => card.type === type.id).length })).filter(group => group.top);
      return `<section class="decision-vault decision-own-vault"><b>مخزن گنج تو</b><div class="decision-own-vault-row">${groups.length ? groups.map(({type,top,count}) => `<div class="decision-own-vault-card">${cardMarkup(top)}<small>×${fa(count)}</small></div>`).join('') : '<small>مخزن گنج خالی است</small>'}</div></section>`;
    })() : '';
    const targetGroups = actorIndex === 0 && ['تپانچه','خنجر'].includes(title) ? state.players.map((player,playerIndex) => {
      if (playerIndex === actorIndex) return '';
      const rivalCards = tops(player.vault);
      const cardsHtml = rivalCards.map(card => {
        const index = choices.findIndex(choice => choice.playerIndex === playerIndex && choice.card.uid === card.uid);
        const detail = choiceRenderer ? choiceRenderer({ card, label: typeInfo(card.type).name, sub: `ارزش ${fa(card.value)}` }) : `<span><b>${escapeHtml(typeInfo(card.type).name)}</b></span>`;
        return index >= 0 ? `<button class="choice-btn target-card-choice" data-modal-choice="${index}">${detail}</button>` : `<div class="choice-btn target-card-choice target-card-disabled" aria-disabled="true">${detail}</div>`;
      }).join('') || '<small class="target-player-empty">مخزن خالی است</small>';
      return `<section class="target-player-group"><header class="target-player-heading"><img src="${avatarSource(player,playerIndex)}" alt=""><b>${escapeHtml(player.name)}</b><strong>امتیاز ${fa(score(player))}</strong></header><div class="target-player-cards">${cardsHtml}</div></section>`;
    }).join('') : '';
    const choicesHtml = targetGroups || `<div class="choice-grid">${choices.map((choice, index) => `<button class="choice-btn" data-modal-choice="${index}">${choiceRenderer ? choiceRenderer(choice) : `<span><b>${escapeHtml(choice.label)}</b></span>`}</button>`).join('')}</div>`;
    const deckPeekChoice = title === 'اسطرلاب' ? choices.find(choice => choice.value === 'draw') : null;
    const deckPeek = deckPeekChoice ? `<section class="deck-peek"><b>کارت رویی دسته</b>${cardMarkup(deckPeekChoice.card)}<small>این کارت بعدی رو می‌شود.</small></section>` : '';
    const body = `${description ? `<p>${description}</p>` : ''}${deckPeek}${revealed}${playerVault}${choicesHtml}`;
    modalOpen(title, body, true);
  });
}
function chooseBest(choices, scoreFn) {
  if (!choices.length) return 0;
  let bestIndex = 0, bestScore = -Infinity;
  choices.forEach((choice, index) => { const value = scoreFn(choice); if (value > bestScore) { bestScore = value; bestIndex = index; } });
  return bestIndex;
}
function cardChoiceMarkup(choice, showEffect = false) {
  const type = typeInfo(choice.card.type);
  return `${cardMarkup(choice.card)}<span class="choice-copy"><b>${escapeHtml(choice.label)}</b><small>${escapeHtml(choice.sub || `ارزش ${fa(choice.card.value)}`)}</small>${showEffect ? `<small class="choice-effect">${escapeHtml(type.effect)}</small>` : ''}</span>`;
}
function showNotice(title, html) {
  if (!activeIsHuman()) return new Promise(resolve => setTimeout(resolve, 650));
  state.pendingChoices = [true];
  return new Promise(resolve => {
    state.choiceResolver = resolve;
    modalOpen(title, `${html}<div class="modal-actions"><button data-modal-choice="0">ادامه</button></div>`, true);
  });
}
function addToBurn(cards) { state.burn.push(...cards); }
function burnOrderMarkup(cards, savedCount = 0) {
  return `<div class="burn-order-row">${cards.map((card,index) => `<div class="burn-order-item ${index < savedCount ? 'saved' : 'burnt'}"><small>${fa(index + 1)} · ${index < savedCount ? 'نجات‌یافته' : 'سوخته'}</small>${cardMarkup(card)}</div>`).join('')}</div>`;
}
function removeVaultCard(player, card) {
  const index = player.vault.findIndex(item => item.uid === card.uid);
  if (index >= 0) player.vault.splice(index, 1);
}
function tops(vault) { return CARD_TYPES.map(type => topCard(vault, type.id)).filter(Boolean); }
function currentSequenceExtra(context) {
  if (context?.sequence && context.sequence.remaining > 0) context.sequence.remaining--;
}

async function finishTurn(reason) {
  if (state.ended) return;
  state.turnVersion++;
  const actor = state.active;
  log(reason, actor);
  state.treasure = []; state.lastDrawCard = null; state.turnHadReveal = false; state.pendingBusted = false;
  if (state.deck.length === 0) { finishGame(); return; }
  state.active = (state.active + 1) % state.players.length;
  state.turn++;
  state.turnExpiring = false;
  state.turnDeadline = Date.now() + 60000;
  state.busy = false;
  render(); updateTurnTimer();
  if (!activeIsHuman()) { state.busy = true; render(); setTimeout(runBotTurn, 450); }
}
async function burnTurn(actor, incoming, reason = 'سوخت') {
  const turnVersion = state.turnVersion;
  state.pendingBusted = true;
  const carpetAt = state.treasure.findIndex(card => card.type === 'carpet');
  if (carpetAt >= 0) {
    const saved = state.treasure.slice(0, carpetAt);
    const lost = [...state.treasure.slice(carpetAt), incoming];
    state.players[actor].vault.push(...saved);
    addToBurn(lost);
    log(`${reason}؛ فرش ${fa(saved.length)} کارت پیش از خودش را نگه داشت و ${fa(lost.length)} کارت سوخت.`, actor);
    $('hint').textContent = `فرش ${fa(saved.length)} کارت پیش از خودش را نجات داد.`;
    await showNotice('نوبت سوخت؛ فرش بخشی از گنج را نجات داد', `<p>${escapeHtml(reason)}. کارت تکراری «${typeInfo(incoming.type).name}» رو شد.</p><p>${fa(saved.length)} کارت نجات پیدا کرد؛ بقیه سوختند.</p>${burnOrderMarkup(state.treasure.concat(incoming), saved.length)}`);
  } else {
    addToBurn([...state.treasure, incoming]);
    log(`${reason}؛ ${fa(state.treasure.length + 1)} کارت این نوبت به سوخته‌ها رفت.`, actor);
    $('hint').textContent = 'کارت تکراری بود؛ گنج این نوبت سوخت.';
    await showNotice('نوبت سوخت', `<p>${escapeHtml(reason)}؛ نماد «${typeInfo(incoming.type).name}» برای بار دوم رو شد.</p><p>کارت‌ها به ترتیب رو شدن:</p>${burnOrderMarkup(state.treasure.concat(incoming))}`);
  }
  if (turnVersion !== state.turnVersion) return;
  state.treasure = []; state.pendingBusted = false;
  render();
  await new Promise(resolve => setTimeout(resolve, 500));
  if (turnVersion === state.turnVersion) await finishTurn('نوبت با سوختن تمام شد.');
}
async function putInTreasure(actor, card, context = {}) {
  const turnVersion = state.turnVersion;
  state.lastDrawCard = card;
  render();
  if (!state.players[actor].human) {
    await new Promise(resolve => setTimeout(resolve, 1000));
    if (turnVersion !== state.turnVersion || state.ended) return false;
  }
  state.turnHadReveal = true;
  if (state.treasure.some(current => current.type === card.type)) {
    await burnTurn(actor, card, `با کارت تکراری «${typeInfo(card.type).name}»`);
    return false;
  }
  state.treasure.push(card);
  log(`${typeInfo(card.type).name} با ارزش ${fa(card.value)} رو شد.`, actor);
  $('hint').textContent = `${typeInfo(card.type).name}: ${typeInfo(card.type).effect}`;
  render();
  await resolveAbility(actor, card, context);
  return turnVersion === state.turnVersion && !state.ended && state.active === actor;
}
async function drawOne(actor, context = {}) {
  if (state.ended || state.active !== actor || !state.deck.length) return false;
  const card = takeDeckCard();
  if (!card) return false;
  return putInTreasure(actor, card, context);
}
async function resolveAbility(actor, card, context = {}) {
  const turnVersion = state.turnVersion;
  if (state.ended || state.active !== actor) return;
  const ring = state.players[actor].ring;
  if (card.type === 'snake' && ring === 'snake-charmer') {
    const i = state.treasure.findIndex(item => item.uid === card.uid);
    if (i >= 0) state.treasure.splice(i, 1);
    state.players[actor].vault.push(card);
    log('انگشتر مارگیر مار را به زمین بازیکن برد و دو کارت اجباری را لغو کرد.', actor);
    render(); return;
  }
  if (card.type === 'astrolabe') {
    if (state.advanced && ring === 'fortune-teller' && state.deck.length) {
      const seen = state.deck.slice(-3).reverse();
      await showNotice('طالع‌بین', `<p>سه کارت بالای دسته را دیدی. ترتیبشان حفظ می‌شود و روی دسته برمی‌گردند.</p><div class="choice-grid">${seen.map(item => `<div>${cardMarkup(item)}</div>`).join('')}</div>`);
      if (turnVersion !== state.turnVersion) return;
    }
    if (!state.deck.length) return;
    const top = peekNextCard();
    const choices = [
      { value: 'draw', label: 'رو کردن همین کارت', card: top },
      { value: 'collect', label: 'جمع‌آوری گنج' }
    ];
    const choice = await ask(actor, 'اسطرلاب', 'پیش‌نمایش، کارت رویی دسته است؛ با انتخاب «رو کردن همین کارت» دقیقاً همین کارت برداشته می‌شود.', choices,
      list => chooseBest(list, item => item.value === 'collect' && willBust(top) ? 2 : item.value === 'draw' ? 1 : 0),
      item => item.card ? cardChoiceMarkup({card:item.card,label:item.label,sub:'کارت رویی دسته'}) : `<span><b>${item.label}</b><small>گنج‌های این نوبت را به زمین خودت ببر</small></span>`);
    if (!choice || turnVersion !== state.turnVersion) return;
    if (choice.value === 'collect') await collectTurn(actor);
    else {
      const nextCard = takeDeckCard(top.uid);
      if (!nextCard) return;
      currentSequenceExtra(context);
      await putInTreasure(actor, nextCard, context);
    }
    return;
  }
  if (card.type === 'pistol') { await pistol(actor); return; }
  if (card.type === 'dagger') { await dagger(actor, context); return; }
  if (card.type === 'snake') {
    const sequence = { remaining: 2 };
    while (sequence.remaining > 0 && state.active === actor && !state.ended && state.deck.length) {
      sequence.remaining--;
      const active = await drawOne(actor, { sequence });
      if (!active) break;
    }
    return;
  }
  if (card.type === 'horseshoe') { await horseshoe(actor, context); return; }
  if (card.type === 'map') { await mapAbility(actor, context); }
}
function willBust(card) { return !!card && state.treasure.some(item => item.type === card.type); }
function rivalTopChoices(actor, predicate = () => true) {
  const result = [];
  state.players.forEach((player, index) => {
    if (index === actor) return;
    tops(player.vault).forEach(card => { if (predicate(card, player, index)) result.push({ playerIndex: index, card, label: player.name, sub: `${typeInfo(card.type).name} · ${fa(card.value)}` }); });
  });
  return result;
}
function botTargetIndex(choices, actor, mode) {
  if (!choices.length) return 0;
  return chooseBest(choices, choice => {
    const lead = score(state.players[choice.playerIndex], true) - score(state.players[actor], true);
    return (mode === 'steal' ? choice.card.value * 2 : choice.card.value) + Math.max(-10, lead / 8);
  });
}
async function pistol(actor) {
  const turnVersion = state.turnVersion;
  const choices = rivalTopChoices(actor);
  if (!choices.length) { log('تپانچه رو شد، اما هیچ بازیکن دیگری کارت قابل برداشتن نداشت.', actor); return; }
  const choice = await ask(actor, 'تپانچه', 'کارت روییِ یکی از نمادها را از زمین یک بازیکن دیگر انتخاب کن تا بسوزد.', choices,
    list => botTargetIndex(list, actor, 'burn'), item => cardChoiceMarkup(item));
  if (!choice || turnVersion !== state.turnVersion) return;
  const target = state.players[choice.playerIndex];
  removeVaultCard(target, choice.card);
  if (state.advanced && state.players[actor].ring === 'strongman') {
    state.players[actor].vault.push(choice.card);
    log(`زورگیر کارت ${typeInfo(choice.card.type).name} را از زمین ${target.name} به زمین خود برد.`, actor);
  } else {
    state.burn.push(choice.card);
    log(`تپانچه کارت ${typeInfo(choice.card.type).name} را از زمین ${target.name} سوزاند.`, actor);
  }
  render();
}
async function dagger(actor, context) {
  const turnVersion = state.turnVersion;
  const hasDaggerRing = state.advanced && state.players[actor].ring === 'dagger-master';
  const choices = rivalTopChoices(actor, card => hasDaggerRing || !state.players[actor].vault.some(item => item.type === card.type));
  if (!choices.length) { log('خنجر رو شد، اما کارت مجازی برای دزدیدن وجود نداشت.', actor); return; }
  const choice = await ask(actor, 'خنجر', hasDaggerRing ? 'یک کارت رویی از هر نماد و هر بازیکن دیگری بدزد.' : 'نمادی را انتخاب کن که در زمین خودت نداری؛ کارت رویی آن دزدیده می‌شود.', choices,
    list => botTargetIndex(list, actor, 'steal'), item => cardChoiceMarkup(item));
  if (!choice || turnVersion !== state.turnVersion) return;
  removeVaultCard(state.players[choice.playerIndex], choice.card);
  log(`کارت ${typeInfo(choice.card.type).name} از زمین ${state.players[choice.playerIndex].name} دزدیده شد.`, actor);
  currentSequenceExtra(context);
  await putInTreasure(actor, choice.card, context);
}
async function horseshoe(actor, context) {
  const turnVersion = state.turnVersion;
  const player = state.players[actor];
  const count = state.advanced && player.ring === 'trickster' ? 2 : 1;
  for (let n = 0; n < count && state.active === actor && !state.ended; n++) {
    const choices = tops(player.vault).map(card => ({ card, label: typeInfo(card.type).name, sub: `ارزش ${fa(card.value)}` }));
    if (!choices.length) { log('نعل رو شد، اما کارتی در زمین بازیکن نبود.', actor); return; }
    const choice = await ask(actor, count === 2 ? 'رند و نعل' : 'نعل', count === 2 ? 'دو کارت از زمین خودت انتخاب کن؛ قابلیت هر دو اجرا می‌شود.' : 'یک کارت رویی از زمین خودت انتخاب کن تا قابلیت آن اجرا شود.', choices,
      list => chooseBest(list, item => item.card.value), item => cardChoiceMarkup(item));
    if (!choice || turnVersion !== state.turnVersion) return;
    removeVaultCard(player, choice.card);
    log(`کارت ${typeInfo(choice.card.type).name} از زمین خودت به منطقهٔ گنج آمد.`, actor);
    currentSequenceExtra(context);
    const alive = await putInTreasure(actor, choice.card, context);
    if (!alive) return;
  }
}
async function mapAbility(actor, context) {
  const turnVersion = state.turnVersion;
  if (!state.burn.length) { log('نقشه رو شد، اما کارت سوخته‌ای برای انتخاب وجود نداشت.', actor); return; }
  const options = shuffle(state.burn).slice(0, Math.min(3, state.burn.length));
  const choices = options.map(card => ({ card, label: typeInfo(card.type).name, sub: `ارزش ${fa(card.value)}` }));
  const choice = await ask(actor, 'نقشه', 'یک کارت از میان کارت‌های سوخته را انتخاب کن و در منطقهٔ گنج بازی کن.', choices,
    list => chooseBest(list, item => state.treasure.some(card => card.type === item.card.type) ? -100 + item.card.value : item.card.value), item => cardChoiceMarkup(item, true));
  if (!choice || turnVersion !== state.turnVersion) return;
  removeVaultCard({ vault: state.burn }, choice.card);
  currentSequenceExtra(context);
  await putInTreasure(actor, choice.card, context);
}
function transferTreasure(actor) {
  const collected = [...state.treasure];
  const hasPair = collected.some(card => card.type === 'key') && collected.some(card => card.type === 'chest');
  state.players[actor].vault.push(...collected);
  let bonusCount = 0;
  if (hasPair && state.burn.length) {
    const multiplier = state.advanced && state.players[actor].ring === 'treasure-lover' ? 2 : 1;
    bonusCount = Math.min(state.burn.length, collected.length * multiplier);
    const bonus = shuffle(state.burn).slice(0, bonusCount);
    const used = new Set(bonus.map(card => card.uid));
    state.burn = state.burn.filter(card => !used.has(card.uid));
    state.players[actor].vault.push(...bonus);
  }
  $('hint').textContent = hasPair ? `کلید و صندوقچه جفت شدند؛ ${fa(bonusCount)} کارت سوخته به زمین رفت.` : `${fa(collected.length)} کارت به مخزن ${state.players[actor].name} اضافه شد.`;
  log(`${fa(collected.length)} کارت جمع‌آوری شد${hasPair ? `؛ ${fa(bonusCount)} کارت پاداش کلید و صندوقچه هم گرفته شد` : ''}.`, actor);
  state.treasure = [];
  return { collected, hasPair, bonusCount };
}
async function collectTurn(actor) {
  if (state.active !== actor || (!state.treasure.length && !state.turnHadReveal) || state.ended) return;
  const turnVersion = state.turnVersion;
  transferTreasure(actor);
  render();
  await new Promise(resolve => setTimeout(resolve, 450));
  if (turnVersion === state.turnVersion) await finishTurn('نوبت با جمع‌آوری گنج تمام شد.');
}
function riskOfBust() {
  if (!state.deck.length || !state.treasure.length) return 0;
  const types = new Set(state.treasure.map(card => card.type));
  const count = state.deck.filter(card => types.has(card.type)).length;
  return count / state.deck.length;
}
function botShouldCollect(actor) {
  if (!state.treasure.length) return false;
  if (!state.deck.length) return true;
  const risk = riskOfBust();
  const current = state.treasure.length;
  const threshold = current >= 5 ? 0.72 : current >= 3 ? 0.43 : current >= 2 ? 0.25 : 0.12;
  const valuable = state.treasure.reduce((sum, card) => sum + (topCard(state.players[actor].vault, card.type)?.value >= card.value ? 0 : card.value), 0);
  return risk >= threshold || (current >= 3 && valuable >= 15) || current >= 7;
}
async function runBotTurn() {
  const actor = state.active, turnVersion = state.turnVersion;
  if (state.ended || state.players[actor].human) { state.busy = false; render(); return; }
  let guard = 0;
  while (!state.ended && state.active === actor && turnVersion === state.turnVersion && guard++ < 80) {
    if (!state.deck.length || botShouldCollect(actor)) {
      if (state.treasure.length) await collectTurn(actor);
      else await finishTurn('نوبت تمام شد.');
      return;
    }
    await new Promise(resolve => setTimeout(resolve, 550));
    if (state.active !== actor || state.ended || turnVersion !== state.turnVersion) return;
    await drawOne(actor);
  }
  if (!state.ended && state.active === actor && turnVersion === state.turnVersion) {
    if (state.treasure.length) await collectTurn(actor); else await finishTurn('نوبت تمام شد.');
  }
}
function openHelp() {
  const cards = CARD_TYPES.map(type => `<li><b>${type.name}:</b> ${type.effect}</li>`).join('');
  const rings = RINGS.map(ring => `<li><b>${ring.name}:</b> ${ring.text}</li>`).join('');
  modalOpen('آموزش زیرخاکی', `<p>در نوبت خود کارت زیرخاکی رو کن. اگر نماد آن با کارت دیگری در گنج این نوبت یکی نباشد، قابلیت کارت اجرا می‌شود و می‌توانی ادامه بدهی یا گنج را جمع‌آوری کنی.</p><ul><li>با رو شدن نماد تکراری، نوبت می‌سوزد و کارت‌های گنج به دستهٔ سوخته‌ها می‌روند.</li><li>اگر فرش در گنج باشد، کارت‌های پیش از فرش به زمینت می‌روند و فرش و کارت‌های بعدش می‌سوزند.</li><li>جمع‌آوری، تمام کارت‌های گنج این نوبت را به زمینت منتقل می‌کند. زمین همهٔ بازیکنان برای دیگران قابل دیدن است.</li><li>از هر نماد، بالاترین ارزش در امتیاز حساب می‌شود؛ ارزش سکه ۴ تا ۹ و بقیه کارت‌ها ۲ تا ۷ است.</li><li>اگر کلید و صندوقچه را با هم جمع کنی، به تعداد کارت‌های جمع‌شده از سوخته‌ها کارت می‌گیری.</li></ul><h3>قابلیت کارت‌ها</h3><ul>${cards}</ul>${state.advanced ? `<h3>انگشترهای حالت پیشرفته</h3><ul>${rings}</ul>` : '<p>حالت پیشرفته، انگشترهای ویژه را در طول بازی فعال می‌کند.</p>'}`);
}
function historyContent() {
  const saved = JSON.parse(localStorage.getItem('zk-history') || '[]');
  const rows = state.history.map(item => `<div class="history-item"><b>نوبت ${fa(item.turn)} · ${escapeHtml(item.player)}</b><br>${escapeHtml(item.text)}</div>`).join('');
  const games = saved.slice(0, 8).map(game => `<div class="history-item"><b>${new Date(game.date).toLocaleDateString('fa-IR')} · ${escapeHtml(game.winners.join('، '))}</b><br>امتیاز: ${game.scores.map(row => `${escapeHtml(row.name)} ${fa(row.score)}`).join(' · ')}</div>`).join('');
  return `${state.history.length ? `<h3>بازی جاری</h3>${rows}` : '<p>هنوز حرکتی در این بازی ثبت نشده است.</p>'}${games ? `<h3>بازی‌های پایان‌یافته</h3>${games}` : ''}`;
}
function scoresContent() {
  const rows = state.players.map(player => `<tr><td>${faName(player)}</td><td>${fa(score(player, state.ended))}</td><td>${fa(player.vault.length)}</td><td>${player.ring ? ringInfo(player.ring).name : '—'}</td></tr>`).join('');
  return `<table class="score-table"><thead><tr><th>بازیکن</th><th>امتیاز</th><th>کارت زمین</th><th>انگشتر</th></tr></thead><tbody>${rows}</tbody></table><p>امتیاز هر نماد، فقط از روی بالاترین کارت آن نماد حساب می‌شود.</p>`;
}
function openJournal(tab = 'history') {
  const selected = tab === 'scores' ? 'scores' : 'history';
  modalOpen('روند بازی و امتیازها', `<nav class="journal-tabs" aria-label="بخش‌های گزارش"><button type="button" data-journal-tab="history" class="${selected === 'history' ? 'selected' : ''}">روند بازی</button><button type="button" data-journal-tab="scores" class="${selected === 'scores' ? 'selected' : ''}">امتیازها</button></nav><section class="journal-panel">${selected === 'history' ? historyContent() : scoresContent()}</section>`);
}
function openPlayerVault(index) {
  const player = state.players[index];
  if (!player) return;
  const groups = CARD_TYPES.map(type => ({ type, top: topCard(player.vault, type.id), count: player.vault.filter(card => card.type === type.id).length })).filter(group => group.top);
  const cards = groups.length ? `<div class="public-vault-grid">${groups.map(({type, top, count}) => `<div class="public-vault-item"><div class="public-vault-card">${cardMarkup(top, 'public-vault-top')}</div><b>${escapeHtml(type.name)}</b><small>×${fa(count)} · امتیاز ${fa(top.value)}</small></div>`).join('')}</div>` : '<p class="public-vault-empty">هنوز کارتی در زمین این بازیکن نیست.</p>';
  const ring = player.ring ? ringInfo(player.ring) : null;
  modalOpen(`مخزن ${escapeHtml(player.name)} · امتیاز ${fa(score(player, state.ended))}`, `${ring ? `<div class="ring-choice public-vault-ring"><img src="assets/rings/${ring.id}.webp" alt="انگشتر ${ring.name}"><div><b>انگشتر ${ring.name}</b><p>${ring.text}</p></div></div>` : ''}${cards}<p class="public-vault-summary">${fa(player.vault.length)} کارت در مخزن · فقط بالاترین کارت هر نماد در امتیاز حساب می‌شود.</p>`);
}
function openRingInfo(index) {
  const player = state.players[index], ring = player?.ring && ringInfo(player.ring);
  if (!player || !ring) return;
  modalOpen(`انگشتر ${ring.name}`, `<div class="ring-choice ring-detail"><img src="assets/rings/${ring.id}.webp" alt="انگشتر ${ring.name}"><div><b>${escapeHtml(ring.name)} · ${escapeHtml(player.name)}</b><p>${escapeHtml(ring.text)}</p><small>این قابلیت تا پایان بازی برای این بازیکن فعال است.</small></div></div>`);
}
function showBurnPile() {
  const sorted = [...state.burn].sort((a,b) => CARD_TYPES.findIndex(t=>t.id===a.type)-CARD_TYPES.findIndex(t=>t.id===b.type) || a.value-b.value);
  modalOpen('دستهٔ سوخته‌ها', state.online ? `<p>${fa(state.burn.length)} کارت در دستهٔ سوخته‌ها است.</p><p>کارت‌ها از سمت سرور نگهداری می‌شوند؛ با رو شدن نقشه، گزینه‌های مجاز در مدال نمایش داده می‌شوند.</p>` : sorted.length ? `<p>${fa(sorted.length)} کارت در این دسته است.</p><div class="choice-grid">${sorted.map(card=>cardMarkup(card)).join('')}</div>` : '<p>دستهٔ سوخته‌ها خالی است.</p>');
}
function persistGame(result) {
  const saved = JSON.parse(localStorage.getItem('zk-history') || '[]');
  const date = new Date().toISOString();
  const record = { id: 'zir', gid: state.online ? (state.gameId || `zir-${Date.now()}`) : `zir-${Date.now()}-${Math.random().toString(36).slice(2,8)}`, date, scores: result.scores, winners: result.winners, advanced: state.advanced, turns: state.turn, log: state.history.slice(0, 100) };
  saved.unshift(record);
  localStorage.setItem('zk-history', JSON.stringify(saved.slice(0, 20)));
  const winnerSet = new Set(result.winners);
  const myIndex = state.online ? state.onlineSeat : 0;
  const report = {
    id: 'zir', gameId: record.gid, online: state.online,
    result: winnerSet.has(state.players[myIndex]?.name) ? (winnerSet.size > 1 ? 'draw' : 'win') : 'loss',
    playerName: state.players[myIndex]?.name || state.players[0].name, playerScore: result.scores[myIndex]?.score || 0,
    duration: Math.max(0, Date.now() - state.startTime), turns: state.turn,
    names: result.scores.map(row => row.name), winners: result.winners,
    scores: result.scores, events: state.history.slice().reverse().map(event => ({ round: event.turn, player: event.player, text: event.text, time: event.time }))
  };
  if (window.parent !== window) window.parent.postMessage({ type: 'zir-khaki:report', report }, location.origin);
}
function finishGame() {
  state.ended = true; state.busy = false; clearInterval(state.timer); state.turnDeadline = 0;
  const rows = state.players.map(player => ({ name: player.name, score: score(player, true), cards: player.vault.length, ring: player.ring }));
  const bestScore = Math.max(...rows.map(row => row.score));
  const tied = rows.filter(row => row.score === bestScore);
  const mostCards = Math.max(...tied.map(row => row.cards));
  const winners = tied.filter(row => row.cards === mostCards).map(row => row.name);
  const result = { scores: rows, winners };
  log(`بازی پایان یافت؛ ${winners.join('، ')} برنده شد${winners.length > 1 ? 'ند' : ''}.`, state.active);
  persistGame(result);
  render();
  const body = `<p class="winner-banner">${escapeHtml(winners.join('، '))} ${winners.length > 1 ? 'برنده شدند' : 'برنده شد'}!</p><table class="score-table"><thead><tr><th>بازیکن</th><th>امتیاز</th><th>کارت‌ها</th><th>پاداش</th></tr></thead><tbody>${rows.map(row => `<tr><td>${escapeHtml(row.name)}</td><td>${fa(row.score)}</td><td>${fa(row.cards)}</td><td>${row.ring && ['goldsmith','map-reader'].includes(row.ring) ? '+۵' : '—'}</td></tr>`).join('')}</tbody></table><p>در تساوی امتیاز، بازیکنی که کارت‌های بیشتری دارد برنده است؛ اگر باز هم مساوی باشند، همه برنده‌اند.</p><div class="modal-actions"><button data-modal-action="restart">بازی دوباره</button><button class="secondary" data-modal-action="back">بازگشت به منو</button></div>`;
  modalOpen('پایان بازی', body);
}
function updateTurnTimer() {
  if (state.ended || !state.turnDeadline) return;
  const remaining = Math.max(0, Math.ceil((state.turnDeadline - Date.now()) / 1000));
  $('timer').textContent = fa(remaining);
  $('timer').setAttribute('aria-label', `زمان باقی‌ماندهٔ نوبت: ${fa(remaining)} ثانیه`);
  if (remaining === 0) expireTurn();
}
function expireTurn() {
  if (state.online) return; // The server owns online deadlines and advances timed-out turns.
  if (state.ended || state.turnExpiring) return;
  const actor = state.active;
  state.turnExpiring = true;
  state.turnVersion++;
  state.busy = true;
  if (state.choiceResolver) modalClose(null);
  let reason = 'مهلت نوبت تمام شد؛ نوبت خودکار رد شد.';
  if (state.pendingBusted) {
    state.treasure = [];
    reason = 'مهلت تمام شد؛ نوبت سوخته و رد شد.';
  } else if (state.treasure.length) {
    transferTreasure(actor);
    reason = 'مهلت نوبت تمام شد؛ گنج رو شده خودکار جمع‌آوری شد.';
  } else {
    state.treasure = [];
  }
  state.turnHadReveal = false;
  state.pendingBusted = false;
  state.busy = false;
  render();
  void finishTurn(reason);
}
function beginTimer() {
  state.startTime = Date.now(); clearInterval(state.timer);
  state.turnDeadline = Date.now() + 60000;
  state.turnExpiring = false;
  updateTurnTimer();
  state.timer = setInterval(updateTurnTimer, 200);
}
function beginGame() {
  render(); beginTimer();
  $('hint').textContent = state.advanced ? 'همهٔ انگشترها رو هستند؛ قابلیت هرکدام تا پایان بازی فعال است.' : 'ریسک با توست؛ هر کارت تازه می‌تواند گنج یا خطر باشد.';
  log('بازی آغاز شد.');
  if (!activeIsHuman()) { state.busy = true; render(); setTimeout(runBotTurn, 650); }
}
async function chooseRings() {
  const available = shuffle(RINGS.map(ring => ring.id));
  const deals = [];
  for (let i = 0; i < state.players.length; i++) deals.push(available.splice(0, 2));
  for (let i = 1; i < state.players.length; i++) state.players[i].ring = deals[i][Math.floor(Math.random() * deals[i].length)];
  state.players[0].ring = deals[0][0];
  state.active = Math.floor(Math.random() * state.players.length);
  state.mode = 'advanced';
  const options = deals[0].map(id => ({ value:id, ring:ringInfo(id) }));
  const selected = await ask(0, 'انتخاب انگشتر', 'دو انگشتر به تو رسیده؛ یکی را انتخاب کن. قابلیت انگشتر انتخابی تا پایان بازی فعال می‌ماند.', options, null,
    item => `<img src="assets/rings/${item.ring.id}.webp" alt="انگشتر ${item.ring.name}"><span><b>${item.ring.name}</b><small>${item.ring.text}</small></span>`);
  if (!selected) state.players[0].ring = options[0].value;
  else state.players[0].ring = selected.value;
  log(`انگشترهای بازی انتخاب شدند: ${state.players.map(player => `${player.name} — ${ringInfo(player.ring).name}`).join('، ')}.`);
  beginGame();
}
function startNewGame() {
  clearInterval(state.timer); state.timer = null; state.turnVersion++; state.turnDeadline = 0; state.turnExpiring = false; state.pendingBusted = false; state.lastAnimatedDrawUid = null; state.lastAnimatedTreasureUid = null; idCounter = 0;
  state.players.forEach(player => { player.vault = []; player.ring = null; });
  state.history = []; state.treasure = []; state.lastDrawCard = null; state.ended = false; state.busy = false; state.turn = 1;
  state.turnHadReveal = false;
  newDeck(); state.active = Math.floor(Math.random() * state.players.length);
  if(!onlineMode){if (state.advanced) chooseRings(); else beginGame();}
}
function navigateBack() {
  clearInterval(state.timer);
  if (window.parent !== window) window.parent.postMessage({ type: 'zir-khaki:back' }, location.origin);
  else location.href = '../../index.html';
}

function onlineSend(action){if(window.parent!==window)window.parent.postMessage({type:'zir:action',action},location.origin)}
function renderOnlinePrompt(){
  const p=onlineView?.x?.pending;if(!p||p.seat!==onlineSeat)return;
  const key=JSON.stringify([p.kind,p.title,p.choices?.map(c=>c.uid||c.id||c.value),p.resolveAt]);if(key===onlinePromptKey)return;onlinePromptKey=key;
  if(p.kind==='bust'){
    modalOpen(p.title||'نوبت سوخت',`<p>این کارت نماد تکراری بود. ${p.saved?`فرش ${fa(p.saved)} کارت را نجات داد.`:'گنج این نوبت سوخت.'}</p><div class="choice-grid">${(p.cards||[]).map(c=>cardMarkup(c)).join('')}</div>`,true);return;
  }
  const html=(p.choices||[]).map((c,i)=>`<button class="choice-btn" data-modal-choice="${i}">${c.card?cardChoiceMarkup({card:c.card,label:c.label||typeInfo(c.card.type).name,sub:c.sub||`ارزش ${fa(c.card.value)}`},p.kind==='map'):`<span><b>${escapeHtml(c.label||(c.id?ringInfo(c.id)?.name:c.id)||'انتخاب')}</b>${c.id?`<small>${escapeHtml(ringInfo(c.id)?.text||'')}</small>`:''}</span>`}</button>`).join('');
  const fortunePeek=p.kind==='fortune'?`<section class="fortune-peek"><b>سه کارت بالای دسته · از بالا به پایین</b><div class="fortune-peek-row">${(p.cards||[]).map(c=>cardMarkup(c)).join('')||'<small>دسته رو به پایان است</small>'}</div><p>کارت‌ها به همان ترتیب سر جای خود می‌مانند.</p></section>`:'';
  modalOpen(p.title||'انتخاب',`${fortunePeek}<p>${p.kind==='ring'?'یکی از دو انگشتر را انتخاب کن.':p.kind==='fortune'?'کارت‌ها را دیدی؛ ادامه بده.':'انتخابت را انجام بده.'}</p><div class="choice-grid">${html}</div>`,true);
}
function acceptOnlineView(view){
  if(!view||!view.x)return;onlineView=view;state.online=true;state.onlineSeat=Number(view.you)||0;const x=view.x;const nextPrompt=x.pending&&x.pending.seat===state.onlineSeat?JSON.stringify([x.pending.kind,x.pending.title,x.pending.choices?.map(c=>c.uid||c.id||c.value),x.pending.resolveAt]):'';if(state.modalLocked&&$('modal').open&&nextPrompt!==onlinePromptKey)modalClose();if(nextPrompt!==onlinePromptKey)onlinePromptKey='';
  state.gameId=x.id||`zir-room-${view.code||''}`;state.players=(x.players||[]).map((p,i)=>({...p,seat:i,human:!p.ai,ai:!!p.ai,vault:p.vault||[],ring:p.ring||null}));state.active=Number(x.active)||0;state.turn=Number(x.turn)||1;state.advanced=x.rules==='advanced';state.ended=!!x.ended;state.busy=!!x.pending;state.pendingBusted=x.pending?.kind==='bust';state.treasure=x.treasure||[];state.lastDrawCard=x.lastDraw||null;state.deck=Array.from({length:Number(x.deckCount)||Number(view.deckCount)||0},(_,i)=>({uid:'hidden-'+i}));state.burn=Array.from({length:Number(x.burnCount)||Number(view.burnCount)||0},(_,i)=>({uid:'burn-'+i}));state.history=x.history||[];state.turnDeadline=Number(x.turnDeadlineAt||view.sv?.dl)||0;state.startTime=state.startTime||Date.now();state.gameId=x.id||state.gameId;
  render();updateTurnTimer();if(!state.timer)state.timer=setInterval(updateTurnTimer,250);renderOnlinePrompt();
  if(state.ended&&!onlineEndShown){onlineEndShown=true;const rows=state.players.map(p=>({name:p.name,score:score(p,true),cards:p.vault.length,ring:p.ring}));const best=Math.max(...rows.map(r=>r.score)),winners=rows.filter(r=>r.score===best).map(r=>r.name);finishGame();}
}
window.addEventListener('message',event=>{if(event.origin!==location.origin||event.source!==window.parent)return;const msg=event.data||{};if(msg.type==='zir:state')acceptOnlineView(msg.view);});
if(onlineMode){state.online=true;state.onlineSeat=onlineSeat;state.busy=true;$('turnLabel').textContent='در حال اتصال به بازی آنلاین…';window.parent!==window&&window.parent.postMessage({type:'zir:ready'},location.origin);}
$('drawBtn').addEventListener('click', async () => { if (state.online) { if(activeIsHuman()&&!state.busy&&!state.ended)onlineSend({a:'draw'}); return; } if (!activeIsHuman() || state.busy || state.ended) return; state.busy = true; render(); await drawOne(state.active); if (!state.ended && activeIsHuman()) { state.busy = false; render(); } });
$('deckCard').addEventListener('click', () => $('drawBtn').click());
$('collectBtn').addEventListener('click', async () => { if (state.online) { if(activeIsHuman()&&!state.busy&&!state.ended)onlineSend({a:'collect'}); return; } if (!activeIsHuman() || state.busy || state.ended) return; state.busy = true; render(); await collectTurn(state.active); });
$('helpBtn').addEventListener('click', openHelp);
$('journalBtn').addEventListener('click', () => openJournal());
$('burnDeck').addEventListener('click', showBurnPile);
$('backBtn').addEventListener('click', navigateBack);
$('players').addEventListener('click', event => {
  const ring = event.target.closest('[data-player-ring]');
  if (ring) { event.preventDefault(); event.stopPropagation(); openRingInfo(Number(ring.dataset.playerRing)); return; }
  const card = event.target.closest('[data-player-vault]'); if (card) openPlayerVault(Number(card.dataset.playerVault));
});
$('players').addEventListener('keydown', event => { const ring = event.target.closest('[data-player-ring]'); if (ring && (event.key === 'Enter' || event.key === ' ')) { event.preventDefault(); event.stopPropagation(); openRingInfo(Number(ring.dataset.playerRing)); } });
$('closeModal').addEventListener('click', () => modalClose());
$('modal').addEventListener('click', event => { if (event.target === $('modal') && !state.modalLocked) modalClose(); });
$('modal').addEventListener('cancel', event => { if (state.modalLocked) event.preventDefault(); else modalClose(); });
$('modalBody').addEventListener('pointerdown', event => {
  if (event.isPrimary === false) return;
  swallowModalClickUntil = 0;
  modalGesture = { x: event.clientX, y: event.clientY, moved: false };
});
$('modalBody').addEventListener('pointermove', event => {
  if (!modalGesture) return;
  if (Math.hypot(event.clientX - modalGesture.x, event.clientY - modalGesture.y) > 9) modalGesture.moved = true;
});
$('modalBody').addEventListener('pointerup', () => {
  if (modalGesture?.moved) swallowModalClickUntil = Date.now() + 500;
  modalGesture = null;
});
$('modalBody').addEventListener('pointercancel', () => {
  if (modalGesture?.moved) swallowModalClickUntil = Date.now() + 500;
  modalGesture = null;
});
$('modalBody').addEventListener('click', event => {
  if (Date.now() < swallowModalClickUntil) { event.preventDefault(); event.stopImmediatePropagation(); swallowModalClickUntil = 0; return; }
  const journalTab = event.target.closest('[data-journal-tab]');
  if (journalTab) { openJournal(journalTab.dataset.journalTab); return; }
  const choice = event.target.closest('[data-modal-choice]');
  if (choice && state.choiceResolver) { const index = Number(choice.dataset.modalChoice); const options = state.pendingChoices || []; const selected = options[index]; modalClose(selected); return; }
  if(choice&&state.online&&onlineView?.x?.pending?.seat===state.onlineSeat){const index=Number(choice.dataset.modalChoice);onlinePromptKey='';modalClose();onlineSend({a:'choice',index});return;}
  const action = event.target.closest('[data-modal-action]');
  if (action?.dataset.modalAction === 'restart') { modalClose(); startNewGame(); }
  if (action?.dataset.modalAction === 'back') { modalClose(); navigateBack(); }
});
$('modal').addEventListener('close', () => { state.modalLocked = false; $('closeModal').hidden = false; });

newDeck();
state.active = Math.floor(Math.random() * state.players.length);
$('titlePlaque').src = state.advanced ? 'assets/title-advanced.webp' : 'assets/title-simple.webp';
$('titlePlaque').alt = state.advanced ? 'زیرخاکی، حالت پیشرفته' : 'زیرخاکی، حالت ساده';
if(!onlineMode){if (state.advanced) chooseRings(); else beginGame();}
