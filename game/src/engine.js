// Bell of Embers — the run engine: map generation, battle rules, rewards.
// Pure state transitions: every action returns a list of fx events the renderer animates.
import { CARDS, ENEMIES, ENCOUNTERS, RELICS, STARTER_DECK, cardDef } from "./data.js";
import { makeRng } from "./random.js";

let uidSeq = 1;
const uid = () => uidSeq++;
export const cardInst = (id, up = false) => ({ id, up, uid: uid() });

export function newRun(seed) {
  const rng = makeRng(seed);
  const G = {
    seed, rng, screen: "title", floor: 0,
    player: {
      hp: 72, maxHp: 72, gold: 99,
      deck: STARTER_DECK.map((id) => cardInst(id)),
      relics: ["ember_heart"], phoenixUsed: false,
    },
    map: genMap(rng), pos: null, battle: null, reward: null, event: null, shop: null,
    stats: { kills: 0, battles: 0, cardsPlayed: 0, goldEarned: 0 },
  };
  return G;
}

// ---------- the tower map: 8 floors of branching rooms under the boss ----------
export function genMap(rng) {
  const rows = [];
  const ROWS = 8;
  for (let r = 0; r < ROWS; r++) {
    const count = r === 0 ? 3 : rng.int(3, 4);
    const row = [];
    for (let c = 0; c < count; c++) {
      row.push({ type: nodeType(rng, r), row: r, col: c, x: (c + 0.5) / count, next: [], done: false });
    }
    rows.push(row);
  }
  rows.push([{ type: "boss", row: ROWS, col: 0, x: 0.5, next: [], done: false }]);
  for (let r = 0; r < ROWS; r++) {
    const cur = rows[r], nxt = rows[r + 1];
    for (const node of cur) {
      const sorted = [...nxt].sort((a, b) => Math.abs(a.x - node.x) - Math.abs(b.x - node.x));
      node.next.push(sorted[0].col);
      if (sorted[1] && rng.chance(0.55)) node.next.push(sorted[1].col);
      node.next = [...new Set(node.next)].sort((a, b) => a - b);
    }
    for (const node of nxt) {
      if (!cur.some((n) => n.next.includes(node.col))) {
        const nearest = [...cur].sort((a, b) => Math.abs(a.x - node.x) - Math.abs(b.x - node.x))[0];
        nearest.next.push(node.col);
        nearest.next.sort((a, b) => a - b);
      }
    }
  }
  return { rows };
}

function nodeType(rng, row) {
  if (row === 0) return "battle";
  if (row === 7) return rng.chance(0.75) ? "rest" : "battle";
  const pool = [
    { t: "battle", w: 46 }, { t: "event", w: 16 }, { t: "rest", w: 12 },
    { t: "shop", w: row >= 2 ? 11 : 0 }, { t: "elite", w: row >= 3 ? 13 : 0 },
  ].filter((p) => p.w > 0);
  return rng.weighted(pool).t;
}

export function openNodes(G) {
  if (!G.pos) return G.map.rows[0];
  const here = G.map.rows[G.pos.row][G.pos.col];
  return here.next.map((c) => G.map.rows[G.pos.row + 1][c]);
}

// ---------- battle setup ----------
export function startBattle(G, kind) {
  const rng = G.rng;
  const tier = kind === "boss" ? "boss" : kind === "elite" ? "elite"
    : G.floor <= 2 ? "early" : G.floor <= 5 ? "mid" : "late";
  const group = rng.pick(ENCOUNTERS[tier]);
  const scale = 1 + Math.max(0, G.floor - 3) * 0.05;
  const enemies = group.map((id) => {
    const def = ENEMIES[id];
    const hp = Math.round(rng.int(def.hp[0], def.hp[1]) * scale);
    return {
      uid: uid(), id, name: def.name, art: def.art, hp, maxHp: hp,
      block: 0, str: 0, vuln: 0, weak: 0, poison: 0,
      elite: !!def.elite, boss: !!def.boss, intent: null, lastKinds: [],
    };
  });
  const B = {
    kind, enemies, turn: 0, energy: 3, maxEnergy: 3,
    draw: rng.shuffle(G.player.deck.map((c) => ({ ...c }))),
    hand: [], discard: [], exhaustPile: [], powers: [],
    pBlock: 0, pStr: 0, pVuln: 0, pWeak: 0, pPoison: 0, over: null,
  };
  G.battle = B;
  G.stats.battles++;
  const relics = G.player.relics;
  if (relics.includes("brass_knuckle")) B.pStr += 1;
  if (relics.includes("ashen_cloak")) B.pBlock += 7;
  if (relics.includes("cinder_vial")) enemies.forEach((e) => (e.vuln += 2));
  for (const e of enemies) chooseIntent(G, e);
  startPlayerTurn(G, true);
  return B;
}

function chooseIntent(G, e) {
  const def = ENEMIES[e.id];
  let move = G.rng.weighted(def.moves);
  const recent = e.lastKinds.slice(-2);
  if ((move.kind === "buff" || move.kind === "debuff") && recent.every((k) => k === move.kind) && recent.length === 2) {
    move = def.moves.find((m) => m.kind === "attack") || move;
  }
  e.intent = move;
}

export function intentText(e) {
  const m = e.intent;
  if (!m) return "";
  if (m.kind === "attack") {
    const dmg = Math.max(0, m.dmg + e.str);
    return `⚔️ ${dmg}${m.hits > 1 ? ` × ${m.hits}` : ""}`;
  }
  if (m.kind === "block") return "🛡️ Defending";
  if (m.kind === "buff") return "💪 Buffing";
  return "🌀 Debuff";
}

function drawCards(G, n, events) {
  const B = G.battle;
  for (let i = 0; i < n; i++) {
    if (B.hand.length >= 10) break;
    if (B.draw.length === 0) {
      if (B.discard.length === 0) break;
      B.draw = G.rng.shuffle(B.discard);
      B.discard = [];
      events.push({ type: "shuffle" });
    }
    B.hand.push(B.draw.pop());
  }
}

function startPlayerTurn(G, first = false) {
  const B = G.battle, events = [];
  B.turn++;
  if (!first) B.pBlock = 0;
  B.energy = B.maxEnergy;
  if (first && G.player.relics.includes("ember_heart")) B.energy += 1;
  for (const p of B.powers) {
    if (p.strPerTurn) B.pStr += p.strPerTurn;
    if (p.blockPerTurn) B.pBlock += p.blockPerTurn;
  }
  const extra = B.powers.reduce((s, p) => s + (p.drawPerTurn || 0), 0)
    + (first && G.player.relics.includes("hourglass") ? 1 : 0);
  drawCards(G, 5 + extra, events);
  return events;
}

// ---------- damage plumbing ----------
function hitEnemy(G, e, raw, events, pierce = false) {
  if (e.hp <= 0) return;
  let dmg = raw;
  if (!pierce && e.vuln > 0) dmg = Math.floor(dmg * 1.5);
  const blocked = Math.min(e.block, dmg);
  e.block -= blocked;
  const dealt = dmg - blocked;
  e.hp -= dealt;
  events.push({ type: "dmg", target: e.uid, amt: dealt, blocked });
  if (e.hp <= 0) { e.hp = 0; G.stats.kills++; events.push({ type: "kill", target: e.uid }); }
}

function hitPlayer(G, raw, events) {
  const B = G.battle;
  let dmg = raw;
  if (B.pVuln > 0) dmg = Math.floor(dmg * 1.5);
  const blocked = Math.min(B.pBlock, dmg);
  B.pBlock -= blocked;
  const dealt = dmg - blocked;
  G.player.hp -= dealt;
  events.push({ type: "dmg", target: "player", amt: dealt, blocked });
  if (G.player.hp <= 0) {
    if (G.player.relics.includes("phoenix_ash") && !G.player.phoenixUsed) {
      G.player.phoenixUsed = true;
      G.player.hp = Math.ceil(G.player.maxHp * 0.3);
      events.push({ type: "phoenix" });
    } else {
      G.player.hp = 0;
      B.over = "defeat";
    }
  }
}

const living = (B) => B.enemies.filter((e) => e.hp > 0);

// ---------- playing a card ----------
export function needsTarget(def) {
  const f = def.fx;
  return !f.aoe && (f.dmg || f.vuln || f.weak || f.poison);
}

export function playCard(G, handIdx, targetUid) {
  const B = G.battle, events = [];
  const inst = B.hand[handIdx];
  if (!inst || B.over) return events;
  const def = cardDef(inst.id, inst.up);
  if (def.cost > B.energy) return events;
  B.energy -= def.cost;
  B.hand.splice(handIdx, 1);
  G.stats.cardsPlayed++;
  const f = def.fx;
  const targets = f.aoe ? living(B)
    : [B.enemies.find((e) => e.uid === targetUid) || living(B)[0]].filter(Boolean);
  const whet = G.player.relics.includes("whetstone") && f.dmg ? 1 : 0;
  if (f.dmg) {
    let per = f.dmg + B.pStr + whet;
    if (B.pWeak > 0) per = Math.floor(per * 0.75);
    for (const t of targets) for (let h = 0; h < (f.hits || 1); h++) hitEnemy(G, t, per, events);
    events.push({ type: "sfx", name: (f.dmg >= 12 || f.aoe) ? "heavy" : "attack" });
  }
  for (const t of targets) {
    if (f.vuln) { t.vuln += f.vuln; events.push({ type: "status", target: t.uid, text: `Vulnerable ${f.vuln}`, color: "#ffb3ab" }); }
    if (f.weak) { t.weak += f.weak; events.push({ type: "status", target: t.uid, text: `Weak ${f.weak}`, color: "#c4e2f5" }); }
    if (f.poison) { t.poison += f.poison; events.push({ type: "status", target: t.uid, text: `Poison ${f.poison}`, color: "#9fe870" }); }
  }
  if (f.block) { B.pBlock += f.block; events.push({ type: "status", target: "player", text: `🛡️ +${f.block}`, color: "#bcd9f2" }); events.push({ type: "sfx", name: "block" }); }
  if (f.str) { B.pStr += f.str; events.push({ type: "status", target: "player", text: `💪 +${f.str}`, color: "#ffd98a" }); }
  if (f.energy) B.energy += f.energy;
  if (f.heal) {
    const healed = Math.min(f.heal, G.player.maxHp - G.player.hp);
    G.player.hp += healed;
    events.push({ type: "status", target: "player", text: `+${healed} HP`, color: "#8fe3b0" });
    events.push({ type: "sfx", name: "heal" });
  }
  if (f.power) { B.powers.push(f.power); events.push({ type: "status", target: "player", text: def.name, color: "#ddc8ff" }); }
  if (f.draw) drawCards(G, f.draw, events);
  if (f.exhaust || def.type === "power") B.exhaustPile.push(inst); else B.discard.push(inst);
  if (living(B).length === 0) B.over = "victory";
  return events;
}

// ---------- ending the turn: enemies act on their intents ----------
export function endTurn(G) {
  const B = G.battle, events = [];
  if (B.over) return events;
  B.discard.push(...B.hand);
  B.hand = [];
  if (B.pVuln > 0) B.pVuln--;
  if (B.pWeak > 0) B.pWeak--;
  for (const e of living(B)) {
    e.block = 0;
    if (e.poison > 0) {
      hitEnemy(G, e, e.poison, events, true);
      events.push({ type: "status", target: e.uid, text: `☠️ ${e.poison}`, color: "#9fe870" });
      e.poison--;
      if (e.hp <= 0) continue;
    }
    const m = e.intent;
    e.lastKinds.push(m.kind);
    events.push({ type: "enemyAct", target: e.uid, kind: m.kind });
    if (m.kind === "attack") {
      let per = Math.max(0, m.dmg + e.str);
      if (e.weak > 0) per = Math.floor(per * 0.75);
      for (let h = 0; h < (m.hits || 1); h++) hitPlayer(G, per, events);
      events.push({ type: "sfx", name: "hurt" });
      if (B.over) return events;
    } else if (m.kind === "block") {
      e.block += m.amt;
      events.push({ type: "status", target: e.uid, text: `🛡️ +${m.amt}`, color: "#bcd9f2" });
    } else if (m.kind === "buff") {
      e.str += m.str;
      events.push({ type: "status", target: e.uid, text: `💪 +${m.str}`, color: "#ffd98a" });
    } else if (m.kind === "debuff") {
      if (m.weak) B.pWeak += m.weak;
      if (m.vuln) B.pVuln += m.vuln;
      if (m.poison) B.pPoison += m.poison;
      events.push({ type: "status", target: "player", text: "🌀 Debuffed", color: "#ddc8ff" });
    }
    if (e.vuln > 0) e.vuln--;
    if (e.weak > 0) e.weak--;
    chooseIntent(G, e);
  }
  if (living(B).length === 0) { B.over = "victory"; return events; }
  if (B.pPoison > 0) {
    hitPlayer(G, B.pPoison, events);
    events.push({ type: "status", target: "player", text: `☠️ ${B.pPoison}`, color: "#9fe870" });
    B.pPoison--;
    if (B.over) return events;
  }
  events.push(...startPlayerTurn(G));
  return events;
}

// ---------- rewards, shop, relics ----------
export function rollReward(G, kind) {
  const rng = G.rng;
  let gold = kind === "boss" ? rng.int(90, 120) : kind === "elite" ? rng.int(55, 80) : rng.int(16, 32);
  if (G.player.relics.includes("greedy_bell")) gold = Math.round(gold * 1.4);
  const choices = [];
  const seen = new Set();
  while (choices.length < 3) {
    const roll = rng.next();
    const rarity = kind === "boss" ? (roll < 0.55 ? "rare" : "uncommon")
      : kind === "elite" ? (roll < 0.22 ? "rare" : roll < 0.62 ? "uncommon" : "common")
      : (roll < 0.06 ? "rare" : roll < 0.36 ? "uncommon" : "common");
    const pool = Object.keys(CARDS).filter((id) => CARDS[id].rarity === rarity && !seen.has(id));
    const id = rng.pick(pool);
    seen.add(id);
    choices.push(id);
  }
  const relic = kind === "battle" ? null : rollRelic(G);
  return { gold, choices, relic, kind };
}

export function rollRelic(G) {
  const pool = Object.keys(RELICS).filter((id) => !G.player.relics.includes(id));
  return pool.length ? G.rng.pick(pool) : null;
}

export function gainGold(G, amt) {
  G.player.gold += amt;
  if (amt > 0) G.stats.goldEarned += amt;
}

export function rollShop(G) {
  const rng = G.rng;
  const cards = [];
  const seen = new Set();
  while (cards.length < 4) {
    const roll = rng.next();
    const rarity = roll < 0.14 ? "rare" : roll < 0.5 ? "uncommon" : "common";
    const pool = Object.keys(CARDS).filter((id) => CARDS[id].rarity === rarity && !seen.has(id));
    const id = rng.pick(pool);
    seen.add(id);
    const base = rarity === "rare" ? 150 : rarity === "uncommon" ? 95 : 55;
    cards.push({ id, price: Math.round(base * rng.next() * 0.3 + base * 0.85), sold: false });
  }
  const relicId = rollRelic(G);
  return {
    cards,
    relic: relicId ? { id: relicId, price: rng.int(150, 190), sold: false } : null,
    removePrice: 75, removeUsed: false,
  };
}
