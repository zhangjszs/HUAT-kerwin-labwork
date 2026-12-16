# WP01 · 全仓课程资产基线审计

日期：2026-12-16  
审计对象：`main@308f003a23883676b8f01c83b346ab0f66524f2f`  
状态：目录与结构化档案盘点完成；原件、报告与逐实验运行验收待补（PARTIAL）。

## 1. 审计口径

- 使用固定提交的 Git Tree API 递归枚举，返回 3844 个条目（含目录），未截断；其中 2548 个 blob。课程一级目录共 28 个，均有 README。
- 读取全部 25 个 `showcase/src/content/projects/*.mdx`，核对 frontmatter 中 assignmentBrief、subLabs、codePath 和 repoPath，并将声明路径与固定提交的树匹配。
- 课程根目录排除 .agent、.github、docs、scripts、showcase、tests。源码候选扩展名：c、cc、cpp、cxx、h、hpp、java、kt、py、ipynb、asm、s、sql、sh、m、v、sv、js、ts、jsp、html、xml；包含第三方、生成物和配置候选，不等同于可运行源码。文档候选：pdf、doc/docx、ppt/pptx、xls/xlsx、odt、rtf；包括报告、课件、模板、数据等，不等同于有效报告。报告命名线索按上述文档路径包含“报告”或 report（不区分大小写）统计。
- 构建配置候选按文件名 CMakeLists.txt、Makefile、pom.xml、build.gradle(.kts)、requirements.txt、pyproject.toml、Dockerfile、package.json 统计；未验证可构建性。
- 本轮未拉取 LFS 原件、解压 ZIP、运行原始实验、重新执行 showcase CI 或验收部署。下表的历史证据来自固定版本 MDX，不是 2026-12-16 的重新运行结果。未验证不等于失败。

## 2. 全仓盘点

| 课程根目录 | blob | 源码候选 | 文档候选 | 报告命名线索 | 构建候选 | MDX 子实验 |
|---|---:|---:|---:|---:|---:|---:|
| algorithm-design-analysis | 24 | 16 | 6 | 0 | 0 | 5 |
| android-mobile-development | 1105 | 503 | 6 | 0 | 54 | 5 |
| automotive-introduction | 23 | 0 | 22 | 0 | 0 | 0 |
| c-course-design | 30 | 2 | 2 | 1 | 1 | 3 |
| compiler-principles | 12 | 6 | 1 | 0 | 1 | 3 |
| computer-network | 57 | 3 | 32 | 1 | 0 | 11 |
| computer-organization | 6 | 0 | 5 | 0 | 0 | 4 |
| data-analysis-course-design | 23 | 3 | 5 | 4 | 0 | 4 |
| data-analysis-visualization | 43 | 12 | 28 | 2 | 1 | 6 |
| data-collection-preprocessing | 41 | 27 | 0 | 0 | 0 | 8 |
| data-structures-course-design | 33 | 15 | 2 | 2 | 1 | 4 |
| data-structures | 62 | 38 | 17 | 17 | 0 | 8 |
| database | 22 | 3 | 3 | 0 | 0 | 3 |
| embedded-systems | 16 | 5 | 8 | 0 | 0 | 5 |
| intelligent-connected-vehicle-course-design | 115 | 56 | 0 | 0 | 1 | 3 |
| intelligent-connected-vehicle | 46 | 1 | 36 | 6 | 0 | 6 |
| java-course-design | 5 | 0 | 0 | 0 | 0 | 4 |
| java-web-lab | 87 | 49 | 6 | 0 | 4 | 5 |
| javaweb-course-design | 316 | 164 | 0 | 0 | 1 | 4 |
| linux-system-application | 75 | 25 | 6 | 0 | 0 | 6 |
| microcomputer-course-design | 7 | 2 | 4 | 1 | 0 | 2 |
| microcomputer-principles | 37 | 30 | 6 | 0 | 0 | 7 |
| ml-practice | 3 | 1 | 0 | 0 | 0 | 4 |
| operating-system | 50 | 29 | 17 | 0 | 0 | 6 |
| project-management | 3 | 0 | 2 | 0 | 0 | 0 |
| school-java-homework | 21 | 18 | 0 | 0 | 0 | 7 |
| software-engineering | 26 | 1 | 23 | 1 | 0 | 4 |
| spss | 3 | 0 | 1 | 0 | 0 | 0 |
| 合计 | 2291 | 1009 | 238 | 35 | 64 | 127 |

25/28 个根目录对应 MDX（89.3%）；全部 25 份 MDX 具备 assignmentBrief 和 subLabs，合计 127 个子实验；125 个 codePath 声明全部存在于基线树，另外 2 个无 codePath（software-engineering 的子实验）。路径存在只说明归档对象存在，不意味着它是源码、原件可下载或可执行。四篇 deep-dives 不计入课程数。javaweb-course-design 对应 forestblog-master（repoPath 是其子目录），java-web-lab 对应 huatjavaweblab。

未独立建档：automotive-introduction、project-management、spss。汽车概论 A 是作业与课件；项目管理是作业与参考资料（README 链接“项目管理作业.docx”，实际“项目管理作业题.docx”）；SPSS 是论文模板与图片。三者应先标为资料型课程，而非编造实验。Java 课程设计的四个源码 ZIP 未计入展开源码数量；不得以零源码候选推定其没有代码。

## 3. 历史运行证据与阻塞矩阵

以下每行以该课程的 MDX 为证据入口；各子实验名称、摘要和声明路径保留在对应 frontmatter 中。当前运行验收均为 NOT_RUN；历史证据仅记录已描述的范围，禁止推导为整个课程通过。

| MDX slug / 目录 | 历史证据摘要 | 主要未验证或已知问题 |
|---|---|---|
| algorithm-design-analysis | 五个 C++ 程序编译、样例运行 | 图边界及路径输出错误；未覆盖任意输入 |
| android-mobile-development | SQL 合成数据抽测、源码核对 | 未 Gradle/APK 构建及设备联调 |
| automotive-introduction | README 与资料路径 | 无 MDX；原件及授权待核 |
| c-course-design | 临时兼容夹具业务函数抽测 | 原样 Linux 缺 windows.h；Windows UI 未验 |
| compiler-principles | 编译及表达式样例运行 | 词法数值覆盖、错误输出分支不可靠 |
| computer-network | 报告核对、RED/ARED Python 合成仿真与种子 42 | 未复跑 Packet Tracer、真实链路、Java 聊天 |
| computer-organization | TEC-4 四份实验记录、位运算和微地址复算 | 无硬件复测；ALU 与存储器记录有差异 |
| data-analysis-course-design | Notebook AST、LFS 原件历史核对、纯函数抽测 | 淘宝 CSV 缺失、评估泄漏风险、未重训 |
| data-analysis-visualization | Notebook 静态检查（101 格中 100 格通过） | 缩进错误、无保存输出、未训练 |
| data-collection-preprocessing | 27 份 Notebook 静态检查、历史截图核对 | 输入数据缺失；未运行外部平台及服务 |
| data-structures-course-design | Qt 源码核对、Python 语法检查 | 未重新构建 Qt 或验证 GUI |
| data-structures | 图遍历和阶乘样例运行 | 19! 错误、二叉树 conio.h 阻塞 |
| database | SPJ 合成 SQLite 查询核验 | MySQL/Qt 运行未验，DDL 分号问题 |
| embedded-systems | 用户态 C 编译、旧 ELF 只读检查 | 未加载内核模块或重建 Qt；旧依赖 |
| intelligent-connected-vehicle-course-design | Python AST | 未加载权重、摄像头、GUI、实车 |
| intelligent-connected-vehicle | 标定 XML 复算、2779 条 GPS 报文校验 | 未重新标定、运行 MATLAB 或实车 |
| java-course-design | 部分 Java 编译、贪食蛇 headless 回调抽测 | ZIP 原件本轮未取；BCEL 兼容和 GUI 未验 |
| huatjavaweblab | 五组 Java 编译、购物车对象抽测 | 未运行 Tomcat/JSP/MySQL；删除动作未接通 |
| forestblog-master | DDL、POM 与源码静态检查 | 未打包 WAR 或部署 |
| linux-system-application | 13 个 Bash 语法检查、C 语法检查 | 未运行脚本、无可用 Makefile |
| microcomputer-course-design | 控制字与延时静态分析 | 控制字装载不匹配；未接实验箱 |
| microcomputer-principles | ADC/AAA 独立语义复算、汇编静态核对 | 未汇编或运行 DOS/Proteus/硬件 |
| ml-practice | 9 个 Notebook 代码格中 8 个 AST 通过；合成抽测 | 字符串语法错误、未训练 |
| operating-system | POSIX 进程/同步/管道、调度及文件样例运行 | 分区回收 ASan UAF，非完整回归 |
| project-management | README 与资料路径 | 无 MDX；README 文件名不匹配 |
| school-java-homework | Java 编译证据 | Swing、线程及网络交互未联调 |
| software-engineering | C++ 电话格式运行与 10 条断言 | 设计文档不是可运行系统；README 旧链接 |
| spss | README、模板及图片路径 | 无 MDX；图片隐私及原件待核 |

## 4. 站点数据与实验契约缺口

- `showcase/src/components/LabworkCourseIndex.astro` 手工定义 28 个目录与 6 个方向；`showcase/src/content.config.ts` 独立维护项目/专题 Schema；`showcase/src/lib/labwork-manifest.ts` 生成桌面 manifest，但独立维护英文摘要；根 README 又单独维护目录。四者需明确权威来源。
- `showcase/src/components/win7/desktop-target.ts` 仅索引程序、游戏、三个实验、课程和专题，课程索引未包含 subLabs 及正文，schema keywords 亦未被 manifest 投影到搜索入口；最多返回八项。
- `showcase/src/components/win7/apps/sandbox/algorithms.ts` 与 Labs.tsx 实现迷宫 BFS/DFS/A*、RED 和 FCFS/SJF/RR 三种交互实验。固定迷宫和调度输入、缺少通用执行契约、可导出轨迹和统一运行记录。保留现有交互行为；不把浏览器算法模拟称作执行原始 C++/硬件实验。
- `showcase/package.json` 有本地 ci 命令；当前树的 GitHub 工作流只有 codeql-showcase 与 zizmor。未见专门执行全部学习内容、算法契约与原实验复现的工作流。根 tests 目录 README 指明是练习代码而非统一测试套件。
- AGENTS.md 中“无 CI”描述与当前存在工作流的事实不完全一致；后续在相关阶段更新文档。

## 5. WP02 数据设计约束与验收

建议先统一实体，再迁移 UI；原始课程目录、课程设计、MDX slug 与已有深链接不得擅自重命名。新增字段必须允许 unknown/unsupported，不以历史 Completed 代替验证通过。

| 实体 | 建议最小字段 |
|---|---|
| Course | 稳定 id、repoPath、双语标题、分类、kind（lab/design/materials）、可选 archiveSlug、来源引用 |
| Lab | 稳定 id、courseId、title、summary、概念 id、assets、可选 runnerId |
| Asset | repo-relative path、kind（source/report/handout/dataset/archive/other）、sourceRef、原件核验状态、可选报告关联 |
| Evidence | labId、sourceRef、环境、命令、输入、结果、日期、验证类型及状态；历史文字证据与本轮实测分离 |
| Runner | runnerId、executionMode（browser/native/external/manual）、输入输出契约、运行限制、可复现依赖 |

WP02 验收目标：28 个目录全覆盖、25 个既有档案及 127 个子实验不丢失、125 个声明路径保持可追溯、3 个资料型目录可检索、无重复 ID、无悬空关系、既有 URL 兼容。课程目录、桌面 manifest、搜索与统计由同一规范化数据投影；避免新增另一份重复的手工列表。

## 6. 剩余工作与退出门槛

WP01 的结构盘点可作为 WP02 输入，但完整资产审计尚未通过：需要在可访问仓库工作树和 LFS 的隔离环境中，将 238 个文档候选逐项分类、核实原件与授权/隐私边界、将报告映射到实验、展开并审查归档源码、建立 127 个子实验逐项证据状态。对硬件或缺失数据的实验标记 BLOCKED/UNAVAILABLE 并注明原因；原始程序仅在隔离环境中运行，禁止复用真实凭据、敏感数据或执行未经核实的归档二进制。运行验收的分阶段实现见 WP04/WP07，不得在此提前宣布通过。

本文件只记录基线与下一阶段输入；不修改课程源码、前端、部署或 CI。
