/* PAIMANA – native charts & tables (vanilla JS + SVG, no dependencies)
 *
 * PMChart.mount(container, { kpi, sets, source })
 *   sets: [{ cols:[{name, kind:'dim'|'val'}], rows:[[...]] }]
 *
 * Turns each flat dataset into: X axis (time when possible) × series × filters,
 * then renders Trend (line) / Columns / Ranking / Table views.
 */
(function () {
  "use strict";

  /* Validated categorical order (dataviz reference palette, light mode). Assigned in fixed
     order to entities, never cycled: max 8 series on screen at once. */
  const PALETTE = ["#2a78d6", "#eb6834", "#1baf7a", "#eda100", "#e87ba4", "#008300", "#6250d6", "#e34948"];
  const MAX_SERIES = 8;
  const DEFAULT_SERIES = 6;

  const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
  const MON_LABEL = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const NON_ADDITIVE = /%|percent|rate|ratio|average|avg|index|factor|price|per |density|utili[sz]ation|speed|time|lead|rank|rating|plf|share|arpu|load/i;

  /* ---------------------------------------------------------- helpers */
  const SVGNS = "http://www.w3.org/2000/svg";
  function h(tag, attrs, kids) {
    const el = document.createElement(tag);
    if (attrs) for (const k in attrs) {
      const v = attrs[k];
      if (v == null || v === false) continue;
      if (k === "text") el.textContent = v;
      else if (k === "html") el.innerHTML = v; // only used with static, trusted markup
      else if (k.startsWith("on")) el.addEventListener(k.slice(2), v);
      else el.setAttribute(k, v === true ? "" : v);
    }
    (kids || []).forEach((c) => c != null && el.append(c));
    return el;
  }
  function s(tag, attrs, kids) {
    const el = document.createElementNS(SVGNS, tag);
    if (attrs) for (const k in attrs) if (attrs[k] != null) el.setAttribute(k, attrs[k]);
    (kids || []).forEach((c) => c != null && el.append(c));
    return el;
  }
  const ICON = (p) => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${p}</svg>`;
  const I = {
    line: ICON('<path d="M3 3v16a2 2 0 0 0 2 2h16"/><path d="m19 9-5 5-4-4-3 3"/>'),
    bar: ICON('<path d="M3 3v16a2 2 0 0 0 2 2h16"/><path d="M18 17V9"/><path d="M13 17V5"/><path d="M8 17v-3"/>'),
    rank: ICON('<path d="M3 5h14"/><path d="M3 12h10"/><path d="M3 19h6"/>'),
    table: ICON('<rect width="18" height="18" x="3" y="3" rx="2"/><path d="M3 9h18"/><path d="M3 15h18"/><path d="M9 3v18"/>'),
    download: ICON('<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m7 10 5 5 5-5"/><path d="M12 15V3"/>'),
    plus: ICON('<path d="M5 12h14"/><path d="M12 5v14"/>'),
    search: ICON('<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>'),
    sort: ICON('<path d="m7 15 5 5 5-5"/><path d="m7 9 5-5 5 5"/>'),
  };

  const nf2 = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 2 });
  const nf0 = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 });
  function fmt(v) {
    if (v == null || Number.isNaN(v)) return "—";
    return Math.abs(v) >= 1e5 ? nf0.format(v) : nf2.format(v);
  }
  function compact(v) {
    const a = Math.abs(v);
    const t = (x, u) => `${+x.toFixed(x >= 100 ? 0 : x >= 10 ? 1 : 2)}${u}`;
    const sign = v < 0 ? "−" : "";
    if (a >= 1e7) return sign + t(a / 1e7, " Cr");
    if (a >= 1e5) return sign + t(a / 1e5, " L");
    if (a >= 1e3) return sign + t(a / 1e3, "K");
    return sign + +a.toFixed(a >= 100 ? 0 : a >= 10 ? 1 : 2);
  }
  let POL = 1; // +1 higher is better, -1 lower is better, 0 neutral
  const tone = (ch) => (ch == null || ch === 0 || POL === 0 ? "flat" : ch * POL > 0 ? "up" : "down");
  const pct = (a, b) => (a == null || b == null || b === 0 ? null : ((a - b) / Math.abs(b)) * 100);
  const str = (v) => (v == null ? "" : String(v).trim());

  /* ---------------------------------------------------------- time parsing */
  const isFYval = (v) => /^\d{4}\s*[-–/]\s*\d{2,4}$/.test(str(v));
  const isYearVal = (v) => /^(19|20)\d{2}$/.test(str(v));
  const monthIdx = (v) => {
    const m = str(v).toLowerCase().slice(0, 3);
    const i = MONTHS.indexOf(m);
    return i;
  };
  const quarterIdx = (v) => {
    const m = str(v).match(/q\s*([1-4])/i) || str(v).match(/quarter\s*([1-4])/i);
    return m ? +m[1] - 1 : -1;
  };
  const yearStart = (v) => {
    const m = str(v).match(/(19|20)\d{2}/);
    return m ? +m[0] : NaN;
  };
  function classify(name, values) {
    const vs = values.filter((v) => v != null && str(v) !== "");
    const all = (fn) => vs.length > 0 && vs.every(fn);
    if (all(isFYval) || (/financial.?year|^fy$|year short/i.test(name) && all((v) => !isNaN(yearStart(v))))) return "fy";
    if (all(isYearVal) || (/year/i.test(name) && all((v) => !isNaN(yearStart(v))))) return "year";
    if (all((v) => monthIdx(v) >= 0) && /month|^$/i.test(name + "") ) return "month";
    if (all((v) => monthIdx(v) >= 0)) return "month";
    if (all((v) => quarterIdx(v) >= 0) || /quarter/i.test(name)) return "quarter";
    return "cat";
  }

  /* ---------------------------------------------------------- model */
  const ALLM = "__ALL__";
  function buildModel(set, kpi) {
    const cols = set.cols;
    const rows = set.rows;
    const dimIdx = cols.map((c, i) => (c.kind === "dim" ? i : -1)).filter((i) => i >= 0);
    const valIdx = cols.map((c, i) => (c.kind === "val" ? i : -1)).filter((i) => i >= 0);
    const distinct = (i) => [...new Set(rows.map((r) => str(r[i])))].filter((v) => v !== "");
    const dims = dimIdx.map((i) => {
      const vals = distinct(i);
      return { i, name: cols[i].name, values: vals, card: vals.length, type: classify(cols[i].name, vals) };
    });

    // live slicer fields fetched with the chart: always filtered (default "All" = the report's own total)
    const slicerDims = cols.map((c, i) => (c.kind === "slicer" ? i : -1)).filter((i) => i >= 0).map((i) => {
      const vals = distinct(i).filter((v) => v !== ALLM);
      const type = classify(cols[i].name, vals);
      const sorted = type === "fy" || type === "year" ? vals.slice().sort((a, b) => yearStart(b) - yearStart(a)) : type === "month" ? vals.slice().sort((a, b) => monthIdx(a) - monthIdx(b)) : vals.slice().sort((a, b) => cmp(a, b));
      return { i, name: cols[i].name, values: sorted, card: vals.length, type };
    });
    const slFilters = slicerDims.map((d) => ({ dim: d, options: [ALLM].concat(d.values), allowAll: false, value: ALLM, sl: true }));

    const register = !valIdx.length || dims.some((d) => d.card > 80 && d.type === "cat");
    if (register) return { register: true, cols, rows, slFilters };

    // Power BI stores some percentages as fractions (0.88 shown as 88%): restore the published scale
    const pctKpi = /\(%\)|percent|\(%|%\)/i.test(kpi.name);
    valIdx.forEach((i) => {
      const nums = rows.map((r) => r[i]).filter((v) => typeof v === "number");
      if (nums.length && (pctKpi || /%/.test(cols[i].name)) && Math.max(...nums.map(Math.abs)) <= 1.2) rows.forEach((r) => { if (typeof r[i] === "number") r[i] = +(r[i] * 100).toFixed(4); });
    });
    const additive = !NON_ADDITIVE.test(kpi.name + " " + valIdx.map((i) => cols[i].name).join(" "));
    const yearDim = dims.find((d) => d.type === "fy") || dims.find((d) => d.type === "year");
    const monthDim = dims.find((d) => d.type === "month");
    const quarterDim = dims.find((d) => d.type === "quarter");
    const fyStyle = yearDim && yearDim.type === "fy";

    let x; // { key(row)->string, label(key), order(key)->number, time:boolean, parts:[dims] }
    let forcedSeries = null;
    const used = new Set();
    const ignore = new Set();

    const mOrder = (m) => (fyStyle ? (m + 9) % 12 : m); // Apr first in FY
    if (yearDim && monthDim && yearDim.card > 1) {
      if (yearDim.card <= 4) {
        x = { kind: "season", time: true, key: (r) => String(monthIdx(r[monthDim.i])), label: (k) => MON_LABEL[+k], order: (k) => mOrder(+k), title: "Month" };
        forcedSeries = yearDim;
      } else {
        const ym = (r) => {
          const y = yearStart(r[yearDim.i]); const m = monthIdx(r[monthDim.i]);
          const cal = fyStyle && m < 3 ? y + 1 : y;
          return cal * 12 + m;
        };
        x = { kind: "timeline", time: true, key: (r) => String(ym(r)), label: (k) => `${MON_LABEL[+k % 12]} ’${String(Math.floor(+k / 12)).slice(2)}`, order: (k) => +k, title: "Month" };
      }
      used.add(yearDim.i); used.add(monthDim.i); if (quarterDim) ignore.add(quarterDim.i);
    } else if (yearDim && quarterDim && yearDim.card > 1) {
      if (yearDim.card <= 4) {
        x = { kind: "season", time: true, key: (r) => String(quarterIdx(r[quarterDim.i])), label: (k) => `Q${+k + 1}`, order: (k) => +k, title: "Quarter" };
        forcedSeries = yearDim;
      } else {
        x = { kind: "timeline", time: true, key: (r) => String(yearStart(r[yearDim.i]) * 4 + quarterIdx(r[quarterDim.i])), label: (k) => `Q${(+k % 4) + 1} ${fyLabel(Math.floor(+k / 4), fyStyle)}`, order: (k) => +k, title: "Quarter" };
      }
      used.add(yearDim.i); used.add(quarterDim.i);
    } else if (yearDim) {
      const raw = {}; rows.forEach((r) => (raw[str(r[yearDim.i])] = str(r[yearDim.i])));
      x = { kind: "year", time: true, key: (r) => str(r[yearDim.i]), label: (k) => k, order: (k) => yearStart(k) * 100 + (k.length > 4 ? 1 : 0), title: yearDim.name };
      used.add(yearDim.i);
      if (quarterDim) ignore.add(quarterDim.i);
      if (monthDim) ignore.add(monthDim.i);
    } else {
      const td = monthDim || quarterDim;
      const first = td || dims[0];
      if (!first) {
        return { register: true, cols, rows };
      }
      const order = {};
      first.values.forEach((v, i) => (order[v] = td === monthDim && monthDim ? monthIdx(v) : td === quarterDim && quarterDim ? quarterIdx(v) : i));
      x = { kind: td ? "period" : "cat", time: !!td, key: (r) => str(r[first.i]), label: (k) => k, order: (k) => order[k] ?? 999, title: first.name };
      used.add(first.i);
    }

    // a quarter/month dim that we ignored is only safe to drop if it is derived (1:1). Otherwise filter it.
    [...ignore].forEach((i) => {
      const keyCount = new Set(rows.map((r) => x.key(r) + "|" + dims.filter((d) => !used.has(d.i) && d.i !== i).map((d) => str(r[d.i])).join("|"))).size;
      const withDim = new Set(rows.map((r) => x.key(r) + "|" + dims.filter((d) => !used.has(d.i)).map((d) => str(r[d.i])).join("|"))).size;
      if (keyCount === withDim) used.add(i); else ignore.delete(i);
    });

    let rest = dims.filter((d) => !used.has(d.i) && d.card > 1);
    let seriesDim = forcedSeries;
    if (!seriesDim) {
      const cands = rest.filter((d) => d.card >= 2 && d.card <= 60).sort((a, b) => a.card - b.card);
      // prefer a dim that isn't time-ish; if x is categorical prefer none (ranking reads better)
      seriesDim = cands[0] || null;
    }
    if (seriesDim) rest = rest.filter((d) => d !== seriesDim);
    const constDims = dims.filter((d) => !used.has(d.i) && d.card === 1 && d !== seriesDim);

    // measures
    const measures = valIdx.map((i) => ({ i, name: cols[i].name, max: Math.max(...rows.map((r) => Math.abs(+r[i] || 0))) }));
    let seriesFromMeasures = false;
    let measureFilter = false;
    if (measures.length > 1) {
      const mx = measures.map((m) => m.max || 1);
      const ratio = Math.max(...mx) / Math.min(...mx);
      if (!seriesDim && ratio <= 25) seriesFromMeasures = true; // one axis, comparable scales
      else measureFilter = true; // never a dual axis: let the reader pick the measure
    }

    // too many independent breakdowns to chart honestly: it's a list, show it as a table
    if (rest.length > 3) return { register: true, cols, rows };

    // filters
    const filters = rest.map((d) => {
      const pref = d.values.find((v) => /^(all india|india|total|all|grand total|overall)$/i.test(v));
      const vals = d.type === "fy" || d.type === "year" ? d.values.slice().sort((a, b) => yearStart(b) - yearStart(a)) : d.values.slice().sort();
      return { dim: d, options: vals, allowAll: additive && !pref, value: pref || (additive ? "__all" : vals[0]) };
    });

    return {
      register: false, kpi, cols, rows, x, seriesDim, seriesFromMeasures, measureFilter, measures, filters, constDims, additive, dims, slFilters,
      measure: measures[0],
    };
  }
  function fyLabel(y, fy) { return fy ? `${y}-${String(y + 1).slice(2)}` : String(y); }

  /* Apply filters → { xs:[key], series:[{name, values:Map}] } */
  function compute(M) {
    const pass = (r) => M.filters.concat(M.slicers || [], M.slFilters || []).every((f) => f.value === "__all" || str(r[f.dim.i]) === f.value);
    const rows = M.rows.filter(pass);
    const seriesMap = new Map();
    const xsSet = new Set();
    const add = (sname, xk, v) => {
      if (v == null || v === "" || isNaN(+v)) return;
      if (!seriesMap.has(sname)) seriesMap.set(sname, new Map());
      const m = seriesMap.get(sname);
      m.set(xk, (m.get(xk) || 0) + +v);
      xsSet.add(xk);
    };
    rows.forEach((r) => {
      const xk = M.x.key(r);
      if (xk === "" || xk === "NaN" || xk === "-1") return;
      if (M.seriesFromMeasures) M.measures.forEach((m) => add(m.name, xk, r[m.i]));
      else add(M.seriesDim ? str(r[M.seriesDim.i]) || "—" : seriesName(M), xk, r[M.measure.i]);
    });
    let xs = [...xsSet];
    if (M.x.time) xs.sort((a, b) => M.x.order(a) - M.x.order(b));
    else {
      const tot = (k) => [...seriesMap.values()].reduce((s, m) => s + (m.get(k) || 0), 0);
      xs.sort((a, b) => tot(b) - tot(a));
    }
    let series = [...seriesMap.entries()].map(([name, values]) => ({ name, values }));
    // stable entity order: season series (years) chronological, otherwise by magnitude at latest x
    if (M.seriesDim && (M.seriesDim.type === "fy" || M.seriesDim.type === "year")) series.sort((a, b) => yearStart(a.name) - yearStart(b.name));
    else {
      const last = xs[xs.length - 1];
      const size = (s) => (M.x.time ? s.values.get(last) ?? latest(s, xs) : [...s.values.values()].reduce((a, b) => a + b, 0)) || 0;
      if (!M.seriesFromMeasures) series.sort((a, b) => size(b) - size(a));
    }
    const TOTF = /^(all india|india|total|all|grand total|overall)$/i;
    series = series.filter((x) => TOTF.test(x.name)).concat(series.filter((x) => !TOTF.test(x.name)));
    return { xs, series };
  }
  const latest = (s, xs) => { for (let i = xs.length - 1; i >= 0; i--) if (s.values.has(xs[i])) return s.values.get(xs[i]); return null; };
  function seriesName(M) {
    const n = M.measure.name;
    return /^(value|values|total|measure|.* line|.* dynamic)$/i.test(n) ? M.kpi.name.replace(/\s*\([^)]*\)\s*$/, "") : n;
  }
  function unitOf(M) {
    const m = M.kpi.name.match(/\(([^)]*)\)\s*$/);
    return m ? m[1] : "";
  }

  /* ---------------------------------------------------------- mount */
  function mount(root, opts) {
    root.innerHTML = "";
    // Optional external slots: summary tiles (Key Figures) and the view toggle (panel header).
    if (opts.statsRoot) opts.statsRoot.innerHTML = "";
    if (opts.viewsRoot) opts.viewsRoot.innerHTML = "";
    POL = opts.polarity == null ? 1 : opts.polarity;
    // Live report layout: which views (table / line / bar) and which slicers each view has
    const LIVE = opts.live && opts.live.views && opts.live.views.length ? opts.live : null;
    const liveSlicers = (view) => (LIVE ? (LIVE.slicers || {})[view] || [] : null);
    // Tabs always run Line, Bar, Table (whichever of these the live report has) and open on the first one
    const VIEW_ORDER = ["line", "bar", "table"];
    const VIEWS = LIVE ? LIVE.views.slice().sort((a, b) => VIEW_ORDER.indexOf(a) - VIEW_ORDER.indexOf(b)) : VIEW_ORDER.slice();
    const DEF = VIEWS[0];
    const sets = [];
    (opts.sets || []).forEach((raw) => {
      const mdl = buildModel(raw, opts.kpi);
      mdl.liveRows = ((raw.cols || []).find((c) => c.role === "Rows") || {}).name || null; // live table orientation
      // The live report plots every measure of a chart on one axis: do the same instead of a "Measure" picker
      if (LIVE && mdl.measureFilter && !mdl.seriesDim) { mdl.measureFilter = false; mdl.seriesFromMeasures = true; }
      // a table-only live report with several measures shows them all as columns: no "Measure" picker
      if (LIVE && mdl.measureFilter && LIVE.views.join() === "table") { sets.push({ register: true, cols: raw.cols, rows: raw.rows }); return; }
      sets.push(mdl);
    });
    if (!sets.length) {
      root.append(h("div", { class: "pmc-empty", text: "Detailed series for this indicator is not published yet." }));
      return;
    }
    // Sector accent leads the palette; drop palette hues too close to it so series stay distinct.
    const PAL = (() => {
      if (!opts.accent) return PALETTE;
      const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
      const a = rgb(opts.accent);
      const far = PALETTE.filter((c) => { const b = rgb(c); return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) > 110; });
      return [opts.accent].concat(far).slice(0, 8);
    })();
    let setIdx = 0;
    const st = { view: null, hidden: new Set(), shown: null, rankX: null, sort: null, page: 0, q: "" };

    const head = h("div", { class: "pmc-head" });
    const bar = h("div", { class: "pmc-bar" });
    const statsEl = opts.statsRoot || h("div", { class: "pmc-stats" });
    const viewsEl = opts.viewsRoot || null;
    const body = h("div", { class: "pmc-body" });
    const legendEl = h("div", { class: "pmc-legend", role: "group", "aria-label": "Series" });
    const foot = h("div", { class: "pmc-foot" });
    root.append(head, bar);
    if (!opts.statsRoot) root.append(statsEl);
    root.append(body, legendEl, foot);

    // each live tab can have its own data (e.g. Table = cumulative, Line = monthly): opts.viewSet maps view -> set
    const VIEWSET = opts.viewSet && Object.keys(opts.viewSet).length ? opts.viewSet : null;
    function M() {
      if (VIEWSET) {
        const v = st.view || DEF;
        const i = VIEWSET[v] != null ? VIEWSET[v] : VIEWSET[Object.keys(VIEWSET)[0]];
        if (sets[i]) return sets[i];
      }
      return sets[setIdx];
    }

    // Source line, with notes (e.g. "As on 30-09-2026") directly underneath.
    function srcBlock(text) {
      const src = h("p", { class: "pmc-src", text });
      if (!opts.note) return src;
      const note = h("p", { class: "pmc-note" });
      note.innerHTML = (opts.noteIcon || "") + "<span><strong>Notes:</strong> </span>";
      note.lastChild.append(document.createTextNode(opts.note));
      return h("div", { class: "pmc-srcwrap" }, [src, note]);
    }

    function render() {
      const m = M();
      FIELD_COLS = (m.cols || []).map((c) => c.name);
      head.innerHTML = ""; bar.innerHTML = ""; statsEl.innerHTML = ""; if (viewsEl) viewsEl.innerHTML = ""; body.innerHTML = ""; legendEl.innerHTML = ""; foot.innerHTML = "";
      // dataset switch (only when no live layout says which data each tab uses)
      if (sets.length > 1 && !VIEWSET) {
        const sw = h("div", { class: "pmc-seg pmc-seg--sm", role: "group", "aria-label": "Dataset" });
        sets.forEach((d, i) => {
          const label = d.label ? d.label : d.register ? "Details" : d.seriesFromMeasures ? d.measures.map((x) => x.name).join(", ") : d.seriesDim ? `By ${d.seriesDim.name}` : d.measures[0].name;
          sw.append(h("button", { type: "button", "aria-pressed": String(i === setIdx), text: label.length > 40 ? label.slice(0, 38) + "…" : label, onclick: () => { setIdx = i; st.view = null; st.shown = null; st.hidden.clear(); render(); } }));
        });
        head.append(sw);
      }
      if (m.register) return renderRegister(m);

      // live slicers + starting selection must be in place before the data is computed
      const sl0 = liveSlicers(st.view || DEF);
      if (LIVE && !m.slicers) {
        // live slicers on dimensions we chart (series / axis) become filters too, default "All"
        const all = Object.values(LIVE.slicers || {}).flat();
        m.slicers = (m.dims || []).filter((d) => !m.filters.some((f) => f.dim === d) && d.card >= 1 && all.some((x) => fieldIs(x.field, d.name)))
          .map((d) => ({ dim: d, options: d.type === "fy" || d.type === "year" ? d.values.slice().sort((a, b) => yearStart(b) - yearStart(a)) : d.type === "month" ? d.values.slice().sort((a, b) => monthIdx(a) - monthIdx(b)) : d.values.slice().sort(), allowAll: true, value: "__all" }));
      }
      // the live page's starting selection, applied once per view (switching view restores it, as on the live site)
      if (sl0 && st.defView !== (st.view || DEF)) {
        st.defView = st.view || DEF;
        (m.slFilters || []).forEach((f) => { f.value = ALLM; });
        (m.slicers || []).forEach((f) => { f.value = "__all"; });
        st.shown = null; st.hidden.clear();
        sl0.forEach((x) => {
          const d = x.default && x.default[0];
          if (!d) return;
          const f = m.filters.concat(m.slicers || [], m.slFilters || []).find((f) => fieldIs(x.field, f.dim.name));
          if (f && f.options.includes(d)) f.value = d;
        });
      }
      const data = compute(m);
      // a live "Parameter"-style slicer picks which measure to show (see filters below)
      if (m.seriesFromMeasures && st.measPick && st.measPick !== "__all") data.series = data.series.filter((x) => x.name === st.measPick);
      const many = data.series.length > MAX_SERIES;
      if (!st.shown) {
        const TOT = /^(all india|india|total|all|grand total|overall)$/i;
        const ordered = data.series.filter((x) => TOT.test(x.name)).concat(data.series.filter((x) => !TOT.test(x.name)));
        st.shown = new Set(ordered.slice(0, many ? DEFAULT_SERIES : MAX_SERIES).map((x) => x.name));
      }
      const colorOf = new Map(); // color follows entity: index in stable full ordering of *shown* set
      const TOT2 = /^(all india|india|total|all|grand total|overall)$/i;
      const visibleAll = data.series.filter((x) => st.shown.has(x.name)).sort((a, b) => TOT2.test(b.name) - TOT2.test(a.name));
      visibleAll.forEach((x, i) => colorOf.set(x.name, PAL[i % PAL.length]));
      const visible = visibleAll.filter((x) => !st.hidden.has(x.name));

      // views
      // Only the views the live report has (Table / Line / Bar, in its order); default = its opening page
      const VIEW = { table: ["table", "Table", I.table], line: ["line", "Line", I.line], bar: ["bar", "Bar", I.bar] };
      const views = VIEWS.map((k) => VIEW[k]).filter(Boolean);
      if (!st.view || !views.some((v) => v[0] === st.view)) st.view = views[0][0];

      const seg = h("div", { class: "pmc-seg", role: "group", "aria-label": "Chart type" });
      views.forEach(([k, label, ic]) => seg.append(h("button", { type: "button", "aria-pressed": String(st.view === k), onclick: () => { if (st.view !== k) { st.view = k; st.measPick = null; render(); } } }, [h("span", { html: ic }), h("span", { text: label })])));
      (viewsEl || bar).append(seg);

      // filters
      const fl = h("div", { class: "pmc-filters" });
      if (m.measureFilter) {
        fl.append(selectEl("Measure", m.measures.map((x) => [String(x.i), x.name]), String(m.measure.i), (v) => { m.measure = m.measures.find((x) => String(x.i) === v); st.shown = null; render(); }));
      }
      const sl = liveSlicers(st.view);
      const slicerFor = (name) => (sl || []).find((x) => fieldIs(x.field, name));
      const wanted = (name) => !sl || !!slicerFor(name);
      // a slicer column whose values are the chart's measure names is a "Parameter" picker, not a row filter
      (m.slFilters || []).forEach((f) => { if (f.param == null) f.param = m.seriesFromMeasures && f.dim.values.length > 0 && f.dim.values.every((v) => m.measures.some((x) => normField(x.name) === normField(v))); });
      // live slicers that match no column but sit on a multi-measure chart choose the measure (Parameter / Category / Type)
      if (sl && m.seriesFromMeasures) {
        const unmatched = sl.filter((x) => !(m.dims || []).some((d) => fieldIs(x.field, d.name)) && !(m.slFilters || []).some((f) => !f.param && fieldIs(x.field, f.dim.name)));
        if (unmatched.length) {
          st.measPick = st.measPick || "__all";
          fl.append(selectEl(cleanName(unmatched[0].label), [["__all", "All"]].concat(m.measures.map((x) => [x.name, cleanName(x.name)])), st.measPick, (v) => { st.measPick = v; render(); }));
        }
      }
      m.filters.concat(m.slicers || [], m.slFilters || []).forEach((f) => {
        if (!wanted(f.dim.name)) {
          // a filter the live page doesn't have stays at "All"
          if (f.sl) f.value = ALLM;
          else if (f.allowAll && f.value !== "__all" && m.slicers && m.slicers.includes(f)) f.value = "__all";
          return;
        }
        if (f.param) return;
        const opts2 = (f.allowAll ? [["__all", "All"]] : []).concat(f.options.map((o) => [o, o === ALLM ? "All" : o]));
        fl.append(selectEl(cleanName((slicerFor(f.dim.name) || {}).label || f.dim.name), opts2, f.value, (v) => { f.value = v; st.shown = null; render(); }));
      });
      if (fl.children.length) bar.append(fl);

      // stats
      renderStats(m, data, visible);

      // chart
      const unit = unitOf(m);
      if (st.view === "line") lineChart(body, m, data, visible, colorOf, unit);
      else if (st.view === "bar") barChart(body, m, data, visible, colorOf, unit);
      else if (st.view === "rank") rankChart(body, m, data, colorOf, unit, st);
      else pivotTable(body, m, data, unit);

      // legend (≥2 series, not for rank/table)
      if (data.series.length >= 2 && (st.view === "line" || st.view === "bar")) {
        visibleAll.forEach((x) => {
          const on = !st.hidden.has(x.name);
          legendEl.append(h("button", { type: "button", class: "pmc-key", "aria-pressed": String(on), title: on ? "Hide series" : "Show series", onclick: () => { on ? st.hidden.add(x.name) : st.hidden.delete(x.name); if (st.hidden.size >= visibleAll.length) st.hidden.delete(x.name); render(); } }, [
            h("span", { class: "pmc-key__sw pmc-key__sw--" + (st.view === "line" ? "line" : "rect"), style: `--c:${colorOf.get(x.name)}` }),
            h("span", { text: x.name }),
          ]));
        });
        if (data.series.length > visibleAll.length || many) legendEl.append(seriesPicker(data.series, st, render));
      }

      // footer
      const constTxt = m.constDims.map((d) => `${d.name}: ${d.values[0]}`).join(" · ");
      foot.append(
        srcBlock(`Source: ${opts.source || "—"}${constTxt ? " · " + constTxt : ""}`),
        h("div", { class: "pmc-actions" }, [
          h("button", { type: "button", class: "pmc-btn", onclick: () => downloadCSV(m, data, opts.kpi) }, [h("span", { html: I.download }), h("span", { text: "Download CSV" })]),
        ])
      );
    }

    function renderStats(m, data, visible) {
      if (!m.x.time || data.xs.length < 2) return;
      let s0 = null; let label = "";
      if (visible.length === 1) { s0 = visible[0]; label = visible[0].name; }
      else {
        const tot = data.series.find((x) => /^(all india|india|total|all|grand total|overall)$/i.test(x.name));
        if (tot) { s0 = tot; label = tot.name; }
        else {
          // a sum is only shown when it reproduces the published headline figure
          const head = parseFloat(String(m.kpi.value || "").replace(/,/g, ""));
          const values = new Map();
          data.xs.forEach((k) => { let sum = 0, n = 0; data.series.forEach((x) => { if (x.values.has(k)) { sum += x.values.get(k); n++; } }); if (n) values.set(k, sum); });
          const lastSum = values.get(data.xs[data.xs.length - 1]);
          if (m.additive && !m.seriesFromMeasures && m.x.kind !== "season" && head && lastSum && Math.abs(lastSum - head) / head < 0.02) { s0 = { name: "Total", values }; label = "Total (all series)"; }
          else if (visible.length) { s0 = visible[0]; label = visible[0].name; }
        }
      }
      if (!s0) return;
      const pts = data.xs.filter((k) => s0.values.has(k));
      if (pts.length < 2) return;
      const last = pts[pts.length - 1], prev = pts[pts.length - 2];
      const lv = s0.values.get(last), pv = s0.values.get(prev);
      let peakK = pts[0]; pts.forEach((k) => { if (s0.values.get(k) > s0.values.get(peakK)) peakK = k; });
      const first = pts[0]; const fv = s0.values.get(first);
      const ch = pct(lv, pv);
      const span = m.x.kind === "year" ? pts.length - 1 : 0;
      const cagr = span >= 3 && fv > 0 && lv > 0 ? (Math.pow(lv / fv, 1 / span) - 1) * 100 : null;
      const tile = (k, v, sub, tone) => h("div", { class: "pmc-stat" + (tone ? " pmc-stat--" + tone : "") }, [h("span", { class: "pmc-stat__k", text: k }), h("strong", { class: "pmc-stat__v", text: v }), sub ? h("span", { class: "pmc-stat__s", text: sub }) : null]);
      [
        opts.statsRoot ? null : h("p", { class: "pmc-stats__lbl", text: label }),
        tile(`Latest (${m.x.label(last)})`, fmt(lv), opts.statsRoot ? label : null),
        tile(`Change (vs ${m.x.label(prev)})`, ch == null ? "—" : `${ch >= 0 ? "+" : "−"}${nf2.format(Math.abs(ch))}%`, fmt(pv), ch == null || ch === 0 || POL === 0 ? null : (ch > 0) === (POL > 0) ? "up" : "down"),
        tile("Highest", fmt(s0.values.get(peakK)), m.x.label(peakK)),
        cagr != null ? tile(`Avg. annual growth`, `${cagr >= 0 ? "+" : "−"}${nf2.format(Math.abs(cagr))}%`, `${m.x.label(first)} → ${m.x.label(last)}`) : null,
      ].forEach((el) => el && statsEl.append(el));
    }

    function renderRegister(m) {
      const cols = m.cols;
      const regViews = LIVE ? VIEWS : ["table"];
      const VIEWI = { table: ["Table", I.table], line: ["Line", I.line], bar: ["Bar", I.bar] };
      const seg0 = h("div", { class: "pmc-seg", role: "group", "aria-label": "Chart type" });
      regViews.forEach((k) => seg0.append(h("button", { type: "button", "aria-pressed": String((st.view || "table") === k || (regViews.length === 1)), onclick: () => { if (st.view !== k) { st.view = k; st.measPick = null; render(); } } }, [h("span", { html: VIEWI[k][1] }), h("span", { text: VIEWI[k][0] })])));
      if (!st.view) st.view = regViews.includes("table") ? "table" : regViews[0];
      (viewsEl || bar).append(seg0);
      // filters = the live table page's slicers that match a column (slicer columns start at the report's "All")
      st.rf = st.rf || {};
      const sl = liveSlicers("table") || [];
      const fl = h("div", { class: "pmc-filters" });
      cols.forEach((c, i) => {
        const isSl = c.kind === "slicer";
        if (isSl && !(i in st.rf)) st.rf[i] = ALLM;
        const live = sl.find((x) => fieldIs(x.field, c.name));
        if (!live) return;
        const vals = [...new Set(m.rows.map((r) => str(r[i])))].filter((v) => v && v !== ALLM).sort((a, b) => cmp(a, b));
        if (vals.length < 2) return;
        if (!(i in st.rf)) st.rf[i] = "__all";
        if (live.default && live.default[0] && vals.includes(live.default[0]) && !st.rfInit) st.rf[i] = live.default[0];
        fl.append(selectEl(cleanName(live.label), (isSl ? [[ALLM, "All"]] : [["__all", "All"]]).concat(vals.map((v) => [v, v])), st.rf[i], (v) => { st.rf[i] = v; st.page = 0; draw(); }));
      });
      st.rfInit = true;
      if (fl.children.length) bar.append(fl);
      const draw = () => {
        body.innerHTML = "";
        let rows = m.rows.filter((r) => Object.entries(st.rf).every(([i, v]) => v === "__all" || str(r[i]) === v));
        st.lastRows = rows;
        if (st.sort) {
          const { i, dir } = st.sort;
          rows.sort((a, b) => cmp(a[i], b[i]) * dir);
        }
        const per = 25, pages = Math.max(1, Math.ceil(rows.length / per));
        st.page = Math.min(st.page, pages - 1);
        const slice = rows.slice(st.page * per, st.page * per + per);
        const wrap = h("div", { class: "pmc-tablewrap", tabindex: "0", role: "region", "aria-label": "Data table" });
        const table = h("table", { class: "pmc-table" });
        const thr = h("tr");
        cols.forEach((c, i) => { if (c.kind !== "slicer") thr.append(sortTh(c.name, i, c.kind === "val", () => draw())); });
        table.append(h("thead", null, [thr]));
        const tb = h("tbody");
        slice.forEach((r) => tb.append(h("tr", null, cols.map((c, i) => (c.kind === "slicer" ? null : h("td", { class: c.kind === "val" || typeof r[i] === "number" ? "num" : "", text: typeof r[i] === "number" ? fmt(r[i]) : str(r[i]) || "—" }))).filter(Boolean))));
        table.append(tb); wrap.append(table); body.append(wrap);
        const pager = h("div", { class: "pmc-pager" }, [
          h("span", { text: rows.length ? `Showing ${st.page * per + 1}–${st.page * per + slice.length} of ${nf0.format(rows.length)} rows` : "No rows match" }),
          h("div", null, [
            h("button", { type: "button", class: "pmc-btn", disabled: st.page === 0 ? true : null, onclick: () => { st.page--; draw(); }, text: "Previous" }),
            h("button", { type: "button", class: "pmc-btn", disabled: st.page >= pages - 1 ? true : null, onclick: () => { st.page++; draw(); }, text: "Next" }),
          ]),
        ]);
        body.append(pager);
      };
      function sortTh(name, i, num, cb) {
        const active = st.sort && st.sort.i === i;
        const th = h("th", { scope: "col", class: num ? "num" : "", "aria-sort": active ? (st.sort.dir > 0 ? "ascending" : "descending") : "none" });
        th.append(h("button", { type: "button", class: "pmc-th", onclick: () => { st.sort = active ? { i, dir: -st.sort.dir } : { i, dir: num ? -1 : 1 }; cb(); } }, [h("span", { text: name }), h("span", { html: I.sort })]));
        return th;
      }
      draw();
      foot.append(
        srcBlock(`Source: ${opts.source || "—"} · ${nf0.format(m.rows.length)} records`),
        h("div", { class: "pmc-actions" }, [h("button", { type: "button", class: "pmc-btn", onclick: () => downloadRaw(m, opts.kpi, st.lastRows) }, [h("span", { html: I.download }), h("span", { text: "Download CSV" })])])
      );
    }

    function pivotTable(container, m, data, unit) {
      const series = data.series;
      // follow the live table: the field it has as rows stays as rows (e.g. Financial Year rows x Month columns)
      const live = m.liveRows ? (m.seriesDim && m.seriesDim.name === m.liveRows ? "series" : "x") : null;
      const xsDesc = m.x.time && live !== "series" ? data.xs.slice().reverse() : data.xs.slice();
      const transpose = live ? live === "series" : series.length > 8 || (m.x.time && xsDesc.length <= 6 && series.length > 3);
      const seriesNames = series.map((x) => x.name);
      if (live === "series" && m.seriesDim && (m.seriesDim.type === "fy" || m.seriesDim.type === "year")) seriesNames.reverse(); // newest year first
      const rowsKeys = transpose ? seriesNames : xsDesc;
      const colKeys = transpose ? xsDesc : seriesNames;
      const get = (rk, ck) => (transpose ? series.find((x) => x.name === rk).values.get(ck) : series.find((x) => x.name === ck).values.get(rk));
      const rowLabel = (k) => (transpose ? k : m.x.label(k));
      const colLabel = (k) => (transpose ? m.x.label(k) : k);
      const corner = transpose ? (m.seriesDim ? m.seriesDim.name : "Series") : m.x.title;

      let order = rowsKeys.slice();
      if (st.sort && st.sort.pivot) {
        const { c, dir } = st.sort;
        order.sort((a, b) => (c === -1 ? cmp(rowLabel(a), rowLabel(b)) : cmp(get(a, colKeys[c]), get(b, colKeys[c]))) * dir);
      }
      const wrap = h("div", { class: "pmc-tablewrap", tabindex: "0", role: "region", "aria-label": `${m.kpi.name} data table` });
      const table = h("table", { class: "pmc-table pmc-table--pivot" });
      if (unit) table.append(h("caption", { text: `Values in ${unit}` }));
      const thr = h("tr");
      const th = (label, c, num) => {
        const active = st.sort && st.sort.pivot && st.sort.c === c;
        const el = h("th", { scope: "col", class: num ? "num" : "", "aria-sort": active ? (st.sort.dir > 0 ? "ascending" : "descending") : "none" });
        el.append(h("button", { type: "button", class: "pmc-th", onclick: () => { st.sort = active ? { pivot: 1, c, dir: -st.sort.dir } : { pivot: 1, c, dir: c === -1 ? 1 : -1 }; render(); } }, [h("span", { text: label }), h("span", { html: I.sort })]));
        return el;
      };
      thr.append(th(corner, -1, false));
      colKeys.forEach((k, c) => thr.append(th(colLabel(k), c, true)));
      table.append(h("thead", null, [thr]));
      const tb = h("tbody");
      order.forEach((rk) => {
        const tr = h("tr", null, [h("th", { scope: "row", text: rowLabel(rk) })]);
        colKeys.forEach((ck) => tr.append(h("td", { class: "num", text: fmt(get(rk, ck)) })));
        tb.append(tr);
      });
      table.append(tb); wrap.append(table); container.append(wrap);
    }

    render();
    if (root._pmcRO) root._pmcRO.disconnect();
    let lastW = root.clientWidth;
    root._pmcRO = new ResizeObserver(() => { const w = root.clientWidth; if (Math.abs(w - lastW) > 24) { lastW = w; render(); } });
    root._pmcRO.observe(root);
  }

  function cmp(a, b) {
    const na = typeof a === "number", nb = typeof b === "number";
    if (a == null && b == null) return 0; if (a == null) return 1; if (b == null) return -1;
    if (na && nb) return a - b;
    return String(a).localeCompare(String(b), "en", { numeric: true });
  }

  // Live slicer field names carry padding / numbering ("Financial Year1", "Category\u00a0\u00a0…")
  const normField = (s) => String(s || "").replace(/[\s\u00a0]+/g, " ").trim().toLowerCase().replace(/(?<=[a-z])\d+$/, "").replace(/\s+name$/, "").replace(/s$/, "");
  let FIELD_COLS = [];
  const exactField = (a, b) => cleanName(a).toLowerCase() === cleanName(b).toLowerCase();
  function fieldIs(f, name) { return exactField(f, name) || (!FIELD_COLS.some((n) => exactField(f, n)) && sameField(f, name)); }
  function sameField(a, b) { const x = normField(a), y = normField(b); return !!x && !!y && (x === y || (x.length >= 4 && y.length >= 4 && (x.includes(y) || y.includes(x)))); }
  const cleanName = (s) => String(s || "").replace(/[\s\u00a0]+/g, " ").trim();
  function selectEl(label, options, value, onChange) {
    const id = "pmc-" + Math.random().toString(36).slice(2, 8);
    const sel = h("select", { id, onchange: (e) => onChange(e.target.value) });
    options.forEach(([v, t]) => { const o = h("option", { value: v, text: t }); if (v === value) o.selected = true; sel.append(o); });
    return h("div", { class: "pmc-field" }, [h("label", { for: id, text: label }), sel]);
  }

  function seriesPicker(all, st, rerender) {
    const wrap = h("div", { class: "pmc-picker" });
    const btn = h("button", { type: "button", class: "pmc-key pmc-key--more", "aria-expanded": "false" }, [h("span", { html: I.plus }), h("span", { text: `Choose series (${st.shown.size}/${all.length})` })]);
    const pop = h("div", { class: "pmc-pop", hidden: true, role: "dialog", "aria-label": "Choose series" });
    const q = h("input", { type: "search", placeholder: "Find…", "aria-label": "Find series" });
    const list = h("div", { class: "pmc-pop__list" });
    const note = h("p", { class: "pmc-pop__note", text: `Up to ${MAX_SERIES} at a time, so every line keeps a distinct colour.` });
    const draw = () => {
      list.innerHTML = "";
      const f = q.value.toLowerCase();
      all.filter((x) => x.name.toLowerCase().includes(f)).forEach((x) => {
        const id = "pk-" + Math.random().toString(36).slice(2, 8);
        const cb = h("input", { type: "checkbox", id });
        cb.checked = st.shown.has(x.name);
        cb.disabled = !cb.checked && st.shown.size >= MAX_SERIES;
        cb.addEventListener("change", () => { cb.checked ? st.shown.add(x.name) : st.shown.size > 1 && st.shown.delete(x.name); st.hidden.delete(x.name); rerender(); });
        list.append(h("div", { class: "pmc-pop__row" }, [cb, h("label", { for: id, text: x.name })]));
      });
    };
    q.addEventListener("input", draw);
    btn.addEventListener("click", () => { const open = pop.hidden; pop.hidden = !open; btn.setAttribute("aria-expanded", String(open)); if (open) { draw(); q.focus(); } });
    document.addEventListener("click", (e) => { if (!wrap.contains(e.target)) { pop.hidden = true; btn.setAttribute("aria-expanded", "false"); } });
    pop.append(q, note, list);
    wrap.append(btn, pop);
    return wrap;
  }

  /* ---------------------------------------------------------- scales */
  function niceTicks(min, max, count) {
    if (min === max) { max = min + 1; if (min > 0) min = 0; }
    const span = max - min;
    const step0 = Math.pow(10, Math.floor(Math.log10(span / count)));
    const err = (count * step0) / span;
    const step = step0 * (err <= 0.15 ? 10 : err <= 0.35 ? 5 : err <= 0.75 ? 2 : 1);
    const lo = Math.floor(min / step) * step, hi = Math.ceil(max / step) * step;
    const ticks = []; for (let v = lo; v <= hi + step / 2; v += step) ticks.push(+v.toFixed(10));
    return ticks;
  }

  function frame(container, m, data, visible, unit, opts = {}) {
    const W = Math.max(300, container.clientWidth || 640);
    const H = W < 520 ? 280 : 360;
    let vals = []; visible.forEach((x) => x.values.forEach((v) => vals.push(v)));
    if (!vals.length) vals = [0];
    let min = Math.min(0, ...vals), max = Math.max(0, ...vals);
    if (opts.line && min >= 0) { // lines needn't start at zero when far from it
      const lo = Math.min(...vals); if (lo > max * 0.6) min = lo - (max - lo) * 0.15;
    }
    const ticks = niceTicks(min, max, H < 300 ? 4 : 5);
    const y0 = ticks[0], y1 = ticks[ticks.length - 1];
    const labelW = Math.max(...ticks.map((t) => compact(t).length)) * 7 + 14;
    const endLabels = opts.line && visible.length >= 1 && visible.length <= 4 && W > 560;
    const M_ = { t: 26, r: endLabels ? 128 : 16, b: 34, l: labelW };
    const pw = W - M_.l - M_.r, ph = H - M_.t - M_.b;
    const n = data.xs.length;
    const y = (v) => M_.t + ph - ((v - y0) / (y1 - y0)) * ph;
    const svg = s("svg", { class: "pmc-svg", width: W, height: H, viewBox: `0 0 ${W} ${H}`, role: "img" });
    // grid + y labels
    const g = s("g", { class: "pmc-grid" });
    ticks.forEach((t) => {
      g.append(s("line", { x1: M_.l, x2: W - M_.r, y1: y(t), y2: y(t), class: t === 0 ? "pmc-zero" : "" }));
      const tx = s("text", { x: M_.l - 8, y: y(t) + 4, "text-anchor": "end", class: "pmc-tick" }); tx.textContent = compact(t); g.append(tx);
    });
    svg.append(g);
    if (unit) { const ut = s("text", { x: 2, y: 11, "text-anchor": "start", class: "pmc-unit" }); ut.textContent = unit.length > 28 ? "" : unit; svg.append(ut); }
    return { W, H, M: M_, pw, ph, n, y, y0, y1, svg, endLabels };
  }

  function xLabels(F, m, data, xpos, band) {
    const g = s("g", { class: "pmc-xaxis" });
    const maxLabels = Math.max(2, Math.floor(F.pw / 64));
    const every = Math.ceil(F.n / maxLabels);
    data.xs.forEach((k, i) => {
      if ((F.n - 1 - i) % every !== 0) return; // always keep the latest label
      const px = xpos(i);
      const anchor = px > F.W - 30 ? "end" : px < F.M.l + 20 && F.M.l < 40 ? "start" : "middle";
      const t = s("text", { x: anchor === "end" ? Math.min(px + 8, F.W - 2) : px, y: F.H - F.M.b + 18, "text-anchor": anchor, class: "pmc-tick" });
      t.textContent = m.x.label(k);
      g.append(t);
    });
    F.svg.append(g);
  }

  /* tooltip shared by line & column charts: one readout per X with every series */
  function attachCrosshair(container, F, m, data, visible, colorOf, xpos, bandW, kind) {
    const tip = h("div", { class: "pmc-tip", role: "presentation", hidden: true });
    container.append(tip);
    const hair = s("line", { class: "pmc-hair", y1: F.M.t, y2: F.M.t + F.ph, visibility: "hidden" });
    const bandRect = s("rect", { class: "pmc-band", y: F.M.t, height: F.ph, visibility: "hidden" });
    F.svg.insertBefore(bandRect, F.svg.firstChild.nextSibling);
    F.svg.append(hair);
    const dots = visible.map((x) => { const c = s("circle", { r: 5, class: "pmc-hdot", fill: colorOf.get(x.name), visibility: "hidden" }); F.svg.append(c); return c; });
    const hit = s("rect", { x: F.M.l, y: F.M.t, width: F.pw, height: F.ph, fill: "transparent", class: "pmc-hit" });
    F.svg.append(hit);
    let cur = -1;
    function show(i) {
      if (i < 0 || i >= F.n) return hide();
      cur = i;
      const k = data.xs[i], px = xpos(i);
      if (kind === "line") { hair.setAttribute("x1", px); hair.setAttribute("x2", px); hair.setAttribute("visibility", "visible"); }
      else { bandRect.setAttribute("x", px - bandW / 2); bandRect.setAttribute("width", bandW); bandRect.setAttribute("visibility", "visible"); }
      visible.forEach((x, j) => {
        const v = x.values.get(k);
        if (kind === "line" && v != null) { dots[j].setAttribute("cx", px); dots[j].setAttribute("cy", F.y(v)); dots[j].setAttribute("visibility", "visible"); }
        else dots[j].setAttribute("visibility", "hidden");
      });
      tip.innerHTML = "";
      tip.append(h("p", { class: "pmc-tip__x", text: m.x.label(k) }));
      const prevK = i > 0 ? data.xs[i - 1] : null;
      visible.slice().sort((a, b) => (b.values.get(k) ?? -Infinity) - (a.values.get(k) ?? -Infinity)).forEach((x) => {
        const v = x.values.get(k);
        if (v == null) return;
        const ch = prevK != null && m.x.time && m.x.kind !== "season" ? pct(v, x.values.get(prevK)) : null;
        tip.append(h("div", { class: "pmc-tip__row" }, [
          h("span", { class: "pmc-tip__key", style: `--c:${colorOf.get(x.name)}` }),
          h("strong", { text: fmt(v) }),
          h("span", { class: "pmc-tip__name", text: visible.length > 1 ? x.name : "" }),
          ch != null ? h("span", { class: "pmc-tip__ch " + tone(ch), text: `${ch >= 0 ? "▲" : "▼"} ${nf2.format(Math.abs(ch))}%` }) : null,
        ]));
      });
      tip.hidden = false;
      const cw = container.clientWidth;
      const tw = tip.offsetWidth;
      let left = px + 14; if (left + tw > cw - 4) left = px - tw - 14;
      tip.style.left = Math.max(4, left) + "px";
      tip.style.top = F.M.t + 4 + "px";
      F.svg.setAttribute("aria-activedescendant", "");
    }
    function hide() { cur = -1; tip.hidden = true; hair.setAttribute("visibility", "hidden"); bandRect.setAttribute("visibility", "hidden"); dots.forEach((d) => d.setAttribute("visibility", "hidden")); }
    const idxAt = (evt) => {
      const r = F.svg.getBoundingClientRect();
      const px = ((evt.clientX - r.left) / r.width) * F.W;
      let best = 0, bd = Infinity;
      for (let i = 0; i < F.n; i++) { const d = Math.abs(xpos(i) - px); if (d < bd) { bd = d; best = i; } }
      return best;
    };
    hit.addEventListener("pointermove", (e) => show(idxAt(e)));
    hit.addEventListener("pointerleave", hide);
    F.svg.setAttribute("tabindex", "0");
    F.svg.addEventListener("keydown", (e) => {
      if (e.key === "ArrowRight" || e.key === "ArrowLeft") { e.preventDefault(); show(cur < 0 ? F.n - 1 : Math.max(0, Math.min(F.n - 1, cur + (e.key === "ArrowRight" ? 1 : -1)))); }
      else if (e.key === "Home") { e.preventDefault(); show(0); }
      else if (e.key === "End") { e.preventDefault(); show(F.n - 1); }
      else if (e.key === "Escape") hide();
    });
    F.svg.addEventListener("focus", () => show(F.n - 1));
    F.svg.addEventListener("blur", hide);
  }

  function ariaSummary(m, data, visible) {
    const first = data.xs[0], last = data.xs[data.xs.length - 1];
    const parts = visible.slice(0, 4).map((x) => `${x.name}: ${fmt(x.values.get(first))} in ${m.x.label(first)} to ${fmt(x.values.get(last))} in ${m.x.label(last)}`);
    return `${m.kpi.name}. ${parts.join("; ")}. Use left and right arrow keys to read each value; the table view lists all values.`;
  }

  function lineChart(container, m, data, visible, colorOf, unit) {
    const holder = h("div", { class: "pmc-chart" });
    container.append(holder);
    const F = frame(holder, m, data, visible, unit, { line: true });
    const xpos = (i) => F.M.l + (F.n === 1 ? F.pw / 2 : (i / (F.n - 1)) * F.pw);
    xLabels(F, m, data, xpos);
    const showDots = F.n <= 24;
    const ends = [];
    visible.forEach((x) => {
      const c = colorOf.get(x.name);
      let d = "", pen = false; const pts = [];
      data.xs.forEach((k, i) => {
        const v = x.values.get(k);
        if (v == null) { pen = false; return; }
        d += `${pen ? "L" : "M"}${xpos(i).toFixed(1)},${F.y(v).toFixed(1)}`; pen = true; pts.push([i, v]);
      });
      if (visible.length === 1 && pts.length > 1) {
        const id = "g" + Math.random().toString(36).slice(2, 8);
        F.svg.append(s("defs", null, [s("linearGradient", { id, x1: 0, x2: 0, y1: 0, y2: 1 }, [s("stop", { offset: "0%", "stop-color": c, "stop-opacity": ".18" }), s("stop", { offset: "100%", "stop-color": c, "stop-opacity": "0" })])]));
        const base = F.y(Math.max(F.y0, 0));
        const area = `M${xpos(pts[0][0])},${base}` + pts.map(([i, v]) => `L${xpos(i)},${F.y(v)}`).join("") + `L${xpos(pts[pts.length - 1][0])},${base}Z`;
        F.svg.append(s("path", { d: area, fill: `url(#${id})` }));
      }
      F.svg.append(s("path", { d, fill: "none", stroke: c, "stroke-width": 2, "stroke-linejoin": "round", "stroke-linecap": "round", class: "pmc-line" }));
      if (showDots) pts.forEach(([i, v]) => F.svg.append(s("circle", { cx: xpos(i), cy: F.y(v), r: 3.5, fill: "#fff", stroke: c, "stroke-width": 2 })));
      if (pts.length && pts[pts.length - 1][0] === data.xs.length - 1) ends.push({ name: x.name, y: F.y(pts[pts.length - 1][1]), x: xpos(pts[pts.length - 1][0]), v: pts[pts.length - 1][1], c });
    });
    if (F.endLabels) {
      ends.sort((a, b) => a.y - b.y);
      for (let i = 1; i < ends.length; i++) if (ends[i].y - ends[i - 1].y < 30) ends[i].y = ends[i - 1].y + 30;
      ends.forEach((e) => {
        const t = s("text", { x: e.x + 10, y: e.y - 2, class: "pmc-endval" }); t.textContent = fmt(e.v);
        const t2 = s("text", { x: e.x + 10, y: e.y + 12, class: "pmc-endname" }); t2.textContent = e.name.length > 18 ? e.name.slice(0, 17) + "…" : e.name;
        F.svg.append(t, visible.length > 1 ? t2 : null);
      });
    }
    F.svg.setAttribute("aria-label", ariaSummary(m, data, visible));
    holder.append(F.svg);
    attachCrosshair(holder, F, m, data, visible, colorOf, xpos, 0, "line");
  }

  function barChart(container, m, data, visible, colorOf, unit) {
    const holder = h("div", { class: "pmc-chart" });
    container.append(holder);
    const F = frame(holder, m, data, visible, unit, {});
    const band = F.pw / F.n;
    const xpos = (i) => F.M.l + band * (i + 0.5);
    xLabels(F, m, data, xpos);
    const inner = Math.min(band * 0.78, Math.max(14, visible.length * 22));
    const bw = Math.max(2, (inner - 2 * (visible.length - 1)) / visible.length);
    const zero = F.y(Math.max(F.y0, Math.min(0, F.y1)));
    data.xs.forEach((k, i) => {
      visible.forEach((x, j) => {
        const v = x.values.get(k); if (v == null) return;
        const x0 = xpos(i) - inner / 2 + j * (bw + 2);
        const yv = F.y(v), top = Math.min(yv, zero), hgt = Math.max(1, Math.abs(zero - yv));
        const r = Math.min(4, bw / 2, hgt);
        // rounded data-end, square at the baseline
        const d = v >= 0
          ? `M${x0},${top + hgt}V${top + r}Q${x0},${top} ${x0 + r},${top}H${x0 + bw - r}Q${x0 + bw},${top} ${x0 + bw},${top + r}V${top + hgt}Z`
          : `M${x0},${top}V${top + hgt - r}Q${x0},${top + hgt} ${x0 + r},${top + hgt}H${x0 + bw - r}Q${x0 + bw},${top + hgt} ${x0 + bw},${top + hgt - r}V${top}Z`;
        F.svg.append(s("path", { d, fill: colorOf.get(x.name), class: "pmc-barmark" }));
      });
    });
    F.svg.setAttribute("aria-label", ariaSummary(m, data, visible));
    holder.append(F.svg);
    attachCrosshair(holder, F, m, data, visible, colorOf, xpos, band, "bar");
  }

  function rankChart(container, m, data, colorOf, unit, st) {
    let items;
    if (m.x.time) {
      const k = st.rankX || data.xs[data.xs.length - 1];
      const prevK = data.xs[data.xs.indexOf(k) - 1];
      items = data.series.map((x) => ({ name: x.name, v: x.values.get(k), prev: prevK != null ? x.values.get(prevK) : null })).filter((d) => d.v != null);
    } else {
      // categorical X: rank categories (single/first visible series)
      const sr = data.series[0];
      items = data.xs.map((k) => ({ name: m.x.label(k), v: data.series.length === 1 ? sr.values.get(k) : data.series.reduce((a, x) => a + (x.values.get(k) || 0), 0) })).filter((d) => d.v != null);
    }
    items.sort((a, b) => b.v - a.v);
    const max = Math.max(...items.map((d) => Math.abs(d.v)), 1);
    const list = h("ol", { class: "pmc-rank", "aria-label": `${m.kpi.name} ranking` });
    items.forEach((d, i) => {
      const ch = d.prev != null ? pct(d.v, d.prev) : null;
      list.append(h("li", { class: "pmc-rank__row" + (/^(all india|india|total|all|grand total|overall)$/i.test(d.name) ? " is-total" : "") }, [
        h("span", { class: "pmc-rank__i", text: String(i + 1) }),
        h("span", { class: "pmc-rank__name", text: d.name, title: d.name }),
        h("span", { class: "pmc-rank__track" }, [h("span", { class: "pmc-rank__bar", style: `width:${(Math.abs(d.v) / max) * 100}%` })]),
        h("span", { class: "pmc-rank__v", text: fmt(d.v) }),
        h("span", { class: "pmc-rank__ch " + (ch == null ? "" : tone(ch)), text: ch == null ? "" : `${ch >= 0 ? "▲" : "▼"} ${nf2.format(Math.abs(ch))}%` }),
      ]));
    });
    container.append(h("div", { class: "pmc-rankwrap" }, [list]));
  }

  /* ---------------------------------------------------------- csv */
  function csvCell(v) { const t = v == null ? "" : String(v); return /[",\n]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t; }
  function save(name, text) {
    const blob = new Blob(["﻿" + text], { type: "text/csv;charset=utf-8" });
    const a = h("a", { href: URL.createObjectURL(blob), download: name });
    document.body.append(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  }
  const fileName = (kpi) => (kpi.slug || "indicator") + ".csv";
  function downloadCSV(m, data, kpi) {
    const head = [m.x.title].concat(data.series.map((x) => x.name));
    const lines = [head.map(csvCell).join(",")];
    data.xs.forEach((k) => lines.push([m.x.label(k)].concat(data.series.map((x) => x.values.get(k) ?? "")).map(csvCell).join(",")));
    save(fileName(kpi), lines.join("\n"));
  }
  function downloadRaw(m, kpi, rows) {
    const keep = m.cols.map((c, i) => (c.kind === "slicer" ? -1 : i)).filter((i) => i >= 0);
    const lines = [keep.map((i) => csvCell(m.cols[i].name)).join(",")].concat((rows || m.rows).map((r) => keep.map((i) => csvCell(r[i])).join(",")));
    save(fileName(kpi), lines.join("\n"));
  }

  /* re-render on resize (keeps state by re-calling mount's render through a stored closure) */
  window.PMChart = { mount };
})();
