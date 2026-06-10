# 设计文档结构

`production_design.md` 保留为产品总稿和内容池，不直接作为开发唯一依据。

开发时按以下文档执行：

| 文档 | 用途 |
| --- | --- |
| `00_product_brief.md` | 产品定位、平台、MVP 边界 |
| `01_mvp_scope.md` | 第一版必须实现和暂缓内容 |
| `02_math_model.md` | 数值模型、成长曲线、资源闭环 |
| `03_technical_architecture.md` | 前端工程结构、数据流、存档结构 |
| `05_content_expansion_plan.md` | 按境界拆分玩法、地图、敌人、物品和长期内容池 |
| `systems/` | 各系统规则，按模块拆分 |
| `content/` | 事件、装备、丹药、NPC 等内容数据 |

原则：

- `production_design.md` 负责想象力和长期规划。
- `05_content_expansion_plan.md` 负责把长期规划拆成按境界落地的内容池。
- `02_math_model.md` 负责约束数值，不允许系统随意写死公式。
- `content/` 负责可数据化内容，后续应逐步迁移为 JS/JSON 数据表。
- 代码只实现当前 MVP，不被后期系统拖慢。
