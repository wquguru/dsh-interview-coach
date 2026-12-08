# DSH 插件要点（已在本机 LobsterAI 2026.12.3 / DSH 0.2.2-rc.5 实测）

参考实现：`reference/dsh-plugin-spike/`（已装进龙虾跑通：左栏入口、页面 rpc、模型调用、工具）。

## 包结构
- `package.json`：`dsh.bundle.patch` 指向 `cordis.patch.yml`；`dsh.client` 声明 `inject: ["@deepseek-ai/dsh-client-connection", "@deepseek-ai/dsh-client-ui-slots"]`、`platform: "web"`；`exports` 含 `"."`（服务端）和 `"./client"`（浏览器端）。
- 用到 `@deepseek-ai/dsh-tools` 等运行时包时写进 `peerDependencies`（`"*"`），不要打包进去。
- 发布时 `engines.dsh` 写 `">=0.2.0 <0.3.0"`。

## 服务端（lib/index.js，ESM，Node）
- `export const inject = ['llm', 'agentDefaultModel', 'connection', 'tools']`
- 调模型：`const sel = ctx.agentDefaultModel.currentSelection()` → `for await (const c of ctx.llm.stream({ provider: sel.provider, model: sel.model, maxTokens, messages: [{ role: 'user', content: [{ type: 'text', text }] }], system }))`，`c.type === 'text-delta'` 时累加 `c.delta`。在龙虾里自动走 lobsterai-server 积分模型，用户不用填 Key；在原版 DSH 里走用户自己配的模型。
- rpc：`ctx.connection.fetch.register({ path: '/api/<prefix>/<ep>', methods: ['POST'], requestBody: 'buffered', fetch })`，请求体 `{ rpcId, method, payload }`，返回 `Response.json({ type: 'server-response', rpcId, result: { ok: true, value } })`。用 `ctx.effect(() => register(...))` 包起来，卸载时自动清理。
- 工具：`defineTool`（from `@deepseek-ai/dsh-tools`）。**参数里 `required: false` 会报 JsonSchemaError**，可选参数直接省略 `required`。
- 数据：存到 `~/.dsh-interview-coach/`（或 Config 里可改的 dataDir），JSON 文件即可。

## 浏览器端（lib/client.js，手写，不经打包）
- 外壳：`window.__ModuleLoader__.load({ id, factory: (require) => { const React = require('react'); ...; module.exports.inject = ['slots', 'connection']; module.exports.apply = apply } })`
- rpc：`ctx.get('connection').rpc.call('/api', '<prefix>/<ep>', payload)` → `{ ok, value }`。
- **左栏入口 + 主区整页**（龙虾靠静态正则扫描，必须字面量写法）：
  - `ctx.slots.register({ name: 'main', key: 'interview-coach', inject: () => ({ rpc }) }, Page)`
  - `ctx.slots.register({ name: 'sidebar.panellist', id: 'interview-coach', order: 50, label: () => '英文面试官' }, Icon)`
  - 两个都放在 `ctx.slots.inject('<slot名>', () => ...)` 里，外层再包 `ctx.effect`。
- 页面在 webview 里，React 18/19 都可能，只用 `React.createElement` 和 hooks。样式写 inline 或在组件里插一个 `<style>`；字体随包自带或用系统字体，不要外链。

## 语音
- 识别：macOS 26 自带 SpeechTranscriber 本地模型，en-US 已预装，不用下载。`native/iec-transcribe.swift` 读 wav 文件输出 JSON，0.4 秒内完成，转文件不需要任何系统授权。编译：`swiftc -O -parse-as-library -o bin/iec-transcribe native/iec-transcribe.swift`。它会**保留语法错误**（适合纠错），但专有名词可能听错（cache→cash，Redis→Rediz），评分提示词里要让模型把明显的同音技术词按上下文还原后再评。
- 录音：页面里 `getUserMedia` + AudioWorklet/ScriptProcessor 取 16k 单声道 PCM，编码 wav，base64 发给后端转写。**做「准实时字幕」**：录音中每 ~1.2 秒把已录的全部音频送一次转写，显示最新结果；停止后再做一次最终转写。
- getUserMedia 4 秒内没拿到流就切到打字模式并提示，流程不能卡死。
- 朗读：页面 `speechSynthesis`（macOS 有 180 个系统语音，英文选 Samantha / Daniel 等）；后端兜底 `say -v <voice> -o x.aiff` 再转 wav 返回。
- 非 macOS 26：识别不可用时自动只开打字模式。
