/* PAIMANA – Performance Monitoring redesign (vanilla JS, no build step) */
(function () {
  "use strict";

  const DATA = window.PAIMANA_DATA;
  const main = document.getElementById("main");

  /* ------------------------------------------------------------------ icons */
  const P = {
    search: '<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>',
    chevR: '<path d="m9 18 6-6-6-6"/>',
    chevL: '<path d="m15 18-6-6 6-6"/>',
    arrowR: '<path d="M5 12h14"/><path d="m12 5 7 7-7 7"/>',
    home: '<path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><path d="M9 22V12h6v10"/>',
    info: '<circle cx="12" cy="12" r="10"/><path d="M12 16v-4"/><path d="M12 8h.01"/>',
    zap: '<path d="M13 2 3 14h9l-1 8 10-12h-9l1-8z"/>',
    truck: '<path d="M14 18V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v11a1 1 0 0 0 1 1h2"/><path d="M15 18H9"/><path d="M19 18h2a1 1 0 0 0 1-1v-3.65a1 1 0 0 0-.22-.62l-3.48-4.35A1 1 0 0 0 17.52 8H14"/><circle cx="17" cy="18" r="2"/><circle cx="7" cy="18" r="2"/>',
    train: '<path d="M8 3.1V7a4 4 0 0 0 8 0V3.1"/><path d="m9 15-1-1"/><path d="m15 15 1-1"/><path d="M9 19c-2.8 0-5-2.2-5-5v-4a8 8 0 0 1 16 0v4c0 2.8-2.2 5-5 5Z"/><path d="m8 19-2 3"/><path d="m16 19 2 3"/>',
    plane: '<path d="M17.8 19.2 16 11l3.5-3.5C21 6 21.5 4 21 3c-1-.5-3 0-4.5 1.5L13 8 4.8 6.2c-.5-.1-.9.1-1.1.5l-.3.5c-.2.5-.1 1 .3 1.3L9 12l-2 3H4l-1 1 3 2 2 3 1-1v-3l3-2 3.5 5.3c.3.4.8.5 1.3.3l.5-.2c.4-.3.6-.7.5-1.2z"/>',
    ship: '<path d="M2 21c.6.5 1.2 1 2.5 1 2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1 .6.5 1.2 1 2.5 1 2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1"/><path d="M19.38 20A11.6 11.6 0 0 0 21 14l-9-4-9 4c0 2.9.94 5.34 2.81 7.76"/><path d="M19 13V7a2 2 0 0 0-2-2H7a2 2 0 0 0-2 2v6"/><path d="M12 10v4"/><path d="M12 2v3"/>',
    radio: '<path d="M4.9 16.1C1 12.2 1 5.8 4.9 1.9"/><path d="M7.8 4.7a6.14 6.14 0 0 0-.8 7.5"/><circle cx="12" cy="9" r="2"/><path d="M16.2 4.8c2 2 2.26 5.11.8 7.47"/><path d="M19.1 1.9a9.96 9.96 0 0 1 0 14.1"/><path d="M9.5 18h5"/><path d="m8 22 4-11 4 11"/>',
    users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
    activity: '<path d="M22 12h-4l-3 9L9 3l-3 9H2"/>',
    award: '<circle cx="12" cy="8" r="6"/><path d="M15.48 12.89 17 22l-5-3-5 3 1.52-9.11"/>',
    rupee: '<path d="M6 3h12"/><path d="M6 8h12"/><path d="m6 13 8.5 8"/><path d="M6 13h3"/><path d="M9 13c6.67 0 6.67-10 0-10"/>',
    wallet: '<path d="M19 7V4a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v4h-3a2 2 0 0 0 0 4h3a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1"/><path d="M3 5v14a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-4"/>',
    layers: '<path d="M12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83Z"/><path d="m22 17.65-9.17 4.16a2 2 0 0 1-1.66 0L2 17.65"/><path d="m22 12.65-9.17 4.16a2 2 0 0 1-1.66 0L2 12.65"/>',
    database: '<ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M3 5v14a9 3 0 0 0 18 0V5"/><path d="M3 12a9 3 0 0 0 18 0"/>',
    calendar: '<rect width="18" height="18" x="3" y="4" rx="2"/><path d="M16 2v4"/><path d="M8 2v4"/><path d="M3 10h18"/>',
    external: '<path d="M15 3h6v6"/><path d="M10 14 21 3"/><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>',
    up: '<path d="M7 17 17 7"/><path d="M7 7h10v10"/>',
    down: '<path d="m7 7 10 10"/><path d="M17 7v10H7"/>',
    flat: '<path d="M5 12h14"/>',
    file: '<path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/><path d="M16 13H8"/><path d="M16 17H8"/><path d="M10 9H8"/>',
    link: '<path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>',
    printer: '<path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><path d="M6 9V3a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v6"/><rect x="6" y="14" width="12" height="8" rx="1"/>',
    building: '<rect width="16" height="20" x="4" y="2" rx="2"/><path d="M9 22v-4h6v4"/><path d="M8 6h.01M16 6h.01M12 6h.01M12 10h.01M12 14h.01M16 10h.01M16 14h.01M8 10h.01M8 14h.01"/>',
    anchor: '<path d="M12 22V8"/><path d="M5 12H2a10 10 0 0 0 20 0h-3"/><circle cx="12" cy="5" r="3"/>',
    waves: '<path d="M2 6c.6.5 1.2 1 2.5 1C7 7 7 5 9.5 5c2.6 0 2.4 2 5 2 2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1"/><path d="M2 12c.6.5 1.2 1 2.5 1 2.5 0 2.5-2 5-2 2.6 0 2.4 2 5 2 2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1"/><path d="M2 18c.6.5 1.2 1 2.5 1 2.5 0 2.5-2 5-2 2.6 0 2.4 2 5 2 2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1"/>',
    chart: '<path d="M3 3v16a2 2 0 0 0 2 2h16"/><path d="M18 17V9"/><path d="M13 17V5"/><path d="M8 17v-3"/>',
    target: '<circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/>',
    grid: '<rect width="7" height="7" x="3" y="3" rx="1"/><rect width="7" height="7" x="14" y="3" rx="1"/><rect width="7" height="7" x="14" y="14" rx="1"/><rect width="7" height="7" x="3" y="14" rx="1"/>',
    bars: '<path d="M3 3v18h18"/><path d="M8 17v-4"/><path d="M12 17V9"/><path d="M16 17v-6"/><path d="M20 17V7"/>',
    line: '<path d="M3 3v18h18"/><path d="m7 15 4-5 4 3 5-6"/>',
    note: '<path d="M12 20h9"/><path d="M16.38 3.62a1 1 0 0 1 3 3L7.37 18.64a2 2 0 0 1-.85.5l-2.87.84a.5.5 0 0 1-.62-.62l.84-2.87a2 2 0 0 1 .5-.85z"/>',
  };
  const icon = (name, cls) => `<svg class="ic${cls ? " " + cls : ""}" viewBox="0 0 24 24" aria-hidden="true">${P[name] || P.chart}</svg>`;

  /* ------------------------------------------------------------- metadata */
  const SECTOR_META = {
    // theme: light tint / mid tone / accent (accent passes WCAG AA as text on white)
    "road-transport-highways": { icon: "truck", short: "Roads & Highways", theme: ["#EAF6E4", "#BFE3B0", "#2F7A22"] }, // highway green
    railways: { icon: "train", short: "Railways", theme: ["#FFF1E6", "#FDCDAA", "#C2410C"] }, // railway orange
    "civil-aviation": { icon: "plane", short: "Civil Aviation", theme: ["#E5F3FD", "#B3DAF5", "#1873B5"] }, // sky blue
    "ports-shipping-waterways": { icon: "ship", short: "Ports & Shipping", theme: ["#E0F5F5", "#A9E0DF", "#0B7676"] }, // sea teal
    power: { icon: "zap", short: "Power", theme: ["#FFF5D6", "#F7DD8C", "#9A6412"] }, // energy amber
    telecommunications: { icon: "radio", short: "Telecom", theme: ["#EFEAFD", "#CFC2F5", "#6D4FD1"] }, // signal violet
  };
  // darker shade of the accent, for small text on the tint (keeps ≥4.5:1)
  const shade = (hex, f = 0.82) => "#" + [1, 3, 5].map((i) => Math.round(parseInt(hex.slice(i, i + 2), 16) * f).toString(16).padStart(2, "0")).join("");
  function sectorTheme(slug) {
    const t = (SECTOR_META[slug] || {}).theme;
    return t ? { bg: t[0], mid: t[1], ac: t[2], deep: shade(t[2]) } : null;
  }
  // the live dashboard card's metric icon for an indicator (kpi-icons.js), shown before its title
  function kpiIcon(sec, slug) {
    const L = window.PM_KPI_ICONS;
    const name = L && L.kpi[sec] && L.kpi[sec][slug];
    const svg = name && L.svg[name];
    return svg ? `<span class="kpi-icon" aria-hidden="true">${svg}</span>` : "";
  }
  function secStyle(slug) {
    const t = sectorTheme(slug);
    return t ? `--sec:${t.ac};--sec-bg:${t.bg};--sec-mid:${t.mid};--sec-deep:${t.deep}` : "";
  }
  const CAT_ICONS = { airport: "building", airline: "plane", ports: "anchor", shipping: "ship", "inland-water-transport": "waves" };

  const DIMS = [
    { key: "access", match: /access/i, label: "Access", icon: "users", c: "--d-access", desc: "Reach and availability of infrastructure — capacity, network length and coverage." },
    { key: "util", match: /utili/i, label: "Utilization", icon: "activity", c: "--d-util", desc: "How intensively infrastructure is used — traffic, generation and load factors." },
    { key: "quality", match: /quality/i, label: "Quality", icon: "award", c: "--d-quality", desc: "Reliability, safety and service standards experienced by users." },
    { key: "fiscal", match: /fiscal|revenue/i, label: "Fiscal Cost & Revenue", icon: "rupee", c: "--d-fiscal", desc: "Investment, expenditure and revenue generated by the sector." },
    { key: "afford", match: /afford/i, label: "Affordability", icon: "wallet", c: "--d-afford", desc: "Cost of infrastructure services to the people who use them." },
    { key: "other", match: /.*/, label: "Others", icon: "layers", c: "--d-other", desc: "Supporting statistics." },
  ];
  const dimOf = (name) => DIMS.find((d) => d.match.test(name)) || DIMS[DIMS.length - 1];
  const dimStyle = (d) => `--dc:var(${d.c});--dbg:var(${d.c}-bg)`;

  /* ------------------------------------------------------------- helpers */
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const norm = (s) => String(s || "").replace(/\s+/g, " ").trim();
  const isEmpty = (s) => !norm(s) || /^[-–—]+$/.test(norm(s));

  // Indicators where a fall is an improvement
  const LOWER_BETTER = /loss|accident|casualt|interruption|idle time|waiting|detention|turn-?round|turnaround|deficit|injur|killed/i;
  const NEUTRAL = /expendit|price|outlay|employ|staff|capital employed/i;

  function polarity(kpiName) {
    if (/per engine failure/i.test(kpiName)) return 1;
    if (LOWER_BETTER.test(kpiName)) return -1;
    if (NEUTRAL.test(kpiName)) return 0;
    return 1;
  }

  /** Parse "12.1 % YoY" / "0.6% / 5.8% YoY" / "- 0.3%" into trend parts. */
  function parseChange(raw, kpiName) {
    const s = norm(raw);
    if (isEmpty(s)) return [];
    const hasYoY = /yoy/i.test(s);
    const pol = polarity(kpiName);
    return s.split(/\s*\/\s*/).map((part) => {
      const m = part.replace(/yoy/i, "").trim().match(/^([+\-–])?\s*([\d.,]+)\s*(%?)\s*(.*)$/);
      if (!m) return { kind: "text", text: part };
      const n = parseFloat(m[2].replace(/,/g, ""));
      const neg = m[1] === "-" || m[1] === "–";
      const dir = n === 0 ? 0 : neg ? -1 : 1;
      const tail = m[4] ? " " + m[4] : "";
      const text = `${dir < 0 ? "−" : dir > 0 ? "+" : ""}${m[2]}${m[3]}${tail}${hasYoY ? " YoY" : ""}`;
      const good = dir === 0 || pol === 0 ? 0 : dir * pol;
      return { kind: "num", dir, good, text };
    });
  }

  function trendHTML(t, sr) {
    if (!t) return "";
    if (t.kind === "text") return `<span class="trend trend--text">${esc(t.text)}</span>`;
    const cls = t.good > 0 ? "good" : t.good < 0 ? "bad" : "flat";
    const ic = t.dir > 0 ? "up" : t.dir < 0 ? "down" : "flat";
    const word = t.dir > 0 ? "Increase" : t.dir < 0 ? "Decrease" : "No change";
    return `<span class="trend trend--${cls}">${icon(ic)}<span class="sr-only">${word}${sr ? ", " + sr : ""}: </span>${esc(t.text)}</span>`;
  }

  /** Parse value into single / multi / raw */
  // Split on "/" (or " and ") only at bracket depth 0, so "Chandigarh (5/5)" stays whole.
  function splitTop(v, sepRe) {
    const out = []; let depth = 0, cur = "";
    for (let i = 0; i < v.length; i++) {
      const ch = v[i];
      if (ch === "(") depth++;
      else if (ch === ")") depth = Math.max(0, depth - 1);
      if (depth === 0) { const m = v.slice(i).match(sepRe); if (m && m.index === 0) { out.push(cur); cur = ""; i += m[0].length - 1; continue; } }
      cur += ch;
    }
    out.push(cur);
    return out.map(norm).filter(Boolean);
  }
  // A value part: a number, optionally followed by a label in (possibly nested) brackets.
  const PART = /^(\d[\d,.:]*%?(?:,\s\d[\d.]*%?)?)\s*(?:\((.*)\))?$/;
  function partOf(p) {
    const m = p.match(PART);
    if (!m) return null;
    if (m[2] != null) { let d = 0; for (const ch of m[2]) { d += ch === "(" ? 1 : ch === ")" ? -1 : 0; if (d < 0) return null; } if (d) return null; }
    return { num: m[1], label: m[2] ? norm(m[2]) : "" };
  }

  /** Parse value into single / multi / raw */
  function parseValue(k) {
    let v = norm(k.value);
    const changes = parseChange(k.change, k.name);
    if (isEmpty(v)) return { mode: "empty", changes };
    // leading context such as "New Delhi: 95.20 (Diesel) / 102.12 (Petrol)"
    let caption = "";
    const pre = v.match(/^([A-Za-z][^:\d()]{1,40}):\s*(?=\d)/);
    if (pre) { caption = norm(pre[1]); v = v.slice(pre[0].length); }
    let pieces = splitTop(v, /^\s*\/\s*/);
    let parsed = pieces.map(partOf);
    if (!parsed.every(Boolean)) { pieces = splitTop(v, /^\s+and\s+/i); parsed = pieces.map(partOf); }
    if (parsed.every(Boolean)) {
      let labels = parsed.map((m) => m.label);
      if (pieces.length > 1 && labels.some((l) => !l)) {
        // take labels from the indicator name, e.g. "Airport Revenue: Total and Non-Aeronautical" / "Peak Demand / Peak Met"
        const base = k.name.replace(/\([^)]*\)\s*$/, "").trim();
        const tail = base.includes(":") ? base.split(":").pop() : base;
        let nameParts = tail.split(/\s*\/\s*/);
        if (nameParts.length !== pieces.length) nameParts = tail.split(/\s+and\s+|\s*&\s*/i);
        labels = labels.map((l, i) => l || (nameParts.length === pieces.length ? norm(nameParts[i]) : `Value ${i + 1}`));
      }
      const parts = parsed.map((m, i) => ({ num: m.num, label: labels[i], change: changes.length === pieces.length ? changes[i] : i === 0 && pieces.length === 1 ? changes[0] : null }));
      if (parts.length === 1) return { mode: "single", num: parts[0].num, label: parts[0].label || caption, changes };
      return { mode: "multi", parts, changes, caption };
    }
    return { mode: "raw", text: norm(k.value), changes };
  }

  function shortValue(k) {
    const pv = parseValue(k);
    if (pv.mode === "single") return pv.num;
    if (pv.mode === "multi") return pv.parts.map((p) => p.num).join(" / ");
    if (pv.mode === "raw") return pv.text;
    return "See breakdown";
  }

  function searchValue(k) {
    const pv = parseValue(k);
    if (pv.mode === "single") return pv.num;
    if (pv.mode === "multi") return pv.parts[0].num + (pv.parts.length > 1 ? " …" : "");
    return "";
  }

  /* ------------------------------------------------------------- index */
  const INDEX = [];
  DATA.sectors.forEach((s) => {
    s.categories.forEach((c) => {
      c.dimensions.forEach((d) => {
        d.kpis.forEach((k) => {
          k._dim = dimOf(d.name);
          k._dimName = d.name;
          INDEX.push({ s, c, d, k, hay: `${k.name} ${s.name} ${c.name} ${d.name} ${k.source}`.toLowerCase() });
        });
      });
    });
  });
  const kpisOfCat = (c) => c.dimensions.flatMap((d) => d.kpis);
  const kpisOfSector = (s) => s.categories.flatMap(kpisOfCat);
  const sectorBySlug = (slug) => DATA.sectors.find((s) => s.slug === slug);
  const kpiHref = (s, c, k) => `#/sector/${s.slug}/${c.slug}/${k.slug}`;

  /* ------------------------------------------------------------- chrome */
  function renderSectorNav(active) {
    const nav = document.getElementById("sectorNav");
    nav.innerHTML =
      `<a href="#/" ${!active ? 'aria-current="page"' : ""}>${icon("home")}<span>All sectors</span></a>` +
      DATA.sectors
        .map((s) => `<a href="#/sector/${s.slug}" ${active === s.slug ? 'aria-current="page"' : ""}>${icon(SECTOR_META[s.slug]?.icon)}<span>${esc(SECTOR_META[s.slug]?.short || s.name)}</span></a>`)
        .join("");
    const cur = nav.querySelector('[aria-current="page"]');
    if (cur && cur.scrollIntoView) cur.scrollIntoView({ block: "nearest", inline: "nearest" });
  }
  document.getElementById("footerSectors").innerHTML = DATA.sectors.map((s) => `<li><a href="#/sector/${s.slug}">${esc(s.name)}</a></li>`).join("");

  /* ------------------------------------------------------------- search */
  function attachSearch(root, opts = {}) {
    const input = root.querySelector("input");
    const list = root.querySelector(".search__results");
    let items = [];
    let active = -1;

    const hl = (text, terms) => {
      let out = esc(text);
      terms.forEach((t) => {
        if (t.length < 2) return;
        out = out.replace(new RegExp(`(${t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")})`, "ig"), "<mark>$1</mark>");
      });
      return out;
    };

    function update() {
      const q = input.value.trim().toLowerCase();
      if (!q) { list.hidden = true; input.setAttribute("aria-expanded", "false"); return; }
      const terms = q.split(/\s+/);
      items = INDEX.filter((e) => terms.every((t) => e.hay.includes(t))).slice(0, 12);
      active = -1;
      list.innerHTML = items.length
        ? items
            .map(
              (e, i) => `<a role="option" id="sr-${i}" class="search__item" href="${kpiHref(e.s, e.c, e.k)}" aria-selected="false">
                <span class="ind__icon" style="${dimStyle(e.k._dim)}">${icon(e.k._dim.icon)}</span>
                <span><strong>${hl(e.k.name, terms)}</strong><small>${esc(e.s.name)}${e.s.categories.length > 1 ? " · " + esc(e.c.name) : ""} · ${esc(e.k._dimName)}</small></span>
                <span class="search__val tnum">${esc(searchValue(e.k))}</span></a>`
            )
            .join("")
        : `<div class="search__empty">No indicators match “${esc(input.value)}”. Try a broader word such as “capacity”, “passengers” or “revenue”.</div>`;
      list.hidden = false;
      input.setAttribute("aria-expanded", "true");
    }
    function move(d) {
      if (!items.length) return;
      active = (active + d + items.length) % items.length;
      list.querySelectorAll(".search__item").forEach((el, i) => el.setAttribute("aria-selected", i === active ? "true" : "false"));
      const el = list.querySelector(`#sr-${active}`);
      el && el.scrollIntoView({ block: "nearest" });
      input.setAttribute("aria-activedescendant", `sr-${active}`);
    }
    input.addEventListener("input", update);
    input.addEventListener("focus", () => input.value && update());
    input.addEventListener("keydown", (e) => {
      if (e.key === "ArrowDown") { e.preventDefault(); move(1); }
      else if (e.key === "ArrowUp") { e.preventDefault(); move(-1); }
      else if (e.key === "Enter") { const t = items[active >= 0 ? active : 0]; if (t) { e.preventDefault(); location.hash = kpiHref(t.s, t.c, t.k); } }
      else if (e.key === "Escape") { list.hidden = true; input.setAttribute("aria-expanded", "false"); }
    });
    document.addEventListener("click", (e) => { if (!root.contains(e.target)) list.hidden = true; });
    if (opts.focus) input.focus();
  }

  /* ------------------------------------------------------------- HOME */
  function renderHome() {
    document.title = "PAIMANA · Infrastructure Performance Monitoring Dashboard";
    renderSectorNav(null);
    setHeaderTitle("");
    main.removeAttribute("style"); delete main.dataset.sec;
    const total = INDEX.length;
    const sources = new Set(INDEX.map((e) => e.k.source.split(",")[0].trim())).size;

    // Sector tiles: same content as the live site (icon, name, subtitle), no upfront figures.
    const sectorCards = DATA.sectors
      .map((s, i) => {
        const meta = SECTOR_META[s.slug] || {};
        return `<a class="sector-card" style="${secStyle(s.slug)}" href="#/sector/${s.slug}" aria-label="Open ${esc(s.name)} dashboard">
          <div class="sector-card__art" aria-hidden="true">
            <span class="sector-card__num">${String(i + 1).padStart(2, "0")}</span>
            <span class="sector-card__icon">${icon(meta.icon)}</span>
            <span class="sector-card__ghost">${icon(meta.icon)}</span>
          </div>
          <div class="sector-card__body">
            <h3>${esc(s.name)}</h3>
            <span class="sector-card__cta">View dashboard ${icon("arrowR")}</span>
          </div>
        </a>`;
      })
      .join("");

    main.innerHTML = `
      <section class="hero" aria-labelledby="heroTitle">
        <img class="hero__img" src="https://cms-bucket-tpp-mospi.s3.ap-south-1.amazonaws.com/uploads/1779102970145-365787121.jpg" alt="" />
        <div class="container hero__inner">
          <div class="hero__main">
          <span class="hero__eyebrow">${icon("chart")} PAIMANA · MoSPI</span>
          <h1 id="heroTitle">Infrastructure <span>Performance Monitoring</span> Dashboard</h1>
          <p class="hero__sub">Monitoring India's infrastructure journey towards Viksit Bharat @2047 — one place to track access, quality, utilization, fiscal performance and affordability across key sectors.</p>
          <div class="search" role="search">
            <label for="globalSearch" class="sr-only">Search all indicators</label>
            <div class="search__field">${icon("search")}
              <input id="globalSearch" type="search" autocomplete="off" placeholder="Search indicators — e.g. installed capacity, passengers, toll" role="combobox" aria-expanded="false" aria-controls="globalResults" aria-autocomplete="list" />
              <kbd aria-hidden="true">/</kbd>
            </div>
            <div class="search__results" id="globalResults" role="listbox" aria-label="Matching indicators" hidden></div>
          </div>
          </div>
          <!-- stat cards hidden for now: remove "hidden" to restore -->
          <ul class="hero__stats" aria-label="PAIMANA at a glance" hidden>
            <li class="hero__stat"><span class="hero__stat-icon">${icon("layers")}</span><strong class="tnum">${DATA.sectors.length}</strong><span>Infrastructure sectors</span></li>
            <li class="hero__stat"><span class="hero__stat-icon">${icon("chart")}</span><strong class="tnum">${total}</strong><span>Performance indicators</span></li>
            <li class="hero__stat"><span class="hero__stat-icon">${icon("target")}</span><strong class="tnum">5</strong><span>Assessment dimensions</span></li>
            <li class="hero__stat"><span class="hero__stat-icon">${icon("database")}</span><strong class="tnum">${sources}</strong><span>Official data sources</span></li>
          </ul>
        </div>
      </section>

      <section class="section" aria-labelledby="sectorsTitle">
        <div class="container">
          <div class="section__head">
            <div><h2 class="section__title" id="sectorsTitle">Explore sectors</h2>
            <p class="section__desc">Choose a sector to open its dashboard directly.</p></div>
          </div>
          <div class="sector-grid">${sectorCards}</div>
        </div>
      </section>

      <section class="section" style="padding-top:8px" aria-labelledby="fwTitle">
        <div class="container">
          <div class="section__head"><div><h2 class="section__title" id="fwTitle">How performance is measured</h2>
          <p class="section__desc">Every indicator belongs to one of five dimensions, so sectors can be compared on the same terms.</p></div></div>
          <div class="framework">
            ${DIMS.slice(0, 5).map((d) => `<div class="fw-card"><div class="fw-card__icon" style="background:var(${d.c}-bg);color:var(${d.c})">${icon(d.icon)}</div><h3>${d.label}</h3><p>${d.desc}</p></div>`).join("")}
          </div>
        </div>
      </section>

      <section class="section" style="padding-top:8px" aria-labelledby="aboutTitle">
        <div class="container">
          <div class="section__head"><h2 class="section__title" id="aboutTitle">About PAIMANA</h2></div>
          <div class="about">
            <div class="about__item"><span class="about__icon">${icon("layers")}</span><div><h3>PAIMANA initiative</h3><p>PAIMANA (Project Assessment Infrastructure Monitoring and Analytics for Nation Building) is an initiative of MoSPI to monitor projects and performance of infrastructure sub-sectors.</p></div></div>
            <div class="about__item"><span class="about__icon">${icon("chart")}</span><div><h3>Comprehensive performance monitoring</h3><p>Revamped in collaboration with NIPFP and aligned with the Harmonized Master List of Infrastructure (2022), moving from output-based tracking to multi-dimensional assessment.</p></div></div>
            <div class="about__item"><span class="about__icon">${icon("target")}</span><div><h3>Integrated infrastructure intelligence</h3><p>A unified, cross-sectoral view of infrastructure performance enabling integrated monitoring, trend analysis and evidence-based policymaking.</p></div></div>
          </div>
        </div>
      </section>`;

    attachSearch(main.querySelector(".search"));
  }

  /* ------------------------------------------------------------- DASHBOARD */
  const state = { sector: null, cat: null, kpi: null, dim: null, q: "" };

  function renderDashboard(sector, catSlug, kpiSlug) {
    const cat = sector.categories.find((c) => c.slug === catSlug) || sector.categories[0];
    const allK = kpisOfCat(cat);
    const kpi = allK.find((k) => k.slug === kpiSlug) || allK[0];
    const sameShell = state.sector === sector && state.cat === cat && main.querySelector(".dash-grid");

    if (!sameShell) {
      state.sector = sector; state.cat = cat; state.dim = kpi._dim.key; state.q = ""; state.kpi = kpi;
      state.open = new Set([state.dim]);
      buildShell(sector, cat);
    }
    state.kpi = kpi;
    // The sidebar follows the indicator's dimension (deep links, search): open its section.
    if (kpi._dim.key !== state.dim || !state.open.has(kpi._dim.key)) { state.dim = kpi._dim.key; state.open = new Set([state.dim]); renderList(); }
    markCurrent();
    renderDetail();
    renderAbout();
    document.title = `${kpi.name} · ${sector.name} · PAIMANA`;
  }

  // Dashboard title in the centre of the header bar (empty on the home page)
  function setHeaderTitle(text, slug) {
    const t = document.getElementById("headerTitle");
    if (!t) return;
    // a clear way back to the homepage (all sectors), next to the dashboard title
    // breadcrumb trail back to the homepage: Home › <Sector> Dashboard
    t.innerHTML = text ? `<nav class="hcrumb" aria-label="Breadcrumb"><ol>
        <li><a href="#/">${icon("home")}<span>Home</span></a></li>
        <li aria-hidden="true" class="hcrumb__sep">${icon("chevR")}</li>
        <li aria-current="page"><h1>${esc(text)}</h1></li>
      </ol></nav>` : "";
    t.hidden = !text;
    t.setAttribute("style", text ? secStyle(slug) : "");
  }

  function buildShell(sector, cat) {
    renderSectorNav(sector.slug);
    setHeaderTitle(sector.title, sector.slug);
    main.setAttribute("style", secStyle(sector.slug)); // sector colour theme for the whole inner page
    main.dataset.sec = sector.slug;
    const meta = SECTOR_META[sector.slug] || {};
    const all = kpisOfCat(cat);
    const sources = [...new Set(all.map((k) => k.source))];

    // dimension buttons (merged by dimension key in case of duplicates)
    const dimCounts = {};
    cat.dimensions.forEach((d) => { const k = dimOf(d.name).key; dimCounts[k] = (dimCounts[k] || 0) + d.kpis.length; });
    // Dimensions now live in the sidebar as expandable sections (Access, Utilization, …) in this order.
    state.dimOrder = DIMS.filter((d) => dimCounts[d.key]).map((d) => d.key);

    const catSwitch =
      sector.categories.length > 1
        ? `<div class="seg" role="group" aria-label="Sub-sector">${sector.categories
            .map((c) => `<button type="button" data-cat="${c.slug}" aria-pressed="${c === cat}">${icon(CAT_ICONS[c.slug] || meta.icon)}${esc(c.name)}</button>`)
            .join("")}</div>`
        : "";

    main.innerHTML = `
      <div class="container">
        <!-- breadcrumb and sector icon removed for now; the dashboard title sits in the centre of the header bar -->
        <div class="dash-head dash-head--bare"></div>

        <!-- Key indicators strip hidden for now: remove the "hidden" attribute to bring it back -->
        <section class="panel highlights" aria-labelledby="hlTitle" hidden>
          <div class="highlights__label"><h2 id="hlTitle">Key indicators</h2><p>Latest values at a glance</p></div>
          <div class="highlights__track" id="hlTrack"></div>
        </section>

        <div class="dash-grid">
          <aside class="panel ind-list" aria-labelledby="listTitle">
            <div class="ind-list__head">
              <h2 id="listTitle">Indicators <span id="listCount"></span></h2>
              <div class="filter">${icon("search")}<label class="sr-only" for="indFilter">Filter indicators</label><input id="indFilter" type="search" placeholder="Filter indicators…" autocomplete="off" /></div>
            </div>
            <div class="ind-list__body" id="indBody"></div>
            <div class="ind-list__foot" id="listNav"></div>
          </aside>
          <div class="dash-main">
          ${catSwitch ? `<div class="dash-sub">${catSwitch}</div>` : ""}
          <div class="ind-select">
            <label for="indSelect">Choose an indicator</label>
            <select id="indSelect"></select>
          </div>
          <section class="panel ind-page" aria-live="polite">
            <header class="ind-hero" id="detail" tabindex="-1"></header>
            <!-- Key Figures panel moved into the indicator header (under the title); summary tiles stay hidden -->
            <section class="kf kf--solo" hidden><div class="kf__stats" id="kfStats" hidden></div></section>
            <!-- Trend Analysis first, then Definition / Significance -->
            <section class="sub-panel ta" aria-labelledby="taTitle">
              <!-- page groups (e.g. Passenger Kilometers / Passenger Originated) sit beside the heading; Line / Bar / Table below it -->
              <div class="ta__head"><h3 class="sub-panel__h" id="taTitle">${icon("line")} Trend Analysis</h3><div class="ta__groups" id="taGroups" role="group" aria-label="Breakdown" hidden></div></div>
              <div class="ta__views" id="taViews"></div>
              <div class="viz__body" id="chartRoot"><div class="pmc-loading">Loading data…</div></div>
            </section>
            <div class="ind-info" id="aboutInd"></div>
            <div id="navSlot"></div>
          </section>
          </div>
        </div>
      </div>`;

    // highlights: round-robin across dimensions, up to 8
    const queues = cat.dimensions.map((d) => d.kpis.slice());
    const hl = [];
    while (hl.length < 8 && queues.some((q) => q.length)) queues.forEach((q) => { if (q.length && hl.length < 8) hl.push(q.shift()); });
    document.getElementById("hlTrack").innerHTML = hl
      .map((k) => {
        const t = parseChange(k.change, k.name)[0];
        return `<button type="button" class="hl" data-kpi="${k.slug}" style="${dimStyle(k._dim)}">
          <span class="hl__icon">${icon(k._dim.icon)}</span>
          <span class="hl__name">${esc(k.name)}</span>
          <span class="hl__val tnum" title="${esc(shortValue(k))}">${esc(shortValue(k))}</span>
          ${t ? trendHTML(t) : ""}</button>`;
      })
      .join("");

    // events
    main.querySelectorAll(".seg button").forEach((b) => b.addEventListener("click", () => { location.hash = `#/sector/${sector.slug}/${b.dataset.cat}`; }));
    main.querySelectorAll(".hl").forEach((b) => b.addEventListener("click", () => goKpi(b.dataset.kpi)));
    const filter = document.getElementById("indFilter");
    filter.addEventListener("input", () => { state.q = filter.value.trim().toLowerCase(); renderList(); });
    document.getElementById("indSelect").addEventListener("change", (e) => goKpi(e.target.value));

    renderList();
    window.scrollTo({ top: 0, behavior: "instant" });
  }

  function goKpi(slug) {
    location.hash = `#/sector/${state.sector.slug}/${state.cat.slug}/${slug}`;
  }

  // Indicators of one dimension (merged across the category's dimension blocks), optionally filtered by text.
  function dimKpis(key, q) {
    return kpisOfCat(state.cat).filter((k) => k._dim.key === key && (!q || k.name.toLowerCase().includes(q)));
  }
  function visibleDims() {
    const kpis = dimKpis(state.dim, state.q);
    return kpis.length ? [{ dim: DIMS.find((d) => d.key === state.dim) || kpis[0]._dim, kpis }] : [];
  }

  // Sidebar: one expandable section per dimension (accordion); its indicators are a plain list.
  function renderList() {
    const q = state.q;
    const groups = (state.dimOrder || []).map((key) => ({ dim: DIMS.find((d) => d.key === key), kpis: dimKpis(key, q) })).filter((g) => g.dim && (!q || g.kpis.length));
    const total = groups.reduce((a, g) => a + g.kpis.length, 0);
    document.getElementById("listCount").textContent = total;
    const body = document.getElementById("indBody");
    body.innerHTML = groups.length
      ? groups.map((g) => {
          const key = g.dim.key;
          const open = q ? true : state.open.has(key); // while filtering, every matching section is shown
          const here = state.kpi && state.kpi._dim.key === key;
          return `<section class="acc${open ? " is-open" : ""}${here ? " has-current" : ""}" style="${dimStyle(g.dim)}">
              <h3 class="acc__h">
                <button type="button" class="acc__btn" id="acc-b-${key}" data-acc="${key}" aria-expanded="${open}" aria-controls="acc-p-${key}">
                  <span class="acc__icon" aria-hidden="true">${icon(g.dim.icon)}</span>
                  <span class="acc__label">${esc(g.dim.label)}</span>
                  <span class="acc__count" aria-label="${g.kpis.length} indicator${g.kpis.length === 1 ? "" : "s"}">${g.kpis.length}</span>
                  <span class="acc__chev" aria-hidden="true">${icon("chevR")}</span>
                </button>
              </h3>
              <div class="acc__panel" id="acc-p-${key}" role="region" aria-labelledby="acc-b-${key}"${open ? "" : " hidden"}>
                <ul class="acc__list">${g.kpis.map((k) => `<li><button type="button" class="ind" data-kpi="${k.slug}">${esc(k.name)}</button></li>`).join("")}</ul>
              </div>
            </section>`;
        }).join("")
      : `<p class="ind-empty">No indicators match “${esc(q)}”.</p>`;
    body.querySelectorAll(".ind").forEach((b) => b.addEventListener("click", () => goKpi(b.dataset.kpi)));
    fitLists();
    const heads = [...body.querySelectorAll(".acc__btn")];
    heads.forEach((b, i) => {
      // one section open at a time; opening a section only reveals its list (it doesn't change the page)
      b.addEventListener("click", () => {
        const key = b.dataset.acc;
        if (state.q) return;
        state.open = state.open.has(key) ? new Set() : new Set([key]);
        renderList();
        const again = document.getElementById(`acc-b-${key}`);
        if (again) again.focus();
      });
      // WAI-ARIA accordion keys: ↑ / ↓ move between section headers, Home / End jump to the first / last
      b.addEventListener("keydown", (e) => {
        const to = e.key === "ArrowDown" ? heads[(i + 1) % heads.length] : e.key === "ArrowUp" ? heads[(i - 1 + heads.length) % heads.length] : e.key === "Home" ? heads[0] : e.key === "End" ? heads[heads.length - 1] : null;
        if (to) { e.preventDefault(); to.focus(); }
      });
    });

    // mobile picker: every indicator, grouped by dimension
    const sel = document.getElementById("indSelect");
    sel.innerHTML = (state.dimOrder || []).map((key) => {
      const d = DIMS.find((x) => x.key === key);
      return `<optgroup label="${esc(d.label)}">${dimKpis(key, "").map((k) => `<option value="${k.slug}">${esc(k.name)}</option>`).join("")}</optgroup>`;
    }).join("");
    markCurrent();
    renderNav();
  }

  // Switch dimension tab and open its first indicator.
  function selectDim(key) {
    if (!key || key === state.dim) return;
    state.dim = key; state.q = ""; state.open = new Set([key]);
    const filter = document.getElementById("indFilter");
    if (filter) filter.value = "";
    renderList();
    const first = dimKpis(key, "")[0];
    if (first) goKpi(first.slug);
  }

  // Previous / next step through the dimension tabs (Access → Utilization → …):
  // in the indicator panel footer (desktop) and below the chart (mobile).
  function renderNav() {
    if (!state.kpi) return;
    const order = state.dimOrder || [];
    const i = order.indexOf(state.dim);
    const label = (key) => (DIMS.find((d) => d.key === key) || {}).label || key;
    const prev = i > 0 ? order[i - 1] : null;
    const next = i >= 0 && i < order.length - 1 ? order[i + 1] : null;
    const listNav = document.getElementById("listNav");
    if (listNav) {
      listNav.innerHTML = order.length > 1 ? `
        <nav class="list-nav" aria-label="Previous and next dimension">
          <button class="btn btn--sm" type="button" ${prev ? `data-dimgo="${prev}" title="${esc(label(prev))}" aria-label="Previous dimension: ${esc(label(prev))}"` : "disabled"}>${icon("chevL")}<span>Prev</span></button>
          <span class="list-nav__pos">${i + 1} of ${order.length}</span>
          <button class="btn btn--sm" type="button" ${next ? `data-dimgo="${next}" title="${esc(label(next))}" aria-label="Next dimension: ${esc(label(next))}"` : "disabled"}><span>Next</span>${icon("chevR")}</button>
        </nav>` : "";
    }
    const navSlot = document.getElementById("navSlot");
    if (navSlot) navSlot.innerHTML = `
      <nav class="nav-pair" aria-label="Previous and next dimension">
        ${prev ? `<button class="btn" type="button" data-dimgo="${prev}">${icon("chevL")}<span>${esc(label(prev))}</span></button>` : "<span></span>"}
        ${next ? `<button class="btn" type="button" data-dimgo="${next}"><span>${esc(label(next))}</span>${icon("chevR")}</button>` : ""}
      </nav>`;
    [listNav, navSlot].forEach((el) => el && el.querySelectorAll("[data-dimgo]").forEach((b) => b.addEventListener("click", () => selectDim(b.dataset.dimgo))));
  }

  // An open section shows 3 indicators; longer lists scroll inside the section, so the other dimensions stay in view.
  const LIST_ROWS = 3;
  function fitLists() {
    main.querySelectorAll(".acc__list").forEach((list) => {
      const items = list.querySelectorAll("li");
      list.style.maxHeight = "";
      list.classList.remove("acc__list--scroll", "at-end");
      if (items.length <= LIST_ROWS || !list.offsetParent) return;
      const top = list.getBoundingClientRect().top;
      list.style.maxHeight = Math.ceil(items[LIST_ROWS - 1].getBoundingClientRect().bottom - top + 8) + "px";
      list.classList.add("acc__list--scroll");
      list.setAttribute("tabindex", "-1");
      const edge = () => list.classList.toggle("at-end", list.scrollTop + list.clientHeight >= list.scrollHeight - 2);
      list.onscroll = edge;
      edge();
    });
  }
  window.addEventListener("resize", () => { if (main.querySelector(".acc__list")) fitLists(); });

  function markCurrent() {
    if (!state.kpi) return;
    main.querySelectorAll(".acc").forEach((a) => a.classList.toggle("has-current", (a.querySelector("[data-acc]") || {}).dataset?.acc === state.kpi._dim.key));
    main.querySelectorAll("[data-kpi]").forEach((el) => {
      const on = el.dataset.kpi === state.kpi.slug;
      el.setAttribute("aria-current", on ? "true" : "false");
      if (on && el.classList.contains("ind")) {
        // keep the current indicator visible inside its (scrolling) section, then the section inside the sidebar
        [el.closest(".acc__list--scroll"), el.closest(".ind-list__body")].forEach((box) => {
          if (!box) return;
          const b = box.getBoundingClientRect(), r = el.getBoundingClientRect();
          if (r.top < b.top || r.bottom > b.bottom) box.scrollTop += r.top - b.top - (box.classList.contains("acc__list--scroll") ? 4 : b.height / 3);
          if (box.onscroll) box.onscroll();
        });
      }
    });
    const sel = document.getElementById("indSelect");
    if (sel) sel.value = state.kpi.slug;
    const cur = main.querySelector('.hl[aria-current="true"]');
    if (cur) cur.parentElement.scrollTo({ left: cur.offsetLeft - cur.parentElement.offsetLeft - 8, behavior: "smooth" });
  }

  function renderDetail() {
    const k = state.kpi;
    const s = state.sector;
    const dim = k._dim;
    const pv = parseValue(k);

    let valueHTML = "";
    if (pv.mode === "single") {
      valueHTML = `<div class="value-block" style="${dimStyle(dim)}">
        <div>
          <div class="value-block__num tnum">${esc(pv.num)}</div>
          <div class="value-block__meta">${pv.changes.map((t) => trendHTML(t)).join("")}${pv.label ? `<span>${esc(pv.label)}</span>` : ""}</div>
        </div></div>`;
    } else if (pv.mode === "multi") {
      valueHTML = `${pv.caption ? `<p class="value-caption">${icon("building")}${esc(pv.caption)}</p>` : ""}<div class="value-parts">${pv.parts
        .map((p) => `<div class="vpart"><p class="vpart__label">${esc(p.label)}</p><p class="vpart__num tnum">${esc(p.num)}</p>${p.change ? trendHTML(p.change, p.label) : ""}</div>`)
        .join("")}</div>${pv.changes.length && !pv.parts.some((p) => p.change) ? `<div class="value-block__meta">${pv.changes.map((t) => trendHTML(t)).join("")}</div>` : ""}`;
    } else if (pv.mode === "raw") {
      valueHTML = `<div class="value-block" style="${dimStyle(dim)}">
        <div><div class="value-block__raw">${esc(pv.text)}</div>
        <div class="value-block__meta">${pv.changes.map((t) => trendHTML(t)).join("")}</div></div></div>`;
    } else {
      valueHTML = `<div class="value-block" style="${dimStyle(dim)}">
        <div><div class="value-block__raw">Detailed breakdown available in the visual below</div>
        <div class="value-block__meta"><span>This indicator is reported as a table or distribution rather than a single headline figure.</span></div></div></div>`;
    }

    const det = document.getElementById("detail");
    det.innerHTML = `
      <div class="ind-hero__text">
        <span class="chip chip--dim" hidden style="color:var(${dim.c});background:var(${dim.c}-bg)">${icon(dim.icon)}${esc(k._dimName)}</span>
        <h2 class="ind-hero__title">${kpiIcon(s.slug, k.slug)}<span>${esc(k.name)}</span></h2>
        ${k.period ? `<span class="chip chip--period" hidden>${icon("calendar")}${esc(k.period)}</span>` : ""}
        <div class="kf__head ind-hero__kf" id="kfHead" aria-label="Key figure"></div>
      </div>
      <div class="ind-hero__art" aria-hidden="true">${window.PM_HERO_ART ? window.PM_HERO_ART(s.slug, sectorTheme(s.slug)) : ""}</div>`;

    // Key Figures: headline value (with unit) + the chart engine's summary tiles
    const unitM = /\(([^()]*)\)\s*$/.exec(k.name);
    const unit = unitM && !/^(number|nos?\.?|no\.)$/i.test(unitM[1].trim()) ? unitM[1].trim() : "";
    const kfHead = document.getElementById("kfHead");
    const heroMeta = `<div class="kf-hero__meta">${k.period ? `<span class="kf-pill">${esc(k.period)}</span>` : ""}${pv.changes.map((t) => trendHTML(t)).join("")}</div>`;
    if (pv.mode === "single") {
      // Number on one line (scales with the card); the unit sits on its own line so long units never overflow.
      const pctUnit = unit === "%";
      kfHead.innerHTML = `<div class="kf-hero" style="${dimStyle(dim)}">
        <div class="kf-hero__body"><div class="kf-hero__num tnum" title="${esc(pv.num)}${pctUnit ? "%" : unit ? " " + esc(unit) : ""}">${esc(pv.num)}${pctUnit ? "%" : ""}</div>
        ${unit && !pctUnit ? `<div class="kf-hero__unit">${esc(unit)}</div>` : ""}
        ${heroMeta}</div></div>`;
    } else if (pv.mode === "raw") {
      kfHead.innerHTML = `<div class="kf-hero" style="${dimStyle(dim)}">
        <div class="kf-hero__body"><div class="kf-hero__raw">${esc(pv.text)}</div>${heroMeta}</div></div>`;
    } else {
      kfHead.innerHTML = valueHTML;
    }

    const chartRoot = document.getElementById("chartRoot");
    const kfStats = document.getElementById("kfStats");
    const views = document.getElementById("taViews");
    chartRoot.innerHTML = '<div class="pmc-loading">Loading data…</div>';
    kfStats.innerHTML = ""; views.innerHTML = "";
    const token = (renderDetail._t = (renderDetail._t || 0) + 1);
    loadIndicator(s.slug, state.cat.slug, k.slug).then((entry) => {
      if (token !== renderDetail._t) return;
      const lay = ((window.PAIMANA_LAYOUT || {})[s.slug] || {})[`${state.cat.slug}/${k.slug}`];
      // page groups of the live report (e.g. Category / Class / Fuel / State), each with its own data and tabs
      const groups = entry ? entry.groups || [{ label: null, sets: entry.sets || [] }] : [];
      const lgroups = lay ? lay.groups || [lay] : [];
      const grpBox = document.getElementById("taGroups");
      const mountGroup = (gi) => {
        window.PMChart.mount(chartRoot, { polarity: polarity(k.name), kpi: k, sets: groups[gi] ? groups[gi].sets : [], viewSet: groups[gi] ? groups[gi].viewSet : null, source: k.source + (k.period ? " – " + k.period : ""), statsRoot: kfStats, viewsRoot: null, /* tabs share the toolbar row with the filters */ accent: (sectorTheme(s.slug) || {}).ac, live: lgroups[gi], note: notesOf(k), noteIcon: icon("note") });
        placeSourceNotes(chartRoot, k);
        grpBox.querySelectorAll("button").forEach((b) => b.setAttribute("aria-pressed", String(+b.dataset.g === gi)));
      };
      grpBox.hidden = groups.length < 2;
      grpBox.innerHTML = groups.length < 2 ? "" : groups.map((g, i) => `<button type="button" data-g="${i}" aria-pressed="false">${esc(g.label || "View " + (i + 1))}</button>`).join("");
      grpBox.querySelectorAll("button").forEach((b) => b.addEventListener("click", () => mountGroup(+b.dataset.g)));
      mountGroup(Math.min(entry && entry.defGroup ? entry.defGroup : 0, Math.max(0, groups.length - 1)));
      const kf = kfStats.closest(".kf");
      kf.classList.add("kf--solo"); // only the main value card is shown for now
      kf.classList.toggle("kf--wide", pv.mode === "multi" && pv.parts.length >= 3);
    }, () => { chartRoot.innerHTML = '<div class="pmc-empty">Could not load the data for this indicator. Please try again.</div>'; });

    renderNav();
  }

  const notesOf = (k) => (k.note || "").split(/\s*\|\s*|\n+/).map(norm).filter(Boolean).join(" · ");
  // When no series is published the chart has no footer: add source (+ notes) ourselves.
  function placeSourceNotes(chartRoot, k) {
    if (chartRoot.querySelector(".pmc-src")) return;
    const note = notesOf(k);
    const foot = document.createElement("div");
    foot.className = "pmc-foot";
    foot.innerHTML = `<div class="pmc-srcwrap"><p class="pmc-src">Source: ${esc(k.source || "—")}${k.period ? " – " + esc(k.period) : ""}</p>${note ? `<p class="pmc-note">${icon("note")}<span><strong>Notes:</strong> ${esc(note)}</span></p>` : ""}</div>`;
    chartRoot.append(foot);
  }

  const seriesCache = {};
  // One data file per indicator (series/<sector>/<category>--<indicator>.json), loaded when it is opened.
  // Text columns are dictionary-encoded (col.dict); expand them back into plain rows for charts.js.
  function loadIndicator(sec, cat, kpi) {
    const key = `${sec}/${cat}/${kpi}`;
    if (seriesCache[key]) return seriesCache[key];
    seriesCache[key] = fetch(`series/${sec}/${cat}--${kpi}.json`)
      .then((r) => (r.status === 404 ? null : r.ok ? r.json() : Promise.reject(r.status)))
      .then((entry) => {
        if (!entry) return null;
        (entry.groups || []).forEach((g) => (g.sets || []).forEach((st) => {
          const dicts = st.cols.map((c) => c.dict || null);
          if (dicts.some(Boolean)) st.rows = st.rows.map((r) => r.map((v, i) => (dicts[i] && v != null ? dicts[i][v] : v)));
          st.cols.forEach((c) => delete c.dict);
        }));
        return entry;
      })
      .catch((e) => { delete seriesCache[key]; throw e; });
    return seriesCache[key];
  }

  function renderAbout() {
    const k = state.kpi;
    const paras = (k.description || "").split(/\n\s*\n/).map(norm).filter(Boolean);
    const def = paras[0] || k.hint || "Definition not yet available.";
    const ctx = paras.slice(1);
    const box = document.getElementById("aboutInd");
    box.innerHTML = `
      <div class="info-cards${ctx.length ? "" : " info-cards--one"}">
        <article class="info-card info-card--def">
          <span class="info-card__icon">${icon("file")}</span>
          <div><h3>Definition</h3><div class="clamp" id="defText"><p>${esc(def)}</p></div><button class="linkbtn" type="button" data-more="defText" aria-expanded="false" aria-controls="defText">Read more</button></div>
        </article>
        ${ctx.length ? `<article class="info-card info-card--sig">
          <span class="info-card__icon">${icon("target")}</span>
          <div><h3>Significance</h3><div class="clamp" id="ctxText">${ctx.map((p) => `<p>${esc(p)}</p>`).join("")}</div><button class="linkbtn" type="button" data-more="ctxText" aria-expanded="false" aria-controls="ctxText">Read more</button></div>
        </article>` : ""}
      </div>
`;
    box.querySelectorAll("[data-more]").forEach((more) => {
      const t = box.querySelector("#" + more.dataset.more);
      if (t.scrollHeight <= t.clientHeight + 2) return more.remove();
      more.addEventListener("click", () => { const closed = t.classList.toggle("clamp"); more.textContent = closed ? "Read more" : "Show less"; more.setAttribute("aria-expanded", String(!closed)); });
    });
  }

  function copyLink() {
    const url = location.href;
    const done = () => toast("Link to this indicator copied");
    if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(url).then(done, () => toast(url));
    else { const ta = document.createElement("textarea"); ta.value = url; document.body.appendChild(ta); ta.select(); try { document.execCommand("copy"); done(); } catch (e) { toast(url); } ta.remove(); }
  }
  let toastT;
  function toast(msg) {
    const t = document.getElementById("toast");
    t.textContent = msg; t.classList.add("is-on");
    clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove("is-on"), 2200);
  }

  /* ------------------------------------------------------------- router */
  const siteFooter = document.querySelector(".site-footer");
  function route() {
    const parts = location.hash.replace(/^#\/?/, "").split("/").filter(Boolean);
    if (parts[0] === "sector") {
      const s = sectorBySlug(parts[1]);
      if (s) {
        siteFooter.hidden = true; // footer is shown on the home page only
        const wasOther = state.sector !== s;
        renderDashboard(s, parts[2], parts[3]);
        if (!wasOther && window.innerWidth <= 860) document.getElementById("detail").scrollIntoView({ behavior: "smooth", block: "start" });
        if (wasOther) main.focus({ preventScroll: true });
        return;
      }
    }
    state.sector = null; state.cat = null;
    siteFooter.hidden = false;
    renderHome();
    window.scrollTo({ top: 0, behavior: "instant" });
  }
  if ("scrollRestoration" in history) history.scrollRestoration = "manual";
  window.addEventListener("hashchange", route);

  /* ------------------------------------------------------------- a11y prefs */
  const FS = [14, 16, 18, 20];
  let fsIdx = Number(localStorage.getItem("pm-fs") ?? 1);
  const applyFs = () => { document.documentElement.style.setProperty("--fs", FS[fsIdx] + "px"); localStorage.setItem("pm-fs", fsIdx); };
  document.querySelectorAll("[data-font]").forEach((b) =>
    b.addEventListener("click", () => { const d = Number(b.dataset.font); fsIdx = d === 0 ? 1 : Math.max(0, Math.min(FS.length - 1, fsIdx + d)); applyFs(); toast(`Text size ${FS[fsIdx]}px`); })
  );
  applyFs();
  const ct = document.getElementById("contrastToggle");
  const applyHc = (on) => { document.documentElement.classList.toggle("hc", on); ct.setAttribute("aria-pressed", String(on)); localStorage.setItem("pm-hc", on ? "1" : "0"); };
  ct.addEventListener("click", () => applyHc(!document.documentElement.classList.contains("hc")));
  applyHc(localStorage.getItem("pm-hc") === "1");

  // "/" focuses the nearest search box
  document.addEventListener("keydown", (e) => {
    if (e.key !== "/" || /input|textarea|select/i.test(document.activeElement.tagName)) return;
    const box = document.getElementById("globalSearch") || document.getElementById("indFilter");
    if (box) { e.preventDefault(); box.focus(); }
  });

  route();
})();
