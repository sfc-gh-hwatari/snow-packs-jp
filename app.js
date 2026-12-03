const ICONS = {
  retail: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"/><path d="M3 6h18"/><path d="M16 10a4 4 0 0 1-8 0"/></svg>',
  mkt: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m3 11 18-5v12L3 14z"/><path d="M11.6 16.8a3 3 0 1 1-5.8-1.6"/></svg>',
  chart: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 3v18h18"/><path d="M7 15l4-4 3 3 5-6"/></svg>',
  users: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>',
  shield: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>',
  bolt: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M13 2 3 14h9l-1 8 10-12h-9z"/></svg>'
};

const OUTCOMES = [
  { id: "analyze", icon: "chart", title: "購買・売上を分析する", desc: "売れ筋・顧客・店舗の動きを、すばやくつかむ。" },
  { id: "customer", icon: "users", title: "顧客に価値を届ける", desc: "顧客を理解し、AI で最適な施策につなげる。" },
  { id: "govern", icon: "shield", title: "データを安全に活用する", desc: "権限・マスキング・監査を保ちながら活用する。" },
  { id: "efficiency", icon: "bolt", title: "業務を効率化する", desc: "文書・問い合わせ・定型業務を AI で軽くする。" }
];

const THUMBS = {
  pareto: `<svg class="bg" viewBox="0 0 420 196" preserveAspectRatio="xMidYMid slice">
    <defs><linearGradient id="g1" x1="0" x2="1" y1="0" y2="1"><stop offset="0" stop-color="#2b5fd9"/><stop offset=".6" stop-color="#1f7ac9"/><stop offset="1" stop-color="#1397c7"/></linearGradient>
    <pattern id="p1" width="14" height="14" patternUnits="userSpaceOnUse"><circle cx="1.2" cy="1.2" r="1.2" fill="#fff" opacity=".13"/></pattern></defs>
    <rect width="420" height="196" fill="url(#g1)"/><rect width="420" height="196" fill="url(#p1)"/><g transform="translate(210 98) scale(.74) translate(-270 -98)">
    <g transform="translate(250 42)" fill="#fff">
      <rect x="0" y="0" width="22" height="112" rx="3" opacity=".95"/><rect x="30" y="30" width="22" height="82" rx="3" opacity=".85"/>
      <rect x="60" y="52" width="22" height="60" rx="3" opacity=".75"/><rect x="90" y="70" width="22" height="42" rx="3" opacity=".65"/>
      <rect x="120" y="82" width="22" height="30" rx="3" opacity=".55"/><rect x="150" y="92" width="22" height="20" rx="3" opacity=".45"/>
      <rect x="180" y="98" width="22" height="14" rx="3" opacity=".38"/><rect x="210" y="102" width="22" height="10" rx="3" opacity=".3"/>
      <polyline points="11,-4 41,14 71,26 101,34 131,40 161,44 191,46 221,47" fill="none" stroke="#9fe8ff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
      <g fill="#9fe8ff"><circle cx="11" cy="-4" r="4"/><circle cx="71" cy="26" r="4"/><circle cx="131" cy="40" r="4"/><circle cx="221" cy="47" r="4"/></g>
      <line x1="0" y1="112" x2="232" y2="112" stroke="#fff" stroke-opacity=".6"/>
    </g>
    <g transform="translate(40 80)" fill="#fff"><text font-size="12" opacity=".8" letter-spacing="2" font-family="sans-serif">ABC ANALYSIS</text><text y="34" font-size="30" font-weight="800" font-family="sans-serif">ID-POS</text><text y="64" font-size="13" opacity=".85" font-family="sans-serif">商品 × 店舗 × 会員</text></g></g></svg>`,
};

const PACKS = [
  {
    id: "id-pos-analytics",
    title: "ID-POS 分析デモ",
    industry: "小売", fn: "購買データ分析", icon: "retail", thumb: "pareto", tryHref: "try/", outcomes: ["analyze"],
    summary: "ID-POS データを、ABC分析・トレンド・バスケット・ブランド分析・AI アナリストで横断的に分析します。大規模な購買データを、店舗・商品・会員の条件で絞り込みながら検証できます。",
    tags: ["Snowflake App Runtime", "Semantic Views", "Cortex Analyst", "Cortex Agents", "Dynamic Tables"],
    author: "Hiroki Watari",
    note: "合成データのみで動作します。実在の企業・店舗・個人とは無関係です。",
    links: [{ label: "サンプルを試す", href: "try/" }]
  },
];

const $ = (id) => document.getElementById(id);
const state = { q: "", ind: "", fn: "", outcome: "" };
const esc = (s) => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const uniq = (k) => [...new Set(PACKS.map(p => p[k]))];

function fillSelect(el, label, values) {
  el.innerHTML = `<option value="">${label}</option>` + values.map(v => `<option>${esc(v)}</option>`).join("");
}

function renderOutcomes() {
  $("outcomes").innerHTML = OUTCOMES.map(o => `
    <button class="outcome" data-id="${o.id}" aria-pressed="${state.outcome === o.id}">
      <span class="ico">${ICONS[o.icon]}</span><span><b>${o.title}</b><span>${o.desc}</span></span>
    </button>`).join("");
  $("outcomes").querySelectorAll("button").forEach(b => b.onclick = () => {
    state.outcome = state.outcome === b.dataset.id ? "" : b.dataset.id; renderOutcomes(); render();
  });
}

function render() {
  const q = state.q.trim().toLowerCase();
  const list = PACKS.filter(p =>
    (!state.ind || p.industry === state.ind) && (!state.fn || p.fn === state.fn) &&
    (!state.outcome || p.outcomes.includes(state.outcome)) &&
    (!q || [p.title, p.summary, p.industry, p.fn, ...p.tags].join(" ").toLowerCase().includes(q)));
  $("count").textContent = `${list.length} 件のパックを表示 · 全 ${PACKS.length} 件`;
  $("empty").hidden = list.length > 0;
  $("grid").innerHTML = list.map(p => `
    <article class="card" id="${p.id}">
      ${p.tryHref ? `<a class="thumb" href="${p.tryHref}" aria-label="${esc(p.title)} を試す">${THUMBS[p.thumb]}<div class="ind">${ICONS[p.icon]}${esc(p.industry)}</div><div class="badge">▶ Try it!</div></a>` : `<div class="thumb">${THUMBS[p.thumb]}<div class="ind">${ICONS[p.icon]}${esc(p.industry)}</div></div>`}
      <div class="body">
        <div class="pills"><span>${esc(p.industry)}</span><span>${esc(p.fn)}</span></div>
        <h3>${esc(p.title)}</h3>
        <p class="s">${esc(p.summary)}</p>
        <div class="by">作成者 <b>${esc(p.author)}</b></div>
        <div class="tags">${p.tags.map(t => `<span>${esc(t)}</span>`).join("")}</div>
        <div class="note">${esc(p.note)}</div>
        <div class="actions">${p.links.length
          ? p.links.map((l, i) => `<a class="${i ? "" : "button"}" href="${l.href}" target="_blank" rel="noopener">${esc(l.label)} ↗</a>`).join("")
          : `<span class="soon">公開準備中</span>`}</div>
      </div>
    </article>`).join("");
}

fillSelect($("ind"), "すべての業種", uniq("industry"));
fillSelect($("fn"), "すべての業務領域", uniq("fn"));
$("q").oninput = e => { state.q = e.target.value; render(); };
$("ind").onchange = e => { state.ind = e.target.value; render(); };
$("fn").onchange = e => { state.fn = e.target.value; render(); };
$("reset").onclick = () => {
  Object.assign(state, { q: "", ind: "", fn: "", outcome: "" });
  $("q").value = ""; $("ind").value = ""; $("fn").value = ""; renderOutcomes(); render();
};
renderOutcomes(); render();
