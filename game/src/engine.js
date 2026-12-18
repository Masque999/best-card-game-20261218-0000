// Lanternfall Duels — rules engine.
// Pure state transitions: render.js draws what this file decides, and
// the Warden AI reads the same state the player sees, so its intent
// banner can honestly telegraph what it is about to do.
import { CARD_BY_ID, buildDeckList, buildWardenDeckList } from './cards.js';

export const LANES = 3;
export const HERO_HEALTH = 30;
export const MAX_LANTERNS = 6;
export const HAND_LIMIT = 8;

// Small deterministic RNG so a seed always deals the same duel.
export function makeRng(seed) {
  let s = (seed >>> 0) || 1;
  return function next() {
    s ^= s << 13; s >>>= 0;
    s ^= s >> 17;
    s ^= s << 5; s >>>= 0;
    return s / 4294967296;
  };
}

function shuffled(ids, rng) {
  const deck = ids.slice();
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

let uidCounter = 1;
export function instantiate(cardId) {
  const base = CARD_BY_ID[cardId];
  return {
    uid: uidCounter++,
    cardId,
    name: base.name,
    suit: base.suit,
    cost: base.cost,
    kind: base.kind,
    attack: base.attack || 0,
    health: base.health || 0,
    maxHealth: base.health || 0,
    keyword: base.keyword || 'none',
    text: base.text,
    effect: base.effect || null,
    amount: base.amount || 0,
    onPlay: base.onPlay || null,
    ready: false,      // may strike this turn (swift, or survived a turn)
    rooted: false,     // snared: skips its next strike
    grower: false,
    justPlayed: false,
  };
}

function makeSide(deckIds, rng) {
  return {
    hero: HERO_HEALTH,
    shield: 0,
    lanterns: 0,
    maxLanterns: 0,
    deck: shuffled(deckIds, rng).map(instantiate),
    hand: [],
    lanes: [null, null, null],
    fatigue: 0,
  };
}

export function newGame(seed) {
  uidCounter = 1;
  const rng = makeRng(seed);
  const state = {
    seed,
    rng,
    turn: 1,
    phase: 'player', // player | warden | over
    winner: null,
    player: makeSide(buildDeckList(), rng),
    warden: makeSide(buildWardenDeckList(), rng),
    log: [],
    lastEvents: [],
  };
  drawCards(state, state.player, 4);
  drawCards(state, state.warden, 4);
  startTurn(state, state.player, true);
  logLine(state, 'The lanterns are lit. Your move, duellist.');
  return state;
}

export function logLine(state, text) {
  state.log.push(text);
  if (state.log.length > 40) state.log.shift();
}

export function drawCards(state, side, count) {
  for (let i = 0; i < count; i++) {
    if (side.deck.length === 0) {
      side.fatigue += 1;
      damageHero(state, side, side.fatigue, 'the empty deck');
      continue;
    }
    if (side.hand.length >= HAND_LIMIT) {
      side.deck.pop();
      continue;
    }
    side.hand.push(side.deck.pop());
  }
}

export function damageHero(state, side, amount, source) {
  let left = amount;
  if (side.shield > 0) {
    const soaked = Math.min(side.shield, left);
    side.shield -= soaked;
    left -= soaked;
  }
  side.hero -= left;
  state.lastEvents.push({ type: 'heroHit', side: side === state.player ? 'player' : 'warden', amount });
  if (side.hero <= 0 && !state.winner) {
    state.winner = side === state.player ? 'warden' : 'player';
    state.phase = 'over';
    logLine(state, source ? `The last lantern falls to ${source}.` : 'The last lantern falls.');
  }
}

function startTurn(state, side, first = false) {
  side.maxLanterns = Math.min(MAX_LANTERNS, side.maxLanterns + 1);
  if (first) side.maxLanterns = 3;
  side.lanterns = side.maxLanterns;
  for (const keeper of side.lanes) {
    if (!keeper) continue;
    keeper.ready = true;
    keeper.justPlayed = false;
    if (keeper.grower) {
      keeper.attack += 1;
      keeper.health += 1;
      keeper.maxHealth += 1;
    }
  }
  if (!first) drawCards(state, side, 1);
}

export function freeLanes(side) {
  const out = [];
  side.lanes.forEach((keeper, i) => { if (!keeper) out.push(i); });
  return out;
}

export function canPlay(state, card) {
  if (state.phase !== 'player' || state.winner) return false;
  if (card.cost > state.player.lanterns) return false;
  if (card.kind === 'keeper' && freeLanes(state.player).length === 0) return false;
  return true;
}

// Play a hand card. laneIndex is required for keepers, ignored for rites.
export function playCard(state, side, handIndex, laneIndex) {
  const card = side.hand[handIndex];
  if (!card || card.cost > side.lanterns) return false;
  const foe = side === state.player ? state.warden : state.player;
  if (card.kind === 'keeper') {
    if (laneIndex == null || side.lanes[laneIndex]) return false;
    side.hand.splice(handIndex, 1);
    side.lanterns -= card.cost;
    card.ready = card.keyword === 'swift';
    card.justPlayed = true;
    side.lanes[laneIndex] = card;
    logLine(state, `${sideName(state, side)} plays ${card.name} in lane ${laneIndex + 1}.`);
    resolveOnPlay(state, side, foe, card, laneIndex);
  } else {
    side.hand.splice(handIndex, 1);
    side.lanterns -= card.cost;
    logLine(state, `${sideName(state, side)} casts ${card.name}.`);
    resolveRite(state, side, foe, card);
  }
  sweepDead(state);
  return true;
}

function sideName(state, side) {
  return side === state.player ? 'You' : 'The Warden';
}

function resolveOnPlay(state, side, foe, card, laneIndex) {
  if (card.onPlay === 'singe1') damageHero(state, foe, 1, card.name);
  if (card.onPlay === 'mend2') side.hero = Math.min(HERO_HEALTH, side.hero + 2);
  if (card.onPlay === 'draw1') drawCards(state, side, 1);
  if (card.onPlay === 'grower') card.grower = true;
  if (card.onPlay === 'buffOther') {
    const others = side.lanes.filter((k, i) => k && i !== laneIndex);
    if (others.length) {
      const target = others.reduce((a, b) => (b.attack > a.attack ? b : a));
      target.attack += 1; target.health += 1; target.maxHealth += 1;
    }
  }
  if (card.onPlay === 'mirror') {
    const all = [...side.lanes, ...foe.lanes].filter((k) => k && k !== card);
    if (all.length) card.attack = Math.max(...all.map((k) => k.attack));
  }
}

function resolveRite(state, side, foe, card) {
  switch (card.effect) {
    case 'burnLane':
      for (const keeper of foe.lanes) if (keeper) keeper.health -= card.amount;
      break;
    case 'energy':
      side.lanterns += card.amount;
      break;
    case 'energyDraw':
      side.lanterns += card.amount;
      drawCards(state, side, 1);
      break;
    case 'draw':
      drawCards(state, side, card.amount);
      break;
    case 'shield':
      side.shield += card.amount;
      break;
    case 'snare': {
      const targets = foe.lanes.filter(Boolean);
      if (targets.length) {
        const target = targets.reduce((a, b) => (b.attack > a.attack ? b : a));
        target.health -= card.amount;
        target.rooted = true;
        logLine(state, `${target.name} is rooted in place.`);
      } else {
        damageHero(state, foe, 1, card.name);
      }
      break;
    }
    case 'buffAll':
      for (const keeper of side.lanes) {
        if (!keeper) continue;
        keeper.attack += card.amount;
        keeper.health += card.amount;
        keeper.maxHealth += card.amount;
      }
      break;
    case 'starfall':
      damageHero(state, foe, card.amount, card.name);
      break;
    default:
      break;
  }
}

export function sweepDead(state) {
  for (const side of [state.player, state.warden]) {
    side.lanes = side.lanes.map((keeper) => {
      if (keeper && keeper.health <= 0) {
        logLine(state, `${keeper.name} is shattered.`);
        state.lastEvents.push({ type: 'shatter', name: keeper.name });
        return null;
      }
      return keeper;
    });
  }
}

// One keeper strikes: the keeper opposite it, or the hero behind an
// empty lane. A Guard opposite must be fought; thorns bite back.
export function strike(state, side, laneIndex) {
  const keeper = side.lanes[laneIndex];
  if (!keeper || !keeper.ready || keeper.attack <= 0 || state.winner) return false;
  const foe = side === state.player ? state.warden : state.player;
  keeper.ready = false;
  if (keeper.rooted) {
    keeper.rooted = false;
    logLine(state, `${keeper.name} strains against the roots and cannot strike.`);
    return true;
  }
  const defender = foe.lanes[laneIndex];
  if (defender) {
    defender.health -= keeper.attack;
    keeper.health -= defender.attack;
    if (defender.keyword === 'thorns') keeper.health -= 1;
    if (keeper.keyword === 'thorns') defender.health -= 1;
    logLine(state, `${keeper.name} hits ${defender.name} for ${keeper.attack}.`);
    state.lastEvents.push({ type: 'clash', lane: laneIndex });
  } else {
    logLine(state, `${keeper.name} strikes the hero for ${keeper.attack}!`);
    state.lastEvents.push({ type: 'clash', lane: laneIndex });
    damageHero(state, foe, keeper.attack, keeper.name);
  }
  sweepDead(state);
  return true;
}

export function endPlayerTurn(state) {
  if (state.phase !== 'player' || state.winner) return;
  state.phase = 'warden';
  startTurn(state, state.warden);
  logLine(state, `— Turn ${state.turn}: the Warden stirs. —`);
}

// The Warden's plan, computed before it acts so the banner can show it.
// Greedy and readable: spend lanterns on the biggest keeper that fits,
// preferring empty lanes opposite your strongest keeper, then rites
// that finish a keeper or the hero, then strike left to right.
export function wardenPlan(state) {
  const side = state.warden;
  const foe = state.player;
  const steps = [];
  let lanterns = side.lanterns;
  const hand = side.hand.slice();
  const lanes = side.lanes.slice();
  let guard = 0;
  while (guard++ < 8) {
    const playable = hand
      .filter((c) => c.cost <= lanterns && (c.kind === 'rite' || lanes.some((k) => !k)))
      .sort((a, b) => scoreCardForWarden(b, state) - scoreCardForWarden(a, state));
    if (!playable.length) break;
    const card = playable[0];
    if (scoreCardForWarden(card, state) <= 0 && card.kind === 'rite') break;
    let lane = null;
    if (card.kind === 'keeper') {
      lane = chooseWardenLane(state, lanes, card);
      lanes[lane] = card;
    }
    steps.push({ type: 'play', cardId: card.cardId, uid: card.uid, lane });
    lanterns -= card.cost;
    hand.splice(hand.indexOf(card), 1);
    if (card.effect === 'energy' || card.effect === 'energyDraw') lanterns += card.amount;
  }
  for (let lane = 0; lane < LANES; lane++) {
    const keeper = lanes[lane];
    if (keeper && (keeper.ready || keeper.keyword === 'swift') && keeper.attack > 0) {
      steps.push({ type: 'strike', lane });
    }
  }
  return steps;
}

function scoreCardForWarden(card, state) {
  if (card.kind === 'keeper') return card.attack * 2 + card.health - card.cost;
  if (card.effect === 'starfall') return state.player.hero <= 6 ? 30 : 6;
  if (card.effect === 'burnLane') {
    const kills = state.player.lanes.filter((k) => k && k.health <= card.amount).length;
    return kills * 8;
  }
  if (card.effect === 'snare') {
    const strong = state.player.lanes.filter((k) => k && k.attack >= 4).length;
    return strong ? 9 : 2;
  }
  if (card.effect === 'shield') return state.warden.hero <= 12 ? 7 : 1;
  if (card.effect === 'draw' || card.effect === 'energyDraw') return 5;
  if (card.effect === 'energy') return 4;
  if (card.effect === 'buffAll') return state.warden.lanes.filter(Boolean).length * 4;
  return 3;
}

function chooseWardenLane(state, lanes, card) {
  let best = -1;
  let bestScore = -Infinity;
  for (let lane = 0; lane < LANES; lane++) {
    if (lanes[lane]) continue;
    const opposite = state.player.lanes[lane];
    let score = 0;
    if (!opposite) score += card.attack * 2;               // open lane: hero damage
    else if (card.attack >= opposite.health) score += 6;  // winning trade
    else if (opposite.attack >= card.health) score -= 4;  // losing trade
    if (card.keyword === 'guard' && opposite) score += 3; // wall the threat
    if (score > bestScore) { bestScore = score; best = lane; }
  }
  return best;
}

export function describeWardenIntent(state) {
  const plan = wardenPlan(state);
  const plays = plan.filter((s) => s.type === 'play');
  const strikes = plan.filter((s) => s.type === 'strike');
  if (!plays.length && !strikes.length) return 'The Warden waits, lanterns dim.';
  const names = plays.map((s) => CARD_BY_ID[s.cardId].name).join(', ');
  const parts = [];
  if (names) parts.push(`will play ${names}`);
  if (strikes.length) parts.push(`strike from lane${strikes.length > 1 ? 's' : ''} ${strikes.map((s) => s.lane + 1).join(', ')}`);
  return `Warden intent: ${parts.join(' and ')}.`;
}

// Execute the Warden's whole turn step by step; main.js animates the
// returned steps by re-rendering between them.
export function runWardenTurn(state) {
  const plan = wardenPlan(state);
  const done = [];
  for (const step of plan) {
    if (state.winner) break;
    if (step.type === 'play') {
      const idx = state.warden.hand.findIndex((c) => c.uid === step.uid);
      if (idx >= 0 && playCard(state, state.warden, idx, step.lane)) done.push(step);
    } else if (step.type === 'strike') {
      if (strike(state, state.warden, step.lane)) done.push(step);
    }
  }
  if (!state.winner) {
    state.turn += 1;
    state.phase = 'player';
    startTurn(state, state.player);
    logLine(state, `— Turn ${state.turn}: your lanterns refill. —`);
  }
  return done;
}

export function boardPower(side) {
  return side.lanes.reduce((sum, k) => sum + (k ? k.attack + k.health : 0), 0);
}
