window.XIUXIAN_DATA = window.XIUXIAN_DATA || {};

window.XIUXIAN_DATA.balance = {
  saveVersion: 4,
  maxLogs: 80,
  offlineLimitSeconds: 8 * 60 * 60,
  realms: ["炼气", "筑基", "金丹", "元婴", "化神", "炼虚", "合体", "大乘", "渡劫", "飞升"],
  realmStageNames: {
    qiRefining: ["一层", "二层", "三层", "四层", "五层", "六层", "七层", "八层", "九层"],
    standard: ["前期", "中期", "后期", "大圆满"],
  },
  fallbackNames: ["青玄", "云岫", "临渊", "折竹", "玄微", "照夜"],
  artifactNames: ["铁木剑", "青钢剑", "赤霞剑", "玄霜剑", "紫电幡", "太乙炉"],
  caveUpgradeCosts: [100, 260, 620, 1400, 3100],
  artifactUpgradeCosts: [80, 190, 440, 980, 2100],
  techniqueUpgradeCosts: [80, 190, 440, 980, 2100],
  techniqueRanks: ["入门", "小成", "大成", "圆满", "通玄", "化境"],
  initial: {
    cultivation: 30,
    cultivationMax: 120,
    aura: 80,
    auraMax: 180,
    hp: 100,
    hpMax: 100,
    spiritStones: 60,
    herbs: 5,
    forgeMaterials: 0,
    beastBones: 0,
    innerDemon: 0,
    caveLevel: 1,
    artifactLevel: 1,
  },
  caps: {
    breakthroughMin: 5,
    breakthroughMax: 95,
    alchemyMin: 5,
    alchemyMax: 95,
    hpMin: 1,
  },
  formulas: {
    cultivationMax(progressStage) {
      return Math.floor(120 * Math.pow(1.34, progressStage - 1));
    },
    auraMax(caveLevel, realmIndex) {
      return 180 + (caveLevel - 1) * 80 + realmIndex * 50;
    },
    auraPerSecond(caveLevel, auraRegenBonus = 0) {
      return (2 + caveLevel * 1.5) * (1 + auraRegenBonus);
    },
    manualCultivationGain(caveLevel, progressStage, flatBonus = 0, percentBonus = 0) {
      const base = 24 + caveLevel * 6 + progressStage * 1.2;
      return Math.floor((base + flatBonus) * (1 + percentBonus));
    },
    autoCultivationGain(caveLevel, realmIndex, flatBonus = 0, percentBonus = 0) {
      const base = 4 + caveLevel * 2 + realmIndex;
      return Math.floor((base + flatBonus) * (1 + percentBonus));
    },
    resourceScale(realmIndex, stage) {
      return 1 + realmIndex * 0.45 + Math.floor((stage - 1) / 3) * 0.12;
    },
    combatScale(realmIndex, stage) {
      return 1 + realmIndex * 0.55 + Math.floor((stage - 1) / 3) * 0.15;
    },
    breakthroughRate({ caveLevel, artifactLevel, innerDemon, pillBonus = 0, equipmentBonus = 0, talentBonus = 0, failBonus = 0 }) {
      return 58 + caveLevel * 2 + artifactLevel + pillBonus + equipmentBonus + talentBonus + failBonus - innerDemon * 0.5;
    },
    alchemyRate({ furnaceLevel = 0, equipmentBonus = 0, talentBonus = 0 }) {
      return 70 + furnaceLevel * 5 + equipmentBonus + talentBonus;
    },
  },
};
