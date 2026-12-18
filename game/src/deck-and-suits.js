// The four original suits of the Tidebound Ledger. Each suit is told apart by
// colour AND shape, and each bends a played hand a different way:
// Tide draws, Ember burns, Leaf mends and wards, Moon drains.
export const SUITS = {
  tide:  { key: "tide",  name: "Tide",  glyph: "≈", colour: "#38b6e8", verb: "draw" },
  ember: { key: "ember", name: "Ember", glyph: "▲", colour: "#ff7a33", verb: "burn" },
  leaf:  { key: "leaf",  name: "Leaf",  glyph: "◆", colour: "#4ed07a", verb: "mend" },
  moon:  { key: "moon",  name: "Moon",  glyph: "☾", colour: "#b07fe8", verb: "drain" },
};

const CARD_NAMES = {
  tide:  ["Drift", "Ripple", "Undertow", "Breaker", "Maelstrom"],
  ember: ["Spark", "Kindling", "Bonfire", "Wildfire", "Pyre"],
  leaf:  ["Sprout", "Bramble", "Canopy", "Heartwood", "Worldroot"],
  moon:  ["Glimmer", "Crescent", "Eclipse", "Umbra", "Nightfall"],
};

export function cardCost(value) {
  return Math.max(1, Math.ceil(value / 3));
}

export function cardEffectText(card) {
  const v = card.value;
  if (card.suit === "tide") return `Hit ${Math.ceil(v * 0.36)} · draw ${v >= 7 ? 2 : 1}`;
  if (card.suit === "ember") return `Burn ${Math.ceil(v * 0.62)} damage`;
  if (card.suit === "leaf") return `Mend ${Math.ceil(v * 0.38)} · ⛨ ${Math.ceil(v * 0.42)}`;
  return `Drain ${Math.ceil(v * 0.46)} life`;
}

export function makeCard(suitKey, value, id) {
  const suit = SUITS[suitKey];
  const tier = Math.min(4, Math.floor((value - 1) / 2));
  return {
    id, suit: suitKey, value, cost: cardCost(value),
    name: `${suit.name} ${CARD_NAMES[suitKey][tier]}`,
    glyph: suit.glyph,
  };
}

// A 40-card ledger deck: every suit, values 1..10, shuffled by the seeded rng.
export function buildShuffledDeck(rng) {
  const deck = [];
  let id = 0;
  for (const suitKey of Object.keys(SUITS)) {
    for (let value = 1; value <= 10; value++) deck.push(makeCard(suitKey, value, id++));
  }
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

// Deterministic rng so ?seed= replays the same duel every time.
export function seededRng(seed) {
  let state = (seed >>> 0) || 1;
  return function nextRandom() {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}
