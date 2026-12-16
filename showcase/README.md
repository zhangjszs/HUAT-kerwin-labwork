# HUAT Labwork 课程档案

课程档案的独立站点部署在 [Cloudflare Pages](https://huat-kerwin-labwork.pages.dev/)。源码和课程资料在本仓库的各课程目录，项目说明与技术文章由这个目录的 Astro 应用生成。

## 本地开发

使用 Node.js 22.23.4 或更高版本（`.node-version` 固定为 22.23.4）。从仓库根目录执行：

```sh
cd showcase
npm ci
npm run dev
```

使用 `npm run check` 检查类型，然后运行 `npm run build` 生成 `showcase/dist`。`npm run preview` 可预览构建产物。

## Cloudflare Pages

生产发布采用 Cloudflare Pages Git 集成，避免与 Wrangler 手动发布重复。生产分支应设为 `main`；GitHub Actions 在 PR 阶段执行格式、单测、类型、构建、静态资源与 Chromium 验收，合入后 Cloudflare Pages 从 `showcase` 执行 `npm run build` 并发布 `dist`。在仓库设置中将 Labwork acceptance、CodeQL showcase、GitHub Actions security audit 设为 main 的必需检查，并禁止绕过检查直接推送。该分支保护配置需要在 GitHub Settings 中由仓库管理员确认；本仓库文件无法代替账户级保护规则。

现有项目名为 `huat-kerwin-labwork`。如果使用 Git 集成，在 Pages 项目的构建设置中将根目录设为 `showcase`、构建命令设为 `npm run build`、输出目录设为 `dist`。项目根目录中的 `.node-version` 指定 Node.js 22.23.4；如控制台已有 `NODE_VERSION` 覆盖，需确认不低于 22.23.4。

对于已授权的 Wrangler 会话，可在 `showcase` 目录构建后部署静态产物和 Pages Functions：

```sh
npx wrangler pages deploy dist --project-name huat-kerwin-labwork
```

## 首页：CRT 机房与经典阅读

- 默认首页先保留静态内容，React 桌面挂载成功后再切换；禁用 JavaScript 时仍可阅读原首页。`/?mode=classic` 始终保留原版。
- 只有视口至少 1024px、未开启减少动态效果且 WebGL 2 可用时，才动态请求 3D 包；其他情况使用相同的 2D 桌面。3D 初始化失败或上下文丢失也退回 2D。
- 课程与专题仍使用现有 Content Collections；阅读器仅打开本域静态专题和关于页，不接入第三方文件、网页或执行器。点击 042 号 CRT 或在机房滚轮推近后进入原生 Aero 桌面；无弹窗时 Esc 或「退回机房」返回环视。窗口内文章使用原有静态页内嵌模式。
- 桌面复用原站 `theme=dark/light` 和 `preferred-lang=zh/en`。英文模式翻译界面与清单摘要，原始课程正文保持原文。
- `npm run ci` 额外核对构建后的静态路由与独立 3D 包，并要求 3D 主包不被首页 HTML 预加载。

## 启用全站流量统计（可选）

参考 [Cloudflare Pages KV 绑定文档](https://developers.cloudflare.com/pages/functions/bindings/#kv-namespaces)。

1. 在 Cloudflare 控制台的 **Workers & Pages → KV** 创建一个专用命名空间，例如 `huat-labwork-stats`。
2. 打开 **Workers & Pages → huat-kerwin-labwork → Settings → Bindings → Add → KV namespace**（旧版界面在 **Settings → Functions → KV namespace bindings**），环境选择 Production，变量名填写 `LABWORK_STATS`，选择刚创建的命名空间。若也测试 Preview，建议绑定另一个命名空间。
3. 重新部署，确保 Pages 根目录仍为 `showcase`。直接上传时在该目录用 Wrangler，而不是只在控制台拖拽上传 `dist`：这样会同时发布 `functions/api/stats.ts`。访问 `/api/stats`，看到 `"mode":"cloud"` 后即已接通；历史访问不会补录。

计数是匿名页面浏览量，不是独立访客数。浏览器只发送站内规范路径（没有查询参数、引荐地址、Cookie、身份或 IP），同浏览器同路径 30 秒内不重复上报。接口只接受已发布的 HTML 页面；统计日期使用北京时间。未配置 KV、静态预览或 API 不可用时，仅在本机记录并在流量监控标明来源。浏览器拒绝存储时仅在当前页面内存保留，刷新会丢失。

KV 每次访问写一条不可变事件以避免并发覆盖；读取存在最终一致性和短期缓存，线上数字可能延迟。该实现适用于低流量课程归档站，并受 Cloudflare 套餐的 KV 读写额度约束。聚合最多遍历 32 页（每页 1,000 条），超出扫描容量时回到本地模式，不把部分数据当成全站总量；如长期流量接近此量，应迁移到支持原子聚合的存储，不要仅增大扫描上限。
