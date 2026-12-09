<p align="center">
  <img src="docs/cover.jpg" width="100%" alt="DSH English interview practice plugin">
</p>

<h1 align="center">dsh-interview-coach</h1>

<p align="center">Practice English tech interviews out loud, see your real experience rewritten into senior native phrasing, and hear your score jump on the retry.</p>

<p align="center"><a href="README.md">简体中文</a> · <a href="README.en.md">English</a></p>

<p align="center">
  <a href="#install-in-lobsterai"><img src="https://img.shields.io/badge/Install_in-LobsterAI-C6F432?style=for-the-badge&logoColor=09090B" alt="Install in LobsterAI" height="36"></a>
  <a href="#web-demo"><img src="https://img.shields.io/badge/Try-Web_Demo-15171C?style=for-the-badge" alt="Web demo" height="36"></a>
  <a href="https://x.com/wquguru"><img src="https://img.shields.io/badge/Follow-@wquguru-000000?style=for-the-badge&logo=x&logoColor=white" alt="Follow @wquguru on X" height="36"></a>
</p>

<p align="center">
  <a href="./LICENSE"><img src="https://img.shields.io/badge/License-MIT-09090B" alt="MIT License"></a>
  <img src="https://img.shields.io/badge/UI-Chinese_%7C_Q%26A_English-09090B" alt="Chinese UI, English Q&A">
</p>

<p align="center">⭐ Star this repo if you are preparing for English engineering interviews or want a real speech-coaching plugin for DSH.</p>

<p align="center">
  <img src="docs/demo.gif" width="800" alt="Blind listening duel on the 听写引擎 (voice engine) page: clicking 再比一次 (Test again) runs on-device and cloud ASR side by side. On-device mishears cash, rediz, and Quberni in red strikethrough and alters designed and dropped in yellow dashed lines; cloud ASR gets every word right in a green highlight box and shows the final verdict bar.">
</p>

<p align="center"><sub>Blind listening duel on a clip with 5 tech terms and 2 tense errors: on-device gets 2/5 terms and erases both errors (0/2) in ~0.5 s; Ling cloud ASR catches 5/5 terms and preserves 2/2 errors in 2–4 s.</sub></p>

## Quick Start

> **Language note:** the UI is in Chinese, questions and answers are in English.

### Install in LobsterAI

The plugin (`plugin/`, npm package `dsh-interview-coach`) adds a full-page interview room to the left sidebar of **LobsterAI** (NetEase Youdao's open-source desktop agent, built on DeepSeek Harness). Scoring and prompts use LobsterAI's default model (consuming LobsterAI credits, so no separate LLM key is needed).

1. Open **LobsterAI** and go to **设置 → 插件 → 添加插件** (Settings → Plugins → Add Plugin).
2. Paste the repository root URL (subpath URLs like `.../tree/main/plugin` fail with `a URL must point at a git repository or a tarball`):

   ```text
   https://github.com/wquguru/dsh-interview-coach
   ```

3. Click **安装** (Install). LobsterAI pulls the repo via `pnpm` in about 10 seconds with no `git clone` or terminal commands required, adds **英文面试官 v1.0.0 · 含专属面板** to your plugin list, and shows the **英文面试官** entry in the left sidebar.

On macOS 26 with Xcode Command Line Tools installed, the on-device speech recognizer compiles automatically once in the background (~1 minute) after installation, and you can start typing answers while it finishes. If Command Line Tools or macOS 26 are absent, compilation is skipped silently so you can type answers, import audio recordings, or connect cloud ASR.

<details><summary>Developer install (local folder): clone and load plugin/ directly</summary>

For modifying the plugin locally, clone the repository and paste the absolute path to `dsh-interview-coach/plugin/` into **设置 → 插件 → 添加插件** (Settings → Plugins → Add Plugin):

```bash
git clone https://github.com/wquguru/dsh-interview-coach.git
```

The native recognizer builds automatically inside LobsterAI, or you can run `bash scripts/build-native.sh` inside `plugin/` during local development.

</details>

<details><summary>Optional setup: connect free Ling cloud speech, daily drills, or architecture details</summary>

- **Connect Ling cloud ASR (keeps your grammar mistakes intact)**: Sign up at [chat.ant-ling.com/platform/api](https://chat.ant-ling.com/platform/api), create an `sk-` API token, paste it into the plugin's **听写引擎** (voice engine) page, and click **验证** (Verify), which runs a live test clip before saving.
- **Daily agent drills**: Once installed, LobsterAI's agent gains two tools (`english_drill` and `english_progress`), which you can hook into a weekday `08:30` scheduled task.
- **Plugin architecture & RPC details**: See [plugin/README.md](./plugin/README.md).

</details>

### Web demo

Want to preview the flow in a browser without installing LobsterAI? Start a local static server for voice APIs and open `http://localhost:5173`:

```bash
cd web
python3 -m http.server 5173
```

It boots into demo mode with no API key required. Add a DeepSeek or OpenAI-compatible key inside the web app for live sessions. See [web/README.md](./web/README.md) for browser compatibility and key setup.

**What you get:**

- **Realistic 3-question mock sessions** across 5 roles (Frontend, Backend, Fullstack, AI Engineering, Data) and 3 difficulty levels—covering self-introduction, technical depth, and STAR behavioral questions, read aloud with word-by-word highlighting.
- **Native Replay that preserves your story**: rewrites your answer into how a senior native-speaking engineer would phrase it, strikes through changed words, highlights replacements in neon green, reads the rewrite aloud word by word, and scores your immediate retry side by side.
- **Cross-session weak-spot tracking**: saves recurring grammar patterns (like tense or subject-verb agreement) to `~/.dsh-interview-coach/history.json` so future questions and LobsterAI daily drills target what you actually slip on.

## What It Can Do

| Scenario | Example | What you get |
| --- | --- | --- |
| **Upgrade phrasing without changing facts** | `"I have work as backend engineer for 5 year."` | Native Replay rewrites it to `"I've been working as a backend engineer for five years."` with word-level diffs and audio playback. |
| **Keep tense & agreement slips visible** | `"Last year I design a read-through cache... p99 latency drop..."` | Ling cloud ASR transcribes `design` and `drop` verbatim (2/2 errors kept) and nails `Redis`, `Kafka`, and `Kubernetes` (5/5 terms). |
| **Practice & re-score on the spot** | Listening to Native Replay and retrying Question 1 | Immediate delta display: overall `4.2 → 6.0` (Fluency & Expression `4.0 → 6.0`, Technical `5.0 → 6.0`), plus one targeted follow-up question. |
| **Automate morning warmups** | Weekday `08:30` scheduled task in LobsterAI | `english_drill` pulls a question tailored to your top weak spots (`5.2 s`, `2.06` LobsterAI credits, zero approval prompts). |
| **Quick browser test** | Previewing the rubric before desktop setup | Pure-frontend `web/` runs in demo mode immediately, or connects to any DeepSeek / OpenAI-compatible key. |

## In Action

<table>
<tr>
<td width="50%" valign="top">
<img src="docs/plugin/04-native-replay.png" alt="Native Replay word-level comparison"><br>
<b>Native Replay</b> · Word-level diff<br>
Rewrites your exact numbers and stack—turning <code>"It handle about 3000 requests per second."</code> into <code>"It handled around 3,000 requests per second."</code>—and reads it aloud.<br>
<a href="docs/plugin/04-native-replay.png">View screenshot</a>
</td>
<td width="50%" valign="top">
<img src="docs/plugin/06-retry-delta.png" alt="Score delta after retrying Question 1"><br>
<b>Immediate Retry</b> · 4.2 → 6.0<br>
Repeating Question 1 after hearing the native rewrite lifted Fluency and Expression from 4.0 to 6.0 and Technical from 5.0 to 6.0.<br>
<a href="docs/plugin/06-retry-delta.png">View screenshot</a>
</td>
</tr>
<tr>
<td width="50%" valign="top">
<img src="docs/plugin/08-report.png" alt="3-question interview scorecard"><br>
<b>Session Scorecard</b> · 5.9 Overall<br>
Summarizes all 3 questions, highlights your top recurring mistakes (subject-verb agreement 5×, tense 4×), and extracts 5 phrases to memorize.<br>
<a href="docs/plugin/08-report.png">View screenshot</a>
</td>
<td width="50%" valign="top">
<img src="docs/plugin/15-asr-nudge.png" alt="Warning when on-device ASR mishears technical terms"><br>
<b>ASR Sanity Check</b> · Cache vs. Cough<br>
When on-device speech turned <code>Kafka queue</code> into <code>a cough cue</code> and <code>heavy writes</code> into <code>heavy rights</code>, the scorecard flagged which tech terms were misheard.<br>
<a href="docs/plugin/15-asr-nudge.png">View screenshot</a>
</td>
</tr>
</table>

## Benchmark: Blind Listening Duel

Measured live on the plugin's **听写引擎** (voice engine) page using a Samantha-synthesized clip containing **5 technical terms** (`read-through cache`, `Redis`, `p99`, `Kafka`, `Kubernetes`) and **2 intentional grammar mistakes** (`"Last year I design..."`, `"latency drop..."`):

| Metric | macOS 26 `SpeechTranscriber` (On-device) | Ling `Ming-3.0-audio-flash` (Cloud) |
| --- | --- | --- |
| **Tech terms recognized** | **2 / 5** (`cash`, `rediz`, `Quberni`) | **5 / 5** |
| **Grammar errors preserved** | **0 / 2** (silently fixed to `designed`, `dropped`) | **2 / 2** (verbatim) |
| **Turnaround time** | **~0.5 s** per pass (`1.2 s` live caption ticks) | **2–4 s** after stopping |

See [docs/plugin/11-voice-duel.png](docs/plugin/11-voice-duel.png) for the static comparison view (captured live in `docs/demo.gif`).

## How It Works

1. **Weak-spot-aware prompting**: Reads your cumulative mistake counts from `~/.dsh-interview-coach/history.json`, asks LobsterAI's default model (or your API key in `web/`) for a 3-question interview matched to your role and level, and speaks each question aloud with word highlighting.
2. **Dual-engine speech capture**: Streams microphone audio to macOS 26 `SpeechTranscriber` every `1.2 s` for live subtitles. When a Ling key is set, sends the finished audio to `Ming-3.0-audio-flash` for the final transcript (falling back to on-device if cloud fails). You can also import `.wav`/`.m4a`/`.mp3` files or type, and switch between 自动 (auto), 只用本机 (on-device only), or 只用云 (cloud only).
3. **Rubric scoring & follow-up**: Scores Fluency, Expression, Technical, and STAR from `1–10`, lists `"Original → Corrected"` fixes with Chinese explanations, asks the model to recover homophone tech mishearings when using on-device ASR, and asks one targeted follow-up after Question 1.
4. **Native Replay & retry**: Rewrites your response into senior native phrasing while keeping your real facts, renders a strike/highlight diff, speaks it back via `speechSynthesis` (`onboundary` word tracking), and scores your immediate retry.
5. **Memory & agent tools**: Persists error categories locally and exposes `english_drill` and `english_progress` to LobsterAI for automated morning practice.

## Privacy & Permissions

- **What stays local**:
  - Practice history and weak-spot counts (`~/.dsh-interview-coach/history.json`).
  - Your Ling API token (`~/.dsh-interview-coach/voice.json`, owner-readable permissions only; never written to logs or the repository).
  - Audio processed by macOS 26 `SpeechTranscriber` (`plugin/bin/iec-transcribe` runs locally; audio never leaves your Mac).
- **What goes over the network**:
  - **Transcribed text** is sent to LobsterAI's active LLM (plugin mode) or your DeepSeek / OpenAI-compatible API endpoint (`web/` mode) for question generation, scoring, and Native Replay.
  - **Recorded audio (plugin)** is sent to `api.ant-ling.com` (`Ming-3.0-audio-flash`) **only** when you configure a Ling key and run in 自动 (auto) or 只用云 (cloud only) mode. Switch to **只用本机** (on-device only) on the 听写引擎 (voice engine) page anytime to keep audio strictly local.
  - **Voice input (`web/`)**: `web/` uses the browser's built-in `SpeechRecognition` API; in Chrome and similar browsers, recognition runs on the browser vendor's online service, so audio leaves the computer.
- **Permissions**:
  - macOS microphone permission must be granted to LobsterAI (or your browser for `web/`). If `getUserMedia` is unavailable or times out after 4 seconds, the interface prompts you to import an audio file or type instead.

## FAQ

<details>
<summary>How is this different from practicing with ChatGPT Voice Mode?</summary>

ChatGPT Voice Mode is better at more natural real-time conversation, covers any topic, and requires nothing to install.

This project focuses strictly on structured English technical interview drills: **Native Replay** keeps your own project details intact while rewriting your phrasing into a word-level diff you can mimic and immediately re-score (`4.2 → 6.0`); inside this plugin, Ling cloud ASR (`Ming-3.0-audio-flash`) preserves verb-tense errors like `design` and `drop` that macOS `SpeechTranscriber` auto-corrected to `designed` and `dropped` in our test; and your error history carries over into future sessions and scheduled daily drills in LobsterAI.

</details>

<details>
<summary>What does it cost, and which API keys do I need?</summary>

- **Plugin (`plugin/`)**: Question generation, scoring, and Native Replay run on LobsterAI's default model (`deepseek-flash` in my tests), consuming a few LobsterAI credits per question—no separate LLM key needed. An `english_drill` call in LobsterAI chat took `4 s` (`2.48` LobsterAI credits), and a scheduled run took `5.2 s` (`2.06` credits). Building and testing both versions end-to-end used ~`301` credits total.
- **Cloud speech recognition (optional)**: All my test calls to Ling's `Ming-3.0-audio-flash` (`chat.ant-ling.com/platform/api`) returned `cost: 0`.
- **Web (`web/`)**: Demo mode needs zero keys. Live sessions require your own DeepSeek or OpenAI-compatible API key.

</details>

<details>
<summary>Does it work on Windows?</summary>

LobsterAI runs on both macOS and Windows, and the plugin includes a fallback onboarding screen (*"这台电脑还听不见你"* — "This computer can't hear you yet") that routes systems without macOS 26 on-device speech straight to Ling cloud ASR or typing. However, I have only tested that fallback on macOS using a developer flag—real-machine Windows testing is not done yet. The `web/` version runs in any modern desktop browser.

</details>

<details>
<summary>What are the known limitations?</summary>

- Scores come from an LLM and vary slightly across models, so watching your trend over multiple sessions matters more than any single score.
- On-device `SpeechTranscriber` mishears technical terms (`cache` → `cash`, `Redis` → `rediz`) and auto-fixes tense errors, which is why 自动 (auto) mode prefers Ling cloud ASR once a key is configured.
- LobsterAI's left sidebar allows at most two active plugins at the same time.

</details>

<details>
<summary>How do I switch from a local directory install to the GitHub install?</summary>

Remove the plugin from LobsterAI's plugin list, completely quit LobsterAI (`⌘Q`), reopen it, and then install `https://github.com/wquguru/dsh-interview-coach` via **设置 → 插件 → 添加插件** (Settings → Plugins → Add Plugin). Skipping the full quit causes LobsterAI to retain the old path and fail with `"启用插件时失败"` (failed to enable plugin).

</details>

## Roadmap

- Real-machine Windows verification inside LobsterAI (testing the no-local-ASR onboarding, Ling cloud dictation, and file import outside macOS).

## Community

- Updates & discussion: follow [@wquguru](https://x.com/wquguru) on X
- Bug reports & ideas: [GitHub Issues](https://github.com/wquguru/dsh-interview-coach/issues)

## Acknowledgments

- Built on the **[DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness) (DSH)** runtime and **[LobsterAI](https://github.com/netease-youdao/LobsterAI)** (NetEase Youdao's open-source desktop agent); core plugin scaffolded by LobsterAI's built-in app-building agent (应用开发搭档) from [reference/BRIEF-PLUGIN.md](./reference/BRIEF-PLUGIN.md), with real-device fixes and the 听写引擎 (voice engine) page and Ling integration added afterward with Claude Code
- **Ling Open Platform** (`chat.ant-ling.com/platform/api`) for `Ming-3.0-audio-flash` cloud speech recognition
- **Apple `SpeechTranscriber`** on macOS 26 for local low-latency transcription
- **Inter Tight** and **JetBrains Mono** fonts under the SIL Open Font License 1.1 (bundled in `fonts/`)

## License

[MIT](./LICENSE). Bundled fonts are licensed under SIL Open Font License 1.1 (see each `fonts/` directory).
