// Vesper, the Moonbroker: a readable opponent. Her intent is telegraphed
// before your turn so you can counter it — ward against a burn, race a mend,
// or drain before she strikes. She then really plays those cards.
import { resolvePlay } from "./combo-rules.js";

function allSelections(hand) {
  const out = [];
  for (let i = 0; i < hand.length; i++) out.push([hand[i]]);
  for (let i = 0; i < hand.length; i++)
    for (let j = i + 1; j < hand.length; j++) out.push([hand[i], hand[j]]);
  for (let i = 0; i < hand.length; i++)
    for (let j = i + 1; j < hand.length; j++)
      for (let k = j + 1; k < hand.length; k++) out.push([hand[i], hand[j], hand[k]]);
  return out;
}

export function chooseFoePlay(state) {
  const foe = state.foe;
  let best = null;
  for (const cards of allSelections(foe.hand)) {
    const play = resolvePlay(cards);
    if (play.cost > foe.energy) continue;
    let score = play.damage * 1.15 + play.ward * 0.55 + play.draw * 1.6;
    if (foe.life <= 14) score += play.mend * 1.5 + play.drain * 0.8;
    else score += play.mend * 0.45;
    if (play.damage >= state.you.life + state.you.ward) score += 100; // lethal
    if (play.combo.kind !== "loose" && play.combo.kind !== "single") score += 2.5;
    if (!best || score > best.score) best = { cards, play, score };
  }
  return best;
}

export function telegraphIntent(state) {
  const choice = chooseFoePlay(state);
  if (!choice) return { icon: "☾", text: "Vesper waits", hint: "No play — press your advantage", choice: null };
  const { play } = choice;
  if (play.damage >= 9)
    return { icon: "⚔", text: `Vesper will strike for ${play.damage}`, hint: "Counter: play Leaf ward or finish her first", choice };
  if (play.mend >= 5)
    return { icon: "✚", text: `Vesper will mend ${play.mend}`, hint: "Counter: burst damage now, before she heals", choice };
  if (play.ward >= 5)
    return { icon: "⛨", text: `Vesper will ward ${play.ward}`, hint: "Counter: drain and draw — save your burn", choice };
  return { icon: "☾", text: `Vesper plots ${play.combo.name.toLowerCase()} · ${play.damage} dmg`, hint: "A light turn — build your own combo", choice };
}
