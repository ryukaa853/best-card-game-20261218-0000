// Combo rules: the same three cards can combine as a Pair, Trio, Run or
// Suit Flush, so every hand holds more than one possible play.
export function detectCombo(cards) {
  if (cards.length === 0) return { name: "Pick up to 3 cards", bonus: 0, multiplier: 1, kind: "none" };
  const values = cards.map((c) => c.value).sort((a, b) => a - b);
  const sameSuit = cards.every((c) => c.suit === cards[0].suit);
  const isRun = cards.length === 3 && values[1] === values[0] + 1 && values[2] === values[1] + 1;
  const counts = {};
  for (const v of values) counts[v] = (counts[v] || 0) + 1;
  const biggestGroup = Math.max(...Object.values(counts));
  if (cards.length === 3 && biggestGroup === 3)
    return { name: "TRIO!", bonus: 4, multiplier: 1.45, kind: "trio" };
  if (isRun && sameSuit)
    return { name: "TIDAL RUN!", bonus: 4, multiplier: 1.45, kind: "tidal-run" };
  if (isRun)
    return { name: "RUN!", bonus: 3, multiplier: 1.3, kind: "run" };
  if (cards.length === 3 && sameSuit)
    return { name: "SUIT FLUSH!", bonus: 4, multiplier: 1.4, kind: "flush" };
  if (biggestGroup === 2)
    return { name: "PAIR!", bonus: 2, multiplier: 1.2, kind: "pair" };
  if (cards.length === 1)
    return { name: "Single card", bonus: 0, multiplier: 1, kind: "single" };
  return { name: "Loose cards", bonus: 0, multiplier: 1, kind: "loose" };
}

// Resolve a played selection into damage, mending, ward and draws.
export function resolvePlay(cards) {
  const combo = detectCombo(cards);
  let damage = 0, mend = 0, ward = 0, draw = 0, drain = 0;
  for (const card of cards) {
    if (card.suit === "ember") damage += Math.ceil(card.value * 0.62);
    else if (card.suit === "tide") { damage += Math.ceil(card.value * 0.36); draw += card.value >= 7 ? 2 : 1; }
    else if (card.suit === "leaf") { mend += Math.ceil(card.value * 0.38); ward += Math.ceil(card.value * 0.42); }
    else { const d = Math.ceil(card.value * 0.46); damage += d; drain += d; }
  }
  damage = Math.round(damage * combo.multiplier) + combo.bonus;
  mend = Math.round(mend * combo.multiplier);
  ward = Math.round(ward * combo.multiplier);
  return { combo, damage, mend, ward, draw, drain, cost: cards.reduce((s, c) => s + c.cost, 0) };
}

export function describePlay(play) {
  const parts = [];
  if (play.damage) parts.push(`⚔ ${play.damage} damage`);
  if (play.mend) parts.push(`✚ mend ${play.mend}`);
  if (play.ward) parts.push(`⛨ ward ${play.ward}`);
  if (play.draw) parts.push(`✦ draw ${play.draw}`);
  if (play.drain) parts.push(`☾ drain ${play.drain}`);
  return parts.join("  ·  ") || "no effect";
}
