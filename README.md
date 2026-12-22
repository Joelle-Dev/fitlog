# fitlog · 训练日志

本地优先的个人健身记录 PWA。把每节私教课 / 自主训练的动作、组数、次数、重量记下来，沉淀教练要点到动作库，用统计复盘和训练模板，一步步练成自己的训练体系。数据只保存在本机浏览器。

## 功能

- **记一节课**（课后补记）：时间、时长、类型（私教课 / 自主训练 / 体能测试）、教练、重点部位、RPE、课后小结；按动作录入每组次数 / 重量 / 休息 / 备注。支持「快填 组×次 铺组」「添加一组沿用上一组」、次数/秒单位切换（如 30 秒战绳）、只记动作和要点不填组次；也支持「复制某节课」「从计划铺动作」
- **教练要点**：记课时随手记下的发力点、易错点，一键沉淀进动作库，自主训练时随时翻
- **课程记录**：按月分组时间轴，单课详情可编辑 / 删除 / 一键「存为模板」
- **训练日历**：按月查看训练日分布，点开任意一天看当天练了什么；空白日可直接补记当天课程
- **训练库**：动作库（目标肌群、关联器材、要点清单）+ 器材库（类型、被多少动作引用）
- **训练分析**：近 12 周训练次数与容量、部位分布（按组数）、单动作进步曲线（最大重量 / 估算 1RM）、RPE 趋势
- **训练计划**：从练过的课一键生成模板，编辑目标组 / 次 / 重，选模板「开始训练」照着练
- **数据**：完整备份 / 导入（.fitlogbackup）、CSV 导出（课次汇总 / 组明细）、深浅色主题

## 技术栈

Vue 3 + Vant 4 + Vue Router 4 + Vite 5 + vite-plugin-pwa，数据使用 IndexedDB（Web Worker 处理备份 / 导出）。

## 本地开发

```bash
npm install
npm run dev        # 开发服务
npm test           # 单元测试
npm run stress     # 数据压测，可用 STRESS_TOTAL 调规模
```

## 构建与部署

```bash
npm run build:docs   # 输出 dist/ 并复制到 docs/
```

GitHub Pages 使用分支部署：Branch `main`，Folder `/docs`。部署到别的地址或仓库名时，构建前设置环境变量：

```bash
VITE_APP_START_URL=/仓库名/ VITE_APP_SCOPE=/仓库名/ \
VITE_APP_PUBLIC_URL=https://你的地址/ npm run build:docs
```

**Logo 与图标**：`design/fit-source.jpeg` 是原始 logo。依次执行：

```bash
python3 scripts/extract_logo.py   # 保留底色、去掉角标水印并裁剪 → design/fitlog-logo.png + public/icons/logo.png
python3 scripts/make_icons.py     # 由 logo 生成图标 / og 图 / 17 个 iOS 启动图（同底色 #fdf3f1）
```

应用内 logo（首页头部、设置页、启动页）统一引用 `public/icons/logo.png`（不透明 PNG，保留原图底色 `#fdf3f1`，右下角「豆包AI生成」水印已随裁剪去掉）。脚本纯标准库实现（JPEG 转换借用 macOS `sips`），换 logo 只需替换 `design/fit-source.jpeg` 后重跑两步。

```bash
python3 scripts/extract_logo.py   # 抠掉米白背景 → 透明母版 design/fitlog-logo.png + public/icons/logo.png
python3 scripts/make_icons.py     # 由透明 logo 生成图标 / og 图 / 17 个 iOS 启动图
```

应用内 logo（首页头部、设置页、启动页）统一引用 `public/icons/logo.png`；图标与启动图用米白底（#fff6ef）衬托黑色 logo。脚本纯标准库实现（JPEG 转换借用 macOS `sips`），换 logo 只需替换 `design/fit-source.jpeg` 后重跑两步。

## 预置数据（种子备份）

`seeds/fitlog-notes-2026-12.fitlogbackup` 是把 12.15 / 12.18 / 12.21 和补记的「90° 站姿肩胛骨后缩」整理成的备份：20 个动作（含教练要点 / 补充要点）、10 件器材、3 条课程记录。

- **首次打开自动载入**：本机数据库为空时，App 会自动把 `public/seeds/` 里的这份记录写进 IndexedDB（只执行一次，之后清空数据不会自动填回）
- 也可在 **设置 → 导入备份** 手动选择 `.fitlogbackup` 文件导入
- 整理后的可读版：`notes/训练记录整理.md`
- 修改种子数据后重新生成：`node scripts/build-seed.mjs`（同时写入 `seeds/` 与 `public/seeds/`）

## 数据与隐私

训练记录、动作库、器材、计划只存在本机 IndexedDB，不会上传。换设备或清理浏览器数据前，请先在「设置 → 导出备份」保存 `.fitlogbackup` 文件。
