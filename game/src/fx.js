// Bell of Embers — ambience and juice: drifting embers behind the game, floating combat numbers.
export function startEmbers(canvas) {
  const ctx = canvas.getContext("2d");
  let w, h, parts = [];
  const resize = () => {
    w = canvas.width = innerWidth; h = canvas.height = innerHeight;
  };
  resize(); addEventListener("resize", resize);
  const spawn = () => ({
    x: Math.random() * w, y: h + 10,
    r: 1 + Math.random() * 2.6, vy: 0.25 + Math.random() * 0.8,
    sway: Math.random() * Math.PI * 2, hue: 18 + Math.random() * 26,
    life: 0, max: 420 + Math.random() * 420,
  });
  for (let i = 0; i < 70; i++) { const p = spawn(); p.y = Math.random() * h; parts.push(p); }
  (function frame() {
    ctx.clearRect(0, 0, w, h);
    for (const p of parts) {
      p.life++; p.y -= p.vy; p.sway += 0.012; p.x += Math.sin(p.sway) * 0.45;
      const fade = Math.min(1, p.life / 60) * Math.min(1, (p.max - p.life) / 90);
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fillStyle = `hsla(${p.hue}, 95%, 62%, ${0.75 * fade})`;
      ctx.shadowColor = "rgba(255,140,40,.9)"; ctx.shadowBlur = 9;
      ctx.fill(); ctx.shadowBlur = 0;
      if (p.life > p.max || p.y < -14) Object.assign(p, spawn());
    }
    requestAnimationFrame(frame);
  })();
}

export function floatText(x, y, text, color = "#ffd98a", size = 30) {
  const el = document.createElement("div");
  el.className = "float-num";
  el.textContent = text;
  el.style.left = x + "px"; el.style.top = y + "px";
  el.style.color = color; el.style.fontSize = size + "px";
  document.getElementById("fx-layer").appendChild(el);
  setTimeout(() => el.remove(), 1100);
}

export function floatOver(el, text, color, size) {
  if (!el) return;
  const r = el.getBoundingClientRect();
  floatText(r.left + r.width / 2 + (Math.random() * 36 - 18), r.top + r.height * 0.32, text, color, size);
}

export function shakeScreen() {
  const app = document.getElementById("app");
  app.classList.remove("shake-screen");
  void app.offsetWidth;
  app.classList.add("shake-screen");
}

let toastTimer = null;
export function toast(msg) {
  const el = document.getElementById("toast");
  el.textContent = msg;
  el.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove("show"), 2600);
}
