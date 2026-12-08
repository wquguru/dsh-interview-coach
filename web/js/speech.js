/* speech.js — 浏览器原生 TTS（speechSynthesis）与语音识别（SpeechRecognition）。
   两者都由浏览器提供，不上传音频到本项目。 */
window.Speech = (function () {
  'use strict';

  /* ---------------- 朗读 ---------------- */

  const synth = window.speechSynthesis || null;
  let voices = [];
  let currentUtterance = null;

  function refreshVoices() {
    if (!synth) return;
    const all = synth.getVoices() || [];
    if (all.length) voices = all;
  }
  if (synth) {
    refreshVoices();
    if (typeof synth.addEventListener === 'function') {
      synth.addEventListener('voiceschanged', refreshVoices);
    } else {
      synth.onvoiceschanged = refreshVoices;
    }
  }

  const PREFERRED = [
    'samantha', 'ava (premium)', 'allison', 'serena', 'google us english',
    'microsoft aria', 'microsoft jenny', 'microsoft zira', 'karen', 'daniel'
  ];

  function pickVoice() {
    if (!voices.length) refreshVoices();
    const en = voices.filter(function (v) { return /^en(-|_)?/i.test(v.lang || ''); });
    if (!en.length) return null;
    const us = en.filter(function (v) { return /en[-_]US/i.test(v.lang); });
    const pool = us.length ? us : en;
    for (let i = 0; i < PREFERRED.length; i++) {
      const hit = pool.find(function (v) { return (v.name || '').toLowerCase().indexOf(PREFERRED[i]) > -1; });
      if (hit) return hit;
    }
    const local = pool.find(function (v) { return v.localService; });
    return local || pool[0];
  }

  function ttsSupported() { return !!synth && typeof window.SpeechSynthesisUtterance === 'function'; }

  function speak(text, opts) {
    if (!ttsSupported() || !text) return false;
    const rate = (opts && opts.rate) || 0.95;
    try { synth.cancel(); } catch (e) {}
    const u = new window.SpeechSynthesisUtterance(String(text));
    u.lang = 'en-US';
    u.rate = Math.min(1.6, Math.max(0.5, rate));
    u.pitch = 1;
    const v = pickVoice();
    if (v) u.voice = v;
    u.onend = function () { currentUtterance = null; };
    u.onerror = function () { currentUtterance = null; };
    currentUtterance = u;
    // Chrome 偶尔会卡在 paused 状态，先 resume 一次
    try { if (synth.paused) synth.resume(); } catch (e) {}
    synth.speak(u);
    return true;
  }

  function stopSpeaking() {
    if (!synth) return;
    try { synth.cancel(); } catch (e) {}
    currentUtterance = null;
  }

  function isSpeaking() {
    return !!(synth && (synth.speaking || synth.pending));
  }

  /* ---------------- 语音识别 ---------------- */

  const SR = window.SpeechRecognition || window.webkitSpeechRecognition || null;

  function sttSupported() { return !!SR; }

  function micBlockedReason() {
    if (!SR) {
      return '当前浏览器不支持语音识别，用 Chrome / Edge 打开，或者直接打字作答。';
    }
    if (location.protocol === 'file:') {
      return '通过 file:// 双击打开时浏览器会禁用麦克风；用本地静态服务器（如 python3 -m http.server）打开即可语音作答，或直接打字。';
    }
    if (window.isSecureContext === false) {
      return '麦克风需要 https 或 localhost 环境，当前页面不满足；可以直接打字作答。';
    }
    return '';
  }

  /**
   * 创建一次识别会话：累积 final 文本，实时回调 interim。
   * handlers: { onText(finalText, interimText), onError(message), onEnd() }
   */
  function createRecognizer(handlers) {
    if (!SR) return null;
    const h = handlers || {};
    let rec = null;
    let finalText = '';
    let stopped = false;
    let lastRestart = 0;

    function build() {
      const r = new SR();
      r.lang = 'en-US';
      r.continuous = true;
      r.interimResults = true;
      r.maxAlternatives = 1;

      r.onresult = function (event) {
        let interim = '';
        for (let i = event.resultIndex; i < event.results.length; i++) {
          const res = event.results[i];
          const txt = (res[0] && res[0].transcript ? res[0].transcript : '').replace(/\s+/g, ' ').trim();
          if (!txt) continue;
          if (res.isFinal) {
            finalText = (finalText ? finalText + ' ' : '') + txt;
          } else {
            interim += (interim ? ' ' : '') + txt;
          }
        }
        if (h.onText) h.onText(finalText, interim);
      };

      r.onerror = function (event) {
        const code = event && event.error;
        if (code === 'no-speech' || code === 'aborted') return;
        stopped = true;
        if (h.onError) h.onError(code);
      };

      r.onend = function () {
        if (stopped) { if (h.onEnd) h.onEnd(); return; }
        // 浏览器在静音后会自动结束，这里自动续接，避免用户话说一半断掉
        const now = Date.now();
        if (now - lastRestart < 400) { if (h.onEnd) h.onEnd(); return; }
        lastRestart = now;
        try {
          r.start();
        } catch (e) {
          if (h.onEnd) h.onEnd();
        }
      };

      return r;
    }

    rec = build();
    return {
      start: function () {
        stopped = false;
        try { rec.start(); } catch (e) { /* 已启动 */ }
      },
      stop: function () {
        stopped = true;
        try { rec.stop(); } catch (e) {}
      },
      getText: function () { return finalText; }
    };
  }

  return {
    ttsSupported: ttsSupported,
    speak: speak,
    stopSpeaking: stopSpeaking,
    isSpeaking: isSpeaking,
    sttSupported: sttSupported,
    micBlockedReason: micBlockedReason,
    createRecognizer: createRecognizer
  };
})();
