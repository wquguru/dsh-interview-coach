// lib/index.js — dsh-interview-coach 服务端
// 职责：① 用 ctx.llm 出题 / 评分 / 追问 / 生成必背表达；② 本地语音识别（bin/iec-transcribe）；
//       ③ 把 rpc 暴露给页面；④ 给龙虾智能体注册 english_drill / english_progress 两个工具；
//       ⑤ 把每场结果累计写进 ~/.dsh-interview-coach/history.json。
import { defineTool } from '@deepseek-ai/dsh-tools'
import { mkdirSync, writeFileSync, readFileSync, existsSync, mkdtempSync, rmSync, chmodSync, appendFileSync } from 'node:fs'
import { execFile } from 'node:child_process'
import { homedir, tmpdir, release } from 'node:os'
import { join, dirname } from 'node:path'
import { createHash } from 'node:crypto'
import { fileURLToPath } from 'node:url'

export const name = 'interview-coach'
export const inject = ['llm', 'agentDefaultModel', 'connection', 'tools']

const PREFIX = 'interview-coach'
const PKG_DIR = join(dirname(fileURLToPath(import.meta.url)), '..')
const FONT_DIR = join(PKG_DIR, 'fonts')
const SWIFT_SRC = join(PKG_DIR, 'native', 'iec-transcribe.swift')
// 本机识别器可能在插件目录（手动 build-native.sh）或数据目录（首次运行自动编译）
function transcribeBin() {
  const cands = [join(PKG_DIR, 'bin', 'iec-transcribe'), join(dataDir(), 'bin', 'iec-transcribe')]
  return cands.find((p) => existsSync(p)) || ''
}
const ASSET_DIR = join(PKG_DIR, 'assets')
const QUESTION_COUNT = 3 // 一场 3 题
const SESSION_CAP = 60 // history 里最多保留多少场

/* ==========================================================================
   静态内容（来自网页版 js/content.js，随包自带，不联网）
   ========================================================================== */

const ROLES = [
  { id: 'frontend', zh: '前端', en: 'Frontend Engineer' },
  { id: 'backend', zh: '后端', en: 'Backend Engineer' },
  { id: 'fullstack', zh: '全栈', en: 'Full-Stack Engineer' },
  { id: 'ai', zh: 'AI 工程', en: 'AI / ML Engineer' },
  { id: 'data', zh: '数据', en: 'Data Engineer' }
]

const LEVELS = [
  { id: 'junior', zh: '初级', en: 'junior' },
  { id: 'mid', zh: '中级', en: 'mid-level' },
  { id: 'senior', zh: '高级', en: 'senior' }
]

const TYPE_LABEL = {
  intro: '自我介绍',
  technical: '技术问答',
  system_design: '系统设计',
  behavioral: '行为面试 · STAR'
}

const ROLE_BY_ID = ROLES.reduce((m, r) => ((m[r.id] = r), m), {})
const LEVEL_BY_ID = LEVELS.reduce((m, l) => ((m[l.id] = l), m), {})

// 识别器的上下文字词：让本地模型更可能听对技术词
const HINT_WORDS = [
  'cache', 'Redis', 'Kubernetes', 'Kafka', 'PostgreSQL', 'MySQL', 'Docker', 'gRPC',
  'latency', 'throughput', 'idempotent', 'rollback', 'deployment', 'monitoring',
  'microservices', 'replication', 'sharding', 'migration', 'regression', 'observability'
]

const ROLE_BANK = {
  frontend: {
    junior: [
      'What is the difference between let, const and var in JavaScript?',
      'How do you make a page look right on a phone screen? What CSS do you use?',
      'Can you explain what the DOM is, and how you change it from JavaScript?'
    ],
    mid: [
      'How does the event loop work in JavaScript, and why does it matter in a real application?',
      'When would you choose React over plain DOM APIs, and what does React cost you?',
      'A page takes four seconds to load. Walk me through how you would make it faster.'
    ],
    senior: [
      'How would you structure the frontend of a dashboard that a hundred engineers contribute to?',
      'How do you decide what to render on the server and what to render in the browser?',
      'Tell me about a rendering or state management decision you made that you would now reverse.'
    ]
  },
  backend: {
    junior: [
      'What happens on the server between receiving a request and sending a response?',
      'How does a database index help you, and when does it not help?',
      'How do you handle errors in an API so the client knows what went wrong?'
    ],
    mid: [
      'How would you keep two services consistent when one of them is down for a few seconds?',
      'How do you find and fix a slow query in production?',
      'How would you design a payment endpoint that is safe to retry?'
    ],
    senior: [
      'You need to break a monolith into services. What do you split first, and how do you keep the data consistent?',
      'How would you design a rate limiter for a public API with ten thousand clients?',
      'How do you decide between strong and eventual consistency for a given feature?'
    ]
  },
  fullstack: {
    junior: [
      'What is the difference between client-side rendering and server-side rendering, in your own words?',
      'Walk me through what happens between a form submit in the browser and a row in the database.',
      'How do you handle user login in a simple web application?'
    ],
    mid: [
      'How do you split work between frontend and backend so the two sides do not block each other?',
      'One feature is slow end to end. How do you find out which half is at fault?',
      'How would you design the API for a notification feature that has to reach web and mobile?'
    ],
    senior: [
      'How would you design a multi-tenant SaaS product if you had one quarter and four engineers?',
      'How do you keep a large codebase safe to change while the team keeps growing?',
      'How do you decide whether a new feature belongs in the client, the server, or a background job?'
    ]
  },
  ai: {
    junior: [
      'What is the difference between fine-tuning a model and prompting a model?',
      'How do you judge whether a model answer is good?',
      'What is a token, and why does the context window matter?'
    ],
    mid: [
      'How would you build retrieval-augmented question answering over internal documents?',
      'A model looks accurate offline but does badly in production. How do you debug that?',
      'How do you control cost and latency for an LLM feature at scale?'
    ],
    senior: [
      'How would you evaluate an LLM feature well enough to ship it to a million users?',
      'How do you choose between RAG, fine-tuning, and a bigger model for a given problem?',
      'How do you keep prompts, data and evaluation in sync as all three keep changing?'
    ]
  },
  data: {
    junior: [
      'How would you explain the difference between a data lake and a data warehouse?',
      'What do you check before you trust a table someone handed you?',
      'How do you write a SQL query for the second highest salary in a table?'
    ],
    mid: [
      'How would you design a pipeline for events that arrive late and out of order?',
      'How do you keep a daily report trustworthy when the source schema keeps changing?',
      'A dashboard number disagrees with the finance team. How do you investigate?'
    ],
    senior: [
      'How would you design a company-wide metrics layer and the pipeline behind it?',
      'How do you decide between streaming and batch for a given dataset?',
      'How do you stop data quality from degrading as more teams write to the warehouse?'
    ]
  }
}

const INTRO_POOL = [
  'Let us start with an easy one: introduce yourself, and tell me what you are working on right now.',
  'Give me your two-minute introduction: your background, your current work, and why this role.',
  'Walk me through the last two years. What did you build, and what changed in how you work?'
]

const BEHAVIORAL_POOL = [
  'Tell me about a time you had to disagree with a technical decision. How did it end?',
  'Describe a project that slipped or failed. What was your part in it?',
  'Tell me about a time you had to learn something quickly to finish a task.',
  'Tell me about a time you got tough feedback on your work. What did you do with it?',
  'Describe a time you had to explain a technical trade-off to someone non-technical.',
  'Tell me about a time you took ownership of something nobody assigned to you.'
]

const SYS_POOL = {
  junior: [
    'Design a simple to-do app used by a few thousand people. What are the main parts?',
    'Design a file upload feature for a web app. What goes wrong when the file is large?',
    'Design a like counter for a blog. Where does the number live, and when does it update?'
  ],
  mid: [
    'Design a notification service that sends both email and push. Where does it break?',
    'Design a URL shortener that has to survive a million redirects a day. What are the parts?',
    'Design a feature that lets users search their own uploaded documents. Where does it get slow?'
  ],
  senior: [
    'Design a read-heavy service that handles ten thousand requests per second under a hundred milliseconds.',
    'Design a multi-region checkout flow. What do you keep strongly consistent, and what can drift?',
    'Design a data export pipeline for customers with millions of rows. Where are the failure modes?'
  ]
}

const FILLER_POOL = [
  'How do you tell whether a bug is yours or a bug in a library you depend on?',
  'What does a good code review look like to you?',
  'How do you decide what to test and what to leave untested?',
  'How do you keep up with new technology without burning out?'
]

const PHRASES = [
  { en: 'Let me walk you through it.', zh: '我带你过一遍。', why: '讲解设计或流程时的开场句，比 "I will explain" 自然。' },
  { en: 'The trade-off here is consistency over latency.', zh: '这里的取舍是优先一致性、牺牲延迟。', why: '系统设计题几乎必用，一句话展示判断力。' },
  { en: 'I would start by X, and then move on to Y.', zh: '我会先做 X，然后再做 Y。', why: '结构化回答的骨架，避免答案散掉。' },
  { en: 'Off the top of my head it is X, but let me think it through.', zh: '我一下想到的是 X，让我想想。', why: '需要思考时间时最体面的说法。' },
  { en: 'I am not sure about that one, but here is how I would find out.', zh: '这个我不确定，但我会这样去查。', why: '不会答时的正确姿势：给方法而不是硬编。' },
  { en: 'To give you a concrete example, ...', zh: '举个具体例子……', why: '把空泛的行为面试答案落到 STAR 上。' },
  { en: 'The thing I would watch out for is ...', zh: '我会重点留意的是……', why: '主动指出风险，显得有 owner 意识。' },
  { en: 'We shipped it behind a feature flag and rolled it out to five percent first.', zh: '我们用功能开关上线，先放 5% 流量。', why: '工程化表达，比 "we tested it" 有分量。' },
  { en: 'In hindsight, I would have raised it earlier.', zh: '事后看，我会更早提出来。', why: '反思题加分句，展示自我修正。' },
  { en: 'Could you say a bit more about the scale you have in mind?', zh: '能再说明一下你设想的规模吗？', why: '主动澄清需求，面试里是加分行为。' }
]

// 出现这些薄弱点时优先推荐的表达（报告页用）
const PHRASE_HINT = {
  时态: ['In hindsight, I would have raised it earlier.', 'We shipped it behind a feature flag and rolled it out to five percent first.'],
  单复数: ['Let me walk you through it.', 'To give you a concrete example, ...'],
  主谓一致: ['The trade-off here is consistency over latency.', 'The thing I would watch out for is ...'],
  冠词: ['To give you a concrete example, ...', 'Let me walk you through it.'],
  介词: ['The thing I would watch out for is ...', 'I would start by X, and then move on to Y.'],
  用词: ['Off the top of my head it is X, but let me think it through.', 'The trade-off here is consistency over latency.'],
  中式英语: ['Let me walk you through it.', 'Off the top of my head it is X, but let me think it through.'],
  句子结构: ['I would start by X, and then move on to Y.', 'Let me walk you through it.']
}

/* ==========================================================================
   数据目录与历史
   ========================================================================== */

function dataDir() {
  return process.env.IEC_DATA_DIR || join(homedir(), '.dsh-interview-coach')
}
function historyPath() {
  return join(dataDir(), 'history.json')
}

function emptyHistory() {
  return { version: 1, sessions: [], errors: [] }
}

function loadHistory() {
  try {
    const raw = readFileSync(historyPath(), 'utf8')
    const parsed = JSON.parse(raw)
    if (!parsed || typeof parsed !== 'object') return emptyHistory()
    return {
      version: 1,
      sessions: Array.isArray(parsed.sessions) ? parsed.sessions : [],
      errors: Array.isArray(parsed.errors) ? parsed.errors : []
    }
  } catch {
    return emptyHistory()
  }
}

function saveHistory(h) {
  mkdirSync(dataDir(), { recursive: true })
  writeFileSync(historyPath(), JSON.stringify(h, null, 2), 'utf8')
}

// 薄弱点排行：[{tag, count, lastAt}]
function weakPoints(h, limit) {
  const list = (h.errors || [])
    .filter((e) => e && e.tag && e.count > 0)
    .map((e) => ({ tag: String(e.tag), count: Number(e.count) || 0, lastAt: e.lastAt || '', sample: e.sample || '' }))
    .sort((a, b) => b.count - a.count || a.tag.localeCompare(b.tag))
  return list.slice(0, limit || 8)
}

// items: [{tag, sample}] —— 每条错误既累计次数，也留一句最近的「原句 → 改正」当证据
function bumpErrors(h, items, at) {
  const byTag = new Map(
    (h.errors || []).map((e) => [String(e.tag), { tag: String(e.tag), count: Number(e.count) || 0, lastAt: e.lastAt || '', sample: e.sample || '' }])
  )
  for (const item of items) {
    const t = String((item && item.tag) || '').trim()
    if (!t) continue
    const cur = byTag.get(t) || { tag: t, count: 0, lastAt: '', sample: '' }
    cur.count += 1
    cur.lastAt = at
    if (item.sample) cur.sample = String(item.sample).slice(0, 240)
    byTag.set(t, cur)
  }
  h.errors = [...byTag.values()].sort((a, b) => b.count - a.count)
}

function avgOf(list) {
  const nums = list.filter((n) => typeof n === 'number' && isFinite(n))
  if (!nums.length) return 0
  return Math.round((nums.reduce((a, b) => a + b, 0) / nums.length) * 10) / 10
}

function progressSummary(h) {
  const sessions = h.sessions || []
  const totals = sessions.map((s) => Number(s.total)).filter((n) => isFinite(n) && n > 0)
  const recent = totals.slice(0, 3)
  const older = totals.slice(3, 6)
  return {
    sessions: sessions.length,
    questions: sessions.reduce((n, s) => n + (Array.isArray(s.questions) ? s.questions.length : 0), 0),
    avg: avgOf(totals),
    recentAvg: avgOf(recent),
    trendDelta: recent.length && older.length ? Math.round((avgOf(recent) - avgOf(older)) * 10) / 10 : 0,
    lastAt: sessions[0] ? sessions[0].endedAt || sessions[0].startedAt || '' : '',
    lastTotal: totals.length ? totals[0] : 0,
    weakPoints: weakPoints(h, 8)
  }
}

/* ==========================================================================
   模型调用
   ========================================================================== */

const COACH_SYSTEM = [
  'You are a senior engineer at a global tech company who also coaches Chinese software engineers for English interviews.',
  'You are strict about English accuracy and honest about scoring, but your tone is warm and practical.',
  'Every reply MUST be a single valid JSON object and nothing else: no markdown, no code fences, no commentary.'
].join(' ')

const REASONING_HEADROOM = 4000

function localTime(iso) {
  const d = new Date(iso)
  if (isNaN(d)) return String(iso || '')
  const pad = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`
}

async function llmOnce(ctx, sel, prompt, maxTokens) {
  let text = ''
  const kinds = {}
  let finish = null
  const stream = ctx.llm.stream({
    provider: sel.provider,
    model: sel.model,
    // 推理模型会先花 token 想，再输出正文：给推理留足余量，否则正文还没开始就到上限
    maxTokens: (maxTokens || 900) + REASONING_HEADROOM,
    messages: [{ role: 'user', content: [{ type: 'text', text: prompt }] }],
    system: COACH_SYSTEM
  })
  for await (const chunk of stream) {
    if (!chunk) continue
    kinds[chunk.type] = (kinds[chunk.type] || 0) + 1
    if (chunk.type === 'text-delta') text += chunk.delta ?? chunk.text ?? ''
    else if (chunk.type === 'text' && typeof chunk.text === 'string') text += chunk.text
    else if (chunk.type === 'error') finish = 'error: ' + String(chunk.error?.message || chunk.error || '')
    else if (chunk.type === 'finish' || chunk.type === 'done') finish = chunk.finishReason || chunk.reason || finish
  }
  return { text, kinds, finish }
}

async function llmText(ctx, prompt, maxTokens) {
  const sel = ctx.agentDefaultModel.currentSelection()
  if (!sel || !sel.provider || !sel.model) throw new Error('没有可用的默认模型，先在龙虾里选一个模型。')
  let last = null
  // 空回复（推理把额度用完）时自动重试，并放宽 token 上限
  for (let attempt = 0; attempt < 2; attempt++) {
    const r = await llmOnce(ctx, sel, prompt, Math.round((maxTokens || 900) * (attempt ? 1.6 : 1)))
    if (r.text.trim()) {
      // 所有调用方都要 JSON：解析不了（截断 / 夹杂说明）就再要一次
      try { parseJSON(r.text); return { text: r.text, model: `${sel.provider}/${sel.model}` } } catch {}
      r.kinds = { ...r.kinds, badJson: r.text.length, head: r.text.slice(0, 80), tail: r.text.slice(-80) }
    }
    last = r
    try { ctx.logger?.('interview-coach')?.warn?.('empty llm reply', JSON.stringify(r.kinds), r.finish) } catch {}
    try { (await import('node:fs')).appendFileSync((await import('node:path')).join((await import('node:os')).tmpdir(), 'interview-coach-llm.log'), JSON.stringify({ t: new Date().toISOString(), attempt, kinds: r.kinds, finish: r.finish }) + '\n') } catch {}
  }
  throw new Error('模型这次没给出可用的结果，稍后再按一次。')
}

function parseJSON(raw) {
  if (typeof raw !== 'string') return raw || {}
  let text = raw.trim()
  const fence = text.match(/```(?:json)?\s*([\s\S]*?)```/i)
  if (fence) text = fence[1].trim()
  try {
    return JSON.parse(text)
  } catch {}
  const start = text.indexOf('{')
  const end = text.lastIndexOf('}')
  if (start > -1 && end > start) {
    try {
      return JSON.parse(text.slice(start, end + 1))
    } catch {}
  }
  throw new Error('模型输出无法解析成 JSON，重试一次通常就好了。')
}

function clamp(n, min, max) {
  const v = Math.round(Number(n))
  if (!isFinite(v)) return 0
  return Math.min(max, Math.max(min, v))
}

function asArray(v) {
  return Array.isArray(v) ? v : []
}

const fingerprint = (t) => String(t || '').toLowerCase().replace(/[^a-z0-9\u4e00-\u9fa5]+/g, '')

/* ==========================================================================
   提示词
   ========================================================================== */

function roleEn(id) {
  return (ROLE_BY_ID[id] || ROLE_BY_ID.backend).en
}
function levelEn(id) {
  return (LEVEL_BY_ID[id] || LEVEL_BY_ID.mid).en
}

function weakLine(weak) {
  if (!weak || !weak.length) return 'The candidate has no recorded history yet.'
  return 'Recurring error tags from previous sessions (tag × times): ' + weak.slice(0, 6).map((w) => `${w.tag}×${w.count}`).join(', ') + '.'
}

function planPrompt({ role, level, count, weak }) {
  return [
    'Design a mock interview question set in English for a Chinese candidate.',
    `Role: ${roleEn(role)}. Level: ${levelEn(level)}. Total questions: ${count}.`,
    weakLine(weak),
    'Rules:',
    '- Question 1 must be type "intro" (self-introduction).',
    '- Mix types: "technical", "system_design" (skip system_design for junior level), "behavioral" (STAR).',
    '- Each question is what the interviewer says out loud: one or two sentences, max 30 words, a single question, no bullet points, no numbering, no Chinese.',
    '- Questions must be specific to the role and level, and must be answerable in 60-120 seconds of speech.',
    '- Avoid repeating the same topic.',
    '- Prefer question types that will expose the recurring error tags above (for example a past-experience question if tense is the weak point).',
    'Return JSON: {"questions":[{"type":"intro|technical|system_design|behavioral","question":"...","focus":"不超过 10 个汉字，说明这道题考什么"}]}'
  ].join('\n')
}

function evaluatePrompt({ role, level, type, question, followup, followupAnswer, answer, weak }) {
  const parts = [
    'Evaluate a spoken English answer from a Chinese engineer in a mock interview.',
    `Role: ${roleEn(role)}. Level: ${levelEn(level)}. Question type: ${TYPE_LABEL[type] || '技术问答'}.`,
    'Interviewer question: ' + question
  ]
  if (followup) {
    parts.push('Interviewer follow-up: ' + followup)
    parts.push('Candidate answer to the follow-up: ' + followupAnswer)
  }
  parts.push('Candidate answer: ' + answer)
  parts.push(weakLine(weak))
  parts.push(
    [
      'Rules:',
      '- The answer was produced by speech recognition. It may mishear technical words (cache -> cash, Redis -> Rediz, latency -> latency is fine).',
      '  Silently restore obvious homophones to the real technical term BEFORE judging grammar, and never report such a mishearing as a candidate error.',
      '- Scores are integers 1-10. Be honest: a C1-level answer is 8, a barely-communicative answer is 3.',
      '  fluency = flow, hesitation and sentence length under pressure.',
      '  expression = word choice, naturalness, how native it sounds.',
      '  technical = how much real technical substance the answer carries (0 if the question is purely behavioural).',
      '  star = only for behavioural questions: how well Situation / Task / Action / Result are covered, 1-10 (0 if the question is not behavioural).',
      '- grammar: up to 5 REAL errors copied verbatim from the candidate answer as "original" (keep their exact wording), with a natural "correction".',
      '  "tag" is a short Chinese category, choose from: 时态, 主谓一致, 冠词, 介词, 单复数, 词性, 用词, 句子结构, 中式英语. "note" is one short Chinese sentence (max 20 chars) explaining the rule.',
      '- If the answer has no real grammar errors, return an empty grammar array. Never invent errors.',
      '- Never return a grammar item whose "correction" is the same as "original" (ignoring case and punctuation). If the only issue is punctuation or capitalisation, skip it.',
      '- upgrades: 2-3 more idiomatic rewrites of things the candidate actually said, i.e. Chinese-learner phrasing -> how a native engineer would say it. Keep "from" short and near-verbatim.',
      '- rewrite: THE MOST IMPORTANT FIELD. Rewrite the candidate answer the way a native senior engineer would say the same thing out loud.',
      '  Keep every fact, number, company detail and experience identical; change only the expression. One entry per sentence of the candidate answer, in the original order, and "original" must be that sentence copied verbatim from the candidate answer.',
      '  If the candidate said almost nothing, still produce one entry that turns what they said into a full native sentence.',
      '- asr_fixes: every technical word you had to restore from a speech-recognition mishearing, as {"heard":"cash","meant":"cache"}. Empty array if none. Only real mishearings of technical terms.',
      '- coverage: 3-5 key points a strong answer covers, written in Chinese, with "hit" true/false for this answer.',
      '- summary: 2-3 Chinese sentences. Point at what worked, what cost points, and one concrete fix. No empty praise.',
      '- reference: a natural spoken model answer in English, 80-140 words, first person, same role and level, answering the question directly. No markdown.',
      'Return JSON: {"fluency":0,"expression":0,"technical":0,"star":0,"grammar":[{"original":"","correction":"","tag":"","note":""}],"upgrades":[{"from":"","to":""}],"coverage":[{"point":"","hit":true}],"rewrite":[{"original":"","native":""}],"asr_fixes":[{"heard":"","meant":""}],"summary":"","reference":""}'
    ]
  )
  return parts.join('\n')
}

function followupPrompt({ role, level, question, answer }) {
  return [
    'The candidate answered an English interview question but left out something important.',
    `Role: ${roleEn(role)} (${levelEn(level)}).`,
    'Question: ' + question,
    'Candidate answer (speech-to-text, may contain misheard tech words): ' + answer,
    'The transcript comes from on-device speech recognition, so homophones of tech terms can appear (e.g. "cash" for cache, "Rediz" for Redis). Silently use the correct technical word in your question; never repeat the misheard form.',
    'Write ONE natural, friendly follow-up question that pushes for the concrete detail, the example, or the reasoning that is missing. Max 25 words. Spoken interviewer tone. No Chinese.',
    'Return JSON: {"followup":"..."}'
  ].join('\n')
}

function reportPhrasesPrompt({ role, level, errors, samples }) {
  return [
    'A Chinese engineer just finished a mock English interview.',
    `Role: ${roleEn(role)}, level ${levelEn(level)}.`,
    'Their most frequent error tags: ' + (errors.length ? errors.map((e) => `${e.tag}×${e.count}`).join(', ') : 'none recorded') + '.',
    'Some of their sentences: ' + (samples.slice(0, 4).join(' | ') || '(none)'),
    'These sentences come from on-device speech recognition: misheard tech words ("cash" for cache, "Rediz" for Redis, "2nd" for second, "go" for Go) are recognition artifacts, not the speaker\'s mistakes. Never mention them as errors; only explain real grammar and wording issues.',
    'Write 5 English expressions this specific person should memorise before the next interview.',
    'Each one must be a full sentence they can actually say in a technical interview, must help with their weak points, and must be different from each other.',
    'Return JSON: {"phrases":[{"en":"...","zh":"中文意思","why":"一句中文说明为什么该背"}]}'
  ].join('\n')
}

/* ==========================================================================
   归一化（模型输出 → 页面可渲染的结构）
   ========================================================================== */

function normalizePlan(data, count) {
  const list = asArray(data && data.questions && data.questions.length ? data.questions : data)
  const out = []
  list.forEach((q) => {
    const text = typeof q === 'string' ? q : q && (q.question || q.q || q.text)
    if (!text) return
    const question = String(text).trim()
    if (question.length < 12) return
    out.push({
      type: cleanType(q && q.type),
      question,
      focus: q && (q.focus || q.why) ? String(q.focus || q.why).trim() : ''
    })
  })
  if (!out.length) throw new Error('模型没有返回可用题目。')
  return out.slice(0, count)
}

function cleanType(t) {
  const v = String(t || '').toLowerCase()
  if (v.indexOf('system') > -1 || v.indexOf('design') > -1) return 'system_design'
  if (v.indexOf('behav') > -1 || v.indexOf('star') > -1 || v.indexOf('situat') > -1) return 'behavioral'
  if (v.indexOf('intro') > -1 || v.indexOf('self') > -1) return 'intro'
  return 'technical'
}

// 把一段答案按句切开（保留句子原文），供「母语重放」逐句对照用
function splitSentences(text) {
  const raw = String(text || '').replace(/\s+/g, ' ').trim()
  if (!raw) return []
  const parts = raw.match(/[^.!?]+[.!?]*/g) || [raw]
  return parts.map((s) => s.trim()).filter((s) => s.length > 0)
}

function normalizeRewrite(data, answer) {
  const list = asArray(data).map((r) => {
    if (!r) return null
    if (typeof r === 'string') return { original: '', native: r.trim() }
    const native = r.native || r.to || r.rewritten || r.better || ''
    if (!native) return null
    return { original: String(r.original || r.from || '').trim(), native: String(native).trim() }
  }).filter(Boolean)

  const sentences = splitSentences(answer)
  // 模型没给 original / 句数对不上时，用答案自己的句子补齐，保证逐词对照始终成立
  const out = list.map((r, i) => ({
    original: r.original || sentences[i] || (i === 0 ? String(answer || '').trim() : ''),
    native: r.native
  }))
  if (!out.length) return []
  return out.filter((r) => r.native)
}

function normalizeFeedback(data, answer) {
  const d = data || {}

  const grammar = asArray(d.grammar || d.grammar_issues).map((g) => {
    if (!g) return null
    const original = g.original || g.from || g.sentence || ''
    const correction = g.correction || g.to || g.fixed || ''
    if (!original || !correction) return null
    return {
      original: String(original).trim(),
      correction: String(correction).trim(),
      tag: String(g.tag || g.type || g.category || '表达').trim(),
      note: String(g.note || g.explain || g.reason || '').trim()
    }
  }).filter(Boolean)

  const upgrades = asArray(d.upgrades || d.better || d.polish).map((u) => {
    if (!u) return null
    if (typeof u === 'string') return { from: '', to: u.trim() }
    const to = u.to || u.better || u.native || ''
    if (!to) return null
    return { from: String(u.from || u.original || '').trim(), to: String(to).trim() }
  }).filter(Boolean)

  const coverage = asArray(d.coverage || d.points).map((c) => {
    if (!c) return null
    if (typeof c === 'string') return { point: c.trim(), hit: true }
    const point = c.point || c.item || c.name || ''
    if (!point) return null
    return { point: String(point).trim(), hit: !!c.hit }
  }).filter(Boolean)

  // 去掉没改动的语法条目、重复条目、无效改写
  const seenGrammar = new Set()
  const seenCoverage = new Set()

  const cleanGrammar = grammar.filter((g) => {
    const a = fingerprint(g.original)
    const b = fingerprint(g.correction)
    if (!a || !b || a === b) return false
    if (seenGrammar.has(a)) return false
    seenGrammar.add(a)
    return true
  }).slice(0, 6)

  return {
    fluency: clamp(d.fluency, 1, 10),
    expression: clamp(d.expression, 1, 10),
    technical: clamp(d.technical ?? 0, 0, 10),
    star: clamp(d.star ?? 0, 0, 10),
    grammar: cleanGrammar,
    upgrades: upgrades.filter((u) => !u.from || fingerprint(u.from) !== fingerprint(u.to)).slice(0, 4),
    coverage: coverage.filter((c) => {
      const k = fingerprint(c.point)
      if (seenCoverage.has(k)) return false
      seenCoverage.add(k)
      return true
    }).slice(0, 6),
    rewrite: normalizeRewrite(d.rewrite, answer),
    asrFixes: asArray(d.asr_fixes || d.asrFixes).map((f) => {
      if (!f || !f.heard || !f.meant) return null
      const heard = String(f.heard).trim()
      const meant = String(f.meant).trim()
      if (!heard || !meant || fingerprint(heard) === fingerprint(meant)) return null
      return { heard, meant }
    }).filter(Boolean).slice(0, 6),
    summary: String(d.summary || d.comment || '').trim(),
    reference: String(d.reference || d.reference_answer || d.model_answer || '').trim()
  }
}

/* ==========================================================================
   离线兜底：模型不可用时也要能面试
   ========================================================================== */

function normalizeRole(id) {
  return ROLE_BY_ID[id] ? id : 'backend'
}
function normalizeLevel(id) {
  return LEVEL_BY_ID[id] ? id : 'mid'
}

function typeSequence(count, level) {
  const base = level === 'junior'
    ? ['intro', 'technical', 'behavioral']
    : ['intro', 'technical', 'behavioral']
  const seq = base.slice(0, count)
  while (seq.length < count) seq.push(level === 'junior' ? 'technical' : 'behavioral')
  return seq
}

function offlinePlan(role, level, count) {
  const tech = (ROLE_BANK[role] || ROLE_BANK.backend)[level] || ROLE_BANK.backend.mid
  const seq = typeSequence(count, level)
  let ti = 0
  return seq.map((type, i) => {
    let q = ''
    if (type === 'intro') q = INTRO_POOL[i % INTRO_POOL.length]
    else if (type === 'behavioral') q = BEHAVIORAL_POOL[i % BEHAVIORAL_POOL.length]
    else q = ti < tech.length ? tech[ti++] : FILLER_POOL[ti++ % FILLER_POOL.length]
    return { type, question: q, focus: TYPE_LABEL[type] || '' }
  })
}

/* ==========================================================================
   本地语音识别（bin/iec-transcribe）
   ========================================================================== */

let sttCache = { at: 0, value: null }
let buildPromise = null
let buildFailed = false

// 从 GitHub 或包名安装时没有 bin/：在 macOS 上首次用到时后台编译一次。
// 先用 xcode-select -p 确认装了命令行工具，避免 swiftc 弹系统安装框。
function buildTranscriber() {
  if (buildPromise) return buildPromise
  buildPromise = new Promise((resolve) => {
    if (process.platform !== 'darwin' || !existsSync(SWIFT_SRC)) { buildFailed = true; resolve(false); return }
    execFile('xcode-select', ['-p'], { timeout: 5000 }, (e) => {
      if (e) { buildFailed = true; resolve(false); return }
      const dirs = [join(PKG_DIR, 'bin'), join(dataDir(), 'bin')]
      const attempt = (i) => {
        if (i >= dirs.length) { buildFailed = true; resolve(false); return }
        try { mkdirSync(dirs[i], { recursive: true }) } catch { attempt(i + 1); return }
        const out = join(dirs[i], 'iec-transcribe')
        execFile('swiftc', ['-O', '-parse-as-library', '-o', out, SWIFT_SRC], { timeout: 300_000 }, (err) => {
          if (err || !existsSync(out)) { attempt(i + 1); return }
          try { chmodSync(out, 0o755) } catch {}
          sttCache = { at: 0, value: null }
          resolve(true)
        })
      }
      attempt(0)
    })
  })
  return buildPromise
}

function probeTranscriber() {
  return new Promise((resolve) => {
    const bin = transcribeBin()
    if (!bin) {
      if (process.platform === 'darwin' && !buildFailed) {
        buildTranscriber()
        resolve({ available: false, building: true, reason: '正在首次编译本机识别（约 1 分钟），可以先打字或导入录音' })
        return
      }
      resolve({ available: false, reason: '没有编译本地识别（需要 macOS 26 和 Xcode Command Line Tools），可以打字、导入录音或接云识别' })
      return
    }
    // 开发开关：建了 ~/.dsh-interview-coach/no-local 就当作这台机器没有本机识别（演示不支持的机器）
    if (existsSync(join(dataDir(), 'no-local'))) {
      resolve({ available: false, reason: '这台机器的系统低于 macOS 26' })
      return
    }
    if (process.platform !== 'darwin') {
      resolve({ available: false, reason: '本地识别只在 macOS 26 上可用，这里只能打字作答' })
      return
    }
    // 无参数运行会打印 usage 并以 2 退出：能跑起来就说明系统支持 SpeechTranscriber
    execFile(bin, [], { timeout: 6000 }, (err, stdout) => {
      if (String(stdout || '').indexOf('usage') > -1) {
        resolve({ available: true, reason: '' })
        return
      }
      const detail = err && err.message ? String(err.message).slice(0, 120) : '本地识别器没有正常启动'
      resolve({ available: false, reason: detail + '，可以打字或导入录音' })
    })
  })
}

async function sttStatus() {
  const now = Date.now()
  if (sttCache.value && now - sttCache.at < 60_000) return sttCache.value
  const value = await probeTranscriber()
  sttCache = { at: now, value }
  return value
}

function transcribeWav(b64) {
  return new Promise((resolve, reject) => {
    let dir = ''
    try {
      dir = mkdtempSync(join(tmpdir(), 'iec-'))
      const wavPath = join(dir, 'answer.wav')
      writeFileSync(wavPath, Buffer.from(String(b64 || ''), 'base64'))
      execFile(transcribeBin(), [wavPath, ...HINT_WORDS], { timeout: 90_000, maxBuffer: 1 << 24 }, (err, stdout, stderr) => {
        try {
          if (dir) rmSync(dir, { recursive: true, force: true })
        } catch {}
        if (err) {
          reject(new Error('本地识别失败：' + String(stderr || err.message || err).slice(0, 160)))
          return
        }
        let parsed
        try {
          parsed = JSON.parse(String(stdout || '{}'))
        } catch {
          reject(new Error('本地识别输出无法解析'))
          return
        }
        if (parsed.error) {
          reject(new Error('本地识别出错：' + String(parsed.error).slice(0, 160)))
          return
        }
        resolve({ text: String(parsed.text || '').trim(), seconds: Number(parsed.seconds) || 0 })
      })
    } catch (e) {
      try {
        if (dir) rmSync(dir, { recursive: true, force: true })
      } catch {}
      reject(e)
    }
  })
}

/* ==========================================================================
   云端识别：蚂蚁 Ling 开放平台 Ming-3.0-audio-flash（免费）
   key 只存在本机 ~/.dsh-interview-coach/voice.json（0600），不进仓库、不进日志
   ========================================================================== */

const LING_URL = 'https://api.ant-ling.com/v1/chat/completions'
const LING_MODEL = 'Ming-3.0-audio-flash'
const LING_SIGNUP = 'https://chat.ant-ling.com/platform/api'
const LING_TTS_URL = 'https://api.ant-ling.com/v1/audio/speech'
const LING_TTS_MODEL = 'Ming-3.0-tts-0.5B'
const TTS_RATE = 24000
const TTS_VOICES = [
  { id: 'US_Emma', name: 'Emma', tag: '美式 · 女声 · 自然对话' },
  { id: 'UK_George', name: 'George', tag: '英式 · 男声 · 稳重' },
  { id: 'UK_Charlotte', name: 'Charlotte', tag: '英式 · 女声 · 平稳' }
]
const DEMO_TRUTH = 'Last year I design a read-through cache with Redis, so our p99 latency drop from 800 milliseconds to 120. We push every event to Kafka and run the services on Kubernetes.'
const VERBATIM_PROMPT = [
  'You are a verbatim speech-to-text engine for an English interview practice app.',
  'Transcribe exactly what the speaker says, word for word. Keep every grammar mistake, wrong tense, missing plural and filler (um, uh) exactly as spoken - never correct them: the app grades the speaker on these mistakes.',
  'Spell technical terms the way engineers write them (Redis, Kafka, Kubernetes, PostgreSQL, gRPC, p99, cache, idempotent).',
  'Write numbers as digits. Output only the transcript, nothing else. If nothing is said, output NONE.'
].join(' ')

function voicePath() {
  return join(dataDir(), 'voice.json')
}
function loadVoice() {
  try {
    const v = JSON.parse(readFileSync(voicePath(), 'utf8'))
    return {
      engine: ['auto', 'local', 'cloud'].includes(v.engine) ? v.engine : 'auto',
      key: String(v.key || ''),
      tts: v.tts === 'system' ? 'system' : 'cloud',
      ttsVoice: TTS_VOICES.some((x) => x.id === v.ttsVoice) ? v.ttsVoice : 'US_Emma'
    }
  } catch {
    return { engine: 'auto', key: '', tts: 'cloud', ttsVoice: 'US_Emma' }
  }
}
function saveVoice(v) {
  mkdirSync(dataDir(), { recursive: true })
  writeFileSync(voicePath(), JSON.stringify({ engine: v.engine, key: v.key, tts: v.tts || 'cloud', ttsVoice: v.ttsVoice || 'US_Emma' }, null, 2), 'utf8')
  try { chmodSync(voicePath(), 0o600) } catch {}
}
function keyTail(k) {
  return k ? 'sk-…' + k.slice(-4) : ''
}

// macOS 26 = Darwin 25：本机 SpeechTranscriber 从这一版起才有
function macInfo() {
  const darwin = Number(String(release()).split('.')[0]) || 0
  return { mac: process.platform === 'darwin', darwin, macos: darwin >= 20 ? darwin + 1 : 0 }
}

async function cloudTranscribe(b64, key) {
  if (!key) throw new Error('还没配置云识别 key')
  const t0 = Date.now()
  const body = {
    model: LING_MODEL,
    stream: false,
    temperature: 0,
    max_tokens: 900,
    thinking: { type: 'disabled' },
    messages: [
      { role: 'system', content: VERBATIM_PROMPT },
      { role: 'user', content: [
        { type: 'audio_url', audio_url: { url: 'data:audio/wav;base64,' + b64 } },
        { type: 'text', text: 'Transcribe.' }
      ] }
    ]
  }
  const ctl = new AbortController()
  const timer = setTimeout(() => ctl.abort(), 45_000)
  let res
  try {
    res = await fetch(LING_URL, {
      method: 'POST',
      headers: { authorization: 'Bearer ' + key, 'content-type': 'application/json' },
      body: JSON.stringify(body),
      signal: ctl.signal
    })
  } catch (e) {
    throw new Error(e && e.name === 'AbortError' ? '云识别 45 秒没响应' : '连不上 api.ant-ling.com（检查网络或代理）')
  } finally {
    clearTimeout(timer)
  }
  if (res.status === 401 || res.status === 403) throw new Error('key 不对或已失效（401）')
  if (res.status === 429) throw new Error('云识别太频繁了，等几秒再试（429）')
  if (!res.ok) throw new Error('云识别返回 ' + res.status)
  const data = await res.json().catch(() => null)
  try {
    appendFileSync(join(tmpdir(), 'interview-coach-llm.log'), JSON.stringify({ t: new Date().toISOString(), asr: 'cloud', secs: (Date.now() - t0) / 1000, audioKB: Math.round(b64.length * 0.75 / 1024) }) + '\n')
  } catch {}
  let text = String((data && data.choices && data.choices[0] && data.choices[0].message && data.choices[0].message.content) || '').trim()
  if (/^none\.?$/i.test(text)) text = ''
  return { text, seconds: (Date.now() - t0) / 1000 }
}

// 面试官的嗓子：Ling Ming TTS。同一句话只合成一次，缓存在 ~/.dsh-interview-coach/tts/
function pcmToWav(pcm, rate) {
  const h = Buffer.alloc(44)
  h.write('RIFF', 0); h.writeUInt32LE(36 + pcm.length, 4); h.write('WAVE', 8); h.write('fmt ', 12)
  h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20); h.writeUInt16LE(1, 22); h.writeUInt32LE(rate, 24)
  h.writeUInt32LE(rate * 2, 28); h.writeUInt16LE(2, 32); h.writeUInt16LE(16, 34); h.write('data', 36); h.writeUInt32LE(pcm.length, 40)
  return Buffer.concat([h, pcm])
}
const ttsInflight = new Map()
async function cloudSpeak(text, voice, key) {
  if (!key) throw new Error('还没配置 Ling key')
  const id = createHash('sha1').update(LING_TTS_MODEL + '|' + voice + '|' + text).digest('hex').slice(0, 16)
  const dir = join(dataDir(), 'tts')
  const file = join(dir, id + '.wav')
  if (existsSync(file)) return { wav: readFileSync(file), cached: true, seconds: 0, file }
  if (ttsInflight.has(id)) return ttsInflight.get(id)
  const job = (async () => {
    const t0 = Date.now()
    const ctl = new AbortController()
    const timer = setTimeout(() => ctl.abort(), 30_000)
    let res
    try {
      res = await fetch(LING_TTS_URL, {
        method: 'POST',
        headers: { authorization: 'Bearer ' + key, 'content-type': 'application/json' },
        body: JSON.stringify({ model: LING_TTS_MODEL, input: text, voice, response_format: 'pcm', sample_rate: TTS_RATE, stream: true, stream_format: 'sse' }),
        signal: ctl.signal
      })
      if (res.status === 401 || res.status === 403) throw new Error('key 不对或已失效（401）')
      if (res.status === 429) throw new Error('朗读太频繁了（429）')
      if (!res.ok) throw new Error('Ling 朗读返回 ' + res.status)
      const parts = []
      let buf = ''
      const dec = new TextDecoder()
      for await (const chunk of res.body) {
        buf += dec.decode(chunk, { stream: true })
        let nl
        while ((nl = buf.indexOf('\n')) >= 0) {
          const line = buf.slice(0, nl).trim()
          buf = buf.slice(nl + 1)
          if (!line.startsWith('data:')) continue
          let o = null
          try { o = JSON.parse(line.slice(5).trim()) } catch {}
          if (o && typeof o.audio === 'string' && o.audio) parts.push(Buffer.from(o.audio, 'base64'))
        }
      }
      const pcm = Buffer.concat(parts)
      if (!pcm.length) throw new Error('Ling 朗读没返回音频')
      const wav = pcmToWav(pcm, TTS_RATE)
      mkdirSync(dir, { recursive: true })
      writeFileSync(file, wav)
      try {
        appendFileSync(join(tmpdir(), 'interview-coach-llm.log'), JSON.stringify({ t: new Date().toISOString(), tts: voice, secs: (Date.now() - t0) / 1000, file, chars: text.length }) + '\n')
      } catch {}
      return { wav, cached: false, seconds: (Date.now() - t0) / 1000, file }
    } catch (e) {
      if (e && e.name === 'AbortError') throw new Error('Ling 朗读 30 秒没响应')
      throw e
    } finally {
      clearTimeout(timer)
      ttsInflight.delete(id)
    }
  })()
  ttsInflight.set(id, job)
  return job
}

async function localTranscribe(b64) {
  const t0 = Date.now()
  const out = await transcribeWav(b64)
  return { text: out.text, seconds: (Date.now() - t0) / 1000 }
}

// 当前该用哪个引擎：auto = 有 key 用云，否则本机
async function pickEngine() {
  const v = loadVoice()
  const local = await sttStatus()
  if (v.engine === 'local' && local.available) return 'local'
  if (v.engine === 'cloud' && v.key) return 'cloud'
  if (v.key) return 'cloud'
  if (local.available) return 'local'
  return ''
}

async function voiceStatus() {
  const v = loadVoice()
  const local = await sttStatus()
  const engine = await pickEngine()
  return {
    engine, // 'local' | 'cloud' | ''
    pref: v.engine,
    hasKey: !!v.key,
    keyTail: keyTail(v.key),
    local: { available: local.available, reason: local.reason },
    mac: macInfo(),
    cloud: { model: LING_MODEL, signup: LING_SIGNUP, host: 'api.ant-ling.com' },
    tts: { pref: v.tts, voice: v.ttsVoice, cloud: !!v.key && v.tts === 'cloud', model: LING_TTS_MODEL, voices: TTS_VOICES },
    demoTruth: DEMO_TRUTH
  }
}

/* ==========================================================================
   分数
   ========================================================================== */

const WEIGHTS = {
  behavioral: { fluency: 0.3, expression: 0.35, star: 0.35 },
  intro: { fluency: 0.35, expression: 0.45, technical: 0.2 },
  technical: { fluency: 0.3, expression: 0.3, technical: 0.4 },
  system_design: { fluency: 0.3, expression: 0.3, technical: 0.4 }
}

function questionTotal(fb, type) {
  const w = WEIGHTS[type] || WEIGHTS.technical
  let sum = 0
  let weight = 0
  for (const key of Object.keys(w)) {
    const v = Number(fb[key])
    if (!isFinite(v) || v <= 0) continue
    sum += v * w[key]
    weight += w[key]
  }
  if (!weight) {
    const fallback = [fb.fluency, fb.expression].filter((n) => isFinite(n) && n > 0)
    return fallback.length ? Math.round((fallback.reduce((a, b) => a + b, 0) / fallback.length) * 10) / 10 : 0
  }
  return Math.round((sum / weight) * 10) / 10
}

/* ==========================================================================
   rpc
   ========================================================================== */

function humanError(e) {
  const msg = String((e && e.message) || e || '未知错误')
  if (/credit|余额|quota|402/i.test(msg)) return '模型额度不够了：' + msg
  if (/auth|401|key|api key/i.test(msg)) return '模型鉴权失败：' + msg
  if (/timeout|超时/i.test(msg)) return '模型超时了，再试一次：' + msg
  return msg.slice(0, 200)
}

export function apply(ctx) {
  // 从 GitHub 安装时没有预编译的本机识别器：装好就在后台编译，第一次开面试时通常已经就绪
  if (process.platform === 'darwin' && !transcribeBin()) buildTranscriber()
  const rpc = {
    async state() {
      const h = loadHistory()
      const stt = await sttStatus()
      let model = ''
      try {
        const sel = ctx.agentDefaultModel.currentSelection()
        if (sel && sel.provider && sel.model) model = `${sel.provider}/${sel.model}`
      } catch {}
      const last = h.sessions[0]
      const voice = await voiceStatus()
      return {
        model,
        stt,
        voice,
        progress: progressSummary(h),
        defaults: {
          role: last ? normalizeRole(last.role) : 'backend',
          level: last ? normalizeLevel(last.level) : 'mid'
        },
        count: QUESTION_COUNT,
        roles: ROLES,
        levels: LEVELS,
        typeLabel: TYPE_LABEL,
        phrases: PHRASES,
        nextSession: '工作日 08:30',
        dataDir: dataDir()
      }
    },

    async plan(p) {
      const h = loadHistory()
      const role = normalizeRole(p && p.role)
      const level = normalizeLevel(p && p.level)
      const weak = weakPoints(h, 6)
      try {
        const { text, model } = await llmText(ctx, planPrompt({ role, level, count: QUESTION_COUNT, weak }), 1100)
        const questions = normalizePlan(parseJSON(text), QUESTION_COUNT)
        return { questions, source: 'llm', model, weakPoints: weak, role, level, warning: '' }
      } catch (e) {
        return {
          questions: offlinePlan(role, level, QUESTION_COUNT),
          source: 'offline',
          model: '',
          weakPoints: weak,
          role,
          level,
          warning: '出题时模型没有响应，先用手里的题库顶上：' + humanError(e)
        }
      }
    },

    async evaluate(p) {
      const answer = String((p && p.answer) || '').trim()
      if (answer.length < 2) throw new Error('答案还是空的：先说点什么，或者直接打字。')
      const h = loadHistory()
      const role = normalizeRole(p && p.role)
      const level = normalizeLevel(p && p.level)
      const type = cleanType(p && p.type)
      const question = String((p && p.question) || '')
      const followup = String((p && p.followup) || '')
      const followupAnswer = String((p && p.followupAnswer) || '')
      const weak = weakPoints(h, 6)

      const { text, model } = await llmText(
        ctx,
        evaluatePrompt({ role, level, type, question, followup, followupAnswer, answer, weak }),
        2200
      )
      const fb = normalizeFeedback(parseJSON(text), answer)
      fb.total = questionTotal(fb, type)
      fb.type = type
      fb.model = model
      // 模型没给 rewrite 时兜底：至少把答案原句配上 reference 的对应句，页面仍能逐词对照
      if (!fb.rewrite.length) {
        fb.rewrite = splitSentences(answer).map((s, i) => ({ original: s, native: i === 0 && fb.reference ? fb.reference : s }))
      }
      return fb
    },

    async followup(p) {
      const answer = String((p && p.answer) || '').trim()
      const question = String((p && p.question) || '')
      if (!answer || !question) throw new Error('缺少题目或答案，没法追问。')
      const { text } = await llmText(
        ctx,
        followupPrompt({
          role: normalizeRole(p && p.role),
          level: normalizeLevel(p && p.level),
          question,
          answer
        }),
        300
      )
      const data = parseJSON(text)
      const followup = String((data && (data.followup || data.question || data.text)) || '').trim()
      if (!followup) throw new Error('追问内容为空。')
      return { followup }
    },

    async report(p) {
      const h = loadHistory()
      const role = normalizeRole(p && p.role)
      const level = normalizeLevel(p && p.level)
      const questions = asArray(p && p.questions).map((q) => ({
        type: cleanType(q && q.type),
        question: String((q && q.question) || ''),
        answer: String((q && q.answer) || ''),
        followup: String((q && q.followup) || ''),
        scores: q && q.scores && typeof q.scores === 'object' ? q.scores : {},
        total: Number(q && q.total) || 0,
        grammarTags: asArray(q && q.grammarTags).map(String)
      }))

      const endedAt = new Date().toISOString()
      const totals = questions.map((q) => q.total).filter((n) => n > 0)
      const sessionTotal = totals.length ? Math.round((totals.reduce((a, b) => a + b, 0) / totals.length) * 10) / 10 : 0

      // 这一场最常犯的 3 类错误
      const tagCount = new Map()
      for (const q of questions) {
        for (const t of q.grammarTags) {
          const tag = String(t || '').trim()
          if (!tag) continue
          tagCount.set(tag, (tagCount.get(tag) || 0) + 1)
        }
      }
      const topErrors = [...tagCount.entries()]
        .map(([tag, count]) => ({ tag, count }))
        .sort((a, b) => b.count - a.count)
        .slice(0, 3)

      // 薄弱点证据（原句 → 改正）也按 tag 归集
      const samples = new Map()
      for (const q of asArray(p && p.questions)) {
        for (const g of asArray(q && q.grammar)) {
          if (!g || !g.tag) continue
          if (!samples.has(String(g.tag))) samples.set(String(g.tag), `${g.original} → ${g.correction}`)
        }
      }

      // 5 个该背下来的表达：模型按这场错误定制，失败就用包里的短语池
      let phrases = []
      let phrasesSource = 'llm'
      try {
        const { text } = await llmText(
          ctx,
          reportPhrasesPrompt({
            role,
            level,
            errors: weakPoints(h, 4),
            samples: questions.map((q) => q.answer).filter(Boolean)
          }),
          700
        )
        const data = parseJSON(text)
        phrases = asArray(data && data.phrases).map((x) => {
          if (!x) return null
          if (typeof x === 'string') return { en: x.trim(), zh: '', why: '' }
          const en = String(x.en || x.expression || x.text || '').trim()
          if (!en) return null
          return { en, zh: String(x.zh || x.cn || '').trim(), why: String(x.why || x.note || '').trim() }
        }).filter(Boolean).slice(0, 5)
        if (!phrases.length) throw new Error('empty')
      } catch {
        phrasesSource = 'local'
        const biased = [...new Set(topErrors.flatMap((e) => PHRASE_HINT[e.tag] || []))]
        const byEn = new Map(PHRASES.map((p) => [p.en, p]))
        phrases = biased.map((en) => byEn.get(en)).filter(Boolean)
        for (const p of PHRASES) {
          if (phrases.length >= 5) break
          if (!phrases.some((x) => x.en === p.en)) phrases.push(p)
        }
        phrases = phrases.slice(0, 5)
      }

      // 落盘：这一场 + 累计错误
      const session = {
        id: `s_${Date.now().toString(36)}`,
        startedAt: String((p && p.startedAt) || ''),
        endedAt,
        role,
        level,
        total: sessionTotal,
        questions: questions.map((q) => ({
          type: q.type,
          question: q.question,
          answer: q.answer.slice(0, 4000),
          scores: q.scores,
          total: q.total,
          grammarTags: q.grammarTags
        }))
      }
      h.sessions = [session, ...h.sessions].slice(0, SESSION_CAP)
      bumpErrors(h, questions.flatMap((q) => q.grammarTags.map((tag) => ({ tag, sample: samples.get(tag) || '' }))), endedAt)
      saveHistory(h)

      return {
        total: sessionTotal,
        perQuestion: questions.map((q, i) => ({ index: i + 1, type: q.type, question: q.question, total: q.total, scores: q.scores })),
        topErrors,
        phrases,
        phrasesSource,
        progress: progressSummary(loadHistory()),
        savedAt: endedAt
      }
    },

    // p.partial = true：录音中途的准实时字幕。只走本机（快、零成本）；本机不可用时跳过
    async transcribe(p) {
      const wav = String((p && p.wav) || '')
      if (!wav) throw new Error('没有收到音频。')
      const partial = !!(p && p.partial)
      const local = await sttStatus()
      if (partial) {
        if (!local.available) return { skip: true, text: '' }
        try {
          const out = await localTranscribe(wav)
          return { text: out.text, engine: 'local', seconds: out.seconds }
        } catch {
          return { skip: true, text: '' }
        }
      }
      const engine = await pickEngine()
      if (!engine) return { unavailable: true, needSetup: true, reason: '这台机器没有本机识别，接上免费的云识别就能开口答。', text: '' }
      if (engine === 'cloud') {
        try {
          const out = await cloudTranscribe(wav, loadVoice().key)
          return { text: out.text, engine: 'cloud', seconds: out.seconds }
        } catch (e) {
          if (!local.available) return { unavailable: true, needSetup: true, reason: '云识别失败：' + humanError(e), text: '' }
          try {
            const out = await localTranscribe(wav)
            return { text: out.text, engine: 'local', seconds: out.seconds, fellBack: '云识别失败（' + humanError(e) + '），这次先用本机识别' }
          } catch (e2) {
            return { unavailable: true, reason: humanError(e2), text: '' }
          }
        }
      }
      try {
        const out = await localTranscribe(wav)
        return { text: out.text, engine: 'local', seconds: out.seconds }
      } catch (e) {
        sttCache = { at: 0, value: null } // 下次重新探测
        return { unavailable: true, reason: humanError(e), text: '' }
      }
    },

    // 页面里直接 GET 插件路由会 400，二进制资源一律走 rpc（base64）
    async demoAudio() {
      return { b64: readFileSync(join(ASSET_DIR, 'demo-answer.wav')).toString('base64'), type: 'audio/wav' }
    },

    async fonts() {
      return {
        inter: readFileSync(join(FONT_DIR, 'inter-tight-400.woff2')).toString('base64'),
        mono: readFileSync(join(FONT_DIR, 'jetbrains-mono-400.woff2')).toString('base64')
      }
    },

    async voice() {
      return voiceStatus()
    },

    // 面试官朗读：Ling TTS 合成整句，返回 wav（prefetch 只合成进缓存，不回传音频）
    async speak(p) {
      const v = loadVoice()
      const text = String((p && p.text) || '').trim().slice(0, 2400)
      const voice = TTS_VOICES.some((x) => x.id === (p && p.voice)) ? p.voice : v.ttsVoice
      if (!text) return { fallback: true, reason: '没有要读的内容' }
      if (!v.key || (v.tts !== 'cloud' && !(p && p.voice))) return { fallback: true, reason: '未启用 Ling 朗读' }
      try {
        const out = await cloudSpeak(text, voice, v.key)
        if (p && p.prefetch) return { ok: true, cached: out.cached }
        return { b64: out.wav.toString('base64'), type: 'audio/wav', voice, cached: out.cached, seconds: out.seconds }
      } catch (e) {
        return { fallback: true, reason: humanError(e) }
      }
    },

    // 保存：key 先真打一次云识别（用自带的示例录音）验证，通过才落盘
    async voiceSave(p) {
      const v = loadVoice()
      const engine = ['auto', 'local', 'cloud'].includes(p && p.engine) ? p.engine : v.engine
      const tts = p && (p.tts === 'system' || p.tts === 'cloud') ? p.tts : v.tts
      const ttsVoice = p && TTS_VOICES.some((x) => x.id === p.ttsVoice) ? p.ttsVoice : v.ttsVoice
      let key = v.key
      let check = null
      if (p && typeof p.key === 'string') {
        key = p.key.trim()
        if (key) {
          const wav = readFileSync(join(ASSET_DIR, 'demo-answer.wav')).toString('base64')
          const out = await cloudTranscribe(wav, key) // 失败直接抛错，前端显示原因
          if (!out.text) throw new Error('key 能用，但这次没识别出文字，再试一次')
          check = out
        }
      }
      saveVoice({ engine, key, tts, ttsVoice })
      return Object.assign(await voiceStatus(), { check })
    },

    // 同一段音频交给两个引擎，并排对比。没传 wav 就用自带的示例录音
    async voiceDuel(p) {
      const own = String((p && p.wav) || '')
      const wav = own || readFileSync(join(ASSET_DIR, 'demo-answer.wav')).toString('base64')
      const v = loadVoice()
      const key = String((p && p.key) || '').trim() || v.key
      const local = await sttStatus()
      const run = async (fn) => {
        try { return Object.assign({ ok: true }, await fn()) } catch (e) { return { ok: false, error: humanError(e) } }
      }
      const [a, b] = await Promise.all([
        local.available ? run(() => localTranscribe(wav)) : Promise.resolve({ ok: false, error: local.reason || '这台机器不支持本机识别' }),
        key ? run(() => cloudTranscribe(wav, key)) : Promise.resolve({ ok: false, error: '还没填 key' })
      ])
      return { truth: own ? '' : DEMO_TRUTH, local: a, cloud: b }
    },

    async history() {
      const h = loadHistory()
      return {
        progress: progressSummary(h),
        sessions: h.sessions.slice(0, 12).map((s) => ({
          id: s.id,
          endedAt: s.endedAt,
          role: s.role,
          level: s.level,
          total: s.total,
          questions: asArray(s.questions).map((q) => ({ type: q.type, question: q.question, total: q.total }))
        }))
      }
    }
  }

  for (const ep of Object.keys(rpc)) {
    ctx.effect(() => {
      const dispose = ctx.connection.fetch.register({
        path: `/api/${PREFIX}/${ep}`,
        methods: ['POST'],
        requestBody: 'buffered',
        fetch: async (request) => {
          const body = await request.json().catch(() => ({}))
          let result
          try {
            const value = await rpc[ep](body && body.payload ? body.payload : {})
            result = { ok: true, value }
          } catch (e) {
            result = {
              ok: false,
              error: { code: 'interview-coach', message: humanError(e), details: {} }
            }
          }
          return Response.json({ type: 'server-response', rpcId: body && body.rpcId, result })
        }
      })
      return () => {
        if (typeof dispose === 'function') dispose()
      }
    }, `interview-coach rpc ${ep}`)
  }

  // 字体：随包自带的 woff2，由页面里 @font-face 引用（不外链）；失败则回退系统字体
  ctx.effect(() => {
    const dispose = ctx.connection.fetch.register({
      path: `/api/${PREFIX}/demo.wav`,
      methods: ['GET'],
      fetch: async () => {
        try {
          return new Response(readFileSync(join(ASSET_DIR, 'demo-answer.wav')), {
            status: 200,
            headers: { 'content-type': 'audio/wav', 'cache-control': 'public, max-age=86400' }
          })
        } catch (e) {
          return new Response('demo error: ' + humanError(e), { status: 500 })
        }
      }
    })
    return () => {
      if (typeof dispose === 'function') dispose()
    }
  }, 'interview-coach demo audio')

  const FONT_FILES = new Set(['inter-tight-400.woff2', 'jetbrains-mono-400.woff2'])
  ctx.effect(() => {
    const dispose = ctx.connection.fetch.register({
      path: `/api/${PREFIX}/font`,
      methods: ['GET'],
      fetch: async (request) => {
        try {
          const url = new URL(request.url, 'http://localhost')
          const file = String(url.searchParams.get('f') || '')
          if (!FONT_FILES.has(file)) return new Response('not found', { status: 404 })
          const buf = readFileSync(join(FONT_DIR, file))
          return new Response(buf, {
            status: 200,
            headers: {
              'content-type': 'font/woff2',
              'cache-control': 'public, max-age=86400'
            }
          })
        } catch (e) {
          return new Response('font error: ' + humanError(e), { status: 500 })
        }
      }
    })
    return () => {
      if (typeof dispose === 'function') dispose()
    }
  }, 'interview-coach font')

  /* ---------------------------------------------------------------- 工具 ---- */

  ctx.tools.register(
    defineTool({
      name: 'english_drill',
      description:
        '给用户出今天的一道英文技术面试题（按历史薄弱点挑选，一道题）。用户想在龙虾里被推一道英文面试题时调用。',
      parameters: {
        role: { type: 'string', description: '岗位，可选：frontend / backend / fullstack / ai / data，省略则沿用上次' }
      },
      output: { schema: { type: 'string' }, render: (_a, v) => [{ type: 'text', text: v }] },
      async execute(args) {
        const h = loadHistory()
        const last = h.sessions[0]
        const role = normalizeRole((args && args.role) || (last && last.role))
        const level = normalizeLevel(last && last.level)
        const weak = weakPoints(h, 6)

        let question = ''
        let focus = ''
        let type = 'technical'
        try {
          const { text } = await llmText(
            ctx,
            [
              'Write ONE English interview question for a Chinese engineer to practise out loud today.',
              `Role: ${roleEn(role)}. Level: ${levelEn(level)}.`,
              weakLine(weak),
              'Pick the question type that best attacks their weakest point (behavioural for tense/structure, technical otherwise).',
              'One or two sentences, max 30 words, spoken interviewer tone, no numbering, no Chinese.',
              'Return JSON: {"type":"intro|technical|system_design|behavioral","question":"...","focus":"不超过 10 个汉字"}'
            ].join('\n'),
            400
          )
          const data = parseJSON(text)
          question = String((data && data.question) || '').trim()
          focus = String((data && data.focus) || '').trim()
          type = cleanType(data && data.type)
        } catch {}
        if (!question) {
          const fallback = offlinePlan(role, level, 3)
          question = fallback[0].question
          focus = fallback[0].focus
          type = fallback[0].type
        }

        const lines = [`今天的题（${(ROLE_BY_ID[role] || {}).zh || '后端'} · ${(LEVEL_BY_ID[level] || {}).zh || '中级'} · ${TYPE_LABEL[type] || '技术问答'}）`, '', `“${question}”`]
        if (focus) lines.push('', `考察点：${focus}`)
        const top = weak[0]
        if (top) {
          lines.push('', `上次在这类题上最容易丢分：${top.tag} ×${top.count}`)
          if (top.sample) lines.push(`上次的例子：${top.sample}`)
        } else {
          lines.push('', '还没有历史记录，这道题先当作基线。')
        }
        lines.push('', '答完去左栏「英文面试官」里练完整的一场（3 题）。')
        return lines.join('\n')
      }
    })
  )

  ctx.tools.register(
    defineTool({
      name: 'english_progress',
      description: '查看英文面试练习进度：练习次数、平均分趋势、薄弱点排行。用户问「我最近练得怎么样」时调用。',
      parameters: {},
      output: { schema: { type: 'string' }, render: (_a, v) => [{ type: 'text', text: v }] },
      async execute() {
        const p = progressSummary(loadHistory())
        if (!p.sessions) return '还没有练习记录。去左栏「英文面试官」开一场，或者让我用 english_drill 给你出今天的题。'
        const lines = [
          `练了 ${p.sessions} 场 / ${p.questions} 题，平均分 ${p.avg}。`,
          `最近 3 场平均 ${p.recentAvg}${p.trendDelta ? `（比之前 ${p.trendDelta > 0 ? '↑' : '↓'}${Math.abs(p.trendDelta)}）` : ''}。`,
          '',
          '薄弱点排行：' + (p.weakPoints.length ? p.weakPoints.slice(0, 6).map((w) => `${w.tag} ×${w.count}`).join('、') : '暂无'),
          p.lastAt ? `最近一场：${localTime(p.lastAt)}，${p.lastTotal} 分。` : ''
        ].filter(Boolean)
        const top = p.weakPoints[0]
        if (top && top.sample) lines.push('', `最该改的一句：${top.sample}`)
        return lines.join('\n')
      }
    })
  )
}

