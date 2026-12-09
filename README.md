# 英文面试官 · Interview English Coach

> 开口说一段英文回答，它把你这段话改写成母语工程师的说法，再一个词一个词读给你听。
> 你的经历不变，只是换了一种说法。

一个跑在本机的英文技术面试陪练，给要去外企、远程岗、但英文口语不够自信的程序员用。
它有两个版本：

- **`plugin/`**：DeepSeek Harness 插件，装进 LobsterAI（网易有道龙虾）后左栏出现「英文面试官」，点开就是整页应用。语音识别可以用 macOS 26 自带的本地模型，也可以接蚂蚁 Ling 的免费云识别（技术词更准，还会原样保留你的语法错）；出题和评分用宿主的模型，不用填 Key。
- **`web/`**：纯前端网页版，填一个 DeepSeek 或其他 OpenAI 兼容接口的 Key 就能用，任何浏览器都能打开。

[![License: MIT](https://img.shields.io/badge/license-MIT-C6F432.svg)](./LICENSE)
![macOS 26](https://img.shields.io/badge/speech-on--device-09090B.svg)
![No build](https://img.shields.io/badge/build-none-09090B.svg)

![母语重放](./docs/plugin/04-native-replay.png)

---

## 一场面试是什么样

| 你说的，边说边出字幕（本地识别） | 面试官改写成母语说法，逐词对照 |
| --- | --- |
| ![实时字幕](./docs/plugin/03-live-subtitle.png) | ![母语重放](./docs/plugin/05-replay-karaoke.png) |

| 再说一遍，分数变化直接标出来 | 成绩单和该背下来的 5 个表达 |
| --- | --- |
| ![重答](./docs/plugin/06-retry-delta.png) | ![成绩单](./docs/plugin/08-report.png) |

### 听写引擎：先听清，才能纠得准

同一段带错的录音，本机识别和 Ling 云识别同时听。本机听错 3 个技术词，还把 2 处语法错改对了；云识别逐字照录。

![盲听对决](./docs/plugin/11-voice-duel.png)

| 这台电脑跑不了本机识别时的引导 | 粘上 key、实测通过之后 |
| --- | --- |
| ![引导](./docs/plugin/13-no-ears-onboarding.png) | ![已接上](./docs/plugin/14-voice-online.png) |

| 用本机识别时，成绩页提示听错了哪些词 | 麦克风作答：本机出实时字幕，云识别出最终稿 |
| --- | --- |
| ![提示](./docs/plugin/15-asr-nudge.png) | ![云识别](./docs/plugin/16-mic-cloud-final.png) |

1. **选岗位和难度**：前端 / 后端 / 全栈 / AI 工程 / 数据，初级到高级。一场 3 题，自我介绍、技术题、行为题（STAR）各一道。
2. **面试官提问**：大字题目，系统英文语音朗读，读到哪个词哪个词亮。
3. **开口回答**：麦克风边说边出字幕，也可以导入一段录音或者直接打字。听写用本机识别（音频不出电脑）或 Ling 云识别（免费，技术词写对、语法错照录），右上角 VOICE 切换。
4. **评分**：流利度、表达、技术点、STAR 各 1–10 分，语法错误逐条给出「原句 → 改正」和一句中文解释。
5. **母语重放**：把你这段回答逐句改写成资深工程师会说的版本。被改掉的词划掉，新换的词荧光绿高亮，点「听母语版」逐词朗读。
6. **我再说一遍**：照着母语版重答一次，流利度、表达、技术点的分数变化直接显示（例：表达 4.0 → 6.0）。
7. **追问**：像真面试一样，面试官按你回答里缺的点追问一句。
8. **成绩单**：总分、每题分数、这场最常犯的 3 类错误、5 个该背下来的表达。
9. **记住你的老毛病**：时态、主谓一致这类错误跨场次累计，下次出题和评分都会往你的弱项上压。

## 装进龙虾以后多出来的东西

插件还给龙虾的智能体注册了两个工具：

- `english_drill`：按你的薄弱点出今天的一道题。
- `english_progress`：练了几场、平均分趋势、薄弱点排行。

在龙虾里建一个「工作日 08:30」的定时任务，让智能体调 `english_drill`，每天早上就会收到一道针对你弱项的题。

| 智能体调用插件工具 | 定时任务自动出题（无需确认） |
| --- | --- |
| ![工具](./docs/plugin/10-agent-tools.png) | ![定时任务](./docs/plugin/09-schedule-run.png) |

---

## 安装插件版

要求：LobsterAI（DeepSeek Harness 0.2.x），语音识别需要 macOS 26 和 Xcode Command Line Tools。

```bash
git clone https://github.com/wquguru/interview-english-coach.git
cd interview-english-coach/plugin
bash scripts/build-native.sh      # 编译本地语音识别，产物在 bin/iec-transcribe
```

然后在龙虾里：**设置 → 插件 → 添加插件**，填 `plugin/` 目录的绝对路径，点安装。左栏出现「英文面试官」即可使用。

- 不编译识别器、或者不是 macOS 26，也能用：页面会引导你接上免费的 Ling 云识别（1 分钟），不接也能打字作答。
- 出题和评分走龙虾当前的默认模型（在龙虾里就是它的积分模型），不用另外填 Key。一题评分大约消耗几个积分。
- 练习记录保存在 `~/.dsh-interview-coach/history.json`，不上传。

插件结构、rpc 接口和实现细节见 [plugin/README.md](./plugin/README.md)。

## 使用网页版

```bash
cd web
python3 -m http.server 5173       # 打开 http://localhost:5173
```

第一次打开是演示模式，不需要 Key 就能走完一遍。接入真实模型、浏览器兼容性见 [web/README.md](./web/README.md)。

---

## 隐私

- 插件版的语音识别用 macOS 自带的 `SpeechTranscriber`，在本机进程里完成，音频不出电脑。
- 发给模型的只有转写后的文字。
- 练习记录只存在本机。

## 已知限制

- 本地识别会把技术词听错（cache 听成 cash，Redis 听成 rediz），还会把你说错的时态悄悄改对。评分时模型会先按上下文还原技术词，但改对的语法错就找不回来了，所以接了 Ling key 默认走云识别。
- 云识别把录音发到 api.ant-ling.com，介意的话在听写引擎页选「只用本机」。
- 评分来自模型，不同模型口径不同，看趋势比看单场分数有用。
- 插件的麦克风依赖 macOS 授权龙虾使用麦克风；拿不到时会提示改用导入录音或打字。

## 开发过程

插件由 LobsterAI 里的「应用开发搭档」按 [reference/BRIEF-PLUGIN.md](./reference/BRIEF-PLUGIN.md) 写出主体，之后在真机上修了模型空回复、识别误听、断点排版等问题。
`reference/` 里有 DSH 插件开发笔记、最小可运行样例和最初的设计稿。

## License

MIT。字体使用 SIL Open Font License 1.1，见各 `fonts/` 目录。
