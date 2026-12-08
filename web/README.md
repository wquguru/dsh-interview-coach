# Interview English Coach · 英文技术面试陪练

> 给想去外企 / 远程岗位、英文口语不够自信的中国程序员用的面试口语练习器。
> 选岗位、难度、题量 → AI 面试官英文逐题提问 → 你开口作答 → 每题拿到语法纠错、地道说法、技术要点与参考回答 → 结束出复盘报告。
>
> **An open-source, pure-frontend English mock-interview coach for Chinese software engineers.** Pick a role, difficulty and question count; the AI interviewer asks one question at a time in English, you answer by voice or typing, and every answer comes back with grammar fixes, native rewrites, coverage of the technical points, and a model answer you can shadow. Ends with a review report you can export as Markdown.

[![License: MIT](https://img.shields.io/badge/license-MIT-14130f.svg)](./LICENSE)
![No build](https://img.shields.io/badge/build-none-c04a2b.svg)
![Local only](https://img.shields.io/badge/data-local--only-2f6b4a.svg)

---

## 截图

| 首页：选岗位 / 难度 / 题量 | 面试：逐题提问 + 语音作答 |
| --- | --- |
| ![首页](../docs/web/screenshot-home.png) | ![面试](../docs/web/screenshot-interview.png) |

| 每题反馈：语法 / 地道说法 / 参考回答 | 复盘报告：总分 / 条形图 / 必背表达 |
| --- | --- |
| ![反馈](../docs/web/screenshot-feedback.png) | ![复盘报告](../docs/web/screenshot-report.png) |

| 手机上的首页 | 手机上的反馈卡片 |
| --- | --- |
| ![手机首页](../docs/web/mobile-home.png) | ![手机反馈](../docs/web/mobile-feedback.png) |

> 截图在演示模式下录制（内置题目与示例反馈），所以不需要 API Key 也能复现。
> 全部截图在 [docs/](../docs/web) 目录，1280px 桌面版 + 390px 手机版。

---

## 功能

**1. 开始前设置**
岗位：前端 / 后端 / 全栈 / AI 工程 / 数据；难度：初级 / 中级 / 高级；题量：3 / 5 / 8 题。
题型混合：自我介绍 → 技术问答 → 系统设计 → 行为面试（STAR）。

**2. AI 面试官**
一次只问一题，用浏览器 `speechSynthesis` 朗读（en-US，可调语速、可重听）。
回答少于 12 个词时，面试官会追问一次（"能举个具体例子吗？"），追问同样会朗读。

**3. 语音作答**
`SpeechRecognition`（en-US）实时转写，边说边出字，说完点「停止」；也可以直接打字。
不支持麦克风的环境（例如 `file://` 直接打开）会提示你改用本地服务器或打字。

**4. 每题反馈卡片**
- 语法问题逐条列出「原句 → 改正」，带错误类型（时态 / 主谓一致 / 冠词 / 用词 / 中式英语…）和一句中文说明
- 2–3 条「更地道的说法」：你说过的句子 → 母语工程师会怎么说
- 技术要点覆盖清单（答到 / 缺）
- 流利度、表达各 1–10 分
- 参考回答（80–140 词、第一人称、同岗位同难度），支持全文朗读与 0.72× 慢速跟读

**5. 复盘报告**
总分（1–10）、每题得分条形图、高频错误 Top 3（按错误类型聚合，附例句）、建议背下来的 5 个表达、逐题回顾，一键导出 Markdown。

**6. 兜底**
模型少给题时，用内置题库补到你所选的题量，不会出现「选了 8 题只问 5 题」。

**7. 练习记录**
每场报告存进 `localStorage`，首页显示场次、最近一场、历史最高、平均分，以及一条分数趋势折线。

---

## 快速开始

不需要 `npm install`，不需要构建。

```bash
# 方式一：直接双击 index.html（可用，但麦克风会被浏览器禁用）
open index.html

# 方式二：起一个本地静态服务器，语音作答可用（推荐）
cd interview-english-coach/web
python3 -m http.server 5173
# 然后打开 http://localhost:5173
```

第一次打开是**演示模式**：内置 3 道题和写好的示例反馈，无需任何配置就能完整走完
「面试 → 反馈 → 复盘报告」全流程。演示模式下每道题都有「用示例回答填充」按钮，最快 30 秒看完一遍。

### 接入真实模型（DeepSeek 或任意 OpenAI 兼容接口）

1. 点右上角 **设置**
2. 填 API Key（DeepSeek 的形如 `sk-...`）
3. Base URL 默认 `https://api.deepseek.com`，模型名默认 `deepseek-chat`
4. 保存后右上角标记从 `DEMO` 变成 `LIVE`，出题与评分改由模型实时生成

换别的服务商只改两个字段即可，例如：

| 服务商 | Base URL | 模型名 |
| --- | --- | --- |
| DeepSeek | `https://api.deepseek.com` | `deepseek-chat` |
| OpenAI | `https://api.openai.com/v1` | `gpt-4o-mini` |
| 硅基流动 | `https://api.siliconflow.cn/v1` | `Qwen/Qwen2.5-72B-Instruct` |
| 本地 Ollama | `http://localhost:11434/v1` | `qwen2.5:14b` |

Base URL 结尾会自动补 `/chat/completions`，如果你填的地址已经带这个路径也不会重复拼接。
请求使用 `response_format: {"type":"json_object"}` 拿结构化结果；模型不支持时也能靠代码里的
JSON 提取兜底，但强烈建议用支持该参数的模型。

> 注意：浏览器直接请求第三方 API 需要对方允许 CORS。DeepSeek / OpenAI 官方接口允许；
> 部分自建网关需要你自行加上 `Access-Control-Allow-Origin`。

---

## 隐私说明

- **API Key 只存在本机**：写入 `localStorage`（键名 `iec.settings.v1`），只在请求你填写的 Base URL 时放在
  `Authorization` 头里，不经过任何第三方服务器，本项目没有后端。
- **回答与反馈只存在本机**：练习记录在 `localStorage`（键名 `iec.history.v1`），最多保留 40 场。
- **语音**：朗读由浏览器 `speechSynthesis` 完成；语音识别由浏览器自带的 `SpeechRecognition` 完成
  （Chrome / Edge 会把音频发到该浏览器厂商的云端识别服务，这是浏览器行为，本项目无权也无意中转）。
  介意隐私时可以直接打字作答，或改用本地 Whisper。
- **删除数据**：设置里可「清除 Key」和「清空练习记录」，也可以直接清空该站点的浏览器数据。
- 导出的 Markdown 文件由你自己保存，不由本项目上传。
- **零第三方请求**：字体自托管、无统计脚本、无 CDN。页面加载时除了你自己的静态服务器，不会向任何
  外部域名发请求；只有在你点击「开始面试」后才访问你填的模型 Base URL。

---

## 浏览器兼容

| 能力 | Chrome / Edge | Safari (macOS 16+) | Firefox | iOS Safari | Android Chrome |
| --- | --- | --- | --- | --- | --- |
| 界面 / 演示模式 / 打字作答 | ✅ | ✅ | ✅ | ✅ | ✅ |
| 朗读问题与参考回答（TTS） | ✅ | ✅ | ✅ | ✅（需先有用户点击） | ✅ |
| 语音转写（STT） | ✅ | ✅（14.5+） | ❌ | ✅（14.5+） | ✅ |
| Markdown 导出 | ✅ | ✅ | ✅ | ✅ | ✅ |

已知差异：

- **麦克风需要安全上下文**：`https://` 或 `http://localhost`。用 `file://` 双击打开时，Chrome 会拒绝
  `SpeechRecognition`，页面会提示你改用本地服务器或直接打字，流程不会中断。
- **iOS Safari** 必须由用户手势触发首次朗读；如果没声音，点一下「重听问题」。
- **Firefox** 目前不支持 `SpeechRecognition`，其余功能（含 TTS）正常。
- **字体**：Instrument Serif / IBM Plex Sans / IBM Plex Mono 的 latin 子集已随仓库自托管在 `fonts/`
  （SIL OFL 1.1，可商用），页面运行时不请求任何字体 CDN，断网/墙内都能正常显示。
  中文走系统字体（苹方 / 思源 / 微软雅黑），这是刻意的：中文渲染交给操作系统更好看，也省几百 KB。
- 语音识别是浏览器原生的，口音很重时转写可能不准；这种情况建议打字，纠错部分依然有效。

---

## 项目结构

```
interview-english-coach/
├── index.html              # 四个视图：首页 / 面试 / 反馈 / 复盘（静态骨架）
├── css/style.css           # 全部样式：白底墨黑 + 朱红强调，含移动端适配
├── js/
│   ├── content.js          # 岗位/难度选项、离线题库、演示 3 题与示例反馈、必背表达
│   ├── store.js            # localStorage：设置与练习记录
│   ├── speech.js           # speechSynthesis 朗读 + SpeechRecognition 转写封装
│   ├── ai.js               # OpenAI 兼容客户端 + 三段提示词 + JSON 归一化
│   ├── render.js           # 反馈卡片 / 复盘报告 / 历史趋势 / Markdown 渲染
│   └── app.js              # 状态机与事件绑定
├── fonts/                  # 自托管字体（latin 子集 woff2）+ OFL 1.1 许可证
├── docs/                   # 截图
├── LICENSE                 # MIT
└── README.md
```

刻意保持**无构建、无依赖、无框架**：所有文件都是普通 `<script>`，可以直接在编辑器里改，
也能用 `file://` 打开（除麦克风外）。

---

## 想改点什么

- **换题目风格 / 题库**：`js/content.js` 里的 `ROLE_BANK`（岗位题库，模型少给题时用它补齐）、
  `SYS_POOL` / `BEHAVIORAL_POOL`（系统设计与行为面试池）、`DEMO_PLAN`（演示 3 题 + 示例反馈）、
  `PHRASES`（必背表达兜底池）。
- **改评分口径与输出结构**：`js/ai.js` 里的 `COACH_SYSTEM` 与 `evaluateAnswer()` 的 Rules 段落，
  以及 `normalizeFeedback()` 的字段映射。改字段时同步改 `js/render.js`。
- **改视觉**：`css/style.css` 顶部的 CSS 变量（`--ink` / `--accent` / `--serif` 等）即可整体换色换字。
- **加题型**：在 `content.js` 的 `TYPE_LABEL` 加中文名，并在 `ai.js` 的出题提示里补上该类型。

---

## 已知限制

- 没有账号、没有云端同步：换浏览器 / 清缓存等于从零开始，这本身是隐私设计的一部分。
- 评分是模型 + 固定量表给的，不同模型口径会有差异，**看趋势比看单场分数有意义**。
- 语音识别转写错误会被当成"你的语法错误"来点评。若某个词明显是转写错误，看反馈时自行忽略即可。
- 追问只触发一次，避免变成审讯。

---

## Roadmap

- [ ] 逐题录音回放（MediaRecorder）
- [ ] 题目从收藏夹 / 目标公司的真实面经导入
- [ ] 本地 Whisper 离线转写
- [ ] 英文简历 / 自我介绍专项模式
- [ ] 导出 PDF 复盘报告

欢迎 issue / PR。如果你用它练到了 offer，欢迎在 Discussions 里留个故事。

---

## License

代码：[MIT](./LICENSE) © 2026 [wquguru](https://github.com/wquguru)

字体：[SIL Open Font License 1.1](./fonts/OFL-InstrumentSerif.txt)，随仓库分发、可商用。
Instrument Serif © The Instrument Serif Project Authors；IBM Plex Sans / IBM Plex Mono © IBM Corp.。
