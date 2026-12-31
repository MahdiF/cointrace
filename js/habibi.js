// Cointrace: the top 100 coins as a tray of struck coins. No build step, no dependencies.
(() => {
  "use strict";
  const $ = (s, r = document) => r.querySelector(s);
  const NS = "http://www.w3.org/2000/svg";
  const root = document.documentElement;
  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; };
  const sv = (tag, at = {}, ...kids) => { const n = document.createElementNS(NS, tag); for (const k in at) n.setAttribute(k, at[k]); n.append(...kids); return n; };
  const store = { get(k) { try { return localStorage.getItem(k); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch {} } };

  /* ── Numbers ── */
  function price(p) {
    if (!Number.isFinite(p)) return "$–";
    if (p < 1 && p.toFixed(4) === "1.0000") p = 1;
    const d = p >= 1000 ? 0 : p >= 1 ? 2 : p >= .01 ? 4 : p > 0 ? 2 - Math.floor(Math.log10(p)) : 2;
    const [a, b] = p.toFixed(Math.min(d, 20)).split(".");
    return "$" + a.replace(/\B(?=(\d{3})+$)/g, ",") + (b ? "." + b : "");
  }
  function change(p) {
    p = Number(p) || 0;
    const a = Math.abs(p).toFixed(2), dir = a === "0.00" ? "flat" : p > 0 ? "up" : "down";
    return { dir, text: (dir === "flat" ? "±" : dir === "up" ? "+" : "−") + a + "%" };
  }
  function compact(n) {
    if (!(n > 0)) return "–";
    const U = ["", "K", "M", "B", "T", "Q"];
    let i = 0;
    while (n >= 999.5 && i < U.length - 1) { n /= 1000; i++; }
    return (n >= 99.95 ? n.toFixed(0) : n >= 9.995 ? n.toFixed(1) : n.toFixed(2)) + U[i];
  }
  const usd = (n) => n > 0 ? "$" + compact(n) : "–";
  const SHAPE = { up: "M5 .8 9.600 9H.4z", down: "M5 9.200.4 1h9.200z", flat: "M1 3.800h8v2.400H1z" };
  function fillChange(node, ch) { node.replaceChildren(sv("svg", { viewBox: "0 0 10 10", "aria-hidden": "true" }, sv("path", { d: SHAPE[ch.dir] })), ch.text); node.classList.toggle("up", ch.dir === "up"); }

  /* ── Color: the coin's own hue, its lightness held where it reads on each ground ── */
  function toRgb(L, C, H) {
    const h = H * Math.PI / 180, a = C * Math.cos(h), b = C * Math.sin(h);
    const l = (L + .3963377774 * a + .2158037573 * b) ** 3, m = (L - .1055613458 * a - .0638541728 * b) ** 3, s = (L - .0894841775 * a - 1.291485548 * b) ** 3;
    return [4.0767416621 * l - 3.3077115913 * m + .2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - .3413193965 * s, -.0041960863 * l - .7034186147 * m + 1.707614701 * s];
  }
  const inGamut = (c) => c.every((v) => v > -.002 && v < 1.002);
  function luma(c) { const f = (v) => (v /= 255) <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; return .2126 * f(c[0]) + .7152 * f(c[1]) + .0722 * f(c[2]); }
  function css(L, C, H) {
    let c = toRgb(L, C, H);
    while (!inGamut(c) && C > .004) { C -= .004; c = toRgb(L, C, H); }
    c = c.map((v) => clamp(v));
    const lum = .2126 * c[0] + .7152 * c[1] + .0722 * c[2];
    return { css: `rgb(${c.map((v) => Math.round(255 * (v <= .0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - .055))).join(" ")})`, lum };
  }
  function lch(hex) {
    const [r, g, b] = [1, 3, 5].map((i) => { const v = parseInt(hex.slice(i, i + 2), 16) / 255; return v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; });
    const l = Math.cbrt(.4122214708 * r + .5363325363 * g + .0514459929 * b), m = Math.cbrt(.2119034982 * r + .6806995451 * g + .1073969566 * b), s = Math.cbrt(.0883024619 * r + .2817188376 * g + .6299787005 * b);
    const A = 1.9779984951 * l - 2.428592205 * m + .4505937099 * s, B = .0259040371 * l + .7827717662 * m - .808675766 * s;
    return [.2104542553 * l + .793617785 * m - .0040720468 * s, Math.hypot(A, B), (Math.atan2(B, A) * 180 / Math.PI + 360) % 360];
  }
  function pour(L, C, H, on) { // white ink where the brand uses white: the pour deepens until it passes AA
    let c = css(L, C, H);
    if (on !== "#FFFFFF" || L > .72) return [c.css, 1.05 / (c.lum + .05) >= 4.6 ? "#fff" : "#12100e"];
    while (1.05 / (c.lum + .05) < 4.6 && L > .2) c = css(L -= .01, C, H);
    return [c.css, "#fff"];
  }
  function metal(hex) {
    const n = parseInt(hex.slice(1), 16), on = 1.05 / (luma([n >> 16, n >> 8 & 255, n & 255]) + .05) >= 3 ? "#FFFFFF" : "#0E0F11";
    let [L, C, H] = lch(hex);
    if (C < .02) { C = Math.min(C, .006); H = 75; } // near-black brands: plain steel
    const pl = pour(Math.min(L, .9), C, H, on), pd = pour(clamp(L, .42, .88), C, H, on);
    return { "--rim-l": css(clamp(L - .03, .38, C > .1 && H > 75 && H < 160 ? .77 : .7), C, H).css, "--rim-d": css(clamp(L + .02, .6, .86), C, H).css, "--pour-l": pl[0], "--pour-d": pd[0], "--on-l": pl[1], "--on-d": pd[1] };
  }

  /* ── Faces: prepared ones ship with the site (scripts/coin-faces.py). A coin too new to have one is struck here ── */
  const FACES = window.COINS || {}, STEEL = "#1A1B1E", struck = new Map();
  function face(c) { return c.id in FACES ? { src: `images/coins/${encodeURIComponent(c.id)}.webp`, color: FACES[c.id] } : null; }
  function strike(c) {
    if (!struck.has(c.id)) struck.set(c.id, new Promise((done) => {
      const im = new Image(), N = 192;
      im.crossOrigin = "anonymous";
      im.onerror = () => done(null);
      im.onload = () => {
        try {
          const cv = document.createElement("canvas"); cv.width = cv.height = N;
          const g = cv.getContext("2d", { willReadFrequently: true }), k = N / Math.max(im.width, im.height), w = im.width * k, h = im.height * k;
          g.drawImage(im, (N - w) / 2, (N - h) / 2, w, h);
          const px = g.getImageData(0, 0, N, N).data, at = (x, y) => { const i = (Math.round(y) * N + Math.round(x)) * 4; return px.slice(i, i + 4); };
          let ring = [], sum = [0, 0, 0], n = 0; const hues = {};
          for (let t = 0; t < 72; t++) { const p = at(95.5 + 86 * Math.cos(t * Math.PI / 36), 95.5 + 86 * Math.sin(t * Math.PI / 36)); if (p[3] > 200) ring.push(p); }
          for (let y = 0; y < N; y += 3) for (let x = 0; x < N; x += 3) {
            const p = at(x, y); if (p[3] <= 200) continue;
            n++; for (let i = 0; i < 3; i++) sum[i] += p[i];
            const hi = Math.max(p[0], p[1], p[2]), lo = Math.min(p[0], p[1], p[2]), s = hi ? (hi - lo) / hi : 0;
            if (s <= .28 || hi <= 64) continue;
            const d = hi - lo, hue = hi === p[0] ? ((p[1] - p[2]) / d + 6) % 6 : hi === p[1] ? (p[2] - p[0]) / d + 2 : (p[0] - p[1]) / d + 4;
            const q = hues[Math.floor(hue * 3)] ||= { w: 0, n: 0, c: [0, 0, 0] }, v = s * hi;
            q.w += v; q.n++; for (let i = 0; i < 3; i++) q.c[i] += p[i] * v;
          }
          if (!n) return done(null);
          const q = Object.values(hues).sort((a, b) => b.w - a.w), tinted = q.reduce((a, b) => a + b.n, 0) / n > .05;
          const hex = (c) => "#" + c.map((v) => Math.round(v).toString(16).padStart(2, "0")).join("");
          const mean = sum.map((v) => v / n), whole = ring.length > 67;
          const edge = [0, 1, 2].map((i) => ring.reduce((a, p) => a + p[i], 0) / (ring.length || 1));
          g.globalCompositeOperation = "source-over"; g.clearRect(0, 0, N, N);
          g.fillStyle = whole ? hex(edge) : luma(mean) < .55 ? "#fff" : "#16181c"; g.fillRect(0, 0, N, N);
          if (whole) { g.fillStyle = "#fff"; if (at(96, 96)[3] < 128) { g.beginPath(); g.arc(96, 96, 84, 0, 7); g.fill(); } }
          const z = whole ? 1 : .7; g.drawImage(im, (N - w * z) / 2, (N - h * z) / 2, w * z, h * z);
          done({ src: cv.toDataURL("image/png"), color: tinted ? hex(q[0].c.map((v) => v / q[0].w)) : STEEL });
        } catch { done(null); }
      };
      im.src = c.image;
    }));
    return struck.get(c.id);
  }
  const PLAIN = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 1 1'%3E%3Cpath fill='%23cbbfa9' d='M0 0h1v1H0z'/%3E%3C/svg%3E";
  function dress(im, c, then) {
    const f = face(c), late = () => { im.onerror = null; strike(c).then((s) => { im.src = s ? s.src : PLAIN; if (s && then) then(metal(s.color)); }); };
    if (f) { im.onerror = late; im.src = f.src; } else late();
    return metal(f ? f.color : STEEL);
  }

  /* ── Striking a coin ── */
  function disc() { const b = el("span", "body"); b.append(el("span", "side"), el("span", "rim"), el("span", "seat")); return b; }
  function logo(cls) { const im = el("img", cls); im.alt = ""; im.draggable = false; im.width = im.height = 192; im.decoding = "async"; return im; }
  function reverse(c) {
    const body = disc(), field = el("span", "field"), mark = logo("mark");
    dress(mark, c);
    const s = c.spark && c.spark.length > 1 ? c.spark : [1, 1];
    const lo = Math.min(...s), hi = Math.max(...s), mid = (lo + hi) / 2, span = Math.max(hi - lo, mid * .012) || 1; // a stablecoin's week stays flat
    const pts = s.map((v, i) => (1.5 + 97 * i / (s.length - 1)).toFixed(2) + " " + (46.5 - 17 * (v - mid) / span).toFixed(2));
    const line = "M" + pts.join("L");
    const y0 = pts[0].split(" ")[1], y1 = pts.at(-1).split(" ")[1];
    const svg = sv("svg", { viewBox: "0 0 100 100", role: "img", "aria-label": c.spark ? "7 days " + change((s.at(-1) / s[0] - 1) * 100).text : "7 days" },
      sv("path", { class: "area", d: `M-2 ${y0}L${pts.join("L")}L102 ${y1}V102H-2Z` }), sv("path", { class: "week", d: line }));
    const facts = el("dl", "facts");
    for (const [k, t, v] of [["m", "Market cap", usd(c.market_cap)], ["v", "Volume", usd(c.total_volume)], ["s", "Supply", compact(c.circulating_supply)]]) {
      const d = el("div", k); d.append(el("dt", "", t), el("dd", "", v)); facts.append(d);
    }
    field.append(svg, mark, facts);
    body.append(field);
    return body;
  }

  /* ── State ── */
  const FAVS = "cointrace-favorites", THEME = "cointrace-theme";
  const favs = new Set();
  const readFavs = () => { favs.clear(); try { const v = JSON.parse(store.get(FAVS) || "[]"); if (Array.isArray(v)) v.forEach((x) => favs.add(String(x))); } catch {} };
  readFavs();
  const tray = $("#tray"), q = $("#q"), only = $("#only"), none = $("#none"), say = $("#say"), wipe = $("#wipe");
  let cells = [], starred = false, ready = false, cur = null;

  function apply() {
    const t = q.value.trim().toLowerCase();
    let n = 0;
    for (const x of cells) {
      const show = (!t || x.key.includes(t)) && (!starred || favs.has(x.c.id));
      x.li.hidden = !show; if (show) n++;
    }
    tray.classList.toggle("flat", !!t || starred);
    wipe.hidden = !q.value;
    none.hidden = !ready || n > 0;
    $("#none-q").toggleAttribute("hidden", starred && !t); $("#none-s").toggleAttribute("hidden", !(starred && !t));
    if (ready) say.textContent = t || starred ? (n ? `${n} coins` : "No coins") : "";
  }
  function mark(x) {
    const on = favs.has(x.c.id);
    x.k.classList.toggle("fav", on);
    x.star.setAttribute("aria-pressed", on);
  }
  function toggle(x) {
    favs.has(x.c.id) ? favs.delete(x.c.id) : favs.add(x.c.id);
    store.set(FAVS, JSON.stringify([...favs]));
    mark(x);
    return favs.has(x.c.id);
  }

  const paint = (k, m) => { for (const v in m) k.style.setProperty(v, m[v]); };
  function cell(c) {
    const li = el("li", "cell"), btn = el("button", "open"), k = el("span", "k"), cap = el("span", "cap"), body = disc(), im = logo("face");
    const x = { c: {}, li, btn, k, body, im, nm: el("span", "nm"), pr: el("span", "pr"), chg: el("span", "ch"), star: el("button", "star") };
    li.dataset.id = c.id;
    if (cells.length >= 28) im.loading = "lazy";
    x.m = dress(im, c, (m) => { x.m = m; paint(k, m); });
    paint(k, x.m);
    body.append(im);
    k.append(el("span", "trace"), body);
    cap.append(x.nm, x.pr, x.chg);
    btn.type = x.star.type = "button";
    btn.setAttribute("aria-haspopup", "dialog");
    btn.append(k, cap);
    x.star.append($("#only svg").cloneNode(true));
    li.append(btn, x.star);
    btn.onclick = () => open(x);
    x.star.onclick = () => { toggle(x); if (starred) apply(); };
    fill(x, c);
    mark(x);
    return x;
  }
  function fill(x, c) { // new numbers on a coin that is already on the page
    const was = x.pr.textContent, now = price(c.current_price);
    x.c = c; x.ch = change(c.price_change_percentage_24h);
    x.key = (c.name + " " + c.symbol).toLowerCase();
    if (x.nm.textContent !== c.name) { x.nm.textContent = x.nm.title = c.name; x.star.setAttribute("aria-label", `Star ${c.name}`); }
    if (was !== now) {
      x.pr.textContent = now;
      if (was && !calm.matches) x.pr.animate([{ opacity: .25 }, { opacity: 1 }], { duration: 280, easing: "cubic-bezier(0.23, 1, 0.32, 1)" });
    }
    if (x.chg.textContent !== x.ch.text) fillChange(x.chg, x.ch);
    x.btn.setAttribute("aria-label", `${c.name}, ${now}, ${x.ch.text}`);
    if (cur === x) { $("#dlg-price").textContent = now; fillChange($("#dlg-ch"), x.ch); }
  }

  /* Coins fall onto their traces, in reading order. Held in a frame request, so a hidden page never spends it. */
  async function drop() {
    if (calm.matches) return;
    tray.classList.add("wait");
    await Promise.race([Promise.all(cells.slice(0, 24).map((x) => x.im.decode().catch(() => {}))), new Promise((r) => setTimeout(r, 600))]);
    requestAnimationFrame(() => {
      const H = innerHeight || 900, seen = cells.filter((x) => { const r = x.k.getBoundingClientRect(); return !x.li.hidden && r.width && r.top < H && r.bottom > 0; });
      seen.forEach((x, i) => {
        x.body.style.setProperty("--dl", Math.round(620 * i / Math.max(seen.length, 12)) + "ms");
        x.body.classList.add("drop");
        x.body.addEventListener("animationend", () => x.body.classList.remove("drop"), { once: true });
      });
      tray.classList.remove("wait");
    });
  }

  /* ── Opening ── */
  const dlg = $("#dlg"), bigk = $("#bigk"), flip = $("#flip"), bigStar = $("#big-star");
  let run = null, closing = false;
  const TRAVEL = "cubic-bezier(0.77, 0, 0.175, 1)";
  function path(from) { // turns while tray-sized, then comes up to the eye, so the face is never seen blown up
    const b = bigk.getBoundingClientRect(), k = from.width / b.width, out = [];
    const dx = from.left + from.width / 2 - b.left - b.width / 2, dy = from.top + from.height / 2 - b.top - b.height / 2;
    for (let i = 0; i <= 24; i++) {
      const e = i / 24, z = e < .5 ? k * (1 + .3 * e) : k * 1.15 + (1 - k * 1.15) * (1 - (1 - (e - .5) * 2) ** 2);
      out.push({ transform: `translate(${(dx * (1 - e)).toFixed(2)}px, ${(dy * (1 - e)).toFixed(2)}px) scale(${z.toFixed(4)}) perspective(1500px) rotateY(${(180 * e).toFixed(2)}deg)` });
    }
    return out;
  }
  const inView = (r) => r.width > 0 && r.bottom > 0 && r.top < innerHeight;

  function open(x) {
    if (dlg.open) return;
    cur = x; closing = false;
    const c = x.c, small = x.k.getBoundingClientRect();
    paint(bigk, x.m);
    const front = x.body.cloneNode(true); front.classList.remove("drop");
    $(".face", front).loading = "eager";
    $("#obv").replaceChildren(front);
    $("#rev").replaceChildren(reverse(c));
    bigStar.setAttribute("aria-label", `Star ${c.name}`);
    bigStar.setAttribute("aria-pressed", favs.has(c.id));
    const h = $("#dlg-name"), sym = c.symbol.toUpperCase().replace(/_/g, " ");
    h.textContent = c.name;
    const known = c.name.toUpperCase().split(/[\s()]+/).includes(sym);
    h.append(" ", el("span", "", (known ? "" : sym + "\u00a0") + "#" + (c.market_cap_rank || cells.indexOf(x) + 1)));
    $("#dlg-price").textContent = price(c.current_price);
    fillChange($("#dlg-ch"), x.ch);
    dlg.showModal(); dlg.focus({ preventScroll: true }); dlg.scrollTop = 0;
    void dlg.offsetWidth;
    dlg.classList.add("on");
    x.k.classList.add("gone");
    run = calm.matches ? bigk.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 200 }) : flip.animate(path(small), { duration: 460, easing: TRAVEL });
  }
  function shut() {
    if (!dlg.open || closing) return;
    closing = true;
    dlg.classList.remove("on");
    if (run) run.cancel();
    const to = cur.k.getBoundingClientRect();
    run = !calm.matches && inView(to)
      ? flip.animate(path(to).reverse(), { duration: 270, easing: TRAVEL, fill: "forwards" })
      : bigk.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 140, fill: "forwards" });
    const mine = run, done = () => { if (run === mine && dlg.open) dlg.close(); };
    run.onfinish = done; setTimeout(done, calm.matches ? 160 : 300); // a throttled page may never report the finish
  }
  dlg.addEventListener("close", () => { // also catches a close the browser forced
    dlg.classList.remove("on");
    if (run) { run.onfinish = null; run.cancel(); run = null; }
    if (cur) { cur.k.classList.remove("gone"); cur = null; }
    closing = false;
    apply();
  });
  bigStar.onclick = () => { if (cur) bigStar.setAttribute("aria-pressed", toggle(cur)); };
  dlg.addEventListener("cancel", (e) => { e.preventDefault(); shut(); });
  dlg.addEventListener("click", (e) => { if (!e.target.closest(".star, .big-cap")) shut(); });
  const still = (e) => { if (dlg.scrollHeight <= dlg.clientHeight + 1 && !(e.touches && e.touches.length > 1) && !e.ctrlKey) e.preventDefault(); };
  dlg.addEventListener("wheel", still, { passive: false });
  dlg.addEventListener("touchmove", still, { passive: false });

  /* ── Controls ── */
  const settle = () => scrollTo(0, 0);
  q.addEventListener("input", () => { apply(); settle(); });
  wipe.onclick = () => { q.value = ""; apply(); q.focus(); };
  only.onclick = () => { starred = !starred; only.setAttribute("aria-pressed", starred); apply(); settle(); };
  addEventListener("keydown", (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey || dlg.open || e.isComposing) return;
    if (e.key === "/" && !/^(INPUT|TEXTAREA)$/.test(e.target.tagName || "")) { e.preventDefault(); q.focus(); q.select(); }
    else if (e.key === "Escape" && (q.value || e.target === q)) { e.preventDefault(); if (q.value) { q.value = ""; apply(); } else q.blur(); }
  });
  const bar = $("#bar"), onScroll = () => bar.classList.toggle("off", scrollY > 8);
  addEventListener("scroll", onScroll, { passive: true }); onScroll();
  const chrome = () => {
    $('meta[name="theme-color"]').content = root.dataset.theme === "dark" ? "#22211f" : "#eae3d6";
    $("#tab-icon").href = `favicons/icon-${root.dataset.theme}.png`;
  };
  chrome();
  $("#theme").onclick = () => { root.dataset.theme = root.dataset.theme === "dark" ? "light" : "dark"; store.set(THEME, root.dataset.theme); chrome(); };
  matchMedia("(prefers-color-scheme: dark)").addEventListener("change", (e) => { if (!store.get(THEME)) { root.dataset.theme = e.matches ? "dark" : "light"; chrome(); } });
  addEventListener("storage", (e) => { if (e.key === FAVS) { readFavs(); cells.forEach(mark); if (!dlg.open) apply(); } });

  /* ── Prices: the last ones at once, then fresh ones every minute while someone is looking ── */
  const API = "https://api.coingecko.com/api/v3/coins/markets?vs_currency=usd&order=market_cap_desc&per_page=100&page=1&sparkline=";
  const CACHE = "cointrace-cache", EVERY = 60e3, WEEK_EVERY = 30 * 60e3, FIRST_WAIT = 5e3, LONGEST_WAIT = 300e3;
  const KEEP = ["id", "symbol", "name", "image", "current_price", "market_cap", "market_cap_rank", "total_volume", "price_change_percentage_24h", "circulating_supply", "last_updated"];
  const at = $("#at"), fail = $("#fail");
  let stamp = 0, weekStamp = 0, misses = 0, timer = 0, busy = false, resort = true;

  function readCache() {
    try {
      const v = JSON.parse(store.get(CACHE));
      return v && Array.isArray(v.data) && v.data.length && v.timestamp <= Date.now() ? v : null;
    } catch { return null; }
  }
  function thin(list) { // 168 hourly prices become 42, the last one exact
    const n = list.length, out = [];
    for (let i = 0; i < 42; i++) out.push(+list[Math.round(i * (n - 1) / 41)].toPrecision(6));
    return out;
  }
  function clean(rows) {
    const old = new Map(cells.map((x) => [x.c.id, x.c.spark]));
    return rows.filter((r) => r && r.id && r.name && r.symbol).map((r) => {
      const c = {}; for (const k of KEEP) c[k] = r[k];
      const week = r.sparkline_in_7d && r.sparkline_in_7d.price && r.sparkline_in_7d.price.filter(Number.isFinite);
      c.spark = week && week.length > 1 ? thin(week) : old.get(c.id);
      return c;
    });
  }
  function show(coins) {
    const first = !ready, have = new Map(cells.map((x) => [x.c.id, x]));
    if (first || (resort && !dlg.open)) { // coins only change places as the page opens or comes back, never under a finger
      if (first) tray.replaceChildren();
      cells = [];
      for (const c of coins) { const x = have.get(c.id); if (x) { fill(x, c); cells.push(x); have.delete(c.id); } else cells.push(cell(c)); }
      have.forEach((x) => x.li.remove());
      cells.forEach((x, i) => { if (tray.children[i] !== x.li) tray.insertBefore(x.li, tray.children[i] || null); });
    } else for (const c of coins) { const x = have.get(c.id); if (x) fill(x, c); }
    ready = true;
    fail.hidden = true;
    const t = new Date(Math.max(...coins.map((c) => Date.parse(c.last_updated) || 0)) || stamp);
    at.dateTime = t.toISOString();
    at.textContent = Date.now() - t > 864e5 ? t.toLocaleDateString("en-US", { month: "short", day: "numeric" }) : t.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
    if (first || q.value || starred) apply();
    if (first) drop();
  }
  function late() { // the clock already tells how old the prices are; the dot says fresher ones aren't coming through
    const on = misses > 1 && Date.now() - stamp > 2 * EVERY;
    at.classList.toggle("late", on);
    at.title = on ? "Reconnecting" : "";
  }
  function next(ms) { clearTimeout(timer); if (!document.hidden) timer = setTimeout(refresh, ms); }
  async function refresh() {
    if (busy || document.hidden) return;
    const other = readCache(); // another tab may have just asked
    if (other && other.timestamp > stamp && Date.now() - other.timestamp < EVERY) {
      stamp = other.timestamp; weekStamp = other.week || 0; misses = 0;
      show(other.data); late();
      return next(EVERY - (Date.now() - stamp));
    }
    busy = true;
    try {
      const week = Date.now() - weekStamp > WEEK_EVERY || cells.some((x) => !x.c.spark);
      const r = await fetch(API + week, { signal: AbortSignal.timeout(20e3) });
      if (!r.ok) throw new Error(r.status);
      const coins = clean(await r.json());
      if (!coins.length) throw new Error("empty");
      stamp = Date.now(); if (week) weekStamp = stamp;
      misses = 0;
      show(coins); resort = false;
      store.set(CACHE, JSON.stringify({ timestamp: stamp, week: weekStamp, data: coins }));
      next(EVERY);
    } catch { // no signal, or CoinGecko's rate limit: the last prices stay up, and we ask again more and more slowly
      next(Math.min(FIRST_WAIT * 2 ** misses++, LONGEST_WAIT));
      if (!ready) { tray.replaceChildren(); fail.hidden = false; }
    } finally { busy = false; late(); }
  }
  $("#again").onclick = () => { fail.hidden = true; ghosts(); clearTimeout(timer); refresh(); };
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) return clearTimeout(timer);
    const age = Date.now() - stamp;
    if (age > EVERY) { resort = true; misses = 0; refresh(); } else next(EVERY - age);
  });
  addEventListener("online", () => { misses = 0; refresh(); });

  function ghosts() {
    tray.replaceChildren(...Array.from({ length: 24 }, () => {
      const li = el("li", "cell"), o = el("span", "open"), k = el("span", "k ghost"), cap = el("span", "cap");
      li.setAttribute("aria-hidden", "true");
      k.append(el("span", "trace")); cap.append(el("span", "nm", "–"), el("span", "pr", "–"), el("span", "ch", "–"));
      o.append(k, cap); li.append(o);
      return li;
    }));
  }

  const kept = readCache();
  if (kept) { stamp = kept.timestamp; weekStamp = kept.week || 0; show(kept.data); } else ghosts();
  Date.now() - stamp < EVERY && !cells.some((x) => !x.c.spark) ? next(EVERY - (Date.now() - stamp)) : refresh();
})();
