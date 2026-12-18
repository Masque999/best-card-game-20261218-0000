// Lanternfall Duels — boot, input and screen flow.
// Screens: title -> table -> win/loss. The ?shot= modes render the
// same screens from a seeded, scripted position so the maker's
// screenshots are real renders of this code in a browser.
import {
  newGame, playCard, strike, endPlayerTurn, runWardenTurn,
  instantiate, drawCards, logLine,
} from './engine.js';
import { renderTable, renderTitle, renderEnd } from './render.js';
import { sfx, setMuted, isMuted } from './audio.js';

const root = document.getElementById('app');
const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed')) || 20261218;

let state = null;
let ui = { selectedUid: null, muted: false };
let screen = 'title';

function show() {
  if (screen === 'title') renderTitle(root, handlers);
  else if (screen === 'end') renderEnd(root, state, handlers);
  else renderTable(root, state, ui, handlers);
}

function startDuel() {
  state = newGame(seed + Math.floor(Math.random() * 0));
  ui.selectedUid = null;
  screen = 'table';
  sfx.turn();
  show();
}

function finishIfOver() {
  if (state && state.winner) {
    if (state.winner === 'player') sfx.win(); else sfx.lose();
    setTimeout(() => { screen = 'end'; show(); }, 900);
    return true;
  }
  return false;
}

function playFromHand(index) {
  if (!state || state.phase !== 'player' || state.winner) return;
  const card = state.player.hand[index];
  if (!card || card.cost > state.player.lanterns) return;
  if (card.kind === 'rite') {
    ui.selectedUid = null;
    if (playCard(state, state.player, index, null)) sfx.rite();
    show();
    finishIfOver();
    return;
  }
  // Keeper: select it, then a lane click (or Q/W/E) places it.
  ui.selectedUid = ui.selectedUid === card.uid ? null : card.uid;
  sfx.draw();
  show();
}

function placeSelected(lane) {
  if (!state || ui.selectedUid == null) return;
  const index = state.player.hand.findIndex((c) => c.uid === ui.selectedUid);
  if (index < 0) return;
  ui.selectedUid = null;
  if (playCard(state, state.player, index, lane)) sfx.play();
  show();
  finishIfOver();
}

const handlers = {
  onStart: startDuel,
  onTitle() { screen = 'title'; show(); },
  onMute() {
    ui.muted = !ui.muted;
    setMuted(ui.muted);
    show();
  },
  onHandCard: playFromHand,
  onPlace: placeSelected,
  onStrike(lane) {
    if (!state || state.phase !== 'player') return;
    const before = state.warden.hero;
    if (strike(state, state.player, lane)) {
      if (state.warden.hero < before) sfx.heroHit(); else sfx.clash();
    }
    show();
    finishIfOver();
  },
  onEndTurn() {
    if (!state || state.phase !== 'player' || state.winner) return;
    ui.selectedUid = null;
    endPlayerTurn(state);
    sfx.turn();
    show();
    setTimeout(() => {
      const heroBefore = state.player.hero;
      runWardenTurn(state);
      if (state.player.hero < heroBefore) sfx.heroHit(); else sfx.clash();
      show();
      finishIfOver();
    }, 750);
  },
};

document.addEventListener('keydown', (event) => {
  if (screen === 'title' && (event.key === 'Enter' || event.key === ' ')) {
    startDuel();
    return;
  }
  if (screen !== 'table' || !state) return;
  if (event.key === 'Enter') handlers.onEndTurn();
  else if (event.key >= '1' && event.key <= '8') playFromHand(Number(event.key) - 1);
  else if (event.key === 'q' || event.key === 'Q') placeSelected(0);
  else if (event.key === 'w' || event.key === 'W') placeSelected(1);
  else if (event.key === 'e' || event.key === 'E') placeSelected(2);
  else if (event.key === 'm' || event.key === 'M') handlers.onMute();
});

// --- Screenshot positions (?shot=table|title|win|loss&seed=N) -------
// A mid-duel table built with the engine's own pieces: both heroes
// hurt, keepers facing off in every lane, a full hand, intent banner.
function shotTable() {
  state = newGame(seed);
  const put = (side, lane, cardId, ready = true) => {
    const keeper = instantiate(cardId);
    keeper.ready = ready;
    state[side].lanes[lane] = keeper;
    return keeper;
  };
  put('warden', 0, 'coal-golem');
  put('warden', 1, 'void-cat');
  const eel = put('warden', 2, 'glass-eel');
  eel.health = 1;
  put('player', 0, 'briar-cub');
  const dancer = put('player', 1, 'flare-dancer');
  dancer.health = 1;
  put('player', 2, 'mist-heron');
  state.player.hero = 24;
  state.player.shield = 4;
  state.warden.hero = 19;
  state.turn = 5;
  state.player.maxLanterns = 5;
  state.player.lanterns = 5;
  state.warden.maxLanterns = 5;
  state.warden.lanterns = 5;
  state.player.hand = ['comet-rider', 'ember-volley', 'second-tide', 'seed-sprite', 'kindle']
    .map(instantiate);
  state.warden.hand = ['cinder-fox', 'root-snare', 'thorn-wall', 'starfall'].map(instantiate);
  state.log = [
    'Flare Dancer singes the Warden for 1.',
    'Void Cat hits Flare Dancer for 3.',
    'Mist Heron mends your hero for 2.',
    '— Turn 5: your lanterns refill. —',
  ];
  screen = 'table';
}

function shotEnd(winner) {
  state = newGame(seed);
  state.winner = winner;
  state.phase = 'over';
  state.turn = 9;
  if (winner === 'player') {
    state.warden.hero = 0;
    state.player.hero = 14;
    state.player.deck = state.player.deck.slice(0, 7);
  } else {
    state.player.hero = 0;
    state.warden.hero = 11;
  }
  screen = 'end';
}

const shot = params.get('shot');
if (shot === 'table') shotTable();
else if (shot === 'win') shotEnd('player');
else if (shot === 'loss') shotEnd('warden');
else if (shot === 'play') { state = newGame(seed); screen = 'table'; }
show();
