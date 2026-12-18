// Lanternfall Duels — DOM rendering.
// The whole table is rebuilt from state on every change; CSS keyframes
// give dealt cards their slide, played keepers their snap, and hero
// hits their shake. Card faces are pure CSS/SVG shapes: a big suit
// glyph, cost lanterns, attack/health medallions, readable at a glance.
import { SUITS, keywordLabel } from './cards.js';
import { describeWardenIntent } from './engine.js';

export function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text != null) node.textContent = text;
  return node;
}

export function cardFace(card, options = {}) {
  const suit = SUITS[card.suit];
  const face = el('div', `card suit-${card.suit}${options.small ? ' card-small' : ''}`);
  face.style.setProperty('--suit', suit.color);
  face.style.setProperty('--suit-soft', suit.soft);
  if (options.playable) face.classList.add('playable');
  if (options.selected) face.classList.add('selected');
  if (options.dim) face.classList.add('dim');
  face.dataset.uid = card.uid;

  const top = el('div', 'card-top');
  const cost = el('span', 'card-cost', String(card.cost));
  cost.title = `${card.cost} lanterns`;
  const name = el('span', 'card-name', card.name);
  top.append(cost, name);
  face.append(top);

  const art = el('div', 'card-art');
  art.append(el('span', 'card-glyph', suit.glyph));
  const kind = el('span', 'card-kind', card.kind === 'keeper' ? `${suit.name} keeper` : `${suit.name} rite`);
  art.append(kind);
  face.append(art);

  face.append(el('p', 'card-text', card.text));

  const bottom = el('div', 'card-bottom');
  if (card.kind === 'keeper') {
    const atk = el('span', 'medallion attack', `⚔ ${card.attack}`);
    const hp = el('span', `medallion health${card.health < card.maxHealth ? ' hurt' : ''}`, `♥ ${card.health}`);
    bottom.append(atk);
    const kw = keywordLabel(card.keyword);
    if (kw) bottom.append(el('span', 'keyword', kw));
    if (card.rooted) bottom.append(el('span', 'keyword rooted', 'Rooted'));
    bottom.append(hp);
  } else {
    bottom.append(el('span', 'rite-label', '✦ rite — cast and gone'));
  }
  face.append(bottom);
  return face;
}

export function cardBack() {
  const back = el('div', 'card card-back');
  back.append(el('span', 'back-lantern', '🏮'));
  back.append(el('span', 'back-name', 'LANTERNFALL'));
  return back;
}

function heroPanel(state, who) {
  const side = state[who];
  const panel = el('div', `hero hero-${who}`);
  const face = el('div', 'hero-face', who === 'player' ? '🧑‍🎨' : '🦉');
  const info = el('div', 'hero-info');
  info.append(el('div', 'hero-name', who === 'player' ? 'You, the Duellist' : 'The Lantern Warden'));
  const bars = el('div', 'hero-bars');
  const hp = el('span', 'hero-hp', `♥ ${Math.max(0, side.hero)} / 30`);
  bars.append(hp);
  if (side.shield > 0) bars.append(el('span', 'hero-shield', `🛡 ${side.shield}`));
  bars.append(el('span', 'hero-deck', `🂠 ${side.deck.length} in deck`));
  info.append(bars);
  const lanterns = el('div', 'lanterns');
  for (let i = 0; i < 6; i++) {
    lanterns.append(el('span', `lantern${i < side.lanterns ? ' lit' : i < side.maxLanterns ? ' spent' : ' dark'}`, '🏮'));
  }
  lanterns.append(el('span', 'lantern-count', `${side.lanterns}/${side.maxLanterns}`));
  info.append(lanterns);
  panel.append(face, info);
  return panel;
}

function laneRow(state, who, ui, handlers) {
  const row = el('div', `lanes lanes-${who}`);
  state[who].lanes.forEach((keeper, lane) => {
    const slot = el('div', `lane${keeper ? ' filled' : ' empty'}`);
    slot.dataset.lane = lane;
    slot.append(el('span', 'lane-label', `Lane ${lane + 1}`));
    if (keeper) {
      const canStrike = who === 'player' && state.phase === 'player' && keeper.ready && keeper.attack > 0 && !state.winner;
      const face = cardFace(keeper, { small: true, playable: canStrike });
      if (keeper.justPlayed) face.classList.add('snap-in');
      if (canStrike) {
        face.title = 'Click to strike the lane opposite';
        face.addEventListener('click', () => handlers.onStrike(lane));
        slot.append(el('span', 'strike-hint', '⚔ strike'));
      }
      slot.append(face);
    } else if (who === 'player' && ui.selectedUid != null) {
      slot.classList.add('targetable');
      slot.append(el('span', 'lane-drop', 'place keeper here'));
      slot.addEventListener('click', () => handlers.onPlace(lane));
    } else {
      slot.append(el('span', 'lane-drop faint', 'empty lane'));
    }
    row.append(slot);
  });
  return row;
}

export function renderTable(root, state, ui, handlers) {
  root.innerHTML = '';
  const table = el('div', 'table');

  const header = el('header', 'table-header');
  header.append(el('h1', 'game-title', '🏮 Lanternfall Duels'));
  header.append(el('span', 'turn-badge', state.winner ? 'Duel over' : `Turn ${state.turn} · ${state.phase === 'player' ? 'your move' : 'Warden moving'}`));
  const mute = el('button', 'icon-button', ui.muted ? '🔇 sound off' : '🔊 sound on');
  mute.addEventListener('click', handlers.onMute);
  header.append(mute);
  table.append(header);

  table.append(heroPanel(state, 'warden'));
  const wardenHand = el('div', 'warden-hand');
  state.warden.hand.forEach(() => wardenHand.append(cardBack()));
  wardenHand.append(el('span', 'hand-count', `Warden hand: ${state.warden.hand.length} cards`));
  table.append(wardenHand);

  const intent = el('div', 'intent-banner', state.winner ? '' : describeWardenIntent(state));
  table.append(intent);

  table.append(laneRow(state, 'warden', ui, handlers));
  table.append(el('div', 'table-line', '✦ ───────── the lantern line ───────── ✦'));
  table.append(laneRow(state, 'player', ui, handlers));
  table.append(heroPanel(state, 'player'));

  const hand = el('div', 'hand');
  state.player.hand.forEach((card, index) => {
    const playable = state.phase === 'player' && !state.winner && card.cost <= state.player.lanterns &&
      (card.kind === 'rite' || state.player.lanes.some((k) => !k));
    const face = cardFace(card, {
      playable,
      selected: ui.selectedUid === card.uid,
      dim: !playable,
    });
    face.style.setProperty('--deal-delay', `${index * 70}ms`);
    face.classList.add('dealt');
    face.title = playable
      ? (card.kind === 'keeper' ? 'Click, then click a lane (or press 1-3)' : 'Click to cast')
      : 'Not playable right now';
    face.addEventListener('click', () => handlers.onHandCard(index));
    hand.append(face);
  });
  if (!state.player.hand.length) hand.append(el('p', 'empty-hand', 'Your hand is empty — end the turn to draw.'));
  table.append(hand);

  const controls = el('div', 'controls');
  const end = el('button', 'primary-button', state.phase === 'player' ? 'End turn ⏎' : 'Warden is moving…');
  end.disabled = state.phase !== 'player' || !!state.winner;
  end.addEventListener('click', handlers.onEndTurn);
  controls.append(end);
  controls.append(el('span', 'controls-hint', 'Keys: 1–8 pick a card · Q/W/E place in lane 1/2/3 · Enter ends turn'));
  table.append(controls);

  const log = el('div', 'duel-log');
  log.append(el('h2', '', 'Duel log'));
  const list = el('ul', '');
  state.log.slice(-7).forEach((line) => list.append(el('li', '', line)));
  log.append(list);
  table.append(log);

  root.append(table);
}

export function renderTitle(root, handlers) {
  root.innerHTML = '';
  const screen = el('div', 'screen title-screen');
  screen.append(el('div', 'title-lanterns', '🏮 🏮 🏮'));
  screen.append(el('h1', 'big-title', 'Lanternfall Duels'));
  screen.append(el('p', 'tagline', 'A card duel under falling lanterns. Hold three lanes, spend your light wisely, and put out the Warden before it puts out you.'));
  const rules = el('div', 'rules-card');
  rules.append(el('h2', '', 'How to duel'));
  const list = el('ul', '');
  [
    '♥ Both heroes start at 30. Reduce the Warden to 0.',
    '🏮 Lanterns are energy: you gain one more each turn, up to 6. Cards cost lanterns.',
    '🂡 Keepers hold a lane and strike the keeper opposite — or the hero behind an empty lane.',
    '▲ Ember burns, ≈ Tide mends and shields, ❦ Thorn grows and roots, ◆ Star bends the light.',
    '🦉 The banner always shows the Warden’s intent. Read it, then counter it.',
    '⚔ Swift keepers strike at once; Guard must be fought; Thorns bite back.',
  ].forEach((line) => list.append(el('li', '', line)));
  rules.append(list);
  screen.append(rules);
  const start = el('button', 'primary-button big', 'Light the lanterns — start duel');
  start.addEventListener('click', handlers.onStart);
  screen.append(start);
  screen.append(el('p', 'title-foot', 'Mouse or keyboard · no network · sound synthesized live'));
  root.append(screen);
}

export function renderEnd(root, state, handlers) {
  root.innerHTML = '';
  const won = state.winner === 'player';
  const screen = el('div', `screen end-screen ${won ? 'won' : 'lost'}`);
  screen.append(el('div', 'end-art', won ? '🏮✨🏮' : '🌑🦉🌑'));
  screen.append(el('h1', 'big-title', won ? 'Victory — the lanterns rise!' : 'Defeat — the light goes out'));
  screen.append(el('p', 'tagline', won
    ? `The Warden bows out on turn ${state.turn}. Your hero stands at ${Math.max(0, state.player.hero)} ♥ with ${state.player.deck.length} cards to spare.`
    : `The Warden keeps the bridge on turn ${state.turn}. It had ${Math.max(0, state.warden.hero)} ♥ left — read its intent banner and strike the open lane next time.`));
  const again = el('button', 'primary-button big', 'Duel again');
  again.addEventListener('click', handlers.onStart);
  screen.append(again);
  const title = el('button', 'ghost-button', 'Back to title');
  title.addEventListener('click', handlers.onTitle);
  screen.append(title);
  root.append(screen);
}
