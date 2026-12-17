# WP07 · 验收候选

基线 a87539424ddab63eb9de18c3e36b4f0225fd166e。本轮本地容器 git ls-remote 因 DNS 失败，Node v22.16.0 低于 >=22.23.4，不能原生完整构建。新增只读权限 hosted CI，隔离分支 push 触发，不部署、不合并；即使格式检查失败，也独立收集其他门禁结果。Node 24，沿用工作站验证过的 action pin 与 Playwright 版本。浏览器测试依赖单独安装在 runner temp，不修改项目锁文件；外部请求禁止。

固定默认输入 23 个（含三旧实验），从 WP06 固定源回读运行两次完全相同，286 帧；保存 golden 输入、结果、帧数，之后原生 Node 回放比较。该 golden 由当前实现生成，独立正确性仍依赖 WP04/WP05 既有预期答案/性质测试。新增默认运行 P95 100 ms 上限、首页 gzip 150 kB、图谱 JSON gzip 100 kB、实验箱 chunk gzip 100 kB、既有 CRT 350 kB 门禁。阈值为候选工程预算，不是已测浏览器性能。

新增 Chromium 端到端验收覆盖全部 20 新实验选择/结果、导出、非法输入、图谱筛选与跳转、桌面搜索、历史实验 iframe 锚点、移动端图谱。将实验搜索轻量 metadata 与算法分离，并设置一致性门禁。原始课程代码、LFS 原件、硬件实验不视为已复现。完整 hosted 结果待确认，格式与浏览器可能暴露前序候选缺陷，不得将候选视为 release-ready。

## 第一次 hosted 验收

[Actions 49783216384](https://github.com/zhangjszs/HUAT-kerwin-labwork/actions/runs/49783216384)，固定提交 33a3a2f287a02771fa5075b82dd94264f50b9357。npm ci 成功；原生 Node 单测 86 组全部通过（5+8+10+22+6+14+6+15），23 个默认实验 golden 回放通过，115 次计时样本 P95 0.159 ms（runner CPU 算法时间，不含浏览器）。格式检查失败；Astro 74 个级联错误，根因之一为 WP02 manifest 的 automotive-introduction 属性未引用；构建失败，静态和浏览器门禁跳过。现修复该语法错误，另补七个边界压力场景。独立运行：最大轨迹帧数 277（排序），最大紧凑 JSON 460941 字符（RR 调度），非所有输入穷举。125/125 声明归档路径通过固定 Git tree 核查，2 个子实验未声明路径。第二轮仍需真实 CI 证明。格式诊断仅在失败后生成，不在改写后的工作树上伪装原提交验收成功。


## CI/CD 完整性补充

- CI 固定使用 `.node-version` 指定的 Node 版本，与 Cloudflare Pages 构建环境一致；npm 缓存以 `showcase/package-lock.json` 为键。
- `check-assets` 纳入静态验收和 `npm run ci`，缺失的代码片段阻止发布；截图缺失仅为警告。
- 主分支 push 也执行完整验收，PR 到 main 同时触发 CodeQL 与 zizmor 安全审计。
- Dependabot 同时维护 npm 与 GitHub Actions 依赖，仍不自动合并。
- CD 使用 Cloudflare Pages Git 集成，生产分支为 main；未添加第二套 Wrangler 自动部署，避免与现有 Git 集成重复发布。


## Security audit follow-up

The first PR security audit found one low-severity `adhoc-packages` issue because Playwright was installed into a temporary directory without a committed lockfile. The browser runner is now a locked `showcase` devDependency (`playwright@1.66.0`) with its full npm dependency graph committed in `package-lock.json`. CI installs it only through `npm ci` and invokes the local Playwright CLI; no ad-hoc package installation remains.
