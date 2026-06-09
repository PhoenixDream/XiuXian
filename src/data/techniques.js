window.XIUXIAN_DATA = window.XIUXIAN_DATA || {};

window.XIUXIAN_DATA.techniques = {
  gathering: {
    name: "太初聚灵诀",
    school: "聚灵流",
    unlockRealm: 0,
    description: "以吐纳周天为核心，强化闭关、挂机和灵气恢复。",
    tradeoff: "战斗与突破没有直接加成。",
    effects: {
      manualCultivationPercent: 0.04,
      autoCultivationPercent: 0.05,
      auraRegenBonus: 0.04,
    },
  },
  sword: {
    name: "玄霄剑诀",
    school: "剑修流",
    unlockRealm: 0,
    description: "以剑意和本命法器相合，强化历练战斗与破境锐气。",
    tradeoff: "不提供炼丹与恢复能力。",
    effects: {
      combatWinBonus: 2,
      breakthroughBonus: 1,
    },
  },
  body: {
    name: "九转锻体经",
    school: "炼体流",
    unlockRealm: 0,
    description: "淬炼筋骨气血，降低历练气血消耗。",
    tradeoff: "修炼速度加成较低。",
    effects: {
      adventureHpReduction: 1,
      manualCultivationPercent: 0.015,
    },
  },
  alchemy: {
    name: "青炉丹经",
    school: "丹道流",
    unlockRealm: 0,
    description: "重视药性、火候与丹炉运转，提高炼丹稳定性。",
    tradeoff: "战斗与历练没有直接加成。",
    effects: {
      alchemyBonus: 2,
    },
  },
  warding: {
    name: "清心镇魔录",
    school: "镇魔流",
    unlockRealm: 0,
    description: "以守心镇魔为主，强化突破稳定性和调息效果。",
    tradeoff: "资源获取没有直接加成。",
    effects: {
      breakthroughBonus: 1.5,
      innerDemonRecovery: 1,
    },
  },
};
