/* Sector illustrations for the indicator page header (decorative, aria-hidden).
   Soft-blue flat vectors, 420×150, drawn to sit on the right and fade into the white panel. */
(function () {
  const C = { sky0: "#F0F9FF", sky1: "#CFE8FB", far: "#BFDBFE", near: "#93C5FD", mid: "#60A5FA", brand: "#0D98D5", deep: "#1E5A8A", white: "#FFFFFF" };
  const wrap = (body) =>
    `<svg viewBox="0 0 420 150" preserveAspectRatio="xMaxYMax slice" xmlns="http://www.w3.org/2000/svg">
      <defs><linearGradient id="hs" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${C.sky0}"/><stop offset="1" stop-color="${C.sky1}"/></linearGradient></defs>
      <rect width="420" height="150" fill="url(#hs)"/>${body}</svg>`;
  const tree = (x, y, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})"><rect x="-1.5" y="0" width="3" height="12" fill="${C.deep}" opacity=".45"/><circle cx="0" cy="-4" r="9" fill="${C.mid}" opacity=".75"/><circle cx="-5" cy="2" r="6" fill="${C.mid}" opacity=".6"/><circle cx="5" cy="1" r="6.5" fill="${C.mid}" opacity=".65"/></g>`;
  const cloud = (x, y, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})" fill="${C.white}" opacity=".9"><ellipse cx="0" cy="0" rx="18" ry="7"/><ellipse cx="-9" cy="-4" rx="9" ry="7"/><ellipse cx="6" cy="-7" rx="11" ry="9"/></g>`;
  const hills = `<path d="M90 150 C170 78 240 70 300 96 S390 50 420 40 V150Z" fill="${C.far}"/><path d="M40 150 C140 112 230 104 300 122 S390 108 420 100 V150Z" fill="${C.near}" opacity=".85"/>`;

  const ART = {
    "road-transport-highways": wrap(`
      <circle cx="345" cy="38" r="16" fill="${C.white}" opacity=".8"/>
      ${hills}
      <path d="M160 150 C230 128 300 104 420 78 L420 92 C320 112 262 134 222 150Z" fill="${C.deep}" opacity=".55"/>
      <path d="M160 150 C230 128 300 104 420 78" stroke="${C.white}" stroke-width="3" fill="none"/>
      <path d="M222 150 C262 134 320 112 420 92" stroke="${C.white}" stroke-width="3" fill="none"/>
      <path d="M192 150 C248 131 310 108 420 85" stroke="${C.white}" stroke-width="2.2" stroke-dasharray="11 9" fill="none"/>
      ${tree(372, 62, 1.1)}${tree(398, 70, .9)}${tree(300, 92, .8)}${tree(130, 128, .7)}
      <g transform="translate(296 104) rotate(-17)"><rect x="0" y="0" width="22" height="9" rx="3" fill="${C.brand}"/><rect x="5" y="-5" width="11" height="6" rx="2" fill="${C.brand}"/><circle cx="5" cy="9" r="2.2" fill="${C.deep}"/><circle cx="17" cy="9" r="2.2" fill="${C.deep}"/></g>`),

    railways: wrap(`
      <circle cx="350" cy="36" r="15" fill="${C.white}" opacity=".8"/>
      ${hills}
      <path d="M120 118 H420 V126 H120Z" fill="${C.deep}" opacity=".5"/>
      ${[150, 205, 260, 315, 370].map((x) => `<path d="M${x} 126 V150 H${x + 40} V126 A20 16 0 0 0 ${x} 126Z" fill="${C.mid}" opacity=".55"/>`).join("")}
      <path d="M120 117 H420" stroke="${C.white}" stroke-width="2"/>
      <g>
        <path d="M210 88 H300 V114 H200 V100 Q200 88 210 88Z" fill="${C.brand}"/>
        <rect x="304" y="88" width="56" height="26" rx="4" fill="${C.brand}" opacity=".9"/>
        <rect x="364" y="88" width="56" height="26" rx="4" fill="${C.brand}" opacity=".8"/>
        <path d="M203 99 Q205 92 213 92 H224 V101 H203Z" fill="${C.white}" opacity=".9"/>
        ${[232, 250, 268, 312, 328, 344, 372, 388, 404].map((x) => `<rect x="${x}" y="93" width="11" height="8" rx="1.5" fill="${C.white}" opacity=".85"/>`).join("")}
        <rect x="200" y="106" width="220" height="3" fill="${C.white}" opacity=".5"/>
        ${[214, 236, 288, 318, 346, 378, 406].map((x) => `<circle cx="${x}" cy="115" r="3" fill="${C.deep}"/>`).join("")}
      </g>
      ${tree(160, 104, .8)}`),

    "civil-aviation": wrap(`
      ${cloud(250, 40, 1)}${cloud(370, 28, .8)}${cloud(320, 70, .6)}
      <path d="M150 150 C220 132 300 128 420 124 V150Z" fill="${C.far}"/>
      <path d="M250 150 L330 128 H372 L362 150Z" fill="${C.deep}" opacity=".45"/>
      <path d="M306 150 L351 128" stroke="${C.white}" stroke-width="2" stroke-dasharray="7 6"/>
      <g transform="translate(395 92)"><rect x="-4" y="0" width="8" height="34" fill="${C.mid}"/><path d="M-12 -4 H12 L9 6 H-9Z" fill="${C.brand}"/><rect x="-9" y="-2" width="18" height="5" fill="${C.white}" opacity=".7"/></g>
      <g transform="translate(300 62) rotate(-14)" fill="${C.brand}">
        <path d="M-46 0 Q-50 -6 -40 -6 H30 Q46 -6 52 0 Q46 6 30 6 H-40 Q-50 6 -46 0Z"/>
        <path d="M-6 -4 L-22 -30 H-12 L14 -4Z"/>
        <path d="M-6 4 L-20 26 H-10 L14 4Z" opacity=".85"/>
        <path d="M-40 -5 L-50 -20 H-42 L-30 -5Z"/>
        ${[-28, -18, -8, 2, 12, 22, 32].map((x) => `<circle cx="${x}" cy="-1" r="1.8" fill="${C.white}"/>`).join("")}
      </g>
      <path d="M200 92 Q240 84 262 72" stroke="${C.white}" stroke-width="2" stroke-dasharray="3 6" fill="none" opacity=".9"/>`),

    "ports-shipping-waterways": wrap(`
      <circle cx="330" cy="34" r="14" fill="${C.white}" opacity=".8"/>
      <g transform="translate(388 30)" stroke="${C.deep}" stroke-width="3" fill="none" opacity=".7"><path d="M0 0 V84"/><path d="M-50 0 H22"/><path d="M0 0 L-50 0 M0 16 L-38 0"/><path d="M-36 0 V26" stroke-width="1.5"/></g>
      <rect x="342" y="56" width="10" height="8" fill="${C.brand}"/>
      <path d="M170 104 H420 V112 Q330 122 196 122 Z" fill="${C.deep}" opacity=".8"/>
      <path d="M196 104 L184 104 Q176 104 180 112 L196 122" fill="${C.deep}" opacity=".8"/>
      ${[[210, 88, C.brand], [234, 88, C.mid], [258, 88, C.brand], [282, 88, C.near], [306, 88, C.brand], [222, 72, C.mid], [246, 72, C.near], [270, 72, C.brand], [294, 72, C.mid]]
        .map(([x, y, f]) => `<rect x="${x}" y="${y}" width="22" height="15" rx="1.5" fill="${f}" stroke="${C.white}" stroke-width="1.2"/>`).join("")}
      <path d="M330 104 V80 H352 V104Z" fill="${C.white}" opacity=".9"/><rect x="334" y="85" width="14" height="4" fill="${C.brand}" opacity=".6"/>
      <path d="M0 128 Q20 122 40 128 T80 128 T120 128 T160 128 T200 128 T240 128 T280 128 T320 128 T360 128 T400 128 T440 128 V150 H0Z" fill="${C.mid}" opacity=".55"/>
      <path d="M0 138 Q20 132 40 138 T80 138 T120 138 T160 138 T200 138 T240 138 T280 138 T320 138 T360 138 T400 138 T440 138 V150 H0Z" fill="${C.brand}" opacity=".35"/>`),

    power: wrap(`
      <circle cx="250" cy="34" r="14" fill="${C.white}" opacity=".8"/>
      ${hills}
      <g stroke="${C.deep}" stroke-width="2" fill="none" opacity=".7">
        <path d="M352 128 L366 40 L380 128 M356 104 H376 M359 84 H373 M362 64 H370 M356 104 L373 84 M376 104 L359 84 M359 84 L370 64 M373 84 L362 64"/>
        <path d="M346 56 H386 M350 72 H382"/>
      </g>
      <path d="M200 74 Q273 92 346 56 M200 88 Q275 104 350 72" stroke="${C.deep}" stroke-width="1.2" fill="none" opacity=".45"/>
      <path d="M386 56 Q404 62 420 58 M382 72 Q402 78 420 74" stroke="${C.deep}" stroke-width="1.2" fill="none" opacity=".45"/>
      <g transform="translate(300 52)"><path d="M-1.5 0 H1.5 L3 66 H-3Z" fill="${C.white}"/><circle r="3.5" fill="${C.white}"/>
        <g fill="${C.white}" stroke="${C.near}" stroke-width=".8"><path d="M0 0 L-3 -30 L1 -30Z"/><path d="M0 0 L27 12 L25 15Z"/><path d="M0 0 L-25 17 L-26 14Z"/></g></g>
      ${[[200, 116], [234, 116], [268, 116]].map(([x, y]) => `<path d="M${x} ${y} L${x + 30} ${y} L${x + 24} ${y + 16} L${x - 6} ${y + 16}Z" fill="${C.brand}" stroke="${C.white}" stroke-width="1.2"/><path d="M${x + 12} ${y} L${x + 7} ${y + 16} M${x - 3} ${y + 8} H${x + 27}" stroke="${C.white}" stroke-width=".8"/><rect x="${x + 10}" y="${y + 16}" width="2.5" height="8" fill="${C.deep}" opacity=".5"/>`).join("")}
      <path d="M226 26 L218 42 H226 L220 56 L236 36 H228 L234 26Z" fill="${C.brand}" opacity=".85"/>`),

    telecommunications: wrap(`
      <path d="M150 150 C220 132 300 126 420 122 V150Z" fill="${C.far}"/>
      ${[[190, 104, 22, 46], [216, 88, 18, 62], [238, 112, 24, 38], [266, 96, 20, 54], [394, 100, 26, 50], [420, 90, 20, 60]]
        .map(([x, y, w, hgt]) => `<rect x="${x}" y="${y}" width="${w}" height="${hgt}" fill="${C.near}"/>${Array.from({ length: Math.floor(hgt / 12) }, (_, r) => `<rect x="${x + 4}" y="${y + 6 + r * 12}" width="${w - 8}" height="4" fill="${C.white}" opacity=".6"/>`).join("")}`).join("")}
      <g stroke="${C.deep}" stroke-width="2" fill="none" opacity=".75">
        <path d="M320 140 L338 40 L356 140 M325 116 H351 M329 94 H347 M333 72 H343 M325 116 L347 94 M351 116 L329 94 M329 94 L343 72 M347 94 L333 72"/>
        <path d="M338 40 V22"/>
      </g>
      <rect x="326" y="52" width="6" height="14" rx="1.5" fill="${C.brand}"/><rect x="344" y="52" width="6" height="14" rx="1.5" fill="${C.brand}"/>
      <circle cx="338" cy="22" r="3.5" fill="${C.brand}"/>
      <g stroke="${C.brand}" stroke-width="2.4" fill="none" stroke-linecap="round">
        <path d="M352 12 A18 18 0 0 1 352 32" opacity=".9"/><path d="M360 6 A26 26 0 0 1 360 38" opacity=".65"/><path d="M368 0 A34 34 0 0 1 368 44" opacity=".4"/>
        <path d="M324 12 A18 18 0 0 0 324 32" opacity=".9"/><path d="M316 6 A26 26 0 0 0 316 38" opacity=".65"/><path d="M308 0 A34 34 0 0 0 308 44" opacity=".4"/>
      </g>
      <g transform="translate(260 40) rotate(-20)"><rect x="-14" y="-4" width="10" height="8" fill="${C.brand}"/><rect x="4" y="-4" width="10" height="8" fill="${C.brand}"/><rect x="-4" y="-6" width="8" height="12" rx="2" fill="${C.deep}" opacity=".7"/></g>`),
  };

  window.PM_HERO_ART = (slug) => ART[slug] || ART["road-transport-highways"];
})();
