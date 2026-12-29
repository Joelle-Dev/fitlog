# AGENTS.md

fitlog · 本地个人训练日志 PWA（Vue 3 + Vant 4 + Vite 5，数据在 IndexedDB）。

## 常用命令

```bash
npm test                      # 单元测试（node --test tests/*.test.js）
node scripts/build-seed.mjs   # 校验并生成 seeds/、public/seeds/、notes/训练记录整理.md
npm run build                 # 构建 dist/
npm run build:docs            # 构建并同步到 docs/（GitHub Pages）
```

## 贴话整理：原始训练笔记 → 预置数据

用户贴一段训练笔记（格式随意）时，按下面处理：

1. **解析**出：课程（日期 / 类型 pt·solo·test / 重点部位 / 课后小结）、动作（名称 / 肌群 / 器材 / 组次 × 次数 / 重量 / 秒计时）、要点
2. **教练原话**进 `coachCues`（来源自动为「教练原话」，原样保留）；**整理补充**进 `cues`，每条以「姿势：/ 发力：/ 呼吸：/ 感觉：/ 易错点：/ 原理：」开头，≤ 60 字，**不复述教练原话**，只补角度、节奏、幅度、目标肌群等增量信息
3. 动作 / 器材 / 要点写 `scripts/build-seed-data.mjs`（`EXERCISES` / `EQUIPMENT`，`coachCues` + `cues` 分开）；课程 / 模板写 `scripts/build-seed-sessions.mjs`（`SESSIONS` / `TEMPLATES`）
4. **动作词典**（开源动作库本地化）在 `scripts/dict-*.mjs`（胸/背/腿臀/肩臂/核心有氧全身/补充），词条 `origin: 'dict'`，手写精解 `origin: 'course'`，自建为空——App 里以「课程 / 自建 / 词典」徽标区分（动作与器材同理）；器材按名称自动入库（`EQUIP_KIND` 定类型），同名动作会直接 build 失败
5. 预置内容有变化时，把 `src/lib/seed.js` 的 `SEED_VERSION` 加一（老设备靠它同步）
6. `node scripts/build-seed.mjs`（有内容变化会提示 bump 版本）→ `npm test`

## App 内「AI 整理笔记」

- 入口在 `src/views/SessionRecordView.vue`（粘贴 → `parseNote` → 填草稿 + 自动建/连动作，教练口令存「教练原话」要点）
- `src/lib/aiParse.js`：OpenAI 兼容接口调用与提示词（默认 SiliconFlow 免费模型；选服务时注意浏览器跨域——智谱 / Groq 的预检不通）；`src/utils/noteParser.js`：本地规则解析（纯函数，测试在 `tests/noteParser.test.js`）
- 同名动作匹配用 `src/lib/merge.js` 的 `nameKey`（忽略括号注释）

## 交互细节

- 课程列表点卡片 → **下滑弹层**看详情（`SessionDetailView` 以 `embedded` 内嵌，`v-swipe-close` 指令实现把手下拉关闭：`src/utils/swipeClose.js`，挂在弹层内容节点上而非 van-popup 组件）
- 列表页（meta.keepScroll）由 keep-alive 保活 + 路由记忆滚动位置；详情 / 记课页每次新鲜加载

## 数据与合并约定

- 集合 store 统一走 `src/composables/createCollectionStore.js`；Worker 批量写入后通过 `src/lib/dataEvents.js` 通知各 store 自动刷新
- 饮食计算在 `src/lib/nutrition.js` + `nutritionData.js`，页面拆在 `src/components/nutrition/`；体重记录 store 为 IndexedDB `metrics`（`useMetrics`），备份 schemaVersion 2 会带 `metrics` 与 `profile`（AI Key 不导出）

- 同 id 记录导入时「只补不覆盖」（本机优先，补空缺字段与要点，`mergeImport`）；**同名动作 / 器材、同一天同样动作的课程自动合并**，规则在 `src/lib/merge.js`（名称比对忽略括号注释，如「点地单腿硬拉（Kickstand RDL）」=「点地单腿硬拉」）
- 种子升级逻辑在 `src/lib/seed.js`：只覆盖用户没编辑过的预置记录（`updatedAt === createdAt` 视为机器写入）；退役动作 id 放 `RETIRED_EXERCISES`
- 「恢复默认数据」（`resetToDefaults`）= 清空后重载种子：**初始化只含 3 节课 + 默认库**的保证，演示 / 测试残留一键清掉（设置 → 危险区）
- 原始预置基线存 `scripts/seed-baseline-2026-12-6.fitlogbackup`（老设备升级时判断哪些记录没被改过）
- 字段上限（normalize* 会截断）：动作名 40、要点 200、课后小结 1000、组备注 100

## 文档

- `notes/训练记录整理.md` 由脚本生成（精解版课程文档），不要手改
- `README.md` 有功能概览、部署方式、种子数据说明
