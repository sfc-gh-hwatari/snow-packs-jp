// Snow Packs Japan catalog. Renders packs.json into cards, a details drawer, and a hero that crossfades
// between an app running on App Runtime, a serverless app's idle cycle, a screenshot wall, and a polar bear.
// Structure adapted from Snow Packs (https://sfc-gh-ooral.github.io/snow-packs/, Apache 2.0).
(() => {
  const search = document.querySelector("#search");
  const filters = document.querySelector("#filters");
  const grid = document.querySelector("#pack-grid");
  const status = document.querySelector("#results-status");
  const error = document.querySelector("#load-error");
  const empty = document.querySelector("#empty-state");
  const outcomeTiles = document.querySelector("#outcome-tiles");
  const dialog = document.querySelector("#pack-dialog");
  const drawer = document.querySelector("#drawer-content");
  const copyStatus = document.querySelector("#copy-status");
  const selection = { industry: "", function: "", outcome: "" };
  let packs = [];
  let openPackId = "";

  const SVG_NS = "http://www.w3.org/2000/svg";

  // Each pack's `outcome` must be one of these ids.
  const OUTCOMES = [
    { id: "analyze", title: "購買・売上を分析する", blurb: "売れ筋・顧客・店舗の動きを、すばやくつかむ。", icon: "M3 3v18h18M7 15l4-4 3 3 5-6" },
    { id: "customer", title: "顧客に価値を届ける", blurb: "顧客を理解し、AI で次の施策につなげる。", icon: "M8 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM2 20a6 6 0 0 1 12 0M16 11a3 3 0 1 0 0-6M16 14a6 6 0 0 1 6 6" },
    { id: "govern", title: "データを安全に活用する", blurb: "権限・マスキング・監査を保ちながら使う。", icon: "M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6zM9 12l2 2 4-4" },
    { id: "efficiency", title: "業務を効率化する", blurb: "文書・問い合わせ・定型業務を AI で軽くする。", icon: "M13 2 3 14h9l-1 8 10-12h-9z" },
  ];

  // Color and icon per industry for card headers. Unknown industries fall back to the Snowflake blue hexagon.
  const INDUSTRIES = {
    "小売": { color: "#e8590c", icon: "M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4zM3 6h18M16 10a4 4 0 0 1-8 0" },
    "製造": { color: "#5c7cfa", icon: "M2 20h20M4 20V9l5 3V9l5 3V9l5 3v8" },
    "金融": { color: "#2f6fde", icon: "M3 10h18M5 10v8M9.5 10v8M14.5 10v8M19 10v8M3 20h18M12 3l9 5H3z" },
    "メディア": { color: "#ae3ec9", icon: "M4 5h16v11H4zM8 20h8M12 16v4" },
    "マーケティング": { color: "#0ca678", icon: "M3 11v2a1 1 0 0 0 1 1h2l5 4V6L6 10H4a1 1 0 0 0-1 1zM15 9a3 3 0 0 1 0 6M18 6a7 7 0 0 1 0 12" },
  };
  const DEFAULT_INDUSTRY = { color: "#29b5e8", icon: "M12 2l8.7 5v10L12 22l-8.7-5V7z" };

  function element(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function link(text, url, className, accessibleLabel) {
    const node = element("a", className, text);
    node.href = url;
    // Every pack link leaves the site, so it opens in a new tab and says so to screen readers.
    node.target = "_blank";
    node.rel = "noopener noreferrer";
    node.setAttribute("aria-label", `${accessibleLabel || text.replace(/[↗▶]/g, "").trim()}（新しいタブで開く）`);
    return node;
  }

  function icon(path, className) {
    const svg = document.createElementNS(SVG_NS, "svg");
    for (const [k, v] of Object.entries({ viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", "stroke-width": "1.8", "stroke-linecap": "round", "stroke-linejoin": "round", "aria-hidden": "true", focusable: "false" })) svg.setAttribute(k, v);
    if (className) svg.setAttribute("class", className);
    const shape = document.createElementNS(SVG_NS, "path");
    shape.setAttribute("d", path);
    svg.append(shape);
    return svg;
  }

  function industryBand(pack, className = "card-visual") {
    const style = INDUSTRIES[pack.industry] || DEFAULT_INDUSTRY;
    const band = element("div", className);
    band.setAttribute("aria-hidden", "true");
    band.style.setProperty("--ind", style.color);
    band.append(icon(style.icon, "band-icon"), icon(style.icon, "band-watermark"));
    return band;
  }

  function safeUrl(value, optional = false) {
    if (optional && (value === "" || value === undefined)) return true;
    try {
      const url = new URL(value);
      return url.protocol === "https:" && !url.username && !url.password;
    } catch {
      return false;
    }
  }

  function validateCatalog(data) {
    if (!Array.isArray(data)) throw new Error("Catalog must be an array.");
    const ids = new Set();
    for (const pack of data) {
      if (!pack || ["id", "title", "summary", "industry", "function", "author", "updated"].some(key => typeof pack[key] !== "string" || !pack[key].trim())) throw new Error("Missing pack metadata.");
      if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(pack.id) || ids.has(pack.id)) throw new Error("Invalid or duplicate pack ID.");
      ids.add(pack.id);
      if (!Array.isArray(pack.features) || !pack.features.length) throw new Error("Invalid feature tags.");
      if (!safeUrl(pack.pagesUrl) || !safeUrl(pack.repoUrl) || !safeUrl(pack.demoUrl, true) || !safeUrl(pack.sourceUrl, true)) throw new Error("Pack links must be HTTPS.");
      if (pack.repoNote !== undefined && (typeof pack.repoNote !== "string" || !pack.repoNote.trim())) throw new Error("Invalid repo note.");
      if (pack.outcome !== undefined && !OUTCOMES.some(o => o.id === pack.outcome)) throw new Error("Invalid outcome.");
      if (pack.images !== undefined && (!Array.isArray(pack.images) || pack.images.length > 8 || pack.images.some(image => !/^assets\/packs\/[a-z0-9-]+\.(jpg|png|webp)$/.test(image?.src || "") || !image.alt))) throw new Error("Invalid pack images.");
    }
    return data;
  }

  // ---------- Hero: app on App Runtime -> serverless -> screenshot wall -> polar bear, slow crossfades ----------

  const SCENE_MS = { runtime: 12000, serverless: 13500, wall: 14000, bear: 8000 };
  const FIRST_MS = 12000;
  const ORDER = ["runtime", "serverless", "wall", "bear"];
  const APP_MS = 3000;

  // The app window of the first scene shows the packs whose Live version runs on App Runtime
  // ("App Runtime" in features), newest first, two screens each. Returns a function that shows the next one.
  function buildAppWindow() {
    const screen = document.querySelector("#rt-screen");
    const name = document.querySelector("#rt-app");
    const tag = document.querySelector("#rt-tag");
    const onRuntime = packs.filter(pack => pack.features.includes("App Runtime")).reverse();
    const shots = (onRuntime.length ? onRuntime : packs).flatMap(pack => (pack.images || []).slice(0, 2).map(image => ({
      src: image.src, name: pack.title.split("：")[0], tag: `${pack.industry} · ${pack.function}`,
    })));
    if (!shots.length) return () => {};
    const imgs = shots.map(shot => {
      const img = element("img");
      Object.assign(img, { src: shot.src, alt: "", width: 960, height: 600, decoding: "async" });
      return img;
    });
    screen.replaceChildren(...imgs);
    let at = 0;
    const show = n => {
      imgs[at].classList.remove("is-on");
      at = n % imgs.length;
      imgs[at].classList.add("is-on");
      name.textContent = shots[at].name;
      tag.textContent = shots[at].tag;
    };
    show(0);
    return () => show(at + 1);
  }

  // The serverless scene plays one idle cycle of a serverless app each time it shows, after the
  // animation on the Snowflake docs page "Serverless compute": zero -> a request arrives and waits
  // while the app starts -> serving while requests come and go -> the idle timer fills -> zero.
  // Returns play(); the cycle holds while the hero is paused or the tab is hidden.
  function buildServerless(art) {
    const card = document.querySelector("#svl-card");
    const req = document.querySelector("#svl-req");
    const res = document.querySelector("#svl-res");
    const bar = document.querySelector("#svl-bar");
    const END = "calc(100% - 12px)";
    let run = 0;
    const live = id => id === run && art.dataset.scene === "serverless";
    const held = () => art.classList.contains("wall-paused") || document.hidden;
    const wait = async (id, ms) => {
      while (ms > 0) {
        await new Promise(resolve => setTimeout(resolve, 100));
        if (!live(id)) return false;
        if (!held()) ms -= 100;
      }
      return true;
    };
    const animate = async (id, el, frames, ms, easing = "ease-in-out") => {
      const anim = el.animate(frames, { duration: ms, easing, fill: "forwards" });
      if (held()) anim.pause();
      await anim.finished.catch(() => {});
      return live(id);
    };
    const hide = el => el.animate([{ opacity: 0 }], { duration: 150, fill: "forwards" });
    const send = id => animate(id, req, [{ left: "0px", opacity: 0 }, { opacity: 1, offset: .15 }, { left: END, opacity: 1 }], 650);
    const reply = async id => {
      hide(req);
      const ok = await animate(id, res, [{ left: END, opacity: 0 }, { opacity: 1, offset: .15 }, { left: "0px", opacity: 1 }], 650);
      hide(res);
      return ok;
    };
    async function cycle(id) {
      for (const el of [req, res, bar]) el.getAnimations().forEach(anim => anim.cancel());
      card.dataset.state = "zero";
      if (!await wait(id, 1800) || !await send(id)) return;
      card.dataset.state = "starting";
      if (!await wait(id, 1500)) return;
      card.dataset.state = "serving";
      if (!await reply(id) || !await wait(id, 300)) return;
      for (let n = 0; n < 2; n++) if (!await send(id) || !await reply(id) || !await wait(id, 250)) return;
      card.dataset.state = "idle";
      if (!await animate(id, bar, [{ width: "0%" }, { width: "100%" }], 3000, "linear") || !await wait(id, 200)) return;
      card.dataset.state = "zero";
      await animate(id, bar, [{ width: "100%" }, { width: "0%" }], 300);
    }
    return {
      play: () => cycle(++run),
      // Only the animations in flight: play() on a finished one would run it again.
      hold: paused => card.getAnimations({ subtree: true }).forEach(anim => {
        if (paused && anim.playState === "running") anim.pause();
        else if (!paused && anim.playState === "paused") anim.play();
      }),
    };
  }

  function buildHero() {
    const wall = document.querySelector("#hero-wall");
    const art = wall.parentElement;
    const nextApp = buildAppWindow();
    const shots = packs.flatMap(pack => (pack.images || []).map(image => ({ ...image, title: pack.title }))).slice(0, 24);
    // With reduced motion or Data Saver the first app stays put.
    if (shots.length < 4 || matchMedia("(prefers-reduced-motion: reduce)").matches || navigator.connection?.saveData) return;
    const columns = [shots.filter((_, n) => n % 2 === 0), shots.filter((_, n) => n % 2 === 1)];
    wall.replaceChildren(...columns.map((column, n) => {
      const track = element("div", `wall-track wall-track-${n + 1}`);
      // The column repeats as two identical halves so the scroll animation can loop seamlessly.
      for (const shot of [...column, ...column, ...column, ...column]) {
        const tile = element("figure", "wall-tile");
        const img = element("img");
        Object.assign(img, { src: shot.src, alt: "", width: 960, height: 600, decoding: "async", loading: "lazy" });
        tile.append(img, element("figcaption", "", shot.title));
        track.append(tile);
      }
      const col = element("div", "wall-column");
      col.append(track);
      return col;
    }));
    wall.hidden = false;
    art.classList.add("has-wall");
    art.dataset.scene = "runtime";
    const serverless = buildServerless(art);
    const pause = document.querySelector("#wall-pause");
    let timer;
    const next = () => {
      const scene = ORDER[(ORDER.indexOf(art.dataset.scene) + 1) % ORDER.length];
      art.dataset.scene = scene;
      if (scene === "serverless") serverless.play();
      timer = setTimeout(next, SCENE_MS[scene]);
    };
    timer = setTimeout(next, FIRST_MS);
    setInterval(() => {
      if (art.dataset.scene === "runtime" && !art.classList.contains("wall-paused") && !document.hidden) nextApp();
    }, APP_MS);
    pause.hidden = false;
    pause.addEventListener("click", () => {
      const paused = art.classList.toggle("wall-paused");
      serverless.hold(paused);
      pause.setAttribute("aria-pressed", String(paused));
      pause.textContent = paused ? "アニメーションを再開" : "アニメーションを停止";
      clearTimeout(timer);
      if (!paused) timer = setTimeout(next, SCENE_MS[art.dataset.scene]);
    });
  }

  // ---------- Outcome tiles and filters ----------

  function buildOutcomes() {
    outcomeTiles.replaceChildren(...OUTCOMES.map(outcome => {
      const tile = element("button", "outcome-tile");
      tile.type = "button";
      tile.dataset.outcome = outcome.id;
      tile.setAttribute("aria-pressed", String(selection.outcome === outcome.id));
      const count = packs.filter(pack => pack.outcome === outcome.id).length;
      const text = element("span", "outcome-text");
      text.append(element("strong", "", outcome.title), element("span", "outcome-blurb", outcome.blurb), element("span", "outcome-count", count ? `${count} 件のパック` : "準備中"));
      tile.append(icon(outcome.icon, "outcome-icon"), text);
      tile.addEventListener("click", () => {
        selection.outcome = selection.outcome === outcome.id ? "" : outcome.id;
        updateChips();
        render();
      });
      return tile;
    }));
  }

  function buildFilters() {
    filters.replaceChildren();
    for (const [key, label, all] of [["industry", "業種", "すべての業種"], ["function", "業務領域", "すべての業務領域"]]) {
      const wrap = element("div", "filter-select");
      const select = element("select");
      select.id = `filter-${key}`;
      select.dataset.filter = key;
      const name = element("label", "sr-only", label);
      name.htmlFor = select.id;
      select.append(new Option(all, ""));
      for (const value of [...new Set(packs.map(pack => pack[key]))].sort()) {
        select.append(new Option(`${value}（${packs.filter(pack => pack[key] === value).length}）`, value));
      }
      select.value = selection[key];
      select.addEventListener("change", () => { selection[key] = select.value; updateChips(); render(); });
      wrap.append(name, select);
      filters.append(wrap);
    }
  }

  function updateChips() {
    filters.querySelectorAll("select").forEach(select => {
      select.value = selection[select.dataset.filter];
      select.classList.toggle("active", Boolean(select.value));
    });
    outcomeTiles.querySelectorAll("button").forEach(tile => tile.setAttribute("aria-pressed", String(selection.outcome === tile.dataset.outcome)));
  }

  // ---------- Cards ----------

  function packCard(pack) {
    const card = element("article", "pack-card");
    card.dataset.packId = pack.id;
    card.setAttribute("aria-labelledby", `pack-${pack.id}`);
    const badges = element("div", "card-top");
    const labels = element("span", "card-badges");
    labels.append(element("span", "badge", pack.industry), element("span", "badge function-badge", pack.function));
    badges.append(labels);
    const heading = element("h3");
    heading.id = `pack-${pack.id}`;
    const titleButton = element("button", "title-button", pack.title);
    titleButton.type = "button";
    titleButton.setAttribute("aria-haspopup", "dialog");
    titleButton.addEventListener("click", () => openDetails(pack.id, titleButton));
    heading.append(titleButton);
    card.append(industryBand(pack), badges, heading, element("p", "pack-summary", pack.summary));
    // A working app beats screenshots: cards with a hosted example show Try it! in the band.
    if (pack.demoUrl) {
      const quick = element("span", "card-quick");
      quick.append(link("▶ Try it!", pack.demoUrl, "try-link", `${pack.title} をブラウザで試す`));
      card.append(quick);
    }
    const owner = element("p", "pack-owner", "作成 ");
    owner.append(element("span", "owner-name", pack.author));
    card.append(owner);
    const features = element("ul", "feature-tags");
    features.setAttribute("aria-label", "Snowflake の機能");
    pack.features.forEach(feature => features.append(element("li", "", feature)));
    card.append(features);
    if (pack.featuresNote) card.append(element("p", "card-note", pack.featuresNote));
    const actions = element("div", "card-actions");
    actions.append(link("View pack ↗", pack.pagesUrl, "button primary", `${pack.title} の説明ページ`));
    const details = element("button", "details-link", "Details");
    details.type = "button";
    details.setAttribute("aria-haspopup", "dialog");
    details.setAttribute("aria-label", `${pack.title} の詳細`);
    details.addEventListener("click", () => openDetails(pack.id, details));
    actions.append(details, repoLink(pack, "repo-link"));
    card.append(actions);
    return card;
  }

  // `repoNote` marks a restricted repository (e.g. employees only). It only goes into the link's
  // accessible name: a visible tag wraps the action rows, so say it in `featuresNote` instead.
  function repoLink(pack, className) {
    const label = `${pack.title} のリポジトリ${pack.repoNote ? `（${pack.repoNote}）` : ""}`;
    return link("View code ↗", pack.repoUrl, className, label);
  }

  // ---------- Details drawer ----------

  // The prompt clones `sourceUrl` when the View code repository is not public.
  function cocoPrompt(pack) {
    return `${pack.sourceUrl || pack.repoUrl} をクローンし、README に沿って ${pack.title} の例を同梱の合成データで動かしてください（Snowflake アカウントには接続しないこと）。そのうえでデータモデルを説明し、自社の開発用テーブルに対応づける方法を提案してください。作成や変更をする前に、必ず計画を見せてください。`;
  }

  async function copyText(text) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      const area = element("textarea");
      area.value = text;
      area.setAttribute("readonly", "");
      area.style.position = "fixed";
      area.style.opacity = "0";
      document.body.append(area);
      area.select();
      let ok = false;
      try { ok = document.execCommand("copy"); } catch { ok = false; }
      area.remove();
      return ok;
    }
  }

  function copyButton(label, getText, className = "button secondary") {
    const button = element("button", className, label);
    button.type = "button";
    button.addEventListener("click", async () => {
      const ok = await copyText(getText());
      button.textContent = ok ? "コピーしました" : "コピーできませんでした";
      copyStatus.textContent = ok ? `${label}：クリップボードにコピーしました。` : "コピーできませんでした。テキストを選択してコピーしてください。";
      setTimeout(() => { button.textContent = label; }, 1800);
    });
    return button;
  }

  function gallery(pack) {
    const box = element("div", "drawer-gallery");
    const main = element("img", "drawer-shot");
    main.width = 960;
    main.height = 600;
    const caption = element("p", "drawer-caption");
    const thumbs = element("div", "drawer-thumbs");
    const select = n => {
      main.src = pack.images[n].src;
      main.alt = pack.images[n].alt;
      caption.textContent = `${n + 1}/${pack.images.length} · ${pack.images[n].alt}`;
      thumbs.querySelectorAll("button").forEach((thumb, i) => thumb.setAttribute("aria-current", String(i === n)));
    };
    pack.images.forEach((image, n) => {
      const thumb = element("button", "drawer-thumb");
      thumb.type = "button";
      thumb.setAttribute("aria-label", `スクリーンショット ${n + 1}：${image.alt}`);
      const img = element("img");
      Object.assign(img, { src: image.src, alt: "", width: 160, height: 100, loading: "lazy" });
      thumb.append(img);
      thumb.addEventListener("click", () => select(n));
      thumbs.append(thumb);
    });
    box.append(main, caption);
    if (pack.images.length > 1) box.append(thumbs);
    select(0);
    return box;
  }

  function section(title, ...content) {
    const block = element("section", "drawer-section");
    block.append(element("h3", "", title), ...content);
    return block;
  }

  function renderDetails(pack) {
    const outcome = OUTCOMES.find(item => item.id === pack.outcome);
    const badges = element("div", "card-top");
    const labels = element("span", "card-badges");
    labels.append(element("span", "badge", pack.industry), element("span", "badge function-badge", pack.function));
    badges.append(labels);
    const title = element("h2", "drawer-title", pack.title);
    title.id = "drawer-title";
    const owner = element("p", "drawer-owner", "作成 ");
    owner.append(element("span", "owner-name", pack.author), ` · 最終確認 ${pack.updated.replace("-", "年")}月`);
    const parts = [industryBand(pack, "drawer-visual"), badges, title, element("p", "drawer-summary", pack.summary), owner];
    if (outcome) {
      const chip = element("p", "drawer-outcome");
      chip.append(icon(outcome.icon, "outcome-icon"), outcome.title);
      parts.push(chip);
    }
    if (pack.images) parts.push(gallery(pack));
    const features = element("ul", "feature-tags");
    pack.features.forEach(feature => features.append(element("li", "", feature)));
    parts.push(section("Snowflake の機能", features, ...(pack.featuresNote ? [element("p", "", pack.featuresNote)] : [])));
    const runs = pack.demoUrl
      ? "合成データで、ブラウザだけで動きます。アカウントもインストールも不要です。手元で動かす手順はリポジトリの README にあります。"
      : "同梱のサンプルデータで、Snowflake アカウントなしで動きます。手順はリポジトリの README にあります。";
    parts.push(section("試す", element("p", "", runs)));
    const prompt = element("pre", "coco-prompt");
    prompt.textContent = cocoPrompt(pack);
    parts.push(section("CoCo で自分のものに", element("p", "", "CoCo（Snowflake の AI コーディングエージェント）を開き、このプロンプトを貼り付けて始めます。"), prompt, copyButton("プロンプトをコピー", () => cocoPrompt(pack))));
    const actions = element("div", "drawer-actions");
    if (pack.demoUrl) actions.append(link("▶ Try it!", pack.demoUrl, "button primary", `${pack.title} をブラウザで試す`));
    actions.append(
      link("View pack ↗", pack.pagesUrl, pack.demoUrl ? "button secondary" : "button primary", `${pack.title} の説明ページ`),
      repoLink(pack, "button secondary"),
      copyButton("リンクをコピー", () => shareUrl({ pack: pack.id }), "button secondary"),
    );
    parts.push(actions, element("p", "drawer-note", "合成データで動く説明用の出発点で、そのまま本番で使えるものではありません。"));
    drawer.replaceChildren(...parts);
  }

  let lastTrigger = null;

  function openDetails(id, trigger) {
    const pack = packs.find(item => item.id === id);
    if (!pack) return;
    lastTrigger = trigger || null;
    openPackId = id;
    renderDetails(pack);
    if (!dialog.open) dialog.showModal();
    dialog.scrollTop = 0;
    document.querySelector("#drawer-close").focus();
    syncUrl();
  }

  dialog.addEventListener("close", () => {
    const closedId = openPackId;
    openPackId = "";
    syncUrl();
    const fallback = grid.querySelector(`[data-pack-id="${CSS.escape(closedId)}"] .title-button`);
    const target = lastTrigger && document.contains(lastTrigger) ? lastTrigger : fallback;
    if (target) target.focus({ preventScroll: true });
  });
  dialog.addEventListener("click", event => { if (event.target === dialog) dialog.close(); });
  document.querySelector("#drawer-close").addEventListener("click", () => dialog.close());

  // ---------- Shareable URLs: ?q=&outcome=&industry=&function=&pack= ----------

  function shareUrl(overrides = {}) {
    const state = { q: search.value.trim(), ...selection, pack: openPackId, ...overrides };
    const params = new URLSearchParams();
    for (const key of ["q", "outcome", "industry", "function", "pack"]) if (state[key]) params.set(key, state[key]);
    const query = params.toString();
    return `${location.origin}${location.pathname}${query ? `?${query}` : ""}`;
  }

  function syncUrl() {
    const url = shareUrl();
    if (url !== location.href.split("#")[0]) history.replaceState(null, "", url + location.hash);
  }

  function applyUrl() {
    const params = new URLSearchParams(location.search);
    const known = key => new Set(packs.map(pack => pack[key]));
    const q = (params.get("q") || "").slice(0, 100);
    if (q) search.value = q;
    if (known("industry").has(params.get("industry"))) selection.industry = params.get("industry");
    if (known("function").has(params.get("function"))) selection.function = params.get("function");
    if (OUTCOMES.some(outcome => outcome.id === params.get("outcome"))) selection.outcome = params.get("outcome");
    const pack = params.get("pack");
    return { pack, shared: Boolean(q || selection.industry || selection.function || selection.outcome || pack) };
  }

  // ---------- Render ----------

  function render() {
    const terms = search.value.trim().toLocaleLowerCase().split(/\s+/).filter(Boolean);
    const matches = packs.filter(pack => {
      const outcome = OUTCOMES.find(item => item.id === pack.outcome);
      const content = [pack.title, pack.summary, pack.industry, pack.function, outcome?.title || "", ...pack.features, ...(pack.tags || [])].join(" ").toLocaleLowerCase();
      return terms.every(term => content.includes(term)) && Object.entries(selection).every(([key, value]) => !value || pack[key] === value);
    });
    grid.replaceChildren(...matches.map(packCard));
    empty.hidden = matches.length !== 0;
    status.textContent = `${matches.length} 件のパックを表示 · 全 ${packs.length} 件`;
    syncUrl();
  }

  function buildContributors() {
    const strip = document.querySelector("#contributors");
    const people = new Map();
    packs.forEach(pack => people.set(pack.author, (people.get(pack.author) || 0) + 1));
    const list = strip.querySelector("ul");
    list.replaceChildren(...[...people.entries()].sort((a, b) => b[1] - a[1]).map(([name, count]) => {
      const item = element("li", "contributor");
      item.append(element("span", "owner-name", name), element("span", "contributor-count", `${count} 件`));
      return item;
    }));
    strip.hidden = !people.size;
  }

  function reset() {
    search.value = "";
    Object.keys(selection).forEach(key => { selection[key] = ""; });
    updateChips();
    render();
    search.focus();
  }

  async function load() {
    error.hidden = true;
    status.textContent = "カタログを読み込んでいます…";
    try {
      const response = await fetch("./packs.json", { credentials: "omit", cache: "no-cache" });
      if (!response.ok) throw new Error(`Catalog request failed (${response.status}).`);
      packs = validateCatalog(await response.json());
      const { pack, shared } = applyUrl();
      buildHero();
      buildOutcomes();
      buildFilters();
      updateChips();
      render();
      buildContributors();
      if (shared) document.querySelector("#catalog").scrollIntoView();
      if (pack) openDetails(pack);
    } catch (failure) {
      error.hidden = false;
      status.textContent = "カタログを表示できません。";
      console.error("Snow Packs Japan:", failure.message);
    }
  }

  const copyView = document.querySelector("#copy-view");
  copyView.addEventListener("click", async () => {
    const label = "この表示のリンクをコピー";
    const ok = await copyText(shareUrl({ pack: "" }));
    copyView.textContent = ok ? "コピーしました" : "コピーできませんでした";
    copyStatus.textContent = ok ? "この表示へのリンクをコピーしました。" : "コピーできませんでした。";
    setTimeout(() => { copyView.textContent = label; }, 1800);
  });
  search.addEventListener("input", render);
  document.querySelector("#reset-filters").addEventListener("click", reset);
  document.querySelector("#reset-empty").addEventListener("click", reset);
  document.querySelector("#retry-load").addEventListener("click", load);
  load();
})();
