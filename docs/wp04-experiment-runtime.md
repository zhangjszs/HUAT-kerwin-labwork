# WP04 · 通用实验运行框架（候选）

基线 b0357ad32362e7c5021a1ab1ba430c2f60c9d0c9（WP03 候选）；不合入 main，不部署。

- 统一浏览器模拟契约：normalize → execute → emit → 冻结 JSON 快照 → result。记录 schemaVersion、实验 ID、算法版本、输入、事件序列、结果。最多 2000 帧，累计序列化字符预算 200 万；拒绝非有限数、非 JSON 对象及无轨迹运行。没有任意代码执行入口。
- 三个旧实验共享算法实现，algorithms.ts 是旧 CRT 兼容门面。迷宫逐节点探索；RED 固定随机种子、有界 1–200 步；调度支持 1–8 个自定义进程、到达/运行时间及 RR 时间片。原始课程代码与报告不改动。
- 共享回放：起点、前后步、播放/暂停、末尾、进度滑块、完整实验 JSON 导出。暂停不可见面板的计时器；改变参数生成新的运行记录。导出是完整模拟结果，不是硬件/原始代码运行证据。
- 新增独立测试，接入 npm run ci。执行环境为 JS 运行时及断言适配器，不是 Node test runner。完整 Astro、TypeScript 集成、Prettier、浏览器交互仍待实际环境验收。
- 不引入 Web Worker、远程执行、持久化或导入执行。固定 7×5 迷宫及 RED 固定容量/服务率保留；WP05 新实验可复用定义及回放接口。

## 固定提交回读复测

提交 4b9bc25dc04aa8855e3c4086a3b547c3fdbcc609；运行核心 blob f497ba44b3c3e6ad342972d671ad32fbd38021aa；算法定义 blob 6e54010150ac787097926b915dfa1443ab6e7497；测试 blob 8ac6ae8e95f3f38c77b45cfad0563499a4e59fe9。

从提交后 GitHub 文件重新读取模块和测试，在 JS 运行时通过断言适配器重新执行 10 组测试，全部通过。覆盖 128 个随机迷宫布局的 BFS/A* 路径长度一致性，64 组随机进程输入 × 3 调度策略的服务量与到达时间约束，RED 包数守恒及同种子结果一致性、非法输入、快照隔离与轨迹边界。该结果不等于真实 Node 测试日志或浏览器验收。

默认参数观测（浏览器算法模拟，不是原始课程程序运行）：

```json
{
  "maze": [
    {
      "method": "BFS",
      "pathSteps": 10,
      "explored": 25,
      "frames": 26
    },
    {
      "method": "DFS",
      "pathSteps": 14,
      "explored": 22,
      "frames": 23
    },
    {
      "method": "A*",
      "pathSteps": 10,
      "explored": 16,
      "frames": 17
    }
  ],
  "red": {
    "depth": 13,
    "avg": 12.3207208233262,
    "accepted": 310,
    "early": 82,
    "congestion": 108,
    "tail": 0
  },
  "schedule": [
    {
      "method": "FCFS",
      "waiting": 4.75,
      "turnaround": 8.75,
      "time": 16
    },
    {
      "method": "SJF",
      "waiting": 4,
      "turnaround": 8,
      "time": 16
    },
    {
      "method": "RR",
      "waiting": 5,
      "turnaround": 9,
      "time": 16
    }
  ]
}
```

限制：调度最长到达时间 50、运行时间 20、1–8 个进程，RED 1–200 步，迷宫固定 7×5。轨迹逐帧完整快照而非差分；字符预算不是实际内存上限，也不提供恶意代码隔离。回放在隐藏时停止计时，重新可见时可继续。旧 CRT 门面仍需真实浏览器集成验证；不宣称原始课程实验可复现。主分支未修改。
