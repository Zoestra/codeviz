// House theme: one shared stylesheet, a few colourways. No external assets.

export const THEMES = {
  neon: {
    bg: "#04070a",
    bg2: "#0a1218",
    fg: "#dcffe9",
    muted: "#86a99a",
    dim: "#486055",
    accent: "#39ff9c",
    accent2: "#4de8ff",
    accent3: "#ff2bd6",
    warn: "#ffb000",
    bad: "#ff3b5c",
    violet: "#b69cff",
    grid: "rgba(80,255,180,.055)",
  },
  amber: {
    bg: "#080502",
    bg2: "#151006",
    fg: "#ffeccb",
    muted: "#b99b6b",
    dim: "#695437",
    accent: "#ffb000",
    accent2: "#ffd166",
    accent3: "#ff6b35",
    warn: "#ffd166",
    bad: "#ff4d4d",
    violet: "#d0a8ff",
    grid: "rgba(255,176,0,.055)",
  },
  magenta: {
    bg: "#07040a",
    bg2: "#140a18",
    fg: "#ffe6fa",
    muted: "#b28aa8",
    dim: "#61475a",
    accent: "#ff2bd6",
    accent2: "#7df9ff",
    accent3: "#39ff9c",
    warn: "#ffb000",
    bad: "#ff3b5c",
    violet: "#b69cff",
    grid: "rgba(255,43,214,.055)",
  },
  // Deep maroon surfaces, cyan phosphor, red rails. Daemon MK2-inspired.
  "daemon-mk2": {
    bg: "#040a10",
    bg2: "#14101f",
    fg: "#c6f1f6",
    muted: "#7fbdc7",
    dim: "#355d65",
    accent: "#5df4fe",
    accent2: "#1ac5b0",
    accent3: "#e455ae",
    warn: "#fdf500",
    bad: "#fb3048",
    violet: "#9370db",
    grid: "rgba(93,244,254,.05)",
    font: `"FiraCode Nerd Font Mono","Fira Code",ui-monospace,Menlo,Consolas,"DejaVu Sans Mono",monospace`,
    tokens: {
      green: "#28c775",
      cyan: "#5df4fe",
      magenta: "#e455ae",
      amber: "#fdf500",
      red: "#fb3048",
      violet: "#9370db",
    },
  },
};

// Theme-specific structural rules, appended after BASE_CSS.
export const THEME_EXTRA = {
  "daemon-mk2": `
/* Daemon MK2 structural skin: maroon surfaces, cyan phosphor, red warning rails. */
body{
  background:
    radial-gradient(1100px 700px at 8% -10%, rgba(51,19,25,.92), transparent 62%),
    radial-gradient(900px 640px at 102% 108%, rgba(12,58,62,.42), transparent 60%),
    linear-gradient(var(--grid) 1px, transparent 1px) 0 0/32px 32px,
    linear-gradient(90deg, var(--grid) 1px, transparent 1px) 0 0/32px 32px,
    linear-gradient(180deg,#1a0c12 0%,#210e15 55%,#180a10 100%);
  text-shadow:0 0 14px rgba(93,244,254,.08);
}
body::before{
  content:"";position:fixed;inset:0 0 auto;height:2px;z-index:60;pointer-events:none;
  background:linear-gradient(90deg,transparent 0%,#fb3048 12%,#ff5048 26%,#5df4fe 50%,#ff5048 74%,#fb3048 88%,transparent 100%);
  box-shadow:0 0 14px rgba(251,48,72,.6);
  animation:mk2-rail 7s ease-in-out infinite;
}
.scanlines{opacity:.55;background:repeating-linear-gradient(0deg, rgba(255,255,255,.025) 0 1px, transparent 1px 4px)}
.vignette{box-shadow:inset 0 0 190px rgba(0,0,0,.55)}
h1{font-family:'Orbitron','Rajdhani',var(--font);letter-spacing:.04em;color:#5df4fe;text-shadow:0 0 18px rgba(93,244,254,.28)}
.panel{border-color:rgba(251,49,72,.55);
  background:linear-gradient(180deg, rgba(20,16,31,.94), rgba(10,7,16,.94));
  box-shadow:0 0 0 .5px rgba(251,49,72,.45),0 14px 48px -22px rgba(251,48,72,.75),inset 0 0 36px rgba(93,244,254,.06);
}
.panel::before{border-color:rgba(93,244,254,.12)}
.btn:hover{color:#fb3048;border-color:#fb3048;box-shadow:0 0 14px rgba(251,48,72,.3)}
.spec pre{border-color:rgba(93,244,254,.18);box-shadow:inset 3px 0 0 var(--bad),0 0 24px -12px rgba(251,48,72,.6)}
::selection{background:#355d65;color:#eafeff;text-shadow:none}
@keyframes mk2-rail{0%,100%{opacity:.72}50%{opacity:1}}
html[data-motion="off"] body::before{animation:none !important}
@media (prefers-reduced-motion: reduce){body::before{animation:none !important}}
`,
};

export function themeExtra(name) {
  return THEME_EXTRA[name] ?? "";
}

export const THEME_NAMES = Object.keys(THEMES);

export const DEFAULT_THEME = "daemon-mk2";

export const COLOR_TOKENS = ["green", "cyan", "magenta", "amber", "red", "violet"];

export function themeVars(name) {
  const t = THEMES[name] ?? THEMES[DEFAULT_THEME];
  const tokens = t.tokens ?? {
    green: t.accent,
    cyan: t.accent2,
    magenta: t.accent3,
    amber: t.warn,
    red: t.bad,
    violet: t.violet,
  };
  const font =
    t.font ??
    `ui-monospace,"JetBrains Mono","Fira Code",Menlo,Consolas,"DejaVu Sans Mono",monospace`;
  return `:root{
  --bg:${t.bg};--bg2:${t.bg2};--fg:${t.fg};--muted:${t.muted};--dim:${t.dim};
  --accent:${t.accent};--accent2:${t.accent2};--accent3:${t.accent3};
  --warn:${t.warn};--bad:${t.bad};--violet:${t.violet};--grid:${t.grid};
  --c-green:${tokens.green};--c-cyan:${tokens.cyan};--c-magenta:${tokens.magenta};
  --c-amber:${tokens.amber};--c-red:${tokens.red};--c-violet:${tokens.violet};
  --font:${font};
}`;
}

export const BASE_CSS = `
*{box-sizing:border-box}
html{background:var(--bg);color-scheme:dark}
body{
  margin:0;min-height:100vh;color:var(--fg);font-family:var(--font);line-height:1.45;
  background:
    radial-gradient(1100px 520px at 50% -10%, color-mix(in srgb,var(--accent) 9%, transparent), transparent 62%),
    linear-gradient(var(--grid) 1px, transparent 1px) 0 0/32px 32px,
    linear-gradient(90deg,var(--grid) 1px, transparent 1px) 0 0/32px 32px,
    var(--bg);
  -webkit-font-smoothing:antialiased;
}
.scanlines{position:fixed;inset:0;pointer-events:none;z-index:50;opacity:.42;
  background:repeating-linear-gradient(180deg, rgba(0,0,0,0) 0 2px, rgba(0,0,0,.17) 2px 3px)}
.vignette{position:fixed;inset:0;pointer-events:none;z-index:49;box-shadow:inset 0 0 190px rgba(0,0,0,.85)}
.wrap{max-width:1180px;margin:0 auto;padding:34px 24px 46px;position:relative;z-index:1}
.hdr{display:flex;justify-content:space-between;align-items:flex-start;gap:24px}
.eyebrow{display:flex;align-items:center;gap:10px;font-size:10px;letter-spacing:.3em;text-transform:uppercase;color:var(--accent)}
.eyebrow::before{content:"";display:inline-block;width:22px;height:2px;background:var(--accent);box-shadow:0 0 10px var(--accent)}
.eyebrow .sep{color:var(--dim)}
h1{font-size:clamp(21px,3vw,30px);line-height:1.2;letter-spacing:.02em;margin:12px 0 6px;font-weight:700;
  text-shadow:0 0 22px color-mix(in srgb,var(--accent) 35%, transparent)}
.sub{color:var(--muted);font-size:14px;margin:0 0 18px;max-width:82ch;white-space:pre-wrap}
.btn{flex:none;background:transparent;border:1px solid color-mix(in srgb,var(--accent) 30%, var(--dim));color:var(--muted);
  font:inherit;font-size:10px;letter-spacing:.16em;text-transform:uppercase;padding:7px 11px;cursor:pointer;margin-top:6px}
.btn:hover{color:var(--accent);border-color:var(--accent);box-shadow:0 0 14px color-mix(in srgb,var(--accent) 25%, transparent)}
.panel{position:relative;margin-top:10px;padding:22px;
  border:1px solid color-mix(in srgb,var(--accent) 26%, transparent);
  background:linear-gradient(180deg, color-mix(in srgb,var(--bg2) 92%, transparent), color-mix(in srgb,var(--bg) 94%, transparent));
  box-shadow:0 0 0 1px rgba(0,0,0,.6), 0 0 44px color-mix(in srgb,var(--accent) 7%, transparent),
    inset 0 0 70px color-mix(in srgb,var(--accent) 3%, transparent);
  clip-path:polygon(0 0, calc(100% - 14px) 0, 100% 14px, 100% 100%, 14px 100%, 0 calc(100% - 14px));
}
.panel::before{content:"";position:absolute;inset:5px;pointer-events:none;
  border:1px solid color-mix(in srgb,var(--accent) 10%, transparent);
  clip-path:polygon(0 0, calc(100% - 12px) 0, 100% 12px, 100% 100%, 12px 100%, 0 calc(100% - 12px))}
.notes{margin-top:14px;display:flex;flex-direction:column;gap:6px;color:var(--muted);font-size:11px}
.notes span::before{content:"\\25B8 ";color:var(--accent)}
.foot{margin-top:16px;display:flex;justify-content:space-between;gap:16px;flex-wrap:wrap;
  color:var(--dim);font-size:10px;letter-spacing:.16em;text-transform:uppercase}
.spec{margin-top:16px;font-size:11px;color:var(--muted)}
.spec summary{cursor:pointer;letter-spacing:.16em;text-transform:uppercase;font-size:10px;color:var(--dim)}
.spec summary:hover{color:var(--accent)}
.spec pre{margin:8px 0 0;max-height:360px;overflow:auto;background:#020507;border:1px solid rgba(255,255,255,.06);
  padding:12px;color:#9fd0b6;font-size:11px;line-height:1.5}
svg{font-family:var(--font)}
svg[data-graph]{display:block;width:100%;height:auto;overflow:visible}

/* nodes + edges -------------------------------------------------------- */
.node{cursor:pointer;animation:nodeIn .45s ease backwards;animation-delay:calc(var(--i) * 38ms)}
.node .shape{fill:color-mix(in srgb,var(--accent) 8%, transparent);stroke:var(--accent);stroke-width:1.25;
  filter:url(#glow);transition:fill .18s, stroke-width .18s}
.node:hover .shape{fill:color-mix(in srgb,var(--accent) 18%, transparent);stroke-width:1.9}
.node .nlabel{fill:var(--fg);font-size:13px;font-weight:600;pointer-events:none}
.node .ndetail{fill:var(--muted);font-size:10.5px;pointer-events:none}
.node.kind-decision .shape{fill:color-mix(in srgb,var(--warn) 9%, transparent);stroke:var(--warn)}
.node.kind-decision .nlabel{fill:#ffe7b3}
.node.kind-io .shape{fill:color-mix(in srgb,var(--accent2) 8%, transparent);stroke:var(--accent2)}
.node.kind-code .shape{fill:color-mix(in srgb,var(--violet) 9%, transparent);stroke:var(--violet)}
.node.kind-start .shape,.node.kind-end .shape{fill:color-mix(in srgb,var(--accent3) 10%, transparent);stroke:var(--accent3);stroke-width:1.6}
.node.kind-end .nlabel{letter-spacing:.06em}
.edge{fill:none;stroke:var(--accent);stroke-width:1.3;stroke-dasharray:1;stroke-dashoffset:0;
  animation:draw .9s ease backwards;animation-delay:calc(.18s + var(--i) * 55ms);transition:opacity .18s, stroke-width .18s}
.edge.e-yes{stroke:var(--accent)}
.edge.e-no{stroke:var(--warn)}
.edge.e-error{stroke:var(--bad)}
.edge.e-back{stroke:var(--accent2)}
.elabel{fill:var(--muted);font-size:10.5px;letter-spacing:.04em}
.elabel-bg{fill:var(--bg);opacity:.88}
.graph-legend{display:flex;flex-wrap:wrap;gap:14px;margin:0 0 12px;font-size:11px;color:var(--muted)}
.graph-legend .lg{display:inline-flex;align-items:center;gap:6px}
.graph-legend i{display:inline-block;width:9px;height:9px;border-radius:50%;background:var(--gc,var(--accent));box-shadow:0 0 8px var(--gc,var(--accent))}
.graph-svg .node .shape{fill:color-mix(in srgb,var(--gc,var(--accent)) 14%, transparent);stroke:var(--gc,var(--accent))}
.graph-svg .node .nlabel{font-size:12px;paint-order:stroke;stroke:var(--bg);stroke-width:4px;stroke-linejoin:round}

/* UML class ------------------------------------------------------------ */
.uml-rel.rel-association{stroke:var(--accent)}
.uml-rel.rel-inheritance{stroke:var(--accent)}
.uml-rel.rel-realization{stroke:var(--accent2)}
.uml-rel.rel-composition{stroke:var(--accent3)}
.uml-rel.rel-aggregation{stroke:var(--warn)}
.uml-rel.rel-dependency{stroke:var(--muted)}
.uml-dashed{stroke-dasharray:6 5;animation:none !important}
.uml-box .shape{fill:color-mix(in srgb,var(--accent) 5%, transparent);stroke:var(--accent)}
.uml-box .uml-head{fill:color-mix(in srgb,var(--accent) 13%, transparent)}
.uml-box .uml-name{fill:var(--fg);font-size:13px;font-weight:700}
.uml-box .uml-name.abstract{font-style:italic}
.uml-box .uml-stereo{fill:var(--muted);font-size:10px;letter-spacing:.04em}
.uml-box .uml-member{fill:var(--muted);font-size:11px}
.uml-box .uml-sep{stroke:color-mix(in srgb,var(--accent) 32%, transparent);stroke-width:1}
.uml-mult{fill:var(--muted);font-size:10.5px;paint-order:stroke;stroke:var(--bg);stroke-width:3px;stroke-linejoin:round}

/* UML sequence --------------------------------------------------------- */
.seq-lifeline{fill:none;stroke:var(--gc,var(--dim));opacity:.4;stroke-width:1.1;stroke-dasharray:4 6}
.seq-msg{stroke:var(--accent);stroke-width:1.5}
.seq-msg.return{stroke:var(--accent2);stroke-dasharray:6 4;animation:none !important}
.seq-msg-label{fill:var(--fg);font-size:11.5px;paint-order:stroke;stroke:var(--bg);stroke-width:4px;stroke-linejoin:round;
  animation:rise .4s ease backwards;animation-delay:calc(.2s + var(--i) * 55ms)}
.seq-head .seq-box{fill:color-mix(in srgb,var(--gc,var(--accent)) 9%, transparent);stroke:var(--gc,var(--accent));filter:url(#glow)}
.seq-head .seq-name{fill:var(--fg);font-size:13px;font-weight:700}
.seq-head .seq-kind{fill:var(--muted);font-size:10px;letter-spacing:.05em}
.seq-frame-border{fill:none;stroke:var(--accent2);stroke-width:1;stroke-dasharray:6 4;opacity:.75}
.seq-frame-tab{fill:color-mix(in srgb,var(--accent2) 16%, var(--bg));stroke:var(--accent2);stroke-width:1}
.seq-frame-title{fill:var(--accent2);font-size:10.5px;font-weight:700;letter-spacing:.05em}
svg[data-graph].has-focus .edge.is-dim{opacity:.07}
svg[data-graph].has-focus .edge.is-hot{opacity:1;stroke-width:2.2}
svg[data-graph].has-focus .node.is-dim{opacity:.16}
svg[data-graph].has-focus .node.is-hot .shape{stroke-width:2.3;fill:color-mix(in srgb,var(--accent) 20%, transparent)}
svg[data-graph].has-focus .node.is-adjacent .shape{stroke-width:1.8}
.graph-legend text{fill:var(--muted);font-size:10.5px}
.graph-legend rect{stroke-width:1}

/* bars ----------------------------------------------------------------- */
.bars{display:flex;flex-direction:column;gap:12px}
.bar-row{display:grid;grid-template-columns:minmax(110px,25%) 1fr minmax(72px,auto);gap:14px;align-items:center}
.bar-label{font-size:13px;color:var(--fg);overflow-wrap:anywhere}
.bar-detail{display:block;font-size:10.5px;color:var(--muted);margin-top:2px}
.bar-track{height:20px;background:rgba(255,255,255,.028);border:1px solid rgba(255,255,255,.08);position:relative;overflow:hidden}
.bar-track::before{content:"";position:absolute;inset:0;background:repeating-linear-gradient(90deg, transparent 0 9.8%, rgba(255,255,255,.05) 9.8% 10%)}
.bar-fill{height:100%;width:var(--w);background:linear-gradient(90deg, color-mix(in srgb,var(--bc,var(--accent)) 45%, transparent), var(--bc,var(--accent)));
  box-shadow:0 0 16px color-mix(in srgb,var(--bc,var(--accent)) 45%, transparent);position:relative;
  animation:grow .85s cubic-bezier(.2,.8,.2,1) backwards;animation-delay:calc(var(--i) * 70ms)}
.bar-fill::after{content:"";position:absolute;inset:0;background:repeating-linear-gradient(90deg, rgba(0,0,0,.25) 0 2px, transparent 2px 6px)}
.bar-row:hover .bar-fill{filter:brightness(1.3)}
.bar-val{text-align:right;font-size:13px;color:var(--fg);white-space:nowrap}
.c-green{--bc:var(--c-green)}.c-cyan{--bc:var(--c-cyan)}.c-magenta{--bc:var(--c-magenta)}
.c-amber{--bc:var(--c-amber)}.c-red{--bc:var(--c-red)}.c-violet{--bc:var(--c-violet)}

/* stats ---------------------------------------------------------------- */
.stats{display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:14px}
.stat{position:relative;overflow:hidden;padding:14px 16px 12px;background:linear-gradient(160deg, color-mix(in srgb,var(--accent) 6%, transparent), transparent 70%);
  border:1px solid rgba(255,255,255,.08);animation:rise .5s ease backwards;animation-delay:calc(var(--i) * 60ms)}
.stat::before{content:"";position:absolute;left:0;top:0;bottom:0;width:2px;background:var(--accent);box-shadow:0 0 12px var(--accent)}
.stat-label{font-size:10px;letter-spacing:.18em;text-transform:uppercase;color:var(--muted)}
.stat-value{font-size:27px;font-weight:700;line-height:1.15;margin-top:5px;color:var(--fg);text-shadow:0 0 18px color-mix(in srgb,var(--accent) 35%, transparent);overflow-wrap:anywhere}
.stat-value.long{font-size:19px}
.stat-value small{font-size:13px;font-weight:400;color:var(--muted);margin-left:4px;text-shadow:none}
.stat-delta{font-size:11px;margin-top:4px}.stat-delta.up{color:var(--accent)}.stat-delta.down{color:var(--bad)}.stat-delta.flat{color:var(--muted)}
.stat-detail{font-size:11px;color:var(--muted);margin-top:5px;white-space:pre-wrap}
.stat-spark{display:block;width:100%;height:34px;margin-top:9px;overflow:visible}
.stat-spark polyline{fill:none;stroke:var(--accent);stroke-width:1.6;stroke-dasharray:1;stroke-dashoffset:0;animation:draw .9s ease backwards;animation-delay:calc(.25s + var(--i) * 60ms)}
.stat-spark path{fill:color-mix(in srgb,var(--accent) 16%, transparent)}

/* timeline ------------------------------------------------------------- */
.timeline{display:flex;flex-direction:column}
.tl-item{display:grid;grid-template-columns:104px 22px 1fr;gap:10px;padding:9px 0;animation:rise .5s ease backwards;animation-delay:calc(var(--i) * 65ms)}
.tl-time{font-size:11px;color:var(--muted);text-align:right;padding-top:3px;white-space:nowrap}
.tl-rail{position:relative}
.tl-rail::before{content:"";position:absolute;left:50%;top:0;bottom:-9px;width:1px;transform:translateX(-50%);
  background:linear-gradient(var(--dim), color-mix(in srgb,var(--accent) 70%, var(--dim)) 45%, var(--dim))}
.tl-item:last-child .tl-rail::before{bottom:52%}
.tl-dot{position:absolute;left:50%;top:4px;width:9px;height:9px;border-radius:50%;transform:translateX(-50%);background:var(--accent);box-shadow:0 0 12px var(--accent)}
.tl-label{font-size:13px;color:var(--fg)}
.tl-detail{font-size:11px;color:var(--muted);margin-top:2px;white-space:pre-wrap}
.tl-item.k-ok .tl-dot{background:var(--accent)}
.tl-item.k-warn .tl-dot{background:var(--warn);box-shadow:0 0 12px var(--warn)}
.tl-item.k-error .tl-dot{background:var(--bad);box-shadow:0 0 12px var(--bad)}
.tl-item.k-start .tl-dot{background:var(--accent2);box-shadow:0 0 12px var(--accent2)}
.tl-item.k-end .tl-dot{background:var(--accent3);box-shadow:0 0 12px var(--accent3)}

/* treemap -------------------------------------------------------------- */
.tm-svg{display:block;width:100%;height:auto}
.tm-cell{animation:tmIn .5s ease backwards;animation-delay:calc(var(--i) * 14ms)}
.tm-cell:hover{filter:brightness(1.3)}
.tm-leaf-label{fill:var(--fg);font-size:12px;font-weight:600;pointer-events:none}
.tm-leaf-val{fill:var(--muted);font-size:10.5px;pointer-events:none}
.tm-group-label{fill:var(--muted);font-size:10px;letter-spacing:.1em;text-transform:uppercase;pointer-events:none}
.tm-frame{fill:none;stroke:color-mix(in srgb,var(--accent) 35%, transparent);stroke-width:1}

@keyframes draw{from{stroke-dashoffset:1}to{stroke-dashoffset:0}}
@keyframes nodeIn{from{opacity:0}to{opacity:1}}
@keyframes rise{from{opacity:0;transform:translateY(9px)}to{opacity:1;transform:none}}
@keyframes grow{from{width:0}to{width:var(--w)}}
@keyframes tmIn{from{opacity:0}to{opacity:1}}

@media (prefers-reduced-motion: reduce){*{animation:none !important}}
html[data-motion="off"] *{animation:none !important}

@media (max-width:680px){
  .wrap{padding:22px 14px 34px}
  .panel{padding:14px}
  .bar-row{grid-template-columns:1fr;gap:6px}
  .bar-val{text-align:left}
  .tl-item{grid-template-columns:74px 18px 1fr}
}
`;

export const PAGE_SCRIPT = `(function(){
  var root = document.documentElement;
  var btn = document.getElementById('motion');
  if (btn) btn.addEventListener('click', function(){
    var turnedOff = root.getAttribute('data-motion') === 'off';
    root.setAttribute('data-motion', turnedOff ? 'on' : 'off');
    btn.textContent = 'motion: ' + (turnedOff ? 'on' : 'off');
  });
  function highlight(id, on) {
    var svg = document.querySelector('svg[data-graph]');
    if (!svg) return;
    svg.classList.toggle('has-focus', on);
    var keep = new Set();
    if (on) keep.add(id);
    svg.querySelectorAll('.edge').forEach(function(e){
      var hot = on && (e.getAttribute('data-source') === id || e.getAttribute('data-target') === id);
      e.classList.toggle('is-hot', hot);
      e.classList.toggle('is-dim', on && !hot);
      if (hot) { keep.add(e.getAttribute('data-source')); keep.add(e.getAttribute('data-target')); }
    });
    svg.querySelectorAll('.node').forEach(function(n){
      var id2 = n.getAttribute('data-node');
      n.classList.toggle('is-hot', on && id2 === id);
      n.classList.toggle('is-adjacent', on && keep.has(id2) && id2 !== id);
      n.classList.toggle('is-dim', on && !keep.has(id2));
    });
  }
  document.querySelectorAll('[data-node]').forEach(function(node){
    node.addEventListener('pointerenter', function(){ highlight(node.getAttribute('data-node'), true); });
    node.addEventListener('pointerleave', function(){ highlight(node.getAttribute('data-node'), false); });
  });
})();`;
