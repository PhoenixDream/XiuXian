window.XIUXIAN_DATA = window.XIUXIAN_DATA || {};

window.XIUXIAN_DATA.talents = {
  diligent: {
    name: "勤修不辍",
    quality: "白",
    description: "每日周天从不懈怠，闭关修炼更稳。",
    effects: {
      manualCultivationPercent: 0.05,
    },
  },
  auraAffinity: {
    name: "灵气亲和",
    quality: "绿",
    description: "经脉天然亲近天地灵气，洞府吐纳更快。",
    effects: {
      auraRegenBonus: 0.08,
    },
  },
  swordBone: {
    name: "天生剑骨",
    quality: "蓝",
    description: "骨中藏锋，历练战斗和破境更有锐气。",
    effects: {
      combatWinBonus: 4,
      breakthroughBonus: 2,
    },
  },
  calmMind: {
    name: "心湖澄明",
    quality: "绿",
    description: "杂念不易滋生，调息时更容易镇住心魔。",
    effects: {
      innerDemonRecovery: 1,
      breakthroughBonus: 1,
    },
  },
  alchemySense: {
    name: "丹火感应",
    quality: "蓝",
    description: "对火候和药性有敏锐直觉，炼丹更稳定。",
    effects: {
      alchemyBonus: 5,
    },
  },
  ruggedBody: {
    name: "筋骨坚韧",
    quality: "绿",
    description: "体魄比常人更耐磨，外出历练损耗更低。",
    effects: {
      adventureHpReduction: 1,
    },
  },
  quickLearner: {
    name: "悟性初显",
    quality: "蓝",
    description: "初窥功法脉络时更快入门，挂机修炼更有效率。",
    effects: {
      autoCultivationPercent: 0.08,
      manualCultivationPercent: 0.03,
    },
  },
  steadyFoundation: {
    name: "根基扎实",
    quality: "白",
    description: "不求爆发，但破境时根基更稳。",
    effects: {
      breakthroughBonus: 3,
    },
  },
  forgePulse: {
    name: "火脉入骨",
    quality: "蓝",
    description: "天生感应地火与矿性，炼器与法器祭炼更顺。",
    effects: {
      forgeMaterialBonus: 1,
      artifactDiscount: 0.04,
    },
  },
  beastWhisper: {
    name: "通兽灵息",
    quality: "绿",
    description: "妖兽敌意较弱，更容易从妖兽身上取得完整材料。",
    effects: {
      beastMaterialBonus: 1,
      combatWinBonus: 1,
    },
  },
  talismanMind: {
    name: "符心早慧",
    quality: "蓝",
    description: "对符阵纹路有天然直觉，战斗更容易先手控场。",
    effects: {
      combatStunBonus: 2,
      combatEvasionBonus: 1,
    },
  },
  fortunate: {
    name: "福缘深厚",
    quality: "紫",
    description: "逢凶化吉，历练中更容易遇到稀有收获。",
    effects: {
      rareFindBonus: 3,
    },
  },
  bloodTemper: {
    name: "血煞耐受",
    quality: "紫",
    description: "能承受霸道丹药和魔道气息，战斗续航更强。",
    effects: {
      combatLifestealBonus: 2,
      combatCritBonus: 1,
      innerDemonRecovery: -0.5,
    },
  },
};
