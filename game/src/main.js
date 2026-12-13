// Bell of Embers — entry point: screen flow, player actions, fx playback, keyboard, screenshot poses.
import { EVENTS, RELICS, cardDef } from "./data.js";
import {
  newRun, startBattle, playCard, endTurn, needsTarget, rollReward, rollShop,
  rollRelic, gainGold, cardInst,
} from "./engine.js";
import {
  topbar, titleScreen, mapScreen, battleScreen, rewardScreen, restScreen,
  shopScreen, eventScreen, endScreen, overlayList,
} from "./render.js";
import { startEmbers, floatOver, shakeScreen, toast } from "./fx.js";
import { sfx } from "./audio.js";

const params = new URLSearchParams(location.search);
const shot = params.get("shot");
let G = newRun(Number(params.get("seed")) || (shot ? 7 : Math.floor(Math.random() * 1e9)));
const ui = { selected: null, targeting: false, busy: false };
let overlay = null;      // {node} currently shown overlay element
let pendingPick = null;  // callback(uid) when picking a deck card in an overlay

const app = document.getElementById("app");
startEmbers(document.getElementById("embers"));

function render() {
  app.innerHTML = "";
  if (G.screen !== "title") app.appendChild(topbar(G, actions));
  const screens = {
    title: () => titleScreen(actions),
    map: () => mapScreen(G, actions),
    battle: () => battleScreen(G, ui, actions),
    reward: () => rewardScreen(G, actions),
    rest: () => restScreen(G, actions),
    shop: () => shopScreen(G, actions),
    event: () => eventScreen(G, actions),
    won: () => endScreen(G, true, actions),
    lost: () => endScreen(G, false, actions),
  };
  app.appendChild(screens[G.screen]());
  if (overlay) app.appendChild(overlay);
}

function banner(text) {
  const b = document.getElementById("turn-banner");
  if (!b) return;
  b.textContent = text;
  b.classList.remove("show"); void b.offsetWidth; b.classList.add("show");
}

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

// Animate engine fx events over the freshly rendered battle screen.
async function playEvents(events) {
  for (const ev of events) {
    const targetEl = document.getElementById(ev.target === "player" ? "fighter-player" : `fighter-${ev.target}`);
    if (ev.type === "sfx") sfx[ev.name]?.();
    else if (ev.type === "dmg") {
      if (ev.amt > 0) floatOver(targetEl, `-${ev.amt}`, ev.target === "player" ? "#ff8a7a" : "#ffd98a", ev.amt >= 12 ? 40 : 30);
      else if (ev.blocked > 0) floatOver(targetEl, "Blocked", "#bcd9f2", 20);
      if (targetEl) { targetEl.classList.add("hit"); setTimeout(() => targetEl.classList.remove("hit"), 360); }
      if (ev.target === "player" && ev.amt >= 8) shakeScreen();
    } else if (ev.type === "status") {
      floatOver(targetEl, ev.text, ev.color, 21);
    } else if (ev.type === "kill") {
      sfx.death();
      if (targetEl) targetEl.classList.add("dead");
      await wait(260);
    } else if (ev.type === "enemyAct") {
      if (targetEl) {
        targetEl.style.transform = "translateX(-26px)";
        await wait(170);
        targetEl.style.transform = "";
      }
    } else if (ev.type === "phoenix") {
      toast("🦅 Phoenix Ash! You rise from the ashes!");
      sfx.bell();
    } else if (ev.type === "shuffle") {
      toast("Discard shuffled into draw pile");
    }
  }
}

function afterBattleCheck() {
  const B = G.battle;
  if (!B?.over) return false;
  if (B.over === "defeat") {
    sfx.death();
    setTimeout(() => { G.screen = "lost"; render(); }, 900);
  } else {
    sfx.win();
    G.reward = rollReward(G, B.kind);
    gainGold(G, G.reward.gold);
    if (G.reward.relic) G.player.relics.push(G.reward.relic);
    if (G.player.relics.includes("tollkeeper")) {
      G.player.hp = Math.min(G.player.maxHp, G.player.hp + 4);
    }
    setTimeout(() => { G.screen = "reward"; render(); }, 750);
  }
  return true;
}

const actions = {
  newRun() {
    sfx.unlock(); sfx.bell();
    G = newRun(Math.floor(Math.random() * 1e9));
    ui.selected = null; ui.targeting = false; overlay = null;
    G.screen = "map";
    render();
  },
  showDeck() {
    overlay = overlayList(`Your Deck (${G.player.deck.length} cards)`, G.player.deck, actions);
    render();
  },
  showPile(title, cards) {
    overlay = overlayList(title, cards, actions);
    render();
  },
  closeOverlay() { overlay = null; pendingPick = null; render(); },
  pickDeckCard(uid) {
    const cb = pendingPick;
    overlay = null; pendingPick = null;
    if (cb) cb(uid);
    render();
  },

  enterNode(node) {
    sfx.unlock();
    G.pos = { row: node.row, col: node.col };
    G.floor = node.row + 1;
    node.done = true;
    if (node.type === "battle" || node.type === "elite" || node.type === "boss") {
      startBattle(G, node.type);
      G.screen = "battle";
      ui.selected = null; ui.targeting = false;
      render();
      banner(node.type === "boss" ? "👹 The Choir of Cinders" : node.type === "elite" ? "💀 Elite!" : "⚔️ Battle!");
      if (node.type !== "battle") sfx.bell();
    } else if (node.type === "rest") { G.screen = "rest"; render(); }
    else if (node.type === "shop") { G.shop = rollShop(G); G.screen = "shop"; render(); }
    else if (node.type === "event") { G.event = G.rng.pick(EVENTS); G.screen = "event"; render(); }
  },

  async clickCard(i) {
    if (ui.busy || G.battle.over) return;
    sfx.unlock();
    const inst = G.battle.hand[i];
    const def = cardDef(inst.id, inst.up);
    if (def.cost > G.battle.energy) { toast("Not enough Energy"); return; }
    if (needsTarget(def) && G.battle.enemies.filter((e) => e.hp > 0).length > 1) {
      ui.selected = ui.selected === i ? null : i;
      ui.targeting = ui.selected !== null;
      if (ui.targeting) sfx.card();
      render();
      return;
    }
    ui.selected = null; ui.targeting = false;
    sfx.card();
    const events = playCard(G, i, null);
    render();
    await playEvents(events);
    afterBattleCheck();
  },

  async pickTarget(uid) {
    if (ui.selected === null || ui.busy) return;
    const i = ui.selected;
    ui.selected = null; ui.targeting = false;
    sfx.card();
    const events = playCard(G, i, uid);
    render();
    await playEvents(events);
    afterBattleCheck();
  },

  async endTurn() {
    if (ui.busy || G.battle.over) return;
    if (ui.targeting) { ui.selected = null; ui.targeting = false; render(); return; }
    ui.busy = true;
    sfx.turn();
    const events = endTurn(G);
    render();
    banner("Enemy Turn");
    await wait(420);
    await playEvents(events);
    ui.busy = false;
    render();
    if (!afterBattleCheck()) banner(`Turn ${G.battle.turn}`);
  },

  takeCard(id) {
    if (id) { G.player.deck.push(cardInst(id)); sfx.coin(); }
    const wasBoss = G.reward.kind === "boss";
    G.reward = null;
    G.screen = wasBoss ? "won" : "map";
    render();
  },

  restHeal() {
    const amt = Math.round(G.player.maxHp * 0.3);
    G.player.hp = Math.min(G.player.maxHp, G.player.hp + amt);
    sfx.heal();
    toast(`Healed ${amt} HP`);
    G.screen = "map"; render();
  },
  restSmith() {
    const upgradable = G.player.deck.filter((c) => !c.up);
    if (!upgradable.length) { toast("Every card is already upgraded"); return; }
    overlay = overlayList("⚒️ Choose a card to upgrade", upgradable, actions, true);
    pendingPick = (uid) => {
      const card = G.player.deck.find((c) => c.uid === uid);
      if (card) { card.up = true; toast(`Upgraded ${cardDef(card.id).name}+`); sfx.bell(); }
      G.screen = "map";
    };
    render();
  },

  buyCard(i) {
    const item = G.shop.cards[i];
    if (item.sold) return;
    if (G.player.gold < item.price) { toast("Not enough gold"); return; }
    G.player.gold -= item.price;
    item.sold = true;
    G.player.deck.push(cardInst(item.id));
    sfx.coin(); render();
  },
  buyRelic() {
    const item = G.shop.relic;
    if (!item || item.sold) return;
    if (G.player.gold < item.price) { toast("Not enough gold"); return; }
    G.player.gold -= item.price;
    item.sold = true;
    G.player.relics.push(item.id);
    toast(`${RELICS[item.id].art} ${RELICS[item.id].name} acquired!`);
    sfx.bell(); render();
  },
  shopRemove() {
    if (G.shop.removeUsed || G.player.gold < G.shop.removePrice) return;
    overlay = overlayList("✂️ Choose a card to remove", G.player.deck, actions, true);
    pendingPick = (uid) => {
      G.player.deck = G.player.deck.filter((c) => c.uid !== uid);
      G.player.gold -= G.shop.removePrice;
      G.shop.removeUsed = true;
      toast("Card removed from your deck");
    };
    render();
  },
  leaveShop() { G.screen = "map"; render(); },

  eventChoice(i) {
    const fx = G.event.choices[i].fx;
    const done = () => { G.event = null; G.screen = "map"; render(); };
    if (fx.heal) { G.player.hp = Math.min(G.player.maxHp, G.player.hp + fx.heal); sfx.heal(); toast(`Healed ${fx.heal} HP`); }
    if (fx.gold) { gainGold(G, fx.gold); sfx.coin(); toast(`+${fx.gold} gold`); }
    if (fx.curse) toast("🔔 Somewhere above, a bell tolls once…");
    if (fx.upgradeRandom) {
      const pool = G.player.deck.filter((c) => !c.up);
      if (pool.length) { const c = G.rng.pick(pool); c.up = true; toast(`Upgraded ${cardDef(c.id).name}+`); sfx.bell(); }
    }
    if (fx.gamble) {
      if (G.player.gold < fx.gamble) { toast("You cannot cover the bet"); return; }
      G.player.gold -= fx.gamble;
      if (G.rng.chance(0.5)) { gainGold(G, 110); toast("🎲 You win 110 gold!"); sfx.coin(); }
      else toast("🎲 The tower keeps your gold.");
    }
    if (fx.buyRelic) {
      if (G.player.gold < fx.buyRelic) { toast("Not enough gold"); return; }
      const relic = rollRelic(G);
      if (!relic) { toast("He has nothing left to sell"); return; }
      G.player.gold -= fx.buyRelic;
      G.player.relics.push(relic);
      toast(`${RELICS[relic].art} ${RELICS[relic].name} acquired!`);
      sfx.bell();
    }
    if (fx.upgradeChoice || fx.removeChoice) {
      const pool = fx.upgradeChoice ? G.player.deck.filter((c) => !c.up) : G.player.deck;
      if (!pool.length) { done(); return; }
      overlay = overlayList(fx.upgradeChoice ? "⚒️ Choose a card to upgrade" : "✂️ Choose a card to remove", pool, actions, true);
      pendingPick = (uid) => {
        if (fx.upgradeChoice) {
          const c = G.player.deck.find((x) => x.uid === uid);
          if (c) { c.up = true; toast(`Upgraded ${cardDef(c.id).name}+`); }
        } else {
          G.player.deck = G.player.deck.filter((x) => x.uid !== uid);
          toast("Card removed from your deck");
        }
        G.event = null; G.screen = "map";
      };
      render();
      return;
    }
    done();
  },
};

addEventListener("keydown", (e) => {
  if (G.screen !== "battle") return;
  if (e.key >= "1" && e.key <= "9") {
    const i = Number(e.key) - 1;
    if (i < G.battle.hand.length) actions.clickCard(i);
  } else if (e.key === "Enter" || e.key === "e" || e.key === "E" || e.key === " ") {
    e.preventDefault();
    actions.endTurn();
  } else if (e.key === "Escape") {
    ui.selected = null; ui.targeting = false; render();
  }
});

// ---------- screenshot poses: rich mid-run states, reproducible from the seed ----------
function poseBattle() {
  G.player.deck.push(
    cardInst("resonant_peal"), cardInst("stoke_fire"), cardInst("cinder_flurry", true),
    cardInst("iron_chime"), cardInst("grand_peal"), cardInst("ember_mantle"),
    cardInst("cracked_bell"), cardInst("smoke_veil", true),
  );
  G.player.relics.push("brass_knuckle", "cinder_vial", "hourglass");
  G.player.hp = 54; G.player.gold = 187; G.floor = 6;
  startBattle(G, "battle");
  const B = G.battle;
  B.enemies[0].vuln = 2; B.enemies[0].poison = 3;
  B.enemies[0].hp = Math.round(B.enemies[0].maxHp * 0.62);
  if (B.enemies[1]) B.enemies[1].hp = Math.round(B.enemies[1].maxHp * 0.8);
  B.pStr = 2; B.pBlock = 9; B.turn = 3; B.energy = 3;
  B.hand = ["grand_peal", "cinder_flurry", "iron_chime", "ember_jab", "resonant_peal"]
    .map((id) => cardInst(id, id === "cinder_flurry"));
  G.screen = "battle";
}
function poseMap() {
  G.player.hp = 58; G.player.gold = 164; G.floor = 4;
  G.player.relics.push("ashen_cloak", "greedy_bell");
  let node = G.map.rows[0][1];
  for (let r = 0; r < 3; r++) {
    node.done = true;
    node = G.map.rows[r + 1][node.next[0]];
  }
  node.done = true;
  G.pos = { row: node.row, col: node.col };
  G.screen = "map";
}
function poseReward() {
  G.player.hp = 49; G.player.gold = 231; G.floor = 5;
  G.player.relics.push("brass_knuckle", "whetstone");
  G.reward = { gold: 68, choices: ["grand_peal", "ember_mantle", "firestorm_waltz"], relic: "phoenix_ash", kind: "elite" };
  G.screen = "reward";
}

if (shot === "battle") poseBattle();
else if (shot === "map") poseMap();
else if (shot === "reward") poseReward();
else if (shot === "start") G.screen = "title";
render();
