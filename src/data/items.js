window.XIUXIAN_DATA = window.XIUXIAN_DATA || {};

window.XIUXIAN_DATA.items = {
  pills: {
    healing: {
      name: "回元丹",
      recipe: { herbs: 3, spiritStones: 0 },
      useText: "服下回元丹，气血 +45，灵气 +45。",
      apply(state, helpers) {
        state.hp = helpers.clamp(state.hp + 45, 0, state.hpMax);
        state.aura = helpers.clamp(state.aura + 45, 0, state.auraMax);
      },
    },
    qi: {
      name: "聚气丹",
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
      recipe: { herbs: 10, spiritStones: 80 },
      breakthroughBonus: 10,
    },
    calming: {
      name: "静心丹",
      recipe: { herbs: 8, spiritStones: 60 },
      useText: "服下静心丹，杂念稍退，心魔 -5。",
      apply(state, helpers) {
        state.innerDemon = helpers.clamp(state.innerDemon - 5, 0, Number.MAX_SAFE_INTEGER);
      },
    },
  },
};
