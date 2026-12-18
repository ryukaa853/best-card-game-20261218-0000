// Tidebound Ledger — entry point. Wires the table, input (mouse + keyboard),
// turn flow, Vesper's telegraphed plays, and deterministic screenshot states.
import { newDuel, shotDuel, drawCards, energyForRound, applyDamage, pushLog, MAX_LIFE } from "./game-state.js";
import { resolvePlay, describePlay } from "./combo-rules.js";
import { telegraphIntent } from "./ai-opponent.js";
import { renderTable, selectedCards } from "./render-table.js";
import { sounds } from "./sound-effects.js";
import { floatNumber, shakeElement, glowElement, victoryConfetti, flashPlayedCards } from "./card-animations.js";

const root = document.getElementById("table-root");
const params = new URLSearchParams(location.search);
const seed = Number(params.get("seed") || 20261218);
const shot = params.get("shot");

let state = shot ? shotDuel(shot) : newDuel(seed);
if (state.phase === "player") state.intent = telegraphIntent(state);
if (shot === "table") {
  // Keep the hand-picked readable intent for the cover shot.
  state.intent = {
    icon: "⚔", text: "Vesper will strike for 8",
    hint: "Counter: play Leaf ward or finish her first", choice: null,
  };
}

function render() {
  renderTable(root, state);
  bindControls();
}

function bindControls() {
  const on = (id, fn) => { const el = document.getElementById(id); if (el) el.addEventListener("click", fn); };
  on("start-btn", startDuel);
  on("restart-btn", restartDuel);
  on("restart-small-btn", restartDuel);
  on("play-btn", playSelected);
  on("end-btn", endTurn);
  on("help-btn", () => { state.showHelp = true; render(); });
  on("help-close-btn", () => { state.showHelp = false; render(); });
  root.querySelectorAll(".player-card").forEach((el) => {
    el.addEventListener("click", () => toggleCard(Number(el.dataset.cardId)));
  });
}

function startDuel() {
  state.phase = "player";
  state.intent = telegraphIntent(state);
  sounds.deal();
  pushLog(state, "The ledger opens. Pick up to 3 cards!", "you");
  render();
}

function restartDuel() {
  state = newDuel(seed + state.round * 7919 + state.stats.cardsPlayed);
  state.phase = "player";
  state.intent = telegraphIntent(state);
  sounds.deal();
  render();
}

function toggleCard(id) {
  if (state.phase !== "player" || state.busy) return;
  if (state.selected.has(id)) { state.selected.delete(id); sounds.deselect(); }
  else if (state.selected.size < 3) { state.selected.add(id); sounds.select(); }
  render();
}

async function playSelected() {
  const cards = selectedCards(state);
  if (!cards.length || state.busy || state.phase !== "player") return;
  const play = resolvePlay(cards);
  if (play.cost > state.you.energy) return;
  state.busy = true;
  const els = cards.map((c) => root.querySelector(`[data-card-id="${c.id}"]`)).filter(Boolean);
  sounds.playCombo(play.combo.bonus >= 5);
  await flashPlayedCards(els);
  state.you.energy -= play.cost;
  state.you.hand = state.you.hand.filter((c) => !state.selected.has(c.id));
  state.discard.push(...cards);
  state.selected.clear();
  const hit = applyDamage(state, state.foe, play.damage);
  state.stats.damageDealt += hit.through;
  state.stats.cardsPlayed += cards.length;
  if (play.combo.bonus > 0) {
    state.stats.combosPlayed++;
    if (play.combo.bonus >= 5) state.stats.bestCombo = play.combo.name;
  }
  if (play.mend || play.drain) {
    state.you.life = Math.min(MAX_LIFE, state.you.life + Math.min(6, play.mend + Math.floor(play.drain / 2)));
  }
  state.you.ward += play.ward;
  if (play.draw) drawCards(state, state.you, play.draw);
  pushLog(state, `You played ${play.combo.name} — ${describePlay(play)}.`, "you");
  state.busy = false;
  render();
  if (hit.through) {
    floatNumber(document.getElementById("duellist-foe"), `-${hit.through} ♥`, "#ff8fa3");
    shakeElement(document.getElementById("duellist-foe"));
    sounds.hit();
  }
  if (play.mend) { glowElement(document.getElementById("duellist-you")); sounds.mend(); }
  checkEnd();
}

async function endTurn() {
  if (state.busy || state.phase !== "player") return;
  state.busy = true;
  state.selected.clear();
  render();
  await new Promise((r) => setTimeout(r, 650));
  // Vesper really plays the hand her intent telegraphed (recomputed if the
  // board changed under her, e.g. she is nearly dead and switches to mend).
  const intent = telegraphIntent(state);
  const choice = intent.choice;
  if (choice && choice.cards.length) {
    const { cards, play } = choice;
    const els = cards.map((c) => root.querySelector(`[data-card-id="${c.id}"]`)).filter(Boolean);
    sounds.playCombo(play.combo.bonus >= 5);
    await flashPlayedCards(els);
    state.foe.hand = state.foe.hand.filter((c) => !cards.includes(c));
    state.discard.push(...cards);
    const hit = applyDamage(state, state.you, play.damage);
    if (play.mend || play.drain) {
      state.foe.life = Math.min(MAX_LIFE, state.foe.life + Math.min(6, play.mend + Math.floor(play.drain / 2)));
    }
    state.foe.ward += play.ward;
    if (play.draw) drawCards(state, state.foe, play.draw);
    pushLog(state, `Vesper played ${play.combo.name} — ${describePlay(play)}.`, "foe");
    render();
    if (hit.through) {
      floatNumber(document.getElementById("duellist-you"), `-${hit.through} ♥`, "#ff8fa3");
      shakeElement(document.getElementById("duellist-you"));
      sounds.hit();
    }
    if (play.mend) sounds.mend();
  } else {
    pushLog(state, "Vesper waits, watching the tide.", "foe");
  }
  if (checkEnd()) { state.busy = false; return; }
  state.round++;
  state.you.energy = energyForRound(state.round);
  state.foe.energy = energyForRound(state.round);
  drawCards(state, state.you, Math.max(0, 7 - state.you.hand.length));
  drawCards(state, state.foe, Math.max(0, 7 - state.foe.hand.length));
  state.intent = telegraphIntent(state);
  state.busy = false;
  sounds.deal();
  render();
}

function checkEnd() {
  if (state.foe.life <= 0) {
    state.phase = "victory";
    render();
    sounds.victory();
    victoryConfetti();
    return true;
  }
  if (state.you.life <= 0) {
    state.phase = "defeat";
    render();
    sounds.defeat();
    return true;
  }
  return false;
}

document.addEventListener("keydown", (event) => {
  if (event.key >= "1" && event.key <= "9") {
    const card = state.you.hand[Number(event.key) - 1];
    if (card) toggleCard(card.id);
  } else if (event.key === "Enter") {
    if (state.phase === "title") startDuel();
    else if (state.phase === "victory" || state.phase === "defeat") restartDuel();
    else playSelected();
  } else if (event.key === " ") {
    event.preventDefault();
    endTurn();
  } else if (event.key.toLowerCase() === "h") {
    state.showHelp = !state.showHelp;
    render();
  } else if (event.key.toLowerCase() === "r") {
    restartDuel();
  }
});

render();
if (state.phase === "victory") victoryConfetti();
window.__tidebound = { getState: () => state };
