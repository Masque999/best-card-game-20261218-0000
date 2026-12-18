// Lanternfall Duels — the card pool.
// Four suits, told apart by shape and colour as well as name:
//   ember (triangle, orange) hits hard and burns,
//   tide  (wave, blue) heals, shields and draws,
//   thorn (leaf, green) grows and poisons lanes,
//   star  (diamond, violet) bends energy and copies power.
// Every card is either a keeper (a creature that holds one of three
// lanes and strikes the lane opposite it) or a rite (a one-shot spell).

export const SUITS = {
  ember: { name: 'Ember', glyph: '▲', color: '#ff7a3c', soft: '#ffd9c4' },
  tide: { name: 'Tide', glyph: '≈', color: '#35b6ff', soft: '#cdefff' },
  thorn: { name: 'Thorn', glyph: '❦', color: '#57d977', soft: '#d8f7de' },
  star: { name: 'Star', glyph: '◆', color: '#b78bff', soft: '#eadfff' },
};

// kind: 'keeper' | 'rite'
// keeper fields: attack, health, keyword (guard | swift | thorns | none)
// rite fields: effect + amount, resolved in engine.js
export const CARD_POOL = [
  { id: 'cinder-fox', name: 'Cinder Fox', suit: 'ember', cost: 1, kind: 'keeper', attack: 2, health: 1, keyword: 'swift', text: 'Swift: strikes the turn it lands.' },
  { id: 'coal-golem', name: 'Coal Golem', suit: 'ember', cost: 3, kind: 'keeper', attack: 3, health: 5, keyword: 'guard', text: 'Guard: the lane opposite must fight it first.' },
  { id: 'flare-dancer', name: 'Flare Dancer', suit: 'ember', cost: 2, kind: 'keeper', attack: 3, health: 2, keyword: 'none', text: 'When played, singe the Warden for 1.' , onPlay: 'singe1'},
  { id: 'magma-turtle', name: 'Magma Turtle', suit: 'ember', cost: 4, kind: 'keeper', attack: 4, health: 6, keyword: 'thorns', text: 'Thorns: attackers take 1 back.' },
  { id: 'ember-volley', name: 'Ember Volley', suit: 'ember', cost: 2, kind: 'rite', effect: 'burnLane', amount: 3, text: 'Deal 3 to every enemy keeper.' },
  { id: 'kindle', name: 'Kindle', suit: 'ember', cost: 0, kind: 'rite', effect: 'energy', amount: 1, text: 'Gain 1 lantern this turn.' },

  { id: 'mist-heron', name: 'Mist Heron', suit: 'tide', cost: 2, kind: 'keeper', attack: 2, health: 3, keyword: 'none', text: 'When played, mend your hero for 2.', onPlay: 'mend2' },
  { id: 'reef-warden', name: 'Reef Warden', suit: 'tide', cost: 3, kind: 'keeper', attack: 2, health: 6, keyword: 'guard', text: 'Guard: the lane opposite must fight it first.' },
  { id: 'glass-eel', name: 'Glass Eel', suit: 'tide', cost: 1, kind: 'keeper', attack: 1, health: 2, keyword: 'swift', text: 'Swift: strikes the turn it lands.' },
  { id: 'deep-bell', name: 'Deep Bell', suit: 'tide', cost: 4, kind: 'keeper', attack: 3, health: 7, keyword: 'none', text: 'When played, draw a card.', onPlay: 'draw1' },
  { id: 'second-tide', name: 'Second Tide', suit: 'tide', cost: 2, kind: 'rite', effect: 'draw', amount: 2, text: 'Draw 2 cards.' },
  { id: 'shell-charm', name: 'Shell Charm', suit: 'tide', cost: 1, kind: 'rite', effect: 'shield', amount: 4, text: 'Gain 4 shield on your hero.' },

  { id: 'briar-cub', name: 'Briar Cub', suit: 'thorn', cost: 1, kind: 'keeper', attack: 1, health: 3, keyword: 'thorns', text: 'Thorns: attackers take 1 back.' },
  { id: 'old-mossback', name: 'Old Mossback', suit: 'thorn', cost: 4, kind: 'keeper', attack: 5, health: 5, keyword: 'none', text: 'Grows +1/+1 at the start of your turn.', onPlay: 'grower' },
  { id: 'seed-sprite', name: 'Seed Sprite', suit: 'thorn', cost: 1, kind: 'keeper', attack: 2, health: 1, keyword: 'none', text: 'When played, another keeper gets +1/+1.', onPlay: 'buffOther' },
  { id: 'thorn-wall', name: 'Thorn Wall', suit: 'thorn', cost: 2, kind: 'keeper', attack: 0, health: 6, keyword: 'guard', text: 'Guard. Thorns in all but name: it never attacks.', },
  { id: 'root-snare', name: 'Root Snare', suit: 'thorn', cost: 2, kind: 'rite', effect: 'snare', amount: 2, text: 'Deal 2 to the strongest enemy keeper and root it for a turn.' },
  { id: 'rain-of-pollen', name: 'Rain of Pollen', suit: 'thorn', cost: 3, kind: 'rite', effect: 'buffAll', amount: 1, text: 'Your keepers each get +1/+1.' },

  { id: 'void-cat', name: 'Void Cat', suit: 'star', cost: 2, kind: 'keeper', attack: 3, health: 3, keyword: 'none', text: 'It watches. It waits. It pounces next turn.' },
  { id: 'orbit-sentry', name: 'Orbit Sentry', suit: 'star', cost: 3, kind: 'keeper', attack: 4, health: 3, keyword: 'swift', text: 'Swift: strikes the turn it lands.' },
  { id: 'comet-rider', name: 'Comet Rider', suit: 'star', cost: 5, kind: 'keeper', attack: 6, health: 5, keyword: 'swift', text: 'Swift. A falling star with somewhere to be.' },
  { id: 'mirror-moth', name: 'Mirror Moth', suit: 'star', cost: 3, kind: 'keeper', attack: 2, health: 4, keyword: 'none', text: 'When played, copy the attack of the strongest keeper.', onPlay: 'mirror' },
  { id: 'starfall', name: 'Starfall', suit: 'star', cost: 4, kind: 'rite', effect: 'starfall', amount: 4, text: 'Deal 4 to the enemy hero. No lane can stop it.' },
  { id: 'borrowed-light', name: 'Borrowed Light', suit: 'star', cost: 1, kind: 'rite', effect: 'energyDraw', amount: 1, text: 'Gain 1 lantern and draw a card.' },
];

export const CARD_BY_ID = Object.fromEntries(CARD_POOL.map((c) => [c.id, c]));

// A 24-card duelling deck: two copies of twelve chosen cards, so hands
// combine differently every game but a plan can still form.
export function buildDeckList() {
  const picks = [
    'cinder-fox', 'coal-golem', 'flare-dancer', 'ember-volley', 'kindle',
    'mist-heron', 'reef-warden', 'glass-eel', 'second-tide', 'shell-charm',
    'briar-cub', 'old-mossback', 'seed-sprite', 'root-snare', 'rain-of-pollen',
    'void-cat', 'orbit-sentry', 'comet-rider', 'mirror-moth', 'starfall',
    'borrowed-light', 'magma-turtle', 'deep-bell', 'thorn-wall',
  ];
  return picks.slice();
}

// The Warden leans ember/thorn: readable aggression you can counter
// with tide shields and thorn walls.
export function buildWardenDeckList() {
  return [
    'cinder-fox', 'cinder-fox', 'flare-dancer', 'flare-dancer', 'coal-golem',
    'magma-turtle', 'ember-volley', 'briar-cub', 'briar-cub', 'thorn-wall',
    'old-mossback', 'void-cat', 'void-cat', 'orbit-sentry', 'root-snare',
    'glass-eel', 'mist-heron', 'reef-warden', 'comet-rider', 'starfall',
    'kindle', 'seed-sprite', 'mirror-moth', 'deep-bell',
  ];
}

export function suitOf(card) {
  return SUITS[card.suit];
}

export function keywordLabel(keyword) {
  if (keyword === 'guard') return 'Guard';
  if (keyword === 'swift') return 'Swift';
  if (keyword === 'thorns') return 'Thorns';
  return '';
}
