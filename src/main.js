const DATA = window.XIUXIAN_DATA;
const BALANCE = DATA.balance;
const ITEMS = DATA.items;
const EVENTS = DATA.events;
const SAVE_KEY = "xiuxian-idle-save-v2";
const LEGACY_SAVE_KEY = "xiuxian-idle-save-v1";

let state = loadState();
let tickTimer = null;
let saveTimer = null;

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
    caveLevel: init.caveLevel,
    artifactLevel: init.artifactLevel,
    alchemyFurnaceLevel: 0,
    autoCultivation: false,
    inventory: {
      healingPill: 1,
      qiPill: 0,
      breakthroughPill: 0,
      calmingPill: 0,
    },
    equipment: [],
    equipped: {},
    pets: [],
    activePetId: null,
    talents: [],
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
  };

  if (saved.inventory?.foundationPill && !saved.inventory?.breakthroughPill) {
    migratedInventory.breakthroughPill = saved.inventory.foundationPill;
  }

  const migrated = {
    ...fresh,
    ...saved,
    saveVersion: BALANCE.saveVersion,
    inventory: migratedInventory,
    forgeMaterials: saved.forgeMaterials ?? fresh.forgeMaterials,
    beastBones: saved.beastBones ?? fresh.beastBones,
    equipment: Array.isArray(saved.equipment) ? saved.equipment : fresh.equipment,
    pets: Array.isArray(saved.pets) ? saved.pets : fresh.pets,
    talents: Array.isArray(saved.talents) ? saved.talents : fresh.talents,
    buffs: Array.isArray(saved.buffs) ? saved.buffs : fresh.buffs,
    logs: Array.isArray(saved.logs) ? saved.logs.slice(0, BALANCE.maxLogs) : fresh.logs,
  };
  migrated.auraMax = Math.max(migrated.auraMax, BALANCE.formulas.auraMax(migrated.caveLevel, migrated.realmIndex));
  migrated.aura = Math.min(migrated.auraMax, Math.max(0, migrated.aura));
  return migrated;
}

function createCharacter(name) {
  const fresh = defaultState();
  fresh.name = normalizeCharacterName(name);
  fresh.logs.unshift(makeLog(`${fresh.name}在破旧洞府中醒来，修仙长路自今日始。`));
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

function globalLayer() {
  return state.realmIndex * 9 + state.layer;
}

function realmName() {
  return `${BALANCE.realms[state.realmIndex]} ${chineseLayer(state.layer)}`;
}

function chineseLayer(layer) {
  return ["一层", "二层", "三层", "四层", "五层", "六层", "七层", "八层", "九层"][layer - 1] ?? `${layer}层`;
}

function artifactName() {
  return BALANCE.artifactNames[clamp(state.artifactLevel - 1, 0, BALANCE.artifactNames.length - 1)];
}

function auraPerSecond() {
  return BALANCE.formulas.auraPerSecond(state.caveLevel);
}

function breakthroughRate(usePill = false) {
  const raw = BALANCE.formulas.breakthroughRate({
    caveLevel: state.caveLevel,
    artifactLevel: state.artifactLevel,
    innerDemon: state.innerDemon,
    pillBonus: usePill ? ITEMS.pills.breakthrough.breakthroughBonus : 0,
  });
  return Math.round(clamp(raw, BALANCE.caps.breakthroughMin, BALANCE.caps.breakthroughMax));
}

function alchemyRate() {
  const raw = BALANCE.formulas.alchemyRate({ furnaceLevel: state.alchemyFurnaceLevel });
  return Math.round(clamp(raw, BALANCE.caps.alchemyMin, BALANCE.caps.alchemyMax));
}

function applyOfflineReward() {
  const now = Date.now();
  const last = Number(state.lastSavedAt || now);
  const seconds = clamp(Math.floor((now - last) / 1000), 0, BALANCE.offlineLimitSeconds);
  if (seconds < 30) return;

  const auraGain = Math.floor(auraPerSecond() * seconds * 0.5);
  const herbGain = Math.floor(seconds / 1800);
  state.aura = clamp(state.aura + auraGain, 0, state.auraMax);
  state.herbs += herbGain;
  addLog(`闭关离线 ${Math.floor(seconds / 60)} 分钟，洞府凝聚灵气 +${auraGain}${herbGain ? `，药材 +${herbGain}` : ""}。`, "system");
}

function tick() {
  if (!state) return;
  state.aura = clamp(state.aura + auraPerSecond(), 0, state.auraMax);

  if (state.autoCultivation && state.aura >= 12) {
    const gain = BALANCE.formulas.autoCultivationGain(state.caveLevel, state.realmIndex);
    state.aura -= 12;
    state.cultivation = clamp(state.cultivation + gain, 0, state.cultivationMax);
  }

  render();
}

function cultivate() {
  if (state.aura < 20) return failAction("灵气不足，闭关难以运转周天。", "cultivation");

  const gain = BALANCE.formulas.manualCultivationGain(state.caveLevel, globalLayer());
  state.aura -= 20;
  state.cultivation = clamp(state.cultivation + gain, 0, state.cultivationMax);
  addLog(`你闭关一周天，灵气 -20，修为 +${gain}。`, "cultivation");
  afterAction();
}

function rest() {
  if (state.aura < 30) return failAction("灵气不足，无法调息养伤。", "cultivation");
  state.aura -= 30;
  state.hp = clamp(state.hp + 20, 0, state.hpMax);
  state.innerDemon = clamp(state.innerDemon - 1, 0, Number.MAX_SAFE_INTEGER);
  addLog("你静坐调息，灵气 -30，气血 +20，心魔 -1。", "cultivation");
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
    addLog(`突破成功！${usePill ? "小破境丹化作暖流，" : ""}你踏入${realmName()}，心魔 +5。`, "breakthrough");
  } else {
    const hpLoss = roll(20, 40);
    state.cultivation = Math.floor(state.cultivation * 0.6);
    state.hp = clamp(state.hp - hpLoss, BALANCE.caps.hpMin, state.hpMax);
    state.innerDemon += 10;
    addLog(`突破失败，心魔滋生，修为损失四成，气血 -${hpLoss}。`, "breakthrough");
  }
  afterAction();
}

function advanceRealm() {
  state.layer += 1;
  if (state.layer > 9) {
    state.realmIndex = clamp(state.realmIndex + 1, 0, BALANCE.realms.length - 1);
    state.layer = 1;
    addLog(`天雷滚滚，你渡过大境界关隘，解锁新机缘：${unlockText(BALANCE.realms[state.realmIndex])}。`, "breakthrough");
  }

  state.cultivationMax = BALANCE.formulas.cultivationMax(globalLayer());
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
  if (state.hp <= 20) return failAction("气血虚浮，不宜外出历练。", "adventure");

  state.hp -= 10;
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
    const winRate = clamp(event.combat.winRate + state.artifactLevel * 3, 10, 95);
    const won = chance(winRate);
    const effects = won ? event.combat.win : event.combat.lose;
    const result = applyEffects(effects);
    addLog(formatEventText(won ? event.text : event.failText, result), event.category);
    return;
  }

  if (event.grantPill) {
    const key = `${event.grantPill}Pill`;
    state.inventory[key] = (state.inventory[key] ?? 0) + 1;
    addLog(event.text, event.category);
    return;
  }

  const result = applyEffects(event.effects ?? []);
  addLog(formatEventText(event.text, result), event.category);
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

function upgradeCave() {
  const cost = BALANCE.caveUpgradeCosts[state.caveLevel - 1];
  if (!cost) return failAction("洞府已达当前版本上限。", "cave");
  if (state.spiritStones < cost) return failAction(`灵石不足，升级洞府需要 ${cost} 灵石。`, "cave");

  state.spiritStones -= cost;
  state.caveLevel += 1;
  state.auraMax = BALANCE.formulas.auraMax(state.caveLevel, state.realmIndex);
  addLog(`你重布聚灵纹，洞府升至 ${state.caveLevel} 阶，灵气上限提高。`, "cave");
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

function renderInventoryRows() {
  const resourceRows = RESOURCE_INVENTORY_ITEMS.map((item) => `
    <div class="inventory-row">
      <span>${item.label}</span>
      <strong>x${fmt(item.getValue() ?? 0)}</strong>
    </div>
  `);

  const pillRows = Object.entries(ITEMS.pills).map(([kind, pill]) => {
    const count = state.inventory[`${kind}Pill`] ?? 0;
    const canUse = Boolean(pill.apply);
    const action = canUse
      ? `<button class="inventory-use" data-use-pill="${kind}" ${count <= 0 ? "disabled" : ""}>使用</button>`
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
  });

  return [...resourceRows, ...pillRows].join("");
}

function render() {
  $("toggleAuto").textContent = state.autoCultivation ? "关闭挂机修炼" : "开启挂机修炼";
  $("alchemyRate").textContent = `成功率 ${alchemyRate()}%`;

  $("stats").innerHTML = [
    ["角色", state.name],
    ["境界", realmName()],
    ["灵石", fmt(state.spiritStones)],
    ["心魔", fmt(state.innerDemon)],
    ["洞府", `${state.caveLevel} 阶`],
    ["本命法器", `${artifactName()} ${state.artifactLevel} 阶`],
    ["突破率", `${breakthroughRate(state.inventory.breakthroughPill > 0)}%`],
  ].map(([label, value]) => `<div class="stat-row"><span>${label}</span><strong>${value}</strong></div>`).join("");

  setProgress("cultivation", state.cultivation, state.cultivationMax);
  setProgress("aura", state.aura, state.auraMax);
  setProgress("hp", state.hp, state.hpMax);

  $("inventory").innerHTML = renderInventoryRows();

  $("log").innerHTML = state.logs.map((item) => {
    const time = new Date(item.at).toLocaleTimeString("zh-CN", { hour: "2-digit", minute: "2-digit", second: "2-digit" });
    return `<div class="log-entry"><time>${time}</time>${item.text}</div>`;
  }).join("");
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
    const button = event.target.closest("[data-use-pill]");
    if (!button) return;
    usePill(button.dataset.usePill);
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
  $("createForm").addEventListener("submit", (event) => {
    event.preventDefault();
    state = createCharacter($("characterName").value);
    startGame(false);
  });
}

function showCreateScreen() {
  $("characterName").value = "";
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
  tickTimer = null;
  saveTimer = null;
}

bindCreateEvents();
bindEvents();

if (state) {
  startGame(true);
} else {
  showCreateScreen();
}
