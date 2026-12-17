# WP06 · 知识图谱候选

基线 1d6978badcf2397f32a657d590d8c5a192889a5c。从 WP02 manifest、WP03 别名及 WP05 注册表派生，不复制课程或实验档案。

显式 23 个互动模拟概念及其他已有别名组；没有逐份阅读 127 个报告，不声称每个归档有知识点级人工标注。课程包含全部归档。先修关系有向无环；相关概念和学习迁移不同于先修。外部四个节点来自 Kerwin Lab OS 固定 README 3c8e50a；ROS1/FSAC 原仓库访问未验证，未纳入；PhysVis 只链接工作站公开入口，不宣称验证独立仓库。

新增 /knowledge/ 静态关系导航、搜索/课程过滤、可展开一跳关系、节点锚点及 /knowledge/graph.json。开始菜单和经典主页入口；无强制力导向布局、无新增图数据库依赖。静态节点链接与互动实验链接沿用既有路由。

初次独立 JS 验证使用实际课程注册表和 49 个别名组的夹具（不等于全量 MDX）：{"archive":49,"article":4,"concept":57,"course":28,"engineering":4,"simulation":23}，220 条关系；页面置换与先修、模拟关联核对；5 个负例（悬空边、重复节点/边、错误关系类型、先修环）拒绝。真实 Astro 构建、浏览器、完整路径校验未执行；新增构建产物门禁接入本地 CI。未合并、未部署。

## 固定提交回读与全量 ID 核验

提交 722b55d00525f996cbdde7c51c63c870ee362027，图谱模块 blob bafa12c9dbc84d547dee7c395552cfc6d05a08c9。分两批读取全部 28 份项目 MDX 及四份专题，提取原始 courseId/repoPath、slug、127 个局部实验 ID 与四个 relatedProject。使用这些真实 ID、注册表标题、代用实验显示标题（不是完整 Astro manifest）执行图谱构建，得到 243 节点、302 条边：课程 28、归档 127、模拟 23、知识点 57、专题 4、工程入口 4。关系类型：contains 127、covers 57、teaches 23、demonstrated-by 23、documented-by 55、documents 4、prerequisite 4、related 3、learning-transfer 6。

全部模拟均有关联知识点；49/127 个归档有知识点级关联，其余 78 个目前只有课程归属。反转课程/专题/模拟输入顺序后输出完全一致；6 个负例（悬空边、重复节点/边、错误关系类型、先修环、学习迁移缺少出处）均被拒绝。固定 Kerwin Lab OS README 复读 blob facebee3c73f3fa3ac20b832c2ab75a88728137d 与首次一致。新增课程详情与核心模拟的反向导航及构建后检查；未执行 Astro 产物检查和浏览器交互测试。主分支核验为 3a9d583bc63474a1de937d345cb0f1f5630d9765，未修改。
