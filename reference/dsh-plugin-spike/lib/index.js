// Spike server: rpc endpoints (ask model, transcribe audio) + one tool. Logs every result to a file for checking.
import { writeFileSync, appendFileSync, mkdtempSync } from 'node:fs'
import { execFile } from 'node:child_process'
import { tmpdir } from 'node:os'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { defineTool } from '@deepseek-ai/dsh-tools'

export const name = 'iec-spike'
export const inject = ['llm', 'agentDefaultModel', 'connection', 'tools']
const LOG = join(tmpdir(), 'iec-spike.log')
const LISTEN = join(dirname(fileURLToPath(import.meta.url)), '..', 'bin', 'iec-listen')
const BIN = join(dirname(fileURLToPath(import.meta.url)), '..', 'bin', 'iec-transcribe')
const log = (o) => appendFileSync(LOG, JSON.stringify({ t: new Date().toISOString(), ...o }) + '\n')

async function ask(ctx, prompt) {
  const sel = ctx.agentDefaultModel.currentSelection()
  let text = ''
  for await (const c of ctx.llm.stream({ provider: sel.provider, model: sel.model, maxTokens: 200,
    messages: [{ role: 'user', content: [{ type: 'text', text: prompt }] }] })) {
    if (c.type === 'text-delta') text += c.delta ?? c.text ?? ''
  }
  return { text, model: `${sel.provider}/${sel.model}` }
}

function transcribe(b64) {
  const dir = mkdtempSync(join(tmpdir(), 'iec-'))
  const wav = join(dir, 'a.wav')
  writeFileSync(wav, Buffer.from(b64, 'base64'))
  return new Promise((res) => execFile(BIN, [wav], { timeout: 60000 }, (err, out, errOut) => {
    if (err) return res({ error: String(err), stderr: String(errOut) })
    try { res(JSON.parse(out)) } catch { res({ error: 'bad output', out }) }
  }))
}

export function apply(ctx) {
  log({ ev: 'loaded' })
  const routes = {
    ask: async (p) => ask(ctx, p.prompt || 'Ask me one short backend interview question in English.'),
    transcribe: async (p) => transcribe(p.wav),
    ping: async () => ({ pong: true }),
    listen: async (p) => new Promise((res) => {
      const lines = []
      execFile(LISTEN, [String(p.seconds || 8)], { timeout: 60000, maxBuffer: 1 << 24 }, (err, out, errOut) => {
        for (const l of String(out).split('\n')) { try { lines.push(JSON.parse(l)) } catch {} }
        const kinds = {}; for (const l of lines) kinds[l.type] = (kinds[l.type] || 0) + 1
        const maxRms = Math.max(0, ...lines.filter((l) => l.type === 'level').map((l) => l.rms))
        res({ err: err ? String(err) : null, stderr: String(errOut).slice(0, 500), kinds, maxRms, done: lines.find((l) => l.type === 'done'), error: lines.find((l) => l.type === 'error'), partials: lines.filter((l) => l.type === 'partial').slice(-3).map((l) => l.all) })
      })
    }),
  }
  for (const ep of Object.keys(routes)) {
    ctx.effect(() => ctx.connection.fetch.register({
      path: `/api/iec-spike/${ep}`, methods: ['POST'], requestBody: 'buffered',
      fetch: async (request) => {
        const body = await request.json()
        let result
        try { const value = await routes[ep](body.payload ?? {}); result = { ok: true, value }; log({ ev: ep, ok: true, value: ep === 'transcribe' || ep === 'ask' || ep === 'listen' ? value : undefined }) }
        catch (e) { result = { ok: false, error: { code: 'iec', message: String(e?.message || e), details: {} } }; log({ ev: ep, ok: false, err: String(e) }) }
        return Response.json({ type: 'server-response', rpcId: body.rpcId, result })
      },
    }), `iec-spike rpc ${ep}`)
  }
  ctx.tools.register(defineTool({
    name: 'english_drill',
    description: 'Get one English job-interview practice question for the user (spike test tool).',
    parameters: { role: { type: 'string', description: 'job role, e.g. backend' } },
    output: { schema: { type: 'string' }, render: (_a, v) => [{ type: 'text', text: v }] },
    async execute(args) {
      const r = await ask(ctx, `Ask one short ${args.role || 'backend'} engineering interview question in English. Only the question.`)
      log({ ev: 'tool', args, value: r })
      return r.text
    },
  }))
}
