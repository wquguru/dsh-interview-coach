<p align="center">
  <img src="docs/cover.jpg" width="100%" alt="DSH 英文面试练习插件">
</p>

<h1 align="center">dsh-interview-coach</h1>

<p align="center">开口练英文技术面试，它保留你的真实经历，把回答改写成母语工程师的说法并逐词读给你听，跨场盯住你的老毛病。</p>

<p align="center"><a href="README.md">简体中文</a> · <a href="README.en.md">English</a></p>

<p align="center">
  <a href="#快速开始"><img src="https://img.shields.io/badge/Install%20in%20LobsterAI-插件安装-15171C?style=for-the-badge" alt="Install in LobsterAI" height="36"></a>
  <a href="#网页版"><img src="https://img.shields.io/badge/Web%20demo-浏览器体验-E8552B?style=for-the-badge" alt="Web demo" height="36"></a>
  <a href="https://x.com/wquguru"><img src="https://img.shields.io/badge/Follow-@wquguru-000000?style=for-the-badge&logo=x&logoColor=white" alt="Follow @wquguru on X" height="36"></a>
</p>

<p align="center">⭐ 如果你也在准备英文技术面，点个 Star 帮更多工程师看到它</p>

<p align="center">
  <img src="docs/demo.gif" width="800" alt="听写引擎页盲听对决：同一段包含 5 个技术词和 2 处语法错的英文回答，本机识别将 cache、Redis、Kubernetes 听错并把两处语法错改对，Ling 云识别全部写对且原样保留错处">
</p>

<p align="center"><sub>同一段含 5 个技术词和 2 处语法错的回答，本机识别 0.5 秒出字但听错 3 词且改掉错处，云识别 2–4 秒全对并原样保留错处</sub></p>

## 快速开始

插件版装进 LobsterAI（网易有道基于 DeepSeek Harness 开发的开源桌面 AI 助手）后，左栏会出现 **英文面试官** 整页应用。出题和评分直接用宿主当前默认模型，不用再填模型 Key。

1. 打开 LobsterAI，进入 **设置 → 插件 → 添加插件**。
2. 粘贴下面这个仓库根地址（填 `.../tree/main/plugin` 子目录链接会报错 `a URL must point at a git repository or a tarball`）：

   ```text
   https://github.com/wquguru/dsh-interview-coach
   ```

3. 点击 **安装**，LobsterAI 会在后台通过 pnpm 拉取代码，约 10 秒装好。完成后插件列表会出现 **英文面试官 v1.0.0 · 含专属面板**，左栏出现 **英文面试官** 入口。

装好后插件会自动在后台编译一次本机语音识别器（约 1 分钟，需要 macOS 26 且已安装 Xcode Command Line Tools；未装命令行工具会直接跳过，不弹安装框）。编译期间可以先打字作答，没有本机识别的机器也能直接打字、导入录音或接入云识别。

<details>
<summary>开发者备选：从本地目录安装与源码说明</summary>

想改代码再加载本地目录的开发者，可以先克隆仓库：

```bash
git clone https://github.com/wquguru/dsh-interview-coach.git
```

接着打开 LobsterAI，进入 **设置 → 插件 → 添加插件**，在弹窗里填入 `dsh-interview-coach/plugin` 目录的绝对路径点击安装即可（本机语音识别器会在装好后自动后台编译，无需手动执行 `bash scripts/build-native.sh`）。更多插件结构与实现见 [plugin/README.md](./plugin/README.md)。

</details>

<details>
<summary>接入免费云识别（Ling 开放平台）</summary>

1. 前往 `chat.ant-ling.com/platform/api` 注册登录后新建 `sk-` 开头的 API 令牌，粘到插件的 **听写引擎** 页点击验证，插件会用示例录音真打一次接口，通过后自动保存。
2. 即使接好云识别，录音时仍由本机识别刷新实时字幕，说完后再出云端最终稿；没有本机识别的电脑会直接引导接云识别或打字。

</details>

### 网页版

`web/` 是纯前端网页版，任何浏览器打开就是演示模式，不用填 Key 就能走完一轮。想要用麦克风作答并接入真实模型完整训练，起一个本地静态服务即可：

```bash
cd web
python3 -m http.server 5173
```

<details>
<summary>网页版接入 Key 与详细说明</summary>

1. 浏览器访问 `http://localhost:5173`。
2. 在页面里填入 DeepSeek 或任意 OpenAI 兼容接口的 Key，即可跑完整训练。
3. 浏览器兼容性与接口配置细节见 [web/README.md](./web/README.md)。

</details>

你会得到：

- 3 题一场的英文技术模拟面（自我介绍、技术题、STAR 行为题），覆盖前端、后端、全栈、AI 工程、数据 5 类岗位和 3 档难度，支持朗读、追问与四维评分。
- 保留你真实经历的 **母语重放** 对照稿，错词划掉、新词荧光绿高亮，点 **听母语版** 逐词跟读，再重答一次当场看分差。
- 跨场累计的弱项账单（例如主谓一致、时态），下次出题评分直接往弱项压，还能让智能体在工作日 08:30 自动给你推一道题。

## 它能做什么

| 场景 | 例子 | 得到什么 |
|---|---|---|
| 一场完整模拟面 | 选好岗位和难度，用麦克风边说边出字幕，或导入录音、直接打字 | 系统英文语音逐词朗读题目，首轮作答后追问一句，给出流利度、表达、技术点、STAR 各 1–10 分及语法原句改正和中文解释 |
| 母语重放与跟读重答 | 把 `I have work as backend engineer for 5 year.` 改成 `I've been working as a backend engineer for five years.` | 经历和技术栈原封不动，错词划掉、替换词绿亮；实测第一题 4.2 分，照母语版重答直接升到 6.0 分（流利度、表达 4.0→6.0，技术点 5.0→6.0） |
| 听写纠偏防误判 | 本机把 `Redis` 听成 `rediz`，把 `Kafka queue` 听成 `a cough cue` | 本机作答时成绩页会提示可能听错的技术词；切到 Ling 云识别后技术词全部写对，语法错也原样留下来纠 |
| 跨场记弱项与早间推题 | 实测一场 5.9 分，拎出主谓一致 5 次、时态 4 次与 5 个必背表达 | 错误类型累计存本机，下次出题往弱项压；通过 `english_drill` 和 `english_progress` 工具让龙虾定时推题 |
| 浏览器免安装试用 | 直接打开 `web/` 演示模式，或填入自己的 DeepSeek / OpenAI 兼容 Key | 不装桌面端也能体验题目、反馈和成绩单全流程 |

## 案例

<table>
<tr>
<td width="50%" valign="top">
<img src="docs/plugin/04-native-replay.png" alt="母语重放逐词对照截图"><br>
<b>母语重放逐词对照</b><br>
保留你的经历和技术栈，把 <code>It handle about 3000 requests per second.</code> 改成 <code>It handled around 3,000 requests per second.</code>，错词划掉、新词高亮。<br>
<a href="docs/plugin/04-native-replay.png">查看截图</a>
</td>
<td width="50%" valign="top">
<img src="docs/plugin/06-retry-delta.png" alt="跟读重答分数变化截图"><br>
<b>照着重答当场看涨分</b><br>
听完母语版逐词跟读再说一遍，实测第一题总分从 4.2 升到 6.0，流利度与表达 4.0 → 6.0、技术点 5.0 → 6.0。<br>
<a href="docs/plugin/06-retry-delta.png">查看截图</a>
</td>
</tr>
<tr>
<td width="50%" valign="top">
<img src="docs/plugin/08-report.png" alt="三题成绩单截图"><br>
<b>三题成绩单与高频弱项</b><br>
实测整场拿下 5.9 分，直接汇总每题得分、主谓一致 5 次、时态 4 次以及 5 个该背下来的表达。<br>
<a href="docs/plugin/08-report.png">查看截图</a>
</td>
<td width="50%" valign="top">
<img src="docs/plugin/09-schedule-run.png" alt="LobsterAI 定时任务运行截图"><br>
<b>工作日 08:30 自动推题</b><br>
LobsterAI 定时任务调用 <code>english_drill</code> 按弱项出一道题，一次性实测 5.2 秒完成、消耗 2.06 积分且无需审批弹窗。<br>
<a href="docs/plugin/09-schedule-run.png">查看截图</a>
</td>
</tr>
</table>

## 效果

在插件 **听写引擎** 页用系统 Samantha 合成的同一段固定英文录音做实时盲听对决，录音内容包含 5 个技术词和 2 处刻意保留的语法错误 `design` 与 `drop`（仅针对这条固定示例录音实测，未在独立多说话人数据集上跑批量评测）：

| 指标 | 本机识别（macOS 26 SpeechTranscriber） | 云识别（Ling 开放平台 Ming-3.0-audio-flash） |
|---|---|---|
| 技术词命中（共 5 个） | 2 / 5（`cache`→`cash`、`Redis`→`rediz`、`Kubernetes`→`Quberni`） | 5 / 5（全部写对） |
| 语法错误保留（共 2 处） | 0 / 2（`design`、`drop` 被自动改成 `designed`、`dropped`） | 2 / 2（原样保留错处） |
| 转写耗时 | 约 0.5 秒（录音中每 1.2 秒刷新字幕） | 说完后约 2–4 秒出最终稿 |

外放同一段录音做本机识别实测时，还遇到过 `Kafka queue` 被听成 `a cough cue`、`heavy writes` 被听成 `heavy rights`，导致母语重放顺着错词改成了 `a cache queue` 和 `heavy reads`。所以用本机作答时，成绩页会标出哪些技术词被听错了；可以在听写引擎页点 **再比一次** 复现对比（见 [盲听对决截图](docs/plugin/11-voice-duel.png) 与 [引擎配置页](docs/plugin/12-voice-engines.png)）。

其它实测开销记录：主对话调用 `english_drill` 耗时 4 秒、消耗 2.48 龙虾积分；网页版、插件开发与全部实测累计约 301 龙虾积分。

## 原理

1. **按弱项出题与朗读**：插件读取 `~/.dsh-interview-coach/history.json` 中的历史错误统计，调用宿主默认模型出题，前端用系统英文语音朗读并逐词点亮。
2. **双引擎协同转写**：未配 Key 时由 macOS 26 自带的 SpeechTranscriber（苹果本机语音转写组件）每 1.2 秒刷新一次实时字幕；配置好云识别后，录音过程仍走本机出字幕，说完后送往 Ling 的 Ming-3.0-audio-flash 出最终稿，云端失败时自动退回本机，也可手动切为只用本机或只用云。
3. **还原技术词与母语重放**：模型先按上下文还原同音技术词再做四维评分与逐句改错，同时保留你的经历与技术栈生成逐词对照的母语工程师版本，支持逐词朗读与重答算分差。
4. **追问、存档与智能体联动**：首轮出分后面试官追问一句，3 题结束后出成绩单并将错因累计写回本机；注册的 `english_drill` 与 `english_progress` 两个工具让 LobsterAI 能在对话和定时任务里直接调取进度与出题。

## 隐私与权限

- **留在本地的数据**：使用本机 SpeechTranscriber 时，转写完全在本机进程内完成，音频不出电脑；错题累计保存在 `~/.dsh-interview-coach/history.json`，不上传；Ling API Key 保存在仅本人可读的 `~/.dsh-interview-coach/voice.json`，不进仓库也不进日志。
- **会联网的数据**：出题、评分与母语改写只把转写后的文字发给模型（插件版走 LobsterAI 当前默认模型，实测快速档为 `deepseek-flash`；网页版发往你填写的 DeepSeek 或 OpenAI 兼容接口）。只有当你验证并启用 Ling 云识别（自动或只用云模式）时，录音才会发往 `api.ant-ling.com`；验证按钮也会用示例录音真实请求一次接口，介意音频出本机可在听写引擎页切回 **只用本机**。`web/` 网页版的语音识别用的是浏览器自带的 `SpeechRecognition` 接口，在 Chrome 等浏览器里由浏览器厂商的在线服务识别，音频也会离开电脑。
- **系统权限**：麦克风作答需要 macOS 授予 LobsterAI 或浏览器麦克风权限；拿不到权限或 4 秒未响应时，页面会提示改用导入录音或打字。

## 常见问题

<details>
<summary>和用 ChatGPT 语音模式（OpenAI 的实时语音对话功能）练口语有什么区别？</summary>

先诚实说对方强在哪：ChatGPT 语音模式的实时对话更自然、话题不限，也不用自己折腾桌面插件或语音配置。

这个项目只针对英文技术面试做几件通用语音聊天不太做的事：一是不动你的项目经历和技术栈，只把表达逐词改写成资深工程师的说法并划删高亮让你跟读重答；二是专门处理“技术词被听错、语法错被识别引擎顺手改对”的问题，保证该扣的时态和单复数都能留下来；三是把每场错因累计存进本机，下场专门盯弱项出题，还能每天早上让桌面智能体自动推一题。

</details>

<details>
<summary>费用怎么算，需要准备什么 Key？</summary>

- **插件版（LobsterAI）**：出题和评分走 LobsterAI 当前默认模型，不用另外填模型 Key，按龙虾积分扣费（实测主对话调工具 2.48 积分，定时任务 2.06 积分）。
- **Ling 云识别（可选）**：按提示在 Ling 开放平台申请 `sk-` 令牌即可，我这些测试调用接口返回的 `cost` 字段都是 0；如果只用本机识别或打字，不用申请任何 Key。
- **网页版（web/）**：打开默认演示模式免费跑通；做完整个人训练需要填自己的 DeepSeek 或 OpenAI 兼容接口 Key。

</details>

<details>
<summary>Windows 能不能用，还有什么已知限制？</summary>

LobsterAI 宿主本身支持 macOS 和 Windows，网页版在主流浏览器里也可以用，但本机识别依赖 macOS 26 自带的 SpeechTranscriber。没有本机识别时，插件开场会引导接云识别或打字作答（见 [无本机识别引导截图](docs/plugin/13-no-ears-onboarding.png)），不过这套引导流程目前只在 Mac 上用开发开关模拟测过，**Windows 真机还没实测**。

另外几条已知限制：评分来自模型，不同模型打分尺度不同，看多场趋势比盯单场绝对分更有参考意义；本机识别会把技术词听偏且会把错的时态自动改对；LobsterAI 左栏最多同时放两个插件。

</details>

<details>
<summary>之前从本地目录装过，怎么改成从 GitHub 安装？</summary>

先在 LobsterAI 插件列表里移除旧插件，按 `⌘Q` 完全退出 LobsterAI 并重新打开，最后再粘贴仓库根地址 `https://github.com/wquguru/dsh-interview-coach` 重新安装。

如果移除后没有完全退出就直接安装，LobsterAI 会沿用旧的本地路径，导致 **启用插件时失败**。另外添加插件时请填仓库根地址，填 `.../tree/main/plugin` 子目录链接会报错 `a URL must point at a git repository or a tarball`。

</details>

## 路线图

- 在 Windows 真机上实测 LobsterAI 插件安装、无本机识别引导流程与云识别 / 打字作答链路（当前仅在 Mac 上用开发开关模拟验证过）。

## 社区

- 更新进展与实测记录：X [@wquguru](https://x.com/wquguru)
- 问题反馈与想法：[GitHub Issues](https://github.com/wquguru/dsh-interview-coach/issues)

## 致谢

- [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness)（DSH，DeepSeek 开源的 Agent 运行时）
- [网易有道 LobsterAI](https://github.com/netease-youdao/LobsterAI)（龙虾，基于 DSH 的开源桌面 AI 助手；插件主体由龙虾里的 **应用开发搭档** 按 [reference/BRIEF-PLUGIN.md](./reference/BRIEF-PLUGIN.md) 生成，共 1,767 行页面与 1,092 行后端并完成 32 项自测，后续听写引擎、引擎对比页与真机修复由我和 Claude Code 补齐）
- 蚂蚁 Ling 开放平台（提供 Ming-3.0-audio-flash 云端语音识别）
- Apple SpeechTranscriber（macOS 26 系统级本机语音转写能力）
- Inter Tight 与 JetBrains Mono 字体（采用 SIL Open Font License 1.1，随包自带不外链）

## License

[MIT](./LICENSE)。字体采用 SIL Open Font License 1.1。
