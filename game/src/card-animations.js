// Feel: floating damage numbers, screen shake, heal glow, victory confetti.
export function floatNumber(anchorEl, text, colour) {
  if (!anchorEl) return;
  const rect = anchorEl.getBoundingClientRect();
  const el = document.createElement("div");
  el.className = "float-num";
  el.textContent = text;
  el.style.left = `${rect.left + rect.width / 2 - 30}px`;
  el.style.top = `${rect.top - 6}px`;
  el.style.color = colour;
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 1200);
}

export function shakeElement(el) {
  if (!el) return;
  el.classList.remove("shake");
  void el.offsetWidth;
  el.classList.add("shake");
}

export function glowElement(el) {
  if (!el) return;
  el.classList.remove("heal-glow");
  void el.offsetWidth;
  el.classList.add("heal-glow");
}

export function victoryConfetti() {
  const colours = ["#38b6e8", "#ff7a33", "#4ed07a", "#b07fe8", "#e8b64c"];
  const glyphs = ["≈", "▲", "◆", "☾", "✦"];
  for (let i = 0; i < 70; i++) {
    const bit = document.createElement("div");
    bit.className = "confetti-bit";
    bit.textContent = glyphs[i % glyphs.length];
    bit.style.left = `${(i * 37) % 100}vw`;
    bit.style.color = colours[i % colours.length];
    bit.style.fontSize = `${16 + (i % 5) * 7}px`;
    bit.style.animationDuration = `${2.2 + (i % 7) * 0.35}s`;
    bit.style.animationDelay = `${(i % 11) * 0.12}s`;
    document.body.appendChild(bit);
    setTimeout(() => bit.remove(), 5200);
  }
}

export function flashPlayedCards(cardEls) {
  for (const el of cardEls) el.classList.add("played-flash");
  return new Promise((resolve) => setTimeout(resolve, 560));
}
