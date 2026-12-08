/* render.js — 把数据渲染成 HTML 字符串（含转义），以及 Markdown 导出。 */
window.Render = (function () {
  'use strict';

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  function tone(score) {
    if (score >= 8) return 'good';
    if (score >= 6) return 'ok';
    return 'low';
  }

  function fmtDate(ts, withTime) {
    const d = new Date(ts);
    const p = function (n) { return n < 10 ? '0' + n : String(n); };
    const date = d.getFullYear() + '/' + p(d.getMonth() + 1) + '/' + p(d.getDate());
    return withTime ? date + ' ' + p(d.getHours()) + ':' + p(d.getMinutes()) : date;
  }

  function typeLabel(t) { return CONTENT.TYPE_LABEL[t] || '技术问答'; }

  function scoreOf(fb) {
    if (!fb) return 0;
    return Math.round(((fb.fluency + fb.expression) / 2) * 10) / 10;
  }

  /* ---------------- 反馈卡片 ---------------- */

  function grammarSection(fb) {
    if (!fb.grammar || !fb.grammar.length) {
      return '<p class="fb-clean">这一题没有抓到明显的语法错误 — 句子是干净的，继续保持。</p>';
    }
    return '<ul class="grammar-list">' + fb.grammar.map(function (g) {
      return '' +
        '<li class="grammar-item">' +
          '<div class="g-row">' +
            '<span class="g-tag">' + esc(g.tag || '表达') + '</span>' +
            '<span class="g-orig">' + esc(g.original) + '</span>' +
          '</div>' +
          '<div class="g-row g-row-fix">' +
            '<span class="g-tag g-tag-fix">改</span>' +
            '<span class="g-fix">' + esc(g.correction) + '</span>' +
          '</div>' +
          (g.note ? '<p class="g-note">' + esc(g.note) + '</p>' : '') +
        '</li>';
    }).join('') + '</ul>';
  }

  function upgradeSection(fb) {
    if (!fb.upgrades || !fb.upgrades.length) return '';
    return '<ul class="upgrade-list">' + fb.upgrades.map(function (u) {
      return '' +
        '<li>' +
          (u.from ? '<span class="up-from">' + esc(u.from) + '</span><span class="up-arrow" aria-hidden="true">→</span>' : '') +
          '<span class="up-to">' + esc(u.to) + '</span>' +
        '</li>';
    }).join('') + '</ul>';
  }

  function coverageSection(fb) {
    if (!fb.coverage || !fb.coverage.length) return '';
    const hits = fb.coverage.filter(function (c) { return c.hit; }).length;
    return '' +
      '<div class="cov-summary mono-label">命中 ' + hits + ' / ' + fb.coverage.length + '</div>' +
      '<ul class="cov-list">' + fb.coverage.map(function (c) {
        return '<li class="cov-item ' + (c.hit ? 'is-hit' : 'is-miss') + '">' +
          '<span class="cov-dot" aria-hidden="true"></span>' + esc(c.point) +
          '<span class="cov-flag">' + (c.hit ? '答到' : '缺') + '</span>' +
        '</li>';
      }).join('') + '</ul>';
  }

  function feedbackHTML(ctx) {
    const fb = ctx.feedback;
    const s = scoreOf(fb);
    const avg = ((fb.fluency + fb.expression) / 2);
    return '' +
    '<article class="fb">' +
      '<header class="fb-head">' +
        '<p class="mono-label">FEEDBACK · QUESTION ' + (ctx.index + 1) + ' / ' + ctx.total + ' · ' + esc(typeLabel(ctx.type)) + '</p>' +
        '<h1 class="fb-question">' + esc(ctx.question) + '</h1>' +
      '</header>' +
      (ctx.mode === 'demo'
        ? '<p class="demo-banner"><span class="mono-label">DEMO</span> 演示模式：这条反馈来自内置的示例回答，用来展示评分与纠错的形式；填上 API Key 后才会逐句点评你自己的回答。</p>'
        : '') +
      '<div class="fb-grid">' +
        '<aside class="fb-scores">' +
          '<div class="score-block">' +
            '<div class="score ' + tone(fb.fluency) + '"><span class="score-num">' + fb.fluency + '</span><span class="score-den">/10</span></div>' +
            '<span class="score-label">流利度</span>' +
          '</div>' +
          '<div class="score-block">' +
            '<div class="score ' + tone(fb.expression) + '"><span class="score-num">' + fb.expression + '</span><span class="score-den">/10</span></div>' +
            '<span class="score-label">表达</span>' +
          '</div>' +
          '<div class="score-total"><span class="mono-label">本题</span><strong>' + s.toFixed(1) + '</strong></div>' +
          (fb.grammar && fb.grammar.length ? '<div class="score-flag">' + fb.grammar.length + ' 处语法</div>' : '<div class="score-flag is-good">语法干净</div>') +
        '</aside>' +
        '<div class="fb-body">' +
          '<section class="fb-sec">' +
            '<h2 class="fb-h"><span class="mono-label">01 / 点评</span></h2>' +
            '<p class="fb-summary">' + esc(fb.summary || '—') + '</p>' +
          '</section>' +
          '<section class="fb-sec">' +
            '<h2 class="fb-h"><span class="mono-label">02 / 语法：原句 → 改正</span></h2>' +
            grammarSection(fb) +
          '</section>' +
          (fb.upgrades && fb.upgrades.length ? '<section class="fb-sec">' +
            '<h2 class="fb-h"><span class="mono-label">03 / 更地道的说法</span></h2>' +
            upgradeSection(fb) + '</section>' : '') +
          (fb.coverage && fb.coverage.length ? '<section class="fb-sec">' +
            '<h2 class="fb-h"><span class="mono-label">04 / 技术要点</span></h2>' +
            coverageSection(fb) + '</section>' : '') +
          '<section class="fb-sec">' +
            '<h2 class="fb-h"><span class="mono-label">05 / 参考回答</span></h2>' +
            '<div class="ref-card">' +
              '<p class="ref-text">' + esc(fb.reference || '—') + '</p>' +
              '<div class="ref-actions">' +
                '<button class="btn btn-quiet btn-sm" data-action="speak-ref">朗读全文</button>' +
                '<button class="btn btn-quiet btn-sm" data-action="shadow-ref">跟读 · 慢速</button>' +
              '</div>' +
            '</div>' +
          '</section>' +
          (ctx.answer ? '<details class="fb-answer"><summary>我的回答原文</summary><p>' + esc(ctx.answer) + '</p>' +
            (ctx.followup ? '<p class="fb-followup-q"><span class="mono-label">追问</span>' + esc(ctx.followup) + '</p><p>' + esc(ctx.followupAnswer || '') + '</p>' : '') +
            '</details>' : '') +
        '</div>' +
      '</div>' +
      '<footer class="fb-actions">' +
        '<span class="mono-label">本题 ' + avg.toFixed(1) + ' 分 · 平均线 ' + s.toFixed(1) + '</span>' +
        '<div class="spacer"></div>' +
        (ctx.isLast
          ? '<button class="btn btn-primary" data-action="to-report">生成复盘报告 →</button>'
          : '<button class="btn btn-primary" data-action="next">下一题 →</button>') +
      '</footer>' +
    '</article>';
  }

  /* ---------------- 复盘报告 ---------------- */

  function barsHTML(report) {
    return report.items.map(function (it, i) {
      const pct = Math.max(4, Math.round((it.score / 10) * 100));
      return '' +
        '<div class="bar-row">' +
          '<span class="bar-index mono-label">' + (i + 1 < 10 ? '0' : '') + (i + 1) + '</span>' +
          '<span class="bar-label">' + esc(typeLabel(it.type)) + '</span>' +
          '<span class="bar-track"><span class="bar-fill ' + tone(it.score) + '" style="width:' + pct + '%"></span></span>' +
          '<span class="bar-val">' + it.score.toFixed(1) + '</span>' +
        '</div>';
    }).join('');
  }

  function errorsHTML(report) {
    if (!report.topErrors.length) {
      return '<p class="fb-clean">这次没有反复出现的语法错误，可以试着提高语速和句子复杂度。</p>';
    }
    return '<ol class="err-list">' + report.topErrors.map(function (e) {
      return '' +
        '<li class="err-item">' +
          '<div class="err-head">' +
            '<span class="err-tag">' + esc(e.tag) + '</span>' +
            '<span class="err-count">' + e.count + ' 次</span>' +
          '</div>' +
          (e.example
            ? '<p class="err-example"><span class="g-orig">' + esc(e.example.original) + '</span> → <span class="g-fix">' + esc(e.example.correction) + '</span></p>'
            : '') +
        '</li>';
    }).join('') + '</ol>';
  }

  function phrasesHTML(report) {
    return '<ol class="phrase-list">' + report.phrases.map(function (p, i) {
      return '' +
        '<li class="phrase-item">' +
          '<span class="phrase-index mono-label">' + (i + 1) + '</span>' +
          '<div class="phrase-body">' +
            '<p class="phrase-en">' + esc(p.en) + '</p>' +
            '<p class="phrase-zh">' + esc(p.zh) + (p.why ? ' · ' + esc(p.why) : '') + '</p>' +
          '</div>' +
          '<button class="btn-icon-speak" data-action="speak-phrase" data-text="' + esc(p.en) + '" aria-label="朗读这句">' +
            '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true">' +
            '<path d="M4 9.2v5.6h3.1l4.6 3.7V5.5L7.1 9.2H4z"/><path d="M16.2 8.9a4.4 4.4 0 010 6.2"/></svg>' +
          '</button>' +
        '</li>';
    }).join('') + '</ol>';
  }

  function reviewHTML(report) {
    return report.items.map(function (it, i) {
      const fb = it.feedback;
      return '' +
        '<details class="review-item">' +
          '<summary>' +
            '<span class="mono-label">' + ('0' + (i + 1)).slice(-2) + '</span>' +
            '<span class="review-q">' + esc(it.question) + '</span>' +
            '<span class="review-score ' + tone(it.score) + '">' + it.score.toFixed(1) + '</span>' +
          '</summary>' +
          '<div class="review-body">' +
            '<p class="mono-label">点评</p><p>' + esc(fb.summary || '—') + '</p>' +
            (fb.grammar && fb.grammar.length ? '<p class="mono-label">语法</p><ul class="mini-list">' +
              fb.grammar.map(function (g) {
                return '<li><span class="g-orig">' + esc(g.original) + '</span> → <span class="g-fix">' + esc(g.correction) + '</span></li>';
              }).join('') + '</ul>' : '') +
            '<p class="mono-label">参考回答</p><p class="ref-text ref-small">' + esc(fb.reference || '—') + '</p>' +
          '</div>' +
        '</details>';
    }).join('');
  }

  function reportHTML(report, session) {
    const level = CONTENT.LEVEL_BY_ID[session.levelId] || CONTENT.LEVEL_BY_ID.mid;
    const role = CONTENT.ROLE_BY_ID[session.roleId] || CONTENT.ROLE_BY_ID.backend;
    const best = report.items.reduce(function (a, b) { return b.score > a.score ? b : a; }, report.items[0]);
    const worst = report.items.reduce(function (a, b) { return b.score < a.score ? b : a; }, report.items[0]);

    return '' +
    '<article class="rp">' +
      '<header class="rp-head">' +
        '<p class="mono-label">SESSION REPORT · ' + esc(fmtDate(session.ts, true)) + ' · ' + (session.mode === 'demo' ? '演示模式' : 'AI 模式') + '</p>' +
        '<h1 class="rp-title">复盘报告</h1>' +
        '<div class="rp-scorebar">' +
          '<div class="rp-total ' + tone(report.total) + '">' +
            '<span class="rp-total-num">' + report.total.toFixed(1) + '</span>' +
            '<span class="rp-total-den">/ 10</span>' +
          '</div>' +
          '<p class="rp-verdict">' + esc(report.verdict) + '</p>' +
        '</div>' +
        '<ul class="rp-meta">' +
          '<li><span class="mono-label">岗位</span>' + esc(role.zh) + ' · ' + esc(role.en) + '</li>' +
          '<li><span class="mono-label">难度</span>' + esc(level.zh) + '</li>' +
          '<li><span class="mono-label">题量</span>' + report.items.length + ' 题</li>' +
          '<li><span class="mono-label">最高</span>' + esc(typeLabel(best.type)) + ' ' + best.score.toFixed(1) + '</li>' +
          '<li><span class="mono-label">最弱</span>' + esc(typeLabel(worst.type)) + ' ' + worst.score.toFixed(1) + '</li>' +
        '</ul>' +
        (session.mode === 'demo'
          ? '<p class="rp-hint">演示模式的分数与错误来自内置示例，形式与真实反馈一致；填上 API Key 后会按你的回答重新评分。</p>'
          : '') +
      '</header>' +

      '<section class="rp-sec">' +
        '<h2 class="rp-h"><span class="mono-label">01</span> 每题得分</h2>' +
        '<div class="bars">' + barsHTML(report) + '</div>' +
      '</section>' +

      '<section class="rp-sec">' +
        '<h2 class="rp-h"><span class="mono-label">02</span> 高频错误 Top ' + report.topErrors.length + '</h2>' +
        errorsHTML(report) +
      '</section>' +

      '<section class="rp-sec">' +
        '<h2 class="rp-h"><span class="mono-label">03</span> 建议背下来的 5 个表达</h2>' +
        phrasesHTML(report) +
        '<p class="rp-hint">背法：每天挑两句，先跟读慢速版，再对着镜子用一句话造句，最后放回自己的项目里说一遍。</p>' +
      '</section>' +

      '<section class="rp-sec">' +
        '<h2 class="rp-h"><span class="mono-label">04</span> 逐题回顾</h2>' +
        '<div class="review-list">' + reviewHTML(report) + '</div>' +
      '</section>' +

      '<footer class="rp-actions">' +
        '<button class="btn btn-primary" data-action="export-md">导出 Markdown</button>' +
        '<button class="btn btn-quiet" data-action="again">再练一次</button>' +
        '<div class="spacer"></div>' +
        '<span class="mono-label">报告已存进本机练习记录</span>' +
      '</footer>' +
    '</article>';
  }

  /* ---------------- 首页历史 ---------------- */

  function sparkline(list, width) {
    // list: 旧 → 新。按容器实际像素宽度绘制，避免拉伸变形
    const w = Math.max(280, Math.round(width || 640));
    const h = 150, pad = 16;
    const n = list.length;
    const x = function (i) { return n === 1 ? w / 2 : pad + (i * (w - pad * 2)) / (n - 1); };
    const y = function (v) { return h - pad - ((v - 1) / 9) * (h - pad * 2); };
    const pts = list.map(function (s, i) { return x(i).toFixed(1) + ',' + y(s.total).toFixed(1); }).join(' ');
    const area = 'M' + x(0).toFixed(1) + ',' + (h - pad) + ' L' + pts.split(' ').join(' L') + ' L' + x(n - 1).toFixed(1) + ',' + (h - pad) + ' Z';
    const dots = list.map(function (s, i) {
      return '<circle cx="' + x(i).toFixed(1) + '" cy="' + y(s.total).toFixed(1) + '" r="4" class="spark-dot ' + tone(s.total) + '"><title>' + esc(fmtDate(s.ts)) + ' · ' + s.total.toFixed(1) + '</title></circle>';
    }).join('');
    const grid = [10, 7, 4, 1].map(function (v) {
      return '<line x1="' + pad + '" x2="' + (w - pad) + '" y1="' + y(v).toFixed(1) + '" y2="' + y(v).toFixed(1) + '" class="spark-grid"/>';
    }).join('');
    return '<svg class="spark" viewBox="0 0 ' + w + ' ' + h + '" width="100%" height="' + h + '" role="img" aria-label="历史分数趋势">' +
      grid +
      '<path class="spark-area" d="' + area + '"/>' +
      '<polyline class="spark-line" points="' + pts + '"/>' +
      dots + '</svg>';
  }

  function historyHTML(history, width) {
    if (!history.length) {
      return '<div class="history-empty">' +
        '<p class="mono-label">NO SESSIONS YET</p>' +
        '<p>还没有练习记录。完成一次面试（哪怕在演示模式下）就会出现在这里，分数趋势也只存在这台设备上。</p>' +
      '</div>';
    }
    const recent = history.slice(0, 12).reverse();
    const totals = history.map(function (s) { return s.total; });
    const best = Math.max.apply(null, totals);
    const avg = totals.reduce(function (a, b) { return a + b; }, 0) / totals.length;
    const last = history[0];
    return '' +
      '<div class="history-stats">' +
        '<div class="stat"><span class="stat-num">' + history.length + '</span><span class="stat-label">已练场次</span></div>' +
        '<div class="stat"><span class="stat-num ' + tone(last.total) + '">' + last.total.toFixed(1) + '</span><span class="stat-label">最近一场</span></div>' +
        '<div class="stat"><span class="stat-num ' + tone(best) + '">' + best.toFixed(1) + '</span><span class="stat-label">历史最高</span></div>' +
        '<div class="stat"><span class="stat-num">' + avg.toFixed(1) + '</span><span class="stat-label">平均分</span></div>' +
      '</div>' +
      '<div class="spark-wrap">' + sparkline(recent, width) + '</div>' +
      '<ul class="recent-list">' + history.slice(0, 5).map(function (s) {
        const role = CONTENT.ROLE_BY_ID[s.roleId] || { zh: s.roleId };
        const level = CONTENT.LEVEL_BY_ID[s.levelId] || { zh: s.levelId };
        return '<li>' +
          '<span class="mono-label">' + esc(fmtDate(s.ts)) + '</span>' +
          '<span class="recent-main">' + esc(role.zh) + ' · ' + esc(level.zh) + ' · ' + s.count + ' 题</span>' +
          '<span class="recent-score ' + tone(s.total) + '">' + s.total.toFixed(1) + '</span>' +
        '</li>';
      }).join('') + '</ul>' +
      '<button class="btn btn-link btn-sm" id="clear-history-link">清空记录</button>';
  }

  /* ---------------- Markdown 导出 ---------------- */

  function markdown(report, session) {
    const role = CONTENT.ROLE_BY_ID[session.roleId] || { zh: session.roleId, en: '' };
    const level = CONTENT.LEVEL_BY_ID[session.levelId] || { zh: session.levelId };
    const L = [];
    L.push('# 英文技术面试复盘报告');
    L.push('');
    L.push('- 日期：' + fmtDate(session.ts, true));
    L.push('- 岗位：' + role.zh + (role.en ? '（' + role.en + '）' : ''));
    L.push('- 难度：' + level.zh);
    L.push('- 题量：' + report.items.length + ' 题');
    L.push('- 模式：' + (session.mode === 'demo' ? '演示模式（示例反馈）' : 'AI 模式（' + (session.model || 'deepseek-chat') + '）'));
    L.push('- **总分：' + report.total.toFixed(1) + ' / 10**');
    L.push('');
    L.push('> ' + report.verdict);
    L.push('');
    L.push('## 每题得分');
    L.push('');
    L.push('| # | 题型 | 得分 | 流利度 | 表达 |');
    L.push('| --- | --- | --- | --- | --- |');
    report.items.forEach(function (it, i) {
      L.push('| ' + (i + 1) + ' | ' + typeLabel(it.type) + ' | ' + it.score.toFixed(1) + ' | ' + it.feedback.fluency + ' | ' + it.feedback.expression + ' |');
    });
    L.push('');
    L.push('## 高频错误 Top ' + report.topErrors.length);
    L.push('');
    if (!report.topErrors.length) L.push('这次没有反复出现的语法错误。');
    report.topErrors.forEach(function (e, i) {
      L.push((i + 1) + '. **' + e.tag + '**（' + e.count + ' 次）' + (e.example ? '：`' + e.example.original + '` → `' + e.example.correction + '`' : ''));
    });
    L.push('');
    L.push('## 建议背下来的 5 个表达');
    L.push('');
    report.phrases.forEach(function (p, i) {
      L.push((i + 1) + '. **' + p.en + '** — ' + p.zh + (p.why ? '（' + p.why + '）' : ''));
    });
    L.push('');
    L.push('## 逐题回顾');
    report.items.forEach(function (it, i) {
      const fb = it.feedback;
      L.push('');
      L.push('### ' + (i + 1) + '. ' + typeLabel(it.type) + ' · ' + it.score.toFixed(1) + '/10');
      L.push('');
      L.push('**问题**：' + it.question);
      L.push('');
      if (it.answer) {
        L.push('**我的回答**：');
        L.push('');
        L.push('> ' + String(it.answer).replace(/\n/g, ' '));
        L.push('');
      }
      L.push('**点评**：' + (fb.summary || '—'));
      L.push('');
      if (fb.grammar && fb.grammar.length) {
        L.push('**语法**：');
        fb.grammar.forEach(function (g) {
          L.push('- [' + g.tag + '] `' + g.original + '` → `' + g.correction + '`' + (g.note ? ' — ' + g.note : ''));
        });
        L.push('');
      }
      if (fb.upgrades && fb.upgrades.length) {
        L.push('**更地道**：');
        fb.upgrades.forEach(function (u) {
          L.push('- ' + (u.from ? '`' + u.from + '` → ' : '') + '`' + u.to + '`');
        });
        L.push('');
      }
      if (fb.coverage && fb.coverage.length) {
        L.push('**技术要点**：');
        fb.coverage.forEach(function (c) {
          L.push('- ' + (c.hit ? '✅' : '❌') + ' ' + c.point);
        });
        L.push('');
      }
      L.push('**参考回答**：');
      L.push('');
      L.push('> ' + (fb.reference || '—').replace(/\n/g, ' '));
    });
    L.push('');
    L.push('---');
    L.push('');
    L.push('由 [Interview English Coach](https://github.com/wquguru/interview-english-coach) 生成 · MIT License');
    L.push('');
    return L.join('\n');
  }

  return {
    esc: esc,
    tone: tone,
    fmtDate: fmtDate,
    typeLabel: typeLabel,
    scoreOf: scoreOf,
    feedbackHTML: feedbackHTML,
    reportHTML: reportHTML,
    historyHTML: historyHTML,
    markdown: markdown
  };
})();
