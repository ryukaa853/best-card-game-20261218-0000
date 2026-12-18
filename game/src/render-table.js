// Rendering the whole table: score strip, both duellists, both hands face-up
// (Vesper's hand is readable so her intent can be countered), the combo
// preview, and the title / victory / defeat overlays.
import { SUITS, cardEffectText } from "./deck-and-suits.js";
import { resolvePlay, describePlay } from "./combo-rules.js";
import { MAX_LIFE } from "./game-state.js";

function esc(text) {
  return String(text).replace(/&/g, "&amp;").replace(/</g, "&lt;");
}

export function cardHtml(card, side, index, state) {
  const suit = SUITS[card.suit];
  const selected = side === "you" && state.selected.has(card.id);
  const spent = [...state.selected].reduce((sum, id) => {
    const found = state.you.hand.find((c) => c.id === id);
    return sum + (found ? found.cost : 0);
  }, 0);
  const unaffordable = side === "you" && !selected && spent + card.cost > state.you.energy;
  const classes = ["card", `suit-${card.suit}`, side === "you" ? "player-card" : "foe-card",
    selected ? "selected" : "", unaffordable ? "unaffordable" : ""].join(" ");
  return `<div class="${classes}" data-card-id="${card.id}" data-side="${side}" style="animation-delay:${index * 55}ms"
      role="button" aria-label="${esc(card.name)} value ${card.value} cost ${card.cost}">
    <div class="cost-orb" title="Energy cost">${card.cost}</div>
    <div class="card-top"><span class="value">${card.value}</span><span class="suit-glyph">${suit.glyph}</span></div>
    <div class="suit-name">${suit.name}</div>
    <div class="card-art">${suit.glyph}</div>
    <div class="card-name">${esc(card.name)}</div>
    <div class="card-effect">${esc(cardEffectText(card))}</div>
    ${side === "you" ? `<span class="key-hint">${index + 1}</span>` : ""}
  </div>`;
}

function duellistHtml(who, side, extraHtml) {
  const pct = Math.max(0, Math.round((who.life / MAX_LIFE) * 100));
  return `<div class="duellist" id="duellist-${side}">
    <div class="portrait ${side}">${side === "foe" ? "☾" : "≈"}</div>
    <div>
      <div class="duellist-name">${esc(who.name)}</div>
      <div class="life-bar"><div class="life-fill ${side}" style="width:${pct}%"></div>
        <div class="life-text">♥ ${who.life} / ${MAX_LIFE} LIFE</div></div>
    </div>
    <span class="shield-chip">⛨ Ward ${who.ward}</span>
    ${extraHtml}
  </div>`;
}

export function selectedCards(state) {
  return state.you.hand.filter((c) => state.selected.has(c.id));
}

function arenaHtml(state) {
  const cards = selectedCards(state);
  const play = resolvePlay(cards);
  const over = play.cost > state.you.energy;
  const hint = cards.length === 0
    ? "Click cards (or keys 1–7) · Pair, Trio, Run &amp; Flush multiply · Enter plays, Space ends turn"
    : `Cost ${play.cost} of ${state.you.energy} energy${over ? " — too much!" : ""} · Enter to play`;
  return `<div id="arena">
    <div id="combo-preview">
      <div id="combo-name">${esc(play.combo.name)}</div>
      <div id="combo-detail">${cards.length ? esc(describePlay(play)) : "≈ Tide draws · ▲ Ember burns · ◆ Leaf mends · ☾ Moon drains"}</div>
      <div id="combo-hint">${hint}</div>
    </div>
    <div id="action-buttons">
      <button class="big-btn" id="play-btn" ${cards.length && !over && !state.busy ? "" : "disabled"}>▶ Play ${cards.length || ""} card${cards.length === 1 ? "" : "s"}</button>
      <button class="big-btn end-turn" id="end-btn" ${state.busy ? "disabled" : ""}>End turn ⏭</button>
    </div>
    <div id="duel-log">${state.log.map((l) => `<div class="log-${l.side}">${esc(l.text)}</div>`).join("") || "<div>The ledger is open. Your move.</div>"}</div>
  </div>`;
}

function overlayHtml(state) {
  if (state.phase === "title") {
    const fan = [
      { suit: "tide", value: 7, cost: 3, name: "Tide Breaker", id: 901, glyph: "≈" },
      { suit: "ember", value: 9, cost: 3, name: "Ember Pyre", id: 902, glyph: "▲" },
      { suit: "leaf", value: 6, cost: 2, name: "Leaf Canopy", id: 903, glyph: "◆" },
      { suit: "moon", value: 8, cost: 3, name: "Moon Umbra", id: 904, glyph: "☾" },
    ];
    return `<div class="overlay" id="title-overlay"><div class="overlay-card">
      <h1>TIDEBOUND LEDGER</h1>
      <h2>A COMBO CARD DUEL · YOU vs VESPER, MOONBROKER</h2>
      <div class="title-fan">${fan.map((c, i) => cardHtml(c, "foe", i, state)).join("")}</div>
      <div class="how-to">
        <div><b>1 · Pick up to 3 cards</b>Pair, Trio, Run and Suit Flush multiply your play. Energy refills each round.</div>
        <div><b>2 · Read her intent</b>Vesper telegraphs her strike, mend or ward — counter it before she plays.</div>
        <div><b>3 · Empty her 30 life</b>≈ Tide draws · ▲ Ember burns · ◆ Leaf mends · ☾ Moon drains.</div>
      </div>
      <button class="big-btn start-btn" id="start-btn">▶ Start the duel</button>
      <div style="margin-top:10px;color:var(--muted)">Mouse or keys 1–7 · Enter plays · Space ends turn · H help</div>
    </div></div>`;
  }
  if (state.phase === "victory" || state.phase === "defeat") {
    const won = state.phase === "victory";
    return `<div class="overlay" id="end-overlay"><div class="overlay-card">
      <h1>${won ? "✦ VICTORY ✦" : "☾ DEFEAT ☾"}</h1>
      <h2>${won ? "VESPER'S LEDGER IS SETTLED — THE TIDE IS YOURS" : "VESPER COLLECTS. THE MOON KEEPS YOUR NAME."}</h2>
      <div class="end-stats">
        Rounds <b>${state.round}</b> · Damage dealt <b>${state.stats.damageDealt}</b> ·
        Combos <b>${state.stats.combosPlayed}</b><br>
        Best combo <b>${esc(state.stats.bestCombo)}</b> · Your life <b>♥ ${state.you.life}</b> · Vesper <b>♥ ${state.foe.life}</b>
      </div>
      <button class="big-btn start-btn" id="restart-btn">↻ Duel again</button>
    </div></div>`;
  }
  return "";
}

export function renderTable(root, state) {
  const intent = state.intent
    ? `<span class="intent-chip" id="intent-chip">${state.intent.icon} ${esc(state.intent.text)}<small>${esc(state.intent.hint)}</small></span>`
    : "";
  root.innerHTML = `
    <div id="score-strip">
      <span id="game-title-small">≈ TIDEBOUND LEDGER ☾</span>
      <span class="score-chip">Round <b>${state.round}</b></span>
      <span class="score-chip">Score · damage <b>${state.stats.damageDealt}</b></span>
      <span class="score-chip">Combos <b>${state.stats.combosPlayed}</b></span>
      <span class="score-chip">Deck <b>${state.deck.length}</b></span>
      <span class="spacer"></span>
      <button class="small-btn" id="help-btn">? Rules (H)</button>
      <button class="small-btn" id="restart-small-btn">↻ Restart</button>
    </div>
    ${duellistHtml(state.foe, "foe", intent)}
    <div class="hand-row" id="foe-hand">${state.foe.hand.map((c, i) => cardHtml(c, "foe", i, state)).join("")}</div>
    ${arenaHtml(state)}
    ${duellistHtml(state.you, "you", `<span class="energy-chip">⚡ Energy <b>${state.you.energy}</b></span>`)}
    <div class="hand-row" id="your-hand">${state.you.hand.map((c, i) => cardHtml(c, "you", i, state)).join("")}</div>
    ${state.showHelp ? `<div class="overlay" id="help-overlay"><div class="overlay-card">
      <h2 style="color:var(--brass);font-size:40px">HOW THE LEDGER WORKS</h2>
      <div class="how-to" style="flex-wrap:wrap">
        <div><b>Combos</b>Pair ×1.2 · Run ×1.3 · Flush ×1.4 · Trio ×1.45 · Tidal Run ×1.55, plus bonus damage.</div>
        <div><b>Suits</b>≈ Tide hits &amp; draws · ▲ Ember burns hard · ◆ Leaf mends &amp; wards · ☾ Moon drains life to you.</div>
        <div><b>Ward</b>⛨ Ward soaks damage before life. Vesper's intent chip tells you what to counter.</div>
        <div><b>Keys</b>1–7 select · Enter play · Space end turn · H rules · R restart.</div>
      </div>
      <button class="big-btn" id="help-close-btn">Back to the duel</button></div></div>` : ""}
    ${overlayHtml(state)}`;
}
