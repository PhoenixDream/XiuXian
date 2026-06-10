window.XIUXIAN_DATA = window.XIUXIAN_DATA || {};

window.XIUXIAN_DATA.items = {
  pills: {
    healing: {
      name: "回元丹",
      unlockRealm: 0,
      recipe: { herbs: 3, spiritStones: 0 },
      useText: "服下回元丹，气血 +45，灵气 +45。",
      combatUsable: true,
      apply(state, helpers) {
        state.hp = helpers.clamp(state.hp + 45, 0, state.hpMax);
        state.aura = helpers.clamp(state.aura + 45, 0, state.auraMax);
      },
    },
    qi: {
      name: "聚气丹",
      unlockRealm: 0,
      recipe: { herbs: 5, spiritStones: 20 },
      useText: "服下聚气丹，丹力入脉，修为增长。",
      apply(state, helpers) {
        const gain = 55 + state.caveLevel * 8;
        state.cultivation = helpers.clamp(state.cultivation + gain, 0, state.cultivationMax);
        return { gain };
      },
    },
    breakthrough: {
      name: "小破境丹",
      unlockRealm: 0,
      recipe: { herbs: 10, spiritStones: 80, clearMindHerb: 1 },
      breakthroughBonus: 10,
    },
    calming: {
      name: "静心丹",
      unlockRealm: 0,
      recipe: { herbs: 8, spiritStones: 60, clearMindHerb: 1 },
      useText: "服下静心丹，杂念稍退，心魔 -5。",
      apply(state, helpers) {
        state.innerDemon = helpers.clamp(state.innerDemon - 5, 0, Number.MAX_SAFE_INTEGER);
      },
    },
    blood: {
      name: "止血散",
      unlockRealm: 0,
      recipe: { herbs: 2, bloodVine: 1 },
      useText: "敷上止血散，气血 +25。",
      combatUsable: true,
      apply(state, helpers) {
        state.hp = helpers.clamp(state.hp + 25, 0, state.hpMax);
      },
    },
    swift: {
      name: "轻身丸",
      unlockRealm: 0,
      recipe: { herbs: 4, spiritStones: 15, feather: 1 },
      useText: "服下轻身丸，身法轻灵，气血 +15，灵气 +20。",
      combatUsable: true,
      apply(state, helpers) {
        state.hp = helpers.clamp(state.hp + 15, 0, state.hpMax);
        state.aura = helpers.clamp(state.aura + 20, 0, state.auraMax);
        helpers.addStatus("swiftStep");
        return { gain: 15 };
      },
    },
    marrow: {
      name: "洗髓丹",
      unlockRealm: 1,
      recipe: { herbs: 12, spiritStones: 120, bloodVine: 1, beastBones: 1 },
      useText: "洗髓丹药力入骨，修为增长，心魔 +1。",
      apply(state, helpers) {
        const gain = 90 + state.realmIndex * 40 + state.caveLevel * 10;
        state.cultivation = helpers.clamp(state.cultivation + gain, 0, state.cultivationMax);
        state.innerDemon = helpers.clamp(state.innerDemon + 1, 0, Number.MAX_SAFE_INTEGER);
        helpers.addStatus("marrowHeat");
        return { gain };
      },
    },
    solid: {
      name: "固元丹",
      unlockRealm: 1,
      recipe: { herbs: 10, spiritStones: 90, spiritWood: 1 },
      useText: "服下固元丹，气血上限 +5，气血回满。",
      apply(state, helpers) {
        state.hpMax += 5;
        state.hp = helpers.clamp(state.hpMax, 0, state.hpMax);
        helpers.addStatus("solidGuard");
      },
    },
    gold: {
      name: "结金丹",
      unlockRealm: 2,
      recipe: { herbs: 18, spiritStones: 220, demonCore: 1, earthfireCrystal: 1 },
      breakthroughBonus: 16,
    },
    soul: {
      name: "养魂丹",
      unlockRealm: 3,
      recipe: { herbs: 16, spiritStones: 180, soulJade: 1 },
      useText: "养魂丹温养神识，心魔 -8，修为增长。",
      apply(state, helpers) {
        const gain = 120 + state.realmIndex * 50;
        state.innerDemon = helpers.clamp(state.innerDemon - 8, 0, Number.MAX_SAFE_INTEGER);
        state.cultivation = helpers.clamp(state.cultivation + gain, 0, state.cultivationMax);
        helpers.addStatus("soulNourished");
        return { gain };
      },
    },
  },
};
