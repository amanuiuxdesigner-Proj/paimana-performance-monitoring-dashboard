/* Sector illustrations for the indicator page header (decorative, aria-hidden).
   Style: precise technical line-art on a faint blueprint dot grid — thin navy strokes,
   one brand-blue accent, pale fills. 420×150, anchored right, fades into the panel. */
(function () {
  const NAVY = "#153B62", BLUE = "#0D98D5", PALE = "#E3F1FC", PALE2 = "#CFE5F7", MID = "#9CC9EC";
  const line = `fill="none" stroke="${NAVY}" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"`;
  const thin = `fill="none" stroke="${NAVY}" stroke-width=".8" stroke-opacity=".45" stroke-linecap="round"`;

  const wrap = (body) =>
    `<svg viewBox="0 0 420 150" preserveAspectRatio="xMaxYMax slice" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <pattern id="hgrid" width="14" height="14" patternUnits="userSpaceOnUse"><circle cx="1" cy="1" r=".9" fill="${BLUE}" fill-opacity=".22"/></pattern>
        <linearGradient id="hbg" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#F4FAFF" stop-opacity="0"/><stop offset=".6" stop-color="#EEF7FE"/><stop offset="1" stop-color="#E2F0FC"/></linearGradient>
        <linearGradient id="hnavy" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1F5A8F"/><stop offset="1" stop-color="${NAVY}"/></linearGradient>
      </defs>
      <rect width="420" height="150" fill="url(#hbg)"/><rect width="420" height="150" fill="url(#hgrid)"/>${body}</svg>`;

  // lattice transmission/telecom tower: centre x, base y, top y, half-width at base
  function lattice(x, base, top, hw, segs) {
    const tw = hw * 0.18, out = [];
    const at = (t) => [x - (hw - (hw - tw) * t), x + (hw - (hw - tw) * t), base - (base - top) * t];
    out.push(`<path d="M${x - hw} ${base} L${x - tw} ${top} M${x + hw} ${base} L${x + tw} ${top}" ${line}/>`);
    for (let i = 0; i < segs; i++) {
      const [l0, r0, y0] = at(i / segs), [l1, r1, y1] = at((i + 1) / segs);
      out.push(`<path d="M${l0} ${y0} H${r0} M${l0} ${y0} L${r1} ${y1} M${r0} ${y0} L${l1} ${y1}" ${thin} stroke-opacity=".7"/>`);
    }
    return out.join("");
  }
  const skyline = (x0, base, spec) => {
    let x = x0;
    return spec.map(([w, h]) => { const r = `<rect x="${x}" y="${base - h}" width="${w}" height="${h}" fill="${PALE2}" fill-opacity=".55" stroke="${NAVY}" stroke-opacity=".22" stroke-width=".7"/>`; x += w + 2; return r; }).join("");
  };

  const ART = {
    /* Perspective expressway with overhead sign gantry, street lights and a distant skyline */
    "road-transport-highways": wrap(`
      ${skyline(214, 70, [[10, 18], [8, 28], [12, 14], [9, 34], [14, 22], [8, 16], [11, 30], [10, 12], [13, 24], [9, 18], [12, 36], [10, 20], [14, 14], [9, 26]])}
      <path d="M150 70 H420" ${thin}/>
      <path d="M332 70 L196 150 H470 L346 70Z" fill="${PALE}"/>
      <path d="M332 70 L196 150 M346 70 L470 150" ${line}/>
      <path d="M335 70 L262 150 M343 70 L404 150" ${thin} stroke-dasharray="6 7"/>
      <path d="M339 70 L333 150" stroke="${BLUE}" stroke-width="1.6" stroke-dasharray="8 8"/>
      <path d="M262 150 V96 M412 150 V96" ${line}/>
      <rect x="262" y="88" width="150" height="5" fill="${NAVY}" fill-opacity=".85"/>
      <rect x="292" y="94" width="40" height="15" rx="1.5" fill="${BLUE}"/><rect x="342" y="94" width="40" height="15" rx="1.5" fill="${BLUE}" fill-opacity=".85"/>
      <path d="M300 101.5 H322 M318 98 L322 101.5 L318 105 M352 101.5 H374 M370 98 L374 101.5 L370 105" stroke="#fff" stroke-width="1.2" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
      ${[[226, 128, 22], [292, 92, 14], [318, 78, 8]].map(([x, y, h]) => `<path d="M${x} ${y} V${y - h} h${h * 0.35}" ${line} stroke-width="1"/><circle cx="${x + h * 0.35}" cy="${y - h}" r="1.4" fill="${BLUE}"/>`).join("")}`),

    /* High-speed train in profile under overhead catenary */
    railways: wrap(`
      ${skyline(170, 104, [[10, 16], [12, 26], [9, 12], [14, 30], [10, 20], [12, 14], [9, 24], [13, 18], [10, 28], [12, 16], [9, 22], [14, 12], [10, 26], [12, 18], [11, 14], [13, 22], [9, 16], [12, 20]])}
      <path d="M150 46 H420" ${line} stroke-width="1"/>
      ${[200, 300, 400].map((x) => `<path d="M${x} 124 V40 M${x} 46 h-14" ${line}/>`).join("")}
      <path d="M140 124 H420" ${line}/>
      <path d="M140 128 H420" ${thin} stroke-dasharray="2 6" stroke-width="2"/>
      <path d="M156 116 V104 Q158 86 196 80 L240 76 H420 V116Z" fill="url(#hnavy)"/>
      <path d="M200 86 L240 82 H420 V93 H192Z" fill="${PALE}" fill-opacity=".95"/>
      ${Array.from({ length: 12 }, (_, i) => `<path d="M${252 + i * 14} 82 V93" stroke="${NAVY}" stroke-opacity=".35" stroke-width=".8"/>`).join("")}
      <path d="M172 101 Q178 98 192 97 L420 97" stroke="${BLUE}" stroke-width="2.4" fill="none"/>
      <path d="M318 76 V58 M318 76 L330 62 L318 52 M318 52 L334 47" ${line} stroke-width="1"/>
      ${[190, 214, 300, 324, 386, 410].map((x) => `<circle cx="${x}" cy="118.5" r="4" fill="#fff" stroke="${NAVY}" stroke-width="1.2"/>`).join("")}`),

    /* Airliner climbing on a dotted flight path, runway perspective and control tower */
    "civil-aviation": wrap(`
      <path d="M150 124 C230 118 300 112 420 108" ${thin}/>
      <path d="M232 150 L330 116 H372 L384 150Z" fill="${PALE}"/>
      <path d="M232 150 L330 116 M384 150 L372 116" ${line}/>
      <path d="M308 150 L351 116" stroke="${BLUE}" stroke-width="1.4" stroke-dasharray="7 6"/>
      ${[0, 1, 2, 3].map((i) => `<path d="M${262 + i * 7} 146 l3 -8" stroke="${NAVY}" stroke-opacity=".5" stroke-width="1.6"/>`).join("")}
      <path d="M396 122 V82 M388 82 H404 L401 70 H391Z M392 76 H400" ${line}/>
      <path d="M390 122 H402" ${line}/>
      <path d="M176 138 C210 118 236 100 262 86" stroke="${BLUE}" stroke-width="1.3" stroke-dasharray="1.5 5" stroke-linecap="round" fill="none"/>
      <g transform="translate(262 82) rotate(-14)">
        <path d="M0 0 C4 -6 14 -8 24 -8 L122 -8 C134 -8 142 -4 148 0 C142 4 134 6 122 6 L24 6 C12 6 4 4 0 0Z" fill="url(#hnavy)"/>
        <path d="M6 -6 L1 -34 L15 -34 L36 -8Z" fill="url(#hnavy)"/>
        <path d="M8 -1 L-4 10 L7 10 L26 1Z" fill="${NAVY}" fill-opacity=".85"/>
        <path d="M62 2 L42 30 L57 30 L95 3Z" fill="${NAVY}" fill-opacity=".9"/>
        <ellipse cx="68" cy="13" rx="11" ry="4.2" fill="${BLUE}"/>
        <path d="M30 -2 H128" stroke="${BLUE}" stroke-width="1.6"/>
        ${Array.from({ length: 13 }, (_, i) => `<circle cx="${36 + i * 7}" cy="-4.2" r="1.1" fill="#fff" fill-opacity=".85"/>`).join("")}
        <path d="M131 -5 Q138 -5 142 -2" stroke="#fff" stroke-opacity=".8" stroke-width="1.4" fill="none"/>
      </g>`),

    /* Container vessel alongside a ship-to-shore gantry crane */
    "ports-shipping-waterways": wrap(`
      <path d="M150 124 H420" ${line} stroke-width="1"/>
      ${[130, 136, 142].map((y, i) => `<path d="M${170 + i * 18} ${y} q10 -2.5 20 0 t20 0 t20 0 t20 0 t20 0 t20 0 t20 0 t20 0 t20 0 t20 0 t20 0" ${thin} stroke-opacity="${0.4 - i * 0.1}"/>`).join("")}
      <path d="M186 124 V30 M220 124 V30 M186 30 H220 M178 38 H412 M186 60 H220 M186 30 L220 60 M220 30 L186 60 M186 60 L220 92 M220 60 L186 92 M186 92 H220" ${line}/>
      <path d="M412 38 V44 M260 38 V44" ${line} stroke-width="1"/>
      <rect x="282" y="40" width="16" height="9" rx="1" fill="${BLUE}"/>
      <path d="M290 49 V70" stroke="${NAVY}" stroke-width=".8"/>
      <rect x="282" y="70" width="18" height="10" fill="${BLUE}" fill-opacity=".9" stroke="#fff" stroke-width=".8"/>
      <path d="M236 122 L246 104 H410 L404 122Z" fill="url(#hnavy)"/>
      <path d="M246 110 H410" stroke="${BLUE}" stroke-width="1.6"/>
      <path d="M384 104 V80 H404 V104Z" fill="#fff" stroke="${NAVY}" stroke-width="1.2"/>
      <path d="M388 86 H400 M388 91 H400" stroke="${NAVY}" stroke-opacity=".5" stroke-width=".8"/>
      ${[[0, 0], [1, 0], [2, 0], [3, 0], [4, 0], [5, 0], [0, 1], [1, 1], [2, 1], [3, 1], [4, 1], [1, 2], [2, 2], [3, 2]]
        .map(([c, r]) => { const fills = [PALE2, MID, "#fff", BLUE]; const f = fills[(c * 3 + r * 2) % 4]; return `<rect x="${254 + c * 21}" y="${92 - r * 11}" width="20" height="10.5" fill="${f}" stroke="${NAVY}" stroke-opacity=".55" stroke-width=".7"/><path d="M${258 + c * 21} ${94 - r * 11} v6.5 M${262 + c * 21} ${94 - r * 11} v6.5 M${266 + c * 21} ${94 - r * 11} v6.5 M${270 + c * 21} ${94 - r * 11} v6.5" stroke="${NAVY}" stroke-opacity=".18" stroke-width=".6"/>`; }).join("")}`),

    /* Transmission line receding into the distance, with wind turbines on the ridge */
    power: wrap(`
      <path d="M150 118 C230 108 300 104 420 100" ${thin}/>
      ${[[184, 106, 14], [206, 103, 17]].map(([x, y, L]) => `<path d="M${x - 1} ${y} L${x} ${y - 36} L${x + 1} ${y}" fill="${NAVY}" fill-opacity=".75"/><g transform="translate(${x} ${y - 36})">${[-90, 30, 150].map((a) => `<path d="M0 0 L${(L * Math.cos((a * Math.PI) / 180)).toFixed(1)} ${(L * Math.sin((a * Math.PI) / 180)).toFixed(1)}" stroke="${NAVY}" stroke-width="1.6" stroke-linecap="round"/>`).join("")}<circle r="1.8" fill="${BLUE}"/></g>`).join("")}
      ${lattice(256, 112, 78, 8, 3)}
      <path d="M244 82 H268" ${line} stroke-width="1"/>
      ${lattice(312, 120, 58, 14, 4)}
      <path d="M290 64 H334" ${line}/>
      ${lattice(384, 134, 26, 24, 6)}
      <path d="M346 36 H422" ${line}/>
      ${[["244 82", "290 64"], ["268 82", "334 64"], ["290 64", "346 36"], ["334 64", "422 36"]]
        .map(([a, b]) => { const [x1, y1] = a.split(" ").map(Number), [x2, y2] = b.split(" ").map(Number); return `<path d="M${x1} ${y1} Q${(x1 + x2) / 2} ${(y1 + y2) / 2 + 7} ${x2} ${y2}" stroke="${BLUE}" stroke-width="1.1" fill="none"/>`; }).join("")}
      ${[[346, 36], [422, 36], [290, 64], [334, 64], [244, 82], [268, 82]].map(([x, y]) => `<path d="M${x} ${y} v4" stroke="${NAVY}" stroke-width="1.3"/>`).join("")}`),

    /* Lattice telecom mast with panel antennas, microwave dish, signal rings and a network mesh */
    telecommunications: wrap(`
      ${(() => {
        const n = [[170, 96], [196, 70], [214, 108], [236, 84], [252, 54], [270, 116], [282, 92]];
        const e = [[0, 1], [0, 2], [1, 3], [2, 3], [1, 4], [3, 4], [3, 6], [2, 5], [5, 6], [4, 6]];
        return e.map(([a, b]) => `<path d="M${n[a][0]} ${n[a][1]} L${n[b][0]} ${n[b][1]}" ${thin}/>`).join("") +
          n.map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="${i % 3 ? 2.2 : 3}" fill="#fff" stroke="${BLUE}" stroke-width="1.2"/>`).join("");
      })()}
      <path d="M150 132 H420" ${thin}/>
      ${[16, 30, 44, 58].map((r, i) => `<circle cx="352" cy="34" r="${r}" fill="none" stroke="${BLUE}" stroke-width="1.1" stroke-opacity="${0.55 - i * 0.12}"/>`).join("")}
      ${lattice(352, 132, 34, 22, 6)}
      <path d="M352 34 V16" ${line}/><circle cx="352" cy="15" r="1.8" fill="${BLUE}"/>
      ${[[-9, 40], [5, 40]].map(([dx, y]) => `<rect x="${352 + dx}" y="${y}" width="4.5" height="14" rx="1" fill="url(#hnavy)"/>`).join("")}
      <rect x="341" y="56" width="4" height="11" rx="1" fill="url(#hnavy)"/><rect x="359" y="56" width="4" height="11" rx="1" fill="url(#hnavy)"/>
      <g transform="translate(372 80)"><path d="M0 -7 A9 9 0 0 1 0 7Z" fill="${PALE}" stroke="${NAVY}" stroke-width="1.2"/><path d="M0 0 H-6" ${line} stroke-width="1"/></g>
      ${skyline(388, 132, [[10, 22], [12, 34], [9, 16]])}`),
  };

  // Recolour the line-art with the sector theme: accent for highlights, a darker accent for linework, tints for fills.
  window.PM_HERO_ART = (slug, t) => {
    let svg = ART[slug] || ART["road-transport-highways"];
    if (!t) return svg;
    const map = { [BLUE]: t.ac, [NAVY]: t.deep, "#1F5A8F": t.ac, [PALE]: t.bg, [PALE2]: t.mid, [MID]: t.mid, "#F4FAFF": t.bg, "#EEF7FE": t.bg, "#E2F0FC": t.mid };
    for (const [from, to] of Object.entries(map)) svg = svg.split(from).join(to);
    return svg;
  };
})();
