window.XIUXIAN_DATA = window.XIUXIAN_DATA || {};

window.XIUXIAN_DATA.events = [
  { id: "001", name: "山中采药", category: "resource", unlockRealm: 0, weight: 14, effects: [{ resource: "herbs", min: 1, max: 3, scale: "resource" }], text: "你在山中采得灵草，药材 +{herbs}。" },
  { id: "002", name: "废弃矿洞", category: "resource", unlockRealm: 0, weight: 12, effects: [{ resource: "spiritStones", min: 20, max: 80, scale: "resource" }, { resource: "forgeMaterials", chance: 35, min: 1, max: 1 }], text: "你在废弃矿洞发现灵石，灵石 +{spiritStones}{forgeMaterialsText}。" },
  { id: "003", name: "溪边灵雾", category: "resource", unlockRealm: 0, weight: 10, effects: [{ resource: "aura", min: 20, max: 60, scale: "resource", clampTo: "auraMax" }], text: "溪边灵雾入体，灵气 +{aura}。" },
  { id: "004", name: "古树滴露", category: "resource", unlockRealm: 0, weight: 8, effects: [{ resource: "herbs", min: 1, max: 1 }, { resource: "innerDemon", chance: 10, min: -1, max: -1 }], text: "古树滴露清冽，药材 +{herbs}{innerDemonText}。" },
  { id: "005", name: "散修遗袋", category: "resource", unlockRealm: 0, weight: 8, effects: [{ resource: "spiritStones", min: 10, max: 50, scale: "resource" }], text: "你拾得散修遗袋，灵石 +{spiritStones}。" },
  { id: "006", name: "破旧药篓", category: "resource", unlockRealm: 0, weight: 8, effects: [{ resource: "herbs", min: 2, max: 5, scale: "resource" }], text: "破旧药篓里尚有灵草，药材 +{herbs}。" },
  { id: "007", name: "灵泉小潭", category: "resource", unlockRealm: 0, weight: 7, effects: [{ resource: "hp", min: 10, max: 30, clampTo: "hpMax" }, { resource: "aura", min: 10, max: 30, clampTo: "auraMax" }], text: "你饮下灵泉，气血 +{hp}，灵气 +{aura}。" },
  { id: "008", name: "石缝灵芝", category: "resource", unlockRealm: 0, weight: 6, effects: [{ resource: "herbs", min: 3, max: 3 }, { resource: "innerDemon", min: 1, max: 1 }], text: "石缝灵芝药性霸道，药材 +{herbs}，心魔 +{innerDemon}。" },
  { id: "009", name: "风化石碑", category: "rare", unlockRealm: 0, weight: 5, grantTechniqueChance: 25, effects: [{ resource: "cultivation", min: 20, max: 50, scale: "combat", clampTo: "cultivationMax" }], text: "你观风化石碑有悟，修为 +{cultivation}。" },
  { id: "010", name: "遭遇妖狼", category: "combat", unlockRealm: 0, weight: 10, combat: { winRate: 62, win: [{ resource: "cultivation", min: 20, max: 40, scale: "combat", clampTo: "cultivationMax" }, { resource: "beastBones", chance: 35, min: 1, max: 1 }], lose: [{ resource: "hp", min: -30, max: -15, clampMin: 1 }] }, text: "遭遇妖狼，你险胜脱身，修为 +{cultivation}{beastBonesText}。", failText: "遭遇妖狼，你负伤遁走，气血 -{hp}。" },
  { id: "011", name: "散修劫道", category: "combat", unlockRealm: 0, weight: 7, combat: { winRate: 55, win: [{ resource: "spiritStones", min: 50, max: 120, scale: "resource" }], lose: [{ resource: "hp", min: -25, max: -18, clampMin: 1 }] }, text: "散修劫道反被你镇压，灵石 +{spiritStones}。", failText: "散修劫道，你负伤突围，气血 -{hp}。" },
  { id: "012", name: "古剑残匣", category: "equipment", unlockRealm: 0, weight: 4, effects: [{ resource: "forgeMaterials", min: 1, max: 2 }], text: "古剑残匣裂开，炼器材料 +{forgeMaterials}。" },
  { id: "013", name: "草庐丹香", category: "pill", unlockRealm: 0, weight: 4, grantPill: "healing", text: "草庐丹香未散，你拾得回元丹 x1。" },
  { id: "014", name: "旧碑悟道", category: "rare", unlockRealm: 0, weight: 3, grantTechniqueChance: 35, effects: [{ resource: "cultivation", min: 40, max: 40, scale: "combat", clampTo: "cultivationMax" }, { resource: "innerDemon", min: 3, max: 3 }], text: "旧碑悟道，修为 +{cultivation}，心魔 +{innerDemon}。" },
  { id: "015", name: "迷路入瘴", category: "negative", unlockRealm: 0, weight: 3, effects: [{ resource: "hp", min: -20, max: -10, clampMin: 1 }], text: "你误入瘴气，气血 -{hp}。" },
  { id: "016", name: "月下灵草", category: "resource", unlockRealm: 0, weight: 8, effects: [{ resource: "herbs", min: 4, max: 8, scale: "resource" }], text: "月华照灵草，药材 +{herbs}。" },
  { id: "017", name: "妖兽巢穴残骨", category: "resource", unlockRealm: 0, weight: 6, effects: [{ resource: "beastBones", min: 1, max: 3 }], text: "你在妖兽巢穴拾得残骨，妖兽骨 +{beastBones}。" },
  { id: "018", name: "丹炉余火", category: "pill", unlockRealm: 0, weight: 4, effects: [{ resource: "herbs", min: 2, max: 4 }], text: "丹炉余火尚温，药材 +{herbs}。" },
  { id: "019", name: "兽骨腰扣", category: "equipment", unlockRealm: 0, weight: 3, effects: [{ resource: "forgeMaterials", min: 2, max: 3 }], text: "兽骨腰扣可作炼材，炼器材料 +{forgeMaterials}。" },
  { id: "020", name: "灵狐幼崽", category: "pet", unlockRealm: 0, weight: 2, effects: [{ resource: "beastBones", min: 1, max: 1 }], text: "灵狐幼崽一闪而逝，留下妖兽骨 +{beastBones}。" },
];
