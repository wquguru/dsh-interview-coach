/* app.js — 界面状态机：设置 → 面试 → 反馈 → 复盘报告 */
(function () {
  'use strict';

  const MIN_WORDS = 12; // 少于这个词数会触发一次追问
  const els = {};
  const state = {
    settings: null,
    mode: 'demo',
    roleId: 'backend',
    levelId: 'mid',
    count: 5,
    plan: [],
    index: 0,
    attempt: null,
    attempts: [],
    recording: false,
    recognizer: null,
    busy: false,
    forceDemo: false,
    lastReport: null,
    lastSession: null
  };

  function $(id) { return document.getElementById(id); }
  function esc(s) { return Render.esc(s); }

  /* ---------------- 基础设施 ---------------- */

  let toastTimer = null;
  let toastCleanup = null;

  function hideToast() {
    if (!els.toast) return;
    clearTimeout(toastTimer);
    clearTimeout(toastCleanup);
    els.toast.classList.remove('is-on');
    toastCleanup = setTimeout(function () { els.toast.textContent = ''; }, 400);
  }

  function toast(msg, sticky) {
    const el = els.toast;
    clearTimeout(toastTimer);
    clearTimeout(toastCleanup);
    el.textContent = msg;
    el.classList.add('is-on');
    toastTimer = setTimeout(function () {
      el.classList.remove('is-on');
      toastCleanup = setTimeout(function () { el.textContent = ''; }, 400);
    }, sticky ? 9000 : 3400);
  }

  function showView(name) {
    ['home', 'interview', 'feedback', 'report'].forEach(function (v) {
      const el = $('view-' + v);
      if (!el) return;
      const active = v === name;
      el.hidden = !active;
      el.classList.remove('is-active');
      if (active) {
        void el.offsetWidth; // 重触发入场动画
        el.classList.add('is-active');
      }
    });
    hideToast();
    if (name === 'home') renderHistory();
    if (name !== 'feedback' && name !== 'report') Speech.stopSpeaking();
    try { window.scrollTo({ top: 0, behavior: 'auto' }); } catch (e) { window.scrollTo(0, 0); }
  }

  function setLoading(on, text) {
    els.loading.hidden = !on;
    if (text) els.loadingText.textContent = text;
    document.body.classList.toggle('is-busy', !!on);
  }

  function words(text) {
    const t = String(text || '').trim();
    if (!t) return 0;
    return t.split(/\s+/).filter(Boolean).length;
  }

  /* ---------------- 设置 / 模式 ---------------- */

  function applySettings(patch) {
    state.settings = Store.saveSettings(patch || {});
    state.roleId = state.settings.roleId;
    state.levelId = state.settings.levelId;
    state.count = Number(state.settings.count) || 5;
    updateModeUI();
    renderChips();
  }

  function updateModeUI() {
    const hasKey = !!(state.settings.apiKey && state.settings.apiKey.trim());
    els.modeBadge.textContent = hasKey ? 'AI 模式' : '演示模式';
    els.modeBadge.classList.toggle('is-live', hasKey);
    els.modeBadge.title = hasKey
      ? '已配置 API Key，题目与反馈由 ' + (state.settings.model || 'deepseek-chat') + ' 生成'
      : '未填写 API Key，使用内置题目与示例反馈';
    els.setupStamp.textContent = hasKey ? 'LIVE' : 'DEMO';
    els.setupStamp.classList.toggle('is-live', hasKey);
    els.setupNote.innerHTML = hasKey
      ? '已连接 <strong>' + esc(state.settings.model || 'deepseek-chat') + '</strong>，题目和反馈由模型实时生成。'
      : '演示模式：内置 3 道题和写好的示例反馈，无需 API Key。想要真实评分，点右上角设置。';
    els.rateOut.textContent = Number(state.settings.rate || 0.95).toFixed(2);
    els.rateRange.value = String(state.settings.rate || 0.95);
    els.setAutoSpeak.checked = !!state.settings.autoSpeak;
  }

  /* ---------------- 首页选项 ---------------- */

  function chip(group, value, label, active) {
    return '<button type="button" class="chip' + (active ? ' is-active' : '') + '"' +
      ' role="radio" aria-checked="' + (active ? 'true' : 'false') + '"' +
      ' data-group="' + group + '" data-value="' + esc(value) + '">' + esc(label) + '</button>';
  }

  function renderChips() {
    els.roleChips.innerHTML = CONTENT.ROLES.map(function (r) {
      return chip('role', r.id, r.zh, state.roleId === r.id);
    }).join('');
    els.levelChips.innerHTML = CONTENT.LEVELS.map(function (l) {
      return chip('level', l.id, l.zh, state.levelId === l.id);
    }).join('');
    els.countChips.innerHTML = CONTENT.COUNTS.map(function (c) {
      return chip('count', c, c + ' 题', Number(state.count) === c);
    }).join('');
  }

  function onChipClick(e) {
    const btn = e.target.closest('.chip');
    if (!btn) return;
    const group = btn.dataset.group;
    const value = btn.dataset.value;
    if (group === 'role') state.roleId = value;
    else if (group === 'level') state.levelId = value;
    else if (group === 'count') state.count = Number(value);
    Store.saveSettings({ roleId: state.roleId, levelId: state.levelId, count: state.count });
    renderChips();
  }

  /* ---------------- 开始面试 ---------------- */

  function setStartBusy(on, label) {
    els.startBtn.disabled = on;
    els.startBtn.innerHTML = on
      ? '<span class="spinner-sm" aria-hidden="true"></span>' + esc(label || '正在出题…')
      : '开始面试<span class="btn-arrow" aria-hidden="true">→</span>';
  }

  function showStartError(msg) {
    if (!els.startError) {
      const box = document.createElement('div');
      box.id = 'setup-error';
      box.className = 'setup-error';
      els.setupCard.appendChild(box);
      els.startError = box;
    }
    els.startError.innerHTML = '<p>' + esc(msg) + '</p>' +
      '<div class="setup-error-actions">' +
      '<button class="btn btn-quiet btn-sm" data-setup="retry">重试</button>' +
      '<button class="btn btn-quiet btn-sm" data-setup="demo">用演示模式开始</button>' +
      '</div>';
    els.startError.hidden = false;
  }

  function hideStartError() {
    if (els.startError) els.startError.hidden = true;
  }

  async function startInterview() {
    if (state.busy) return;
    hideStartError();
    state.attempts = [];
    state.index = 0;
    state.settings = Store.saveSettings({ roleId: state.roleId, levelId: state.levelId, count: state.count });
    const demo = state.forceDemo || !(state.settings.apiKey && state.settings.apiKey.trim());
    const forced = state.forceDemo;
    state.forceDemo = false;

    if (demo) {
      state.mode = 'demo';
      state.plan = CONTENT.DEMO_PLAN.slice(0, 3);
      beginInterview();
      if (forced) toast('本次使用演示模式，没有调用模型；API Key 仍然保留。');
      return;
    }

    state.mode = 'live';
    state.busy = true;
    setStartBusy(true, '面试官正在出题…');
    try {
      const plan = await AI.generatePlan(state.roleId, state.levelId, state.count);
      state.plan = topUpPlan(plan, state.count);
      setStartBusy(false);
      state.busy = false;
      beginInterview();
    } catch (err) {
      state.busy = false;
      setStartBusy(false);
      showStartError(err && err.message ? err.message : '出题失败，请重试。');
    }
  }

  // 模型偶尔少给题：用内置题库补齐到用户选的题量；缺自我介绍时补在最前面
  function topUpPlan(plan, count) {
    if (plan.length >= count) return plan.slice(0, count);
    const bank = CONTENT.offlinePlan(state.roleId, state.levelId, count);
    const seen = {};
    plan.forEach(function (p) { seen[p.question.toLowerCase()] = 1; });
    const out = plan.slice();
    const hasIntro = plan.some(function (p) { return p.type === 'intro'; });

    if (!hasIntro) {
      const intro = bank.filter(function (b) { return b.type === 'intro'; })[0];
      if (intro && !seen[intro.question.toLowerCase()]) {
        out.unshift({ type: 'intro', question: intro.question, focus: '内置题库补题' });
        seen[intro.question.toLowerCase()] = 1;
      }
    }
    bank.forEach(function (b) {
      if (out.length >= count) return;
      if (b.type === 'intro') return;
      if (seen[b.question.toLowerCase()]) return;
      seen[b.question.toLowerCase()] = 1;
      out.push({ type: b.type, question: b.question, focus: '内置题库补题' });
    });
    return out;
  }

  function beginInterview() {
    updateModeUI();
    if (state.mode === 'demo' && Store.hasKey()) els.modeBadge.textContent = '演示模式 · 本次';
    els.qMode.textContent = state.mode === 'demo' ? '演示模式 · 示例反馈' : 'AI 模式';
    els.demoFill.hidden = state.mode !== 'demo';
    state.index = 0;
    renderQuestion();
    showView('interview');
  }

  /* ---------------- 面试页 ---------------- */

  function currentItem() { return state.plan[state.index] || { type: 'technical', question: '' }; }

  function renderQuestion() {
    const item = currentItem();
    state.attempt = {
      type: item.type,
      question: item.question,
      answer: '',
      followup: '',
      followupAnswer: '',
      usedFollowup: false,
      feedback: null
    };
    hideToast();
    els.answerInput.value = '';
    els.followupBox.hidden = true;
    els.qProgress.textContent = 'QUESTION ' + ('0' + (state.index + 1)).slice(-2) + ' / ' + ('0' + state.plan.length).slice(-2);
    els.qType.textContent = CONTENT.TYPE_LABEL[item.type] || '技术问答';
    els.qText.textContent = item.question;
    els.progressFill.style.width = ((state.index) / state.plan.length * 100) + '%';
    els.answerSubmit.textContent = '提交回答';
    els.answerLabel.textContent = 'YOUR ANSWER';
    els.answerInput.dataset.mode = 'answer';
    els.answerInput.placeholder = state.mode === 'demo'
      ? '写英文答案，或点麦克风直接说……演示模式下可以点「用示例回答填充」先走一遍。'
      : '写英文答案，或点麦克风直接说……\n提示：一句话结论 + 一两个具体例子，最稳。';
    updateAnswerState();
    updateMicTip();
    if (state.settings.autoSpeak) {
      setTimeout(function () { Speech.speak(item.question, { rate: Number(state.settings.rate) }); }, 260);
    }
  }

  function updateMicTip() {
    const reason = Speech.micBlockedReason();
    els.micTip.textContent = reason;
    els.micBtn.disabled = false;
    els.micBtn.classList.toggle('is-unavailable', !!reason);
  }

  function updateAnswerState() {
    const n = words(els.answerInput.value);
    els.answerState.textContent = n + ' 词' + (n && n < MIN_WORDS ? ' · 有点短' : '');
  }

  function stopRecording() {
    state.recording = false;
    if (state.recognizer) {
      try { state.recognizer.stop(); } catch (e) {}
    }
    els.micBtn.classList.remove('is-recording');
    els.micBtn.setAttribute('aria-pressed', 'false');
    els.micLabel.textContent = '开始说话';
  }

  function toggleMic() {
    if (state.recording) { stopRecording(); return; }
    const reason = Speech.micBlockedReason();
    if (reason) { toast(reason); return; }
    Speech.stopSpeaking();

    const base = els.answerInput.value.trim();
    state.recognizer = Speech.createRecognizer({
      onText: function (finalText, interim) {
        const combined = (finalText + (interim ? ' ' + interim : '')).replace(/\s+/g, ' ').trim();
        els.answerInput.value = (base ? base + ' ' : '') + combined;
        updateAnswerState();
      },
      onError: function (code) {
        stopRecording();
        const map = {
          'not-allowed': '浏览器拒绝了麦克风权限，请在地址栏的权限设置里允许后重试。',
          'service-not-allowed': '浏览器禁用了语音识别服务，换成 Chrome / Edge 再试。',
          'audio-capture': '没有检测到麦克风设备。',
          'network': '语音识别服务连不上网络（Chrome 的识别需要联网）。'
        };
        toast(map[code] || ('语音识别出错：' + code + '，可以直接打字作答。'));
      },
      onEnd: function () {
        if (state.recording) stopRecording();
      }
    });
    if (!state.recognizer) { toast('当前浏览器不支持语音识别，直接打字作答即可。'); return; }
    state.recording = true;
    els.micBtn.classList.add('is-recording');
    els.micBtn.setAttribute('aria-pressed', 'true');
    els.micLabel.textContent = '停止（正在听你说）';
    state.recognizer.start();
    els.answerInput.focus();
  }

  /* ---------------- 提交 / 追问 ---------------- */

  async function submitAnswer() {
    if (state.busy) return;
    const text = els.answerInput.value.trim();
    if (!text) { toast('先写下或者说出你的回答。'); els.answerInput.focus(); return; }
    stopRecording();
    hideToast();

    const attempt = state.attempt;
    const inFollowupStage = els.answerInput.dataset.mode === 'followup';

    if (!inFollowupStage && !attempt.usedFollowup && words(text) < MIN_WORDS) {
      attempt.answer = text;
      await askFollowup(attempt);
      return;
    }

    if (inFollowupStage) {
      attempt.followupAnswer = text;
    } else {
      attempt.answer = text;
    }

    await evaluate(attempt);
  }

  async function askFollowup(attempt) {
    els.answerSubmit.disabled = true;
    els.answerSubmit.textContent = '面试官追问中…';
    const item = currentItem();
    let q = '';
    try {
      if (state.mode === 'demo') {
        await delay(700);
        q = item.demoFollowup || 'Could you give me a concrete example of that?';
      } else {
        q = await AI.generateFollowup(attempt.question, attempt.answer, state.roleId, state.levelId);
      }
      attempt.followup = q;
      attempt.usedFollowup = true;

      els.followupBox.hidden = false;
      els.followupText.textContent = q;
      els.answerInput.value = '';
      els.answerInput.dataset.mode = 'followup';
      els.answerInput.placeholder = '回答这个追问，一句话加一个例子就够了……';
      els.answerLabel.textContent = 'ANSWER TO THE FOLLOW-UP';
      els.answerSubmit.textContent = '提交追问的回答';
      els.answerSubmit.disabled = false;
      updateAnswerState();
      Speech.speak(q, { rate: Number(state.settings.rate) });
      els.answerInput.focus();
    } catch (err) {
      // 追问失败不阻塞流程，直接进入评估
      attempt.usedFollowup = true;
      els.answerSubmit.disabled = false;
      els.answerSubmit.textContent = '提交回答';
      if (state.attempt.answer) await evaluate(attempt);
      else toast(err && err.message ? err.message : '追问失败。');
    }
  }

  async function evaluate(attempt) {
    state.busy = true;
    els.answerSubmit.disabled = true;
    setLoading(true, state.mode === 'demo' ? '正在整理示例反馈…' : '面试官正在整理反馈…');

    try {
      let fb;
      if (state.mode === 'demo') {
        await delay(1100);
        const item = currentItem();
        fb = AI.sanitizeFeedback(JSON.parse(JSON.stringify(item.feedback)));
      } else {
        fb = await AI.evaluateAnswer({
          roleId: state.roleId,
          levelId: state.levelId,
          type: attempt.type,
          question: attempt.question,
          answer: attempt.answer,
          followup: attempt.followup,
          followupAnswer: attempt.followupAnswer
        });
      }
      attempt.feedback = fb;
      state.attempts.push(attempt);
      setLoading(false);
      state.busy = false;
      els.answerSubmit.disabled = false;
      showFeedback(attempt);
    } catch (err) {
      setLoading(false);
      state.busy = false;
      els.answerSubmit.disabled = false;
      els.answerSubmit.textContent = els.answerInput.dataset.mode === 'followup' ? '提交追问的回答' : '提交回答';
      toast((err && err.message ? err.message : '获取反馈失败') + '（回答还在，可以直接再点一次提交）', true);
    }
  }

  function delay(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }

  /* ---------------- 反馈页 ---------------- */

  function showFeedback(attempt) {
    const isLast = state.index >= state.plan.length - 1;
    els.feedbackRoot.innerHTML = Render.feedbackHTML({
      index: state.index,
      total: state.plan.length,
      type: attempt.type,
      question: attempt.question,
      answer: attempt.answer,
      followup: attempt.followup,
      followupAnswer: attempt.followupAnswer,
      feedback: attempt.feedback,
      mode: state.mode,
      isLast: isLast
    });
    showView('feedback');
  }

  function nextQuestion() {
    Speech.stopSpeaking();
    state.index += 1;
    if (state.index >= state.plan.length) { showReport(); return; }
    renderQuestion();
    showView('interview');
  }

  /* ---------------- 复盘报告 ---------------- */

  function verdictFor(total) {
    if (total >= 8.5) return '可以放心去面了：内容到位，表达也稳。下一步是压缩停顿，把回答讲得更短。';
    if (total >= 7.5) return '能通过面试，但还不够从容。把语法错误压掉一半，分数会明显上一档。';
    if (total >= 6.5) return '意思能传达，表达在拖后腿。先把报告里的 5 个表达背熟，再练一次同岗位。';
    if (total >= 5.5) return '能听懂你的意思，但停顿和语法错误在拖慢节奏。先固定结构：一句结论 + 一个例子 + 一个结果。';
    if (total >= 4) return '句子能拼出来，但还不成段。建议先用打字把答案写顺，再回到语音练流畅度。';
    return '先把话说完整：主谓宾齐全、时态统一，再谈地道。每次只练一句话也可以。';
  }

  function buildReport() {
    const items = state.attempts.filter(function (a) { return !!a.feedback; }).map(function (a) {
      return {
        type: a.type,
        question: a.question,
        answer: a.answer + (a.followupAnswer ? '\n（追问回答）' + a.followupAnswer : ''),
        score: Render.scoreOf(a.feedback),
        feedback: a.feedback
      };
    });
    const total = items.length
      ? Math.round(items.reduce(function (s, i) { return s + i.score; }, 0) / items.length * 10) / 10
      : 0;

    const map = {};
    items.forEach(function (it) {
      (it.feedback.grammar || []).forEach(function (g) {
        const tag = g.tag || '表达';
        if (!map[tag]) map[tag] = { tag: tag, count: 0, example: null };
        map[tag].count += 1;
        if (!map[tag].example) map[tag].example = { original: g.original, correction: g.correction };
      });
    });
    const topErrors = Object.keys(map).map(function (k) { return map[k]; })
      .sort(function (a, b) { return b.count - a.count; }).slice(0, 3);

    const phrases = [];
    const seen = {};
    items.forEach(function (it, idx) {
      (it.feedback.upgrades || []).forEach(function (u) {
        const en = (u.to || '').trim();
        if (!en || seen[en.toLowerCase()]) return;
        seen[en.toLowerCase()] = 1;
        phrases.push({
          en: en,
          zh: '第 ' + (idx + 1) + ' 题的地道改写',
          why: u.from ? '替换「' + u.from + '」' : ''
        });
      });
    });
    const filled = phrases.slice(0, 5);
    for (let i = 0; filled.length < 5 && i < CONTENT.PHRASES.length; i++) {
      const cand = CONTENT.PHRASES[i];
      if (seen[cand.en.toLowerCase()]) continue;
      filled.push({ en: cand.en, zh: cand.zh, why: cand.why });
    }

    return { items: items, total: total, topErrors: topErrors, phrases: filled, verdict: verdictFor(total) };
  }

  function showReport() {
    Speech.stopSpeaking();
    const report = buildReport();
    const session = {
      id: 'iec-' + Date.now(),
      ts: Date.now(),
      roleId: state.roleId,
      levelId: state.levelId,
      count: report.items.length,
      mode: state.mode,
      model: state.mode === 'live' ? (state.settings.model || 'deepseek-chat') : 'demo',
      total: report.total,
      items: report.items.map(function (i) {
        return { type: i.type, score: i.score, question: i.question };
      }),
      errors: report.topErrors.map(function (e) { return e.tag; })
    };
    state.lastReport = report;
    state.lastSession = session;
    Store.saveSession(session);
    els.reportRoot.innerHTML = Render.reportHTML(report, session);
    renderHistory();
    showView('report');
    els.progressFill.style.width = '100%';
  }

  function exportMarkdown() {
    if (!state.lastReport) { toast('还没有可导出的报告。'); return; }
    const md = Render.markdown(state.lastReport, state.lastSession);
    const d = new Date();
    const p = function (n) { return n < 10 ? '0' + n : String(n); };
    const name = 'interview-report-' + d.getFullYear() + p(d.getMonth() + 1) + p(d.getDate()) + '-' + p(d.getHours()) + p(d.getMinutes()) + '.md';
    try {
      const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = name;
      document.body.appendChild(a);
      a.click();
      setTimeout(function () { URL.revokeObjectURL(url); a.remove(); }, 1500);
      toast('已导出 ' + name);
    } catch (e) {
      toast('导出失败：' + e.message);
    }
  }

  /* ---------------- 历史记录 ---------------- */

  function renderHistory() {
    const width = els.historyRoot.clientWidth || 640;
    els.historyRoot.innerHTML = Render.historyHTML(Store.loadHistory(), width);
  }

  let resizeTimer = null;
  function onResize() {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(function () {
      if (!$('view-home').hidden) renderHistory();
    }, 220);
  }

  /* ---------------- 设置弹窗 ---------------- */

  function openSettings() {
    els.setKey.value = state.settings.apiKey || '';
    els.setBase.value = state.settings.baseUrl || Store.DEFAULTS.baseUrl;
    els.setModel.value = state.settings.model || 'deepseek-chat';
    els.setAutoSpeak.checked = !!state.settings.autoSpeak;
    els.settingsDialog.showModal();
  }

  function saveSettings() {
    const key = els.setKey.value.trim();
    const base = els.setBase.value.trim() || Store.DEFAULTS.baseUrl;
    const model = els.setModel.value.trim() || 'deepseek-chat';
    if (key && !/^https?:\/\//i.test(base)) {
      toast('Base URL 要以 http:// 或 https:// 开头。');
      return;
    }
    applySettings({ apiKey: key, baseUrl: base, model: model, autoSpeak: els.setAutoSpeak.checked });
    els.settingsDialog.close();
    toast(key ? '已保存，切换到 AI 模式（' + model + '）。' : '已保存，当前为演示模式。');
  }

  /* ---------------- 事件绑定 ---------------- */

  function bind() {
    els.roleChips.addEventListener('click', onChipClick);
    els.levelChips.addEventListener('click', onChipClick);
    els.countChips.addEventListener('click', onChipClick);

    els.startBtn.addEventListener('click', startInterview);
    els.setupCard.addEventListener('click', function (e) {
      const btn = e.target.closest('[data-setup]');
      if (!btn) return;
      if (btn.dataset.setup === 'retry') startInterview();
      else {
        hideStartError();
        state.forceDemo = true;
        startInterview();
      }
    });

    els.settingsBtn.addEventListener('click', openSettings);
    els.saveSettingsBtn.addEventListener('click', saveSettings);
    els.clearKeyBtn.addEventListener('click', function () {
      els.setKey.value = '';
      applySettings({ apiKey: '' });
      toast('API Key 已从本机删除。');
    });
    els.clearHistoryBtn.addEventListener('click', function () {
      if (!window.confirm('清空所有本机练习记录？此操作不可撤销。')) return;
      Store.clearHistory();
      renderHistory();
      toast('练习记录已清空。');
    });

    els.replayBtn.addEventListener('click', function () {
      const item = currentItem();
      Speech.speak(item.question, { rate: Number(state.settings.rate) });
    });
    els.followupSpeak.addEventListener('click', function () {
      const q = els.followupText.textContent;
      if (q) Speech.speak(q, { rate: Number(state.settings.rate) });
    });
    els.micBtn.addEventListener('click', toggleMic);
    els.answerSubmit.addEventListener('click', submitAnswer);
    els.answerInput.addEventListener('input', updateAnswerState);
    els.answerInput.addEventListener('keydown', function (e) {
      if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') { e.preventDefault(); submitAnswer(); }
    });
    els.demoFill.addEventListener('click', function () {
      const item = currentItem();
      if (!item.demoAnswer) return;
      const inFollowup = els.answerInput.dataset.mode === 'followup';
      els.answerInput.value = inFollowup
        ? 'Right, on my side specifically: I owned the settlement service end to end, so I wrote the reconciliation job and the deploy pipeline myself.'
        : item.demoAnswer;
      updateAnswerState();
      els.answerInput.focus();
    });
    els.quitBtn.addEventListener('click', function () {
      if (!window.confirm('结束这次面试？已完成题目的反馈不会保存。')) return;
      stopRecording();
      Speech.stopSpeaking();
      showView('home');
    });

    els.rateRange.addEventListener('input', function () {
      const v = Number(els.rateRange.value);
      els.rateOut.textContent = v.toFixed(2);
      Store.saveSettings({ rate: v });
      state.settings.rate = v;
    });

    [els.rateRange, els.answerInput].forEach(function (el) {
      el.addEventListener('focus', Speech.stopSpeaking);
    });

    els.brand.addEventListener('click', function (e) {
      e.preventDefault();
      if (!$('view-interview').hidden || !$('view-feedback').hidden) {
        if (!window.confirm('回到首页会结束当前面试，确定吗？')) return;
        stopRecording();
      }
      Speech.stopSpeaking();
      renderHistory();
      showView('home');
    });

    // 反馈页 / 报告页的动作按钮（事件委托）
    document.addEventListener('click', function (e) {
      const target = e.target.closest('[data-action]');
      if (target) {
        const action = target.dataset.action;
        const attempt = state.attempt;
        if (action === 'next') { nextQuestion(); return; }
        if (action === 'to-report') { showReport(); return; }
        if (action === 'export-md') { exportMarkdown(); return; }
        if (action === 'again') { renderHistory(); showView('home'); return; }
        if (action === 'speak-ref' && attempt && attempt.feedback) {
          Speech.speak(attempt.feedback.reference, { rate: Number(state.settings.rate) });
          return;
        }
        if (action === 'shadow-ref' && attempt && attempt.feedback) {
          Speech.speak(attempt.feedback.reference, { rate: 0.72 });
          toast('慢速跟读中：跟着念，注意重音和停顿。');
          return;
        }
        if (action === 'speak-phrase') {
          Speech.speak(target.dataset.text || '', { rate: 0.9 });
          return;
        }
      }
      if (e.target.id === 'clear-history-link') {
        if (!window.confirm('清空所有本机练习记录？')) return;
        Store.clearHistory();
        renderHistory();
        toast('练习记录已清空。');
      }
    });

    els.settingsDialog.addEventListener('click', function (e) {
      if (e.target === els.settingsDialog) els.settingsDialog.close();
    });

  }

  /* ---------------- 启动 ---------------- */

  function init() {
    state.settings = Store.loadSettings();
    state.roleId = state.settings.roleId;
    state.levelId = state.settings.levelId;
    state.count = Number(state.settings.count) || 5;
    state.mode = Store.hasKey() ? 'live' : 'demo';

    els.modeBadge = $('mode-badge');
    els.settingsBtn = $('settings-btn');
    els.brand = $('brand');
    els.roleChips = $('role-chips');
    els.levelChips = $('level-chips');
    els.countChips = $('count-chips');
    els.setupCard = document.querySelector('.setup-card');
    els.setupStamp = $('setup-stamp');
    els.setupNote = $('setup-note');
    els.startBtn = $('start-btn');
    els.setupError = null;

    els.qProgress = $('q-progress');
    els.qType = $('q-type');
    els.qMode = $('q-mode');
    els.qText = $('q-text');
    els.progressFill = $('progress-fill');
    els.replayBtn = $('replay-btn');
    els.rateRange = $('rate-range');
    els.rateOut = $('rate-out');
    els.followupBox = $('followup-box');
    els.followupText = $('followup-text');
    els.followupSpeak = $('followup-speak');
    els.answerInput = $('answer-input');
    els.answerState = $('answer-state');
    els.answerLabel = document.querySelector('.answer-head .mono-label');
    els.micBtn = $('mic-btn');
    els.micLabel = $('mic-label');
    els.micTip = $('mic-tip');
    els.demoFill = $('demo-fill');
    els.answerSubmit = $('answer-submit');
    els.quitBtn = $('quit-btn');

    els.feedbackRoot = $('feedback-root');
    els.reportRoot = $('report-root');
    els.historyRoot = $('history-root');

    els.settingsDialog = $('settings-dialog');
    els.setKey = $('set-key');
    els.setBase = $('set-base');
    els.setModel = $('set-model');
    els.setAutoSpeak = $('set-autospeak');
    els.saveSettingsBtn = $('save-settings-btn');
    els.clearKeyBtn = $('clear-key-btn');
    els.clearHistoryBtn = $('clear-history-btn');
    els.toast = $('toast');

    // 加载遮罩（运行时插入，避免污染初始 DOM）
    const loading = document.createElement('div');
    loading.id = 'loading';
    loading.className = 'loading';
    loading.hidden = true;
    loading.innerHTML = '<div class="loading-inner"><span class="spinner" aria-hidden="true"></span>' +
      '<p id="loading-text">正在处理…</p><p class="mono-label">PLEASE HOLD</p></div>';
    document.body.appendChild(loading);
    els.loading = loading;
    els.loadingText = $('loading-text');

    updateModeUI();
    renderChips();
    renderHistory();
    bind();
    window.addEventListener('resize', onResize);
    showView('home');

    if (!state.settings.apiKey) {
      setTimeout(function () { toast('现在处于演示模式：可以直接开始，也可以先填充示例回答。'); }, 900);
    }
    if (location.protocol === 'file:') {
      els.micTip.textContent = 'file:// 打开时麦克风会被浏览器禁用，用本地静态服务器即可语音作答。';
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
