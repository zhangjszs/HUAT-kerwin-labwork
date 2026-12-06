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

现有项目名为 `huat-kerwin-labwork`。如果使用 Git 集成，在 Pages 项目的构建设置中将根目录设为 `showcase`、构建命令设为 `npm run build`、输出目录设为 `dist`。项目根目录中的 `.node-version` 指定 Node.js 22.23.4；如控制台已有 `NODE_VERSION` 覆盖，需确认不低于 22.23.4。

对于已授权的 Wrangler 会话，可在 `showcase` 目录构建后上传静态产物：

```sh
npx wrangler pages deploy dist --project-name huat-kerwin-labwork
```

## 首页：CRT 机房与经典阅读

- 默认首页先保留静态内容，React 桌面挂载成功后再切换；禁用 JavaScript 时仍可阅读原首页。`/?mode=classic` 始终保留原版。
- 只有视口至少 1024px、未开启减少动态效果且 WebGL 2 可用时，才动态请求 3D 包；其他情况使用相同的 2D 桌面。3D 初始化失败或上下文丢失也退回 2D。
- 课程与专题仍使用现有 Content Collections；阅读器仅打开本域静态专题和关于页，不接入第三方文件、网页或执行器。聚焦时保留同一个桌面和窗口状态，解除 3D 屏幕的 CSS 投影。Esc 或「退回机房」退出。
- 桌面复用原站 `theme=dark/light` 和 `preferred-lang=zh/en`。英文模式翻译界面与清单摘要，原始课程正文保持原文。
- `npm run ci` 额外核对构建后的静态路由与独立 3D 包，并要求 3D 主包不被首页 HTML 预加载。
