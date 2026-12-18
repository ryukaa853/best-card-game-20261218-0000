// Duel state for Tidebound Ledger: two duellists, 30 life each, a shared
// 40-card ledger deck, energy that grows each round.
import { buildShuffledDeck, seededRng, makeCard } from "./deck-and-suits.js";

export const MAX_LIFE = 30;
export const HAND_SIZE = 7;

export function newDuel(seed) {
  const rng = seededRng(seed);
  const deck = buildShuffledDeck(rng);
  const state = {
    seed, rng, deck, discard: [],
    phase: "title", // title | player | foe | victory | defeat
    round: 1, turn: "player", busy: false,
    you: { name: "You, Ledger-Keeper", life: MAX_LIFE, ward: 0, hand: [], energy: 5 },
    foe: { name: "Vesper, Moonbroker", life: MAX_LIFE, ward: 0, hand: [], energy: 5 },
    selected: new Set(), intent: null, log: [],
    stats: { damageDealt: 0, combosPlayed: 0, bestCombo: "—", cardsPlayed: 0 },
  };
  drawCards(state, state.you, HAND_SIZE);
  drawCards(state, state.foe, HAND_SIZE);
  return state;
}

export function drawCards(state, who, count) {
  for (let i = 0; i < count && who.hand.length < 9; i++) {
    if (state.deck.length === 0) {
      state.deck = state.discard.splice(0);
      for (let k = state.deck.length - 1; k > 0; k--) {
        const j = Math.floor(state.rng() * (k + 1));
        [state.deck[k], state.deck[j]] = [state.deck[j], state.deck[k]];
      }
    }
    if (state.deck.length) who.hand.push(state.deck.pop());
  }
}

export function energyForRound(round) {
  return Math.min(9, 4 + round);
}

export function applyDamage(state, target, amount) {
  const blocked = Math.min(target.ward, amount);
  target.ward -= blocked;
  const through = amount - blocked;
  target.life = Math.max(0, target.life - through);
  return { blocked, through };
}

export function pushLog(state, text, side) {
  state.log.push({ text, side });
  if (state.log.length > 5) state.log.shift();
}

// Screenshot states are real duel states, dealt from fixed cards so the
// table shot always shows a readable combo mid-decision.
export function shotDuel(kind) {
  const state = newDuel(1);
  state.phase = "player";
  state.round = 4;
  state.you.life = 24; state.you.ward = 4; state.you.energy = 8;
  state.foe.life = 18; state.foe.ward = 3; state.foe.energy = 8;
  state.you.hand = [
    makeCard("tide", 5, 101), makeCard("tide", 6, 102), makeCard("tide", 7, 103),
    makeCard("ember", 9, 104), makeCard("leaf", 4, 105), makeCard("moon", 8, 106),
    makeCard("ember", 3, 107),
  ];
  state.foe.hand = [
    makeCard("moon", 9, 201), makeCard("ember", 7, 202), makeCard("leaf", 6, 203),
    makeCard("tide", 4, 204), makeCard("moon", 5, 205), makeCard("ember", 2, 206),
    makeCard("leaf", 8, 207),
  ];
  state.selected = new Set([101, 102, 103]);
  state.stats = { damageDealt: 19, combosPlayed: 3, bestCombo: "SUIT FLUSH!", cardsPlayed: 9 };
  pushLog(state, "Vesper burned you for 6 — ward soaked 3.", "foe");
  pushLog(state, "Your Pair struck for 8. Vesper wards up…", "you");
  if (kind === "win") {
    state.phase = "victory"; state.foe.life = 0; state.you.life = 17;
    state.stats.damageDealt = 34; state.stats.combosPlayed = 6; state.stats.bestCombo = "TIDAL RUN!";
    state.round = 7;
  }
  if (kind === "loss") {
    state.phase = "defeat"; state.you.life = 0; state.foe.life = 11;
    state.stats.damageDealt = 23; state.round = 8;
  }
  if (kind === "title") state.phase = "title";
  return state;
}
