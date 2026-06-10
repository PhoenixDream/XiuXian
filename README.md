# 修仙界卷王传说

本项目是本地静态 Web 修仙挂机 RPG。

## 启动方式

直接打开 `index.html`，或在项目目录启动静态服务器：

```powershell
python -m http.server 5173
```

访问：

```text
http://localhost:5173
```

## 当前架构

```text
index.html
src/
  main.js
  styles.css
  data/
    balance.js
    events.js
    items.js
    talents.js
    techniques.js
design/
  README.md
  00_product_brief.md
  01_mvp_scope.md
  02_math_model.md
  03_technical_architecture.md
  04_implementation_plan.md
  05_content_expansion_plan.md
  production_design.md
```

## 设计原则

- `production_design.md` 是长期内容池。
- `design/02_math_model.md` 是实际开发数值依据。
- `src/data/*.js` 是当前 MVP 的数据源。
- 代码只实现 MVP，不一次性吃下宗门、道侣、家族等后期系统。
- 桌面端采用固定视口三栏布局：左侧人物状态区，中间日志/事件区，右侧 Tab 功能区；外层页面不滚动，各栏内部滚动。右侧 Tab 暂含行动、背包、功法、炼丹、炼器、宗门、图鉴、设置。
- 功法按不同流派设计，采用与本命法器相同的阶位成长模式：一套功法可升阶，不同流派提供修炼、历练、突破、炼丹、炼器等方向加成。
- `design/05_content_expansion_plan.md` 负责按境界规划地图、敌人、物品、丹药、功法和长期系统解锁。

## 已实现

- 创建角色。
- localStorage 存档。
- 离线收益。
- 洞府灵气产出。
- 手动闭关。
- 挂机修炼。
- 休息调息。
- 境界突破。
- 数据化历练事件。
- 数据化丹药炼制和使用。
- 创建角色先天天赋三选一。
- 功法书背包参悟、功法流派切换和升阶。
- 多地图历练事件池。
- 敌人类型模板和回合制战斗面板。
- 战斗胜利后的搜刮、调息、追击、放过选择。
- 当前目标面板。
- 任务板：按境界开放短任务，完成后领取资源奖励。
- 职业熟练度：炼丹、炼器拥有等级和经验，成功率随等级成长。
- 状态 Buff：丹药可提供临时状态，状态会随行动次数消耗。
- 功法修行类型：功法区分灵修、剑道、体修、丹道、器道、符阵、御兽、机缘、魔道等类别。
- 动态炼丹房和复合材料配方。
- 基础炼器台：淬炼精铁、打造护符/法衣/灵戒，产出装备词条。
- 洞府升级。
- 本命法器升级。
- 日志。
