// Telecaster 亮漆枫木指板 + 经典单缺角琴身与双拾音器联动渲染器（v5）
import { noteName } from '../core/notes.js?v=14';
import { DEFAULT_DEGREES, intervalBetween } from '../core/theory.js?v=14';
import { pcAt, STRING_COUNT } from '../core/fretboard-model.js?v=14';

const NS = 'http://www.w3.org/2000/svg';

const G = {
  width: 1580,
  strLead: 16,
  openX: 43,
  nutStart: 74,
  nutW: 10,
  ext: 14,
  bodySpan: 192, // 22 品右侧延伸出的 Tele 琴身、琴颈拾音器与斜置三鞍琴桥区域
  strBridgeX: 1548, // 琴弦真正锚定在 Tele 琴桥穿体弦孔处！
  padT: 34,
  padB: 38,
  spNut: 29,
  spEnd: 33,
  edge: 18,
  r: 11.8,
};

const INLAYS = [3, 5, 7, 9, 15, 17, 19, 21];
const DOUBLE_INLAYS = [12, 24];
const GAUGES = [2.6, 2.2, 1.8, 1.38, 1.05, 0.85];
const WOUND = [true, true, true, false, false, false];

let lastGeometry = null;
let prevSpotState = null;
let spotRaf = 0;
const stringRafs = new Map();

function geometry(fretCount, leftHanded) {
  const nutStart = G.nutStart;
  const nutEnd = nutStart + G.nutW;
  const boardEnd = G.width - G.bodySpan;
  const lastWire = boardEnd - G.ext;
  const boardLen = lastWire - nutEnd;
  const halfMax = 2.5 * G.spEnd + G.edge;
  const cy = G.padT + halfMax;
  const height = G.padT + halfMax * 2 + G.padB;

  const realNorm = (n) => (1 - Math.pow(2, -n / 12)) / (1 - Math.pow(2, -fretCount / 12));
  const wireX = (n) => (n <= 0 ? nutEnd : nutEnd + boardLen * (0.58 * realNorm(n) + 0.42 * (n / fretCount)));
  const noteX = (f) => (f === 0 ? G.openX : (wireX(f - 1) + wireX(f)) / 2);
  const spacing = (x) => {
    const t = Math.min(1, Math.max(0, (x - nutEnd) / (G.strBridgeX - nutEnd)));
    return G.spNut + (G.spEnd - G.spNut) * t;
  };
  const y = (s, x) => cy + (STRING_COUNT - 1 - s - 2.5) * spacing(x);
  const topEdge = (x) => cy - (2.5 * spacing(x) + G.edge);
  const botEdge = (x) => cy + (2.5 * spacing(x) + G.edge);
  const X = (x) => (leftHanded ? G.width - x : x);
  return { nutStart, nutEnd, boardEnd, lastWire, cy, height, wireX, noteX, spacing, y, topEdge, botEdge, X };
}

const f1 = (n) => Math.round(n * 10) / 10;

function defs(leftHanded) {
  const gx1 = leftHanded ? '1' : '0';
  const gx2 = leftHanded ? '0' : '1';
  return `
  <defs>
    <linearGradient id="maple" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#f9e6ba"/>
      <stop offset="0.5" stop-color="#f2d399"/>
      <stop offset="1" stop-color="#e5bc7a"/>
    </linearGradient>
    <linearGradient id="gloss" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#ffffff" stop-opacity="0.45"/>
      <stop offset="0.22" stop-color="#ffffff" stop-opacity="0.1"/>
      <stop offset="0.65" stop-color="#ffffff" stop-opacity="0"/>
      <stop offset="1" stop-color="#7c4a15" stop-opacity="0.14"/>
    </linearGradient>
    <linearGradient id="nut" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="#e5dcc5"/>
      <stop offset="0.5" stop-color="#fdfbf4"/>
      <stop offset="1" stop-color="#d8ceb4"/>
    </linearGradient>
    <linearGradient id="teleBodyFade" x1="${gx1}" y1="0" x2="${gx2}" y2="0">
      <stop offset="0" stop-color="#f3cf85" stop-opacity="0.26"/>
      <stop offset="0.68" stop-color="#eab95c" stop-opacity="0.22"/>
      <stop offset="1" stop-color="#eab95c" stop-opacity="0"/>
    </linearGradient>
    <linearGradient id="chromeCover" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#f8fafc"/>
      <stop offset="0.45" stop-color="#cbd5e1"/>
      <stop offset="1" stop-color="#94a3b8"/>
    </linearGradient>
    <filter id="grain" x="0" y="0" width="100%" height="100%">
      <feTurbulence type="fractalNoise" baseFrequency="0.0022 0.11" numOctaves="4" seed="14" result="n"/>
      <feColorMatrix in="n" type="matrix"
        values="0 0 0 0 0.56  0 0 0 0 0.36  0 0 0 0 0.14  0 0 0 1.4 -0.56"/>
    </filter>
    <filter id="neckShadow" x="-4%" y="-25%" width="108%" height="160%">
      <feDropShadow dx="0" dy="10" stdDeviation="10" flood-color="#3b250c" flood-opacity="0.19"/>
    </filter>
    <filter id="dotShadow" x="-50%" y="-50%" width="200%" height="200%">
      <feDropShadow dx="0" dy="1.8" stdDeviation="1.6" flood-color="#2b1704" flood-opacity="0.26"/>
    </filter>
    <filter id="pickupGlow" x="-60%" y="-30%" width="220%" height="160%">
      <feGaussianBlur stdDeviation="6" result="b"/>
      <feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge>
    </filter>
    <radialGradient id="inlay" cx="0.38" cy="0.35" r="0.7">
      <stop offset="0" stop-color="#3c3c3c"/>
      <stop offset="1" stop-color="#141414"/>
    </radialGradient>
  </defs>`;
}

/** 绘制半隐的经典 Telecaster 单缺角琴身、护板轮廓、琴颈拾音器与斜置三铜鞍琴桥 */
function renderTeleBody(g, fretCount, activeTone) {
  const { X, cy } = g;
  const joinTopFret = Math.min(fretCount - 2, Math.round(fretCount * 0.72));
  const joinBotFret = Math.min(fretCount - 1, Math.round(fretCount * 0.84));
  const xTop = g.wireX(joinTopFret);
  const xBot = g.wireX(joinBotFret);
  const yTop = g.topEdge(xTop);
  const yBot = g.botEdge(xBot);
  const rightEnd = G.width - 6;

  // 1. Telecaster 标志性上肩与下单缺角（Single Cutaway）工程轮廓
  const bodyD = [
    `M${f1(X(xTop))},${f1(yTop + 2)}`,
    `C${f1(X(xTop - 16))},${f1(yTop - 26)} ${f1(X(xTop + 48))},${f1(yTop - 32)} ${f1(X(g.boardEnd + 30))},${f1(yTop - 28)}`,
    `L${f1(X(rightEnd))},${f1(yTop - 24)}`,
    `L${f1(X(rightEnd))},${f1(yBot + 30)}`,
    `L${f1(X(g.boardEnd + 95))},${f1(yBot + 28)}`,
    // Tele 下缺角经典外翻小尖角与内凹弧度
    `C${f1(X(g.boardEnd + 55))},${f1(yBot + 26)} ${f1(X(g.boardEnd + 46))},${f1(yBot - 2)} ${f1(X(g.boardEnd + 22))},${f1(yBot + 6)}`,
    `C${f1(X(g.boardEnd - 6))},${f1(yBot + 18)} ${f1(X(xBot + 18))},${f1(yBot + 22)} ${f1(X(xBot))},${f1(yBot - 2)}`,
    'Z',
  ].join(' ');

  // 2. Tele 护板（Pickguard）优雅弧线
  const pgTop = g.topEdge(g.boardEnd) - 14;
  const pgBot = g.botEdge(g.boardEnd) + 8;
  const pgD = [
    `M${f1(X(g.boardEnd - 2))},${f1(g.topEdge(g.boardEnd) + 2)}`,
    `Q${f1(X(g.boardEnd + 8))},${f1(pgTop)} ${f1(X(g.boardEnd + 54))},${f1(pgTop - 2)}`,
    `L${f1(X(1472))},${f1(pgTop + 4)}`,
    `L${f1(X(1472))},${f1(pgBot - 8)}`,
    `Q${f1(X(g.boardEnd + 36))},${f1(pgBot + 6)} ${f1(X(g.boardEnd - 2))},${f1(g.botEdge(g.boardEnd) - 2)}`,
    'Z',
  ].join(' ');

  const neckOn = activeTone === 'neck' || activeTone === 'jazz' || activeTone === 'crunch';
  const bridgeOn = activeTone === 'twang' || activeTone === 'crunch';
  const glowColor = activeTone === 'crunch' ? '#e37400' : '#0b57d0';

  // 3. 琴颈镀铬单线圈拾音器（Neck Pickup）
  const npX = 1426;
  const npW = 22;
  const npH = 146;
  const npLeft = Math.min(X(npX - npW / 2), X(npX + npW / 2));
  const neckPickup = `
    <g class="pickup-hit${neckOn ? ' is-lit' : ''}" data-pickup="neck">
      <title>点击切换：Tele 琴颈清音拾音器</title>
      ${neckOn ? `<rect x="${f1(npLeft - 3)}" y="${f1(cy - npH / 2 - 3)}" width="${npW + 6}" height="${npH + 6}" rx="13" fill="none" stroke="${glowColor}" stroke-width="2.5" opacity="0.65" filter="url(#pickupGlow)"/>` : ''}
      <rect x="${f1(npLeft)}" y="${f1(cy - npH / 2)}" width="${npW}" height="${npH}" rx="11" fill="url(#chromeCover)" stroke="${neckOn ? glowColor : '#8c96a6'}" stroke-width="${neckOn ? 1.8 : 1.1}"/>
      <line x1="${f1(X(npX - 3))}" y1="${f1(cy - npH / 2 + 10)}" x2="${f1(X(npX - 3))}" y2="${f1(cy + npH / 2 - 10)}" stroke="#ffffff" stroke-opacity="0.7" stroke-width="1.4" stroke-linecap="round"/>
    </g>`;

  // 4. 经典烟灰缸琴桥底板（Ashtray Bridge Plate）+ 斜置琴桥单线圈 + 3 颗复古黄铜柱鞍
  const brLeft = Math.min(X(1476), X(1564));
  const brH = 166;
  // 斜置拾音器：高音弦侧靠前（左），低音弦侧靠后（右），还原真 Tele 经典倾角！
  const bpTopX = 1496;
  const bpBotX = 1514;
  const bpTopY = cy - 68;
  const bpBotY = cy + 68;
  const poles = [0, 1, 2, 3, 4, 5]
    .map((s) => {
      const t = (5 - s) / 5; // 0 = 1弦(上), 1 = 6弦(下)
      const px = bpTopX + (bpBotX - bpTopX) * t;
      const py = g.y(s, px);
      return `<circle cx="${f1(X(px))}" cy="${f1(py)}" r="3.1" fill="#cbd5e1" stroke="#475569" stroke-width="0.8"/>`;
    })
    .join('');

  // 3 颗双弦黄铜补偿琴鞍（Vintage 3-Barrel Brass Saddles）
  const saddles = [0, 1, 2]
    .map((idx) => {
      const sA = idx * 2;
      const sB = idx * 2 + 1;
      const sy = (g.y(sA, G.strBridgeX) + g.y(sB, G.strBridgeX)) / 2;
      const sx = 1541 + (idx === 1 ? -2.5 : idx === 0 ? 1.5 : 0);
      const sLeft = Math.min(X(sx - 5), X(sx + 5));
      return `<rect x="${f1(sLeft)}" y="${f1(sy - 24)}" width="10" height="48" rx="3" fill="#d9a441" stroke="#966919" stroke-width="0.9"/>`;
    })
    .join('');

  // 6 颗穿体弦孔（String Ferrules）
  const ferrules = [0, 1, 2, 3, 4, 5]
    .map((s) => `<circle cx="${f1(X(G.strBridgeX))}" cy="${f1(g.y(s, G.strBridgeX))}" r="2.3" fill="#334155"/>`)
    .join('');

  const bridgeGroup = `
    <g class="tele-bridge">
      <rect x="${f1(brLeft)}" y="${f1(cy - brH / 2)}" width="88" height="${brH}" rx="7" class="tele-bridge__plate"/>
      <g class="pickup-hit${bridgeOn ? ' is-lit' : ''}" data-pickup="twang">
        <title>点击切换：Tele 琴桥亮音拾音器（Twang）</title>
        ${bridgeOn ? `<line x1="${f1(X(bpTopX))}" y1="${f1(bpTopY)}" x2="${f1(X(bpBotX))}" y2="${f1(bpBotY)}" stroke="${glowColor}" stroke-width="25" stroke-linecap="round" opacity="0.42" filter="url(#pickupGlow)"/>` : ''}
        <line x1="${f1(X(bpTopX))}" y1="${f1(bpTopY)}" x2="${f1(X(bpBotX))}" y2="${f1(bpBotY)}" stroke="#1e293b" stroke-width="20" stroke-linecap="round"/>
        <line x1="${f1(X(bpTopX))}" y1="${f1(bpTopY)}" x2="${f1(X(bpBotX))}" y2="${f1(bpBotY)}" stroke="${bridgeOn ? glowColor : '#64748b'}" stroke-width="20" stroke-linecap="round" fill="none" opacity="0.35"/>
        ${poles}
      </g>
      ${saddles}
      ${ferrules}
    </g>`;

  return `
    <g class="tele-body-layer">
      <path d="${bodyD}" fill="url(#teleBodyFade)" class="tele-body__silhouette"/>
      <path d="${pgD}" class="tele-body__pickguard"/>
      ${neckPickup}
      ${bridgeGroup}
    </g>`;
}

/** 计算一条琴弦在静止或驻波振幅 amp 下的路径（直达 Tele 琴桥穿孔！） */
function buildStringD(g, s, pinX = g.nutEnd, amp = 0, dy = 0) {
  const { X } = g;
  const strStart = G.strLead;
  const strEnd = G.strBridgeX;
  const p0 = `${f1(X(strStart))},${f1(g.y(s, strStart) + dy)}`;
  const pNut = `${f1(X(g.nutEnd))},${f1(g.y(s, g.nutEnd) + dy)}`;
  const pEnd = `${f1(X(strEnd))},${f1(g.y(s, strEnd) + dy)}`;

  if (Math.abs(amp) < 0.06) {
    return `M${p0} L${pNut} L${pEnd}`;
  }
  const px = Math.max(g.nutEnd, Math.min(strEnd - 24, pinX));
  const pPin = `${f1(X(px))},${f1(g.y(s, px) + dy)}`;
  const midRaw = (px + strEnd) * 0.5;
  const midY = g.y(s, midRaw) + dy + amp;
  const prefix = px > g.nutEnd + 1 ? `M${p0} L${pNut} L${pPin}` : `M${p0} L${pNut}`;
  return `${prefix} Q${f1(X(midRaw))},${f1(midY)} ${pEnd}`;
}

function spotlightTargets(g, fretCount, lo, hi) {
  const a = Math.max(0, lo);
  const b = Math.min(fretCount, hi);
  const xa = a === 0 ? G.openX - 18 : g.wireX(a - 1) + 2;
  const xb = b === 0 ? G.openX + 18 : g.wireX(b) - 2;
  const dimStart = a <= 1 ? g.nutEnd : g.wireX(Math.max(0, a - 1));
  const dimEnd = g.wireX(b);
  return { xa, xb, dimStart, dimEnd };
}

function framePathFromX(g, xa, xb) {
  const clampBoard = (v) => Math.min(g.boardEnd, Math.max(g.nutStart, v));
  const topA = g.topEdge(clampBoard(xa)) - 1;
  const botA = g.botEdge(clampBoard(xa)) + 1;
  const topB = g.topEdge(clampBoard(xb)) - 1;
  const botB = g.botEdge(clampBoard(xb)) + 1;
  const p = [
    [g.X(xa), topA],
    [g.X(xb), topB],
    [g.X(xb), botB],
    [g.X(xa), botA],
  ];
  return `M${p.map(([x, yy]) => `${f1(x)},${f1(yy)}`).join(' L')} Z`;
}

export function renderFretboard(svg, view, opts) {
  const { tuning, fretCount, leftHanded, labelMode, useFlat, rootPc = null, tone = 'neck', animate = true } = opts;
  const g = geometry(fretCount, leftHanded);
  lastGeometry = { g, fretCount, leftHanded };
  const { X } = g;

  cancelAnimationFrame(spotRaf);
  stringRafs.forEach((id) => cancelAnimationFrame(id));
  stringRafs.clear();

  svg.setAttribute('viewBox', `0 0 ${G.width} ${f1(g.height)}`);
  svg.setAttribute('xmlns', NS);

  const parts = [defs(leftHanded)];

  // ---------- 0. Telecaster 单缺角琴身、护板与拾音器底座（衬在琴颈下方与右侧） ----------
  parts.push(renderTeleBody(g, fretCount, tone));

  // ---------- 1. 第 0 品（空弦列）底槽 ----------
  const openSlotLeft = Math.min(X(G.openX - 19), X(G.openX + 19));
  const openSlotTop = g.topEdge(g.nutStart) + 2;
  const openSlotH = g.botEdge(g.nutStart) - g.topEdge(g.nutStart) - 4;
  parts.push(
    `<rect class="open-slot-bg" x="${f1(openSlotLeft)}" y="${f1(openSlotTop)}" width="38" height="${f1(openSlotH)}" rx="12"/>`,
  );

  // ---------- 2. Tele 枫木指板主体 ----------
  const bx0 = g.nutStart;
  const bx1 = g.boardEnd;
  const boardPts = [
    [bx0, g.topEdge(bx0)],
    [bx1, g.topEdge(bx1)],
    [bx1, g.botEdge(bx1)],
    [bx0, g.botEdge(bx0)],
  ];
  const boardPath = `M${boardPts.map(([x, yy]) => `${f1(X(x))},${f1(yy)}`).join(' L')} Z`;

  parts.push(`<g filter="url(#neckShadow)"><path d="${boardPath}" fill="url(#maple)" stroke="#231d1a" stroke-width="2.6" stroke-linejoin="round"/></g>`);
  parts.push(`<clipPath id="boardClip"><path d="${boardPath}"/></clipPath>`);
  parts.push(`<g clip-path="url(#boardClip)">
    <rect x="0" y="0" width="${G.width}" height="${f1(g.height)}" filter="url(#grain)" opacity="0.28"/>
    <rect x="0" y="0" width="${G.width}" height="${f1(g.height)}" fill="url(#gloss)"/>
  </g>`);
  parts.push(
    `<path d="${boardPath}" fill="none" stroke="#231d1a" stroke-width="2.4" stroke-linejoin="round"/>`,
  );

  // ---------- 3. 品记 ----------
  for (let f = 1; f <= fretCount; f++) {
    const x = g.noteX(f);
    const sp = g.spacing(x);
    if (INLAYS.includes(f)) parts.push(`<circle cx="${f1(X(x))}" cy="${f1(g.cy)}" r="6.2" fill="url(#inlay)"/>`);
    if (DOUBLE_INLAYS.includes(f)) {
      parts.push(`<circle cx="${f1(X(x))}" cy="${f1(g.cy - sp)}" r="6.2" fill="url(#inlay)"/>`);
      parts.push(`<circle cx="${f1(X(x))}" cy="${f1(g.cy + sp)}" r="6.2" fill="url(#inlay)"/>`);
    }
  }

  // ---------- 4. 品丝 ----------
  for (let f = 1; f <= fretCount; f++) {
    const x = g.wireX(f);
    const t = f1(g.topEdge(x) + 0.6);
    const b = f1(g.botEdge(x) - 0.6);
    const xx = f1(X(x));
    parts.push(
      `<line x1="${xx}" y1="${t}" x2="${xx}" y2="${b}" stroke="#8a8377" stroke-width="4.2" stroke-linecap="round"/>`,
      `<line x1="${xx}" y1="${t}" x2="${xx}" y2="${b}" stroke="#d8dadd" stroke-width="2.6"/>`,
      `<line x1="${f1(X(x - 0.5))}" y1="${t}" x2="${f1(X(x - 0.5))}" y2="${b}" stroke="#ffffff" stroke-width="0.9" stroke-opacity="0.9"/>`,
    );
  }

  // ---------- 5. 骨质琴枕 ----------
  const nx0 = X(g.nutStart);
  const nx1 = X(g.nutEnd);
  parts.push(
    `<rect x="${f1(Math.min(nx0, nx1))}" y="${f1(g.topEdge(g.nutStart) - 1.5)}" width="${G.nutW}" height="${f1(g.botEdge(g.nutStart) - g.topEdge(g.nutStart) + 3)}" rx="2.5" fill="url(#nut)" stroke="#231d1a" stroke-width="2"/>`,
  );

  // ---------- 6. 把位聚光灯 ----------
  let nextSpot = null;
  if (view.spotlight) {
    const { lo, hi, color = '#0b57d0' } = view.spotlight;
    nextSpot = { ...spotlightTargets(g, fretCount, lo, hi), color, fretCount, leftHanded };
    parts.push(`<g clip-path="url(#boardClip)" class="spotlight-dim">
      <rect id="spot-dim-left" x="0" y="0" width="0" height="${f1(g.height)}" fill="#1e1912" fill-opacity="0.16"/>
      <rect id="spot-dim-right" x="0" y="0" width="0" height="${f1(g.height)}" fill="#1e1912" fill-opacity="0.16"/>
    </g>`);
    parts.push(
      `<path id="spot-frame" class="preview-box" d="${framePathFromX(g, nextSpot.xa, nextSpot.xb)}"
        fill="${color}" fill-opacity="0.03" stroke="${color}" stroke-width="2.2" stroke-opacity="0.85" stroke-linejoin="round"/>`,
    );
  }

  parts.push(`<g id="fretboard-preview"></g>`);

  // ---------- 7. 琴弦（穿过拾音器直抵黄铜三鞍琴桥！） ----------
  for (let s = 0; s < STRING_COUNT; s++) {
    const w = GAUGES[s];
    const restD = buildStringD(g, s);
    const shadowD = buildStringD(g, s, g.nutEnd, 0, 1.6);
    const woundOverlay = WOUND[s]
      ? `<path data-part="wound" d="${restD}" stroke="#5f5648" stroke-opacity="0.5" stroke-width="${w}" stroke-dasharray="0.9 1.3" fill="none"/>`
      : '';
    parts.push(
      `<g class="string-group" data-string="${s}">
        <path data-part="shadow" d="${shadowD}" stroke="#4a2a08" stroke-opacity="0.16" stroke-width="${w + 0.7}" fill="none"/>
        <path data-part="core" d="${restD}" stroke="${WOUND[s] ? '#b5ac9a' : '#cfd4da'}" stroke-width="${w}" fill="none"/>
        ${woundOverlay}
        <path data-part="shine" d="${restD}" stroke="#ffffff" stroke-opacity="0.78" stroke-width="${Math.max(0.4, w * 0.32)}" fill="none" transform="translate(0,${-w * 0.22})"/>
      </g>`,
    );
  }

  // ---------- 8. 第 0 品未激活空弦徽章 ----------
  const activeZeroStrings = new Set(
    (view.markers || []).filter((m) => m.fret === 0 && m.style !== 'context').map((m) => m.string),
  );
  const idleOpen = [];
  for (let s = 0; s < STRING_COUNT; s++) {
    if (activeZeroStrings.has(s)) continue;
    const hasCtx = (view.markers || []).some((m) => m.fret === 0 && m.string === s);
    if (hasCtx) continue;
    idleOpen.push(
      `<g class="open-idle" transform="translate(${f1(X(G.openX))},${f1(g.y(s, G.openX))})">
        <circle r="9.5"/>
        <text>${noteName(pcAt(tuning, s, 0), useFlat)}</text>
      </g>`,
    );
  }
  parts.push(`<g class="open-idle-layer">${idleOpen.join('')}</g>`);

  // ---------- 9. 可点击格子 ----------
  const markerKeys = new Set((view.markers || []).map((m) => `${m.string}-${m.fret}`));
  const cells = [];
  for (let s = 0; s < STRING_COUNT; s++) {
    for (let f = 0; f <= fretCount; f++) {
      const xa = f === 0 ? G.strLead : g.wireX(f - 1);
      const xb = f === 0 ? g.nutStart : g.wireX(f);
      const cx = g.noteX(f);
      const cyy = g.y(s, cx);
      const sp = g.spacing(cx);
      const left = Math.min(X(xa), X(xb));
      const pc = pcAt(tuning, s, f);
      const nTxt = noteName(pc, useFlat);
      const dTxt = rootPc != null ? DEFAULT_DEGREES[intervalBetween(rootPc, pc)] : nTxt;
      let ghostBody;
      if (labelMode === 'breathe') {
        ghostBody = `<circle cx="${f1(X(cx))}" cy="${f1(cyy)}" r="${G.r - 1.2}"/>
          <g transform="translate(${f1(X(cx))},${f1(cyy)})">
            <text class="breathe-note">${nTxt}</text>
            <text class="breathe-deg">${dTxt}</text>
          </g>`;
      } else {
        const hoverText = labelMode === 'degree' ? dTxt : nTxt;
        ghostBody = `<circle cx="${f1(X(cx))}" cy="${f1(cyy)}" r="${G.r - 1.2}"/><text x="${f1(X(cx))}" y="${f1(cyy)}">${hoverText}</text>`;
      }
      const ghost = !view.hideHover && !markerKeys.has(`${s}-${f}`)
        ? `<g class="cell__ghost">${ghostBody}</g>`
        : '';
      cells.push(
        `<g class="cell" data-s="${s}" data-f="${f}"><rect x="${f1(left)}" y="${f1(cyy - sp / 2)}" width="${f1(Math.abs(xb - xa))}" height="${f1(sp)}"/>${ghost}</g>`,
      );
    }
  }
  parts.push(`<g class="cells">${cells.join('')}</g>`);

  // ---------- 10. 连线 ----------
  for (const line of view.lines || []) {
    const d = line.points
      .map((p, i) => {
        const x = g.noteX(p.fret);
        return `${i ? 'L' : 'M'}${f1(X(x))},${f1(g.y(p.string, x))}`;
      })
      .join(' ');
    parts.push(
      `<path d="${d}" fill="none" stroke="${line.color}" stroke-width="${line.width ?? 5}" stroke-opacity="${line.opacity ?? 0.5}" stroke-linecap="round" stroke-linejoin="round"/>`,
    );
  }

  // ---------- 11. 音符圆点 ----------
  const sorted = [...(view.markers || [])].sort((a, b) => (a.style === 'context' ? -1 : 0) - (b.style === 'context' ? -1 : 0));
  for (const m of sorted) {
    if (m.fret < 0 || m.fret > fretCount) continue;
    const rawX = g.noteX(m.fret);
    const cx = X(rawX);
    const cyy = g.y(m.string, rawX);
    const pc = m.pc ?? pcAt(tuning, m.string, m.fret);
    const noteTxt = noteName(pc, useFlat);
    const degTxt = m.degree ?? (rootPc != null ? DEFAULT_DEGREES[intervalBetween(rootPc, pc)] : noteTxt);
    const isBreathe = m.text == null && labelMode === 'breathe';

    let text = m.text;
    if (text == null && !isBreathe) {
      if (labelMode === 'note') text = noteTxt;
      else if (labelMode === 'degree') text = degTxt;
      else text = '';
    }
    const color = m.color || '#3c4043';
    const isOpenFret = m.fret === 0;
    const style = m.style || 'solid';
    const fontFor = (str) => (str.length >= 3 ? 9.2 : str.length === 2 ? 10.8 : 12.2);
    const delayMs = Math.min(180, m.fret * 9 + (5 - m.string) * 6);
    const waveDelayMs = m.fret * 40 + (5 - m.string) * 18;
    const cls = ['marker', `marker--${style}`, isOpenFret ? 'marker--open' : '', isBreathe ? 'marker--breathe' : '', m.className].filter(Boolean).join(' ');

    const textColor = isOpenFret || style === 'outline' ? color : '#ffffff';
    const textNodes = isBreathe
      ? `<text class="breathe-note" style="font-size:${fontFor(noteTxt)}px;font-weight:700;--bw:${waveDelayMs}ms" fill="${textColor}">${noteTxt}</text>
         <text class="breathe-deg" style="font-size:${fontFor(degTxt)}px;font-weight:700;--bw:${waveDelayMs}ms" fill="${textColor}">${degTxt}</text>`
      : `<text style="font-size:${fontFor(text)}px;font-weight:700" fill="${textColor}">${text}</text>`;

    let inner;
    if (isOpenFret || style === 'outline') {
      const strokeW = m.ring ? 3.2 : 2.6;
      inner = `<circle class="marker__disc" style="--bw:${waveDelayMs}ms" r="${G.r}" fill="#fffdf7" stroke="${color}" stroke-width="${strokeW}"/>${textNodes}`;
    } else {
      inner = `<circle class="marker__disc" style="--bw:${waveDelayMs}ms" r="${G.r}" fill="${color}" stroke="#231d1a" stroke-width="1.8"/>${textNodes}`;
    }
    const ring = m.ring
      ? `<circle r="${G.r + 3}" fill="none" stroke="${m.ringColor || color}" stroke-width="1.8" stroke-opacity="0.8"/>`
      : '';

    parts.push(
      `<g class="${cls}" data-pos="${m.string}-${m.fret}" data-pc="${pc}" data-role="${m.role || ''}" style="--mc:${color}" transform="translate(${f1(cx)},${f1(cyy)})" filter="url(#dotShadow)">
        <g class="marker__inner" style="--d:${delayMs}ms">${ring}${inner}</g>
      </g>`,
    );
  }

  parts.push(`<g id="fretboard-ripples"></g>`);

  // ---------- 12. 品号 ----------
  const nums = [];
  for (let f = 0; f <= fretCount; f++) {
    const x = X(g.noteX(f));
    const strong = f === 0 || INLAYS.includes(f) || DOUBLE_INLAYS.includes(f);
    const label = f === 0 ? '0 空' : f;
    const ny = g.botEdge(Math.max(g.nutStart, g.noteX(f))) + 17;
    nums.push(`<text x="${f1(x)}" y="${f1(ny)}" class="${strong ? 'is-strong' : ''}${f === 0 ? ' is-open-num' : ''}">${label}</text>`);
  }
  parts.push(`<g class="fret-numbers">${nums.join('')}</g>`);

  svg.classList.toggle('animate-in', animate);
  svg.innerHTML = parts.join('');

  if (nextSpot) {
    applyOrAnimateSpotlight(svg, g, prevSpotState, nextSpot);
    prevSpotState = nextSpot;
  } else {
    prevSpotState = null;
  }
}

function setSpotlightDom(svg, g, cur) {
  const leftRect = svg.querySelector('#spot-dim-left');
  const rightRect = svg.querySelector('#spot-dim-right');
  const frame = svg.querySelector('#spot-frame');
  if (!leftRect || !rightRect || !frame) return;

  const { X } = g;
  const lWidth = Math.max(0, cur.dimStart - g.nutEnd);
  if (lWidth > 1) {
    const lx = Math.min(X(g.nutEnd), X(cur.dimStart));
    leftRect.setAttribute('x', f1(lx));
    leftRect.setAttribute('width', f1(lWidth));
  } else {
    leftRect.setAttribute('width', '0');
  }

  const rWidth = Math.max(0, g.boardEnd - cur.dimEnd);
  if (rWidth > 1) {
    const rx = Math.min(X(cur.dimEnd), X(g.boardEnd));
    rightRect.setAttribute('x', f1(rx));
    rightRect.setAttribute('width', f1(rWidth));
  } else {
    rightRect.setAttribute('width', '0');
  }

  frame.setAttribute('d', framePathFromX(g, cur.xa, cur.xb));
}

function applyOrAnimateSpotlight(svg, g, from, to) {
  const sameBoard = from && from.fretCount === to.fretCount && from.leftHanded === to.leftHanded;
  const moved = sameBoard && (Math.abs(from.xa - to.xa) > 1.5 || Math.abs(from.xb - to.xb) > 1.5);
  if (!moved) {
    setSpotlightDom(svg, g, to);
    return;
  }
  const start = performance.now();
  const dur = 310;
  const springEase = (t) => (t >= 1 ? 1 : 1 - Math.pow(2, -9 * t) * Math.cos(t * Math.PI * 1.45));
  const lerp = (a, b, k) => a + (b - a) * k;

  const tick = (now) => {
    const raw = Math.min(1, (now - start) / dur);
    const k = springEase(raw);
    setSpotlightDom(svg, g, {
      xa: lerp(from.xa, to.xa, k),
      xb: lerp(from.xb, to.xb, k),
      dimStart: lerp(from.dimStart, to.dimStart, k),
      dimEnd: lerp(from.dimEnd, to.dimEnd, k),
    });
    if (raw < 1) spotRaf = requestAnimationFrame(tick);
  };
  spotRaf = requestAnimationFrame(tick);
}

export function showBoxPreview(svg, range) {
  const layer = svg.querySelector('#fretboard-preview');
  if (!layer || !lastGeometry) return;
  if (!range) {
    layer.innerHTML = '';
    return;
  }
  const { g, fretCount } = lastGeometry;
  const { xa, xb } = spotlightTargets(g, fretCount, range.lo, range.hi);
  const color = range.color || '#0b57d0';
  layer.innerHTML = `<path class="preview-box" d="${framePathFromX(g, xa, xb)}"
    fill="${color}" fill-opacity="0.05" stroke="${color}" stroke-width="2" stroke-opacity="0.72"
    stroke-dasharray="6 5" stroke-linejoin="round"/>`;
}

export function setFocusHighlight(svg, predicate) {
  const markers = svg.querySelectorAll('.marker');
  if (!predicate) {
    svg.classList.remove('has-focus-pc');
    markers.forEach((m) => m.classList.remove('is-focus-match'));
    return;
  }
  svg.classList.add('has-focus-pc');
  markers.forEach((m) => {
    const match = predicate({ pc: Number(m.dataset.pc), role: m.dataset.role });
    m.classList.toggle('is-focus-match', Boolean(match));
  });
}

export function pulseMarkerNode(markerEl) {
  if (!markerEl) return;
  const inner = markerEl.querySelector('.marker__inner');
  if (!inner) return;
  inner.classList.remove('is-singing');
  void inner.getBoundingClientRect();
  inner.classList.add('is-singing');
  setTimeout(() => inner.classList.remove('is-singing'), 460);
}

export function triggerPluckEffect(svg, string, fret, color = '#0b57d0', transientLabel = '') {
  if (!lastGeometry) return;
  const { g, fretCount } = lastGeometry;

  const marker = svg.querySelector(`.marker[data-pos="${string}-${fret}"]:not(.marker--context)`);
  if (marker) {
    pulseMarkerNode(marker);
  } else if (transientLabel && fret >= 0 && fret <= fretCount) {
    // 若该品格当前未常驻点亮（如 Solo 跨把位跑动音），临时绽放一颗灵动追光音符徽章！
    const ripplesLayer = svg.querySelector('#fretboard-ripples');
    if (ripplesLayer) {
      const rawX = g.noteX(fret);
      const ghost = document.createElementNS(NS, 'g');
      ghost.setAttribute('transform', `translate(${f1(g.X(rawX))},${f1(g.y(string, rawX))})`);
      ghost.setAttribute('class', 'solo-spark');
      ghost.innerHTML = `<circle r="${G.r}" fill="${color}"/><text style="font-size:11px;font-weight:700" fill="#fff">${transientLabel}</text>`;
      ripplesLayer.appendChild(ghost);
      setTimeout(() => ghost.remove(), 620);
    }
  }

  const strGroup = svg.querySelector(`.string-group[data-string="${string}"]`);
  if (strGroup) {
    if (stringRafs.has(string)) cancelAnimationFrame(stringRafs.get(string));
    const core = strGroup.querySelector('[data-part="core"]');
    const wound = strGroup.querySelector('[data-part="wound"]');
    const shine = strGroup.querySelector('[data-part="shine"]');
    const shadow = strGroup.querySelector('[data-part="shadow"]');

    const pinX = fret <= 0 ? g.nutEnd : g.wireX(Math.min(fret, fretCount));
    const maxAmp = 4.6 - string * 0.35;
    const start = performance.now();
    const dur = 640;

    const animateStr = (now) => {
      const elapsed = (now - start) / 1000;
      if (elapsed * 1000 >= dur) {
        const rest = buildStringD(g, string);
        core?.setAttribute('d', rest);
        wound?.setAttribute('d', rest);
        shine?.setAttribute('d', rest);
        shadow?.setAttribute('d', buildStringD(g, string, g.nutEnd, 0, 1.6));
        stringRafs.delete(string);
        return;
      }
      const amp = maxAmp * Math.exp(-elapsed * 6.2) * Math.sin(elapsed * 54);
      const d = buildStringD(g, string, pinX, amp, 0);
      core?.setAttribute('d', d);
      wound?.setAttribute('d', d);
      shine?.setAttribute('d', d);
      shadow?.setAttribute('d', buildStringD(g, string, pinX, amp * 0.65, 1.6));
      stringRafs.set(string, requestAnimationFrame(animateStr));
    };
    stringRafs.set(string, requestAnimationFrame(animateStr));
  }

  const ripples = svg.querySelector('#fretboard-ripples');
  if (ripples && fret >= 0 && fret <= fretCount) {
    const rawX = g.noteX(fret);
    const cx = f1(g.X(rawX));
    const cy = f1(g.y(string, rawX));
    const circle = document.createElementNS(NS, 'circle');
    circle.setAttribute('cx', cx);
    circle.setAttribute('cy', cy);
    circle.setAttribute('r', G.r);
    circle.setAttribute('fill', 'none');
    circle.setAttribute('stroke', color);
    circle.setAttribute('class', 'ripple');
    ripples.appendChild(circle);
    setTimeout(() => circle.remove(), 560);
  }
}

export function pulseMarkersByPc(svg, pc) {
  svg.querySelectorAll(`.marker[data-pc="${pc}"]:not(.marker--context)`).forEach((m) => pulseMarkerNode(m));
}

export function hitTest(event) {
  const pickup = event.target.closest?.('[data-pickup]');
  if (pickup) return { pickup: pickup.dataset.pickup };
  const cell = event.target.closest?.('[data-s]');
  if (!cell) return null;
  return { string: Number(cell.dataset.s), fret: Number(cell.dataset.f) };
}
