# WP02 · 统一课程索引（候选）

基线：3a9d583bc63474a1de937d345cb0f1f5630d9765。本阶段不更改原始课程目录、25 个既有 MDX 或已有 URL。

- `showcase/src/lib/course-catalog.ts` 管理 28 个课程根目录、六个分类、双语标题及目录性质。
- MDX 仍是课程内容、关键词、实验要求、子实验的唯一内容来源。构建时按 repoPath 第一段关联，不用 slug 猜测：保留 huatjavaweblab 和 forestblog-master。
- 目录与桌面 manifest 使用同一构建结果；经典页面课程链接进入站内详情，详情保留原始仓库入口。搜索使用课程双语名和已有 keywords；完整子实验及正文检索留 WP03。
- 补充三门资料型课程，明确无运行证据及实验；不读取或发布 LFS 原件。目录性质 materials 与内容 courseType 不完全相同：智能网联汽车原目录归资料型，但已有实验档案。
- 现有 codePath 是归档入口（也可能为报告或压缩包），并非可执行性承诺。manifest 增加稳定 labId 和本轮 verification=not-run，历史状态 archiveStatus 独立保留。Asset/Evidence/Runner 的完整分型待 WP01 原件盘点及 WP04 执行契约，禁止伪造证据。
- 新增 `npm run check-course-catalog` 并接入现有本地 ci 命令；构建产物核验课程与项目一一对应、稳定 ID、路由、子实验、源路径、资料课及历史 slug。根 README 课程目录由注册表生成，提供只读同步检查及显式生成命令，纳入本地 ci。

验证状态：已核对注册表与原目录顺序一致（28 个）；以 Git blob 哈希确认本地测试的初版 course-catalog.ts 与候选一致，独立 TypeScript strict 检查成功，5 个 Node 单测通过（使用 WP01 统计构造夹具，而非完整 Astro 构建）。后续仅对注册表做格式换行；完整 Astro 构建、格式检查、实际产物及浏览器回归未在本轮执行。当前容器无法解析 GitHub 域名且 Node 22.16 低于仓库要求 22.23.4。候选隔离提交，未合并、未部署；需要在真实仓库环境执行 `npm ci` 后 `npm run ci`。
