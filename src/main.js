const DATA = window.XIUXIAN_DATA;
const BALANCE = DATA.balance;
const ITEMS = DATA.items;
const TALENTS = DATA.talents;
const TECHNIQUES = DATA.techniques;
const EVENTS = DATA.events;
const SAVE_KEY = "xiuxian-idle-save-v2";
const LEGACY_SAVE_KEY = "xiuxian-idle-save-v1";

let state = loadState();
let tickTimer = null;
let saveTimer = null;
let combatTurnTimer = null;
let createTalentOptions = [];
let activeInventoryTab = "pills";
let renderedLogSignature = "";

const $ = (id) => document.getElementById(id);
const fmt = (value) => Math.floor(value).toLocaleString("zh-CN");
const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
const chance = (rate) => Math.random() * 100 < rate;
const roll = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;

const helpers = { clamp, roll, chance };
const RESOURCE_INVENTORY_ITEMS = [
  { label: "药材", getValue: () => state.herbs },
  { label: "炼器材料", getValue: () => state.forgeMaterials },
  { label: "妖兽骨", getValue: () => state.beastBones },
];
const INVENTORY_TABS = [
  { id: "pills", label: "丹药" },
  { id: "techniques", label: "功法" },
  { id: "materials", label: "材料" },
  { id: "equipment", label: "装备" },
  { id: "quest", label: "任务" },
];

function defaultState() {
  const init = BALANCE.initial;
  return {
    saveVersion: BALANCE.saveVersion,
    name: "",
    realmIndex: 0,
    layer: 1,
    cultivation: init.cultivation,
    cultivationMax: init.cultivationMax,
    aura: init.aura,
    auraMax: init.auraMax,
    hp: init.hp,
    hpMax: init.hpMax,
    spiritStones: init.spiritStones,
    herbs: init.herbs,
    forgeMaterials: init.forgeMaterials,
    beastBones: init.beastBones,
    innerDemon: init.innerDemon,
    breakthroughFailBonus: 0,
    caveLevel: init.caveLevel,
    artifactLevel: init.artifactLevel,
    alchemyFurnaceLevel: 0,
    autoCultivation: false,
    activeCombat: null,
    currentTechniqueId: "gathering",
    techniques: { gathering: 1 },
    inventory: {
      healingPill: 1,
      qiPill: 0,
      breakthroughPill: 0,
      calmingPill: 0,
      techniqueManuals: Object.fromEntries(Object.keys(TECHNIQUES).map((id) => [id, 0])),
    },
    equipment: [],
    equipped: {},
    pets: [],
    activePetId: null,
    talents: [],
    pendingTalentOptions: [],
    buffs: [],
    sect: { name: null, rank: "无宗门", contribution: 0, reputation: 0 },
    npcs: [],
    relations: {},
    logs: [],
    createdAt: Date.now(),
    lastSavedAt: Date.now(),
  };
}

function loadState() {
  const raw = localStorage.getItem(SAVE_KEY) || localStorage.getItem(LEGACY_SAVE_KEY);
  if (!raw) return null;

  try {
    return normalizeState(JSON.parse(raw));
  } catch {
    const fresh = defaultState();
    fresh.logs.unshift(makeLog("旧存档灵纹破损，已开启新一世。"));
    return fresh;
  }
}

function normalizeState(saved) {
  const fresh = defaultState();
  const migratedInventory = {
    ...fresh.inventory,
    ...(saved.inventory ?? {}),
    techniqueManuals: {
      ...fresh.inventory.techniqueManuals,
      ...(saved.inventory?.techniqueManuals ?? {}),
    },
  };

  if (saved.inventory?.foundationPill && !saved.inventory?.breakthroughPill) {
    migratedInventory.breakthroughPill = saved.inventory.foundationPill;
  }

  const migrated = {
    ...fresh,
    ...saved,
    saveVersion: BALANCE.saveVersion,
    inventory: migratedInventory,
    currentTechniqueId: TECHNIQUES[saved.currentTechniqueId] ? saved.currentTechniqueId : fresh.currentTechniqueId,
    techniques: {
      ...fresh.techniques,
      ...(saved.techniques ?? {}),
    },
    forgeMaterials: saved.forgeMaterials ?? fresh.forgeMaterials,
    beastBones: saved.beastBones ?? fresh.beastBones,
    breakthroughFailBonus: saved.breakthroughFailBonus ?? fresh.breakthroughFailBonus,
    activeCombat: saved.activeCombat?.enemy ? { ...saved.activeCombat, turn: "player" } : fresh.activeCombat,
    equipment: Array.isArray(saved.equipment) ? saved.equipment : fresh.equipment,
    pets: Array.isArray(saved.pets) ? saved.pets : fresh.pets,
    talents: Array.isArray(saved.talents) ? saved.talents : fresh.talents,
    pendingTalentOptions: Array.isArray(saved.pendingTalentOptions) ? saved.pendingTalentOptions : fresh.pendingTalentOptions,
    buffs: Array.isArray(saved.buffs) ? saved.buffs : fresh.buffs,
    logs: Array.isArray(saved.logs) ? saved.logs.slice(0, BALANCE.maxLogs) : fresh.logs,
  };
  migrated.layer = normalizeRealmLayer(migrated.realmIndex, migrated.layer, saved.saveVersion);
  migrated.cultivationMax = BALANCE.formulas.cultivationMax(progressStage(migrated.realmIndex, migrated.layer));
  migrated.auraMax = Math.max(migrated.auraMax, BALANCE.formulas.auraMax(migrated.caveLevel, migrated.realmIndex));
  migrated.aura = Math.min(migrated.auraMax, Math.max(0, migrated.aura));
  if (!migrated.techniques[migrated.currentTechniqueId]) migrated.currentTechniqueId = fresh.currentTechniqueId;
  if (!migrated.talents.length && !migrated.pendingTalentOptions.length) {
    migrated.pendingTalentOptions = pickTalentIds(3);
  }
  return migrated;
}

function normalizeRealmLayer(realmIndex, layer, saveVersion = BALANCE.saveVersion) {
  const numericLayer = Number(layer) || 1;
  if (realmIndex > 0 && saveVersion < 4) {
    return Math.min(4, Math.max(1, Math.ceil(numericLayer * 4 / 9)));
  }
  return Math.min(realmStageCount(realmIndex), Math.max(1, numericLayer));
}

function createCharacter(name, talentId) {
  const fresh = defaultState();
  fresh.name = normalizeCharacterName(name);
  fresh.talents = TALENTS[talentId] ? [talentId] : [];
  fresh.pendingTalentOptions = [];
  const talentText = fresh.talents.length ? `，先天天赋「${TALENTS[fresh.talents[0]].name}」随身而生` : "";
  fresh.logs.unshift(makeLog(`${fresh.name}在破旧洞府中醒来${talentText}，修仙长路自今日始。`));
  return fresh;
}

function normalizeCharacterName(name) {
  const trimmed = name.trim().replace(/\s+/g, "");
  if (trimmed) return trimmed.slice(0, 12);
  return BALANCE.fallbackNames[roll(0, BALANCE.fallbackNames.length - 1)];
}

function makeLog(text, type = "system") {
  return { text, type, at: Date.now() };
}

function addLog(text, type = "system") {
  state.logs.unshift(makeLog(text, type));
  state.logs = state.logs.slice(0, BALANCE.maxLogs);
}

function saveGame() {
  if (!state) return;
  state.lastSavedAt = Date.now();
  localStorage.setItem(SAVE_KEY, JSON.stringify(state));
  localStorage.removeItem(LEGACY_SAVE_KEY);
  $("saveStatus").textContent = `已存档 ${new Date(state.lastSavedAt).toLocaleTimeString("zh-CN")}`;
}

function realmStageCount(realmIndex = state.realmIndex) {
  return realmIndex === 0 ? BALANCE.realmStageNames.qiRefining.length : BALANCE.realmStageNames.standard.length;
}

function progressStage(realmIndex = state.realmIndex, layer = state.layer) {
  if (realmIndex === 0) return layer;
  return BALANCE.realmStageNames.qiRefining.length + (realmIndex - 1) * BALANCE.realmStageNames.standard.length + layer;
}

function realmName() {
  return `${BALANCE.realms[state.realmIndex]} ${realmStageName(state.realmIndex, state.layer)}`;
}

function realmStageName(realmIndex, layer) {
  const names = realmIndex === 0 ? BALANCE.realmStageNames.qiRefining : BALANCE.realmStageNames.standard;
  return names[layer - 1] ?? `${layer}阶`;
}

function artifactName() {
  return BALANCE.artifactNames[clamp(state.artifactLevel - 1, 0, BALANCE.artifactNames.length - 1)];
}

function currentTechnique() {
  return TECHNIQUES[state.currentTechniqueId] ?? TECHNIQUES.gathering;
}

function currentTechniqueLevel() {
  return clamp(state.techniques[state.currentTechniqueId] ?? 1, 1, BALANCE.techniqueRanks.length);
}

function techniqueRankName(level = currentTechniqueLevel()) {
  return BALANCE.techniqueRanks[level - 1] ?? `${level}阶`;
}

function techniqueBonus(key) {
  return (currentTechnique().effects[key] ?? 0) * currentTechniqueLevel();
}

function talentBonus(key) {
  return state.talents.reduce((sum, id) => sum + (TALENTS[id]?.effects[key] ?? 0), 0);
}

function totalBonus(key) {
  return techniqueBonus(key) + talentBonus(key);
}

function auraPerSecond() {
  return BALANCE.formulas.auraPerSecond(state.caveLevel, totalBonus("auraRegenBonus"));
}

function breakthroughRate(usePill = false) {
  const raw = BALANCE.formulas.breakthroughRate({
    caveLevel: state.caveLevel,
    artifactLevel: state.artifactLevel,
    innerDemon: state.innerDemon,
    pillBonus: usePill ? ITEMS.pills.breakthrough.breakthroughBonus : 0,
    talentBonus: totalBonus("breakthroughBonus"),
    failBonus: state.breakthroughFailBonus,
  });
  return Math.round(clamp(raw, BALANCE.caps.breakthroughMin, BALANCE.caps.breakthroughMax));
}

function alchemyRate() {
  const raw = BALANCE.formulas.alchemyRate({
    furnaceLevel: state.alchemyFurnaceLevel,
    talentBonus: totalBonus("alchemyBonus"),
  });
  return Math.round(clamp(raw, BALANCE.caps.alchemyMin, BALANCE.caps.alchemyMax));
}

function applyOfflineReward() {
  const now = Date.now();
  const last = Number(state.lastSavedAt || now);
  const seconds = clamp(Math.floor((now - last) / 1000), 0, BALANCE.offlineLimitSeconds);
  if (seconds < 30) return;

  const auraBefore = state.aura;
  const auraGain = Math.floor(auraPerSecond() * seconds * 0.5);
  const herbGain = Math.floor(seconds / 1800);
  state.aura = clamp(state.aura + auraGain, 0, state.auraMax);
  state.herbs += herbGain;
  const actualAuraGain = state.aura - auraBefore;
  addLog(`闭关离线 ${Math.floor(seconds / 60)} 分钟，洞府凝聚灵气 +${actualAuraGain}${herbGain ? `，药材 +${herbGain}` : ""}。`, "system");
}

function tick() {
  if (!state) return;
  state.aura = clamp(state.aura + auraPerSecond(), 0, state.auraMax);

  if (state.autoCultivation && state.aura >= 12) {
    const gain = BALANCE.formulas.autoCultivationGain(
      state.caveLevel,
      state.realmIndex,
      0,
      totalBonus("autoCultivationPercent"),
    );
    state.aura -= 12;
    state.cultivation = clamp(state.cultivation + gain, 0, state.cultivationMax);
  }

  render();
}

function cultivate() {
  if (state.aura < 20) return failAction("灵气不足，闭关难以运转周天。", "cultivation");

  const gain = BALANCE.formulas.manualCultivationGain(
    state.caveLevel,
    progressStage(),
    0,
    totalBonus("manualCultivationPercent"),
  );
  state.aura -= 20;
  state.cultivation = clamp(state.cultivation + gain, 0, state.cultivationMax);
  addLog(`你闭关一周天，灵气 -20，修为 +${gain}。`, "cultivation");
  afterAction();
}

function rest() {
  if (state.aura < 30) return failAction("灵气不足，无法调息养伤。", "cultivation");
  state.aura -= 30;
  state.hp = clamp(state.hp + 20, 0, state.hpMax);
  const innerDemonRecovery = 1 + totalBonus("innerDemonRecovery");
  state.innerDemon = clamp(state.innerDemon - innerDemonRecovery, 0, Number.MAX_SAFE_INTEGER);
  addLog(`你静坐调息，灵气 -30，气血 +20，心魔 -${fmt(innerDemonRecovery)}。`, "cultivation");
  afterAction();
}

function breakthrough() {
  if (state.cultivation < state.cultivationMax) return failAction("修为尚未圆满，强行突破只会走火入魔。", "breakthrough");
  if (state.hp < state.hpMax * 0.5) return failAction("气血未达五成，暂不可突破。", "breakthrough");

  const usePill = state.inventory.breakthroughPill > 0;
  const rate = breakthroughRate(usePill);
  if (usePill) state.inventory.breakthroughPill -= 1;

  if (chance(rate)) {
    advanceRealm();
    state.cultivation = 0;
    state.hp = state.hpMax;
    state.innerDemon += 5;
    state.breakthroughFailBonus = 0;
    addLog(`突破成功！${usePill ? "小破境丹化作暖流，" : ""}你踏入${realmName()}，心魔 +5，破境感悟归零。`, "breakthrough");
  } else {
    const hpLoss = roll(20, 40);
    state.cultivation = Math.floor(state.cultivation * 0.6);
    state.hp = clamp(state.hp - hpLoss, BALANCE.caps.hpMin, state.hpMax);
    state.innerDemon += 10;
    state.breakthroughFailBonus += 5;
    addLog(`突破失败，心魔滋生，修为损失四成，气血 -${hpLoss}，下次突破成功率 +5%。`, "breakthrough");
  }
  afterAction();
}

function advanceRealm() {
  state.layer += 1;
  if (state.layer > realmStageCount(state.realmIndex)) {
    state.realmIndex = clamp(state.realmIndex + 1, 0, BALANCE.realms.length - 1);
    state.layer = 1;
    addLog(`天雷滚滚，你渡过大境界关隘，解锁新机缘：${unlockText(BALANCE.realms[state.realmIndex])}。`, "breakthrough");
  }

  state.cultivationMax = BALANCE.formulas.cultivationMax(progressStage());
  state.hpMax += 18 + state.realmIndex * 5;
  state.auraMax = BALANCE.formulas.auraMax(state.caveLevel, state.realmIndex);
}

function unlockText(realm) {
  return {
    筑基: "灵田、宗门入门",
    金丹: "炼器台",
    元婴: "秘境",
    化神: "宗门声望",
  }[realm] ?? "未知造化";
}

function adventure() {
  if (state.activeCombat) return failAction("当前战斗未结束，先处理战斗再继续历练。", "combat");
  if (state.hp <= 20) return failAction("气血虚浮，不宜外出历练。", "adventure");

  const hpCost = Math.max(1, 10 - totalBonus("adventureHpReduction"));
  state.hp -= hpCost;
  const event = pickAdventureEvent();
  resolveAdventureEvent(event);
  afterAction();
}

function pickAdventureEvent() {
  const available = EVENTS.filter((event) => state.realmIndex >= event.unlockRealm);
  const total = available.reduce((sum, event) => sum + event.weight, 0);
  let cursor = Math.random() * total;
  for (const event of available) {
    cursor -= event.weight;
    if (cursor <= 0) return event;
  }
  return available[0];
}

function resolveAdventureEvent(event) {
  if (event.combat) {
    startCombat(event);
    return;
  }

  const techniqueManual = maybeGrantTechniqueManual(event.grantTechniqueChance);
  if (event.grantPill) {
    const key = `${event.grantPill}Pill`;
    state.inventory[key] = (state.inventory[key] ?? 0) + 1;
    addLog(`${event.text}${techniqueManual ? ` 另得《${techniqueManual.name}》x1。` : ""}`, event.category);
    return;
  }

  const result = applyEffects(event.effects ?? []);
  addLog(`${formatEventText(event.text, result)}${techniqueManual ? ` 另得《${techniqueManual.name}》x1。` : ""}`, event.category);
}

function startCombat(event) {
  const enemy = buildEnemyCombatStats(event);
  state.activeCombat = {
    eventId: event.id,
    enemy,
    playerStunned: false,
    enemyStunned: false,
    turn: "player",
    messages: [`遭遇${event.name}，战斗展开。`],
  };
  addLog(`遭遇${event.name}，战斗面板已展开。`, "combat");
}

function playerCombatStats() {
  const stage = progressStage();
  return {
    name: state.name,
    hp: state.hp,
    hpMax: state.hpMax,
    attack: Math.floor(16 + stage * 2.2 + state.artifactLevel * 4),
    defense: Math.floor(4 + state.realmIndex * 3 + stage * 0.6),
    evasion: clamp(6 + totalBonus("combatWinBonus") * 0.5, 0, 40),
    crit: clamp(8 + state.artifactLevel * 1.5 + totalBonus("combatWinBonus"), 0, 50),
    lifesteal: 3,
    stun: clamp(5 + state.artifactLevel, 0, 35),
  };
}

function buildEnemyCombatStats(event) {
  const stage = progressStage();
  const difficulty = clamp(70 - (event.combat?.winRate ?? 60), 0, 35);
  const hpMax = Math.floor(46 + stage * 10 + difficulty * 2);
  return {
    name: event.name,
    hp: hpMax,
    hpMax,
    attack: Math.floor(10 + stage * 2 + difficulty * 0.5),
    defense: Math.floor(3 + state.realmIndex * 3 + difficulty * 0.25),
    evasion: clamp(5 + difficulty * 0.2, 0, 30),
    crit: clamp(6 + difficulty * 0.25, 0, 35),
    lifesteal: 0,
    stun: 0,
  };
}

function combatAttack() {
  if (!state.activeCombat) return;
  if (!beginPlayerCombatAction()) return;
  const player = playerCombatStats();
  const enemy = state.activeCombat.enemy;
  pushCombatMessage(performCombatStrike(player, enemy, "player"));

  if (enemy.hp <= 0) {
    finishCombat(true);
    afterAction();
    return;
  }

  scheduleEnemyCombatTurn();
}

function enemyCombatTurn() {
  if (!state.activeCombat) return;
  if (state.activeCombat.enemyStunned) {
    state.activeCombat.enemyStunned = false;
    pushCombatMessage(`${state.activeCombat.enemy.name}被眩晕压制，本回合无法反击。`);
    return;
  }

  const enemy = state.activeCombat.enemy;
  const player = playerCombatStats();
  pushCombatMessage(performCombatStrike(enemy, player, "enemy"));

  if (state.hp <= 1) finishCombat(false);
}

function performCombatStrike(attacker, defender, side) {
  const defenderName = side === "player" ? defender.name : state.name;
  if (chance(defender.evasion)) return `${defenderName}身法一转，闪过了${attacker.name}的攻击。`;

  const crit = chance(attacker.crit);
  const baseDamage = Math.max(1, attacker.attack - defender.defense);
  const damage = Math.max(1, Math.floor(baseDamage * (crit ? 1.8 : 1) * roll(85, 115) / 100));
  const lifesteal = Math.floor(damage * attacker.lifesteal / 100);
  const stunned = chance(attacker.stun);

  if (side === "player") {
    defender.hp = clamp(defender.hp - damage, 0, defender.hpMax);
    if (lifesteal) state.hp = clamp(state.hp + lifesteal, 1, state.hpMax);
    if (stunned) state.activeCombat.enemyStunned = true;
  } else {
    state.hp = clamp(state.hp - damage, 1, state.hpMax);
  }

  return `${attacker.name}${crit ? "暴击" : "攻击"}${defenderName}，造成 ${damage} 伤害${lifesteal ? `，吸血 +${lifesteal}` : ""}${stunned ? "，并造成眩晕" : ""}。`;
}

function combatFlee() {
  if (!state.activeCombat) return;
  if (!beginPlayerCombatAction()) return;
  const fleeRate = clamp(55 + playerCombatStats().evasion * 0.5 - state.activeCombat.enemy.evasion * 0.3, 35, 85);
  if (chance(fleeRate)) {
    const enemyName = state.activeCombat.enemy.name;
    state.activeCombat = null;
    addLog(`你避开${enemyName}锋芒，成功脱离战斗。`, "combat");
    afterAction();
    return;
  }

  pushCombatMessage(`脱身失败，被${state.activeCombat.enemy.name}追上。`);
  scheduleEnemyCombatTurn();
}

function combatUsePill(kind) {
  if (!state.activeCombat) return;
  const pill = ITEMS.pills[kind];
  const key = `${kind}Pill`;
  if (!pill?.apply) {
    pushCombatMessage("该道具暂不能在战斗中使用。");
    afterAction();
    return;
  }
  if ((state.inventory[key] ?? 0) <= 0) {
    pushCombatMessage(`背包中没有${pill.name}。`);
    afterAction();
    return;
  }
  if (!beginPlayerCombatAction()) return;

  state.inventory[key] -= 1;
  const result = pill.apply(state, helpers) ?? {};
  pushCombatMessage(result.gain ? `服用${pill.name}，恢复/增长 ${result.gain}。` : `服用${pill.name}。`);
  scheduleEnemyCombatTurn();
}

function beginPlayerCombatAction() {
  if (!state.activeCombat) return false;
  if ((state.activeCombat.turn ?? "player") !== "player") {
    pushCombatMessage("敌方回合尚未结束，不能连续行动。");
    render();
    return false;
  }
  state.activeCombat.turn = "enemy";
  return true;
}

function scheduleEnemyCombatTurn() {
  afterAction();
  if (combatTurnTimer) clearTimeout(combatTurnTimer);
  combatTurnTimer = setTimeout(() => {
    combatTurnTimer = null;
    if (!state?.activeCombat) return;
    enemyCombatTurn();
    if (state.activeCombat) state.activeCombat.turn = "player";
    afterAction();
  }, 360);
}

function finishCombat(won) {
  const combat = state.activeCombat;
  const event = EVENTS.find((item) => item.id === combat?.eventId);
  if (!event) {
    state.activeCombat = null;
    return;
  }

  if (won) {
    const result = applyEffects(event.combat.win);
    addLog(formatEventText(event.text, result), event.category);
  } else {
    addLog(`你败于${event.name}，重伤遁走，气血只余一线。`, event.category);
  }
  state.activeCombat = null;
}

function pushCombatMessage(text) {
  if (!state.activeCombat) return;
  state.activeCombat.messages.unshift(text);
  state.activeCombat.messages = state.activeCombat.messages.slice(0, 6);
}

function maybeGrantTechniqueManual(chanceRate = 0) {
  if (!chanceRate || !chance(chanceRate)) return null;
  const candidates = Object.entries(TECHNIQUES)
    .filter(([id]) => !state.techniques[id])
    .map(([id, technique]) => ({ id, ...technique }));
  if (!candidates.length) return null;
  const technique = candidates[roll(0, candidates.length - 1)];
  state.inventory.techniqueManuals[technique.id] = (state.inventory.techniqueManuals[technique.id] ?? 0) + 1;
  return technique;
}

function applyEffects(effects) {
  const result = {};
  for (const effect of effects) {
    if (effect.chance && !chance(effect.chance)) continue;
    let amount = roll(effect.min, effect.max);
    if (effect.scale === "resource") amount = Math.floor(amount * BALANCE.formulas.resourceScale(state.realmIndex, state.layer));
    if (effect.scale === "combat") amount = Math.floor(amount * BALANCE.formulas.combatScale(state.realmIndex, state.layer));
    const before = state[effect.resource] ?? 0;
    let after = before + amount;
    if (effect.clampTo) after = clamp(after, 0, state[effect.clampTo]);
    if (effect.clampMin !== undefined) after = Math.max(effect.clampMin, after);
    if (effect.resource === "innerDemon") after = clamp(after, 0, Number.MAX_SAFE_INTEGER);
    state[effect.resource] = after;
    result[effect.resource] = Math.abs(after - before);
    result[`${effect.resource}Signed`] = after - before;
  }
  return result;
}

function formatEventText(template, result) {
  let text = template || "无事发生。";
  for (const [key, value] of Object.entries(result)) {
    text = text.replaceAll(`{${key}}`, fmt(value));
  }
  for (const key of ["forgeMaterials", "beastBones", "innerDemon"]) {
    const signed = result[`${key}Signed`];
    const value = result[key];
    const label = { forgeMaterials: "炼器材料", beastBones: "妖兽骨", innerDemon: "心魔" }[key];
    const fragment = value ? `，${label} ${signed >= 0 ? "+" : "-"}${fmt(value)}` : "";
    text = text.replaceAll(`{${key}Text}`, fragment);
  }
  return text.replace(/\{\w+\}/g, "0");
}

function refinePill(kind) {
  const pill = ITEMS.pills[kind];
  if (!pill) return;
  const recipe = pill.recipe;
  if (state.herbs < recipe.herbs || state.spiritStones < recipe.spiritStones) {
    return failAction(`材料不足，无法炼制${pill.name}。`, "alchemy");
  }

  state.herbs -= recipe.herbs;
  state.spiritStones -= recipe.spiritStones;
  if (chance(alchemyRate())) {
    const key = `${kind}Pill`;
    state.inventory[key] = (state.inventory[key] ?? 0) + 1;
    addLog(`丹炉火候正好，炼成${pill.name} x1。`, "alchemy");
  } else {
    addLog(`炉中灵焰倒卷，${pill.name}炼制失败，材料尽毁。`, "alchemy");
  }
  afterAction();
}

function usePill(kind) {
  const pill = ITEMS.pills[kind];
  const key = `${kind}Pill`;
  if (!pill?.apply) return;
  if ((state.inventory[key] ?? 0) <= 0) return failAction(`背包中没有${pill.name}。`, "inventory");

  state.inventory[key] -= 1;
  const result = pill.apply(state, helpers) ?? {};
  addLog(result.gain ? `${pill.useText.replace("增长", `+${result.gain}`)}` : pill.useText, "inventory");
  afterAction();
}

function chooseTalent(id) {
  if (!TALENTS[id] || state.talents.includes(id)) return;
  state.talents.push(id);
  state.pendingTalentOptions = [];
  addLog(`命格显化，你获得先天天赋「${TALENTS[id].name}」。`, "talent");
  afterAction();
}

function learnTechnique(id) {
  const technique = TECHNIQUES[id];
  if (!technique) return;
  if (state.techniques[id]) return failAction(`你已学会${technique.name}。`, "inventory");
  const count = state.inventory.techniqueManuals[id] ?? 0;
  if (count <= 0) return failAction(`背包中没有《${technique.name}》。`, "inventory");

  state.inventory.techniqueManuals[id] -= 1;
  state.techniques[id] = 1;
  addLog(`你参悟《${technique.name}》，掌握${technique.school}。`, "technique");
  afterAction();
}

function switchTechnique(id) {
  if (!TECHNIQUES[id] || !state.techniques[id]) return;
  state.currentTechniqueId = id;
  addLog(`你改修${TECHNIQUES[id].name}，当前功法为${techniqueRankName()}。`, "technique");
  afterAction();
}

function upgradeTechnique(id) {
  const technique = TECHNIQUES[id];
  if (!technique) return;
  const level = state.techniques[id] ?? 1;
  if (!state.techniques[id]) return failAction(`尚未学会${technique.name}，需先在背包中参悟功法书。`, "technique");
  const cost = BALANCE.techniqueUpgradeCosts[level - 1];
  if (!cost) return failAction(`${technique.name}已至当前版本上限。`, "technique");
  if (state.spiritStones < cost) return failAction(`灵石不足，${technique.name}升阶需要 ${cost} 灵石。`, "technique");

  state.spiritStones -= cost;
  state.techniques[id] = level + 1;
  addLog(`${technique.name}升至${techniqueRankName(level + 1)}，${technique.school}更进一步。`, "technique");
  afterAction();
}

function upgradeCave() {
  const cost = BALANCE.caveUpgradeCosts[state.caveLevel - 1];
  if (!cost) return failAction("洞府已达当前版本上限。", "cave");
  if (state.spiritStones < cost) return failAction(`灵石不足，升级洞府需要 ${cost} 灵石。`, "cave");

  const beforeRate = auraPerSecond();
  state.spiritStones -= cost;
  state.caveLevel += 1;
  state.auraMax = BALANCE.formulas.auraMax(state.caveLevel, state.realmIndex);
  const afterRate = auraPerSecond();
  addLog(`你重布聚灵纹，洞府升至 ${state.caveLevel} 阶，灵气上限提高，聚灵速率 ${formatEffectNumber(beforeRate)} -> ${formatEffectNumber(afterRate)} / 秒。`, "cave");
  afterAction();
}

function upgradeArtifact() {
  const cost = BALANCE.artifactUpgradeCosts[state.artifactLevel - 1];
  if (!cost) return failAction("本命法器已达当前版本上限。", "equipment");
  if (state.spiritStones < cost) return failAction(`灵石不足，祭炼本命法器需要 ${cost} 灵石。`, "equipment");

  state.spiritStones -= cost;
  state.artifactLevel += 1;
  addLog(`剑鸣如鹤，本命法器晋为 ${artifactName()} ${state.artifactLevel} 阶。`, "equipment");
  afterAction();
}

function failAction(message, type) {
  addLog(message, type);
  render();
}

function afterAction() {
  render();
  saveGame();
}

function actionTooltip(action) {
  const tooltips = {
    cultivate: `消耗 20 灵气，获得约 ${fmt(BALANCE.formulas.manualCultivationGain(state.caveLevel, progressStage(), 0, totalBonus("manualCultivationPercent")))} 修为。受洞府、功法和天赋影响。`,
    breakthrough: `修为满且气血不少于 50% 时可突破。当前成功率 ${breakthroughRate(state.inventory.breakthroughPill > 0)}%，失败后破境感悟 +5%。`,
    adventure: `消耗 ${formatEffectNumber(Math.max(1, 10 - totalBonus("adventureHpReduction")))} 气血，触发随机历练事件，可获得灵石、药材、材料、丹药和功法书。`,
    rest: `消耗 30 灵气，恢复 20 气血，并降低 ${formatEffectNumber(1 + totalBonus("innerDemonRecovery"))} 点心魔。`,
    upgradeCave: `消耗 ${BALANCE.caveUpgradeCosts[state.caveLevel - 1] ?? "已满级"} 灵石。提高灵气上限和聚灵速率；当前 ${formatEffectNumber(auraPerSecond())} / 秒。`,
    upgradeArtifact: `消耗 ${BALANCE.artifactUpgradeCosts[state.artifactLevel - 1] ?? "已满级"} 灵石。提高历练战斗胜率和突破率。`,
  };
  return tooltips[action] ?? "";
}

function refreshStaticTooltips() {
  const mappings = {
    toggleAuto: `开启后每秒尝试自动修炼：灵气 >= 12 时消耗 12 灵气并获得修为。当前聚灵速率 ${formatEffectNumber(auraPerSecond())} / 秒。`,
    saveNow: "立即把当前角色、背包、功法、天赋和日志写入浏览器 localStorage。",
    resetSave: "删除本地存档并回到创建角色。此操作不可撤销。",
    cultivate: actionTooltip("cultivate"),
    breakthrough: actionTooltip("breakthrough"),
    adventure: actionTooltip("adventure"),
    rest: actionTooltip("rest"),
    upgradeCave: actionTooltip("upgradeCave"),
    upgradeArtifact: actionTooltip("upgradeArtifact"),
  };

  for (const [id, title] of Object.entries(mappings)) {
    const element = $(id);
    if (element) element.title = title;
  }
}

function renderInventoryRows() {
  const renderers = {
    pills: renderPillInventoryRows,
    techniques: renderTechniqueManualInventoryRows,
    materials: renderMaterialInventoryRows,
    equipment: renderEquipmentInventoryRows,
    quest: renderQuestInventoryRows,
  };
  return (renderers[activeInventoryTab] ?? renderers.pills)();
}

function renderInventoryTabs() {
  return INVENTORY_TABS.map((tab) => `
    <button class="inventory-tab ${activeInventoryTab === tab.id ? "active" : ""}" data-inventory-tab="${tab.id}" role="tab" title="${inventoryTabTooltip(tab.id)}">
      ${tab.label}
    </button>
  `).join("");
}

function inventoryTabTooltip(tabId) {
  const tooltips = {
    pills: "丹药和消耗品。可在这里服用恢复、修炼、静心类丹药；破境丹会在突破时自动消耗。",
    techniques: "功法书。历练、拜师或宗门传功获得，参悟后消耗书籍并解锁对应功法。",
    materials: "炼丹、炼器和后续培养用材料。当前包括药材、炼器材料、妖兽骨。",
    equipment: "装备和法宝。后续可在这里穿戴、卸下或分解。",
    quest: "任务物品、书信和特殊信物。后续宗门、拜师、剧情事件会使用。",
  };
  return tooltips[tabId] ?? "";
}

function renderPillInventoryRows() {
  return Object.entries(ITEMS.pills).map(([kind, pill]) => {
    const count = state.inventory[`${kind}Pill`] ?? 0;
    const canUse = Boolean(pill.apply);
    const action = canUse
      ? `<button class="inventory-use" data-use-pill="${kind}" title="${pill.useText}" ${count <= 0 ? "disabled" : ""}>使用</button>`
      : `<small class="inventory-note">突破时自动消耗</small>`;

    return `
      <div class="inventory-row inventory-item-row">
        <span>${pill.name}</span>
        <div class="inventory-controls">
          <strong>x${fmt(count)}</strong>
          ${action}
        </div>
      </div>
    `;
  }).join("");
}

function renderTechniqueManualInventoryRows() {
  const rows = Object.entries(TECHNIQUES).map(([id, technique]) => {
    const count = state.inventory.techniqueManuals[id] ?? 0;
    const learned = Boolean(state.techniques[id]);
    const action = learned
      ? `<small class="inventory-note">已学会</small>`
      : `<button class="inventory-use" data-learn-technique="${id}" title="消耗 1 本《${technique.name}》，解锁${technique.school}。${technique.description}" ${count <= 0 ? "disabled" : ""}>参悟</button>`;

    return `
      <div class="inventory-row inventory-item-row">
        <span>《${technique.name}》<small>${technique.school}</small></span>
        <div class="inventory-controls">
          <strong>x${fmt(count)}</strong>
          ${action}
        </div>
      </div>
    `;
  }).join("");
  return rows || renderEmptyInventory("暂无功法书");
}

function renderMaterialInventoryRows() {
  return RESOURCE_INVENTORY_ITEMS.map((item) => `
    <div class="inventory-row">
      <span>${item.label}</span>
      <strong>x${fmt(item.getValue() ?? 0)}</strong>
    </div>
  `).join("");
}

function renderEquipmentInventoryRows() {
  if (!state.equipment.length) return renderEmptyInventory("暂无装备");
  return state.equipment.map((item) => `
    <div class="inventory-row">
      <span>${item.name ?? "未知装备"}</span>
      <strong>${item.quality ?? "普通"}</strong>
    </div>
  `).join("");
}

function renderQuestInventoryRows() {
  return renderEmptyInventory("暂无任务物品");
}

function renderEmptyInventory(text) {
  return `<div class="inventory-empty">${text}</div>`;
}

function renderTechniqueRows() {
  const learned = Object.entries(TECHNIQUES).filter(([id]) => state.techniques[id]);
  if (!learned.length) return `<div class="placeholder-panel"><h3>尚未学会功法</h3><p>可在背包的“功法”分类中参悟功法书。</p></div>`;

  return learned.map(([id, technique]) => {
    const level = state.techniques[id] ?? 1;
    const cost = BALANCE.techniqueUpgradeCosts[level - 1];
    const active = state.currentTechniqueId === id;
    const effects = formatTechniqueEffects(technique, level);
    return `
      <article class="technique-card ${active ? "active" : ""}">
        <div>
          <p class="technique-school">${technique.school}</p>
          <h3>${technique.name} <small>${techniqueRankName(level)}</small></h3>
          <p>${technique.description}</p>
          <p class="technique-tradeoff">${technique.tradeoff}</p>
          <p class="technique-effects">${effects}</p>
        </div>
        <div class="technique-actions">
          <button data-technique-select="${id}" title="切换为主修功法，立刻改用该功法的数值加成。" ${active ? "disabled" : ""}>${active ? "主修中" : "主修"}</button>
          <button data-technique-upgrade="${id}" title="${cost ? `消耗 ${cost} 灵石，使${technique.name}从${techniqueRankName(level)}升至${techniqueRankName(level + 1)}，每阶都会提高该功法加成。` : "该功法已达到当前版本最高阶。"}" ${cost ? "" : "disabled"}>${cost ? `升阶 ${cost} 灵石` : "已满阶"}</button>
        </div>
      </article>
    `;
  }).join("");
}

function renderTalentRows() {
  if (!state.talents.length) {
    const options = state.pendingTalentOptions.length ? state.pendingTalentOptions : pickTalentIds(3);
    state.pendingTalentOptions = options;
    return `
      <div class="placeholder-panel">
        <h3>先天天赋未定</h3>
        <p>旧存档可补领 1 个先天天赋，选择后不可更改。</p>
      </div>
      ${renderTalentOptionCards(options, "data-talent-choose")}
    `;
  }

  return state.talents.map((id) => {
    const talent = TALENTS[id];
    if (!talent) return "";
    return `
      <article class="talent-card">
        <p class="talent-quality">${talent.quality} · 先天</p>
        <h3>${talent.name}</h3>
        <p>${talent.description}</p>
        <p class="talent-effects">${formatEffects(talent.effects)}</p>
      </article>
    `;
  }).join("");
}

function renderTalentOptionCards(ids, attributeName) {
  return ids.map((id) => {
    const talent = TALENTS[id];
    return `
      <article class="talent-card">
        <p class="talent-quality">${talent.quality} · 先天</p>
        <h3>${talent.name}</h3>
        <p>${talent.description}</p>
        <p class="talent-effects">${formatEffects(talent.effects)}</p>
        <button class="talent-pick" ${attributeName}="${id}" title="选择后写入角色命格，当前版本不可更改。">选择天赋</button>
      </article>
    `;
  }).join("");
}

function renderCombatPanel() {
  if (!state.activeCombat) return "";
  const player = playerCombatStats();
  const enemy = state.activeCombat.enemy;
  const healingCount = state.inventory.healingPill ?? 0;
  const canAct = (state.activeCombat.turn ?? "player") === "player";
  const turnText = canAct ? "你的回合" : "敌方回合";

  return `
    <div class="combat-header">
      <div>
        <strong>${enemy.name}</strong>
        <small>${turnText}</small>
      </div>
      <span>${fmt(enemy.hp)} / ${fmt(enemy.hpMax)}</span>
    </div>
    <div class="combat-hp">
      <span style="width: ${clamp((enemy.hp / enemy.hpMax) * 100, 0, 100)}%"></span>
    </div>
    <div class="combat-stats">
      <span title="攻击影响基础伤害。">攻 ${fmt(player.attack)} / ${fmt(enemy.attack)}</span>
      <span title="防御会抵消对方攻击。">防 ${fmt(player.defense)} / ${fmt(enemy.defense)}</span>
      <span title="闪避可完全规避一次攻击。">闪 ${formatEffectNumber(player.evasion)}% / ${formatEffectNumber(enemy.evasion)}%</span>
      <span title="暴击约造成 1.8 倍伤害。">暴 ${formatEffectNumber(player.crit)}% / ${formatEffectNumber(enemy.crit)}%</span>
      <span title="吸血按造成伤害比例恢复气血。">吸 ${formatEffectNumber(player.lifesteal)}%</span>
      <span title="眩晕成功后目标下一回合无法行动。">晕 ${formatEffectNumber(player.stun)}%</span>
    </div>
    <div class="combat-actions">
      <button data-combat-action="attack" title="进行一次攻击。每个玩家回合只能选择一个动作。" ${canAct ? "" : "disabled"}>攻击</button>
      <button data-combat-action="heal" title="消耗 1 枚回元丹。服药也占用本回合动作。" ${canAct && healingCount > 0 ? "" : "disabled"}>服回元丹 x${fmt(healingCount)}</button>
      <button data-combat-action="flee" title="尝试逃跑。逃跑也占用本回合动作，失败会承受反击。" ${canAct ? "" : "disabled"}>逃跑</button>
    </div>
    <div class="combat-messages">
      ${state.activeCombat.messages.map((message) => `<p>${message}</p>`).join("")}
    </div>
  `;
}

function renderLogList() {
  const logElement = $("log");
  const signature = state.logs.map((item) => `${item.at}:${item.type}:${item.text}`).join("|");
  if (signature === renderedLogSignature) return;

  const previousScrollTop = logElement.scrollTop;
  const wasAtLatest = Math.abs(previousScrollTop) < 4;
  logElement.innerHTML = state.logs.map((item) => {
    const time = new Date(item.at).toLocaleTimeString("zh-CN", { hour: "2-digit", minute: "2-digit", second: "2-digit" });
    return `<div class="log-entry"><time>${time}</time>${item.text}</div>`;
  }).join("");
  renderedLogSignature = signature;

  logElement.scrollTop = wasAtLatest ? 0 : previousScrollTop;
}

function formatTechniqueEffects(technique, level) {
  const scaledEffects = Object.fromEntries(
    Object.entries(technique.effects).map(([key, perLevel]) => [key, perLevel * level]),
  );
  return formatEffects(scaledEffects);
}

function formatEffects(effects) {
  const labels = {
    manualCultivationPercent: "闭关修为",
    autoCultivationPercent: "挂机修为",
    auraRegenBonus: "灵气恢复",
    combatWinBonus: "战斗胜率",
    breakthroughBonus: "突破率",
    adventureHpReduction: "历练气血消耗",
    alchemyBonus: "炼丹成功率",
    innerDemonRecovery: "调息心魔恢复",
  };

  return Object.entries(effects).map(([key, value]) => {
    if (key.endsWith("Percent") || key === "auraRegenBonus") return `${labels[key]} +${Math.round(value * 100)}%`;
    if (key === "adventureHpReduction") return `${labels[key]} -${formatEffectNumber(value)}`;
    return `${labels[key]} +${formatEffectNumber(value)}${key.includes("Bonus") ? "%" : ""}`;
  }).join("，");
}

function formatEffectNumber(value) {
  return Number.isInteger(value) ? fmt(value) : value.toLocaleString("zh-CN", { maximumFractionDigits: 1 });
}

function render() {
  refreshStaticTooltips();
  $("toggleAuto").textContent = state.autoCultivation ? "关闭挂机修炼" : "开启挂机修炼";
  $("alchemyRate").textContent = `成功率 ${alchemyRate()}%`;

  $("stats").innerHTML = [
    ["角色", state.name],
    ["境界", realmName()],
    ["灵石", fmt(state.spiritStones)],
    ["心魔", fmt(state.innerDemon)],
    ["洞府", `${state.caveLevel} 阶`],
    ["聚灵速率", `${formatEffectNumber(auraPerSecond())} / 秒`],
    ["本命法器", `${artifactName()} ${state.artifactLevel} 阶`],
    ["主修功法", `${currentTechnique().name} ${techniqueRankName()}`],
    ["突破率", `${breakthroughRate(state.inventory.breakthroughPill > 0)}%`],
    ["破境感悟", `+${fmt(state.breakthroughFailBonus)}%`],
  ].map(([label, value]) => `<div class="stat-row"><span>${label}</span><strong>${value}</strong></div>`).join("");

  setProgress("cultivation", state.cultivation, state.cultivationMax);
  setProgress("aura", state.aura, state.auraMax);
  setProgress("hp", state.hp, state.hpMax);

  $("inventory").innerHTML = renderInventoryRows();
  $("inventoryTabs").innerHTML = renderInventoryTabs();
  $("combatPanel").hidden = !state.activeCombat;
  $("combatPanel").innerHTML = renderCombatPanel();
  $("techniques").innerHTML = renderTechniqueRows();
  $("talents").innerHTML = renderTalentRows();

  renderLogList();
}

function setProgress(prefix, value, max) {
  const percent = `${clamp((value / max) * 100, 0, 100)}%`;
  $(`${prefix}Text`).textContent = `${fmt(value)} / ${fmt(max)}`;
  $(`${prefix}Bar`).style.width = percent;
}

function bindEvents() {
  $("toggleAuto").addEventListener("click", () => {
    state.autoCultivation = !state.autoCultivation;
    addLog(state.autoCultivation ? "你盘膝入定，开始挂机修炼。" : "你收摄心神，停止挂机修炼。", "cultivation");
    afterAction();
  });
  $("saveNow").addEventListener("click", () => {
    addLog("存档灵印已刻入本地。", "system");
    render();
    saveGame();
  });
  $("resetSave").addEventListener("click", () => {
    if (!confirm("确认删除本地存档并重开一世？")) return;
    localStorage.removeItem(SAVE_KEY);
    localStorage.removeItem(LEGACY_SAVE_KEY);
    state = null;
    stopGameLoop();
    showCreateScreen();
  });
  $("cultivate").addEventListener("click", cultivate);
  $("breakthrough").addEventListener("click", breakthrough);
  $("adventure").addEventListener("click", adventure);
  $("rest").addEventListener("click", rest);
  $("upgradeCave").addEventListener("click", upgradeCave);
  $("upgradeArtifact").addEventListener("click", upgradeArtifact);
  $("inventory").addEventListener("click", (event) => {
    const pillButton = event.target.closest("[data-use-pill]");
    if (pillButton) {
      usePill(pillButton.dataset.usePill);
      return;
    }
    const techniqueButton = event.target.closest("[data-learn-technique]");
    if (techniqueButton) learnTechnique(techniqueButton.dataset.learnTechnique);
  });
  $("inventoryTabs").addEventListener("click", (event) => {
    const button = event.target.closest("[data-inventory-tab]");
    if (!button) return;
    activeInventoryTab = button.dataset.inventoryTab;
    render();
  });
  $("combatPanel").addEventListener("click", (event) => {
    const button = event.target.closest("[data-combat-action]");
    if (!button) return;
    const action = button.dataset.combatAction;
    if (action === "attack") combatAttack();
    if (action === "heal") combatUsePill("healing");
    if (action === "flee") combatFlee();
  });
  $("techniques").addEventListener("click", (event) => {
    const selectButton = event.target.closest("[data-technique-select]");
    if (selectButton) {
      switchTechnique(selectButton.dataset.techniqueSelect);
      return;
    }
    const upgradeButton = event.target.closest("[data-technique-upgrade]");
    if (upgradeButton) upgradeTechnique(upgradeButton.dataset.techniqueUpgrade);
  });
  $("talents").addEventListener("click", (event) => {
    const button = event.target.closest("[data-talent-choose]");
    if (!button) return;
    chooseTalent(button.dataset.talentChoose);
  });
  document.querySelectorAll("[data-pill]").forEach((button) => {
    button.addEventListener("click", () => refinePill(button.dataset.pill));
  });
  document.querySelectorAll("[data-tab]").forEach((button) => {
    button.addEventListener("click", () => switchTab(button.dataset.tab));
  });
}

function switchTab(tabName) {
  document.querySelectorAll("[data-tab]").forEach((button) => {
    button.classList.toggle("active", button.dataset.tab === tabName);
  });
  document.querySelectorAll("[data-tab-panel]").forEach((panel) => {
    panel.classList.toggle("active", panel.dataset.tabPanel === tabName);
  });
}

function bindCreateEvents() {
  rollCreateTalentOptions();
  $("createForm").addEventListener("submit", (event) => {
    event.preventDefault();
    const selectedTalent = document.querySelector("input[name='createTalent']:checked")?.value;
    state = createCharacter($("characterName").value, selectedTalent);
    startGame(false);
  });
}

function rollCreateTalentOptions() {
  createTalentOptions = pickTalentIds(3);
  renderCreateTalentOptions();
}

function pickTalentIds(count) {
  const ids = Object.keys(TALENTS);
  const pool = [...ids];
  const picked = [];
  while (pool.length && picked.length < count) {
    const index = Math.floor(Math.random() * pool.length);
    picked.push(pool.splice(index, 1)[0]);
  }
  return picked;
}

function renderCreateTalentOptions() {
  $("createTalents").innerHTML = createTalentOptions.map((id, index) => {
    const talent = TALENTS[id];
    return `
      <label class="create-talent-option">
        <input type="radio" name="createTalent" value="${id}" ${index === 0 ? "checked" : ""} />
        <span title="${talent.description} 效果：${formatEffects(talent.effects)}">
          <strong>${talent.name} <small>${talent.quality}</small></strong>
          <em>${talent.description}</em>
          <b>${formatEffects(talent.effects)}</b>
        </span>
      </label>
    `;
  }).join("");
}

function showCreateScreen() {
  renderedLogSignature = "";
  $("characterName").value = "";
  rollCreateTalentOptions();
  $("createScreen").hidden = false;
  $("gameApp").hidden = true;
  $("characterName").focus();
}

function showGameScreen() {
  $("createScreen").hidden = true;
  $("gameApp").hidden = false;
}

function startGame(shouldApplyOfflineReward) {
  showGameScreen();
  if (shouldApplyOfflineReward) applyOfflineReward();
  renderedLogSignature = "";
  render();
  saveGame();
  startGameLoop();
}

function startGameLoop() {
  stopGameLoop();
  tickTimer = setInterval(tick, 1000);
  saveTimer = setInterval(saveGame, 15000);
}

function stopGameLoop() {
  if (tickTimer) clearInterval(tickTimer);
  if (saveTimer) clearInterval(saveTimer);
  if (combatTurnTimer) clearTimeout(combatTurnTimer);
  tickTimer = null;
  saveTimer = null;
  combatTurnTimer = null;
}

bindCreateEvents();
bindEvents();

if (state) {
  startGame(true);
} else {
  showCreateScreen();
}
