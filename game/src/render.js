// Bell of Embers — DOM rendering for every screen: title, map, battle, reward, rest, shop, event.
import { CARDS, RELICS, cardDef, cardText } from "./data.js";
import { intentText, openNodes } from "./engine.js";

const el = (tag, cls, html) => {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (html !== undefined) n.innerHTML = html;
  return n;
};

export function cardEl(id, up = false, opts = {}) {
  const def = cardDef(id, up);
  const card = el("div", `card rarity-${def.rarity}${up ? " upgraded" : ""}${opts.cls ? " " + opts.cls : ""}`);
  card.dataset.uid = opts.uid ?? "";
  card.innerHTML = `
    <div class="cost">${def.cost}</div>
    ${opts.keyHint ? `<div class="key-hint">${opts.keyHint}</div>` : ""}
    <div class="cname">${def.name}${up ? "+" : ""}</div>
    <div class="cart">${def.art}</div>
    <div class="ctype">${def.type} · ${def.rarity}</div>
    <div class="ctext">${cardText(def)}</div>`;
  if (opts.onClick) card.addEventListener("click", opts.onClick);
  return card;
}

export function topbar(G, actions) {
  const bar = el("div"); bar.id = "topbar";
  const p = G.player;
  bar.innerHTML = `
    <span class="brand">🔔 Bell of Embers</span>
    <span class="stat">❤️ <b>${p.hp}</b>/${p.maxHp}</span>
    <span class="stat">🪙 <b>${p.gold}</b></span>
    <span class="stat">🏯 Floor <b>${G.floor}</b>/9</span>
    <span class="spacer"></span>`;
  const relics = el("div"); relics.id = "relics";
  for (const id of p.relics) {
    const chip = el("div", "relic-chip", RELICS[id].art);
    chip.title = `${RELICS[id].name} — ${RELICS[id].text}`;
    relics.appendChild(chip);
  }
  bar.appendChild(relics);
  const deckBtn = el("button", "pile-btn", `🂠 Deck (${p.deck.length})`);
  deckBtn.addEventListener("click", () => actions.showDeck());
  bar.appendChild(deckBtn);
  return bar;
}

export function titleScreen(actions) {
  const s = el("div", "screen");
  s.innerHTML = `
    <div class="bell-mark">🔔</div>
    <h1 class="title">BELL OF<br>EMBERS</h1>
    <p class="subtitle">The tower is burning and its great bell still tolls. Climb nine floors of
    cinder and choir, build your deck from the ashes, and silence the Choir of Cinders.</p>`;
  const btn = el("button", "big-btn", "⚔️ Begin the Climb");
  btn.addEventListener("click", actions.newRun);
  s.appendChild(btn);
  const how = el("div", "howto", `
    <div><b>🗺️ Choose your road</b>Branching rooms: battles, elites, rests, shops and strange events.</div>
    <div><b>🂠 Build your deck</b>Win cards after every fight. Every run draws a different hand.</div>
    <div><b>👁️ Read their intents</b>Enemies telegraph their next move. Block the blow or end them first.</div>`);
  s.appendChild(how);
  return s;
}

const NODE_ICON = { battle: "⚔️", elite: "💀", rest: "🔥", shop: "🪙", event: "❓", boss: "👹" };
const NODE_NAME = { battle: "Battle", elite: "Elite", rest: "Rest site", shop: "Shop", event: "Event", boss: "The Choir of Cinders" };

export function mapScreen(G, actions) {
  const wrap = el("div"); wrap.id = "map-wrap";
  wrap.appendChild(el("div", "", "")).id = "map-title";
  wrap.querySelector("#map-title").textContent = "The Burning Tower";
  const sub = el("div", "", G.pos ? "Choose the next room. The bell tolls above you." : "Choose where your climb begins.");
  sub.id = "map-sub";
  wrap.appendChild(sub);
  const board = el("div"); board.id = "map-board";
  const rows = G.map.rows, R = rows.length;
  const yOf = (r) => 96 - (r / (R - 1)) * 92;
  let paths = "";
  for (const row of rows) for (const n of row) {
    for (const c of n.next) {
      const t = rows[n.row + 1][c];
      const walked = n.done && G.pos && G.pos.row >= n.row + 1;
      paths += `<line x1="${n.x * 100}" y1="${yOf(n.row)}" x2="${t.x * 100}" y2="${yOf(t.row)}"
        stroke="${walked ? "#e0a83c" : "#57406b"}" stroke-width="${walked ? 0.55 : 0.35}" stroke-dasharray="1.6 1.1"/>`;
    }
  }
  board.innerHTML = `<svg viewBox="0 0 100 100" preserveAspectRatio="none">${paths}</svg>`;
  const open = new Set(openNodes(G).map((n) => `${n.row}:${n.col}`));
  for (const row of rows) for (const n of row) {
    const isHere = G.pos && G.pos.row === n.row && G.pos.col === n.col;
    const isOpen = open.has(`${n.row}:${n.col}`);
    const node = el("div",
      `map-node${n.type === "boss" ? " boss" : ""}${n.done ? " done" : ""}${isHere ? " here" : ""}${isOpen ? " open" : ""}`,
      isHere ? "🧝" : NODE_ICON[n.type]);
    node.style.left = `${n.x * 100}%`;
    node.style.top = `${yOf(n.row)}%`;
    node.title = NODE_NAME[n.type];
    if (isOpen) node.addEventListener("click", () => actions.enterNode(n));
    board.appendChild(node);
  }
  wrap.appendChild(board);
  wrap.appendChild(el("div", "map-legend",
    "<span>⚔️ Battle</span><span>💀 Elite (relic!)</span><span>🔥 Rest</span><span>🪙 Shop</span><span>❓ Event</span><span>👹 Boss</span>"));
  return wrap;
}

function statusChips(list) {
  const box = el("div", "statuses");
  for (const [text, cls] of list) box.appendChild(el("span", `status-chip ${cls}`, text));
  return box;
}

export function battleScreen(G, ui, actions) {
  const B = G.battle, p = G.player;
  const root = el("div"); root.id = "battle";
  const arena = el("div"); arena.id = "arena";

  const hero = el("div", "fighter"); hero.id = "fighter-player";
  hero.innerHTML = `<div class="name">The Bellkeeper</div><div class="sprite">🧝</div>`;
  if (B.pBlock > 0) hero.appendChild(el("div", "block-badge", `🛡️${B.pBlock}`));
  const php = el("div", "hpbar player",
    `<div class="fill" style="width:${(p.hp / p.maxHp) * 100}%"></div><div class="hptext">${p.hp} / ${p.maxHp}</div>`);
  hero.appendChild(php);
  const pStats = [];
  if (B.pStr) pStats.push([`💪 Strength ${B.pStr}`, "good"]);
  if (B.pVuln) pStats.push([`Vulnerable ${B.pVuln}`, "bad"]);
  if (B.pWeak) pStats.push([`Weak ${B.pWeak}`, "bad"]);
  if (B.pPoison) pStats.push([`☠️ Poison ${B.pPoison}`, "bad"]);
  for (const pow of B.powers) pStats.push([`✦ Power`, "good"]);
  hero.appendChild(statusChips(pStats));
  arena.appendChild(hero);

  const enemies = el("div"); enemies.id = "enemies";
  for (const e of B.enemies) {
    const f = el("div", `fighter enemy${e.boss ? " boss" : ""}${e.hp <= 0 ? " dead" : ""}${ui.targeting && e.hp > 0 ? " targetable" : ""}`);
    f.id = `fighter-${e.uid}`;
    const intentCls = e.intent?.kind === "attack" ? "" : e.intent?.kind === "buff" ? " buff" : " calm";
    f.innerHTML = `
      <div class="intent${intentCls}">${e.hp > 0 ? intentText(e) : ""}</div>
      <div class="sprite">${e.art}</div>
      <div class="name">${e.name}${e.elite ? " 💀" : ""}</div>`;
    if (e.block > 0) f.appendChild(el("div", "block-badge", `🛡️${e.block}`));
    f.appendChild(el("div", "hpbar",
      `<div class="fill" style="width:${(e.hp / e.maxHp) * 100}%"></div><div class="hptext">${e.hp} / ${e.maxHp}</div>`));
    const stats = [];
    if (e.str) stats.push([`💪 ${e.str}`, "bad"]);
    if (e.vuln) stats.push([`Vulnerable ${e.vuln}`, "good"]);
    if (e.weak) stats.push([`Weak ${e.weak}`, "good"]);
    if (e.poison) stats.push([`☠️ ${e.poison}`, "good"]);
    f.appendChild(statusChips(stats));
    if (ui.targeting && e.hp > 0) f.addEventListener("click", () => actions.pickTarget(e.uid));
    enemies.appendChild(f);
  }
  arena.appendChild(enemies);
  root.appendChild(arena);

  const banner = el("div", "", ""); banner.id = "turn-banner";
  root.appendChild(banner);

  const zone = el("div"); zone.id = "hand-zone";
  const orb = el("div", "", `<span class="num">${B.energy}/${B.maxEnergy}</span><span class="lbl">Energy</span>`);
  orb.id = "energy-orb";
  zone.appendChild(orb);

  const piles = el("div"); piles.id = "piles";
  const drawPile = el("div", "pile", `<span>Draw<b>${B.draw.length}</b></span>`);
  drawPile.title = "Draw pile";
  piles.appendChild(drawPile);
  zone.appendChild(piles);
  const pilesR = el("div"); pilesR.id = "piles-right";
  const discardPile = el("div", "pile", `<span>Discard<b>${B.discard.length}</b></span>`);
  discardPile.addEventListener("click", () => actions.showPile("Discard pile", B.discard));
  const exhaustPile = el("div", "pile", `<span>Exhaust<b>${B.exhaustPile.length}</b></span>`);
  exhaustPile.addEventListener("click", () => actions.showPile("Exhausted", B.exhaustPile));
  pilesR.append(discardPile, exhaustPile);
  zone.appendChild(pilesR);

  const hand = el("div"); hand.id = "hand";
  B.hand.forEach((inst, i) => {
    const def = cardDef(inst.id, inst.up);
    const card = cardEl(inst.id, inst.up, {
      uid: inst.uid, keyHint: i + 1,
      cls: `${def.cost > B.energy ? "unplayable" : ""}${ui.selected === i ? " selected" : ""}`,
      onClick: () => actions.clickCard(i),
    });
    const mid = (B.hand.length - 1) / 2;
    card.style.transform = `rotate(${(i - mid) * 3.2}deg) translateY(${Math.abs(i - mid) * 7}px)`;
    hand.appendChild(card);
  });
  zone.appendChild(hand);

  const endBtn = el("button", "", ui.targeting ? "🎯 Choose a target…" : "End Turn ⏎");
  endBtn.id = "end-turn";
  endBtn.disabled = ui.busy || !!B.over;
  endBtn.addEventListener("click", actions.endTurn);
  zone.appendChild(endBtn);
  root.appendChild(zone);
  return root;
}

export function rewardScreen(G, actions) {
  const r = G.reward;
  const s = el("div", "screen");
  const panel = el("div", "panel");
  panel.innerHTML = `
    <h2>${r.kind === "boss" ? "The Choir Falls Silent" : r.kind === "elite" ? "Elite Vanquished!" : "Victory!"}</h2>
    <p>You claim <b style="color:var(--brass)">🪙 ${r.gold} gold</b>${r.relic ? ` and the relic <b style="color:var(--ember-hot)">${RELICS[r.relic].art} ${RELICS[r.relic].name}</b> — ${RELICS[r.relic].text}` : ""}.
    <br>Choose a card for your deck, or skip.</p>`;
  const row = el("div", "reward-cards");
  for (const id of r.choices) row.appendChild(cardEl(id, false, { onClick: () => actions.takeCard(id) }));
  panel.appendChild(row);
  const skip = el("button", "ghost-btn", "Skip card");
  skip.addEventListener("click", () => actions.takeCard(null));
  panel.appendChild(skip);
  s.appendChild(panel);
  return s;
}

export function restScreen(G, actions) {
  const s = el("div", "screen");
  const panel = el("div", "panel");
  const healAmt = Math.round(G.player.maxHp * 0.3);
  panel.innerHTML = `<h2>🔥 Rest Site</h2>
    <p>A brazier still burns in a sheltered alcove. The tolling sounds farther away here.</p>`;
  const choices = el("div", "choices");
  const rest = el("button", "choice",
    `<span class="icon">😴</span><b>Rest</b><span>Heal ${healAmt} HP (30% of max).</span>`);
  rest.addEventListener("click", actions.restHeal);
  const smith = el("button", "choice",
    `<span class="icon">⚒️</span><b>Smith</b><span>Upgrade a card in your deck.</span>`);
  smith.addEventListener("click", actions.restSmith);
  choices.append(rest, smith);
  panel.appendChild(choices);
  s.appendChild(panel);
  return s;
}

export function shopScreen(G, actions) {
  const shop = G.shop;
  const s = el("div", "screen");
  const panel = el("div", "panel");
  panel.innerHTML = `<h2>🪙 The Ash Merchant</h2>
    <p>“Everything must go,” she grins, “the tower included.” You have <b style="color:var(--brass)">🪙 ${G.player.gold}</b>.</p>`;
  const row = el("div", "shop-row");
  shop.cards.forEach((item, i) => {
    const box = el("div", `shop-item${item.sold ? " sold" : ""}`);
    box.appendChild(cardEl(item.id, false, { onClick: () => actions.buyCard(i) }));
    box.appendChild(el("div", `price-tag${G.player.gold < item.price ? " cant" : ""}`, item.sold ? "SOLD" : `🪙 ${item.price}`));
    row.appendChild(box);
  });
  if (shop.relic) {
    const box = el("div", `shop-item${shop.relic.sold ? " sold" : ""}`);
    const relicCard = el("div", "card rarity-rare");
    relicCard.innerHTML = `<div class="cname">${RELICS[shop.relic.id].name}</div>
      <div class="cart">${RELICS[shop.relic.id].art}</div>
      <div class="ctype">relic</div><div class="ctext">${RELICS[shop.relic.id].text}</div>`;
    relicCard.addEventListener("click", actions.buyRelic);
    box.appendChild(relicCard);
    box.appendChild(el("div", `price-tag${G.player.gold < shop.relic.price ? " cant" : ""}`,
      shop.relic.sold ? "SOLD" : `🪙 ${shop.relic.price}`));
    row.appendChild(box);
  }
  panel.appendChild(row);
  const choices = el("div", "choices");
  const remove = el("button", "choice",
    `<span class="icon">✂️</span><b>Card Removal</b><span>Remove a card from your deck for 🪙 ${shop.removePrice}.</span>`);
  remove.disabled = shop.removeUsed || G.player.gold < shop.removePrice;
  remove.addEventListener("click", actions.shopRemove);
  const leave = el("button", "choice", `<span class="icon">🚪</span><b>Leave</b><span>Back to the climb.</span>`);
  leave.addEventListener("click", actions.leaveShop);
  choices.append(remove, leave);
  panel.appendChild(choices);
  s.appendChild(panel);
  return s;
}

export function eventScreen(G, actions) {
  const ev = G.event;
  const s = el("div", "screen");
  const panel = el("div", "panel");
  panel.innerHTML = `<div style="font-size:56px">${ev.art}</div><h2>${ev.title}</h2><p>${ev.text}</p>`;
  const choices = el("div", "choices");
  ev.choices.forEach((choice, i) => {
    const btn = el("button", "choice", `<b>${choice.label}</b><span>${choice.detail}</span>`);
    btn.addEventListener("click", () => actions.eventChoice(i));
    choices.appendChild(btn);
  });
  panel.appendChild(choices);
  s.appendChild(panel);
  return s;
}

export function endScreen(G, won, actions) {
  const s = el("div", "screen");
  const panel = el("div", "panel");
  panel.innerHTML = won
    ? `<div style="font-size:64px">🏆</div><h2>Dawn Over the Tower</h2>
       <p>The Choir of Cinders is silent. You ring the great bell one last time,
       and somewhere below, the city wakes to a sky without smoke.</p>`
    : `<div style="font-size:64px">💀</div><h2>The Bell Tolls for You</h2>
       <p>Your deck scatters like ash on the stair. The tower keeps its bell,
       and waits for the next keeper.</p>`;
  panel.appendChild(el("div", "end-stats", `
    <div><b>${G.floor}</b><span>Floor reached</span></div>
    <div><b>${G.stats.kills}</b><span>Enemies slain</span></div>
    <div><b>${G.player.deck.length}</b><span>Cards in deck</span></div>
    <div><b>${G.stats.cardsPlayed}</b><span>Cards played</span></div>`));
  const btn = el("button", "big-btn", "🔔 Climb Again");
  btn.addEventListener("click", actions.newRun);
  panel.appendChild(btn);
  s.appendChild(panel);
  return s;
}

export function overlayList(title, cards, actions, pickable = false) {
  const overlay = el("div"); overlay.id = "overlay";
  const panel = el("div", "panel");
  panel.innerHTML = `<h2>${title}</h2>`;
  const grid = el("div", "deck-grid");
  const sorted = [...cards].sort((a, b) => CARDS[a.id].name.localeCompare(CARDS[b.id].name));
  for (const inst of sorted) {
    grid.appendChild(cardEl(inst.id, inst.up, {
      cls: pickable ? "pickable" : "",
      onClick: pickable ? () => actions.pickDeckCard(inst.uid) : null,
    }));
  }
  if (!sorted.length) grid.appendChild(el("p", "", "Empty."));
  panel.appendChild(grid);
  if (!pickable) {
    const close = el("button", "ghost-btn", "Close");
    close.addEventListener("click", actions.closeOverlay);
    panel.appendChild(close);
  }
  overlay.appendChild(panel);
  if (!pickable) overlay.addEventListener("click", (e) => { if (e.target === overlay) actions.closeOverlay(); });
  return overlay;
}
