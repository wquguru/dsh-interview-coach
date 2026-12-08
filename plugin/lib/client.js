window.__ModuleLoader__.load({
  id: 'dsh-interview-coach',
  factory: (require) => {
    const module = { exports: {} }
    const React = require('react')
    const h = React.createElement
    const { useState, useEffect, useRef, useCallback, useMemo } = React

    /* ====================================================================== */
    /*  常量                                                                  */
    /* ====================================================================== */

    const ACCENT = '#C6F432'
    const SANS = "'Inter Tight', 'PingFang SC', 'Hiragino Sans GB', system-ui, sans-serif"
    const MONO = "'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, monospace"
    const PANEL_KEY = 'interview-coach'
    const RPC_PREFIX = 'interview-coach/'
    const MAX_RECORD_MS = 180000
    const PARTIAL_MS = 1200
    const MIC_TIMEOUT_MS = 4000

    const FONT_CSS = `
@font-face{font-family:'Inter Tight';src:url('/api/interview-coach/font?f=inter-tight-400.woff2') format('woff2');font-weight:100 900;font-style:normal;font-display:swap}
@font-face{font-family:'JetBrains Mono';src:url('/api/interview-coach/font?f=jetbrains-mono-400.woff2') format('woff2');font-weight:100 900;font-style:normal;font-display:swap}
`

    const CSS = `
.iec-root{--accent:${ACCENT};--panel:#131316;--line:#1F1F23;--line2:#27272A;--text:#F4F4F5;--muted:#A1A1AA;--dim:#8B8B94;--faint:#52525B;
  position:relative;min-height:100vh;background:#09090B;color:var(--text);font-family:${SANS};-webkit-font-smoothing:antialiased;display:flex;flex-direction:column;overflow-x:hidden}
.iec-root *{box-sizing:border-box}
.iec-root button{font-family:inherit}
.iec-grain{position:fixed;inset:0;pointer-events:none;z-index:0;opacity:.05;
  background-image:url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='140' height='140'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='.85' numOctaves='3' stitchTiles='stitch'/></filter><rect width='140' height='140' filter='url(%23n)' opacity='.55'/></svg>")}
.iec-ambient{position:fixed;inset:0;pointer-events:none;z-index:0;
  background:radial-gradient(1100px 520px at 50% -8%,rgba(198,244,50,.10),transparent 68%),radial-gradient(760px 460px at 88% 12%,rgba(124,156,255,.045),transparent 70%)}

/* ---------- 开场：灯光由暗到亮 ---------- */
.iec-curtain{position:fixed;inset:0;z-index:6;pointer-events:none;background:#050506;animation:iecCurtain 1500ms cubic-bezier(.4,0,.2,1) forwards}
@keyframes iecCurtain{0%{opacity:1}55%{opacity:.86}100%{opacity:0}}
.iec-beam{position:fixed;top:0;left:50%;width:min(780px,92vw);height:72vh;z-index:1;pointer-events:none;
  transform-origin:top center;transform:translateX(-50%);
  clip-path:polygon(46% 0,54% 0,100% 100%,0 100%);
  background:linear-gradient(180deg,rgba(198,244,50,.26),rgba(198,244,50,.04) 62%,transparent);
  filter:blur(22px);animation:iecBeam 1900ms cubic-bezier(.3,0,.2,1) forwards}
@keyframes iecBeam{0%{opacity:0;transform:translateX(-50%) scaleY(.04)}38%{opacity:.95}100%{opacity:.32;transform:translateX(-50%) scaleY(1)}}
.iec-rise{animation:iecRise 620ms cubic-bezier(.2,.8,.2,1) both}
@keyframes iecRise{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:none}}
.iec-fadein{animation:iecFade .5s ease both}
@keyframes iecFade{from{opacity:0}to{opacity:1}}

/* ---------- 顶部 ---------- */
.iec-head{position:relative;z-index:2;display:flex;align-items:center;justify-content:space-between;gap:16px;flex-wrap:wrap;padding:20px clamp(18px,3vw,40px)}
.iec-brand{display:flex;align-items:center;gap:12px;min-width:0}
.iec-logo{width:30px;height:30px;border-radius:9px;background:var(--accent);color:#09090B;display:grid;place-items:center;font-weight:700;font-size:14px;letter-spacing:-.4px;box-shadow:0 0 26px rgba(198,244,50,.3);flex:none}
.iec-title{font-size:16px;font-weight:600;letter-spacing:-.2px}
.iec-meta{font-family:${MONO};font-size:11.5px;color:var(--dim);letter-spacing:.02em}
.iec-headright{display:flex;align-items:center;gap:10px;flex-wrap:wrap;justify-content:flex-end}
.iec-modelchip{font-family:${MONO};font-size:11px;color:var(--muted);border:1px solid var(--line2);border-radius:8px;padding:7px 10px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:300px}

/* ---------- 布局 ---------- */
.iec-grid{position:relative;z-index:1;flex:1;min-height:calc(100vh - 88px);display:grid;grid-template-columns:minmax(150px,224px) minmax(0,1fr) minmax(196px,278px);
  gap:clamp(14px,2vw,28px);padding:4px clamp(18px,3vw,40px) 40px;width:100%;max-width:1500px;margin:0 auto;align-items:start}
@media (max-width:940px){.iec-grid{grid-template-columns:minmax(0,1fr) minmax(200px,264px)}.iec-left{grid-column:1 / -1;order:-1}}
@media (max-width:820px){.iec-grid{grid-template-columns:minmax(0,1fr)}.iec-right{order:3}.iec-left{order:-1}}
.iec-left{display:flex;flex-direction:column;gap:10px;min-width:0}
.iec-steps{display:flex;flex-direction:column;gap:10px;min-width:0}
@media (max-width:940px){
  .iec-left{flex-direction:column}
  .iec-steps{flex-direction:row;overflow-x:auto;padding-bottom:4px}
  .iec-steps .iec-step{flex:0 0 260px;width:260px}
}
.iec-stage{min-width:0;display:flex;flex-direction:column;align-items:center;text-align:center;gap:clamp(16px,2.4vw,30px);padding-top:clamp(6px,2vw,22px)}
.iec-stage.ask{justify-content:space-between;min-height:calc(100vh - 190px);padding-bottom:8px}
@media (max-width:820px){.iec-stage.ask{min-height:0;justify-content:flex-start}}
.iec-right{display:flex;flex-direction:column;gap:12px;min-width:0}
@media (min-width:941px){.iec-right{position:sticky;top:64px;align-self:start;max-height:calc(100vh - 80px);overflow-y:auto;scrollbar-width:none}
.iec-right::-webkit-scrollbar{display:none}}

/* ---------- 进度卡 ---------- */
.iec-step{display:flex;flex-direction:column;gap:7px;padding:13px 15px;border-radius:14px;border:1px solid var(--line);background:transparent;
  transition:border-color .35s,background .35s,box-shadow .35s;text-align:left}
.iec-step.done{border-color:#2A2A30;background:#0D0D10}
.iec-step.live{border-color:var(--accent);background:#131316;box-shadow:0 0 0 1px rgba(198,244,50,.1),0 10px 40px -24px rgba(198,244,50,.5)}
.iec-step .no{font-family:${MONO};font-size:10px;letter-spacing:.1em;color:var(--dim);display:flex;justify-content:space-between;gap:8px;text-transform:uppercase}
.iec-step.live .no > b{color:var(--accent);font-weight:500}
.iec-step .t{font-size:12.5px;line-height:1.5;color:var(--muted);display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}
.iec-step.live .t{color:var(--text)}
.iec-step .score{font-family:${MONO};font-size:12px;color:var(--text);font-weight:500}

.iec-memo{margin-top:2px;padding:14px 15px;border-radius:14px;background:#111114;display:flex;flex-direction:column;gap:9px}
.iec-memo .cap{font-size:11.5px;color:var(--dim);letter-spacing:.02em}
.iec-tags{display:flex;flex-wrap:wrap;gap:6px}
.iec-tag{font-size:11.5px;padding:4px 9px;border-radius:999px;background:#27272A;color:#E4E4E7;white-space:nowrap}
.iec-tag.hot{background:rgba(198,244,50,.14);color:${ACCENT};border:1px solid rgba(198,244,50,.28)}

/* ---------- 舞台 ---------- */
.iec-live{font-family:${MONO};font-size:11px;letter-spacing:.18em;text-transform:uppercase;color:var(--accent);display:inline-flex;align-items:center;gap:9px}
.iec-dot{width:6px;height:6px;border-radius:50%;background:var(--accent);animation:iecPulse 2.2s ease-out infinite}
@keyframes iecPulse{0%{box-shadow:0 0 0 0 rgba(198,244,50,.5)}70%{box-shadow:0 0 0 13px rgba(198,244,50,0)}100%{box-shadow:0 0 0 0 rgba(198,244,50,0)}}
.iec-q{margin:0;font-weight:600;font-size:clamp(24px,3.3vw,48px);line-height:1.1;letter-spacing:-.022em;max-width:26ch;text-wrap:balance}
.iec-q .w{display:inline-block;transition:color .22s ease,text-shadow .22s ease;color:var(--text)}
.iec-q.speaking .w{color:var(--faint)}
.iec-q.speaking .w.read{color:var(--accent)}
.iec-q.speaking .w.on{color:#FFFFFF;text-shadow:0 0 26px rgba(198,244,50,.55)}
.iec-sub{margin:0;font-size:clamp(15px,1.5vw,19px);color:var(--dim);max-width:46ch;line-height:1.5}
.iec-focus{font-family:${MONO};font-size:11px;letter-spacing:.12em;color:var(--muted);border:1px solid var(--line2);border-radius:999px;padding:5px 11px;text-transform:uppercase}

/* ---------- 麦克风球 ---------- */
.iec-orb{position:relative;width:clamp(168px,21vw,244px);aspect-ratio:1/1;display:grid;place-items:center;cursor:pointer;user-select:none;
  background:none;border:0;padding:0;--lvl:0}
@media (max-width:820px){.iec-orb{width:clamp(140px,44vw,190px)}}
.iec-orb .ring{position:absolute;border-radius:50%;border:1px solid #1F1F23;transition:border-color .4s,opacity .4s}
.iec-orb .r1{inset:0;transform:scale(calc(1 + var(--lvl) * .06))}
.iec-orb .r2{inset:12%;border-color:#2A2A30;transform:scale(calc(1 + var(--lvl) * .10))}
.iec-orb .r3{inset:23%;border:2px solid var(--accent);opacity:.45;transform:scale(calc(1 + var(--lvl) * .16))}
.iec-orb[data-on="true"] .r3{opacity:.85;box-shadow:0 0 70px rgba(198,244,50,.2)}
.iec-orb[data-on="true"] .r1{border-color:#2A2A30}
.iec-core{width:41%;aspect-ratio:1/1;border-radius:50%;background:var(--accent);color:#09090B;display:grid;place-items:center;
  transition:transform .1s linear,box-shadow .4s;box-shadow:0 0 0 0 rgba(198,244,50,.4);transform:scale(calc(1 + var(--lvl) * .12))}
.iec-orb[data-on="true"] .iec-core{animation:iecBreath 2.6s ease-in-out infinite}
@keyframes iecBreath{0%,100%{box-shadow:0 0 0 0 rgba(198,244,50,.35)}50%{box-shadow:0 0 46px 6px rgba(198,244,50,.18)}}
.iec-core svg{width:32%;height:32%}
.iec-orb .otimer{position:absolute;bottom:-4px;font-family:${MONO};font-size:11px;color:var(--dim);letter-spacing:.08em}

/* ---------- 字幕 / 输入 ---------- */
.iec-inputzone{display:flex;flex-direction:column;align-items:center;gap:14px;width:100%;max-width:860px}
.iec-subs{width:100%;min-height:72px;font-size:clamp(16px,1.7vw,20px);line-height:1.6;color:var(--text);text-align:left;
  padding:14px 18px;border-radius:14px;background:#0C0C0F;border:1px solid var(--line);transition:border-color .3s}
.iec-subs[data-empty="true"]{color:var(--faint)}
.iec-subs[data-live="true"]{border-color:rgba(198,244,50,.35)}
.iec-caret{display:inline-block;width:2px;height:1.05em;background:var(--accent);vertical-align:-.18em;margin-left:2px;animation:iecBlink 1.1s step-end infinite}
@keyframes iecBlink{50%{opacity:0}}
.iec-textarea{width:100%;min-height:132px;resize:vertical;padding:14px 16px;border-radius:14px;background:#0C0C0F;border:1px solid var(--line2);
  color:var(--text);font-family:${SANS};font-size:16px;line-height:1.6;outline:none;transition:border-color .25s}
.iec-textarea:focus{border-color:rgba(198,244,50,.5)}
.iec-textarea::placeholder{color:var(--faint)}
.iec-tabs{display:inline-flex;padding:3px;border-radius:12px;border:1px solid var(--line2);background:#0C0C0F;gap:2px}
.iec-tab{height:31px;padding:0 13px;border-radius:9px;border:0;background:transparent;color:var(--dim);font-size:12.5px;cursor:pointer;
  transition:background .22s,color .22s;display:inline-flex;align-items:center;gap:6px}
.iec-tab:hover{color:var(--text)}
.iec-tab.on{background:#27272A;color:var(--text)}
.iec-tab:disabled{opacity:.4;cursor:not-allowed}
.iec-hint{font-size:12px;color:var(--faint);line-height:1.5;max-width:56ch}

/* ---------- 按钮 ---------- */
.iec-btn{height:38px;padding:0 16px;border-radius:10px;border:1px solid #3F3F46;background:transparent;color:var(--text);font-size:13.5px;cursor:pointer;
  display:inline-flex;align-items:center;justify-content:center;gap:8px;transition:background .2s,border-color .2s,transform .12s,color .2s,box-shadow .3s;white-space:nowrap}
.iec-btn:hover:not(:disabled){border-color:#52525B;background:#17171B}
.iec-btn:active:not(:disabled){transform:translateY(1px)}
.iec-btn:disabled{opacity:.4;cursor:not-allowed}
.iec-btn.primary{background:var(--accent);border-color:var(--accent);color:#09090B;font-weight:600;box-shadow:0 0 34px -10px rgba(198,244,50,.5)}
.iec-btn.primary:hover:not(:disabled){background:#D5FF52;border-color:#D5FF52}
.iec-btn.primary:disabled{background:#1D2114;border-color:#2A3120;color:#6C7A3E;box-shadow:none;opacity:1}
.iec-btn.ghost{border-color:transparent;color:var(--dim)}
.iec-btn.ghost:hover:not(:disabled){color:var(--text);background:#17171B}
.iec-btn.big{height:48px;padding:0 26px;font-size:15px;border-radius:12px}
.iec-btn.wide{width:100%}

/* ---------- 右侧 ---------- */
.iec-card{background:var(--panel);border-radius:16px;padding:16px 16px 18px;display:flex;flex-direction:column;gap:14px;transition:border-color .3s}
.iec-card.outline{background:transparent;border:1px solid var(--line2)}
.iec-card .cap{font-size:11.5px;color:var(--dim);letter-spacing:.02em}
.iec-gauge{display:flex;align-items:baseline;gap:7px}
.iec-gauge b{font-size:clamp(46px,5.4vw,66px);font-weight:600;letter-spacing:-.045em;line-height:.92;font-variant-numeric:tabular-nums}
.iec-gauge span{color:var(--dim);font-size:14px}
.iec-meter{display:grid;grid-template-columns:44px 1fr 30px;align-items:center;gap:9px;font-size:12px;color:var(--muted)}
.iec-bar{height:4px;background:#27272A;border-radius:2px;overflow:hidden}
.iec-bar > i{display:block;height:100%;border-radius:2px;background:#F4F4F5;transition:width .8s cubic-bezier(.2,.85,.2,1),background .4s}
.iec-bar > i.accent{background:var(--accent);box-shadow:0 0 12px rgba(198,244,50,.5)}
.iec-mv{font-family:${MONO};font-size:11.5px;color:var(--muted);text-align:right;font-variant-numeric:tabular-nums}
.iec-followup{margin:0;font-size:14.5px;line-height:1.55;color:#E4E4E7}
.iec-quote{font-style:italic;color:var(--text)}
.iec-nextrow{display:flex;align-items:center;justify-content:space-between;gap:10px}
.iec-nextbig{font-size:17px;font-weight:600;letter-spacing:-.01em}
.iec-mini{font-size:11.5px;color:var(--faint);line-height:1.5}

/* ---------- 母语重放 ---------- */
.iec-replay{width:100%;max-width:900px;display:flex;flex-direction:column;gap:12px;text-align:left}
.iec-replayhead{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;margin-bottom:2px}
.iec-badge{font-family:${MONO};font-size:10px;letter-spacing:.16em;text-transform:uppercase;color:var(--accent);
  border:1px solid rgba(198,244,50,.35);border-radius:999px;padding:4px 10px;background:rgba(198,244,50,.07)}
.iec-pair{padding:14px 16px;border-radius:14px;border:1px solid var(--line);background:#0C0C0F;transition:border-color .35s,background .35s}
.iec-pair.on{border-color:rgba(198,244,50,.32);background:#0F1109}
.iec-pair .lbl{font-family:${MONO};font-size:9.5px;letter-spacing:.16em;text-transform:uppercase;color:var(--faint);margin-bottom:7px;display:flex;align-items:center;gap:8px}
.iec-pair .lbl .play{margin-left:auto;border:1px solid var(--line2);background:transparent;color:var(--dim);border-radius:7px;height:24px;padding:0 8px;
  font-size:11px;cursor:pointer;transition:color .2s,border-color .2s}
.iec-pair .lbl .play:hover{color:var(--accent);border-color:rgba(198,244,50,.4)}
.iec-line{margin:0;font-size:clamp(15px,1.55vw,18.5px);line-height:1.62;letter-spacing:-.005em}
.iec-line.orig{color:#9A9AA2}
.iec-line.native{color:var(--text);font-size:clamp(16px,1.7vw,20px);margin-top:9px}
.tok{border-radius:5px;padding:0 1px;transition:background .2s,color .2s,box-shadow .25s,opacity .2s}
.tok.del{background:#3B1D1D;color:#FCA5A5;text-decoration:line-through;text-decoration-thickness:1px;text-decoration-color:rgba(252,165,165,.7);padding:0 5px}
.tok.ins{background:rgba(198,244,50,.12);color:#E6FF8F;font-weight:600;padding:0 3px;
  border-bottom:1.5px solid rgba(198,244,50,.55);box-shadow:inset 0 -1px 0 rgba(198,244,50,.25)}
.tok.lit{background:rgba(198,244,50,.3)!important;color:#FFFFFF!important;border-bottom-color:transparent}
.tok.ins.lit{background:#D9FF5C!important;color:#09090B!important;border-bottom-color:transparent;box-shadow:0 0 24px 0 rgba(198,244,50,.45)}

/* ---------- 错误条目 ---------- */
.iec-list{width:100%;max-width:900px;display:flex;flex-direction:column;gap:8px;text-align:left}
.iec-gi{display:flex;flex-direction:column;gap:6px;padding:12px 14px;border-radius:12px;background:#101013;border:1px solid #1B1B1F;font-size:14px;line-height:1.5;
  animation:iecRise .5s cubic-bezier(.2,.8,.2,1) both}
.iec-gi .top{display:flex;align-items:center;gap:8px}
.iec-gi .tag{font-family:${MONO};font-size:9.5px;letter-spacing:.1em;color:var(--muted);border:1px solid var(--line2);border-radius:6px;padding:2px 6px}
.iec-gi .bad{color:#FCA5A5;text-decoration:line-through;text-decoration-color:rgba(252,165,165,.55)}
.iec-gi .arrow{color:var(--faint);font-size:12px}
.iec-gi .good{color:var(--accent)}
.iec-gi .note{color:var(--dim);font-size:12.5px}
.iec-cov{display:flex;flex-wrap:wrap;gap:6px}
.iec-cov span{font-size:11.5px;padding:4px 9px;border-radius:999px;border:1px solid var(--line2);color:var(--faint)}
.iec-cov span.hit{color:var(--text);border-color:#3F3F46;background:#1B1B20}

/* ---------- 成绩单 ---------- */
.iec-report{position:relative;z-index:1;width:100%;max-width:1060px;margin:0 auto;padding:6px clamp(18px,3vw,40px) 56px;display:flex;flex-direction:column;gap:28px}
.iec-report .hero{display:flex;align-items:flex-end;justify-content:space-between;gap:24px;flex-wrap:wrap;padding-bottom:22px;border-bottom:1px solid var(--line)}
.iec-total{font-size:clamp(66px,10vw,116px);font-weight:600;letter-spacing:-.055em;line-height:.86;font-variant-numeric:tabular-nums}
.iec-total small{font-size:.24em;color:var(--dim);letter-spacing:0;font-weight:500;margin-left:6px}
.iec-grid2{display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:12px}
.iec-qbar{display:flex;flex-direction:column;gap:9px;padding:14px 16px;border-radius:14px;background:var(--panel)}
.iec-qbar .row{display:flex;justify-content:space-between;gap:10px;font-family:${MONO};font-size:10.5px;color:var(--dim);letter-spacing:.08em;text-transform:uppercase}
.iec-qbar .qt{font-size:13.5px;line-height:1.45;color:#E4E4E7}
.iec-phrase{display:flex;flex-direction:column;gap:6px;padding:15px 16px;border-radius:14px;border:1px solid var(--line2);background:#0E0E11;transition:border-color .3s,background .3s}
.iec-phrase:hover{border-color:rgba(198,244,50,.35);background:#101206}
.iec-phrase .en{font-size:15.5px;line-height:1.5;color:var(--text)}
.iec-phrase .zh{font-size:12.5px;color:var(--muted)}
.iec-phrase .why{font-size:11.5px;color:var(--faint);line-height:1.5}
.iec-sectitle{font-family:${MONO};font-size:11px;letter-spacing:.16em;text-transform:uppercase;color:var(--dim)}

/* ---------- 开场 setup ---------- */
.iec-setup{position:relative;z-index:1;flex:1;width:100%;max-width:1140px;margin:0 auto;padding:clamp(8px,3vh,40px) clamp(18px,3vw,40px) 44px;
  display:grid;grid-template-columns:minmax(0,1.12fr) minmax(0,.88fr);gap:clamp(24px,4vw,60px);align-items:center}
@media (max-width:900px){.iec-setup{grid-template-columns:minmax(0,1fr);align-items:start;gap:26px}}
.iec-hero{display:flex;flex-direction:column;justify-content:center;min-width:0}
.iec-kicker{font-family:${MONO};font-size:11px;letter-spacing:.2em;text-transform:uppercase;color:var(--accent);display:flex;align-items:center;gap:9px}
.iec-h1{margin:14px 0 0;font-size:clamp(40px,5.8vw,76px);line-height:.96;letter-spacing:-.045em;font-weight:600}
.iec-setupfoot{display:flex;gap:8px 18px;flex-wrap:wrap;align-items:center;margin-top:clamp(26px,6vh,58px);padding-top:15px;
  border-top:1px solid #1A1A1E;font-family:${MONO};font-size:10px;letter-spacing:.13em;text-transform:uppercase;color:#3F3F46}
.iec-setupfoot b{color:#6B6B74;font-weight:500}
.iec-h1 em{font-style:normal;color:var(--accent)}
.iec-lede{margin:16px 0 0;font-size:clamp(14px,1.4vw,16px);line-height:1.65;color:var(--muted);max-width:44ch}
.iec-setupcard{padding:20px;border-radius:20px;background:#0E0E11;border:1px solid var(--line2);display:flex;flex-direction:column;gap:18px;
  box-shadow:0 40px 120px -60px rgba(198,244,50,.35)}
.iec-field{display:flex;flex-direction:column;gap:9px}
.iec-field .cap{font-size:11.5px;color:var(--dim)}
.iec-roles{display:grid;grid-template-columns:repeat(auto-fit,minmax(96px,1fr));gap:7px}
.iec-role{padding:11px 10px;border-radius:11px;border:1px solid var(--line2);background:transparent;color:var(--muted);cursor:pointer;
  display:flex;flex-direction:column;gap:3px;align-items:flex-start;transition:border-color .25s,background .25s,color .25s,transform .15s}
.iec-role:hover{border-color:#52525B;color:var(--text)}
.iec-role:active{transform:translateY(1px)}
.iec-role.on{border-color:var(--accent);background:rgba(198,244,50,.1);color:var(--text)}
.iec-role .idx{font-family:${MONO};font-size:9.5px;letter-spacing:.12em;color:var(--faint)}
.iec-role.on .idx{color:var(--accent)}
.iec-role .zh{font-size:13.5px;font-weight:500}
.iec-seg{display:grid;grid-template-columns:repeat(3,1fr);gap:7px}
.iec-seg button{height:36px;border-radius:10px;border:1px solid var(--line2);background:transparent;color:var(--muted);font-size:13px;cursor:pointer;transition:all .22s}
.iec-seg button:hover{color:var(--text);border-color:#52525B}
.iec-seg button.on{border-color:var(--accent);background:rgba(198,244,50,.1);color:var(--text);font-weight:500}
.iec-strip{display:flex;flex-wrap:wrap;gap:7px}

/* ---------- 状态 ---------- */
.iec-thinking{display:flex;flex-direction:column;align-items:center;gap:16px;padding:clamp(40px,10vh,90px) 0}
.iec-dots{display:inline-flex;gap:6px}
.iec-dots i{width:7px;height:7px;border-radius:50%;background:var(--accent);animation:iecBounce 1.25s ease-in-out infinite}
.iec-dots i:nth-child(2){animation-delay:.14s;opacity:.75}
.iec-dots i:nth-child(3){animation-delay:.28s;opacity:.5}
@keyframes iecBounce{0%,80%,100%{transform:translateY(0)}40%{transform:translateY(-7px)}}
.iec-skel{height:13px;border-radius:7px;background:linear-gradient(90deg,#131316 0%,#1E1E23 50%,#131316 100%);background-size:220% 100%;animation:iecShimmer 1.7s linear infinite}
@keyframes iecShimmer{0%{background-position:120% 0}100%{background-position:-20% 0}}
.iec-error{margin:0;padding:13px 15px;border-radius:12px;background:#1A0F0F;border:1px solid #3B1D1D;color:#FCA5A5;font-size:13px;line-height:1.55;
  display:flex;align-items:flex-start;gap:10px;text-align:left}
.iec-error button{margin-left:auto;flex:none}
.iec-dark{display:flex;flex-direction:column;align-items:center;gap:14px;padding:56px 24px;text-align:center;color:var(--muted)}
.iec-toast{position:fixed;left:50%;bottom:26px;transform:translateX(-50%);z-index:20;max-width:min(560px,90vw);
  background:#18181B;border:1px solid var(--line2);border-radius:12px;padding:11px 16px;font-size:13px;color:var(--text);
  box-shadow:0 24px 60px -20px rgba(0,0,0,.9);animation:iecRise .35s cubic-bezier(.2,.8,.2,1) both}
.iec-toast b{color:var(--accent);font-weight:600}
.iec-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}
.iec-busybar{position:fixed;top:0;left:0;right:0;height:2px;z-index:30;background:rgba(198,244,50,.12);overflow:hidden}
.iec-busybar i{display:block;height:100%;width:38%;background:linear-gradient(90deg,transparent,var(--accent),transparent);animation:iecSweep 1.25s ease-in-out infinite}
@keyframes iecSweep{0%{transform:translateX(-100%)}100%{transform:translateX(300%)}}
@media (prefers-reduced-motion:reduce){
  .iec-root *{animation-duration:.001ms!important;animation-iteration-count:1!important;transition-duration:.05ms!important}
}
`

    /* ====================================================================== */
    /*  工具                                                                  */
    /* ====================================================================== */

    const clamp = (n, a, b) => Math.min(b, Math.max(a, n))
    const round1 = (n) => Math.round(n * 10) / 10
    const fmt = (n) => (isFinite(n) ? (Math.round(n * 10) / 10).toFixed(1) : '—')
    const sxx = (n) => (isFinite(n) && n > 0 ? String(Math.round(n)) : '—')

    // 逐词切分：把标点留在词上，便于「原句 ↔ 母语版」逐词对照
    function tokenize(text) {
      return String(text || '').trim().split(/\s+/).filter(Boolean)
    }

    // 数字和英文数词、识别器的序数写法视为同一个词（5 = five，2nd = second），不算用户的错
    const NUM_WORDS = { 0: 'zero', 1: 'one', 2: 'two', 3: 'three', 4: 'four', 5: 'five', 6: 'six', 7: 'seven', 8: 'eight', 9: 'nine', 10: 'ten', 11: 'eleven', 12: 'twelve', 15: 'fifteen', 20: 'twenty', 30: 'thirty', 50: 'fifty', 100: 'hundred', '1st': 'first', '2nd': 'second', '3rd': 'third' }
    const norm = (t) => {
      const k = String(t || '').toLowerCase().replace(/[^a-z0-9']/g, '').replace(/^(\d+),?(\d*)$/, '$1$2')
      return NUM_WORDS[k] || k
    }

    // LCS 逐词比对 → { before: [{w, changed}], after: [{w, changed}] }
    function diffWords(aText, bText) {
      const A = tokenize(aText)
      const B = tokenize(bText)
      const n = A.length
      const m = B.length
      const dp = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(0))
      for (let i = n - 1; i >= 0; i--) {
        for (let j = m - 1; j >= 0; j--) {
          dp[i][j] = norm(A[i]) === norm(B[j]) && norm(A[i]) !== ''
            ? dp[i + 1][j + 1] + 1
            : Math.max(dp[i + 1][j], dp[i][j + 1])
        }
      }
      const before = A.map((w) => ({ w, changed: true }))
      const after = B.map((w) => ({ w, changed: true }))
      let i = 0
      let j = 0
      while (i < n && j < m) {
        if (norm(A[i]) === norm(B[j]) && norm(A[i]) !== '') {
          before[i].changed = false
          after[j].changed = false
          i++
          j++
        } else if (dp[i + 1][j] >= dp[i][j + 1]) {
          i++
        } else {
          j++
        }
      }
      return { before, after, identical: before.every((t) => !t.changed) && after.every((t) => !t.changed) }
    }

    function canRecord() {
      return typeof navigator !== 'undefined' && navigator.mediaDevices && typeof navigator.mediaDevices.getUserMedia === 'function'
        && typeof window.AudioContext !== 'undefined'
    }

    function encodeWav(samples, rate) {
      const buf = new ArrayBuffer(44 + samples.length * 2)
      const v = new DataView(buf)
      const w = (o, s) => { for (let i = 0; i < s.length; i++) v.setUint8(o + i, s.charCodeAt(i)) }
      w(0, 'RIFF'); v.setUint32(4, 36 + samples.length * 2, true); w(8, 'WAVE'); w(12, 'fmt ')
      v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, rate, true)
      v.setUint32(28, rate * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); w(36, 'data'); v.setUint32(40, samples.length * 2, true)
      for (let i = 0; i < samples.length; i++) {
        const s = Math.max(-1, Math.min(1, samples[i]))
        v.setInt16(44 + i * 2, s < 0 ? s * 0x8000 : s * 0x7fff, true)
      }
      const bytes = new Uint8Array(buf)
      let bin = ''
      for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000))
      return btoa(bin)
    }

    function concatChunks(chunks) {
      const len = chunks.reduce((n, c) => n + c.length, 0)
      const all = new Float32Array(len)
      let o = 0
      for (const c of chunks) { all.set(c, o); o += c.length }
      return all
    }

    // 导入录音：任意音频 → 16k 单声道 Float32
    async function decodeToMono16k(file) {
      const arrayBuf = await file.arrayBuffer()
      const AC = window.AudioContext || window.webkitAudioContext
      const tmp = new AC()
      const decoded = await new Promise((resolve, reject) => {
        const p = tmp.decodeAudioData(arrayBuf, resolve, reject)
        if (p && typeof p.then === 'function') p.then(resolve, reject)
      })
      try { tmp.close() } catch (e) {}
      const frames = Math.max(1, Math.ceil(decoded.duration * 16000))
      const off = new (window.OfflineAudioContext || window.webkitOfflineAudioContext)(1, frames, 16000)
      const src = off.createBufferSource()
      src.buffer = decoded
      src.connect(off.destination)
      src.start(0)
      const rendered = await off.startRendering()
      return rendered.getChannelData(0)
    }

    /* ---------------- 朗读（speechSynthesis） ---------------- */

    const synth = typeof window !== 'undefined' ? window.speechSynthesis : null
    let voicesCache = []

    function loadVoices() {
      if (!synth) return []
      try {
        const list = synth.getVoices() || []
        if (list.length) voicesCache = list
      } catch (e) {}
      return voicesCache
    }
    loadVoices()

    const VOICE_PREFERENCE = ['samantha', 'ava', 'allison', 'serena', 'karen', 'moira', 'google us english', 'microsoft aria', 'microsoft jenny']

    function pickVoice() {
      const voices = voicesCache.length ? voicesCache : loadVoices()
      const en = voices.filter((v) => /^en(-|_)?/i.test(v.lang || ''))
      if (!en.length) return null
      const us = en.filter((v) => /en[-_]US/i.test(v.lang))
      const pool = us.length ? us : en
      for (const want of VOICE_PREFERENCE) {
        const hit = pool.find((v) => String(v.name || '').toLowerCase().indexOf(want) > -1)
        if (hit) return hit
      }
      return pool.find((v) => v.localService) || pool[0]
    }

    function stopSpeaking() {
      if (!synth) return
      try { synth.cancel() } catch (e) {}
    }

    // 读一串词，按 onboundary 逐词点亮；引擎不报 boundary 时用节拍兜底。
    // onToken(index) / onDone()
    function speakTokens(tokens, opts) {
      const o = opts || {}
      if (!synth || !tokens.length || typeof window.SpeechSynthesisUtterance !== 'function') {
        if (o.onDone) o.onDone()
        return () => {}
      }
      stopSpeaking()
      const text = tokens.join(' ')
      const starts = []
      let acc = 0
      for (const t of tokens) { starts.push(acc); acc += t.length + 1 }

      const u = new window.SpeechSynthesisUtterance(text)
      u.lang = 'en-US'
      u.rate = clamp(o.rate || 0.95, 0.5, 1.6)
      u.pitch = 1
      const v = pickVoice()
      if (v) u.voice = v

      let idx = -1
      let ticker = 0
      let sawBoundary = false
      let done = false

      const emit = (i) => {
        if (i === idx) return
        idx = i
        if (o.onToken) o.onToken(i)
      }
      const finish = () => {
        if (done) return
        done = true
        clearInterval(ticker)
        if (o.onToken) o.onToken(tokens.length)
        if (o.onDone) o.onDone()
      }

      u.onboundary = (e) => {
        sawBoundary = true
        const ci = typeof e.charIndex === 'number' ? e.charIndex : 0
        let i = 0
        while (i + 1 < starts.length && starts[i + 1] <= ci) i++
        emit(i)
      }
      u.onstart = () => {
        emit(0)
        // 有的引擎不发 boundary（Electron/某些系统音库），500ms 后开始按节拍走
        setTimeout(() => {
          if (sawBoundary || done) return
          const per = 330 / (u.rate || 1)
          clearInterval(ticker)
          ticker = setInterval(() => {
            if (idx + 1 >= tokens.length) { clearInterval(ticker); return }
            emit(idx + 1)
          }, per)
        }, 500)
      }
      u.onend = finish
      u.onerror = finish
      try { synth.speak(u) } catch (e) { finish() }
      return () => { try { synth.cancel() } catch (e) {} finish() }
    }
    if (synth && typeof synth.addEventListener === 'function') synth.addEventListener('voiceschanged', loadVoices)
    else if (synth) synth.onvoiceschanged = loadVoices

    const sum = (arr) => arr.reduce((a, b) => a + b, 0)

    /* 数字滚动 */
    function useCountUp(value, ms) {
      const [v, setV] = useState(value || 0)
      const fromRef = useRef(value || 0)
      useEffect(() => {
        const from = fromRef.current
        const to = value || 0
        if (from === to) { setV(to); return }
        const t0 = performance.now()
        const dur = ms || 620
        let raf = 0
        const step = (t) => {
          const k = clamp((t - t0) / dur, 0, 1)
          const e = 1 - Math.pow(1 - k, 3)
          setV(from + (to - from) * e)
          if (k < 1) raf = requestAnimationFrame(step)
          else fromRef.current = to
        }
        raf = requestAnimationFrame(step)
        return () => cancelAnimationFrame(raf)
      }, [value])
      return v
    }

    /* ====================================================================== */
    /*  录音（16k 单声道 + 每 1.2 秒准实时转写）                              */
    /* ====================================================================== */

    function useRecorder(rpc, handlers) {
      const hRef = useRef(handlers)
      hRef.current = handlers
      const st = useRef({ session: 0, chunks: [], inFlight: false })
      const [recording, setRecording] = useState(false)
      const [level, setLevel] = useState(0)
      const [seconds, setSeconds] = useState(0)
      const [transcribing, setTranscribing] = useState(false)
      const alive = useRef(true)

      const teardown = useCallback((silent) => {
        const s = st.current
        clearInterval(s.timer)
        clearInterval(s.tick)
        if (s.raf) cancelAnimationFrame(s.raf)
        s.raf = 0
        try { s.proc && s.proc.disconnect() } catch (e) {}
        try { s.src && s.src.disconnect() } catch (e) {}
        try { s.stream && s.stream.getTracks().forEach((t) => t.stop()) } catch (e) {}
        try { s.ac && s.ac.close() } catch (e) {}
        s.proc = null
        s.src = null
        s.stream = null
        s.ac = null
        setLevel(0)
        setSeconds(0)
        if (!silent) setRecording(false)
      }, [])

      useEffect(() => () => { alive.current = false; teardown(true) }, [teardown])

      const stop = useCallback(async (silent) => {
        const s = st.current
        if (!s.started) { teardown(silent); return }
        s.started = false
        const session = s.session
        const chunks = s.chunks
        s.chunks = []
        const rate = s.rate || 16000
        teardown(false)
        const pcm = chunks.length ? concatChunks(chunks) : new Float32Array(0)
        if (silent) return
        if (pcm.length < 2400) {
          const cb = hRef.current
          if (cb && cb.onUnavailable) cb.onUnavailable('这次没听到声音，再说一遍，或者直接打字。')
          return
        }
        setTranscribing(true)
        try {
          const r = await rpc('transcribe', { wav: encodeWav(pcm, rate) })
          if (!alive.current) return
          const cb = hRef.current
          if (r && r.unavailable) cb.onUnavailable && cb.onUnavailable(r.reason || '本地识别不可用')
          else if (cb.onFinal) cb.onFinal(String((r && r.text) || '').trim())
        } catch (e) {
          const cb = hRef.current
          if (cb && cb.onUnavailable) cb.onUnavailable('转写失败：' + ((e && e.message) || e))
        } finally {
          if (alive.current) setTranscribing(false)
        }
        void session
      }, [rpc, teardown])

      const start = useCallback(async () => {
        const s = st.current
        const cb = hRef.current
        if (s.started) return
        if (!canRecord()) {
          cb.onUnavailable && cb.onUnavailable('这个环境没有麦克风接口，可以导入录音或打字。')
          return
        }
        s.session += 1
        const session = s.session
        let stream = null
        // 开口前先让面试官闭嘴：否则麦克风会把朗读的尾巴也录进去
        try { if (typeof speechSynthesis !== 'undefined' && speechSynthesis.speaking) { speechSynthesis.cancel(); await new Promise((r) => setTimeout(r, 250)) } } catch {}
        try {
          const gum = navigator.mediaDevices.getUserMedia({
            audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true, autoGainControl: true }
          })
          // getUserMedia 4 秒没反应就放弃，流程不能卡死
          const timeout = new Promise((_, reject) => {
            s.micTimer = setTimeout(() => reject(new Error('MIC_TIMEOUT')), MIC_TIMEOUT_MS)
          })
          try {
            stream = await Promise.race([gum, timeout])
          } finally {
            clearTimeout(s.micTimer)
          }
          gum.then((late) => {
            if (late !== stream) late.getTracks().forEach((t) => t.stop())
          }).catch(() => {})
        } catch (e) {
          const denied = e && e.name && /NotAllowed|Security/i.test(e.name)
          const why = e && e.message === 'MIC_TIMEOUT' ? '麦克风 4 秒没有响应' : denied ? '麦克风没有授权' : '麦克风不可用'
          cb.onUnavailable && cb.onUnavailable(why + '，可以导入录音或打字。')
          return
        }
        if (!alive.current) { stream.getTracks().forEach((t) => t.stop()); return }

        const AC = window.AudioContext || window.webkitAudioContext
        let ac
        try {
          ac = new AC({ sampleRate: 16000 })
        } catch (e) {
          ac = new AC()
        }
        const src = ac.createMediaStreamSource(stream)
        const proc = ac.createScriptProcessor(4096, 1, 1)
        const analyser = ac.createAnalyser()
        analyser.fftSize = 1024
        const buf = new Float32Array(analyser.fftSize)

        s.ac = ac
        s.src = src
        s.stream = stream
        s.proc = proc
        s.rate = ac.sampleRate || 16000
        s.chunks = []
        s.started = true
        s.t0 = Date.now()

        proc.onaudioprocess = (e) => {
          if (!s.started) return
          s.chunks.push(new Float32Array(e.inputBuffer.getChannelData(0)))
        }
        src.connect(proc)
        proc.connect(ac.destination)
        src.connect(analyser)

        setRecording(true)

        // 音量 → 麦克风球呼吸
        const tick = () => {
          if (!s.started) return
          analyser.getFloatTimeDomainData(buf)
          let peak = 0
          for (let i = 0; i < buf.length; i++) peak = Math.max(peak, Math.abs(buf[i]))
          setLevel(clamp(peak * 3.2, 0, 1))
          setSeconds(Math.round((Date.now() - s.t0) / 1000))
          s.raf = requestAnimationFrame(tick)
        }
        s.raf = requestAnimationFrame(tick)

        // 每 1.2 秒把已录音频送一次转写 → 字幕式实时显示
        s.timer = setInterval(() => {
          if (!s.started || s.inFlight || !s.chunks.length) return
          // 录得越久音频越大：超过 45 秒后改成每 2.4 秒转一次
          const elapsed = Date.now() - s.t0
          if (elapsed > 45000 && s.lastAt && Date.now() - s.lastAt < 2300) return
          s.lastAt = Date.now()
          s.inFlight = true
          const pcm = concatChunks(s.chunks)
          const b64 = encodeWav(pcm, s.rate)
          const mine = session
          rpc('transcribe', { wav: b64 })
            .then((r) => {
              if (!alive.current || mine !== s.session || !s.started) return
              if (r && r.unavailable) {
                s.started = false
                stopSafe()
                cb.onUnavailable && cb.onUnavailable(r.reason || '本地识别不可用')
                return
              }
              if (r && r.text) {
                cb.onPartial && cb.onPartial(String(r.text).trim())
              }
            })
            .catch(() => {})
            .finally(() => { s.inFlight = false })
        }, PARTIAL_MS)

        // 超过 3 分钟自动收尾
        s.tick = setInterval(() => {
          if (Date.now() - s.t0 > MAX_RECORD_MS) {
            cb.onUnavailable && cb.onUnavailable('已经录了 3 分钟，先按停止评分。')
            stopSafe()
          }
        }, 1000)

        function stopSafe() {
          if (s.started) stop(false)
        }
      }, [rpc, stop])

      return { start, stop, recording, level, seconds, transcribing }
    }

    /* ====================================================================== */
    /*  原子组件                                                              */
    /* ====================================================================== */

    function Btn({ children, variant, onClick, disabled, title, wide, big, style, type }) {
      const cls = ['iec-btn']
      if (variant) cls.push(variant)
      if (wide) cls.push('wide')
      if (big) cls.push('big')
      return h('button', { className: cls.join(' '), onClick, disabled, title, type: type || 'button', style }, children)
    }

    function Tag({ children, hot }) {
      return h('span', { className: 'iec-tag' + (hot ? ' hot' : '') }, children)
    }

    function MicIcon({ size }) {
      return h('svg', { width: size || 18, height: size || 18, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round' },
        h('rect', { x: 9, y: 3, width: 6, height: 11, rx: 3 }),
        h('path', { d: 'M5 11a7 7 0 0 0 14 0' }),
        h('path', { d: 'M12 18v3' })
      )
    }

    function PlayIcon({ size }) {
      return h('svg', { width: size || 14, height: size || 14, viewBox: '0 0 24 24', fill: 'currentColor' }, h('path', { d: 'M8 5v14l11-7z' }))
    }

    function StopIcon({ size }) {
      return h('svg', { width: size || 14, height: size || 14, viewBox: '0 0 24 24', fill: 'currentColor' }, h('rect', { x: 6, y: 6, width: 12, height: 12, rx: 2 }))
    }

    function RefreshIcon({ size }) {
      return h('svg', { width: size || 14, height: size || 14, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round' },
        h('path', { d: 'M3 12a9 9 0 0 1 15.5-6.2M21 4v5h-5' }),
        h('path', { d: 'M21 12a9 9 0 0 1-15.5 6.2M3 20v-5h5' })
      )
    }

    function Thinking({ text }) {
      return h('div', { className: 'iec-thinking' },
        h('div', { className: 'iec-dots' }, h('i', null), h('i', null), h('i', null)),
        h('div', { style: { fontSize: 15, color: '#A1A1AA' } }, text),
        h('div', { style: { width: 220, display: 'flex', flexDirection: 'column', gap: 8 } },
          h('div', { className: 'iec-skel', style: { width: '100%' } }),
          h('div', { className: 'iec-skel', style: { width: '78%' } }),
          h('div', { className: 'iec-skel', style: { width: '58%' } })
        )
      )
    }

    function ErrorBar({ message, onRetry }) {
      if (!message) return null
      return h('div', { className: 'iec-error' },
        h('span', { style: { flex: 1 } }, message),
        onRetry ? h(Btn, { variant: 'ghost', onClick: onRetry }, '重试') : null
      )
    }

    function Gauge({ score, delta }) {
      const v = useCountUp(score || 0)
      return h('div', { className: 'iec-gauge' },
        h('b', null, fmt(v)),
        h('span', null, '/ 10'),
        delta ? h('span', { style: { marginLeft: 'auto', color: ACCENT, fontFamily: MONO, fontSize: 12 } }, (delta > 0 ? '▲ ' : '▼ ') + fmt(Math.abs(delta))) : null
      )
    }

    function Meters({ fb, type }) {
      const rows = [
        { label: '流利度', v: fb ? fb.fluency : 0, accent: true },
        { label: '表达', v: fb ? fb.expression : 0 },
        { label: type === 'behavioral' ? 'STAR' : '技术点', v: fb ? (type === 'behavioral' ? fb.star : fb.technical) : 0 }
      ]
      return h('div', { style: { display: 'flex', flexDirection: 'column', gap: 10 } },
        rows.map((r) => h('div', { key: r.label, className: 'iec-meter' },
          h('span', { style: { width: 44 } }, r.label),
          h('div', { className: 'iec-bar' }, h('i', { className: r.accent ? 'accent' : '', style: { width: clamp((r.v || 0) * 10, 0, 100) + '%' } })),
          h('span', { className: 'iec-mv' }, sxx(r.v))
        ))
      )
    }

    function Orb({ on, level, seconds, onClick, disabled, label }) {
      return h('button', {
        className: 'iec-orb',
        'data-on': on ? 'true' : 'false',
        onClick: disabled ? undefined : onClick,
        disabled,
        style: { '--lvl': String(clamp(level || 0, 0, 1)) },
        title: label || (on ? '按一下停止并评分' : '按一下开始说'),
        'aria-label': label || (on ? '停止录音' : '开始录音')
      },
        h('span', { className: 'ring r1' }),
        h('span', { className: 'ring r2' }),
        h('span', { className: 'ring r3' }),
        h('span', { className: 'iec-core' }, on ? h(StopIcon, { size: 26 }) : h(MicIcon, { size: 34 })),
        on ? h('span', { className: 'otimer' }, Math.floor((seconds || 0) / 60) + ':' + String((seconds || 0) % 60).padStart(2, '0')) : null
      )
    }

    /* ====================================================================== */
    /*  开场（选岗位 / 难度 → 开始）                                          */
    /* ====================================================================== */

    function Setup({ cfg, role, level, onRole, onLevel, onStart, busy, err, onRetry }) {
      const sttOff = !!(cfg && cfg.stt && cfg.stt.available === false)
      const prog = (cfg && cfg.progress) || { sessions: 0, weakPoints: [] }
      const roles = (cfg && cfg.roles) || []
      const levels = (cfg && cfg.levels) || []

      return h('div', { className: 'iec-setup' },
        h('div', { className: 'iec-hero iec-rise' },
          h('div', { className: 'iec-kicker' }, h('span', { className: 'iec-dot' }), 'NIGHT INTERVIEW ROOM'),
          h('h1', { className: 'iec-h1' }, '今晚，练一场', h('br'), '英文', h('em', null, '技术面试'), '。'),
          h('p', { className: 'iec-lede' },
            '三道题、一次追问、逐词纠错。你开口，面试官按真实标准打分，再把你这句话改写成母语工程师的说法——只换表达，不换经历。'
          ),
          h('div', { className: 'iec-strip', style: { marginTop: 24 } },
            prog.sessions
              ? [
                  h(Tag, { key: 'n' }, '练过 ' + prog.sessions + ' 场'),
                  h(Tag, { key: 'a' }, '平均 ' + fmt(prog.avg) + ' 分'),
                  ...(prog.weakPoints || []).slice(0, 3).map((w) => h(Tag, { key: w.tag, hot: true }, w.tag + ' ×' + w.count))
                ]
              : [h(Tag, { key: 'first' }, '第一场 · 先摸个底')]
          ),
          prog.lastAt
            ? h('p', { style: { fontSize: 12, color: '#52525B', marginTop: 14, fontFamily: MONO } },
                '上一场 ' + (() => { const d = new Date(prog.lastAt); const z = (n) => String(n).padStart(2, '0'); return isNaN(d) ? String(prog.lastAt) : `${d.getMonth() + 1}月${d.getDate()}日 ${z(d.getHours())}:${z(d.getMinutes())}` })() + ' · ' + fmt(prog.lastTotal) + ' 分')
            : null,

          h('div', { className: 'iec-setupfoot' },
            h('span', null, h('b', null, 'EN-US'), ' · Samantha'),
            h('span', null, h('b', null, 'LOCAL'), ' · 音频不出本机'),
            h('span', null, h('b', null, '3 题'), ' · 1 次追问 · 逐词纠错')
          )
        ),

        h('div', { className: 'iec-setupcard iec-rise', style: { animationDelay: '90ms' } },
          h('div', { className: 'iec-field' },
            h('span', { className: 'cap' }, '岗位'),
            h('div', { className: 'iec-roles' },
              roles.map((r, i) => h('button', {
                key: r.id,
                className: 'iec-role' + (role === r.id ? ' on' : ''),
                onClick: () => onRole(r.id),
                type: 'button'
              },
                h('span', { className: 'idx' }, String(i + 1).padStart(2, '0')),
                h('span', { className: 'zh' }, r.zh)
              ))
            )
          ),

          h('div', { className: 'iec-field' },
            h('span', { className: 'cap' }, '难度'),
            h('div', { className: 'iec-seg' },
              levels.map((l) => h('button', {
                key: l.id,
                className: level === l.id ? 'on' : '',
                onClick: () => onLevel(l.id),
                type: 'button'
              }, l.zh))
            )
          ),

          err ? h(ErrorBar, { message: err, onRetry: onRetry }) : null,

          h('div', { style: { display: 'flex', flexDirection: 'column', gap: 10 } },
            h(Btn, { variant: 'primary', big: true, wide: true, onClick: onStart, disabled: !!busy },
              busy === 'plan' ? '面试官在想题…' : '开始面试'),
            h('div', { className: 'iec-mini', style: { textAlign: 'center' } },
              '本场 3 题 · 约 8 分钟 · 每题一次追问')
          ),

          sttOff
            ? h('div', { className: 'iec-mini', style: { borderTop: '1px solid #1F1F23', paddingTop: 12 } },
                '没检测到本地语音识别（需要 macOS 26 且已编译 bin/iec-transcribe）。这一场用打字作答，麦克风和导入会隐藏。')
            : null
        )
      )
    }

    /* ====================================================================== */
    /*  成绩单                                                                */
    /* ====================================================================== */

    function scoreOf(fb) {
      if (!fb) return { fluency: 0, expression: 0, technical: 0, star: 0 }
      return { fluency: fb.fluency, expression: fb.expression, technical: fb.technical, star: fb.star }
    }

    function Report({ r, cfg, roleZh, levelZh, onAgain, onSetup }) {
      const total = useCountUp(r.total || 0)
      const prog = r.progress || {}
      const typeLabel = (cfg && cfg.typeLabel) || {}
      return h('div', { className: 'iec-report iec-fadein' },
        h('div', { className: 'hero' },
          h('div', null,
            h('div', { className: 'iec-sectitle' }, '本场成绩 · ' + roleZh + ' · ' + levelZh),
            h('div', { className: 'iec-total', style: { marginTop: 10 } }, fmt(total), h('small', null, '/ 10')),
            h('div', { style: { fontSize: 13, color: '#8B8B94', marginTop: 10, display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' } },
              prog.sessions ? '累计 ' + prog.sessions + ' 场，平均 ' + fmt(prog.avg) + ' 分' : '已记进长期记忆',
              prog.trendDelta
                ? h('span', { style: { fontFamily: MONO, fontSize: 12, color: ACCENT } },
                    (prog.trendDelta > 0 ? '▲ 最近 3 场 ' : '▼ 最近 3 场 ') + fmt(Math.abs(prog.trendDelta)))
                : null
            )
          ),
          h('div', { style: { display: 'flex', gap: 10, flexWrap: 'wrap' } },
            h(Btn, { variant: 'primary', big: true, onClick: onAgain }, '再来一场'),
            h(Btn, { big: true, onClick: onSetup }, '换岗位')
          )
        ),

        h('div', null,
          h('div', { className: 'iec-sectitle', style: { marginBottom: 12 } }, '每题分数'),
          h('div', { className: 'iec-grid2' },
            (r.perQuestion || []).map((q) => h('div', { key: q.index, className: 'iec-qbar' },
              h('div', { className: 'row' },
                h('span', null, 'Q0' + q.index + ' · ' + (typeLabel[q.type] || q.type)),
                h('span', { style: { color: ACCENT, fontSize: 13, letterSpacing: 0 } }, fmt(q.total))
              ),
              h('div', { className: 'qt' }, q.question),
              h(Meters, { fb: q.scores, type: q.type })
            ))
          )
        ),

        h('div', null,
          h('div', { className: 'iec-sectitle', style: { marginBottom: 12 } }, '这场最常犯的 3 类错误'),
          (r.topErrors || []).length
            ? h('div', { className: 'iec-grid2' },
                r.topErrors.map((e) => h('div', { key: e.tag, className: 'iec-qbar' },
                  h('div', { className: 'row' },
                    h('span', null, e.tag),
                    h('span', { style: { color: '#FCA5A5', fontSize: 12, letterSpacing: 0 } }, '×' + e.count)
                  ),
                  h('div', { className: 'iec-bar' },
                    h('i', { style: { width: Math.min(100, (e.count / Math.max(1, (r.topErrors[0] || {}).count || 1)) * 100) + '%', background: '#FCA5A5' } })
                  ),
                  h('div', { className: 'iec-mini' }, '下一场出题会专门往这类题上压。')
                ))
              )
            : h('div', { className: 'iec-mini' }, '这场没有记录到明确的语法错误，保持住。')
        ),

        h('div', null,
          h('div', { className: 'iec-sectitle', style: { marginBottom: 12 } }, '这 5 个表达背下来'),
          h('div', { className: 'iec-grid2' },
            (r.phrases || []).map((p, i) => h('div', { key: i, className: 'iec-phrase' },
              h('div', { className: 'en' }, p.en),
              p.zh ? h('div', { className: 'zh' }, p.zh) : null,
              p.why ? h('div', { className: 'why' }, p.why) : null,
              h('button', {
                className: 'iec-btn ghost',
                style: { alignSelf: 'flex-start', height: 26, padding: '0 9px', fontSize: 11.5, marginTop: 2 },
                onClick: () => speakTokens(tokenize(p.en), { rate: 0.95 })
              }, '朗读')
            ))
          )
        )
      )
    }

    /* ====================================================================== */
    /*  三栏零件                                                              */
    /* ====================================================================== */

    function Header({ cfg, phase, meta, onFinish, onSetup }) {
      const model = (cfg && cfg.model) || '未选择模型'
      return h('header', { className: 'iec-head' },
        h('div', { className: 'iec-brand' },
          h('span', { className: 'iec-logo' }, 'IE'),
          h('span', { className: 'iec-title' }, '英文面试官'),
          meta ? h('span', { className: 'iec-meta' }, meta) : null
        ),
        h('div', { className: 'iec-headright' },
          h('span', { className: 'iec-modelchip', title: model }, 'MODEL ' + model),
          phase === 'interview'
            ? h(Btn, { onClick: onFinish }, '结束面试')
            : phase === 'report'
              ? h(Btn, { onClick: onSetup }, '回到开场')
              : null
        )
      )
    }

    function LeftColumn({ questions, qi, view, weakPoints, cfg }) {
      return h('div', { className: 'iec-left' },
        h('nav', { className: 'iec-steps', 'aria-label': '题目进度' },
          questions.map((q, i) => {
            const live = i === qi
            const done = !!q.feedback
            return h('div', {
              key: i,
              className: 'iec-step' + (live ? ' live' : '') + (done && !live ? ' done' : '')
            },
              h('div', { className: 'no' },
                h('span', null, 'Q' + String(i + 1).padStart(2, '0')),
                h('b', null, live && !done ? (view === 'review' ? 'REVIEW' : 'LIVE') : done ? fmt(q.total) : '—')
              ),
              h('div', { className: 't' }, q.question)
            )
          })
        ),
        h(Memo, { weakPoints, cfg, compact: true })
      )
    }

    function Memo({ weakPoints, cfg, compact }) {
      const weak = weakPoints || []
      return h('div', { className: 'iec-memo' },
        h('span', { className: 'cap' }, '长期记忆里的老毛病'),
        weak.length
          ? h('div', { className: 'iec-tags' }, weak.slice(0, compact ? 4 : 6).map((w) => h(Tag, { key: w.tag, hot: w.count >= 3 }, w.tag + ' ×' + w.count)))
          : h('span', { className: 'iec-mini' }, '还没有记录。这场结束就会生成。'),
        weak[0] && weak[0].sample
          ? h('span', { className: 'iec-mini', style: { fontStyle: 'italic' } }, '最近一次：' + weak[0].sample)
          : null,
        cfg && cfg.stt && cfg.stt.available === false
          ? h('span', { className: 'iec-mini' }, '语音识别不可用，本场打字作答。')
          : null
      )
    }

    function RightPanel({ q, view, cfg, busy, questions }) {
      const fb = q && q.feedback
      const total = fb ? fb.total : 0
      return h('aside', { className: 'iec-right' },
        h('div', { className: 'iec-card' },
          h('span', { className: 'cap' }, '实时估分'),
          h(Gauge, { score: total }),
          h(Meters, { fb: fb ? scoreOf(fb) : null, type: q ? q.type : 'technical' })
        ),

        h('div', { className: 'iec-card outline' }, 
          h('span', { className: 'cap' }, '面试官正在想的追问'),
          q && q.followup
            ? h('p', { className: 'iec-followup iec-quote' }, '“' + q.followup + '”')
            : h('p', { className: 'iec-followup', style: { color: '#52525B' } },
                busy === 'evaluate' ? '让我先听完你这句…' : view === 'review' ? '这一题不追问了。' : '等你说完再决定。')
        ),

        h('div', { className: 'iec-card outline' },
          h('div', { className: 'iec-nextrow' },
            h('div', { style: { display: 'flex', flexDirection: 'column', gap: 3 } },
              h('span', { className: 'cap' }, '下一场'),
              h('span', { className: 'iec-nextbig' }, (cfg && cfg.nextSession) || '工作日 08:30')
            ),
            h('span', { className: 'iec-mini' }, '桌面通知')
          ),
          h('span', { className: 'iec-mini' }, '在龙虾里建一个工作日 08:30 的定时任务，让我把当天的题推给你。')
        ),

        h('div', { className: 'iec-card outline' },
          h('span', { className: 'cap' }, '本场进度'),
          h('div', { style: { display: 'flex', justifyContent: 'space-between', fontFamily: MONO, fontSize: 11.5, color: '#8B8B94' } },
            h('span', null, '已答 ' + questions.filter((x) => x.feedback).length + ' / ' + questions.length),
            h('span', { style: { color: ACCENT } }, busy === 'report' ? '出成绩单中…' : '')
          ),
          h('div', { className: 'iec-bar' },
            h('i', { className: 'accent', style: { width: (questions.length ? (questions.filter((x) => x.feedback).length / questions.length) * 100 : 0) + '%' } })
          )
        )
      )
    }

    /* ====================================================================== */
    /*  舞台：题目 + 三种作答方式                                             */
    /* ====================================================================== */

    function QuestionWords({ text, active }) {
      const words = useMemo(() => tokenize(text), [text])
      const speaking = active >= 0
      return h('h1', { className: 'iec-q' + (speaking ? ' speaking' : ''), lang: 'en' },
        words.map((w, i) => h(React.Fragment, { key: i },
          h('span', {
            className: 'w' + (speaking && i < active ? ' read' : '') + (i === active ? ' on' : '')
          }, w),
          i < words.length - 1 ? ' ' : ''
        ))
      )
    }

    function Stage({
      q, index, count, typeLabel, busy, sttOk, answerMode, setAnswerMode,
      recorder, draft, setDraft, partial, qWord, onSpeak, onSubmit, rpc,
      err, msg, onSttOff
    }) {
      const fileRef = useRef(null)
      const [status, setStatus] = useState('')
      const disabled = busy === 'evaluate' || busy === 'report'
      const mode = sttOk ? answerMode : 'type'
      const shown = recorder.recording ? (partial || draft) : (draft || partial)

      async function onPickFile(e) {
        const file = e.target.files && e.target.files[0]
        if (e.target.value) e.target.value = ''
        if (!file) return
        setStatus('正在解码录音…')
        try {
          const pcm = await decodeToMono16k(file)
          if (!pcm.length) throw new Error('这个文件里没有音频')
          setStatus('正在转写…')
          const r = await rpc('transcribe', { wav: encodeWav(pcm, 16000) })
          if (r && r.unavailable) { setStatus(''); onSttOff(r.reason || '本地识别不可用'); return }
          setDraft(String((r && r.text) || '').trim())
          setStatus('')
        } catch (e2) {
          setStatus('')
          setStatus('导入失败：' + ((e2 && e2.message) || e2))
        }
      }

      const subs = h('div', { className: 'iec-subs', 'data-empty': shown ? 'false' : 'true', 'data-live': recorder.recording || recorder.transcribing ? 'true' : 'false' },
        shown
          ? h(React.Fragment, null, shown, recorder.recording ? h('span', { className: 'iec-caret' }) : null)
          : (recorder.transcribing ? '正在转写刚录的那段…' : recorder.recording ? '在听…' : mode === 'type' ? '下面直接打字，答完按「提交评分」。' : mode === 'file' ? '选一段录音，识别完核对一下文字，再按「提交评分」。' : '按圆球开始说，说完再按一下停止。')
      )

      const tabs = sttOk
        ? h('div', { className: 'iec-tabs', role: 'tablist' },
            h('button', { className: 'iec-tab' + (answerMode === 'mic' ? ' on' : ''), onClick: () => setAnswerMode('mic'), disabled: recorder.recording },
              h(MicIcon, { size: 13 }), '麦克风'),
            h('button', { className: 'iec-tab' + (answerMode === 'file' ? ' on' : ''), onClick: () => setAnswerMode('file') }, '导入录音'),
            h('button', { className: 'iec-tab' + (answerMode === 'type' ? ' on' : ''), onClick: () => setAnswerMode('type') }, '打字')
          )
        : h('div', { className: 'iec-tabs' },
            h('button', { className: 'iec-tab on' }, '打字')
          )

      return h('section', { className: 'iec-stage ask' },
        h('div', { style: { display: 'flex', alignItems: 'center', gap: 14, flexWrap: 'wrap', justifyContent: 'center' } },
          h('div', { className: 'iec-live' },
            h('span', { className: 'iec-dot' }),
            'LIVE · QUESTION ' + String(index + 1).padStart(2, '0') + ' · ' + (typeLabel[q.type] || '技术问答')
          ),
          h('button', { className: 'iec-btn ghost', style: { height: 26, padding: '0 8px', fontSize: 11.5 }, onClick: () => onSpeak(q.question) }, '重听')
        ),

        h('div', { style: { display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 18, minWidth: 0 } },
          h(QuestionWords, { text: q.question, active: qWord }),
          q.focus ? h('div', { className: 'iec-focus' }, q.focus) : null
        ),

        msg ? h(ErrorBar, { message: msg }) : null,

        h('div', { className: 'iec-inputzone' },
          mode === 'mic'
            ? h(React.Fragment, null,
                h(Orb, {
                  on: recorder.recording,
                  level: recorder.level,
                  seconds: recorder.seconds,
                  disabled: disabled || !sttOk,
                  onClick: () => {
                    if (recorder.recording) recorder.stop(false)
                    else { setDraft(''); recorder.start() }
                  }
                }),
                subs,
                h('div', { style: { display: 'flex', gap: 10, flexWrap: 'wrap', justifyContent: 'center' } },
                  recorder.recording
                    ? h(Btn, { variant: 'primary', onClick: () => recorder.stop(false), disabled: disabled }, '说完了')
                    : h(React.Fragment, null,
                        h(Btn, { variant: 'primary', onClick: () => onSubmit(draft), disabled: disabled || !draft.trim(), big: true }, busy === 'evaluate' ? '面试官在评…' : '提交评分'),
                        draft ? h(Btn, { onClick: () => { setDraft(''); setStatus(''); } , disabled: disabled }, '重录') : null
                      )
                ),
                h('div', { className: 'iec-hint' }, sttOk ? '本地识别在你这台机器上跑，音频不出本机。识别可能把技术词听错（cache → cash），评分时会自动按上下文还原。' : '语音识别不可用，换成打字即可。')
              )
            : mode === 'file'
              ? h(React.Fragment, null,
                  h('div', { style: { display: 'flex', gap: 10, flexWrap: 'wrap', justifyContent: 'center' } },
                    h('input', { ref: fileRef, type: 'file', accept: 'audio/*,.wav,.m4a,.mp3', style: { display: 'none' }, onChange: onPickFile }),
                    h(Btn, { big: true, onClick: () => fileRef.current && fileRef.current.click(), disabled: disabled }, '选择录音文件'),
                    draft ? h(Btn, { variant: 'primary', big: true, onClick: () => onSubmit(draft), disabled: disabled || !draft.trim() }, '提交评分') : null
                  ),
                  subs,
                  h('div', { className: 'iec-hint' }, status || '支持 wav / m4a / mp3；页面里先转成 16k 单声道再送本地识别。')
                )
              : h(React.Fragment, null,
                  h('textarea', {
                    className: 'iec-textarea',
                    value: draft,
                    placeholder: 'Type your answer in English… 写完整句子，越像真开口越好。',
                    onChange: (e) => setDraft(e.target.value),
                    spellCheck: false,
                    disabled
                  }),
                  h('div', { style: { display: 'flex', gap: 10, justifyContent: 'flex-end', width: '100%' } },
                    h(Btn, { variant: 'primary', onClick: () => onSubmit(draft), disabled: disabled || !draft.trim() }, busy === 'evaluate' ? '面试官在评…' : '提交评分')
                  )
                ),
          h('div', { style: { display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap', justifyContent: 'center' } },
            tabs,
            h('span', { className: 'iec-mini' }, '第 ' + (index + 1) + ' / ' + count + ' 题')
          ),
          err ? h(ErrorBar, { message: err }) : null
        )
      )
    }

    /* ====================================================================== */
    /*  母语重放                                                              */
    /* ====================================================================== */

    function Replay({ q, onSpeakPair, lit, activePair, playing }) {
      const pairs = useMemo(() => {
        const list = (q.feedback && q.feedback.rewrite) || []
        if (list.length) return list
        const ref = (q.feedback && q.feedback.reference) || ''
        return [{ original: q.answer || '', native: ref || q.answer || '' }]
      }, [q.feedback, q.answer])

      const diffs = useMemo(() => pairs.map((p) => diffWords(p.original, p.native)), [pairs])

      return h('div', { className: 'iec-replay' },
        h('div', { className: 'iec-replayhead' },
          h('div', { style: { display: 'flex', alignItems: 'center', gap: 10 } },
            h('span', { className: 'iec-badge' }, '母语重放'),
            h('span', { className: 'iec-mini' }, '同一个意思，母语工程师会这么说')
          ),
          h('div', { style: { display: 'flex', alignItems: 'center', gap: 8 } },
            h('span', { className: 'iec-mini', style: { fontFamily: MONO } }, '● 逐词对照'),
            playing ? h(Btn, { variant: 'ghost', onClick: () => stopSpeaking() }, '停') : null
          )
        ),

        pairs.map((p, pi) => h('div', { key: pi, className: 'iec-pair' + (activePair === pi ? ' on' : '') },
          h('div', { className: 'lbl' },
            h('span', null, '你说的 · SENTENCE ' + String(pi + 1).padStart(2, '0')),
            h('button', { className: 'play', onClick: () => onSpeakPair(pi) }, '▶ 听母语版')
          ),
          h('p', { className: 'iec-line orig' },
            diffs[pi].before.map((t, i) => h(React.Fragment, { key: i },
              t.changed ? h('span', { className: 'tok del' }, t.w) : h('span', null, t.w),
              ' '
            ))
          ),
          h('p', { className: 'iec-line native' },
            diffs[pi].after.map((t, i) => {
              const on = lit && lit.pair === pi && lit.tok === i
              const cls = 'tok' + (t.changed ? ' ins' : '') + (on ? ' lit' : '')
              return h(React.Fragment, { key: i }, h('span', { className: cls }, t.w), ' ')
            })
          ),
          diffs[pi].identical
            ? h('div', { className: 'iec-mini', style: { marginTop: 8 } }, '这句已经很地道了，没动它。')
            : null
        ))
      )
    }

    function DeltaRow({ prevScores, fb, type }) {
      if (!prevScores || !fb) return null
      const rows = [
        { label: '流利度', key: 'fluency' },
        { label: '表达', key: 'expression' },
        { label: type === 'behavioral' ? 'STAR' : '技术点', key: type === 'behavioral' ? 'star' : 'technical' }
      ]
      const changed = rows.filter((r) => prevScores[r.key] && prevScores[r.key] !== fb[r.key])
      if (!changed.length) return null
      return h('div', { className: 'iec-strip', style: { marginTop: 2 } },
        changed.map((r) => h('span', {
          key: r.key,
          className: 'iec-tag',
          style: { border: '1px solid rgba(198,244,50,.35)', background: 'rgba(198,244,50,.08)', color: '#E4E4E7', fontFamily: MONO, fontSize: 11 }
        },
          r.label + ' ' + fmt(prevScores[r.key]) + ' → ',
          h('b', { style: { color: ACCENT } }, fmt(fb[r.key]))
        ))
      )
    }

    function ReviewView({ q, busy, err, onRetry, onNext, onFollowupSubmit, isLast, rpc }) {
      const fb = q.feedback || {}
      const [fuDraft, setFuDraft] = useState('')
      const [lit, setLit] = useState(null)
      const [activePair, setActivePair] = useState(-1)
      const [playing, setPlaying] = useState(false)
      const stopRef = useRef(null)

      useEffect(() => () => { if (stopRef.current) stopRef.current() }, [])

      const pairs = useMemo(() => ((fb.rewrite && fb.rewrite.length) ? fb.rewrite : [{ original: q.answer || '', native: fb.reference || q.answer || '' }]), [fb, q.answer])

      const speakAll = () => {
        const flat = []
        pairs.forEach((p, pi) => tokenize(p.native).forEach((w, ti) => flat.push({ pi, ti, w })))
        if (!flat.length) return
        setPlaying(true)
        stopRef.current = speakTokens(flat.map((f) => f.w), {
          rate: 0.95,
          onToken: (i) => {
            if (i >= flat.length) { setLit(null); setActivePair(-1); return }
            setLit({ pair: flat[i].pi, tok: flat[i].ti })
            setActivePair(flat[i].pi)
          },
          onDone: () => { setPlaying(false); setLit(null); setActivePair(-1) }
        })
      }

      const speakPair = (pi) => {
        const words = tokenize(pairs[pi].native)
        if (!words.length) return
        setPlaying(true)
        setActivePair(pi)
        stopRef.current = speakTokens(words, {
          rate: 0.95,
          onToken: (i) => setLit(i >= words.length ? null : { pair: pi, tok: i }),
          onDone: () => { setPlaying(false); setLit(null); setActivePair(-1) }
        })
      }

      return h('section', { className: 'iec-stage', style: { alignItems: 'stretch' } },
        h('div', { style: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' } },
          h('div', { className: 'iec-live' }, h('span', { className: 'iec-dot' }), 'REVIEW · 这一题说完了'),
          h('div', { style: { display: 'flex', gap: 8 } },
            h(Btn, { variant: 'primary', onClick: speakAll, disabled: playing }, playing ? '正在读…' : '▶ 听母语版'),
            h(Btn, { onClick: onRetry, disabled: !!busy }, '我再说一遍')
          )
        ),

        h('div', { style: { display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' } },
          h('div', { className: 'iec-gauge' }, h('b', { style: { fontSize: 40 } }, fmt(fb.total)), h('span', null, '/ 10')),
          h(DeltaRow, { prevScores: q.prevScores, fb, type: q.type })
        ),

        h(Replay, { q, onSpeakPair: speakPair, lit, activePair, playing }),

        fb.grammar && fb.grammar.length
          ? h('div', { className: 'iec-list' },
              h('div', { className: 'iec-sectitle' }, '语法与用词（' + fb.grammar.length + '）'),
              fb.grammar.map((g, i) => h('div', { key: i, className: 'iec-gi', style: { animationDelay: (i * 55) + 'ms' } },
                h('div', { className: 'top' }, h('span', { className: 'tag' }, g.tag)),
                h('div', null, h('span', { className: 'bad' }, g.original), ' ', h('span', { className: 'arrow' }, '→'), ' ', h('span', { className: 'good' }, g.correction)),
                g.note ? h('div', { className: 'note' }, g.note) : null
              ))
            )
          : null,

        fb.coverage && fb.coverage.length
          ? h('div', { className: 'iec-list' },
              h('div', { className: 'iec-sectitle' }, '这一题该答到的点'),
              h('div', { className: 'iec-cov' }, fb.coverage.map((c, i) => h('span', { key: i, className: c.hit ? 'hit' : '' }, (c.hit ? '✓ ' : '· ') + c.point)))
            )
          : null,

        fb.summary
          ? h('div', { className: 'iec-card', style: { maxWidth: 900, width: '100%', textAlign: 'left' } },
              h('span', { className: 'cap' }, '面试官点评'),
              h('p', { style: { margin: 0, fontSize: 14.5, lineHeight: 1.65, color: '#E4E4E7' } }, fb.summary)
            )
          : null,

        fb.reference
          ? h('div', { className: 'iec-card outline', style: { maxWidth: 900, width: '100%', textAlign: 'left' } },
              h('div', { style: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 } },
                h('span', { className: 'cap' }, '面试官的标准答案'),
                h('button', {
                  className: 'iec-btn ghost',
                  style: { height: 26, padding: '0 9px', fontSize: 11.5 },
                  onClick: () => speakTokens(tokenize(fb.reference), { rate: 0.95 })
                }, '▶ 朗读')
              ),
              h('p', { lang: 'en', style: { margin: 0, fontSize: 15, lineHeight: 1.72, color: '#C7C7CE' } }, fb.reference)
            )
          : null,

        q.followup
          ? h('div', { className: 'iec-card outline', style: { maxWidth: 900, width: '100%', textAlign: 'left' } },
              h('span', { className: 'cap' }, '追问'),
              h('p', { className: 'iec-followup iec-quote', style: { margin: 0 } }, '“' + q.followup + '”'),
              q.followupAnswer
                ? h('p', { style: { margin: 0, fontSize: 14, lineHeight: 1.6, color: '#A1A1AA' } }, q.followupAnswer)
                : h(React.Fragment, null,
                    h('textarea', {
                      className: 'iec-textarea',
                      style: { minHeight: 84 },
                      value: fuDraft,
                      placeholder: '接着答这一问（英文）…',
                      onChange: (e) => setFuDraft(e.target.value),
                      spellCheck: false,
                      disabled: busy === 'evaluate'
                    }),
                    h('div', { style: { display: 'flex', justifyContent: 'flex-end' } },
                      h(Btn, { onClick: () => onFollowupSubmit(fuDraft), disabled: busy === 'evaluate' || !fuDraft.trim() },
                        busy === 'evaluate' ? '面试官在更新评分…' : '答完，更新评分')
                    )
                  )
            )
          : null,

        err ? h(ErrorBar, { message: err }) : null,

        h('div', { style: { display: 'flex', gap: 10, justifyContent: 'center', marginTop: 6, flexWrap: 'wrap' } },
          h(Btn, { variant: 'primary', big: true, onClick: onNext, disabled: !!busy }, isLast ? '出成绩单' : '下一题')
        )
      )
    }

    /* ====================================================================== */
    /*  整页                                                                  */
    /* ====================================================================== */

    function Page(props) {
      const rpc = props.rpc
      const [cfg, setCfg] = useState(null)
      const [phase, setPhase] = useState('boot')
      const [bootErr, setBootErr] = useState('')
      const [role, setRole] = useState('backend')
      const [level, setLevel] = useState('mid')
      const [questions, setQuestions] = useState([])
      const [qi, setQi] = useState(0)
      const [view, setView] = useState('ask')
      const [busy, setBusy] = useState('')
      const [err, setErr] = useState('')
      const [msg, setMsg] = useState('')
      const [toast, setToast] = useState('')
      const [answerMode, setAnswerMode] = useState('mic')
      const [sttOk, setSttOk] = useState(true)
      const [draft, setDraft] = useState('')
      const [partial, setPartial] = useState('')
      const [qWord, setQWord] = useState(-1)
      const [report, setReport] = useState(null)
      const [startedAt, setStartedAt] = useState('')
      const [intro, setIntro] = useState(true)

      useEffect(() => {
        const t = setTimeout(() => setIntro(false), 2100)
        return () => clearTimeout(t)
      }, [])

      useEffect(() => {
        if (!toast) return
        const t = setTimeout(() => setToast(''), 5200)
        return () => clearTimeout(t)
      }, [toast])

      const q = questions[qi] || null
      const typeLabel = (cfg && cfg.typeLabel) || {}
      const roles = (cfg && cfg.roles) || []
      const levels = (cfg && cfg.levels) || []
      const roleZh = (roles.find((r) => r.id === role) || {}).zh || '后端'
      const levelZh = (levels.find((l) => l.id === level) || {}).zh || '中级'
      const weakPoints = (cfg && cfg.progress && cfg.progress.weakPoints) || []

      const loadState = useCallback(async (opts) => {
        setBootErr('')
        const keepPick = !!(opts && opts.keepPick)
        try {
          const s = await rpc('state')
          setCfg(s)
          if (!keepPick) {
            setRole((s.defaults && s.defaults.role) || 'backend')
            setLevel((s.defaults && s.defaults.level) || 'mid')
          }
          const off = !!(s.stt && s.stt.available === false)
          setSttOk(!off)
          setAnswerMode(off ? 'type' : 'mic')
          setPhase('setup')
        } catch (e) {
          setBootErr('加载失败：' + ((e && e.message) || e))
          setPhase('boot')
        }
      }, [rpc])

      useEffect(() => { loadState() }, [loadState])

      const recorder = useRecorder(rpc, {
        onPartial: (t) => setPartial(t),
        onFinal: (t) => { setDraft(t); setPartial('') },
        onUnavailable: (why) => {
          setSttOk(false)
          setAnswerMode('type')
          setMsg((why || '麦克风不可用') + ' 可以导入录音或打字。')
          setToast(why || '语音识别不可用，改成打字')
        }
      })

      const speakQuestion = useCallback((text) => {
        const words = tokenize(text)
        if (!words.length) return
        setQWord(0)
        speakTokens(words, { rate: 0.94, onToken: (i) => setQWord(i), onDone: () => setQWord(-1) })
      }, [])

      // 新题自动读一遍（浏览器会忽略没有用户手势的朗读时，还有「重听」）
      useEffect(() => {
        if (phase !== 'interview' || view !== 'ask' || !q) return
        speakQuestion(q.question)
        return () => stopSpeaking()
      }, [phase, view, qi, q ? q.question : ''])

      const patchQuestion = useCallback((index, patch) => {
        setQuestions((list) => list.map((x, i) => (i === index ? Object.assign({}, x, patch) : x)))
      }, [])

      const startSession = useCallback(async () => {
        if (recorder.recording) recorder.stop(true)
        setBusy('plan')
        setErr('')
        setMsg('')
        setToast('')
        setReport(null)
        try {
          const r = await rpc('plan', { role, level })
          const list = (r.questions || []).map((x) => Object.assign({}, x, {
            answer: '', feedback: null, total: 0, followup: '', followupAnswer: '',
            followupAsked: false, prevScores: null, prevTotal: null
          }))
          if (!list.length) throw new Error('没有拿到题目')
          setQuestions(list)
          setQi(0)
          setView('ask')
          setDraft('')
          setPartial('')
          setStartedAt(new Date().toISOString())
          setPhase('interview')
          if (r.warning) setToast(r.warning)
        } catch (e) {
          setErr('出题失败：' + ((e && e.message) || e))
        } finally {
          setBusy('')
        }
      }, [rpc, role, level, recorder])

      const askFollowup = useCallback(async (index, answer) => {
        patchQuestion(index, { followupAsked: true })
        const target = questions[index]
        if (!target) return
        try {
          const r = await rpc('followup', { role, level, question: target.question, answer })
          if (r && r.followup) patchQuestion(index, { followup: r.followup })
        } catch (e) {
          // 追问失败不影响这一题的评分，静默降级
        }
      }, [rpc, role, level, questions, patchQuestion])

      const submitAnswer = useCallback(async (text) => {
        const answer = String(text || '').trim()
        if (answer.length < 2) {
          setErr('先开口说点什么，或者切到打字。')
          return
        }
        const index = qi
        const target = questions[index]
        if (!target) return
        if (recorder.recording) recorder.stop(true)
        setErr('')
        setMsg('')
        setBusy('evaluate')
        try {
          const fb = await rpc('evaluate', {
            role, level, type: target.type, question: target.question, answer
          })
          const prev = target.feedback
          setQuestions((list) => list.map((x, i) => (i === index ? Object.assign({}, x, {
            answer,
            feedback: fb,
            total: fb.total,
            prevScores: prev ? scoreOf(prev) : null,
            prevTotal: prev ? prev.total : null
          }) : x)))
          setDraft('')
          setPartial('')
          setView('review')
          if (!target.followupAsked) askFollowup(index, answer)
        } catch (e) {
          setErr(((e && e.message) || '评分失败') + '（可以再按一次提交）')
        } finally {
          setBusy('')
        }
      }, [rpc, role, level, qi, questions, recorder, askFollowup])

      const submitFollowup = useCallback(async (text) => {
        const answer = String(text || '').trim()
        const index = qi
        const target = questions[index]
        if (!answer || !target) return
        setErr('')
        setBusy('evaluate')
        try {
          const fb = await rpc('evaluate', {
            role, level, type: target.type, question: target.question, answer: target.answer,
            followup: target.followup, followupAnswer: answer
          })
          const prev = target.feedback
          setQuestions((list) => list.map((x, i) => (i === index ? Object.assign({}, x, {
            followupAnswer: answer,
            feedback: fb,
            total: fb.total,
            prevScores: prev ? scoreOf(prev) : null,
            prevTotal: prev ? prev.total : null
          }) : x)))
        } catch (e) {
          setErr('追问评分失败：' + ((e && e.message) || e))
        } finally {
          setBusy('')
        }
      }, [rpc, role, level, qi, questions])

      const finish = useCallback(async () => {
        if (recorder.recording) recorder.stop(true)
        stopSpeaking()
        const answered = questions.filter((x) => x.feedback)
        if (!answered.length) {
          setPhase('setup')
          setQuestions([])
          return
        }
        setBusy('report')
        setErr('')
        try {
          const r = await rpc('report', {
            role,
            level,
            startedAt,
            questions: answered.map((x) => ({
              type: x.type,
              question: x.question,
              answer: x.answer,
              followup: x.followup || '',
              followupAnswer: x.followupAnswer || '',
              scores: scoreOf(x.feedback),
              total: x.total,
              grammarTags: ((x.feedback && x.feedback.grammar) || []).map((g) => g.tag),
              grammar: ((x.feedback && x.feedback.grammar) || []).map((g) => ({ tag: g.tag, original: g.original, correction: g.correction }))
            }))
          })
          setReport(r)
          setPhase('report')
          setCfg((prev) => (prev ? Object.assign({}, prev, { progress: r.progress }) : prev))
        } catch (e) {
          setErr('成绩单生成失败：' + ((e && e.message) || e))
        } finally {
          setBusy('')
        }
      }, [rpc, role, level, startedAt, questions, recorder])

      const next = useCallback(() => {
        if (qi + 1 >= questions.length) { finish(); return }
        setQi(qi + 1)
        setView('ask')
        setDraft('')
        setPartial('')
        setErr('')
        setMsg('')
      }, [qi, questions.length, finish])

      const backToAsk = useCallback(() => {
        setView('ask')
        setDraft('')
        setErr('')
      }, [])

      const goSetup = useCallback(() => {
        if (recorder.recording) recorder.stop(true)
        stopSpeaking()
        setPhase('setup')
        setQuestions([])
        setReport(null)
        setErr('')
        setMsg('')
        loadState({ keepPick: true })
      }, [recorder, loadState])

      const meta = phase === 'interview' || phase === 'report'
        ? roleZh + ' · ' + levelZh + ' · ' + (questions.length || 3) + ' 题'
        : ''

      const body = (() => {
        if (phase === 'boot') {
          return h('div', { className: 'iec-setup', style: { gridTemplateColumns: 'minmax(0,1fr)' } },
            bootErr
              ? h('div', { className: 'iec-dark' },
                  h('div', { style: { fontSize: 15, color: '#FCA5A5' } }, bootErr),
                  h(Btn, { onClick: loadState }, '重试'))
              : h(Thinking, { text: '正在打开面试间…' })
          )
        }
        if (phase === 'setup') {
          return h(Setup, {
            cfg, role, level,
            onRole: setRole,
            onLevel: setLevel,
            onStart: startSession,
            busy,
            err,
            onRetry: startSession
          })
        }
        if (busy === 'plan' && phase !== 'interview') {
          return h('div', { style: { flex: 1, display: 'grid', placeItems: 'center' } },
            h(Thinking, { text: '面试官在想下一题…' })
          )
        }
        if (phase === 'report' && report) {
          return h(Report, {
            r: report, cfg, roleZh, levelZh,
            onAgain: startSession,
            onSetup: goSetup
          })
        }
        if (phase === 'interview' && q) {
          return h('div', { className: 'iec-grid' },
            h(LeftColumn, { questions, qi, view, weakPoints, cfg }),
            view === 'review'
              ? h(ReviewView, {
                  q, busy, err,
                  onRetry: backToAsk,
                  onNext: next,
                  onFollowupSubmit: submitFollowup,
                  isLast: qi + 1 >= questions.length
                })
              : h(Stage, {
                  q, index: qi, count: questions.length, typeLabel, busy,
                  sttOk, answerMode, setAnswerMode,
                  recorder, draft, setDraft, partial, qWord,
                  onSpeak: speakQuestion,
                  onSubmit: submitAnswer,
                  rpc,
                  err, msg,
                  onSttOff: (why) => {
                    setSttOk(false)
                    setAnswerMode('type')
                    setMsg((why || '本地识别不可用') + ' 可以打字作答。')
                  }
                }),
            h(RightPanel, { q, view, cfg, busy, questions })
          )
        }
        return h('div', { className: 'iec-dark' },
          h('div', { style: { fontSize: 15 } }, '这一场还没有题。'),
          h(Btn, { onClick: () => setPhase('setup') }, '回到开场')
        )
      })()

      return h('div', { className: 'iec-root' },
        busy ? h('div', { className: 'iec-busybar' }, h('i', null)) : null,
        h('div', { className: 'iec-ambient' }),
        h('div', { className: 'iec-grain' }),
        intro ? h('div', { className: 'iec-beam' }) : null,
        intro ? h('div', { className: 'iec-curtain' }) : null,

        h(Header, {
          cfg,
          phase,
          meta,
          onFinish: finish,
          onSetup: goSetup
        }),

        body,

        toast ? h('div', { className: 'iec-toast' }, toast) : null,
        h('div', { className: 'iec-sr', 'aria-live': 'polite' }, busy === 'evaluate' ? '面试官正在评分' : busy === 'plan' ? '正在出题' : '')
      )
    }

    /* ====================================================================== */
    /*  左栏图标 + 注册                                                        */
    /* ====================================================================== */

    function SidebarIcon() {
      return h('svg', { width: 18, height: 18, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.9, strokeLinecap: 'round', strokeLinejoin: 'round' },
        h('rect', { x: 9, y: 3, width: 6, height: 11, rx: 3 }),
        h('path', { d: 'M5 11a7 7 0 0 0 14 0' }),
        h('path', { d: 'M12 18v3' })
      )
    }

    function ensureStyles() {
      if (typeof document === 'undefined') return
      const id = 'iec-style'
      if (document.getElementById(id)) return
      const el = document.createElement('style')
      el.id = id
      el.textContent = FONT_CSS + CSS
      document.head.appendChild(el)
    }

    const inject = ['slots', 'connection']

    function apply(ctx) {
      ensureStyles()
      const connection = ctx.get('connection')
      const rpc = async (ep, payload) => {
        const r = await connection.rpc.call('/api', RPC_PREFIX + ep, payload || {})
        if (!r || r.ok !== true) {
          const message = r && r.error && r.error.message ? r.error.message : ep + ' 请求失败'
          throw new Error(message)
        }
        return r.value
      }

      ctx.effect(() => ctx.slots.inject('main', () => ctx.slots.register(
        { name: 'main', key: PANEL_KEY, inject: () => ({ rpc }) },
        Page
      )), 'interview-coach main')

      ctx.effect(() => ctx.slots.inject('sidebar.panellist', () => ctx.slots.register(
        { name: 'sidebar.panellist', id: PANEL_KEY, order: 50, label: () => '英文面试官' },
        SidebarIcon
      )), 'interview-coach sidebar')
    }

    module.exports.inject = inject
    module.exports.apply = apply

    return module.exports
  },
})
