// Bell of Embers — game data: the card pool, the tower's inhabitants, relics and events.
// Card effects are plain fields the battle engine interprets:
// dmg / hits / aoe, block, draw, energy, heal, vuln, weak, poison, str, exhaust,
// and power (a lasting per-turn effect: strPerTurn, blockPerTurn, drawPerTurn).
// `up` holds the upgraded card's changed fields.

export const CARDS = {
  toll_strike:   { name: "Toll Strike",    art: "🔔", cost: 1, type: "attack", rarity: "starter",
                   fx: { dmg: 6 }, up: { dmg: 9 } },
  ashen_guard:   { name: "Ashen Guard",    art: "🛡️", cost: 1, type: "skill", rarity: "starter",
                   fx: { block: 5 }, up: { block: 8 } },
  ember_jab:     { name: "Ember Jab",      art: "✨", cost: 0, type: "attack", rarity: "common",
                   fx: { dmg: 4 }, up: { dmg: 6 } },
  cinder_flurry: { name: "Cinder Flurry",  art: "🌋", cost: 1, type: "attack", rarity: "common",
                   fx: { dmg: 3, hits: 3 }, up: { dmg: 4 } },
  bellows:       { name: "Bellows",        art: "💨", cost: 1, type: "skill", rarity: "common",
                   fx: { block: 8 }, up: { block: 11 } },
  kindling:      { name: "Kindling",       art: "🪵", cost: 0, type: "skill", rarity: "common",
                   fx: { draw: 2, exhaust: true }, up: { draw: 3 } },
  smoke_veil:    { name: "Smoke Veil",     art: "🌫️", cost: 1, type: "skill", rarity: "common",
                   fx: { block: 6, draw: 1 }, up: { block: 9 } },
  heavy_toll:    { name: "Heavy Toll",     art: "⚒️", cost: 2, type: "attack", rarity: "common",
                   fx: { dmg: 14 }, up: { dmg: 19 } },
  spark_dart:    { name: "Spark Dart",     art: "🎯", cost: 0, type: "attack", rarity: "common",
                   fx: { dmg: 3, vuln: 1 }, up: { dmg: 5, vuln: 2 } },
  soot_bomb:     { name: "Soot Bomb",      art: "💣", cost: 1, type: "attack", rarity: "common",
                   fx: { dmg: 5, aoe: true }, up: { dmg: 8 } },
  wax_seal:      { name: "Wax Seal",       art: "🕯️", cost: 1, type: "skill", rarity: "common",
                   fx: { weak: 2, block: 4 }, up: { weak: 3, block: 6 } },
  resonant_peal: { name: "Resonant Peal",  art: "🎶", cost: 1, type: "attack", rarity: "uncommon",
                   fx: { dmg: 8, aoe: true }, up: { dmg: 11 } },
  iron_chime:    { name: "Iron Chime",     art: "⛓️", cost: 2, type: "skill", rarity: "uncommon",
                   fx: { block: 15 }, up: { block: 20 } },
  stoke_fire:    { name: "Stoke the Fire", art: "🔥", cost: 1, type: "skill", rarity: "uncommon",
                   fx: { str: 2 }, up: { str: 3 } },
  cracked_bell:  { name: "Cracked Bell",   art: "💥", cost: 1, type: "attack", rarity: "uncommon",
                   fx: { dmg: 5, vuln: 2 }, up: { dmg: 7, vuln: 3 } },
  echo_strike:   { name: "Echo Strike",    art: "🌀", cost: 1, type: "attack", rarity: "uncommon",
                   fx: { dmg: 7, draw: 1 }, up: { dmg: 10 } },
  second_wind:   { name: "Second Wind",    art: "🍃", cost: 1, type: "skill", rarity: "uncommon",
                   fx: { heal: 5, exhaust: true }, up: { heal: 8 } },
  ash_storm:     { name: "Ash Storm",      art: "🌪️", cost: 2, type: "attack", rarity: "uncommon",
                   fx: { dmg: 6, aoe: true, weak: 1 }, up: { dmg: 9 } },
  ember_mantle:  { name: "Ember Mantle",   art: "🧥", cost: 1, type: "power", rarity: "uncommon",
                   fx: { power: { strPerTurn: 1 } }, up: { cost: 0 } },
  tolling_ward:  { name: "Tolling Ward",   art: "🏮", cost: 1, type: "power", rarity: "uncommon",
                   fx: { power: { blockPerTurn: 4 } }, up: { power: { blockPerTurn: 6 } } },
  poison_chime:  { name: "Venom Chime",    art: "🧪", cost: 1, type: "attack", rarity: "uncommon",
                   fx: { dmg: 4, poison: 4 }, up: { dmg: 6, poison: 6 } },
  grand_peal:    { name: "Grand Peal",     art: "👑", cost: 3, type: "attack", rarity: "rare",
                   fx: { dmg: 16, aoe: true }, up: { dmg: 21 } },
  phoenix_down:  { name: "Phoenix Down",   art: "🪶", cost: 2, type: "skill", rarity: "rare",
                   fx: { heal: 11, exhaust: true }, up: { heal: 16 } },
  molten_heart:  { name: "Molten Heart",   art: "❤️‍🔥", cost: 1, type: "skill", rarity: "rare",
                   fx: { energy: 2, draw: 2, exhaust: true }, up: { energy: 3 } },
  toll_of_ruin:  { name: "Toll of Ruin",   art: "☠️", cost: 2, type: "attack", rarity: "rare",
                   fx: { dmg: 10, vuln: 3 }, up: { dmg: 14, vuln: 4 } },
  sanctuary:     { name: "Sanctuary",      art: "⛪", cost: 2, type: "skill", rarity: "rare",
                   fx: { block: 21 }, up: { block: 28 } },
  firestorm_waltz:{ name: "Firestorm Waltz", art: "💃", cost: 2, type: "attack", rarity: "rare",
                   fx: { dmg: 5, hits: 4 }, up: { dmg: 6 } },
  ninth_bell:    { name: "The Ninth Bell", art: "🌟", cost: 2, type: "power", rarity: "rare",
                   fx: { power: { drawPerTurn: 1, strPerTurn: 1 } }, up: { cost: 1 } },
};

export const STARTER_DECK = [
  "toll_strike", "toll_strike", "toll_strike", "toll_strike", "toll_strike",
  "ashen_guard", "ashen_guard", "ashen_guard", "ashen_guard",
  "ember_jab", "smoke_veil",
];

export function cardDef(id, upgraded) {
  const base = CARDS[id];
  if (!upgraded) return { id, ...base, upgraded: false };
  const up = base.up || {};
  return {
    id, ...base, upgraded: true,
    cost: up.cost !== undefined ? up.cost : base.cost,
    fx: { ...base.fx, ...Object.fromEntries(Object.entries(up).filter(([k]) => k !== "cost")) },
  };
}

export function cardText(def) {
  const f = def.fx, parts = [];
  if (f.dmg) parts.push(`Deal <b>${f.dmg}</b> damage${f.hits > 1 ? ` <b>${f.hits}</b> times` : ""}${f.aoe ? " to <b>ALL</b> enemies" : ""}.`);
  if (f.block) parts.push(`Gain <b>${f.block}</b> Block.`);
  if (f.vuln) parts.push(`Apply <b>${f.vuln}</b> Vulnerable${f.aoe ? " to ALL" : ""}.`);
  if (f.weak) parts.push(`Apply <b>${f.weak}</b> Weak${f.aoe ? " to ALL" : ""}.`);
  if (f.poison) parts.push(`Apply <b>${f.poison}</b> Poison.`);
  if (f.str) parts.push(`Gain <b>${f.str}</b> Strength.`);
  if (f.draw) parts.push(`Draw <b>${f.draw}</b> card${f.draw > 1 ? "s" : ""}.`);
  if (f.energy) parts.push(`Gain <b>${f.energy}</b> Energy.`);
  if (f.heal) parts.push(`Heal <b>${f.heal}</b> HP.`);
  if (f.power) {
    const p = f.power;
    if (p.strPerTurn) parts.push(`At the start of your turn, gain <b>${p.strPerTurn}</b> Strength.`);
    if (p.blockPerTurn) parts.push(`At the start of your turn, gain <b>${p.blockPerTurn}</b> Block.`);
    if (p.drawPerTurn) parts.push(`At the start of your turn, draw <b>${p.drawPerTurn}</b> extra card.`);
  }
  if (f.exhaust) parts.push("<i>Exhaust.</i>");
  return parts.join(" ");
}

// Enemy move kinds: attack (dmg, hits), block, buff (str), debuff (weak/vuln/poison on player)
export const ENEMIES = {
  cinder_imp:    { name: "Cinder Imp", art: "👺", hp: [26, 32],
                   moves: [ { kind: "attack", dmg: 6, w: 3 }, { kind: "attack", dmg: 4, hits: 2, w: 2 }, { kind: "buff", str: 2, w: 1 } ] },
  ash_hound:     { name: "Ash Hound", art: "🐺", hp: [30, 38],
                   moves: [ { kind: "attack", dmg: 8, w: 3 }, { kind: "attack", dmg: 5, hits: 2, w: 2 }, { kind: "debuff", weak: 1, w: 1 } ] },
  soot_wraith:   { name: "Soot Wraith", art: "👻", hp: [24, 30],
                   moves: [ { kind: "attack", dmg: 7, w: 2 }, { kind: "debuff", vuln: 2, w: 2 }, { kind: "block", amt: 9, w: 1 } ] },
  wax_revenant:  { name: "Wax Revenant", art: "🗿", hp: [40, 48],
                   moves: [ { kind: "attack", dmg: 10, w: 3 }, { kind: "block", amt: 12, w: 2 }, { kind: "buff", str: 3, w: 1 } ] },
  ember_cultist: { name: "Ember Cultist", art: "🧙", hp: [34, 42],
                   moves: [ { kind: "debuff", poison: 3, w: 2 }, { kind: "attack", dmg: 9, w: 3 }, { kind: "buff", str: 2, w: 1 } ] },
  slag_brute:    { name: "Slag Brute", art: "🦍", hp: [52, 62],
                   moves: [ { kind: "attack", dmg: 13, w: 3 }, { kind: "attack", dmg: 7, hits: 2, w: 2 }, { kind: "block", amt: 10, w: 1 } ] },
  furnace_golem: { name: "Furnace Golem", art: "🤖", hp: [88, 96], elite: true,
                   moves: [ { kind: "attack", dmg: 15, w: 3 }, { kind: "attack", dmg: 8, hits: 2, w: 2 }, { kind: "buff", str: 3, w: 1 }, { kind: "block", amt: 16, w: 1 } ] },
  bell_wraith:   { name: "The Bell Wraith", art: "🎭", hp: [78, 86], elite: true,
                   moves: [ { kind: "attack", dmg: 12, w: 3 }, { kind: "debuff", vuln: 2, weak: 1, w: 2 }, { kind: "attack", dmg: 6, hits: 3, w: 2 } ] },
  choir_cinders: { name: "Choir of Cinders", art: "👹", hp: [148, 156], boss: true,
                   moves: [ { kind: "attack", dmg: 15, w: 3 }, { kind: "attack", dmg: 7, hits: 3, w: 2 },
                            { kind: "buff", str: 3, w: 1 }, { kind: "debuff", vuln: 2, poison: 3, w: 2 }, { kind: "block", amt: 20, w: 1 } ] },
};

export const ENCOUNTERS = {
  early: [["cinder_imp"], ["ash_hound"], ["cinder_imp", "cinder_imp"], ["soot_wraith"]],
  mid:   [["ash_hound", "cinder_imp"], ["wax_revenant"], ["ember_cultist", "soot_wraith"], ["slag_brute"], ["ash_hound", "ash_hound"]],
  late:  [["slag_brute", "ember_cultist"], ["wax_revenant", "soot_wraith"], ["slag_brute", "ash_hound"], ["ember_cultist", "ember_cultist"]],
  elite: [["furnace_golem"], ["bell_wraith"]],
  boss:  [["choir_cinders"]],
};

export const RELICS = {
  ember_heart:  { name: "Ember Heart", art: "🧡", text: "At the start of each battle, gain 1 Energy on your first turn." },
  brass_knuckle:{ name: "Brass Knuckle", art: "🥊", text: "Start each battle with 1 Strength." },
  ashen_cloak:  { name: "Ashen Cloak", art: "🧣", text: "Start each battle with 7 Block." },
  cinder_vial:  { name: "Cinder Vial", art: "⚗️", text: "At the start of each battle, apply 2 Vulnerable to ALL enemies." },
  hourglass:    { name: "Cracked Hourglass", art: "⏳", text: "Draw 1 extra card on your first turn of each battle." },
  greedy_bell:  { name: "Greedy Bell", art: "🪙", text: "Gain 40% more gold from battles." },
  phoenix_ash:  { name: "Phoenix Ash", art: "🦅", text: "The first time you would die, revive with 30% HP instead." },
  whetstone:    { name: "Whetstone", art: "🪨", text: "Your attacks deal 1 extra damage." },
  tollkeeper:   { name: "Tollkeeper's Key", art: "🗝️", text: "Heal 4 HP after each battle." },
};

export const EVENTS = [
  {
    id: "shrine", art: "⛩️", title: "Shrine of the Ninth Bell",
    text: "A soot-black shrine hums when you pass. Offerings of old coins fill its bowl, and something inside the bell is listening.",
    choices: [
      { label: "Pray", detail: "Heal 14 HP.", fx: { heal: 14 } },
      { label: "Take the offerings", detail: "Gain 70 gold. The bell remembers.", fx: { gold: 70, curse: true } },
      { label: "Ring it once", detail: "Upgrade a random card.", fx: { upgradeRandom: true } },
    ],
  },
  {
    id: "forge", art: "⚒️", title: "The Drowned Forge",
    text: "A forge still burns under ankle-deep black water. Its tools are warm, as if set down a moment ago.",
    choices: [
      { label: "Reforge a card", detail: "Upgrade a card of your choice.", fx: { upgradeChoice: true } },
      { label: "Melt down scrap", detail: "Remove a card from your deck.", fx: { removeChoice: true } },
      { label: "Leave", detail: "Nothing happens.", fx: {} },
    ],
  },
  {
    id: "gambler", art: "🎲", title: "The Ash Gambler",
    text: "\"One throw,\" the gambler rasps, dice made of knucklebones rattling in a tin cup. \"The tower always pays its debts.\"",
    choices: [
      { label: "Bet 40 gold", detail: "50%: win 110 gold. Else lose the bet.", fx: { gamble: 40 } },
      { label: "Ask for a relic", detail: "Pay 90 gold for a random relic.", fx: { buyRelic: 90 } },
      { label: "Walk away", detail: "Nothing happens.", fx: {} },
    ],
  },
];
