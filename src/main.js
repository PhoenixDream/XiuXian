const DATA = window.XIUXIAN_DATA;
const BALANCE = DATA.balance;
const ITEMS = DATA.items;
const TALENTS = DATA.talents;
const TECHNIQUES = DATA.techniques;
const COMPANIONS = DATA.companions;
const EVENTS = DATA.events;
const ADVENTURE_MAPS = DATA.adventureMaps;
const ENEMY_TYPES = DATA.enemyTypes;
const SAVE_KEY = "xiuxian-idle-save-dev";

let state = null;
let tickTimer = null;
let saveTimer = null;
let combatTurnTimer = null;
let autoCombatTimer = null;
let createTalentOptions = [];
let activeInventoryTab = "pills";
let renderedLogSignature = "";

const $ = (id) => document.getElementById(id);
const fmt = (value) => Math.floor(value).toLocaleString("zh-CN");
const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
const chance = (rate) => Math.random() * 100 < rate;
const roll = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;

const helpers = { clamp, roll, chance, addStatus, professionLevel };
const QUALITY_TIERS = ["白", "绿", "蓝", "紫", "橙", "红", "金"];
const TECHNIQUE_RANK_TIERS = ["入门", "小成", "大成", "圆满", "通玄", "化境"];
const RESOURCE_INVENTORY_ITEMS = [
  { label: "药材", getValue: () => state.herbs },
  { label: "清心草", getValue: () => state.clearMindHerb },
  { label: "赤血藤", getValue: () => state.bloodVine },
  { label: "炼器材料", getValue: () => state.forgeMaterials },
  { label: "寒铁矿", getValue: () => state.coldIron },
  { label: "精铁", getValue: () => state.refinedIron },
  { label: "灵木", getValue: () => state.spiritWood },
  { label: "妖兽骨", getValue: () => state.beastBones },
  { label: "妖兽皮", getValue: () => state.beastHide },
  { label: "羽翎", getValue: () => state.feather },
  { label: "妖丹", getValue: () => state.demonCore },
  { label: "玄铁", getValue: () => state.mysticIron },
  { label: "地火晶", getValue: () => state.earthfireCrystal },
  { label: "蛟鳞", getValue: () => state.floodDragonScale },
  { label: "魂玉", getValue: () => state.soulJade },
  { label: "阴魂珠", getValue: () => state.yinSoulPearl },
  { label: "虚灵砂", getValue: () => state.voidSand },
  { label: "界石", getValue: () => state.worldStone },
  { label: "宗门贡献", getValue: () => state.sectContribution },
  { label: "功法残页", getValue: () => state.techniquePage },
  { label: "秘境令", getValue: () => state.secretRealmToken },
  { label: "灵宠蛋", getValue: () => state.petEgg },
];
const INVENTORY_TABS = [
  { id: "pills", label: "丹药" },
  { id: "techniques", label: "功法" },
  { id: "materials", label: "材料" },
  { id: "equipment", label: "装备" },
  { id: "quest", label: "任务" },
];
const RESOURCE_LABELS = {
  herbs: "药材",
  clearMindHerb: "清心草",
  bloodVine: "赤血藤",
  spiritStones: "灵石",
  forgeMaterials: "炼器材料",
  coldIron: "寒铁矿",
  refinedIron: "精铁",
  spiritWood: "灵木",
  beastBones: "妖兽骨",
  beastHide: "妖兽皮",
  feather: "羽翎",
  demonCore: "妖丹",
  mysticIron: "玄铁",
  earthfireCrystal: "地火晶",
  floodDragonScale: "蛟鳞",
  soulJade: "魂玉",
  yinSoulPearl: "阴魂珠",
  voidSand: "虚灵砂",
  worldStone: "界石",
  sectContribution: "宗门贡献",
  techniquePage: "功法残页",
  secretRealmToken: "秘境令",
  petEgg: "灵宠蛋",
};
const PROFESSION_DEFS = {
  alchemy: { name: "炼丹", baseRate: 66, expPerLevel: 80 },
  forging: { name: "炼器", baseRate: 58, expPerLevel: 90 },
  talisman: { name: "符箓", baseRate: 54, expPerLevel: 100 },
  formation: { name: "阵法", baseRate: 52, expPerLevel: 120 },
};
const STATUS_DEFS = {
  swiftStep: { name: "轻身", description: "闪避 +8%，持续 3 次行动。", effects: { combatEvasionBonus: 8 }, remainingActions: 3 },
  marrowHeat: { name: "洗髓余热", description: "闭关修为 +8%，心魔恢复 -1，持续 5 次行动。", effects: { manualCultivationPercent: 0.08, innerDemonRecovery: -1 }, remainingActions: 5 },
  solidGuard: { name: "固元护体", description: "防御 +3，持续 5 次行动。", effects: { combatDefenseBonus: 3 }, remainingActions: 5 },
  soulNourished: { name: "养魂", description: "突破率 +3%，持续 4 次行动。", effects: { breakthroughBonus: 3 }, remainingActions: 4 },
  breathRegeneration: { name: "调息回元", description: "气血恢复速度 +180%，持续 90 秒。", effects: { hpRegenBonus: 1.8 }, remainingSeconds: 90 },
};
const TASK_DEFS = [
  { id: "main_lq_road", type: "main", title: "主线：散修入道", realm: 0, kind: "adventures", target: 3, reward: { spiritStones: 45, herbs: 3 }, text: "完成 3 次历练，寻到稳定修炼资源。" },
  { id: "main_lq_foundation", type: "main", title: "主线：炼气有成", realm: 0, kind: "combatWins", target: 2, reward: { beastBones: 2, spiritStones: 60 }, text: "赢得 2 场战斗，证明自己能在山野立足。" },
  { id: "main_zj_sect", type: "main", title: "主线：拜入山门", realm: 1, kind: "adventures", target: 8, reward: { sectContribution: 35, spiritStones: 100 }, text: "筑基后完成历练，积累宗门贡献。" },
  { id: "main_jd_trial", type: "main", title: "主线：金丹试炼", realm: 2, kind: "combatWins", target: 10, reward: { demonCore: 1, secretRealmToken: 1 }, text: "战胜强敌，获得秘境资格。" },
  { id: "side_alchemy", type: "side", title: "支线：初试丹火", realm: 0, kind: "alchemyCrafts", target: 1, reward: { herbs: 4, spiritStones: 30 }, text: "炼制 1 次丹药，建立恢复循环。" },
  { id: "side_forge", type: "side", title: "支线：淬炼精铁", realm: 1, kind: "forgeCrafts", target: 1, reward: { refinedIron: 1, sectContribution: 15 }, text: "完成 1 次炼器，准备装备成长。" },
  { id: "daily_adventure", type: "daily", title: "日常：巡山采风", realm: 0, kind: "adventures", target: 5, reward: { herbs: 3, spiritStones: 25 }, text: "完成 5 次历练，领取基础补给。" },
  { id: "daily_alchemy", type: "daily", title: "日常：看炉添火", realm: 0, kind: "alchemyCrafts", target: 2, reward: { clearMindHerb: 1, spiritStones: 20 }, text: "炼制 2 次丹药，磨炼火候。" },
];
const ARTIFACT_TYPES = {
  sword: { name: "本命飞剑", names: ["铁木剑", "青钢剑", "赤霞剑", "玄霜剑", "紫电剑", "太乙剑"], effects: { combatCritBonus: 1.2, combatWinBonus: 0.8 } },
  seal: { name: "镇山印", names: ["青石印", "玄铁印", "镇岳印", "翻山印", "五岳印", "乾坤印"], effects: { combatDefenseBonus: 1.4, breakthroughBonus: 0.5 } },
  banner: { name: "玄魂幡", names: ["引魂幡", "玄阴幡", "摄魂幡", "万魂幡", "幽冥幡", "玄魂幡"], effects: { combatStunBonus: 1, innerDemonRecovery: 0.35 } },
  furnace: { name: "丹火炉", names: ["陶火炉", "青铜炉", "赤霞炉", "玄火炉", "太乙炉", "乾元炉"], effects: { alchemyBonus: 1.2, auraRegenBonus: 0.01 } },
};
const FORGE_RECIPES = {
  refinedIron: { name: "淬炼精铁", unlockRealm: 0, cost: { forgeMaterials: 2, coldIron: 1, spiritStones: 20 }, reward: "material" },
  talisman: { name: "炼镇魔护符", unlockRealm: 0, cost: { refinedIron: 1, clearMindHerb: 1, spiritStones: 50 }, equipment: ["镇魔护符", "符箓", "下品", { breakthroughBonus: 1, innerDemonRecovery: 0.5 }] },
  robe: { name: "制兽皮法衣", unlockRealm: 1, cost: { beastHide: 1, spiritWood: 1, spiritStones: 60 }, equipment: ["兽皮法衣", "法衣", "下品", { combatDefenseBonus: 2, adventureHpReduction: 0.5 }] },
  ring: { name: "炼寒铁灵戒", unlockRealm: 1, cost: { refinedIron: 1, coldIron: 1, spiritStones: 80 }, equipment: ["寒铁灵戒", "灵戒", "下品", { combatCritBonus: 1, auraRegenBonus: 0.02 }] },
  fireBlade: { name: "锻地火刃", unlockRealm: 2, cost: { mysticIron: 1, earthfireCrystal: 1, spiritStones: 160 }, equipment: ["地火刃", "武器", "中品", { combatCritBonus: 2, combatWinBonus: 1 }] },
  soulBell: { name: "炼养魂铃", unlockRealm: 3, cost: { soulJade: 1, yinSoulPearl: 1, spiritStones: 220 }, equipment: ["养魂铃", "符箓", "中品", { innerDemonRecovery: 1, breakthroughBonus: 2 }] },
};

state = loadState();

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
    clearMindHerb: 0,
    bloodVine: 0,
    forgeMaterials: init.forgeMaterials,
    coldIron: 0,
    refinedIron: 0,
    spiritWood: 0,
    beastBones: init.beastBones,
    beastHide: 0,
    feather: 0,
    demonCore: 0,
    mysticIron: 0,
    earthfireCrystal: 0,
    floodDragonScale: 0,
    soulJade: 0,
    yinSoulPearl: 0,
    voidSand: 0,
    worldStone: 0,
    sectContribution: 0,
    techniquePage: 0,
    secretRealmToken: 0,
    petEgg: 0,
    innerDemon: init.innerDemon,
    breakthroughFailBonus: 0,
    caveLevel: init.caveLevel,
    artifactLevel: init.artifactLevel,
    artifactType: "sword",
    alchemyFurnaceLevel: 0,
    autoCultivation: false,
    autoCombat: false,
    autoUseCombatPills: false,
    activeCombat: null,
    pendingCombatReward: null,
    activeAdventureMapId: "qingzhu",
    dailyStatuses: [],
    uniqueEventsTriggered: [],
    taskProgress: { adventures: 0, combatWins: 0, alchemyCrafts: 0, forgeCrafts: 0 },
    claimedTasks: [],
    professions: Object.fromEntries(Object.keys(PROFESSION_DEFS).map((id) => [id, { level: 1, exp: 0 }])),
    currentTechniqueId: "gathering",
    techniques: { gathering: 1 },
    inventory: {
      ...Object.fromEntries(Object.keys(ITEMS.pills).map((id) => [`${id}Pill`, 0])),
      healingPill: 1,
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
  const raw = localStorage.getItem(SAVE_KEY);
  if (!raw) return null;

  try {
    return JSON.parse(raw);
  } catch {
    localStorage.removeItem(SAVE_KEY);
    return null;
  }
}

function normalizeRealmLayer(realmIndex, layer) {
  const numericLayer = Number(layer) || 1;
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

function tierLabel(text, tierIndex, title = "") {
  const index = clamp(Number(tierIndex) || 0, 0, 9);
  return `<span class="tier-label tier-${index}"${title ? ` title="${title}"` : ""}>${text}</span>`;
}

function realmTierLabel(text = realmName(), realmIndex = state.realmIndex) {
  return tierLabel(text, realmIndex, "境界越高，阶级颜色越高。");
}

function qualityTierLabel(quality = "普通") {
  const index = Math.max(0, QUALITY_TIERS.indexOf(quality));
  return tierLabel(quality, index, "装备品质颜色。");
}

function techniqueTierLabel(rank) {
  const index = Math.max(0, TECHNIQUE_RANK_TIERS.indexOf(rank));
  return tierLabel(rank, index, "功法境界颜色。");
}

function companionTierLabel(pet) {
  return tierLabel(companionRealmName(pet), pet.realm, "宠物境界颜色。");
}

function rarityTierLabel(rarity = "common") {
  const tiers = { common: 0, uncommon: 1, rare: 2, epic: 3, legendary: 5 };
  const labels = { common: "普通", uncommon: "精良", rare: "稀有", epic: "史诗", legendary: "传说" };
  return tierLabel(labels[rarity] ?? rarity, tiers[rarity] ?? 0, "宠物稀有度颜色。");
}

function artifactName() {
  const artifact = currentArtifactType();
  return artifact.names[clamp(state.artifactLevel - 1, 0, artifact.names.length - 1)];
}

function currentArtifactType() {
  return ARTIFACT_TYPES[state.artifactType] ?? ARTIFACT_TYPES.sword;
}

function currentTechnique() {
  return TECHNIQUES[state.currentTechniqueId] ?? TECHNIQUES.gathering;
}

function currentTechniqueLevel() {
  return clamp(state.techniques[state.currentTechniqueId] ?? 1, 1, BALANCE.techniqueRanks.length);
}

function availableAdventureMaps() {
  return ADVENTURE_MAPS.filter((map) => state.realmIndex >= map.unlockRealm);
}

function currentAdventureMap() {
  const available = availableAdventureMaps();
  return available.find((map) => map.id === state.activeAdventureMapId) ?? available[0] ?? ADVENTURE_MAPS[0];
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

function statusBonus(key) {
  const buffBonus = state.buffs.reduce((sum, status) => sum + (status.effects?.[key] ?? 0), 0);
  const dailyBonus = state.dailyStatuses.reduce((sum, status) => sum + (status.effects?.[key] ?? 0), 0);
  return buffBonus + dailyBonus;
}

function equipmentBonus(key) {
  return equippedItems().reduce((sum, item) => sum + (item.effects?.[key] ?? 0), 0);
}

function artifactBonus(key) {
  return (currentArtifactType().effects[key] ?? 0) * state.artifactLevel;
}

function companionBonus(key) {
  const pet = activePet();
  if (!pet) return 0;
  const species = COMPANIONS.species[pet.speciesId];
  const realmScale = pet.realm + pet.growth * 0.25;
  const growthBonus = (species?.growth?.[key] ?? 0) * realmScale;
  const talentBonusValue = pet.talents.reduce((sum, id) => sum + (COMPANIONS.talents[id]?.effects[key] ?? 0), 0);
  return growthBonus + talentBonusValue;
}

function totalBonus(key) {
  return techniqueBonus(key) + talentBonus(key) + statusBonus(key) + equipmentBonus(key) + artifactBonus(key) + companionBonus(key);
}

function equippedItems() {
  return Object.values(state.equipped)
    .map((id) => state.equipment.find((item) => item.id === id))
    .filter(Boolean);
}

function activePet() {
  return state.pets.find((pet) => pet.id === state.activePetId) ?? null;
}

function professionLevel(id) {
  return state.professions?.[id]?.level ?? 1;
}

function professionExpToNext(id) {
  const profession = PROFESSION_DEFS[id];
  const level = professionLevel(id);
  return profession.expPerLevel + (level - 1) * Math.floor(profession.expPerLevel * 0.35);
}

function professionSummary(id) {
  const profession = state.professions[id];
  if (!profession) return "未入门";
  return `${profession.level} 级 ${profession.exp}/${professionExpToNext(id)}`;
}

function addProfessionExp(id, amount) {
  const profession = state.professions[id];
  if (!profession) return;
  profession.exp += amount;
  let expToNext = professionExpToNext(id);
  while (profession.exp >= expToNext) {
    profession.exp -= expToNext;
    profession.level += 1;
    addLog(`${PROFESSION_DEFS[id].name}熟练度提升至 ${profession.level} 级。`, "system");
    expToNext = professionExpToNext(id);
  }
}

function addStatus(id) {
  const status = STATUS_DEFS[id];
  if (!status) return;
  const existing = state.buffs.find((item) => item.id === id);
  if (existing) {
    existing.remainingActions = status.remainingActions;
    existing.remainingSeconds = status.remainingSeconds;
    return;
  }
  state.buffs.push({
    id,
    name: status.name,
    description: status.description,
    effects: status.effects,
    remainingActions: status.remainingActions,
    remainingSeconds: status.remainingSeconds,
  });
}

function addDailyStatus(status) {
  if (!status?.id) return;
  const existing = state.dailyStatuses.find((item) => item.id === status.id);
  if (existing) {
    existing.remainingSeconds = Math.max(existing.remainingSeconds ?? 0, status.remainingSeconds ?? 0);
    existing.description = status.description;
    existing.effects = status.effects;
    return;
  }
  state.dailyStatuses.push({ ...status });
}

function advanceActionStatuses() {
  for (const status of state.buffs) {
    if (status.remainingActions !== undefined) status.remainingActions -= 1;
  }
  const expired = state.buffs.filter((status) => status.remainingActions !== undefined && status.remainingActions <= 0);
  state.buffs = state.buffs.filter((status) => status.remainingActions === undefined || status.remainingActions > 0);
  for (const status of expired) addLog(`${status.name}状态消散。`, "system");
}

function advanceTimedStatuses(seconds = 1) {
  for (const status of state.buffs) {
    if (status.remainingSeconds !== undefined) status.remainingSeconds -= seconds;
  }
  const expiredBuffs = state.buffs.filter((status) => status.remainingSeconds !== undefined && status.remainingSeconds <= 0);
  state.buffs = state.buffs.filter((status) => status.remainingSeconds === undefined || status.remainingSeconds > 0);
  for (const status of expiredBuffs) addLog(`${status.name}状态消散。`, "system");

  for (const status of state.dailyStatuses) {
    status.remainingSeconds -= seconds;
  }
  const expiredDaily = state.dailyStatuses.filter((status) => status.remainingSeconds <= 0);
  state.dailyStatuses = state.dailyStatuses.filter((status) => status.remainingSeconds > 0);
  for (const status of expiredDaily) addLog(`日常事件「${status.name}」影响结束。`, "system");
}

function auraPerSecond() {
  return BALANCE.formulas.auraPerSecond(state.caveLevel, totalBonus("auraRegenBonus"));
}

function hpPerSecond() {
  return (0.45 + state.realmIndex * 0.08 + state.caveLevel * 0.06) * (1 + totalBonus("hpRegenBonus"));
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
    furnaceLevel: state.alchemyFurnaceLevel + professionLevel("alchemy") - 1,
    talentBonus: totalBonus("alchemyBonus"),
  });
  return Math.round(clamp(raw, BALANCE.caps.alchemyMin, BALANCE.caps.alchemyMax));
}

function forgingRate() {
  const raw = PROFESSION_DEFS.forging.baseRate + (professionLevel("forging") - 1) * 4 + totalBonus("forgeMaterialBonus") * 2;
  return Math.round(clamp(raw, 5, 95));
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
  advanceTimedStatuses(1);

  const auraGain = state.cultivation >= state.cultivationMax ? auraPerSecond() * 2 : auraPerSecond();
  state.aura = clamp(state.aura + auraGain, 0, state.auraMax);

  if (!state.activeCombat && state.hp < state.hpMax) {
    state.hp = clamp(state.hp + hpPerSecond(), 1, state.hpMax);
  }

  if (state.autoCultivation && state.cultivation < state.cultivationMax && state.aura >= 12) {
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
  const beforeHp = state.hp;
  const recover = Math.max(8, Math.floor(state.hpMax * 0.18 + hpPerSecond() * 10));
  state.hp = clamp(state.hp + recover, 1, state.hpMax);
  const innerDemonRecovery = 1 + totalBonus("innerDemonRecovery");
  state.innerDemon = clamp(state.innerDemon - innerDemonRecovery, 0, Number.MAX_SAFE_INTEGER);
  addStatus("breathRegeneration");
  addLog(`你静坐调息，气血 +${fmt(state.hp - beforeHp)}，进入调息回元状态，心魔 -${formatEffectNumber(innerDemonRecovery)}。`, "cultivation");
  afterAction(false);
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
  if (state.pendingCombatReward) return failAction("战斗战利品尚未处理，先选择搜刮、调息、追击或放过。", "combat");
  if (state.hp <= 20) return failAction("气血虚浮，不宜外出历练。", "adventure");

  const hpCost = Math.max(1, 7 - totalBonus("adventureHpReduction"));
  state.hp -= hpCost;
  state.taskProgress.adventures += 1;
  const event = pickAdventureEvent();
  resolveAdventureEvent(event);
  afterAction();
}

function pickAdventureEvent() {
  const map = currentAdventureMap();
  const available = EVENTS.filter((event) => (
    state.realmIndex >= event.unlockRealm
    && (!event.mapIds || event.mapIds.includes(map.id))
    && isEventAvailable(event)
  ));
  const eventPool = available.length ? available : EVENTS.filter((event) => state.realmIndex >= event.unlockRealm && isEventAvailable(event));
  const total = eventPool.reduce((sum, event) => sum + event.weight, 0);
  let cursor = Math.random() * total;
  for (const event of eventPool) {
    cursor -= event.weight;
    if (cursor <= 0) return event;
  }
  return eventPool[0];
}

function isEventAvailable(event) {
  return !event.uniqueGroup || !state.uniqueEventsTriggered.includes(event.uniqueGroup);
}

function resolveAdventureEvent(event) {
  if (event.uniqueGroup && !state.uniqueEventsTriggered.includes(event.uniqueGroup)) {
    state.uniqueEventsTriggered.push(event.uniqueGroup);
  }

  if (event.combat) {
    startCombat(event);
    return;
  }

  const techniqueManual = maybeGrantTechniqueManual(event.grantTechniqueChance);
  const talent = maybeGrantTalent(event.grantTalentChance);
  const companion = grantCompanionFromEvent(event.grantCompanion);
  const equipmentText = grantEventEquipment(event.grantEquipment);
  const dailyStatusText = grantDailyEventStatus(event.dailyStatus);
  if (event.grantPill) {
    const key = `${event.grantPill}Pill`;
    state.inventory[key] = (state.inventory[key] ?? 0) + 1;
    addLog(`${event.text}${techniqueManualText(techniqueManual)}${talentText(talent)}${companionText(companion)}${equipmentText}${dailyStatusText}`, event.category);
    return;
  }

  const result = applyEffects(event.effects ?? []);
  addLog(`${formatEventText(event.text, result)}${techniqueManualText(techniqueManual)}${talentText(talent)}${companionText(companion)}${equipmentText}${dailyStatusText}`, event.category);
}

function startCombat(event) {
  const enemy = buildEnemyCombatStats(event);
  state.activeCombat = {
    eventId: event.id,
    enemy,
    playerStunned: false,
    enemyStunned: false,
    round: 1,
    turn: "player",
    messages: [`[第1回合] 遭遇${event.name}，战斗展开。`],
  };
  addLog(`遭遇${event.name}，战斗面板已展开。`, "combat");
  scheduleAutoCombatAction();
}

function playerCombatStats() {
  const stage = progressStage();
  return {
    name: state.name,
    hp: state.hp,
    hpMax: state.hpMax,
    attack: Math.floor(16 + stage * 2.2 + state.artifactLevel * 4),
    defense: Math.floor(4 + state.realmIndex * 3 + stage * 0.6 + totalBonus("combatDefenseBonus")),
    evasion: clamp(6 + totalBonus("combatWinBonus") * 0.5 + totalBonus("combatEvasionBonus"), 0, 45),
    crit: clamp(8 + state.artifactLevel * 1.5 + totalBonus("combatWinBonus") + totalBonus("combatCritBonus"), 0, 55),
    lifesteal: clamp(3 + totalBonus("combatLifestealBonus"), 0, 25),
    stun: clamp(5 + state.artifactLevel + totalBonus("combatStunBonus"), 0, 40),
  };
}

function buildEnemyCombatStats(event) {
  const stage = progressStage();
  const difficulty = clamp(70 - (event.combat?.winRate ?? 60), 0, 35);
  const archetype = ENEMY_TYPES[event.enemyType] ?? ENEMY_TYPES.beast;
  const hpMax = Math.floor(46 + stage * 10 + difficulty * 2);
  return {
    name: event.name,
    type: archetype.name,
    hp: Math.floor(hpMax * archetype.hp),
    hpMax: Math.floor(hpMax * archetype.hp),
    attack: Math.floor((10 + stage * 2 + difficulty * 0.5) * archetype.attack),
    defense: Math.floor((3 + state.realmIndex * 3 + difficulty * 0.25) * archetype.defense),
    evasion: clamp(5 + difficulty * 0.2 + archetype.evasion, 0, 35),
    crit: clamp(6 + difficulty * 0.25 + archetype.crit, 0, 40),
    lifesteal: clamp(archetype.lifesteal, 0, 20),
    stun: clamp(archetype.stun, 0, 20),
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
    state.activeCombat.round += 1;
    return;
  }

  const enemy = state.activeCombat.enemy;
  const player = playerCombatStats();
  pushCombatMessage(performCombatStrike(enemy, player, "enemy"));

  if (state.hp <= 1) finishCombat(false);
  else if (state.activeCombat) state.activeCombat.round += 1;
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
  scheduleEnemyCombatTurn(false);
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

function scheduleEnemyCombatTurn(advanceStatuses = true) {
  afterAction(advanceStatuses);
  if (combatTurnTimer) clearTimeout(combatTurnTimer);
  combatTurnTimer = setTimeout(() => {
    combatTurnTimer = null;
    if (!state?.activeCombat) return;
    enemyCombatTurn();
    if (state.activeCombat) state.activeCombat.turn = "player";
    afterAction(false);
    scheduleAutoCombatAction();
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
    state.taskProgress.combatWins += 1;
    state.pendingCombatReward = { eventId: event.id };
    addLog(`你战胜${event.name}，可选择战后处理方式。`, event.category);
  } else {
    addLog(`你败于${event.name}，重伤遁走，气血只余一线。`, event.category);
  }
  state.activeCombat = null;
}

function claimCombatReward(choice) {
  const event = EVENTS.find((item) => item.id === state.pendingCombatReward?.eventId);
  if (!event?.combat) return;

  if (choice === "rest") {
    const result = applyEffects(event.combat.win);
    const recover = Math.max(8, Math.floor(state.hpMax * 0.12));
    state.hp = clamp(state.hp + recover, 1, state.hpMax);
    addLog(`${formatEventText(event.text, result)} 战后调息，气血 +${fmt(recover)}。`, event.category);
  } else if (choice === "pursue") {
    const result = applyEffects(event.combat.win);
    if (chance(58 + totalBonus("combatWinBonus"))) {
      const extraStones = Math.floor(roll(15, 45) * BALANCE.formulas.resourceScale(state.realmIndex, state.layer));
      state.spiritStones += extraStones;
      addLog(`${formatEventText(event.text, result)} 你乘胜追击，额外灵石 +${fmt(extraStones)}。`, event.category);
    } else {
      const backlash = roll(8, 22);
      state.hp = clamp(state.hp - backlash, 1, state.hpMax);
      addLog(`${formatEventText(event.text, result)} 追击过深遭到反扑，气血 -${fmt(backlash)}。`, event.category);
    }
  } else if (choice === "mercy") {
    const demonRecovery = 1 + Math.max(0, totalBonus("innerDemonRecovery"));
    state.innerDemon = clamp(state.innerDemon - demonRecovery, 0, Number.MAX_SAFE_INTEGER);
    addLog(`你放过${event.name}，不取战利，心魔 -${formatEffectNumber(demonRecovery)}。`, event.category);
  } else {
    const result = applyEffects(event.combat.win);
    addLog(formatEventText(event.text, result), event.category);
  }

  state.pendingCombatReward = null;
  afterAction();
}

function pushCombatMessage(text) {
  if (!state.activeCombat) return;
  state.activeCombat.messages.unshift(`[第${state.activeCombat.round ?? 1}回合] ${text}`);
  state.activeCombat.messages = state.activeCombat.messages.slice(0, 10);
}

function scheduleAutoCombatAction() {
  if (!state?.autoCombat || !state.activeCombat || state.pendingCombatReward) return;
  if ((state.activeCombat.turn ?? "player") !== "player") return;
  if (autoCombatTimer) clearTimeout(autoCombatTimer);
  autoCombatTimer = setTimeout(() => {
    autoCombatTimer = null;
    if (!state?.autoCombat || !state.activeCombat || (state.activeCombat.turn ?? "player") !== "player") return;
    const pillKind = state.autoUseCombatPills ? bestCombatPill() : null;
    if (pillKind) combatUsePill(pillKind);
    else combatAttack();
  }, 520);
}

function bestCombatPill() {
  if (state.hp > state.hpMax * 0.42) return null;
  const order = ["healing", "blood", "swift"];
  return order.find((kind) => {
    const pill = ITEMS.pills[kind];
    return pill?.combatUsable && pill.apply && (state.inventory[`${kind}Pill`] ?? 0) > 0;
  }) ?? null;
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

function maybeGrantTalent(chanceRate = 0) {
  if (!chanceRate || !chance(chanceRate + totalBonus("rareFindBonus"))) return null;
  const candidates = Object.entries(TALENTS)
    .filter(([id]) => !state.talents.includes(id))
    .map(([id, talent]) => ({ id, ...talent }));
  if (!candidates.length) return null;
  const talent = candidates[roll(0, candidates.length - 1)];
  state.talents.push(talent.id);
  return talent;
}

function techniqueManualText(techniqueManual) {
  return techniqueManual ? ` 另得《${techniqueManual.name}》x1。` : "";
}

function talentText(talent) {
  return talent ? ` 命格扭转，后天觉醒「${talent.name}」。` : "";
}

function companionText(pet) {
  return pet ? ` ${pet.type}「${pet.name}」认你为主，境界${companionRealmName(pet)}。` : "";
}

function grantEventEquipment(equipment) {
  if (!equipment) return "";
  const result = addEquipment(...equipment);
  return ` ${result}。`;
}

function grantDailyEventStatus(status) {
  if (!status) return "";
  addDailyStatus(status);
  return ` 日常状态「${status.name}」生效：${status.description}`;
}

function grantCompanionFromEvent(config) {
  if (!config) return null;
  const species = COMPANIONS.species[config.speciesId];
  if (!species) return null;
  const pet = createCompanion(config.speciesId, {
    realm: config.realm ?? 0,
    growthMin: config.growthMin ?? 90,
    growthMax: config.growthMax ?? 125,
    talentCount: config.talentCount,
  });
  state.pets.push(pet);
  if (!state.activePetId) state.activePetId = pet.id;
  return pet;
}

function applyEffects(effects) {
  const result = {};
  for (const effect of effects) {
    const chanceBonus = effect.chance ? totalBonus("rareFindBonus") : 0;
    if (effect.chance && !chance(effect.chance + chanceBonus)) continue;
    let amount = roll(effect.min, effect.max);
    if (effect.scale === "resource") amount = Math.floor(amount * BALANCE.formulas.resourceScale(state.realmIndex, state.layer));
    if (effect.scale === "combat") amount = Math.floor(amount * BALANCE.formulas.combatScale(state.realmIndex, state.layer));
    amount = applyResourceYieldBonus(effect.resource, amount);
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

function applyResourceYieldBonus(resource, amount) {
  if (amount <= 0) return amount;
  const forgeResources = ["forgeMaterials", "coldIron", "refinedIron", "mysticIron", "earthfireCrystal", "floodDragonScale"];
  const beastResources = ["beastBones", "beastHide", "feather", "demonCore", "petEgg"];
  let bonus = 0;
  if (forgeResources.includes(resource)) bonus += totalBonus("forgeMaterialBonus");
  if (beastResources.includes(resource)) bonus += totalBonus("beastMaterialBonus");
  return Math.max(1, Math.floor(amount + bonus));
}

function formatEventText(template, result) {
  let text = template || "无事发生。";
  for (const [key, value] of Object.entries(result)) {
    text = text.replaceAll(`{${key}}`, fmt(value));
  }
  for (const key of Object.keys(RESOURCE_LABELS).concat(["innerDemon"])) {
    const signed = result[`${key}Signed`];
    const value = result[key];
    const label = RESOURCE_LABELS[key] ?? "心魔";
    const fragment = value ? `，${label} ${signed >= 0 ? "+" : "-"}${fmt(value)}` : "";
    text = text.replaceAll(`{${key}Text}`, fragment);
  }
  return text.replace(/\{\w+\}/g, "0");
}

function refinePill(kind) {
  const pill = ITEMS.pills[kind];
  if (!pill) return;
  if (state.realmIndex < (pill.unlockRealm ?? 0)) return failAction(`${pill.name}需要达到${BALANCE.realms[pill.unlockRealm]}后才能炼制。`, "alchemy");
  const recipe = pill.recipe;
  if (!canPayCost(recipe)) return failAction(`材料不足，无法炼制${pill.name}。`, "alchemy");

  payCost(recipe);
  if (chance(alchemyRate())) {
    const key = `${kind}Pill`;
    state.inventory[key] = (state.inventory[key] ?? 0) + 1;
    state.taskProgress.alchemyCrafts += 1;
    addProfessionExp("alchemy", 18 + Object.keys(recipe).length * 4);
    addLog(`丹炉火候正好，炼成${pill.name} x1。`, "alchemy");
  } else {
    addProfessionExp("alchemy", 8);
    addLog(`炉中灵焰倒卷，${pill.name}炼制失败，材料尽毁。`, "alchemy");
  }
  afterAction();
}

function canPayCost(cost = {}) {
  return Object.entries(cost).every(([resource, amount]) => (state[resource] ?? 0) >= amount);
}

function payCost(cost = {}) {
  for (const [resource, amount] of Object.entries(cost)) {
    state[resource] = (state[resource] ?? 0) - amount;
  }
}

function formatCost(cost = {}) {
  return Object.entries(cost)
    .filter(([, amount]) => amount > 0)
    .map(([resource, amount]) => `${RESOURCE_LABELS[resource] ?? resource} ${amount}`)
    .join(" + ") || "无";
}

function usePill(kind) {
  const pill = ITEMS.pills[kind];
  const key = `${kind}Pill`;
  if (!pill?.apply) return;
  if ((state.inventory[key] ?? 0) <= 0) return failAction(`背包中没有${pill.name}。`, "inventory");

  state.inventory[key] -= 1;
  const result = pill.apply(state, helpers) ?? {};
  addLog(result.gain ? `${pill.useText.replace("增长", `+${result.gain}`)}` : pill.useText, "inventory");
  afterAction(false);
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
  const baseCost = BALANCE.artifactUpgradeCosts[state.artifactLevel - 1];
  const cost = baseCost ? Math.max(1, Math.floor(baseCost * (1 - totalBonus("artifactDiscount")))) : baseCost;
  if (!cost) return failAction("本命法器已达当前版本上限。", "equipment");
  if (state.spiritStones < cost) return failAction(`灵石不足，祭炼本命法器需要 ${cost} 灵石。`, "equipment");

  state.spiritStones -= cost;
  state.artifactLevel += 1;
  addLog(`${currentArtifactType().name}灵纹重铸，本命法器晋为 ${artifactName()} ${state.artifactLevel} 阶。`, "equipment");
  afterAction();
}

function switchArtifactType(type) {
  if (!ARTIFACT_TYPES[type]) return;
  if (state.artifactType === type) return;
  state.artifactType = type;
  addLog(`你改铸本命法器路线为「${currentArtifactType().name}」，当前法器为 ${artifactName()}。`, "equipment");
  afterAction();
}

function forgeItem(kind) {
  const recipe = FORGE_RECIPES[kind];
  if (!recipe) return;
  if (state.realmIndex < recipe.unlockRealm) return failAction(`${recipe.name}需要达到${BALANCE.realms[recipe.unlockRealm]}后才能炼制。`, "equipment");
  if (!canPayCost(recipe.cost)) return failAction(`材料不足，无法${recipe.name}。`, "equipment");

  payCost(recipe.cost);
  if (chance(forgingRate())) {
    state.taskProgress.forgeCrafts += 1;
    addProfessionExp("forging", 22 + Object.keys(recipe.cost).length * 5);
    const result = resolveForgeReward(recipe);
    addLog(`${recipe.name}成功，${result}。`, "equipment");
  } else {
    addProfessionExp("forging", 10);
    addLog(`${recipe.name}失败，炉火偏折，材料尽毁。`, "equipment");
  }
  afterAction();
}

function resolveForgeReward(recipe) {
  if (recipe.reward === "material") {
    state.refinedIron += 1;
    return "精铁 +1";
  }
  if (recipe.equipment) {
    return addEquipment(...recipe.equipment);
  }
  return "灵光一闪，但尚无产物";
}

function addEquipment(name, slot, quality, effects) {
  state.equipment.push({
    id: `${Date.now()}-${Math.random().toString(16).slice(2)}`,
    name,
    slot,
    quality,
    effects,
  });
  return `${name}入背包`;
}

function equipItem(id) {
  const item = state.equipment.find((entry) => entry.id === id);
  if (!item) return;
  state.equipped[item.slot] = id;
  addLog(`你穿戴${item.name}，${item.slot}槽位生效。`, "equipment");
  afterAction();
}

function unequipItem(slot) {
  if (!state.equipped[slot]) return;
  delete state.equipped[slot];
  addLog(`你卸下${slot}槽位装备。`, "equipment");
  afterAction();
}

function hatchCompanion() {
  if (state.petEgg <= 0) return failAction("没有灵宠蛋，无法孵化。", "pet");
  const candidates = companionCandidates();
  if (!candidates.length) return failAction("当前境界暂无可孵化宠物。", "pet");

  state.petEgg -= 1;
  const species = weightedPick(candidates);
  const pet = createCompanion(species.id);
  state.pets.push(pet);
  if (!state.activePetId) state.activePetId = pet.id;
  addLog(`${species.type}「${species.name}」破壳而出，成长 ${formatEffectNumber(pet.growth * 100)}%，天赋：${pet.talents.map((id) => COMPANIONS.talents[id].name).join("、")}。`, "pet");
  afterAction();
}

function companionCandidates() {
  return Object.entries(COMPANIONS.species)
    .filter(([, species]) => state.realmIndex >= species.unlockRealm)
    .map(([id, species]) => ({
      id,
      ...species,
      weight: companionHatchWeight(species),
    }))
    .filter((species) => species.weight > 0);
}

function companionHatchWeight(species) {
  const rarityWeight = COMPANIONS.rarityWeights?.[species.rarity] ?? 10;
  const realmGap = Math.max(0, state.realmIndex - (species.unlockRealm ?? 0));
  return Math.max(1, rarityWeight + realmGap * 2 - (species.unlockRealm ?? 0) * 2);
}

function weightedPick(entries) {
  const total = entries.reduce((sum, entry) => sum + (entry.weight ?? 1), 0);
  let cursor = Math.random() * total;
  for (const entry of entries) {
    cursor -= entry.weight ?? 1;
    if (cursor <= 0) return entry;
  }
  return entries[0];
}

function createCompanion(speciesId, options = {}) {
  const species = COMPANIONS.species[speciesId];
  const talentCount = options.talentCount ?? (species.type === "魔宠" ? 2 : 1);
  return {
    id: `${Date.now()}-${Math.random().toString(16).slice(2)}`,
    speciesId,
    name: species.name,
    type: species.type,
    rarity: species.rarity ?? "common",
    realm: clamp(options.realm ?? 0, 0, COMPANIONS.realms.length - 1),
    growth: roll(options.growthMin ?? 85, options.growthMax ?? 125) / 100,
    talents: pickCompanionTalents(talentCount),
  };
}

function pickCompanionTalents(count) {
  const ids = Object.keys(COMPANIONS.talents);
  const picked = [];
  while (ids.length && picked.length < count) {
    picked.push(ids.splice(roll(0, ids.length - 1), 1)[0]);
  }
  return picked;
}

function activateCompanion(id) {
  if (!state.pets.some((pet) => pet.id === id)) return;
  state.activePetId = id;
  addLog(`${activePet().name}随你出战。`, "pet");
  afterAction();
}

function upgradeCompanion(id) {
  const pet = state.pets.find((entry) => entry.id === id);
  if (!pet) return;
  const cost = companionUpgradeCost(pet);
  if (!cost) return failAction(`${pet.name}已达当前宠物境界上限。`, "pet");
  if (!canPayCost(cost)) return failAction(`材料不足，${pet.name}升阶需要 ${formatCost(cost)}。`, "pet");
  payCost(cost);
  pet.realm += 1;
  if (pet.realm === 2 || pet.realm === 4 || pet.realm === 6) {
    const newTalent = pickCompanionTalents(1).find((id) => !pet.talents.includes(id));
    if (newTalent) pet.talents.push(newTalent);
  }
  addLog(`${pet.name}突破至${companionRealmName(pet)}，成长属性增强。`, "pet");
  afterAction();
}

function companionUpgradeCost(pet) {
  if (pet.realm >= COMPANIONS.realms.length - 1) return null;
  const next = pet.realm + 1;
  const base = {
    spiritStones: 40 + next * 55,
    beastBones: 1 + next,
  };
  if (pet.type === "魔宠") base.demonCore = next >= 2 ? 1 : 0;
  return Object.fromEntries(Object.entries(base).filter(([, value]) => value > 0));
}

function companionRealmName(pet) {
  return COMPANIONS.realms[pet.realm] ?? `${pet.realm}阶`;
}

function failAction(message, type) {
  addLog(message, type);
  render();
}

function afterAction(advanceStatuses = true) {
  if (advanceStatuses) advanceActionStatuses();
  render();
  saveGame();
}

function actionTooltip(action) {
  const tooltips = {
    cultivate: `消耗 20 灵气，获得约 ${fmt(BALANCE.formulas.manualCultivationGain(state.caveLevel, progressStage(), 0, totalBonus("manualCultivationPercent")))} 修为。受洞府、功法和天赋影响。`,
    breakthrough: `修为满且气血不少于 50% 时可突破。当前成功率 ${breakthroughRate(state.inventory.breakthroughPill > 0)}%，失败后破境感悟 +5%。`,
    adventure: `消耗 ${formatEffectNumber(Math.max(1, 7 - totalBonus("adventureHpReduction")))} 气血，在「${currentAdventureMap().name}」触发随机事件，可获得灵石、药材、材料、丹药和功法书。`,
    rest: `无需消耗灵气，立即恢复约 ${fmt(Math.max(8, Math.floor(state.hpMax * 0.18 + hpPerSecond() * 10)))} 气血，并获得 90 秒气血恢复增益；降低 ${formatEffectNumber(1 + totalBonus("innerDemonRecovery"))} 点心魔。`,
    upgradeCave: `消耗 ${BALANCE.caveUpgradeCosts[state.caveLevel - 1] ?? "已满级"} 灵石。提高灵气上限和聚灵速率；当前 ${formatEffectNumber(auraPerSecond())} / 秒。`,
    upgradeArtifact: `消耗 ${BALANCE.artifactUpgradeCosts[state.artifactLevel - 1] ?? "已满级"} 灵石。祭炼当前本命法器路线「${currentArtifactType().name}」。`,
  };
  return tooltips[action] ?? "";
}

function refreshStaticTooltips() {
  const mappings = {
    toggleAuto: `开启后每秒尝试自动修炼：灵气 >= 12 时消耗 12 灵气并获得修为。当前聚灵速率 ${formatEffectNumber(auraPerSecond())} / 秒。`,
    toggleAutoCombat: "开启后，战斗进入你的回合时自动攻击。",
    toggleAutoUsePills: "开启后，自动战斗会在气血低于 42% 时优先服用可战斗丹药。",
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

function renderGoalPanel() {
  const goals = currentGoals();
  return `
    <div class="goal-title">当前目标</div>
    ${goals.map((goal) => `
      <div class="goal-row ${goal.done ? "done" : ""}">
        <span>${goal.done ? "已达成" : "进行中"}</span>
        <strong>${goal.text}</strong>
      </div>
    `).join("")}
    ${renderDailyStatusRows()}
  `;
}

function renderDailyStatusRows() {
  const statuses = state.dailyStatuses ?? [];
  const rows = statuses.length
    ? statuses.map((status) => `
      <div class="goal-row daily-status-row">
        <span>${Math.ceil(status.remainingSeconds / 60)}分</span>
        <strong>${status.name}：${status.description}</strong>
      </div>
    `).join("")
    : `<div class="goal-row daily-status-row"><span>日常</span><strong>暂无日常事件状态</strong></div>`;
  return `
    <div class="goal-title daily-status-title">日常事件状态</div>
    ${rows}
  `;
}

function renderTaskBoard() {
  const tasks = TASK_DEFS.filter((task) => task.realm <= state.realmIndex && !state.claimedTasks.includes(task.id));
  if (!tasks.length) return `<div class="task-board"><div class="goal-title">任务</div><p class="map-info">当前阶段任务已清完，继续突破可解锁新任务。</p></div>`;
  const grouped = [
    ["main", "主线"],
    ["side", "支线"],
    ["daily", "日常"],
  ];
  return `
    <div class="goal-title">任务</div>
    ${grouped.map(([type, label]) => renderTaskGroup(label, tasks.filter((task) => task.type === type))).join("")}
  `;
}

function renderTaskGroup(label, tasks) {
  if (!tasks.length) return "";
  const sortedTasks = [...tasks].sort((a, b) => {
    const aDone = (state.taskProgress[a.kind] ?? 0) >= a.target;
    const bDone = (state.taskProgress[b.kind] ?? 0) >= b.target;
    return Number(bDone) - Number(aDone);
  });
  return `
    <div class="task-group-title">${label}</div>
    ${sortedTasks.slice(0, 3).map((task) => {
    const progress = state.taskProgress[task.kind] ?? 0;
    const done = progress >= task.target;
    return `
      <div class="task-row ${done ? "done" : ""}">
        <div>
          <strong>${task.title}</strong>
          <span>${task.text}</span>
          <small>${Math.min(progress, task.target)} / ${task.target} · 奖励：${formatCost(task.reward)}</small>
        </div>
        <button data-claim-task="${task.id}" ${done ? "" : "disabled"} title="领取任务奖励。">领取</button>
      </div>
    `;
  }).join("")}
  `;
}

function claimTask(id) {
  const task = TASK_DEFS.find((item) => item.id === id);
  if (!task || state.claimedTasks.includes(id)) return;
  if ((state.taskProgress[task.kind] ?? 0) < task.target) return failAction("任务尚未完成。", "system");
  applyFixedReward(task.reward);
  state.claimedTasks.push(id);
  addLog(`完成任务「${task.title}」，获得：${formatCost(task.reward)}。`, "system");
  afterAction();
}

function applyFixedReward(reward = {}) {
  for (const [resource, amount] of Object.entries(reward)) {
    state[resource] = (state[resource] ?? 0) + amount;
  }
}

function currentGoals() {
  if (state.realmIndex === 0) {
    return [
      { text: "突破至炼气三层，稳定基础修炼循环", done: progressStage() >= 3 },
      { text: "炼制或获得 1 枚聚气丹", done: (state.inventory.qiPill ?? 0) > 0 },
      { text: "获得 1 本非初始功法书或学会第二套功法", done: learnedTechniqueCount() > 1 || Object.entries(state.inventory.techniqueManuals).some(([id, count]) => id !== "gathering" && count > 0) },
    ];
  }
  if (state.realmIndex === 1) {
    return [
      { text: "积累 50 宗门贡献，准备兑换筑基资源", done: state.sectContribution >= 50 },
      { text: "收集精铁/灵木等筑基材料", done: state.refinedIron + state.spiritWood + state.beastHide >= 3 },
      { text: "将任一功法升至小成", done: Object.values(state.techniques).some((level) => level >= 2) },
    ];
  }
  if (state.realmIndex === 2) {
    return [
      { text: "获得 1 枚妖丹，准备高阶丹药和炼器", done: state.demonCore > 0 },
      { text: "探索地火窟或水府遗迹，收集金丹材料", done: state.earthfireCrystal + state.mysticIron + state.floodDragonScale >= 3 },
      { text: "积累 1 张秘境令", done: state.secretRealmToken > 0 },
    ];
  }
  return [
    { text: "收集当前境界新资源，准备后续系统", done: false },
    { text: "提高洞府、法器和主修功法阶位", done: state.caveLevel >= 3 && state.artifactLevel >= 3 },
    { text: "降低心魔，准备下一次突破", done: state.innerDemon <= 5 },
  ];
}

function learnedTechniqueCount() {
  return Object.keys(state.techniques).filter((id) => state.techniques[id]).length;
}

function renderAdventureMapOptions() {
  const maps = availableAdventureMaps();
  if (!maps.some((map) => map.id === state.activeAdventureMapId)) {
    state.activeAdventureMapId = maps[0]?.id ?? "qingzhu";
  }
  $("adventureMap").innerHTML = maps.map((map) => `
    <option value="${map.id}" ${map.id === state.activeAdventureMapId ? "selected" : ""}>${map.name}</option>
  `).join("");
  $("adventureMapInfo").textContent = currentAdventureMap().description;
}

function renderForgeActions() {
  return Object.entries(FORGE_RECIPES)
    .filter(([, recipe]) => state.realmIndex >= recipe.unlockRealm)
    .map(([id, recipe]) => `
      <button data-forge="${id}" title="${recipe.name}。${BALANCE.realms[recipe.unlockRealm]}解锁；配方：${formatCost(recipe.cost)}" ${canPayCost(recipe.cost) ? "" : "disabled"}>
      ${recipe.name}<br /><small>${realmTierLabel(BALANCE.realms[recipe.unlockRealm], recipe.unlockRealm)} · ${formatCost(recipe.cost)}</small>
    </button>
  `).join("");
}

function renderArtifactTypeRows() {
  return Object.entries(ARTIFACT_TYPES).map(([id, artifact]) => {
    const active = state.artifactType === id;
    const sampleEffects = Object.entries(artifact.effects)
      .map(([key, value]) => `${formatEffects({ [key]: value })}/阶`)
      .join("，");
    return `
      <button data-artifact-type="${id}" class="${active ? "active" : ""}" title="${artifact.name}：${sampleEffects}" ${active ? "disabled" : ""}>
        ${artifact.name}<br /><small>${artifact.names[clamp(state.artifactLevel - 1, 0, artifact.names.length - 1)]} ${tierLabel(`${state.artifactLevel} 阶`, state.artifactLevel - 1)}</small>
      </button>
    `;
  }).join("");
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

function renderAlchemyPillRows() {
  return Object.entries(ITEMS.pills).filter(([, pill]) => state.realmIndex >= (pill.unlockRealm ?? 0)).map(([kind, pill]) => {
    const cost = formatCost(pill.recipe);
    const disabled = canPayCost(pill.recipe) ? "" : "disabled";
    return `
      <button data-pill="${kind}" title="${pill.useText ?? `${pill.name}：突破时自动消耗或后续系统使用。`} ${BALANCE.realms[pill.unlockRealm ?? 0]}解锁；配方：${cost}" ${disabled}>
        炼${pill.name}<br /><small>${realmTierLabel(BALANCE.realms[pill.unlockRealm ?? 0], pill.unlockRealm ?? 0)} · ${cost}</small>
      </button>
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
        <span>《${technique.name}》<small>${technique.path ?? "功法"} · ${technique.school}</small></span>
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
  return state.equipment.map((item) => {
    const equipped = state.equipped[item.slot] === item.id;
    return `
    <div class="inventory-row inventory-item-row">
      <span>${item.name ?? "未知装备"}<small>${item.slot ?? "法器"} · ${qualityTierLabel(item.quality ?? "普通")} · ${formatEffects(item.effects ?? {})}</small></span>
      <div class="inventory-controls">
        <strong>${equipped ? "已穿戴" : "未穿戴"}</strong>
        <button class="inventory-use" data-equip-item="${item.id}" ${equipped ? "disabled" : ""} title="穿戴后该装备词条生效，同槽位会自动替换。">穿戴</button>
        <button class="inventory-use" data-unequip-slot="${item.slot}" ${equipped ? "" : "disabled"} title="卸下该槽位装备。">卸下</button>
      </div>
    </div>
  `;
  }).join("");
}

function renderQuestInventoryRows() {
  return renderEmptyInventory("暂无任务物品");
}

function renderEmptyInventory(text) {
  return `<div class="inventory-empty">${text}</div>`;
}

function renderCompanionRows() {
  const active = activePet();
  return `
    <div class="companion-actions">
      <button data-hatch-companion title="消耗 1 枚灵宠蛋，随机孵化当前境界可获得的灵宠或魔宠。" ${(state.petEgg ?? 0) > 0 ? "" : "disabled"}>孵化灵宠蛋 x${fmt(state.petEgg ?? 0)}</button>
    </div>
    ${active ? `<div class="companion-active">出战：${active.name} · ${companionTierLabel(active)} · ${active.type} · ${rarityTierLabel(active.rarity)}</div>` : `<div class="inventory-empty">暂无出战宠物</div>`}
    ${state.pets.length ? state.pets.map(renderCompanionCard).join("") : renderEmptyInventory("暂无灵宠或魔宠。可在历练中获得灵宠蛋。")}
  `;
}

function renderCompanionCard(pet) {
  const species = COMPANIONS.species[pet.speciesId];
  const active = state.activePetId === pet.id;
  const cost = companionUpgradeCost(pet);
  const buffs = species.buffs.slice(0, Math.min(species.buffs.length, 1 + Math.floor(pet.realm / 2)));
  return `
    <article class="companion-card ${active ? "active" : ""}">
      <div>
        <p class="technique-school">${pet.type} · ${companionTierLabel(pet)} · ${rarityTierLabel(pet.rarity)} · 成长 ${formatEffectNumber(pet.growth * 100)}%</p>
        <h3>${pet.name}</h3>
        <p>${species.description}</p>
        <p class="technique-effects">${formatEffects(companionScaledEffects(pet))}</p>
        <p class="technique-tradeoff">天赋：${pet.talents.map((id) => COMPANIONS.talents[id].name).join("、")}；Buff：${buffs.join("、")}</p>
      </div>
      <div class="technique-actions">
        <button data-companion-active="${pet.id}" ${active ? "disabled" : ""} title="设为当前出战宠物。">${active ? "出战中" : "出战"}</button>
        <button data-companion-upgrade="${pet.id}" ${cost && canPayCost(cost) ? "" : "disabled"} title="${cost ? `消耗 ${formatCost(cost)} 升阶。` : "已达当前宠物境界上限。"}">${cost ? `升阶 ${formatCost(cost)}` : "已满阶"}</button>
      </div>
    </article>
  `;
}

function companionScaledEffects(pet) {
  const species = COMPANIONS.species[pet.speciesId];
  const realmScale = pet.realm + pet.growth * 0.25;
  const effects = {};
  for (const [key, value] of Object.entries(species.growth)) {
    effects[key] = value * realmScale;
  }
  for (const talentId of pet.talents) {
    for (const [key, value] of Object.entries(COMPANIONS.talents[talentId]?.effects ?? {})) {
      effects[key] = (effects[key] ?? 0) + value;
    }
  }
  return effects;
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
          <p class="technique-school">${technique.path ?? "功法"} · ${technique.school}</p>
          <h3>${technique.name} <small>${techniqueTierLabel(techniqueRankName(level))}</small></h3>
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
        <p>选择 1 个先天天赋，作为此世初始命格。</p>
      </div>
      ${renderTalentOptionCards(options, "data-talent-choose")}
    `;
  }

  const talentCards = state.talents.map((id) => {
    const talent = TALENTS[id];
    if (!talent) return "";
    return `
      <article class="talent-card">
        <p class="talent-quality">${qualityTierLabel(talent.quality)} · 先天</p>
        <h3>${talent.name}</h3>
        <p>${talent.description}</p>
        <p class="talent-effects">${formatEffects(talent.effects)}</p>
      </article>
    `;
  }).join("");
  return `${talentCards}${renderStatusRows()}`;
}

function renderStatusRows() {
  if (!state.buffs.length) return `<div class="placeholder-panel"><h3>暂无状态</h3><p>丹药、战斗、奇遇和后续装备会提供临时状态。</p></div>`;
  return `
    <div class="placeholder-panel">
      <h3>当前状态</h3>
      ${state.buffs.map((status) => `
        <p><strong>${status.name}</strong>：${status.description} 剩余 ${status.remainingActions ?? "永久"} 次行动。</p>
      `).join("")}
    </div>
  `;
}

function renderTalentOptionCards(ids, attributeName) {
  return ids.map((id) => {
    const talent = TALENTS[id];
    return `
      <article class="talent-card">
        <p class="talent-quality">${qualityTierLabel(talent.quality)} · 先天</p>
        <h3>${talent.name}</h3>
        <p>${talent.description}</p>
        <p class="talent-effects">${formatEffects(talent.effects)}</p>
        <button class="talent-pick" ${attributeName}="${id}" title="选择后写入角色命格，当前版本不可更改。">选择天赋</button>
      </article>
    `;
  }).join("");
}

function renderCombatPanel() {
  if (state.pendingCombatReward) return renderCombatRewardPanel();
  if (!state.activeCombat) return "";
  const player = playerCombatStats();
  const enemy = state.activeCombat.enemy;
  const canAct = (state.activeCombat.turn ?? "player") === "player";
  const turnText = canAct ? "你的回合" : "敌方回合";
  const combatPillButtons = renderCombatPillButtons(canAct);

  return `
    <div class="combat-header">
      <div>
        <strong>${enemy.name}</strong>
        <small>${enemy.type ?? "敌人"} · 第${state.activeCombat.round ?? 1}回合 · ${turnText}</small>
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
      <button data-combat-action="flee" title="尝试逃跑。逃跑也占用本回合动作，失败会承受反击。" ${canAct ? "" : "disabled"}>逃跑</button>
      ${combatPillButtons}
    </div>
    <div class="combat-messages">
      ${state.activeCombat.messages.map((message) => `<p>${message}</p>`).join("")}
    </div>
  `;
}

function renderCombatPillButtons(canAct) {
  return Object.entries(ITEMS.pills)
    .filter(([, pill]) => pill.combatUsable)
    .map(([kind, pill]) => {
      const count = state.inventory[`${kind}Pill`] ?? 0;
      return `<button data-combat-pill="${kind}" title="服用${pill.name}。服药占用本回合动作。" ${canAct && count > 0 ? "" : "disabled"}>服${pill.name} x${fmt(count)}</button>`;
    }).join("");
}

function renderCombatRewardPanel() {
  const event = EVENTS.find((item) => item.id === state.pendingCombatReward?.eventId);
  if (!event) return "";
  return `
    <div class="combat-header">
      <div>
        <strong>${event.name}</strong>
        <small>战后处理</small>
      </div>
      <span>选择奖励方式</span>
    </div>
    <div class="combat-actions reward-actions">
      <button data-reward-action="loot" title="正常结算战斗胜利奖励。">搜刮</button>
      <button data-reward-action="rest" title="正常结算奖励，并额外恢复少量气血。">调息</button>
      <button data-reward-action="pursue" title="正常结算奖励，并尝试额外获得灵石；失败会损失气血。">追击</button>
      <button data-reward-action="mercy" title="放弃战利，降低心魔。">放过</button>
    </div>
    <div class="combat-messages">
      <p>战斗已胜。不同处理会影响资源、气血或心魔。</p>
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
    combatCritBonus: "暴击",
    combatEvasionBonus: "闪避",
    combatLifestealBonus: "吸血",
    combatStunBonus: "眩晕",
    combatDefenseBonus: "防御",
    hpRegenBonus: "气血恢复",
    breakthroughBonus: "突破率",
    adventureHpReduction: "历练气血消耗",
    alchemyBonus: "炼丹成功率",
    innerDemonRecovery: "调息心魔恢复",
    pillEffectBonus: "丹药效果",
    forgeMaterialBonus: "炼器材料收益",
    artifactDiscount: "法器祭炼折扣",
    beastMaterialBonus: "妖兽材料收益",
    rareFindBonus: "奇遇发现",
  };

  return Object.entries(effects).map(([key, value]) => {
    const label = labels[key] ?? key;
    const sign = value >= 0 ? "+" : "";
    if (key.endsWith("Percent") || key === "auraRegenBonus" || key === "hpRegenBonus" || key === "pillEffectBonus" || key === "artifactDiscount") return `${label} ${sign}${Math.round(value * 100)}%`;
    if (key === "adventureHpReduction") return `${labels[key]} -${formatEffectNumber(value)}`;
    return `${label} ${sign}${formatEffectNumber(value)}${key.includes("Bonus") ? "%" : ""}`;
  }).join("，");
}

function formatEffectNumber(value) {
  return Number.isInteger(value) ? fmt(value) : value.toLocaleString("zh-CN", { maximumFractionDigits: 1 });
}

function render() {
  refreshStaticTooltips();
  $("toggleAuto").textContent = state.autoCultivation ? "关闭挂机修炼" : "开启挂机修炼";
  $("toggleAutoCombat").textContent = state.autoCombat ? "关闭自动战斗" : "开启自动战斗";
  $("toggleAutoUsePills").textContent = state.autoUseCombatPills ? "自动服药：开" : "自动服药：关";
  $("alchemyRate").textContent = `成功率 ${alchemyRate()}%`;
  $("forgingRate").textContent = `成功率 ${forgingRate()}%`;

  $("stats").innerHTML = [
    ["角色", state.name],
    ["境界", realmTierLabel()],
    ["灵石", fmt(state.spiritStones)],
    ["心魔", fmt(state.innerDemon)],
    ["洞府", tierLabel(`${state.caveLevel} 阶`, state.caveLevel - 1, "洞府阶级颜色。")],
    ["聚灵速率", `${formatEffectNumber(auraPerSecond())} / 秒`],
    ["气血恢复", `${formatEffectNumber(hpPerSecond())} / 秒`],
    ["本命法器", `${artifactName()} ${tierLabel(`${state.artifactLevel} 阶`, state.artifactLevel - 1, "法器阶级颜色。")}`],
    ["主修功法", `${currentTechnique().name} ${techniqueTierLabel(techniqueRankName())}`],
    ["炼丹", professionSummary("alchemy")],
    ["炼器", professionSummary("forging")],
    ["突破率", `${breakthroughRate(state.inventory.breakthroughPill > 0)}%`],
    ["破境感悟", `+${fmt(state.breakthroughFailBonus)}%`],
  ].map(([label, value]) => `<div class="stat-row"><span>${label}</span><strong>${value}</strong></div>`).join("");

  setProgress("cultivation", state.cultivation, state.cultivationMax);
  setProgress("aura", state.aura, state.auraMax);
  setProgress("hp", state.hp, state.hpMax);

  $("goalPanel").innerHTML = renderGoalPanel();
  $("taskBoard").innerHTML = renderTaskBoard();
  renderAdventureMapOptions();
  $("alchemyPills").innerHTML = renderAlchemyPillRows();
  $("artifactTypes").innerHTML = renderArtifactTypeRows();
  $("forgeActions").innerHTML = renderForgeActions();
  $("inventory").innerHTML = renderInventoryRows();
  $("inventoryTabs").innerHTML = renderInventoryTabs();
  $("combatPanel").hidden = !state.activeCombat && !state.pendingCombatReward;
  $("combatPanel").innerHTML = renderCombatPanel();
  $("techniques").innerHTML = renderTechniqueRows();
  $("talents").innerHTML = renderTalentRows();
  $("companions").innerHTML = renderCompanionRows();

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
  $("toggleAutoCombat").addEventListener("click", () => {
    state.autoCombat = !state.autoCombat;
    addLog(state.autoCombat ? "你开启战斗托管，之后玩家回合会自动攻击。" : "你关闭战斗托管。", "combat");
    afterAction(false);
    scheduleAutoCombatAction();
  });
  $("toggleAutoUsePills").addEventListener("click", () => {
    state.autoUseCombatPills = !state.autoUseCombatPills;
    addLog(state.autoUseCombatPills ? "自动战斗将会在低气血时自动服用战斗丹药。" : "自动战斗不再自动服药。", "combat");
    afterAction(false);
  });
  $("saveNow").addEventListener("click", () => {
    addLog("存档灵印已刻入本地。", "system");
    render();
    saveGame();
  });
  $("resetSave").addEventListener("click", () => {
    if (!confirm("确认删除本地存档并重开一世？")) return;
    localStorage.removeItem(SAVE_KEY);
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
  $("adventureMap").addEventListener("change", (event) => {
    state.activeAdventureMapId = event.target.value;
    addLog(`你将历练地点改为「${currentAdventureMap().name}」。`, "adventure");
    afterAction();
  });
  $("taskBoard").addEventListener("click", (event) => {
    const button = event.target.closest("[data-claim-task]");
    if (!button) return;
    claimTask(button.dataset.claimTask);
  });
  $("inventory").addEventListener("click", (event) => {
    const pillButton = event.target.closest("[data-use-pill]");
    if (pillButton) {
      usePill(pillButton.dataset.usePill);
      return;
    }
    const techniqueButton = event.target.closest("[data-learn-technique]");
    if (techniqueButton) {
      learnTechnique(techniqueButton.dataset.learnTechnique);
      return;
    }
    const equipButton = event.target.closest("[data-equip-item]");
    if (equipButton) {
      equipItem(equipButton.dataset.equipItem);
      return;
    }
    const unequipButton = event.target.closest("[data-unequip-slot]");
    if (unequipButton) unequipItem(unequipButton.dataset.unequipSlot);
  });
  $("inventoryTabs").addEventListener("click", (event) => {
    const button = event.target.closest("[data-inventory-tab]");
    if (!button) return;
    activeInventoryTab = button.dataset.inventoryTab;
    render();
  });
  $("combatPanel").addEventListener("click", (event) => {
    const rewardButton = event.target.closest("[data-reward-action]");
    if (rewardButton) {
      claimCombatReward(rewardButton.dataset.rewardAction);
      return;
    }
    const pillButton = event.target.closest("[data-combat-pill]");
    if (pillButton) {
      combatUsePill(pillButton.dataset.combatPill);
      return;
    }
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
  $("companions").addEventListener("click", (event) => {
    if (event.target.closest("[data-hatch-companion]")) {
      hatchCompanion();
      return;
    }
    const activeButton = event.target.closest("[data-companion-active]");
    if (activeButton) {
      activateCompanion(activeButton.dataset.companionActive);
      return;
    }
    const upgradeButton = event.target.closest("[data-companion-upgrade]");
    if (upgradeButton) upgradeCompanion(upgradeButton.dataset.companionUpgrade);
  });
  $("alchemyPills").addEventListener("click", (event) => {
    const button = event.target.closest("[data-pill]");
    if (!button) return;
    refinePill(button.dataset.pill);
  });
  $("forgeActions").addEventListener("click", (event) => {
    const button = event.target.closest("[data-forge]");
    if (!button) return;
    forgeItem(button.dataset.forge);
  });
  $("artifactTypes").addEventListener("click", (event) => {
    const button = event.target.closest("[data-artifact-type]");
    if (!button) return;
    switchArtifactType(button.dataset.artifactType);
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
          <strong>${talent.name} <small>${qualityTierLabel(talent.quality)}</small></strong>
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
  if (autoCombatTimer) clearTimeout(autoCombatTimer);
  tickTimer = null;
  saveTimer = null;
  combatTurnTimer = null;
  autoCombatTimer = null;
}

bindCreateEvents();
bindEvents();

if (state) {
  startGame(true);
} else {
  showCreateScreen();
}
