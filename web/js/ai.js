/* ai.js — DeepSeek / 任意 OpenAI 兼容接口的最小客户端 + 提示词 + 结果归一化。
   Key 从 localStorage 读取，只发给用户自己填的 Base URL。 */
window.AI = (function () {
  'use strict';

  const TIMEOUT_MS = 75000;
  let controller = null;

  function endpoint(baseUrl) {
    let base = (baseUrl || Store.DEFAULTS.baseUrl).trim();
    if (!base) base = Store.DEFAULTS.baseUrl;
    base = base.replace(/\/+$/, '');
    if (/\/chat\/completions$/.test(base)) return base;
    return base + '/chat/completions';
  }

  function apiError(message, code) {
    const err = new Error(message);
    err.isApiError = true;
    err.code = code || '';
    return err;
  }

  function statusMessage(status, bodyText) {
    const detail = (bodyText || '').slice(0, 160).replace(/\s+/g, ' ');
    if (status === 401) return 'API Key 无效或已过期（401）。到设置里检查 Key。';
    if (status === 402) return '账户余额不足（402），请先在模型服务商充值。';
    if (status === 403) return '没有调用权限（403）。检查 Key 是否被限制。';
    if (status === 404) return '接口地址不存在（404）。Base URL 一般是 https://api.deepseek.com 这种形式，不要带 /chat/completions 之外的多余路径。';
    if (status === 422) return '请求参数被拒绝（422）：' + detail;
    if (status === 429) return '请求太频繁或超出限额（429），等几十秒再试。';
    if (status >= 500) return '模型服务暂时不可用（' + status + '），稍后重试。';
    return '请求失败（' + status + '）：' + detail;
  }

  async function chat(opts) {
    const settings = Store.loadSettings();
    if (!settings.apiKey) throw apiError('还没有填写 API Key。', 'no-key');

    controller = new AbortController();
    const timer = setTimeout(function () { if (controller) controller.abort(); }, TIMEOUT_MS);

    const body = {
      model: settings.model || 'deepseek-chat',
      messages: opts.messages,
      temperature: typeof opts.temperature === 'number' ? opts.temperature : 0.5,
      max_tokens: opts.maxTokens || 1800,
      stream: false
    };
    if (opts.json !== false) body.response_format = { type: 'json_object' };

    let res;
    try {
      res = await fetch(endpoint(settings.baseUrl), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': 'Bearer ' + settings.apiKey.trim()
        },
        body: JSON.stringify(body),
        signal: controller.signal
      });
    } catch (e) {
      clearTimeout(timer);
      if (e && e.name === 'AbortError') throw apiError('请求超时（75 秒），检查网络或换一个 Base URL。', 'timeout');
      throw apiError('网络请求失败，检查网络连接、Base URL 和浏览器是否拦截了跨域请求。', 'network');
    }
    clearTimeout(timer);

    const text = await res.text();
    if (!res.ok) throw apiError(statusMessage(res.status, text), 'http-' + res.status);

    let data;
    try {
      data = JSON.parse(text);
    } catch (e) {
      throw apiError('返回内容不是合法 JSON，可能 Base URL 填错了。', 'bad-response');
    }
    const content = data && data.choices && data.choices[0] && data.choices[0].message
      ? data.choices[0].message.content
      : '';
    if (!content) throw apiError('模型返回了空内容，重试一次。', 'empty');
    return content;
  }

  function cancel() {
    if (controller) { try { controller.abort(); } catch (e) {} controller = null; }
  }

  /* ---------------- JSON 解析与归一化 ---------------- */

  function parseJSON(raw) {
    if (typeof raw !== 'string') return raw || {};
    let text = raw.trim();
    const fence = text.match(/```(?:json)?\s*([\s\S]*?)```/i);
    if (fence) text = fence[1].trim();
    try { return JSON.parse(text); } catch (e) {}
    const start = text.indexOf('{');
    const end = text.lastIndexOf('}');
    if (start > -1 && end > start) {
      try { return JSON.parse(text.slice(start, end + 1)); } catch (e) {}
    }
    throw apiError('模型输出无法解析成 JSON，重试一次通常就好了。', 'json');
  }

  // 归一化后比较，用来丢掉「原句 == 改正」这种噪音（只差大小写/标点也算同一个句子）
  function fingerprint(text) {
    return String(text || '').toLowerCase().replace(/[^a-z0-9\u4e00-\u9fa5]+/g, '');
  }

  function clamp(n, min, max) {
    const v = Math.round(Number(n));
    if (!isFinite(v)) return Math.round((min + max) / 2);
    return Math.min(max, Math.max(min, v));
  }

  function asArray(v) { return Array.isArray(v) ? v : []; }

  function cleanType(t) {
    const v = String(t || '').toLowerCase();
    if (v.indexOf('system') > -1 || v.indexOf('design') > -1) return 'system_design';
    if (v.indexOf('behav') > -1 || v.indexOf('star') > -1 || v.indexOf('situat') > -1) return 'behavioral';
    if (v.indexOf('intro') > -1 || v.indexOf('self') > -1) return 'intro';
    return 'technical';
  }

  function normalizePlan(data, count) {
    const list = asArray(data && data.questions && data.questions.length ? data.questions : data);
    const out = [];
    list.forEach(function (q) {
      const text = typeof q === 'string' ? q : (q && (q.question || q.q || q.text));
      if (!text) return;
      const question = String(text).trim();
      if (question.length < 12) return; // 过滤明显不是题目的脏数据
      out.push({
        type: cleanType(q && q.type),
        question: question,
        focus: (q && (q.focus || q.why)) ? String(q.focus || q.why).trim() : ''
      });
    });
    if (!out.length) throw apiError('模型没有返回可用题目，重试一次。', 'empty-plan');
    return out.slice(0, count || out.length);
  }

  function normalizeFollowup(data) {
    const text = (data && (data.followup || data.question || data.text)) || '';
    const s = String(text).trim();
    if (!s) throw apiError('追问内容为空，重试一次。', 'empty-followup');
    return s;
  }

  function normalizeFeedback(data) {
    const d = data || {};
    const grammar = asArray(d.grammar || d.grammar_issues).map(function (g) {
      if (!g) return null;
      const original = g.original || g.from || g.sentence || '';
      const correction = g.correction || g.to || g.fixed || '';
      if (!original || !correction) return null;
      return {
        original: String(original).trim(),
        correction: String(correction).trim(),
        tag: String(g.tag || g.type || g.category || '表达').trim(),
        note: String(g.note || g.explain || g.reason || '').trim()
      };
    }).filter(Boolean).slice(0, 6);

    const upgrades = asArray(d.upgrades || d.better || d.polish).map(function (u) {
      if (!u) return null;
      if (typeof u === 'string') return { from: '', to: u };
      const to = u.to || u.better || u.native || '';
      if (!to) return null;
      return { from: String(u.from || u.original || '').trim(), to: String(to).trim() };
    }).filter(Boolean).slice(0, 4);

    const coverage = asArray(d.coverage || d.points).map(function (c) {
      if (!c) return null;
      if (typeof c === 'string') return { point: c, hit: true };
      const point = c.point || c.item || c.name || '';
      if (!point) return null;
      return { point: String(point).trim(), hit: !!c.hit };
    }).filter(Boolean).slice(0, 6);

    return sanitizeFeedback({
      fluency: clamp(d.fluency, 1, 10),
      expression: clamp(d.expression, 1, 10),
      grammar: grammar,
      upgrades: upgrades,
      coverage: coverage,
      summary: String(d.summary || d.comment || '').trim(),
      reference: String(d.reference || d.reference_answer || d.model_answer || '').trim()
    });
  }

  // 展示前的最后一道清洗：去掉没改动的语法条目、重复条目、无效改写
  function sanitizeFeedback(fb) {
    if (!fb) return fb;
    const out = Object.assign({}, fb);
    const seenGrammar = {};

    out.grammar = asArray(fb.grammar).filter(function (g) {
      if (!g || !g.original || !g.correction) return false;
      const a = fingerprint(g.original);
      const b = fingerprint(g.correction);
      if (!a || !b || a === b) return false;   // 原句与改正相同 → 丢弃
      if (seenGrammar[a]) return false;        // 同一句重复报错 → 只留第一条
      seenGrammar[a] = 1;
      return true;
    });

    out.upgrades = asArray(fb.upgrades).filter(function (u) {
      if (!u || !u.to) return false;
      return !u.from || fingerprint(u.from) !== fingerprint(u.to);
    });

    const seenCov = {};
    out.coverage = asArray(fb.coverage).filter(function (c) {
      if (!c || !c.point) return false;
      const k = fingerprint(c.point);
      if (seenCov[k]) return false;
      seenCov[k] = 1;
      return true;
    });

    return out;
  }

  /* ---------------- 提示词 ---------------- */

  const COACH_SYSTEM = [
    'You are a senior engineer at a global tech company who also coaches Chinese software engineers for English interviews.',
    'You are strict about English accuracy and honest about scoring, but your tone is warm and practical.',
    'Every reply MUST be a single valid JSON object and nothing else: no markdown, no code fences, no commentary.'
  ].join(' ');

  function roleEn(roleId) { return (CONTENT.ROLE_BY_ID[roleId] || CONTENT.ROLE_BY_ID.backend).en; }
  function levelEn(levelId) { return (CONTENT.LEVEL_BY_ID[levelId] || CONTENT.LEVEL_BY_ID.mid).en; }

  async function generatePlan(roleId, levelId, count) {
    const raw = await chat({
      temperature: 0.75,
      maxTokens: 1100,
      messages: [
        { role: 'system', content: COACH_SYSTEM },
        {
          role: 'user',
          content: [
            'Design a mock interview question set in English for a Chinese candidate.',
            'Role: ' + roleEn(roleId) + '. Level: ' + levelEn(levelId) + '. Total questions: ' + count + '.',
            'Rules:',
            '- Question 1 must be type "intro" (self-introduction).',
            '- Mix types: "technical", "system_design" (skip system_design for junior level), "behavioral" (STAR).',
            '- Each question is what the interviewer says out loud: one or two sentences, max 30 words, a single question, no bullet points, no numbering, no Chinese.',
            '- Questions must be specific to the role and level, and must be answerable in 60-120 seconds of speech.',
            '- Avoid repeating the same topic.',
            'Return JSON: {"questions":[{"type":"intro|technical|system_design|behavioral","question":"...","focus":"不超过 10 个汉字，说明这道题考什么"}]}'
          ].join('\n')
        }
      ]
    });
    return normalizePlan(parseJSON(raw), count);
  }

  async function generateFollowup(question, answer, roleId, levelId) {
    const raw = await chat({
      temperature: 0.6,
      maxTokens: 300,
      messages: [
        { role: 'system', content: COACH_SYSTEM },
        {
          role: 'user',
          content: [
            'The candidate answered too briefly in an English interview.',
            'Role: ' + roleEn(roleId) + ' (' + levelEn(levelId) + ').',
            'Question: ' + question,
            'Candidate answer: ' + answer,
            'Write ONE natural, friendly follow-up question that pushes for a concrete detail, an example, or the reasoning behind the choice. Max 25 words. Spoken interviewer tone.',
            'Return JSON: {"followup":"..."}'
          ].join('\n')
        }
      ]
    });
    return normalizeFollowup(parseJSON(raw));
  }

  async function evaluateAnswer(ctx) {
    const parts = [
      'Evaluate a spoken English answer from a Chinese engineer in a mock interview.',
      'Role: ' + roleEn(ctx.roleId) + '. Level: ' + levelEn(ctx.levelId) + '. Question type: ' + (CONTENT.TYPE_LABEL[ctx.type] || 'technical') + '.',
      'Interviewer question: ' + ctx.question
    ];
    if (ctx.followup) {
      parts.push('Interviewer follow-up: ' + ctx.followup);
      parts.push('Candidate answer to the follow-up: ' + ctx.followupAnswer);
    }
    parts.push('Candidate answer: ' + ctx.answer);
    parts.push(
      [
        'Rules:',
        '- Scores are integers 1-10. fluency = flow, hesitation and sentence length under pressure; expression = word choice, naturalness, how native it sounds. Be honest: a C1-level answer is 8, a barely-communicative answer is 3.',
        '- grammar: up to 5 REAL errors copied verbatim from the candidate answer as "original" (keep their exact wording, lower case as written), with a natural "correction". "tag" is a short Chinese category, choose from: 时态, 主谓一致, 冠词, 介词, 单复数, 词性, 用词, 句子结构, 中式英语. "note" is one short Chinese sentence (max 20 chars) explaining the rule.',
        '- If the answer has no real grammar errors, return an empty grammar array. Never invent errors.',
        '- Never return a grammar item whose "correction" is the same as "original" (ignoring case and punctuation). If the only issue is punctuation or capitalisation, skip it.',
        '- upgrades: 2-3 more idiomatic rewrites of things the candidate actually said, i.e. Chinese-learner phrasing -> how a native engineer would say it. Keep "from" short and near-verbatim.',
        '- coverage: 3-5 key points a strong answer covers, written in Chinese, with "hit" true/false for this answer.',
        '- summary: 2-3 Chinese sentences. Point at what worked, what cost points, and one concrete fix. No empty praise.',
        '- reference: a natural spoken model answer in English, 80-140 words, first person, same role and level, answering the question directly. No markdown.',
        'Return JSON: {"fluency":0,"expression":0,"grammar":[{"original":"","correction":"","tag":"","note":""}],"upgrades":[{"from":"","to":""}],"coverage":[{"point":"","hit":true}],"summary":"","reference":""}'
      ].join('\n')
    );

    const raw = await chat({
      temperature: 0.35,
      maxTokens: 2000,
      messages: [
        { role: 'system', content: COACH_SYSTEM },
        { role: 'user', content: parts.join('\n') }
      ]
    });
    return normalizeFeedback(parseJSON(raw));
  }

  return {
    endpoint: endpoint,
    chat: chat,
    cancel: cancel,
    generatePlan: generatePlan,
    generateFollowup: generateFollowup,
    evaluateAnswer: evaluateAnswer,
    parseJSON: parseJSON,
    normalizeFeedback: normalizeFeedback,
    sanitizeFeedback: sanitizeFeedback
  };
})();
