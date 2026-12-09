# dsh-interview-coach · 英文面试官（DSH 插件）

龙虾左栏里的整页英文技术面试练习器：**3 题一场 → 逐词纠错 → 母语重放 → 成绩单 → 薄弱点记忆**。

- 界面照着设计稿 `reference/design-stage.dc.html` 做：底色 `#09090B`、荧光绿 `#C6F432`、Inter Tight + JetBrains Mono（随包自带 woff2，不外链）。
- 出题 / 评分走宿主模型（龙虾里就是 lobsterai-server 的积分模型，不用填 Key），模型挂了自动落到包内离线题库。
- 语音识别有两个引擎：macOS 26 自带的 `SpeechTranscriber`（本机跑，音频不出机器），和蚂蚁 Ling 开放平台的 `Ming-3.0-audio-flash` 云识别（免费，粘一个 key 就能用）。配了 key 默认走云识别，录音时仍用本机出实时字幕；两个都没有时页面引导接云识别，也能打字。

```
plugin/
  package.json          npm 包：dsh-interview-coach
  cordis.patch.yml      DSH 挂载补丁
  lib/index.js          服务端：模型调用、rpc、工具、历史数据、本地识别
  lib/client.js         页面（React.createElement 手写，不打包）
  fonts/                Inter Tight / JetBrains Mono（woff2，可变字体）
  assets/demo-answer.wav  听写引擎页「盲听对决」用的示例录音（带 2 处语法错、5 个技术词）
  native/iec-transcribe.swift   本地识别源码
  bin/                  iec-transcribe 编译产物（运行 build-native.sh 生成）
  scripts/build-native.sh       编译脚本
```

## 安装

1. 把 `plugin/` 装进龙虾（本地目录安装或以 `dsh-interview-coach` 打包安装）。

2. 编译本地识别（可选，但**不做这一步就只能打字**）：

   ```bash
   cd plugin
   bash scripts/build-native.sh        # 需要 macOS 26 + Xcode Command Line Tools
   ```

   编译成功后左栏点开「英文面试官」，麦克风和「导入录音」才会出现。

   不是 macOS 26，或者嫌本机识别听不准技术词：右上角点 **VOICE**，到「听写引擎」页粘一个 Ling key（[chat.ant-ling.com/platform/api](https://chat.ant-ling.com/platform/api) 注册后新建 API 令牌，`sk-` 开头）。页面会用示例录音真打一次云识别，通过才保存。

3. 重启 / 重新加载龙虾，左栏出现 **英文面试官**，点开就是整页应用。

## 用起来是什么样

| 阶段 | 页面上发生什么 |
| --- | --- |
| 开场 | 选岗位（前端 / 后端 / 全栈 / AI 工程 / 数据）和难度（初级 / 中级 / 高级），灯光由暗到亮的开场动画 |
| 提问 | 面试官出一题（结合历史薄弱点），大字显示，英文女声朗读（Samantha 优先），朗读时题目逐词点亮；点「重听」可重播 |
| 作答 | 三种输入：麦克风（同心圆麦克风球随音量呼吸，每 1.2 秒把已录音频送后端转写，字幕式实时显示）、导入录音（wav / m4a / mp3，页面里解码成 16k 单声道再送识别）、打字 |
| 评分 | 流利度 / 表达 / 技术点 / STAR（行为题）各 1–10；语法错误逐条「原句 → 改正」；考察点命中情况；中文点评；标准答案 |
| 母语重放 | 把这段回答逐句改写成母语资深工程师的说法（只换表达、不换经历），原句里被改的词划掉、改写词荧光绿高亮；朗读改写版时用 `onboundary` 读到哪词哪个词亮 |
| 我再说一遍 | 同一题重答再评分，分数变化直接标在页面上（例：表达 5.0 → 8.0） |
| 追问 | 按答案缺的点追问一句，一题最多一次；答完追问会更新评分 |
| 成绩单 | 总分、每题分数、这场最常犯的 3 类错误、5 个该背下来的表达（可逐条朗读） |
| 记忆 | 每场结束把错误类型累计写进 `~/.dsh-interview-coach/history.json`，左栏「长期记忆里的老毛病」显示 `时态 ×4` 这类标签，下次出题和评分都参考它 |

## 数据

全部在本机：`~/.dsh-interview-coach/history.json`（最近 60 场 + 累计错误类型 + 每个类型的最近一句「原句 → 改正」）。
想换目录：设环境变量 `IEC_DATA_DIR`。

## rpc 接口（lib/client.js 用）

| 端点 | 作用 |
| --- | --- |
| `POST /api/interview-coach/state` | 模型名、识别可用性、历史进度与薄弱点、默认岗位/难度、短语池 |
| `POST /api/interview-coach/plan` | 出一场 3 题（带薄弱点上下文），失败降级离线题库并回 `warning` |
| `POST /api/interview-coach/evaluate` | 评分 + 语法 + 改写逐句对照（`rewrite`）+ 标准答案 |
| `POST /api/interview-coach/followup` | 一句追问 |
| `POST /api/interview-coach/report` | 成绩单（总分 / 每题 / 3 类错误 / 5 个表达）并落盘 |
| `POST /api/interview-coach/transcribe` | base64 wav → 文本。`partial:true` 是录音中的实时字幕，只走本机；最终转写按引擎设置走云或本机，云失败自动退回本机（`fellBack`）。都不可用时回 `{unavailable:true, needSetup:true}` |
| `POST /api/interview-coach/voice` | 听写引擎状态：当前引擎、偏好（auto / local / cloud）、是否有 key、本机是否可用 |
| `POST /api/interview-coach/voiceSave` | 保存偏好或 key；填了 key 会先用示例录音实测一次云识别 |
| `POST /api/interview-coach/voiceDuel` | 同一段音频同时交给本机和云识别，返回两边结果和耗时（不传 wav 就用示例录音） |
| `POST /api/interview-coach/demoAudio` / `fonts` | 示例录音、字体的 base64（页面里直接 GET 插件路由会 400，二进制一律走 rpc） |
| `POST /api/interview-coach/history` | 最近 12 场 + 进度 |

## 给龙虾智能体用的两个工具

- `english_drill`（参数 `role` 可省略）：按历史薄弱点出今天的一道题，返回题目、考察点、上次在这类题上犯的错。
- `english_progress`（无参数）：练习次数、平均分趋势、薄弱点排行、最该改的一句。

配合「工作日 08:30」的定时任务，智能体会把当天的题推给你：

> 每天 08:30，调用 `english_drill` 出一题给我，再附一句 `english_progress` 的薄弱点提醒。

## 几个实现细节

- **本机识别会听错技术词，还会替你改对语法**：同一段示例录音，本机把 cache 写成 cash、Redis 写成 rediz、Kubernetes 写成 Quberni，还把原话里的 design、drop 改成了 designed、dropped；云识别 5 个技术词全对，两处语法错原样保留。评分提示词仍会按上下文还原同音技术词（`asr_fixes` 字段返回还原了哪些），用本机识别时成绩页会提示「本机把 X 听成了 Y」，一键去听写引擎页对比。
- **云识别提示词要求逐字照录**：不许纠正语法、时态、单复数，技术词按工程师的写法拼，数字写阿拉伯数字。
- **准实时字幕**：录音中每 1.2 秒把「已录的全部音频」送一次转写；同一时刻只允许一个转写在飞，停止后再做一次最终转写。单次录音上限 3 分钟。
- **音频去向**：本机识别在 `bin/iec-transcribe` 里完成，音频不出电脑；选了云识别时，最终转写的音频（已去掉首尾静音）会发给 `api.ant-ling.com`。key 只存在 `~/.dsh-interview-coach/voice.json`（权限 0600），不进仓库、不进日志。
- **开发开关**：建一个空文件 `~/.dsh-interview-coach/no-local`，插件就当这台机器没有本机识别，用来看不支持的机器上的引导流程。
- **字体**：`fonts/` 里是 Inter Tight 和 JetBrains Mono 的可变字体各一份（SIL OFL 1.1），声明 `font-weight: 100 900`，由插件后端经 rpc 以 base64 提供、页面转成 blob 注册，不外链。
- **不依赖打包器**：`lib/client.js` 手写 `React.createElement`，只用 hooks 和 `window.__ModuleLoader__`，`lib/index.js` 单文件 ESM。

## 自检

```bash
node --check lib/index.js
node --check lib/client.js
```
