# 技术架构

## 当前阶段

纯前端静态应用，无构建工具。

```text
index.html
src/styles.css
src/main.js
src/data/*.js
```

## 推荐代码结构

| 路径 | 作用 |
| --- | --- |
| `src/data/balance.js` | 数值参数和公式配置 |
| `src/data/events.js` | 历练事件数据 |
| `src/data/items.js` | 丹药、装备、材料定义 |
| `src/data/talents.js` | 先天天赋定义 |
| `src/data/techniques.js` | 功法流派定义 |
| `src/main.js` | 状态流、操作逻辑、渲染 |
| `src/styles.css` | 页面样式 |

## 数据原则

- 公式参数放在 `balance.js`，不散落在业务函数里。
- 内容数据放在 `events.js` / `items.js`。
- 存档只保存状态，不保存静态配置。
- 旧存档读取时必须做 normalize。

## 后续可迁移方向

如果项目继续变大：

- 引入 Vite。
- 使用 ES modules。
- 拆分 store、systems、ui。
- 内容数据迁移为 JSON。
