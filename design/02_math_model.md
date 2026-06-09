# 数值模型

## 审查结论

当前总设计书内容丰富，但数值风险明显：

- 系统数量过多，若同时实装，资源来源会叠加失控。
- 丹药、装备、灵宠、天赋、宗门都能提供加成，需要统一上限和叠加规则。
- 事件奖励覆盖 100 种，但没有按境界做奖励倍率，后期会出现低阶事件无意义或高阶事件爆炸。
- 当前代码中的修为上限公式较平滑，但分散写死，不利于后续调参。

MVP 数值原则：

- 第一小时只允许 3 个主要成长来源：闭关、历练、炼丹。
- 装备、灵宠、天赋在 MVP 只作为小额加成或数据预留。
- 所有百分比加成先采用加法叠加，再统一经过上限裁剪。
- 单次事件奖励不超过当前境界 3-5 分钟平均收益。

## 境界层级

统一使用 10 个大境界，每个大境界 9 层。

全局层级：

```text
globalLayer = realmIndex * 9 + layer
炼气一层 = 1
炼气九层 = 9
筑基一层 = 10
```

## 修为上限

```text
cultivationMax = floor(120 * 1.34 ^ (globalLayer - 1))
```

MVP 前期目标：

| 境界 | 修为上限 | 目标体验 |
| --- | ---: | --- |
| 炼气一层 | 120 | 1-3 分钟首次突破 |
| 炼气二层 | 160 | 继续熟悉操作 |
| 炼气三层 | 214 | 开始需要历练/丹药 |
| 炼气四层 | 287 | 引导洞府升级 |
| 炼气五层 | 384 | 第一小时目标 |
| 炼气六层 | 514 | 需要资源循环 |

## 灵气产出

```text
auraPerSecond = (2 + caveLevel * 1.5) * (1 + auraRegenBonus)
auraMax = 180 + (caveLevel - 1) * 80 + realmIndex * 50
```

MVP 不让玩家开局长时间等灵气。基础洞府必须支撑连续点击数次闭关，装备和功法后续再作为额外加成接入。

## 手动闭关

```text
manualCultivationGain = floor(24 + caveLevel * 6 + globalLayer * 1.2)
manualAuraCost = 20
```

设计目标：

- 手动闭关收益明显高于挂机。
- 前期每 10-25 秒可进行数次有效操作。

## 自动挂机修炼

```text
autoAuraCostPerSecond = 12
autoCultivationGainPerSecond = floor(4 + caveLevel * 2 + realmIndex * 1)
```

限制：

- 自动修炼必须受灵气约束。
- 洞府等级越高，自动修炼越稳定。

## 历练消耗和收益

```text
adventureHpCost = 10
resourceRewardScale = 1 + realmIndex * 0.45 + floor((layer - 1) / 3) * 0.12
combatRewardScale = 1 + realmIndex * 0.55 + floor((layer - 1) / 3) * 0.15
```

基础事件奖励先乘以 `rewardScale` 后取整。

## 突破成功率

```text
breakthroughRate = clamp(
  58
  + caveLevel * 2
  + artifactLevel * 1
  + pillBonus
  + equipmentBonus
  + talentBonus
  - innerDemon * 0.5,
  5,
  95
)
```

MVP 建议：

- 基础成功率从 60% 调整为 58%，给洞府/丹药/法器留空间。
- 破境丹提供 +10%。
- 心魔每点 -0.5%。
- 所有系统最终裁剪到 5%-95%。

## 炼丹成功率

```text
alchemyRate = clamp(70 + furnaceLevel * 5 + equipmentBonus + talentBonus, 5, 95)
```

MVP 暂无炼丹炉升级，`furnaceLevel = 0`。

## 洞府升级成本

```text
caveUpgradeCost = [100, 260, 620, 1400, 3100]
```

目标：

- 15 分钟内有机会升二阶。
- 1 小时内二阶稳定，三阶需要主动历练。

## 本命法器升级成本

```text
artifactUpgradeCost = [80, 190, 440, 980, 2100]
```

目标：

- 与洞府升级形成选择：升洞府提高长期收益，升法器提高历练和突破。

## 功法升阶成本

功法采用与本命法器相同的阶位成长模式：

```text
techniqueUpgradeCost = [80, 190, 440, 980, 2100]
```

目标：

- 功法和法器都走“一阶到六阶”的长期养成节奏。
- 法器偏战斗、突破、历练，功法偏流派效率和角色构筑。
- MVP 可先只预留字段，后续实现时再接入不同流派加成。

## 百分比加成规则

加成分为三类：

```text
base：基础公式
flat：固定值加成
percent：百分比加成
```

计算顺序：

```text
final = floor((base + flat) * (1 + percentTotal))
```

MVP 上限：

| 加成类型 | 上限 |
| --- | ---: |
| 修炼收益加成 | 50% |
| 灵气恢复加成 | 50% |
| 历练收益加成 | 60% |
| 装备掉落率加成 | 25% |
| 突破成功率额外加成 | 30% |
| 炼丹成功率额外加成 | 25% |

## 平滑性检查

MVP 前期节奏合理区间：

| 时间 | 目标 |
| --- | --- |
| 0-1 分钟 | 创建角色、理解主界面 |
| 1-3 分钟 | 第一次突破 |
| 3-8 分钟 | 进行历练，拿到炼丹资源 |
| 8-15 分钟 | 炼第一枚丹，开始洞府升级 |
| 15-60 分钟 | 炼气三到五层，形成洞府/法器选择 |

如果实际测试偏慢：

- 优先提高基础灵气产出或初始灵气。
- 不要直接降低突破门槛。

如果实际测试偏快：

- 优先提高洞府和法器升级成本。
- 不要直接降低事件趣味奖励。
