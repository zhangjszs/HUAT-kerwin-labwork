<div align="center">

# 📚 HUAT 计科开源学习笔记

**HUAT Computer Science Open-Source Study Notes &amp; Lab Work**

[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](https://opensource.org/licenses/MIT) •
[![GitHub Stars](https://img.shields.io/github/stars/zhangjszs/HUAT-kerwin-labwork?style=social)](https://github.com/zhangjszs/HUAT-kerwin-labwork/stargazers) •
[![GitHub Forks](https://img.shields.io/github/forks/zhangjszs/HUAT-kerwin-labwork?style=social)](https://github.com/zhangjszs/HUAT-kerwin-labwork/network/members) •
[![GitHub Issues](https://img.shields.io/github/issues/zhangjszs/HUAT-kerwin-labwork)](https://github.com/zhangjszs/HUAT-kerwin-labwork/issues)

*湖北汽车工业学院 计算机科学与技术专业 课程实验代码与学习笔记集合*

[简介](#-简介) • [快速开始](#-快速开始) • [目录](#-目录) • [贡献](CONTRIBUTING.md) • [维护指南](docs/MAINTENANCE.md)

> **目录命名说明**：课程目录使用英文命名，完整中英文映射与分类见下方[课程目录](#-目录)。

---

</div>

## 👋 简介

&gt; 💡 开源学习，共同成长

欢迎来到 **HUAT 计科开源学习笔记**！

本仓库是我在**湖北汽车工业学院 (HUAT) 计算机科学与技术专业**本科阶段的完整记录，包含课程设计、实验代码、学习笔记等。将其开源旨在：

- 📚 **记录学习轨迹**：系统化整理大学期间的编程实践
- 🤝 **分享学习成果**：为学弟学妹和同学提供学习参考
- � **持续改进**：通过开源协作不断完善

### 🖥️ 2010 机房 · Win7 课程档案

[打开 HUAT Labwork](https://huat-kerwin-labwork.pages.dev/)：从下方课程索引查看归档覆盖。从 Win7 开始菜单或文件树浏览课程，体验课程实验箱、扫雷／纸牌接龙／翻牌配对，或打开[命令提示符](https://huat-kerwin-labwork.pages.dev/?app=cmd)与[画图](https://huat-kerwin-labwork.pages.dev/?app=paint)。命令提示符只操作站内虚拟档案，画图导出 PNG 留在本机。

[现代 Ubuntu 工作站（Kerwin Lab OS）](https://zhangjszs.github.io/kerwin-lab-os/) · [个人主页](https://zhangjszs.github.io/) · [关于我与联系](https://huat-kerwin-labwork.pages.dev/about/#contact)

### ⚠️ 重要提示

- 📝 本仓库代码**仅供学习交流和参考**，欢迎通过 [Issues](https://github.com/zhangjszs/HUAT-kerwin-labwork/issues) 提出建议
- 🏆 **课程成绩**：除 JavaWeb 课程设计（97分）外，其他课程设计均获得满分
- 🚧 **后续整理**：毕业后将继续补充本科期间的竞赛项目资料和代码

## 📁 目录

> 📝 **「课程」与「课程设计」目录**：同一课程主题可能同时存在两个平级目录——**课程目录**（课堂实验、课程资料与课件，如 `microcomputer-principles/`）与**课程设计目录**（独立完成的课设成果，如 `microcomputer-course-design/`）。本节索引的性质列区分课堂实验、课程资料与课程设计。

课程索引由 `showcase/src/lib/course-catalog.ts` 自动生成；修改目录注册表后在 `showcase/` 执行 `npm run generate-course-readme`。技术栈及实验详情见站内课程档案和各目录 README。

<!-- COURSE-CATALOG:BEGIN -->

### 计算机基础

| 课程 | 目录 | 性质 |
| --- | --- | --- |
| 数据结构 | [`data-structures/`](data-structures/) | 课堂实验 |
| 数据结构课设 | [`data-structures-course-design/`](data-structures-course-design/) | 课程设计 |
| 算法设计与分析 | [`algorithm-design-analysis/`](algorithm-design-analysis/) | 课堂实验 |
| 操作系统 | [`operating-system/`](operating-system/) | 课堂实验 |
| 计算机组成原理 | [`computer-organization/`](computer-organization/) | 课堂实验 |
| 计算机网络 | [`computer-network/`](computer-network/) | 课堂实验 |
| 编译原理 | [`compiler-principles/`](compiler-principles/) | 课堂实验 |
| 数据库 | [`database/`](database/) | 课堂实验 |

### 数据科学与分析

| 课程 | 目录 | 性质 |
| --- | --- | --- |
| 数据采集与预处理 | [`data-collection-preprocessing/`](data-collection-preprocessing/) | 课堂实验 |
| 数据分析与可视化 | [`data-analysis-visualization/`](data-analysis-visualization/) | 课堂实验 |
| 数据分析课设 | [`data-analysis-course-design/`](data-analysis-course-design/) | 课程设计 |
| 机器学习实践 | [`ml-practice/`](ml-practice/) | 课堂实验 |
| SPSS 统计分析 | [`spss/`](spss/) | 课程资料 |

### 编程语言与开发

| 课程 | 目录 | 性质 |
| --- | --- | --- |
| Java 基础实验 | [`java-web-lab/`](java-web-lab/) | 课堂实验 |
| Java 课程作业 | [`school-java-homework/`](school-java-homework/) | 课堂实验 |
| Java 课程设计 | [`java-course-design/`](java-course-design/) | 课程设计 |
| Java Web 课设 | [`javaweb-course-design/`](javaweb-course-design/) | 课程设计 |

### 系统编程

| 课程 | 目录 | 性质 |
| --- | --- | --- |
| C 语言课设 | [`c-course-design/`](c-course-design/) | 课程设计 |
| 微机原理与接口 | [`microcomputer-principles/`](microcomputer-principles/) | 课堂实验 |
| 微机原理课设 | [`microcomputer-course-design/`](microcomputer-course-design/) | 课程设计 |
| Linux 系统应用 | [`linux-system-application/`](linux-system-application/) | 课堂实验 |

### 专业特色

| 课程 | 目录 | 性质 |
| --- | --- | --- |
| 汽车概论 A | [`automotive-introduction/`](automotive-introduction/) | 课程资料 |
| 智能网联汽车技术 | [`intelligent-connected-vehicle/`](intelligent-connected-vehicle/) | 课程资料 |
| 智能网联汽车课设 | [`intelligent-connected-vehicle-course-design/`](intelligent-connected-vehicle-course-design/) | 课程设计 |

### 其他专业课程

| 课程 | 目录 | 性质 |
| --- | --- | --- |
| 嵌入式系统 | [`embedded-systems/`](embedded-systems/) | 课堂实验 |
| Android 开发 | [`android-mobile-development/`](android-mobile-development/) | 课堂实验 |
| 软件工程 | [`software-engineering/`](software-engineering/) | 课堂实验 |
| 项目管理 | [`project-management/`](project-management/) | 课程资料 |

<!-- COURSE-CATALOG:END -->

## 🚀 快速开始

### 安装 Git LFS

> ⚠️ **重要提示**：本仓库使用 **Git LFS** 管理大文件（ZIP、PDF、PPT、Excel等），克隆前请先安装 Git LFS

```bash
# Windows (推荐)
winget install Git.GitLFS

# 或下载安装
# 访问: https://git-lfs.github.com/
```

### 克隆项目

```bash
# 克隆项目到本地（会自动下载 LFS 大文件）
git clone https://github.com/zhangjszs/HUAT-kerwin-labwork.git

# 进入项目目录
cd HUAT-kerwin-labwork

# 初始化 Git LFS（首次克隆后）
git lfs install
```

### 快速克隆（仅代码，不含大文件）

```bash
# 浅克隆（不下载 LFS 大文件，只获取代码）
git clone --depth=1 --no-lfs https://github.com/zhangjszs/HUAT-kerwin-labwork.git

# 如需后续下载 LFS 文件
cd HUAT-kerwin-labwork
git lfs pull
```

### Git LFS 说明

- **什么是 Git LFS**：Git Large File Storage，用于管理大文件的扩展
- **大文件类型**：ZIP、PDF、PPT、Excel、Word、视频等
- **文件数量**：259 个大文件已迁移到 LFS
- **存储大小**：~1 GB（存储在 GitHub LFS 服务器）
- **优势**：大幅提升克隆速度，仓库大小保持稳定

## 💡 技术栈

### 编程语言

![C](https://img.shields.io/badge/C-00599C?style=flat&logo=c&logoColor=white)
![C++](https://img.shields.io/badge/C++-00599C?style=flat&logo=c%2B%2B&logoColor=white)
![Java](https://img.shields.io/badge/Java-ED8B00?style=flat&logo=openjdk&logoColor=white)
![Python](https://img.shields.io/badge/Python-3776AB?style=flat&logo=python&logoColor=white)
![Assembly](https://img.shields.io/badge/Assembly-654FF0?style=flat&logo=assemblyscript&logoColor=white)

### 开发工具与框架

- **IDE**: Visual Studio Code, Android Studio, Qt Creator, IDEA
- **框架**: Spring（SSM）, Qt Framework
- **数据库**: MySQL, SQLite
- **版本控制**: Git & GitHub

### 编码规范

- 📌 **C++ 标准**：自 2024年4月10日起，所有 C++ 代码遵循 **C++11** 标准
- 📌 **代码风格**：注重代码可读性、可维护性和注释完整性
- 📌 **命名规范**：使用有意义的变量名和函数名，遵循驼峰命名法

## 🤝 贡献

非常欢迎大家参与到本仓库的维护和改进中！

### 如何贡献

1. **🐛 报告问题**
   - 发现 Bug 或有改进建议？请通过 [Issues](https://github.com/zhangjszs/HUAT-kerwin-labwork/issues) 提交
   - 提交 Issue 时请详细描述问题和复现步骤

2. **💡 贡献代码**
   ```bash
   # Fork 本仓库
   # 克隆你的 fork
   git clone https://github.com/YOUR_USERNAME/HUAT-kerwin-labwork.git
   
   # 创建新分支
   git checkout -b feature/your-feature
   
   # 提交更改
   git commit -m "Add: 你的功能描述"
   
   # 推送到你的 fork
   git push origin feature/your-feature
   
   # 创建 Pull Request
   ```

3. **📝 完善文档**
   - 补充实验说明
   - 改进代码注释
   - 添加使用示例

### 贡献者

感谢所有为本项目做出贡献的同学！

[![Contributors](https://contrib.rocks/image?repo=zhangjszs/HUAT-kerwin-labwork)](https://github.com/zhangjszs/HUAT-kerwin-labwork/graphs/contributors)

## ⚠️ 免责声明

- 📚 本仓库仅供**学习交流**使用
- 🚫 请勿直接抄袭用于课程作业，鼓励独立思考
- ✅ 欢迎参考代码思路，但请理解后用自己的方式实现
- 💼 代码质量参差不齐，使用时请注意甄别

## 📜 许可

本项目采用 **MIT 许可证** - 详见 [LICENSE](LICENSE) 文件

```
MIT License

Copyright (c) 2024 zhangjszs

您可以自由地：
✓ 使用本项目代码
✓ 复制、修改和分发
✓ 用于商业目的

前提是：
• 保留版权声明
• 保留许可证声明
```

## 📫 联系我

<div align="center">

### 💬 欢迎交流讨论！

[![GitHub](https://img.shields.io/badge/GitHub-zhangjszs-181717?style=flat&logo=github)](https://github.com/zhangjszs)
[![Email](https://img.shields.io/badge/Email-zhangjszs@foxmail.com-EA4335?style=flat&logo=gmail)](mailto:zhangjszs@foxmail.com)

| 联系方式        | 地址                                                                  | 说明                   |
| --------------- | --------------------------------------------------------------------- | ---------------------- |
| 📧 主邮箱        | zhangjszs@foxmail.com                                                 | 推荐，回复较快         |
| 💬 GitHub Issues | [提交 Issue](https://github.com/zhangjszs/HUAT-kerwin-labwork/issues) | **推荐**，便于问题追踪 |

---

### ⭐ 如果这个项目对你有帮助，请给它一个 Star！

**Made with ❤️ by [zhangjszs](https://github.com/zhangjszs)**

*最后更新：2026年2月*s

</div>
