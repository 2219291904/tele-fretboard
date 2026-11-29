// 自动生成的本地直开包（供直接双击 index.html 在 file:// 协议下零服务器运行）
(() => {
"use strict";
const __m = Object.create(null);
__m["state.js"] = (() => {
// 全局状态管理（v2 · 默认明亮干净 Google Surface 浅色主题）
const STORAGE_KEY = 'tele-studio-state-v3';

const DEFAULT_STATE = {
  mode: 'caged',
  theme: 'light',       // light | dark
  tone: 'neck',         // neck | twang | crunch | jazz
  root: 7,              // G
  accidental: 'auto',   // auto | sharp | flat
  labelMode: 'note',    // note | degree | none
  tuning: 'standard',
  fretCount: 22,
  leftHanded: false,
  sound: true,
  mascot: true,         // 舞台屋顶 Eric Johnson 小人彩蛋开关
  modes: {},
};

function load() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
    return { ...DEFAULT_STATE, ...saved, modes: { ...(saved.modes || {}) } };
  } catch {
    return { ...DEFAULT_STATE };
  }
}

let state = load();
const subscribers = new Set();

function save() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    /* ignore */
  }
}

const getState = () => state;

function setState(patch, meta = {}) {
  state = { ...state, ...patch };
  save();
  subscribers.forEach((fn) => fn(state, meta));
}

function getModeState(id, defaults = {}) {
  return { ...defaults, ...(state.modes[id] || {}) };
}

function setModeState(id, patch, meta = {}) {
  setState({ modes: { ...state.modes, [id]: { ...(state.modes[id] || {}), ...patch } } }, meta);
}

function resetState() {
  state = { ...DEFAULT_STATE, modes: {} };
  save();
  subscribers.forEach((fn) => fn(state, {}));
}

function subscribe(fn) {
  subscribers.add(fn);
  return () => subscribers.delete(fn);
}

return { DEFAULT_STATE: DEFAULT_STATE, getState: getState, setState: setState, getModeState: getModeState, setModeState: setModeState, resetState: resetState, subscribe: subscribe };
})();
__m["core/notes.js"] = (() => {
// 音名与音高基础工具（纯函数，无 DOM）

const mod12 = (n) => ((n % 12) + 12) % 12;

const SHARP_NAMES = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B'];
const FLAT_NAMES = ['C', 'D♭', 'D', 'E♭', 'E', 'F', 'G♭', 'G', 'A♭', 'A', 'B♭', 'B'];

const NATURAL_PCS = [0, 2, 4, 5, 7, 9, 11];

function noteName(pc, useFlat = false) {
  return (useFlat ? FLAT_NAMES : SHARP_NAMES)[mod12(pc)];
}

function isNatural(pc) {
  return NATURAL_PCS.includes(mod12(pc));
}

function midiToFreq(midi) {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

function midiToName(midi, useFlat = false) {
  return noteName(midi, useFlat) + (Math.floor(midi / 12) - 1);
}

// 习惯上使用降号的调
const FLAT_MAJOR_KEYS = new Set([5, 10, 3, 8, 1]); // F B♭ E♭ A♭ D♭
const FLAT_MINOR_KEYS = new Set([2, 7, 0, 5, 10, 3]); // Dm Gm Cm Fm B♭m E♭m

/** 根据调性判断是否倾向使用降号 */
function prefersFlat(rootPc, quality = 'major') {
  const pc = mod12(rootPc);
  return quality === 'minor' ? FLAT_MINOR_KEYS.has(pc) : FLAT_MAJOR_KEYS.has(pc);
}

/** 结合用户设置（auto / sharp / flat）决定是否用降号 */
function resolveFlat(accidental, rootPc, quality = 'major') {
  if (accidental === 'flat') return true;
  if (accidental === 'sharp') return false;
  if (rootPc == null) return false;
  return prefersFlat(rootPc, quality);
}

return { mod12: mod12, NATURAL_PCS: NATURAL_PCS, noteName: noteName, isNatural: isNatural, midiToFreq: midiToFreq, midiToName: midiToName, prefersFlat: prefersFlat, resolveFlat: resolveFlat };
})();
__m["core/fretboard-model.js"] = (() => {
// 指板模型：(弦, 品) 与音高的对应关系
// 约定：string 0 = 6 弦（最低音 E），string 5 = 1 弦（最高音 E）
const {mod12} = __m["core/notes.js"];

const STRING_COUNT = 6;

function midiAt(tuning, string, fret) {
  return tuning.midi[string] + fret;
}

function pcAt(tuning, string, fret) {
  return mod12(midiAt(tuning, string, fret));
}

/** 中文弦名：string 0 -> “6 弦” */
function stringLabel(string) {
  return `${STRING_COUNT - string} 弦`;
}

/** 遍历指板上的全部位置 */
function allPositions(tuning, fretCount) {
  const out = [];
  for (let s = 0; s < STRING_COUNT; s++) {
    for (let f = 0; f <= fretCount; f++) {
      const midi = midiAt(tuning, s, f);
      out.push({ string: s, fret: f, midi, pc: mod12(midi) });
    }
  }
  return out;
}

/** 返回音级集合（Set 或 Map 的 key 为 pc）在指板上的全部位置 */
function positionsOf(tuning, fretCount, pcs, { fretMin = 0, fretMax = fretCount } = {}) {
  const has = (pc) => (pcs instanceof Map || pcs instanceof Set ? pcs.has(pc) : pcs.includes(pc));
  return allPositions(tuning, fretCount).filter(
    (p) => p.fret >= fretMin && p.fret <= fretMax && has(p.pc),
  );
}

/** 判断调弦的相邻弦音程是否与标准调弦一致（如降半音调弦） */
function hasStandardIntervals(tuning) {
  const std = [0, 5, 10, 15, 19, 24];
  return tuning.midi.every((m, i) => m - tuning.midi[0] === std[i]);
}

return { STRING_COUNT: STRING_COUNT, midiAt: midiAt, pcAt: pcAt, stringLabel: stringLabel, allPositions: allPositions, positionsOf: positionsOf, hasStandardIntervals: hasStandardIntervals };
})();
__m["data/caged.js"] = (() => {
// CAGED 系统数据与计算
//
// 所有形状都以“C 调 / C 小调”为参照写成绝对品位（标准调弦），
// 计算其它调时整体平移即可。
//   chord  : 该形状的经典和弦按法 [弦, 品]
//   window : 每根弦上该把位覆盖的品位范围 [最低品, 最高品]，用于推导五声/音阶把位
// 弦序号：0 = 6 弦（低音 E） … 5 = 1 弦（高音 E）
const {mod12} = __m["core/notes.js"];
const {hasStandardIntervals} = __m["core/fretboard-model.js"];

const SHAPE_ORDER = ['C', 'A', 'G', 'E', 'D'];

const win = (lo, hi, overrides = {}) =>
  [0, 1, 2, 3, 4, 5].map((s) => overrides[s] ?? [lo, hi]);

// 大调形状（以 C 大调为参照）
const MAJOR_SHAPES = {
  C: { chord: [[1, 3], [2, 2], [3, 0], [4, 1], [5, 0]], window: win(0, 3), roots: '5 弦（无名指）与 2 弦' },
  A: { chord: [[1, 3], [2, 5], [3, 5], [4, 5], [5, 3]], window: win(2, 5, { 4: [3, 6] }), roots: '5 弦与 3 弦' },
  G: { chord: [[0, 8], [1, 7], [2, 5], [3, 5], [4, 5], [5, 8]], window: win(4, 8), roots: '6 弦、3 弦与 1 弦' },
  E: { chord: [[0, 8], [1, 10], [2, 10], [3, 9], [4, 8], [5, 8]], window: win(7, 10), roots: '6 弦、4 弦与 1 弦' },
  D: { chord: [[2, 10], [3, 12], [4, 13], [5, 12]], window: win(9, 13), roots: '4 弦与 2 弦' },
};

// 小调形状（以 C 小调为参照）
// 小调把位与其关系大调的把位完全重合：Cm↔D、Am↔C、Gm↔A、Em↔G、Dm↔E
const MINOR_SHAPES = {
  C: { chord: [[1, 3], [2, 1], [3, 0], [4, 1], [5, 3]], window: win(0, 4), roots: '5 弦与 2 弦' },
  A: { chord: [[1, 3], [2, 5], [3, 5], [4, 4], [5, 3]], window: win(3, 6), roots: '5 弦与 3 弦' },
  G: { chord: [[0, 8], [1, 6], [2, 5], [3, 5], [4, 8], [5, 8]], window: win(5, 8, { 4: [6, 9] }), roots: '6 弦、3 弦与 1 弦' },
  E: { chord: [[0, 8], [1, 10], [2, 10], [3, 8], [4, 8], [5, 8]], window: win(7, 11), roots: '6 弦、4 弦与 1 弦' },
  D: { chord: [[2, 10], [3, 12], [4, 13], [5, 11]], window: win(10, 13), roots: '4 弦与 2 弦' },
};

const CAGED_SETS = {
  major: {
    chord: { intervals: [0, 4, 7], degrees: ['1', '3', '5'] },
    pentatonic: { intervals: [0, 2, 4, 7, 9] },
    scale: { intervals: [0, 2, 4, 5, 7, 9, 11], name: '大调音阶' },
  },
  minor: {
    chord: { intervals: [0, 3, 7], degrees: ['1', '♭3', '5'] },
    pentatonic: { intervals: [0, 3, 5, 7, 10] },
    scale: { intervals: [0, 2, 3, 5, 7, 8, 10], name: '自然小调音阶' },
  },
};

const shapeLabel = (shape, quality) => (quality === 'minor' ? `${shape}m 形` : `${shape} 形`);

/**
 * 计算某个调下指板范围内所有 CAGED 形状实例
 * @returns {Array<{shape, offset, window:[[lo,hi]...], chord:[[s,f]...], lo, hi}>}
 */
function cagedInstances(rootPc, quality, tuning, fretCount) {
  if (!hasStandardIntervals(tuning)) return [];
  const shapes = quality === 'minor' ? MINOR_SHAPES : MAJOR_SHAPES;
  // 对于降半音等“同结构”调弦，按 6 弦空弦相对 E 的偏移整体平移
  const tuningShift = mod12(tuning.midi[0] - 40);
  const base = mod12(rootPc - tuningShift);
  const out = [];
  for (const shape of SHAPE_ORDER) {
    const def = shapes[shape];
    const lo = Math.min(...def.window.map((w) => w[0]));
    const hi = Math.max(...def.window.map((w) => w[1]));
    for (const off of [base - 12, base, base + 12, base + 24]) {
      if (lo + off < -1) continue; // 太靠近琴枕之外，丢弃
      if (lo + off > fretCount - 1) continue;
      if (hi + off < 0) continue;
      out.push({
        shape,
        offset: off,
        lo: lo + off,
        hi: hi + off,
        window: def.window.map(([a, b]) => [a + off, b + off]),
        chord: def.chord.map(([s, f]) => [s, f + off]),
      });
    }
  }
  return out.sort((a, b) => a.lo - b.lo);
}

return { SHAPE_ORDER: SHAPE_ORDER, MAJOR_SHAPES: MAJOR_SHAPES, MINOR_SHAPES: MINOR_SHAPES, CAGED_SETS: CAGED_SETS, shapeLabel: shapeLabel, cagedInstances: cagedInstances };
})();
__m["core/theory.js"] = (() => {
// 乐理计算：音程、音级、角色（纯函数）
const {mod12} = __m["core/notes.js"];

const DEFAULT_DEGREES = ['1', '♭2', '2', '♭3', '3', '4', '♭5', '5', '♭6', '6', '♭7', '7'];

const INTERVAL_NAMES = [
  '纯一度 / 八度', '小二度', '大二度', '小三度', '大三度', '纯四度',
  '三全音', '纯五度', '小六度', '大六度', '小七度', '大七度',
];

/**
 * 根据根音、音程（半音数）与可选的音级标签，构建 pc -> { semi, degree, role } 映射
 */
function buildPitchMap(rootPc, intervals, degrees) {
  const map = new Map();
  intervals.forEach((semi, i) => {
    const pc = mod12(rootPc + semi);
    if (map.has(pc)) return;
    const degree = degrees?.[i] ?? DEFAULT_DEGREES[mod12(semi)];
    map.set(pc, { semi: mod12(semi), degree, role: roleOfDegree(degree) });
  });
  return map;
}

/** 由音级标签推断其在和声中的角色，用于配色 */
function roleOfDegree(degree) {
  const n = parseInt(String(degree).replace(/[^0-9]/g, ''), 10);
  if (n === 1 || n === 8) return 'root';
  if (n === 3) return 'third';
  if (n === 5) return 'fifth';
  if (n === 7) return 'seventh';
  if (n === 9 || n === 11 || n === 13) return 'tension';
  return 'other';
}

/** 两音之间的音程（0–11） */
function intervalBetween(fromPc, toPc) {
  return mod12(toPc - fromPc);
}

/** 音阶的全/半音结构描述，例如 “全 全 半 全 全 全 半” */
function stepFormula(intervals) {
  const sorted = [...new Set(intervals.map(mod12))].sort((a, b) => a - b);
  const steps = [];
  for (let i = 0; i < sorted.length; i++) {
    const next = i === sorted.length - 1 ? sorted[0] + 12 : sorted[i + 1];
    steps.push(next - sorted[i]);
  }
  const word = { 1: '半', 2: '全', 3: '全半', 4: '两全' };
  return steps.map((s) => word[s] ?? `${s}`).join(' ');
}

return { DEFAULT_DEGREES: DEFAULT_DEGREES, INTERVAL_NAMES: INTERVAL_NAMES, buildPitchMap: buildPitchMap, roleOfDegree: roleOfDegree, intervalBetween: intervalBetween, stepFormula: stepFormula };
})();
__m["ui/palette.js"] = (() => {
// 手绘独立游戏墨水色盘（Isaac / Mewgenics 温暖复古手账质感）
const ROLE_COLORS = {
  root: '#c8332b',    // 以撒红心朱砂 —— 根音锚点
  third: '#2f669e',   // 手账钢笔蓝 —— 三音
  fifth: '#3d7d47',   // 苔藓墨绿 —— 五音
  seventh: '#7c4299', // 紫水晶墨水 —— 七音
  tension: '#cc6b19', // 焦糖琥珀 —— 延伸音
  other: '#362d29',   // 炭笔浓黑 —— 其它音阶音
};

const ROLE_LABELS = {
  root: '根音 1',
  third: '三音',
  fifth: '五音',
  seventh: '七音',
  tension: '延伸音',
  other: '音阶音',
};

const SHAPE_COLORS = {
  C: '#c8332b',
  A: '#cc6b19',
  G: '#3d7d47',
  E: '#2f669e',
  D: '#7c4299',
};

const NOTE_COLORS = [
  '#c8332b', '#ad2b59', '#cc6b19', '#a66d14', '#8f7514', '#527d2c',
  '#3d7d47', '#1f7378', '#2f669e', '#3c4a99', '#703591', '#99265c',
];

function roleLegend(roles) {
  return roles.map((r) => ({ color: ROLE_COLORS[r], label: ROLE_LABELS[r], role: r }));
}

return { ROLE_COLORS: ROLE_COLORS, ROLE_LABELS: ROLE_LABELS, SHAPE_COLORS: SHAPE_COLORS, NOTE_COLORS: NOTE_COLORS, roleLegend: roleLegend };
})();
__m["ui/controls.js"] = (() => {
// 轻量灵动 UI 控件库（Floating Dock 版 · 支持 FLIP 滑块、按需选调浮层与微型音符互动条）
const {NATURAL_PCS, noteName, prefersFlat} = __m["core/notes.js"];

const pillMemory = new Map();
let pinnedPopId = null;

function pinPopover(id) {
  pinnedPopId = id;
}

function restorePinnedPopover() {
  if (!pinnedPopId) return;
  const target = document.querySelector(`details[data-pop-id="${pinnedPopId}"]`);
  if (target) target.setAttribute('open', '');
  pinnedPopId = null;
}

function capturePillPositions() {
  document.querySelectorAll('[data-pill-key]').forEach((box) => {
    const active = box.querySelector('.is-active');
    if (!active) return;
    pillMemory.set(box.dataset.pillKey, {
      left: active.offsetLeft,
      top: active.offsetTop,
      width: active.offsetWidth,
      height: active.offsetHeight,
    });
  });
}

function animatePillGliders() {
  document.querySelectorAll('[data-pill-key]').forEach((box) => {
    const glider = box.querySelector('.pills__glider');
    const active = box.querySelector('.is-active');
    if (!glider || !active) return;

    const target = {
      left: active.offsetLeft,
      top: active.offsetTop,
      width: active.offsetWidth,
      height: active.offsetHeight,
    };
    const prev = pillMemory.get(box.dataset.pillKey);
    const apply = (r) => {
      glider.style.width = `${r.width}px`;
      glider.style.height = `${r.height}px`;
      glider.style.transform = `translate(${r.left}px, ${r.top}px)`;
    };

    if (prev && prev.width > 0 && (prev.left !== target.left || prev.top !== target.top || prev.width !== target.width)) {
      glider.style.transition = 'none';
      apply(prev);
      void glider.offsetWidth;
      glider.style.transition = '';
      apply(target);
    } else {
      glider.style.transition = 'none';
      apply(target);
    }
    pillMemory.set(box.dataset.pillKey, target);
  });
}

function pulseToneCard(pc) {
  document.querySelectorAll(`.tone-card[data-tone-pc="${pc}"]`).forEach((card) => {
    card.classList.remove('is-singing');
    void card.offsetWidth;
    card.classList.add('is-singing');
    setTimeout(() => card.classList.remove('is-singing'), 420);
  });
}

function el(tag, attrs = {}, ...children) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v == null || v === false) continue;
    if (k === 'class') node.className = v;
    else if (k === 'style' && typeof v === 'object') {
      for (const [sk, sv] of Object.entries(v)) {
        if (sv == null) continue;
        if (sk.startsWith('--')) node.style.setProperty(sk, sv);
        else node.style[sk] = sv;
      }
    } else if (k.startsWith('on') && typeof v === 'function') {
      node.addEventListener(k.slice(2), v);
    } else if (k === 'html') {
      node.innerHTML = v;
    } else {
      node.setAttribute(k, v === true ? '' : v);
    }
  }
  for (const c of children.flat()) {
    if (c == null || c === false) continue;
    node.append(c instanceof Node ? c : document.createTextNode(String(c)));
  }
  return node;
}

function group(label, control) {
  return el('div', { class: 'group' }, el('span', { class: 'group__label' }, label), control);
}

function dockSep() {
  return el('span', { class: 'dock-sep', 'aria-hidden': 'true' });
}

/** 悬浮坞选调胶囊（平时只占一个按钮，点开浮出 12 音 + 可选大小调面板，选好根音自动收起） */
function keyPopover({ ctx, label, quality, onQualityChange }) {
  const { state, setGlobal } = ctx;
  const q = quality || ctx.quality || 'major';

  return el(
    'details',
    { class: 'pop-menu', 'data-pop-id': 'dock-key' },
    el(
      'summary',
      { class: 'key-trigger', title: '点击切换根音/调性（也可直接按键盘 ← → 键）' },
      el('span', { class: 'key-trigger__dot' }),
      el('span', {}, label || ctx.name(state.root)),
      el('span', { class: 'key-trigger__caret' }, '▴'),
    ),
    el(
      'div',
      { class: 'popover popover--up' },
      onQualityChange &&
        group(
          '调性色彩',
          pills({
            id: 'key-pop-quality',
            value: q,
            options: [
              { value: 'major', label: '大调 Major' },
              { value: 'minor', label: '小调 Minor' },
            ],
            onChange: (v) => {
              pinPopover('dock-key');
              onQualityChange(v);
            },
          }),
        ),
      group(
        '选择根音（点选后自动收起 · 键盘 ← → 可秒切）',
        el(
          'div',
          { class: 'key-grid' },
          Array.from({ length: 12 }, (_, pc) => {
            const flat = state.accidental === 'auto' ? prefersFlat(pc, q) : state.accidental === 'flat';
            const isAcc = !NATURAL_PCS.includes(pc);
            return el(
              'button',
              {
                type: 'button',
                class: `key-btn${isAcc ? ' is-accidental' : ''}${state.root === pc ? ' is-active' : ''}`,
                onclick: () => setGlobal({ root: pc }),
              },
              noteName(pc, flat),
            );
          }),
        ),
      ),
    ),
  );
}

/** 带弹簧滑动白底块的单选胶囊选择器 */
function pills({ value, options, onChange, id }) {
  const key = id || `pills:${options.map((o) => o.value).join('|')}`;
  return el(
    'div',
    { class: 'pills pills--gliding', 'data-pill-key': key, role: 'radiogroup' },
    el('span', { class: 'pills__glider', 'aria-hidden': 'true' }),
    options.map((o) =>
      el(
        'button',
        {
          type: 'button',
          class: `pill-btn${String(o.value) === String(value) ? ' is-active' : ''}`,
          onclick: () => onChange(o.value),
        },
        o.label,
      ),
    ),
  );
}

function multiPills({ values, options, onChange }) {
  const set = new Set(values);
  return el(
    'div',
    { class: 'pills' },
    options.map((o) =>
      el(
        'button',
        {
          type: 'button',
          class: `pill-btn${set.has(o.value) ? ' is-active' : ''}`,
          onclick: () => {
            const next = new Set(set);
            next.has(o.value) ? next.delete(o.value) : next.add(o.value);
            onChange(options.map((x) => x.value).filter((v) => next.has(v)));
          },
        },
        o.label,
      ),
    ),
  );
}

function select({ value, options, onChange }) {
  const s = el('select', { class: 'select', onchange: (e) => onChange(parseVal(e.target.value)) });
  const groups = new Map();
  for (const o of options) {
    const opt = el('option', { value: o.value }, o.label);
    if (String(o.value) === String(value)) opt.selected = true;
    if (o.group) {
      if (!groups.has(o.group)) {
        const g = el('optgroup', { label: o.group });
        groups.set(o.group, g);
        s.append(g);
      }
      groups.get(o.group).append(opt);
    } else {
      s.append(opt);
    }
  }
  return s;
}

function btn(label, onClick, variant = '') {
  return el('button', { type: 'button', class: `btn${variant ? ` btn--${variant}` : ''}`, onclick: onClick }, label);
}

function fretRange({ min, max, fretCount, onChange }) {
  const opts = Array.from({ length: fretCount + 1 }, (_, i) => ({ value: i, label: i === 0 ? '0空' : `${i}品` }));
  return el(
    'div',
    { class: 'range-inline' },
    select({ value: min, options: opts, onChange: (v) => onChange({ min: Math.min(v, max), max }) }),
    el('span', { style: { color: 'var(--ink-3)', fontSize: '12px' } }, '–'),
    select({ value: max, options: opts, onChange: (v) => onChange({ min, max: Math.max(v, min) }) }),
  );
}

/** 画布左下角微型组成音互动条（悬停点亮指板同音，点击试听，拨弦时同步弹起） */
function miniToneStrip(pitchMap, ctx) {
  return [...pitchMap.entries()].map(([pc, info]) =>
    el(
      'button',
      {
        type: 'button',
        class: 'tone-card',
        'data-tone-pc': pc,
        style: { '--c': ctx.roleColor(info.role) },
        onmouseenter: () => ctx.focus((m) => m.pc === pc),
        onmouseleave: () => ctx.focus(null),
        onclick: () => ctx.previewPc(pc, `${ctx.name(pc)} · ${info.degree}`),
      },
      el('span', { class: 'tone-card__note' }, ctx.name(pc)),
      el('span', { class: 'tone-card__deg' }, info.degree),
    ),
  );
}

function parseVal(v) {
  if (v === 'true') return true;
  if (v === 'false') return false;
  return v !== '' && !Number.isNaN(Number(v)) ? Number(v) : v;
}

return { pinPopover: pinPopover, restorePinnedPopover: restorePinnedPopover, capturePillPositions: capturePillPositions, animatePillGliders: animatePillGliders, pulseToneCard: pulseToneCard, el: el, group: group, dockSep: dockSep, keyPopover: keyPopover, pills: pills, multiPills: multiPills, select: select, btn: btn, fretRange: fretRange, miniToneStrip: miniToneStrip };
})();
__m["modes/caged-mode.js"] = (() => {
// 工作区 1 · CAGED 把位（极简 5 步轻轨 + 纯净聚光灯指板 + 底部三段式悬浮胶囊坞）
const {cagedInstances, CAGED_SETS, shapeLabel} = __m["data/caged.js"];
const {buildPitchMap} = __m["core/theory.js"];
const {pcAt, positionsOf, hasStandardIntervals, midiAt} = __m["core/fretboard-model.js"];
const {ROLE_COLORS, SHAPE_COLORS} = __m["ui/palette.js"];
const {el, keyPopover, pills, btn, dockSep, miniToneStrip} = __m["ui/controls.js"];

const LAYERS = [
  { value: 'pentatonic', label: '五声' },
  { value: 'scale', label: '七声' },
  { value: 'chord', label: '和弦' },
  { value: 'arpeggio', label: '琶音' },
];

function layerSet(quality, layer) {
  const sets = CAGED_SETS[quality];
  return layer === 'chord' || layer === 'arpeggio' ? sets.chord : sets[layer];
}

function instanceNotes(inst, layer, pitchMap, tuning, fretCount) {
  const out = [];
  if (layer === 'chord') {
    for (const [s, f] of inst.chord) if (f >= 0 && f <= fretCount) out.push({ string: s, fret: f });
  } else {
    inst.window.forEach(([lo, hi], s) => {
      for (let f = Math.max(0, lo); f <= Math.min(fretCount, hi); f++) {
        if (pitchMap.has(pcAt(tuning, s, f))) out.push({ string: s, fret: f });
      }
    });
  }
  return out;
}

/** 提取本调从低把位往高把位依次排列的 5 个不重复核心 CAGED 把位（干干净净不冗余） */
function fiveCorePositions(root, quality, tuning, fretCount) {
  const all = cagedInstances(root, quality, tuning, fretCount).filter((i) => i.lo >= -1 && i.hi <= fretCount);
  const seen = new Set();
  const five = [];
  for (const inst of all) {
    if (seen.has(inst.shape)) continue;
    seen.add(inst.shape);
    five.push(inst);
    if (five.length === 5) break;
  }
  return five;
}

const __default = {
  id: 'caged',
  name: 'CAGED',
  usesRoot: true,
  defaults: {
    quality: 'major',
    posIdx: 0,
    overview: false,
    layer: 'pentatonic',
    neighbors: false, // 默认关闭半透明邻近杂点，让枫木指板极度通透清爽！
  },
  quality: (ctx) => ctx.ms.quality,

  renderRail(slot, ctx) {
    const { ms, setMode, root, tuning, fretCount } = ctx;
    if (!hasStandardIntervals(tuning)) {
      slot.append(el('span', { style: { color: 'var(--ink-3)', fontSize: '13px' } }, '请切换回标准或降半音调弦以使用 CAGED'));
      return;
    }

    const five = fiveCorePositions(root, ms.quality, tuning, fretCount);
    const activeIdx = Math.min(ms.posIdx, Math.max(0, five.length - 1));

    const track = el(
      'div',
      { class: 'caged-track', role: 'tablist', 'aria-label': 'CAGED 五把位' },
      five.map((inst, idx) => {
        const isCurrent = !ms.overview && idx === activeIdx;
        const c = SHAPE_COLORS[inst.shape];
        const lo = Math.max(0, inst.lo);
        const hi = Math.min(fretCount, inst.hi);
        const text = ms.quality === 'minor' ? `${inst.shape}m` : inst.shape;
        return el(
          'button',
          {
            type: 'button',
            class: `caged-step${isCurrent ? ' is-active' : ''}`,
            style: { '--chip': c },
            title: `${shapeLabel(inst.shape, ms.quality)}（${lo}–${hi}品）`,
            onmouseenter: () => {
              if (!isCurrent) ctx.previewBox({ lo, hi, color: c });
            },
            onmouseleave: () => ctx.previewBox(null),
            onclick: () => {
              ctx.previewBox(null);
              setMode({ posIdx: idx, overview: false });
            },
          },
          el('span', { class: 'caged-step__dot' }),
          el('span', {}, text),
        );
      }),
    );

    const rightControls = el(
      'div',
      { class: 'rail-right' },
      !ms.overview &&
        el(
          'button',
          {
            type: 'button',
            class: `ghost-chip${ms.neighbors ? ' is-on' : ''}`,
            onclick: () => setMode({ neighbors: !ms.neighbors }, { animate: false }),
          },
          '邻近音',
        ),
      el(
        'button',
        {
          type: 'button',
          class: `ghost-chip${ms.overview ? ' is-on' : ''}`,
          onclick: () => setMode({ overview: !ms.overview }),
        },
        '全指板',
      ),
    );

    slot.append(track, rightControls);
  },

  renderToneStrip(strip, ctx) {
    const { ms, root, tuning } = ctx;
    if (!hasStandardIntervals(tuning)) return;
    const set = layerSet(ms.quality, ms.layer);
    const pm = buildPitchMap(root, set.intervals, set.degrees);
    strip.append(...miniToneStrip(pm, ctx));
  },

  renderDock(dock, ctx) {
    const { ms, setMode, root, tuning, fretCount, name } = ctx;
    const keyLabel = `${name(root)} ${ms.quality === 'minor' ? '小调' : '大调'}`;

    const five = fiveCorePositions(root, ms.quality, tuning, fretCount);
    const activeIdx = Math.min(ms.posIdx, Math.max(0, five.length - 1));
    const current = five[activeIdx];
    const set = layerSet(ms.quality, ms.layer);
    const pm = buildPitchMap(root, set.intervals, set.degrees);

    dock.append(
      keyPopover({
        ctx,
        label: keyLabel,
        quality: ms.quality,
        onQualityChange: (q) => setMode({ quality: q }),
      }),
      dockSep(),
      pills({
        id: 'caged-layer',
        value: ms.layer,
        options: LAYERS,
        onChange: (v) => setMode({ layer: v }),
      }),
    );

    if (current) {
      dock.append(
        dockSep(),
        btn('▶ 扫弦', () => {
          const notes = current.chord.filter(([, f]) => f >= 0 && f <= fretCount);
          ctx.strumPositions(notes.map(([s, f]) => ({ string: s, fret: f })));
        }, 'tonal'),
        btn('♪ 试听', () => {
          const ps = instanceNotes(current, ms.layer === 'chord' ? 'arpeggio' : ms.layer, pm, tuning, fretCount);
          const sorted = [...ps].sort((a, b) => midiAt(tuning, a.string, a.fret) - midiAt(tuning, b.string, b.fret));
          const seen = new Set();
          const uniq = sorted.filter((p) => {
            const m = midiAt(tuning, p.string, p.fret);
            if (seen.has(m)) return false;
            seen.add(m);
            return true;
          });
          ctx.playPositions(uniq, 0.2);
        }),
      );
    }
  },

  getView(ctx) {
    const { ms, root, tuning, fretCount } = ctx;
    if (!hasStandardIntervals(tuning)) return { markers: [] };

    const set = layerSet(ms.quality, ms.layer);
    const pm = buildPitchMap(root, set.intervals, set.degrees);
    const five = fiveCorePositions(root, ms.quality, tuning, fretCount);
    const activeIdx = Math.min(ms.posIdx, Math.max(0, five.length - 1));
    const current = five[activeIdx];

    const markers = new Map();
    let spotlight = null;

    if (ms.overview || !current) {
      for (const p of positionsOf(tuning, fretCount, pm)) {
        const info = pm.get(p.pc);
        markers.set(`${p.string}-${p.fret}`, {
          ...p,
          degree: info.degree,
          role: info.role,
          color: ROLE_COLORS[info.role],
          ring: info.role === 'root',
        });
      }
    } else {
      spotlight = {
        lo: Math.max(0, current.lo),
        hi: Math.min(fretCount, current.hi),
        color: SHAPE_COLORS[current.shape],
      };

      for (const p of instanceNotes(current, ms.layer, pm, tuning, fretCount)) {
        const pc = pcAt(tuning, p.string, p.fret);
        const info = pm.get(pc);
        markers.set(`${p.string}-${p.fret}`, {
          ...p,
          pc,
          degree: info.degree,
          role: info.role,
          color: ROLE_COLORS[info.role],
          ring: info.role === 'root',
        });
      }

      if (ms.neighbors) {
        const ctxSet = ms.layer === 'chord' ? layerSet(ms.quality, 'arpeggio') : set;
        const ctxMap = buildPitchMap(root, ctxSet.intervals, ctxSet.degrees);
        for (const p of positionsOf(tuning, fretCount, ctxMap)) {
          const key = `${p.string}-${p.fret}`;
          if (markers.has(key)) continue;
          const info = ctxMap.get(p.pc);
          markers.set(key, {
            ...p,
            degree: info.degree,
            role: info.role,
            color: ROLE_COLORS[info.role],
            style: 'context',
          });
        }
      }
    }

    return { markers: [...markers.values()], spotlight };
  },
};

return { default: __default };
})();
__m["data/scales.js"] = (() => {
// 音阶数据：intervals 为相对根音的半音数；degrees 可选，未给出时使用默认音级名
const SCALES = [
  // 基础
  { id: 'major', name: '大调（伊奥尼亚）', group: '基础', intervals: [0, 2, 4, 5, 7, 9, 11] },
  { id: 'minor', name: '自然小调（爱奥利亚）', group: '基础', intervals: [0, 2, 3, 5, 7, 8, 10] },
  { id: 'majPent', name: '大调五声', group: '五声 / 布鲁斯', intervals: [0, 2, 4, 7, 9] },
  { id: 'minPent', name: '小调五声', group: '五声 / 布鲁斯', intervals: [0, 3, 5, 7, 10] },
  { id: 'blues', name: '小调布鲁斯', group: '五声 / 布鲁斯', intervals: [0, 3, 5, 6, 7, 10] },
  { id: 'majBlues', name: '大调布鲁斯', group: '五声 / 布鲁斯', intervals: [0, 2, 3, 4, 7, 9] },
  // 教会调式
  { id: 'dorian', name: '多利亚', group: '调式', intervals: [0, 2, 3, 5, 7, 9, 10] },
  { id: 'phrygian', name: '弗里几亚', group: '调式', intervals: [0, 1, 3, 5, 7, 8, 10] },
  { id: 'lydian', name: '利底亚', group: '调式', intervals: [0, 2, 4, 6, 7, 9, 11], degrees: ['1', '2', '3', '♯4', '5', '6', '7'] },
  { id: 'mixolydian', name: '混合利底亚', group: '调式', intervals: [0, 2, 4, 5, 7, 9, 10] },
  { id: 'locrian', name: '洛克利亚', group: '调式', intervals: [0, 1, 3, 5, 6, 8, 10] },
  // 小调变体
  { id: 'harmonicMinor', name: '和声小调', group: '小调变体', intervals: [0, 2, 3, 5, 7, 8, 11] },
  { id: 'melodicMinor', name: '旋律小调', group: '小调变体', intervals: [0, 2, 3, 5, 7, 9, 11] },
  { id: 'phrygianDominant', name: '弗里几亚属音阶', group: '小调变体', intervals: [0, 1, 4, 5, 7, 8, 10] },
  // 对称音阶
  { id: 'wholeTone', name: '全音音阶', group: '对称音阶', intervals: [0, 2, 4, 6, 8, 10], degrees: ['1', '2', '3', '♯4', '♯5', '♭7'] },
  { id: 'dimHW', name: '减音阶（半全）', group: '对称音阶', intervals: [0, 1, 3, 4, 6, 7, 9, 10], degrees: ['1', '♭2', '♯2', '3', '♯4', '5', '6', '♭7'] },
  { id: 'dimWH', name: '减音阶（全半）', group: '对称音阶', intervals: [0, 2, 3, 5, 6, 8, 9, 11], degrees: ['1', '2', '♭3', '4', '♭5', '♭6', '6', '7'] },
  { id: 'chromatic', name: '半音阶', group: '对称音阶', intervals: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11] },
];

const getScale = (id) => SCALES.find((s) => s.id === id) ?? SCALES[0];

/** 是否为小调色彩（含小三度而不含大三度） */
const isMinorish = (intervals) => intervals.includes(3) && !intervals.includes(4);

return { SCALES: SCALES, getScale: getScale, isMinorish: isMinorish };
})();
__m["data/chords.js"] = (() => {
// 和弦数据：intervals 为真实半音数（9 度 = 14），degrees 为对应音级标签
const CHORDS = [
  // 三和弦
  { id: 'maj', symbol: '', name: '大三和弦', group: '三和弦', intervals: [0, 4, 7], degrees: ['1', '3', '5'] },
  { id: 'min', symbol: 'm', name: '小三和弦', group: '三和弦', intervals: [0, 3, 7], degrees: ['1', '♭3', '5'] },
  { id: 'dim', symbol: '°', name: '减三和弦', group: '三和弦', intervals: [0, 3, 6], degrees: ['1', '♭3', '♭5'] },
  { id: 'aug', symbol: '+', name: '增三和弦', group: '三和弦', intervals: [0, 4, 8], degrees: ['1', '3', '♯5'] },
  { id: 'sus2', symbol: 'sus2', name: '挂二和弦', group: '三和弦', intervals: [0, 2, 7], degrees: ['1', '2', '5'] },
  { id: 'sus4', symbol: 'sus4', name: '挂四和弦', group: '三和弦', intervals: [0, 5, 7], degrees: ['1', '4', '5'] },
  { id: 'five', symbol: '5', name: '强力和弦', group: '三和弦', intervals: [0, 7], degrees: ['1', '5'] },
  // 七和弦
  { id: 'maj7', symbol: 'maj7', name: '大七和弦', group: '七和弦', intervals: [0, 4, 7, 11], degrees: ['1', '3', '5', '7'] },
  { id: 'dom7', symbol: '7', name: '属七和弦', group: '七和弦', intervals: [0, 4, 7, 10], degrees: ['1', '3', '5', '♭7'] },
  { id: 'm7', symbol: 'm7', name: '小七和弦', group: '七和弦', intervals: [0, 3, 7, 10], degrees: ['1', '♭3', '5', '♭7'] },
  { id: 'm7b5', symbol: 'm7♭5', name: '半减七和弦', group: '七和弦', intervals: [0, 3, 6, 10], degrees: ['1', '♭3', '♭5', '♭7'] },
  { id: 'dim7', symbol: '°7', name: '减七和弦', group: '七和弦', intervals: [0, 3, 6, 9], degrees: ['1', '♭3', '♭5', '𝄫7'] },
  { id: 'mMaj7', symbol: 'm(maj7)', name: '小大七和弦', group: '七和弦', intervals: [0, 3, 7, 11], degrees: ['1', '♭3', '5', '7'] },
  { id: 'dom7sus4', symbol: '7sus4', name: '属七挂四', group: '七和弦', intervals: [0, 5, 7, 10], degrees: ['1', '4', '5', '♭7'] },
  // 六和弦与延伸
  { id: 'six', symbol: '6', name: '大六和弦', group: '六和弦 / 延伸', intervals: [0, 4, 7, 9], degrees: ['1', '3', '5', '6'] },
  { id: 'm6', symbol: 'm6', name: '小六和弦', group: '六和弦 / 延伸', intervals: [0, 3, 7, 9], degrees: ['1', '♭3', '5', '6'] },
  { id: 'add9', symbol: 'add9', name: '加九和弦', group: '六和弦 / 延伸', intervals: [0, 4, 7, 14], degrees: ['1', '3', '5', '9'] },
  { id: 'dom9', symbol: '9', name: '属九和弦', group: '六和弦 / 延伸', intervals: [0, 4, 7, 10, 14], degrees: ['1', '3', '5', '♭7', '9'] },
  { id: 'maj9', symbol: 'maj9', name: '大九和弦', group: '六和弦 / 延伸', intervals: [0, 4, 7, 11, 14], degrees: ['1', '3', '5', '7', '9'] },
  { id: 'm9', symbol: 'm9', name: '小九和弦', group: '六和弦 / 延伸', intervals: [0, 3, 7, 10, 14], degrees: ['1', '♭3', '5', '♭7', '9'] },
  { id: 'dom7b9', symbol: '7♭9', name: '属七降九', group: '六和弦 / 延伸', intervals: [0, 4, 7, 10, 13], degrees: ['1', '3', '5', '♭7', '♭9'] },
  { id: 'dom7s9', symbol: '7♯9', name: '属七升九（亨德里克斯）', group: '六和弦 / 延伸', intervals: [0, 4, 7, 10, 15], degrees: ['1', '3', '5', '♭7', '♯9'] },
  { id: 'dom13', symbol: '13', name: '属十三和弦', group: '六和弦 / 延伸', intervals: [0, 4, 7, 10, 21], degrees: ['1', '3', '5', '♭7', '13'] },
];

const getChord = (id) => CHORDS.find((c) => c.id === id) ?? CHORDS[0];

/** 三和弦（用于转位练习） */
const TRIADS = {
  maj: { name: '大三', intervals: [0, 4, 7], degrees: ['1', '3', '5'] },
  min: { name: '小三', intervals: [0, 3, 7], degrees: ['1', '♭3', '5'] },
  dim: { name: '减三', intervals: [0, 3, 6], degrees: ['1', '♭3', '♭5'] },
  aug: { name: '增三', intervals: [0, 4, 8], degrees: ['1', '3', '♯5'] },
};

return { CHORDS: CHORDS, getChord: getChord, TRIADS: TRIADS };
})();
__m["modes/harmony-mode.js"] = (() => {
// 工作区 2 · 音阶与和弦（悬浮胶囊坞版）
const {SCALES, getScale, isMinorish} = __m["data/scales.js"];
const {CHORDS, getChord, TRIADS} = __m["data/chords.js"];
const {buildPitchMap, roleOfDegree} = __m["core/theory.js"];
const {positionsOf, pcAt} = __m["core/fretboard-model.js"];
const {mod12} = __m["core/notes.js"];
const {ROLE_COLORS} = __m["ui/palette.js"];
const {el, group, keyPopover, pills, select, fretRange, btn, dockSep, miniToneStrip, pinPopover} = __m["ui/controls.js"];

const INV_COLORS = ['#d93025', '#1a73e8', '#e37400'];

function findTriadVoicings(tuning, fretCount, rootPc, triad, lowString, inversions = [0, 1, 2]) {
  const strings = [lowString, lowString + 1, lowString + 2];
  const tones = triad.intervals.map((iv, i) => ({ pc: mod12(rootPc + iv), degree: triad.degrees[i] }));
  const result = [];
  for (const inv of inversions) {
    const order = [tones[inv], tones[(inv + 1) % 3], tones[(inv + 2) % 3]];
    for (let f0 = 0; f0 <= fretCount; f0++) {
      if (pcAt(tuning, strings[0], f0) !== order[0].pc) continue;
      const frets = [f0];
      let ok = true;
      for (let k = 1; k < 3 && ok; k++) {
        let found = null;
        for (let d = 0; d <= 4 && found == null; d++) {
          for (const f of d === 0 ? [f0] : [f0 + d, f0 - d]) {
            if (f >= 0 && f <= fretCount && pcAt(tuning, strings[k], f) === order[k].pc) { found = f; break; }
          }
        }
        if (found == null) ok = false;
        else frets.push(found);
      }
      if (!ok || Math.max(...frets) - Math.min(...frets) > 4) continue;
      result.push({ inv, notes: strings.map((s, k) => ({ string: s, fret: frets[k], ...order[k] })) });
    }
  }
  return result;
}

const __default = {
  id: 'harmony',
  name: '音阶 / 和弦',
  usesRoot: true,
  defaults: {
    sub: 'scale',
    scale: 'minPent',
    chord: 'maj7',
    triadQuality: 'maj',
    triadGroup: 3,
    triadInv: 'all',
    fretMin: 0,
    fretMax: 22,
  },

  quality(ctx) {
    const { ms } = ctx;
    if (ms.sub === 'scale') return isMinorish(getScale(ms.scale).intervals) ? 'minor' : 'major';
    if (ms.sub === 'chord') return getChord(ms.chord).intervals.includes(3) ? 'minor' : 'major';
    return ms.triadQuality === 'min' || ms.triadQuality === 'dim' ? 'minor' : 'major';
  },

  renderRail(slot, ctx) {
    const { ms, setMode, fretCount } = ctx;
    slot.append(
      pills({
        id: 'harmony-sub',
        value: ms.sub,
        options: [
          { value: 'scale', label: '音阶' },
          { value: 'chord', label: '和弦' },
          { value: 'triads', label: '三和弦转位' },
        ],
        onChange: (v) => setMode({ sub: v }),
      }),
    );

    if (ms.sub === 'triads') {
      slot.append(
        pills({
          id: 'triad-inv',
          value: ms.triadInv,
          options: [
            { value: 'all', label: '全部转位' },
            { value: 0, label: '原位' },
            { value: 1, label: '一转' },
            { value: 2, label: '二转' },
          ],
          onChange: (v) => setMode({ triadInv: v }),
        }),
      );
    } else {
      const fMin = Math.min(ms.fretMin, fretCount);
      const fMax = Math.min(ms.fretMax, fretCount);
      const isFiltered = fMin > 0 || fMax < fretCount;
      slot.append(
        el(
          'details',
          { class: 'pop-menu', 'data-pop-id': 'harmony-range' },
          el('summary', { class: `ghost-chip${isFiltered ? ' is-on' : ''}` }, isFiltered ? `品位 ${fMin}–${fMax}` : '限定品位 ▾'),
          el(
            'div',
            { class: 'popover', style: { width: '240px' } },
            group('聚焦品位窗口', fretRange({
              min: fMin,
              max: fMax,
              fretCount,
              onChange: ({ min, max }) => {
                pinPopover('harmony-range');
                setMode({ fretMin: min, fretMax: max });
              },
            })),
            isFiltered && btn('重置全指板', () => setMode({ fretMin: 0, fretMax: fretCount })),
          ),
        ),
      );
    }
  },

  renderToneStrip(strip, ctx) {
    const { ms, root } = ctx;
    if (ms.sub === 'scale') {
      const sc = getScale(ms.scale);
      strip.append(...miniToneStrip(buildPitchMap(root, sc.intervals, sc.degrees), ctx));
    } else if (ms.sub === 'chord') {
      const ch = getChord(ms.chord);
      strip.append(...miniToneStrip(buildPitchMap(root, ch.intervals, ch.degrees), ctx));
    } else {
      const triad = TRIADS[ms.triadQuality] || TRIADS.maj;
      strip.append(...miniToneStrip(buildPitchMap(root, triad.intervals, triad.degrees), ctx));
    }
  },

  renderDock(dock, ctx) {
    const { ms, setMode, root, tuning, fretCount, name } = ctx;

    if (ms.sub === 'scale') {
      const sc = getScale(ms.scale);
      dock.append(
        keyPopover({ ctx, label: name(root) }),
        dockSep(),
        select({
          value: ms.scale,
          options: SCALES.map((s) => ({ value: s.id, label: s.name, group: s.group })),
          onChange: (v) => setMode({ scale: v }),
        }),
        dockSep(),
        btn('♪ 试听音阶', () => {
          const base = 48 + root;
          [...sc.intervals, 12].forEach((iv, idx) => {
            setTimeout(() => {
              if (ctx.state.sound) ctx.audio.play(base + iv, { gain: 0.72 });
              ctx.ringPc(mod12(root + iv));
            }, idx * 210);
          });
        }, 'tonal'),
      );
    } else if (ms.sub === 'chord') {
      const ch = getChord(ms.chord);
      dock.append(
        keyPopover({ ctx, label: `${name(root)}${ch.symbol}` }),
        dockSep(),
        select({
          value: ms.chord,
          options: CHORDS.map((c) => ({ value: c.id, label: `${c.symbol || 'maj'} · ${c.name}`, group: c.group })),
          onChange: (v) => setMode({ chord: v }),
        }),
        dockSep(),
        btn('▶ 试听和弦', () => {
          ch.intervals.forEach((iv, idx) => {
            setTimeout(() => {
              if (ctx.state.sound) ctx.audio.play(48 + root + iv, { gain: 0.58 });
              ctx.ringPc(mod12(root + iv));
            }, idx * 44);
          });
        }, 'tonal'),
      );
    } else {
      const triad = TRIADS[ms.triadQuality] || TRIADS.maj;
      const invs = ms.triadInv === 'all' ? [0, 1, 2] : [Number(ms.triadInv)];
      const voicings = findTriadVoicings(tuning, fretCount, root, triad, Number(ms.triadGroup), invs);

      dock.append(
        keyPopover({ ctx, label: name(root) }),
        dockSep(),
        pills({
          id: 'triad-qual',
          value: ms.triadQuality,
          options: Object.entries(TRIADS).map(([k, v]) => ({ value: k, label: v.name })),
          onChange: (v) => setMode({ triadQuality: v }),
        }),
        dockSep(),
        pills({
          id: 'triad-grp',
          value: ms.triadGroup,
          options: [
            { value: 3, label: '1–3弦' },
            { value: 2, label: '2–4弦' },
            { value: 1, label: '3–5弦' },
            { value: 0, label: '4–6弦' },
          ],
          onChange: (v) => setMode({ triadGroup: v }),
        }),
        voicings.length > 0 && dockSep(),
        voicings.length > 0 &&
          btn('▶ 顺次试听', () => {
            voicings.slice(0, 8).forEach((v, idx) => {
              setTimeout(() => ctx.strumPositions(v.notes), idx * 420);
            });
          }, 'tonal'),
      );
    }
  },

  getView(ctx) {
    const { ms, root, tuning, fretCount } = ctx;
    const fMin = Math.min(ms.fretMin, fretCount);
    const fMax = Math.min(ms.fretMax, fretCount);
    const hasWindow = ms.sub !== 'triads' && (fMin > 0 || fMax < fretCount);

    if (ms.sub === 'triads') {
      const triad = TRIADS[ms.triadQuality] || TRIADS.maj;
      const invs = ms.triadInv === 'all' ? [0, 1, 2] : [Number(ms.triadInv)];
      const voicings = findTriadVoicings(tuning, fretCount, root, triad, Number(ms.triadGroup), invs);
      const markers = new Map();
      const lines = [];
      for (const v of voicings) {
        lines.push({ points: v.notes, color: INV_COLORS[v.inv], width: 5.5, opacity: 0.48 });
        for (const n of v.notes) {
          const role = roleOfDegree(n.degree);
          markers.set(`${n.string}-${n.fret}`, { ...n, role, color: ROLE_COLORS[role], ring: role === 'root' });
        }
      }
      return { markers: [...markers.values()], lines };
    }

    const item = ms.sub === 'scale' ? getScale(ms.scale) : getChord(ms.chord);
    const pm = buildPitchMap(root, item.intervals, item.degrees);
    const markers = [];
    for (const p of positionsOf(tuning, fretCount, pm)) {
      const inRange = p.fret >= fMin && p.fret <= fMax;
      const v = pm.get(p.pc);
      markers.push({
        ...p,
        degree: v.degree,
        role: v.role,
        color: ROLE_COLORS[v.role],
        ring: v.role === 'root',
        style: inRange ? 'solid' : 'context',
      });
    }

    const spotlight = hasWindow ? { lo: fMin, hi: fMax, color: '#0b57d0' } : null;
    return { markers, spotlight };
  },
};

return { default: __default, findTriadVoicings: findTriadVoicings };
})();
__m["modes/fretmap-mode.js"] = (() => {
// 工作区 3 · 音名与音程（悬浮胶囊坞版）
const {NATURAL_PCS} = __m["core/notes.js"];
const {DEFAULT_DEGREES, INTERVAL_NAMES, intervalBetween} = __m["core/theory.js"];
const {allPositions, positionsOf, pcAt, stringLabel} = __m["core/fretboard-model.js"];
const {NOTE_COLORS, ROLE_COLORS} = __m["ui/palette.js"];
const {el, pills, multiPills, btn, dockSep} = __m["ui/controls.js"];

const IV_COLORS = [
  '#d93025', '#747775', '#e37400', '#1a73e8', '#0b57d0', '#558b2f',
  '#c2185b', '#188038', '#8d6e63', '#b06000', '#9334e6', '#6a1b9a',
];

const __default = {
  id: 'fretmap',
  name: '音名 / 音程',
  usesRoot: false,
  defaults: {
    sub: 'notes',
    selected: [0],
    colorful: true,
    ref: { string: 0, fret: 5 },
    shownIvs: [0, 4, 7],
    ivScope: 'near',
  },

  renderRail(slot, ctx) {
    const { ms, setMode, tuning, name } = ctx;
    slot.append(
      pills({
        id: 'fretmap-sub',
        value: ms.sub,
        options: [
          { value: 'notes', label: '音名定位' },
          { value: 'intervals', label: '音程几何' },
        ],
        onChange: (v) => setMode({ sub: v }),
      }),
    );

    if (ms.sub === 'notes') {
      slot.append(
        el(
          'button',
          {
            type: 'button',
            class: `ghost-chip${ms.colorful ? ' is-on' : ''}`,
            onclick: () => setMode({ colorful: !ms.colorful }, { animate: false }),
          },
          ms.colorful ? '多色区分' : '单色显示',
        ),
      );
    } else {
      const refPc = pcAt(tuning, ms.ref.string, Math.min(ms.ref.fret, ctx.fretCount));
      slot.append(
        el(
          'div',
          { class: 'rail-right' },
          el('span', { style: { fontSize: '12.5px', color: 'var(--ink-3)' } },
            '点任意品设基准 · 当前 ',
            el('strong', { style: { color: 'var(--role-root)' } }, `${name(refPc)} (${stringLabel(ms.ref.string)}${ms.ref.fret}品)`),
          ),
          el(
            'button',
            {
              type: 'button',
              class: `ghost-chip${ms.ivScope === 'all' ? ' is-on' : ''}`,
              onclick: () => setMode({ ivScope: ms.ivScope === 'near' ? 'all' : 'near' }),
            },
            ms.ivScope === 'near' ? '±5品窗口' : '全指板',
          ),
        ),
      );
    }
  },

  onFretClick(pos, ctx) {
    if (ctx.ms.sub === 'intervals') {
      ctx.setMode({ ref: { string: pos.string, fret: pos.fret } });
    }
  },

  renderToneStrip(strip, ctx) {
    const { ms, tuning, fretCount, name } = ctx;
    if (ms.sub === 'notes') {
      strip.append(
        ...ms.selected.map((pc) =>
          el(
            'button',
            {
              type: 'button',
              class: 'tone-card',
              'data-tone-pc': pc,
              style: { '--c': ms.colorful ? NOTE_COLORS[pc] : ROLE_COLORS.root },
              onmouseenter: () => ctx.focus((m) => m.pc === pc),
              onmouseleave: () => ctx.focus(null),
              onclick: () => ctx.previewPc(pc, name(pc)),
            },
            el('span', { class: 'tone-card__note' }, name(pc)),
          ),
        ),
      );
    } else {
      const ref = { ...ms.ref, fret: Math.min(ms.ref.fret, fretCount) };
      const refPc = pcAt(tuning, ref.string, ref.fret);
      strip.append(
        ...ms.shownIvs.map((iv) => {
          const targetPc = (refPc + iv) % 12;
          return el(
            'button',
            {
              type: 'button',
              class: 'tone-card',
              'data-tone-pc': targetPc,
              style: { '--c': IV_COLORS[iv] },
              onmouseenter: () => ctx.focus((m) => m.pc === targetPc),
              onmouseleave: () => ctx.focus(null),
              onclick: () => ctx.previewPc(targetPc, `${DEFAULT_DEGREES[iv]} · ${INTERVAL_NAMES[iv]}`),
            },
            el('span', { class: 'tone-card__note' }, name(targetPc)),
            el('span', { class: 'tone-card__deg' }, DEFAULT_DEGREES[iv]),
          );
        }),
      );
    }
  },

  renderDock(dock, ctx) {
    const { ms, setMode, name } = ctx;
    if (ms.sub === 'notes') {
      const active = new Set(ms.selected);
      dock.append(
        el(
          'div',
          { class: 'dock-notes' },
          Array.from({ length: 12 }, (_, pc) => {
            const on = active.has(pc);
            const chip = ms.colorful ? NOTE_COLORS[pc] : ROLE_COLORS.root;
            return el(
              'button',
              {
                type: 'button',
                class: `dock-note${on ? ' is-active' : ''}`,
                style: { '--chip': chip },
                onclick: () => {
                  const next = new Set(active);
                  next.has(pc) ? next.delete(pc) : next.add(pc);
                  setMode({ selected: [...next].sort((a, b) => a - b) });
                },
              },
              name(pc),
            );
          }),
        ),
        dockSep(),
        btn('自然音', () => setMode({ selected: [...NATURAL_PCS] })),
        ms.selected.length > 0 && btn('清空', () => setMode({ selected: [] })),
      );
    } else {
      dock.append(
        multiPills({
          values: ms.shownIvs,
          options: DEFAULT_DEGREES.map((d, i) => ({ value: i, label: i === 0 ? '1' : d })),
          onChange: (vals) => setMode({ shownIvs: vals.length ? vals : [0] }),
        }),
        dockSep(),
        btn('大三', () => setMode({ shownIvs: [0, 4, 7] })),
        btn('小三', () => setMode({ shownIvs: [0, 3, 7] })),
        btn('五度', () => setMode({ shownIvs: [0, 7] })),
      );
    }
  },

  getView(ctx) {
    const { ms, tuning, fretCount } = ctx;
    if (ms.sub === 'notes') {
      const selected = new Set(ms.selected);
      const anchor = ms.selected[0] ?? 0;
      const markers = positionsOf(tuning, fretCount, selected).map((p) => ({
        ...p,
        degree: DEFAULT_DEGREES[intervalBetween(anchor, p.pc)],
        color: ms.colorful ? NOTE_COLORS[p.pc] : ROLE_COLORS.root,
      }));
      return { markers, rootPc: anchor };
    }

    const ref = { ...ms.ref, fret: Math.min(ms.ref.fret, fretCount) };
    const refPc = pcAt(tuning, ref.string, ref.fret);
    const shown = new Set(ms.shownIvs);
    const markers = [];

    for (const p of allPositions(tuning, fretCount)) {
      const iv = intervalBetween(refPc, p.pc);
      if (!shown.has(iv)) continue;
      if (ms.ivScope === 'near' && Math.abs(p.fret - ref.fret) > 5) continue;
      const isRef = p.string === ref.string && p.fret === ref.fret;
      markers.push({
        ...p,
        degree: DEFAULT_DEGREES[iv],
        color: IV_COLORS[iv],
        ring: isRef,
        ringColor: '#1f1f1f',
        style: isRef || iv !== 0 ? 'solid' : 'outline',
      });
    }

    const spotlight = ms.ivScope === 'near'
      ? { lo: Math.max(0, ref.fret - 5), hi: Math.min(fretCount, ref.fret + 5), color: ROLE_COLORS.root }
      : null;
    return { markers, spotlight, rootPc: refPc };
  },
};

return { default: __default };
})();
__m["modes/quiz-mode.js"] = (() => {
// 工作区 4 · 互动练习（极简专注舞台 + 底部答题胶囊坞）
const {mod12, NATURAL_PCS, noteName} = __m["core/notes.js"];
const {pcAt, stringLabel, allPositions} = __m["core/fretboard-model.js"];
const {buildPitchMap} = __m["core/theory.js"];
const {cagedInstances, CAGED_SETS, SHAPE_ORDER, shapeLabel} = __m["data/caged.js"];
const {ROLE_COLORS} = __m["ui/palette.js"];
const {el, group, pills, multiPills, fretRange, btn, dockSep, pinPopover} = __m["ui/controls.js"];

const OK = '#188038';
const BAD = '#d93025';
const ASK = '#0b57d0';

const TYPES = [
  { value: 'find', label: '找音' },
  { value: 'findAll', label: '找全部' },
  { value: 'name', label: '认音名' },
  { value: 'shape', label: '认形状' },
];

const session = {
  q: null,
  feedback: [],
  locked: false,
  correct: 0,
  total: 0,
  streak: 0,
  times: [],
  msg: '',
};

const rand = (arr) => arr[Math.floor(Math.random() * arr.length)];

function resetSession() {
  Object.assign(session, { q: null, feedback: [], locked: false, correct: 0, total: 0, streak: 0, times: [], msg: '' });
}

function candidates(ctx) {
  const { ms, tuning, fretCount } = ctx;
  const max = Math.min(ms.fretMax, fretCount);
  return allPositions(tuning, fretCount).filter(
    (p) => p.fret >= ms.fretMin && p.fret <= max && ms.strings.includes(p.string) && (!ms.naturalsOnly || NATURAL_PCS.includes(p.pc)),
  );
}

function nextQ(ctx) {
  const { ms, tuning, fretCount } = ctx;
  session.feedback = [];
  session.locked = false;
  session.msg = '';
  const prev = session.q;
  const cands = candidates(ctx);

  if (ms.type === 'shape') {
    for (let t = 0; t < 40; t++) {
      const root = Math.floor(Math.random() * 12);
      const quality = ms.includeMinor && Math.random() < 0.5 ? 'minor' : 'major';
      const insts = cagedInstances(root, quality, tuning, fretCount).filter((i) => i.lo >= 0 && i.hi <= fretCount - 1);
      if (insts.length) {
        const pick = rand(insts);
        if (!prev || prev.shape !== pick.shape || prev.root !== root) {
          session.q = { type: 'shape', root, quality, inst: pick, shape: pick.shape, start: performance.now() };
          return;
        }
      }
    }
  } else if (!cands.length) {
    session.q = null;
    session.msg = '当前筛选范围内没有可用品位，请放宽范围';
  } else if (ms.type === 'find') {
    let p;
    do p = rand(cands); while (prev && cands.length > 3 && prev.pc === p.pc && prev.string === p.string);
    session.q = { type: 'find', string: p.string, pc: p.pc, start: performance.now() };
  } else if (ms.type === 'findAll') {
    const pcs = [...new Set(cands.map((c) => c.pc))];
    let pc;
    do pc = rand(pcs); while (prev && pcs.length > 1 && prev.pc === pc);
    const targets = new Set(cands.filter((c) => c.pc === pc).map((c) => `${c.string}-${c.fret}`));
    session.q = { type: 'findAll', pc, targets, found: new Set(), mistakes: 0, start: performance.now() };
  } else {
    let p;
    do p = rand(cands); while (prev && cands.length > 3 && prev.string === p.string && prev.fret === p.fret);
    session.q = { type: 'name', string: p.string, fret: p.fret, pc: p.pc, start: performance.now() };
  }
}

function recordScore(ctx, ok, delay) {
  session.total += 1;
  if (ok) {
    session.correct += 1;
    session.streak += 1;
    session.times.push((performance.now() - session.q.start) / 1000);
    if (session.streak > (ctx.ms.best || 0)) ctx.setMode({ best: session.streak });
    if (session.streak >= 3) ctx.rockerReact?.('streak');
  } else {
    session.streak = 0;
  }
  session.locked = true;
  setTimeout(() => {
    nextQ(ctx);
    ctx.rerender({ animate: false });
  }, delay);
}

const __default = {
  id: 'quiz',
  name: '练习',
  usesRoot: false,
  defaults: {
    type: 'find',
    fretMin: 0,
    fretMax: 12,
    strings: [0, 1, 2, 3, 4, 5],
    naturalsOnly: true,
    includeMinor: false,
    best: 0,
  },

  renderRail(slot, ctx) {
    const { name } = ctx;
    const q = session.q;
    const acc = session.total ? `${Math.round((session.correct / session.total) * 100)}%` : '';
    const avg = session.times.length ? `${(session.times.reduce((a, b) => a + b, 0) / session.times.length).toFixed(1)}s` : '';

    let promptNode;
    if (!q) {
      promptNode = el('span', { class: 'quiz-prompt', style: { color: 'var(--ink-2)' } }, session.msg || '点底部「开始」进入专注反应训练');
    } else if (q.type === 'find') {
      promptNode = el('span', { class: 'quiz-prompt' }, '在 ', el('strong', {}, stringLabel(q.string)), ' 找出 ', el('strong', {}, name(q.pc)));
    } else if (q.type === 'findAll') {
      promptNode = el('span', { class: 'quiz-prompt' }, '点出范围内所有 ', el('strong', {}, name(q.pc)), ` (${q.found.size}/${q.targets.size})`);
    } else if (q.type === 'name') {
      promptNode = el('span', { class: 'quiz-prompt' }, '蓝色问号品格的音名是？');
    } else {
      promptNode = el('span', { class: 'quiz-prompt' }, '这是 CAGED 中的哪个把位形状？（红点为根音）');
    }

    const stats = el(
      'div',
      { class: 'quiz-badges' },
      session.msg && q && el('span', { style: { fontWeight: '700', color: 'var(--ink)' } }, session.msg),
      session.total > 0 && el('span', { class: 'quiz-stat' }, `${session.correct}/${session.total} · ${acc}`),
      session.streak > 0 && el('span', { class: `quiz-stat${session.streak >= 3 ? ' is-streak-hot' : ''}` }, session.streak >= 3 ? `🔥 连对 ${session.streak}` : `连对 ${session.streak}`),
      avg && el('span', { class: 'quiz-stat' }, avg),
    );

    slot.append(el('div', { class: 'quiz-rail' }, promptNode, stats));
  },

  onFretClick(pos, ctx) {
    const q = session.q;
    if (!q || session.locked) return q ? 'silent' : undefined;
    const pc = pcAt(ctx.tuning, pos.string, pos.fret);
    const key = `${pos.string}-${pos.fret}`;

    if (q.type === 'find') {
      if (pos.string !== q.string) {
        session.msg = `请点 ${stringLabel(q.string)}`;
        ctx.rerender({ animate: false });
        return 'silent';
      }
      const ok = pc === q.pc;
      session.feedback = [{ ...pos, text: ctx.name(pc), color: ok ? OK : BAD, ring: true, className: ok ? 'is-correct-pop' : 'is-wrong-shake' }];
      if (!ok) {
        for (let f = ctx.ms.fretMin; f <= Math.min(ctx.ms.fretMax, ctx.fretCount); f++) {
          if (pcAt(ctx.tuning, q.string, f) === q.pc) {
            session.feedback.push({ string: q.string, fret: f, text: ctx.name(q.pc), color: OK, style: 'outline' });
          }
        }
      }
      session.msg = ok ? '正确！' : `那是 ${ctx.name(pc)}`;
      recordScore(ctx, ok, ok ? 560 : 1350);
      ctx.rerender({ animate: false });
      return undefined;
    }

    if (q.type === 'findAll') {
      if (q.found.has(key)) return 'silent';
      if (q.targets.has(key)) {
        q.found.add(key);
        session.msg = `${q.found.size}/${q.targets.size}`;
        if (q.found.size === q.targets.size) {
          session.msg = q.mistakes === 0 ? '全部找齐！' : `完成（误点 ${q.mistakes}）`;
          recordScore(ctx, q.mistakes === 0, 900);
        }
      } else {
        q.mistakes += 1;
        session.msg = `那是 ${ctx.name(pc)}`;
        session.feedback = [{ ...pos, text: ctx.name(pc), color: BAD, className: 'is-wrong-shake' }];
        setTimeout(() => { session.feedback = []; ctx.rerender({ animate: false }); }, 560);
      }
      ctx.rerender({ animate: false });
      return undefined;
    }
    return 'silent';
  },

  renderDock(dock, ctx) {
    const { ms, setMode, fretCount, name } = ctx;
    const q = session.q;
    const update = (patch, keepPop = null) => {
      if (keepPop) pinPopover(keepPop);
      resetSession();
      setMode(patch);
    };

    // 正在进行需要按键作答的题目时，底部坞直接化身为清爽的答题键盘！
    if (q && q.type === 'name') {
      dock.append(
        el(
          'div',
          { class: 'dock-notes' },
          Array.from({ length: 12 }, (_, pc) => {
            if (ms.naturalsOnly && !NATURAL_PCS.includes(pc)) return null;
            return el(
              'button',
              {
                type: 'button',
                class: 'dock-note',
                onclick: () => {
                  if (session.locked) return;
                  const ok = mod12(pc) === q.pc;
                  session.msg = ok ? `正确：${name(q.pc)}` : `应为 ${name(q.pc)}`;
                  session.feedback = [{ string: q.string, fret: q.fret, text: name(q.pc), color: ok ? OK : BAD, ring: true, className: ok ? 'is-correct-pop' : 'is-wrong-shake' }];
                  ctx.audio.play(ctx.midiAt(q.string, q.fret));
                  recordScore(ctx, ok, ok ? 620 : 1350);
                  ctx.rerender({ animate: false });
                },
              },
              name(pc),
            );
          }),
        ),
        dockSep(),
        btn('换题', () => { nextQ(ctx); ctx.rerender({ animate: false }); }),
        btn('结束', () => { session.q = null; session.msg = ''; ctx.rerender(); }),
      );
      return;
    }

    if (q && q.type === 'shape') {
      dock.append(
        el(
          'div',
          { class: 'dock-notes' },
          SHAPE_ORDER.map((s) =>
            btn(`${s} 形`, () => {
              if (session.locked) return;
              const ok = s === q.shape;
              session.msg = `${ok ? '正确' : '应为'}：${noteName(q.root)} ${q.quality === 'minor' ? '小调' : '大调'} ${shapeLabel(q.shape, q.quality)}`;
              recordScore(ctx, ok, ok ? 900 : 1750);
              ctx.rerender({ animate: false });
            }, 'tonal'),
          ),
        ),
        dockSep(),
        btn('换题', () => { nextQ(ctx); ctx.rerender({ animate: false }); }),
        btn('结束', () => { session.q = null; session.msg = ''; ctx.rerender(); }),
      );
      return;
    }

    // 平时状态或指板点击题：极简「题型胶囊 + 范围浮层 + 开始/结束」
    const configPop = el(
      'details',
      { class: 'pop-menu', 'data-pop-id': 'quiz-cfg' },
      el('summary', { class: 'tool-pill' }, ms.type === 'shape' ? '题库 ▴' : `${ms.fretMin}–${Math.min(ms.fretMax, fretCount)}品 ▴`),
      el(
        'div',
        { class: 'popover popover--up', style: { width: '320px' } },
        ms.type === 'shape'
          ? group('包含调性', pills({
              id: 'quiz-min',
              value: ms.includeMinor ? 'both' : 'maj',
              options: [
                { value: 'maj', label: '仅大调' },
                { value: 'both', label: '大调 + 小调' },
              ],
              onChange: (v) => update({ includeMinor: v === 'both' }, 'quiz-cfg'),
            }))
          : [
              group('品位范围', fretRange({
                min: Math.min(ms.fretMin, fretCount),
                max: Math.min(ms.fretMax, fretCount),
                fretCount,
                onChange: ({ min, max }) => update({ fretMin: min, fretMax: max }, 'quiz-cfg'),
              })),
              group('音名难度', pills({
                id: 'quiz-nat',
                value: ms.naturalsOnly ? 'nat' : 'all',
                options: [
                  { value: 'nat', label: '仅自然音' },
                  { value: 'all', label: '含升降音' },
                ],
                onChange: (v) => update({ naturalsOnly: v === 'nat' }, 'quiz-cfg'),
              })),
              group('参与弦', multiPills({
                values: ms.strings,
                options: [5, 4, 3, 2, 1, 0].map((s) => ({ value: s, label: `${6 - s}弦` })),
                onChange: (vals) => update({ strings: vals.length ? vals : [0] }, 'quiz-cfg'),
              })),
            ],
      ),
    );

    dock.append(
      pills({
        id: 'quiz-type',
        value: ms.type,
        options: TYPES,
        onChange: (v) => update({ type: v }),
      }),
      dockSep(),
      configPop,
      dockSep(),
      q
        ? [
            btn('换题', () => { nextQ(ctx); ctx.rerender({ animate: false }); }),
            btn('结束', () => { session.q = null; session.msg = ''; ctx.rerender(); }),
          ]
        : btn('▶ 开始', () => { resetSession(); nextQ(ctx); ctx.rerender({ animate: false }); }, 'primary'),
    );
  },

  getView(ctx) {
    const { ms, tuning, fretCount, name } = ctx;
    const q = session.q;
    const markers = [];
    const max = Math.min(ms.fretMax, fretCount);
    let spotlight = ms.type !== 'shape' ? { lo: ms.fretMin, hi: max, color: ASK } : null;

    if (q) {
      if (q.type === 'findAll') {
        for (const k of q.found) {
          const [s, f] = k.split('-').map(Number);
          markers.push({ string: s, fret: f, text: name(q.pc), color: OK });
        }
      } else if (q.type === 'name' && !session.feedback.length) {
        markers.push({ string: q.string, fret: q.fret, text: '?', color: ASK, ring: true });
      } else if (q.type === 'shape') {
        const set = CAGED_SETS[q.quality].pentatonic;
        const pm = buildPitchMap(q.root, set.intervals);
        spotlight = { lo: Math.max(0, q.inst.lo), hi: Math.min(fretCount, q.inst.hi), color: ASK };
        q.inst.window.forEach(([lo, hi], s) => {
          for (let f = Math.max(0, lo); f <= Math.min(fretCount, hi); f++) {
            const pc = pcAt(tuning, s, f);
            if (!pm.has(pc)) continue;
            markers.push({
              string: s,
              fret: f,
              text: session.locked ? noteName(pc) : '',
              color: pc === q.root ? ROLE_COLORS.root : '#3c4043',
              ring: pc === q.root,
            });
          }
        });
      }
    }

    markers.push(...session.feedback);
    return { markers, spotlight, hideHover: Boolean(q), labelMode: 'note' };
  },
};

return { default: __default };
})();
__m["registry.js"] = (() => {
// 4 个不重叠的核心工作区注册表
const cagedMode = __m["modes/caged-mode.js"].default;
const harmonyMode = __m["modes/harmony-mode.js"].default;
const fretmapMode = __m["modes/fretmap-mode.js"].default;
const quizMode = __m["modes/quiz-mode.js"].default;

const MODES = [cagedMode, harmonyMode, fretmapMode, quizMode];

const getMode = (id) => MODES.find((m) => m.id === id) ?? MODES[0];

return { MODES: MODES, getMode: getMode };
})();
__m["data/tunings.js"] = (() => {
// 调弦数据（MIDI 音高，从 6 弦到 1 弦）
const TUNINGS = [
  { id: 'standard', name: '标准 E A D G B E', midi: [40, 45, 50, 55, 59, 64] },
  { id: 'halfDown', name: '降半音 E♭ A♭ D♭ G♭ B♭ E♭', midi: [39, 44, 49, 54, 58, 63] },
  { id: 'dropD', name: 'Drop D  D A D G B E', midi: [38, 45, 50, 55, 59, 64] },
  { id: 'dropC', name: 'Drop C  C G C F A D', midi: [36, 43, 48, 53, 57, 62] },
  { id: 'dadgad', name: 'DADGAD', midi: [38, 45, 50, 55, 57, 62] },
  { id: 'openG', name: '开放 G  D G D G B D', midi: [38, 43, 50, 55, 59, 62] },
  { id: 'openD', name: '开放 D  D A D F♯ A D', midi: [38, 45, 50, 54, 57, 62] },
  { id: 'openE', name: '开放 E  E B E G♯ B E', midi: [40, 47, 52, 56, 59, 64] },
];

const getTuning = (id) => TUNINGS.find((t) => t.id === id) ?? TUNINGS[0];

return { TUNINGS: TUNINGS, getTuning: getTuning };
})();
__m["data/ej-licks.js"] = (() => {
// Eric Johnson 5 段标志性经典乐句库（以 G 大调 / E 小调 标准调弦为基准品位）
// 每一步：[string(0=6弦..5=1弦), fretInG, beatTime(秒), gain(可选)]
// 播放时会根据当前用户所选的调（自动识别关系大小调！）平移到最舒服的把位，并在指板上逐音追光弹奏！
const {mod12} = __m["core/notes.js"];

const EJ_LICKS = [
  {
    id: 'cliffsTheme',
    title: '《Cliffs of Dover》经典主题句 ♪',
    pose: 'dover',
    // B4 - D5 - G5(长) - F#5 - D5 - B4 - G4 - A4 - B4 - D5 - B4(长) - A4 - G4
    notes: [
      [4, 12, 0.00],
      [4, 15, 0.14],
      [5, 15, 0.28, 0.85],
      [5, 14, 0.66],
      [4, 15, 0.80],
      [4, 12, 0.94],
      [3, 12, 1.08],
      [3, 14, 1.22],
      [4, 12, 1.36],
      [4, 15, 1.50],
      [4, 12, 1.66, 0.82],
      [3, 14, 2.02],
      [3, 12, 2.18, 0.88],
    ],
  },
  {
    id: 'cascadeFives',
    title: 'EJ 招牌：五声五连音瀑布下行 🌊',
    pose: 'dover',
    // 经典五声每 5 音一组跨把位如水银泻地下行
    notes: [
      // 第一组 5 连音
      [5, 15, 0.00, 0.82],
      [5, 12, 0.11],
      [4, 15, 0.22],
      [4, 12, 0.33],
      [3, 14, 0.44],
      // 第二组 5 连音
      [4, 12, 0.56, 0.80],
      [3, 14, 0.67],
      [3, 12, 0.78],
      [3, 9,  0.89],
      [2, 12, 1.00],
      // 第三组 5 连音 + 根音收尾
      [3, 9,  1.12, 0.80],
      [2, 12, 1.23],
      [2, 9,  1.34],
      [2, 7,  1.45],
      [2, 5,  1.58, 0.88],
    ],
  },
  {
    id: 'stringSkipSixths',
    title: 'EJ 招牌：隔弦大六度混合拨弦跳跃 ✨',
    pose: 'stroll',
    // 跳过 2 弦，在 3 弦与 1 弦之间交替大/小六度顺滑上行（Trademark / Dover 主歌风）
    notes: [
      [3, 4,  0.00],
      [5, 3,  0.16, 0.80],
      [3, 5,  0.34],
      [5, 5,  0.50, 0.80],
      [3, 7,  0.68],
      [5, 7,  0.84, 0.80],
      [3, 9,  1.02],
      [5, 10, 1.18, 0.82],
      [3, 11, 1.36],
      [5, 12, 1.52, 0.84],
      [3, 12, 1.74, 0.82],
      [5, 15, 1.80, 0.88],
    ],
  },
  {
    id: 'manhattanAdd9',
    title: '《Manhattan》丝滑开离加九琶音 🌃',
    pose: 'sit',
    // 开离十度 + 九度竖琴式分解和弦
    notes: [
      [0, 3,  0.00, 0.82],
      [1, 5,  0.18],
      [2, 7,  0.36],
      [3, 4,  0.54, 0.80],
      [4, 3,  0.72],
      [5, 5,  0.90, 0.82],
      [5, 7,  1.12],
      [4, 8,  1.34],
      [3, 7,  1.56],
      [5, 10, 1.80, 0.86],
    ],
  },
  {
    id: 'violinLead',
    title: 'EJ 小提琴音色高把位歌唱乐句 🎻',
    pose: 'violin',
    // 抒情慢起 → 滑入高音 G5 长延音 → 婉转回落
    notes: [
      [2, 12, 0.00],
      [3, 9,  0.18],
      [3, 12, 0.36],
      [3, 14, 0.56],
      [4, 12, 0.78, 0.84],
      [4, 15, 1.18],
      [5, 12, 1.34],
      [5, 15, 1.52, 0.90],
      [5, 14, 2.05],
      [4, 15, 2.22],
      [4, 12, 2.40],
      [3, 12, 2.62, 0.86],
    ],
  },
];

let lastPickedIdx = -1;

/**
 * 随机抽取一段不重复的 EJ 乐句，并自适应移调至当前指板根音与品数范围
 * @returns {{ id, title, pose, durationMs, events: Array<{string, fret, delayMs, gain}> }}
 */
function pickRandomEjLick({ rootPc = 7, quality = 'major', tuning, fretCount = 22 }) {
  const pool = EJ_LICKS.map((_, i) => i).filter((i) => i !== lastPickedIdx);
  const idx = pool[Math.floor(Math.random() * pool.length)];
  lastPickedIdx = idx;
  const lick = EJ_LICKS[idx];

  // 小调自动对齐到其关系大调（如 E 小调 -> G 大调），保证每个音都严丝合缝落在当前指板音阶内！
  const majorRoot = quality === 'minor' ? mod12(rootPc + 3) : mod12(rootPc);
  const baseDelta = mod12(majorRoot - 7); // 相对 G(7) 的半音差 0..11

  const stdMidi = [40, 45, 50, 55, 59, 64];
  const candidates = [baseDelta - 12, baseDelta, baseDelta + 12];

  // 挑选一个平移量：所有音都在 [0, fretCount] 内，且尽量处于中偏高甜区（8–17品）
  let bestShift = 0;
  let bestScore = -1e9;
  for (const sh of candidates) {
    const mapped = lick.notes.map(([s, f]) => f + sh + (stdMidi[s] - tuning.midi[s]));
    const minF = Math.min(...mapped);
    const maxF = Math.max(...mapped);
    if (minF < 0 || maxF > fretCount) continue;
    const avg = (minF + maxF) / 2;
    const score = 100 - Math.abs(avg - 11.5);
    if (score > bestScore) {
      bestScore = score;
      bestShift = sh;
    }
  }

  const events = lick.notes.map(([s, f, t, gain = 0.76]) => {
    const adjFret = Math.max(0, Math.min(fretCount, f + bestShift + (stdMidi[s] - tuning.midi[s])));
    return { string: s, fret: adjFret, delayMs: Math.round(t * 1000), gain };
  });

  const lastDelay = events[events.length - 1]?.delayMs || 1500;
  return {
    id: lick.id,
    title: lick.title,
    pose: lick.pose,
    durationMs: lastDelay + 1400,
    events,
  };
}

return { EJ_LICKS: EJ_LICKS, pickRandomEjLick: pickRandomEjLick };
})();
__m["data/tg-licks.js"] = (() => {
// Ted Greene（“指板和声炼金术士”、《Chord Chemistry》作者、50s Telecaster 宗师）5 段招牌和弦旋律与对位乐句
// 包含多声部滚奏和弦（0.03s 琶音滚奏）与巴洛克反向对位低音线条，自动移调并在指板上多弦同步绽放！
const {mod12} = __m["core/notes.js"];

const TG_LICKS = [
  {
    id: 'jazzTurnaround',
    title: 'Ted 招牌：ii9 – V13♭9 – Imaj9 丝绒爵士解决 🍂',
    pose: 'ponder',
    // Am9 -> D13(b9) -> Gmaj9（《Modern Chord Progressions》最灵魂的变化属十三解决！）
    notes: [
      // Am9 (A2 - G3 - C4 - E4 - B4)
      [0, 5, 0.00, 0.68],
      [2, 5, 0.04, 0.64],
      [3, 5, 0.08, 0.66],
      [4, 5, 0.12, 0.68],
      [5, 7, 0.17, 0.78],
      // 旋律过渡音 A4
      [5, 5, 0.62, 0.68],
      // D13(b9) (D3 - F#3 - C4 - Eb4 - B4)
      [1, 5, 0.88, 0.70],
      [2, 4, 0.92, 0.64],
      [3, 5, 0.96, 0.66],
      [4, 4, 1.00, 0.68],
      [5, 7, 1.05, 0.78],
      // Gmaj9 (G2 - F#3 - A3 - D4 - F#4)
      [0, 3, 1.80, 0.74],
      [2, 4, 1.85, 0.65],
      [3, 2, 1.90, 0.68],
      [4, 3, 1.95, 0.70],
      [5, 2, 2.01, 0.80],
    ],
  },
  {
    id: 'baroqueCounterpoint',
    title: 'Ted 招牌：巴赫式 Tele 双声部反向对位 🎼',
    pose: 'baroque',
    // 低音声部稳步下行 (G -> F# -> E -> D -> C -> D -> G)，高音声部灵动对位交织
    notes: [
      // Beat 1: G2 + B3 -> D4
      [0, 3, 0.00, 0.76],
      [3, 4, 0.02, 0.72],
      [4, 3, 0.24, 0.70],
      // Beat 2: F#2 + D4 -> A3
      [0, 2, 0.48, 0.75],
      [4, 3, 0.50, 0.74],
      [3, 2, 0.72, 0.68],
      // Beat 3: E3 + G4 -> E4
      [2, 2, 0.96, 0.74],
      [5, 3, 0.98, 0.78],
      [4, 5, 1.20, 0.70],
      // Beat 4: D3 + F#4 -> D4
      [1, 5, 1.44, 0.74],
      [5, 2, 1.46, 0.76],
      [4, 3, 1.68, 0.68],
      // Beat 5: C3 + E4 -> D3 + F#3 + C4 (D7)
      [1, 3, 1.92, 0.75],
      [4, 5, 1.95, 0.76],
      [1, 5, 2.34, 0.72],
      [2, 4, 2.37, 0.66],
      [3, 5, 2.40, 0.70],
      [4, 3, 2.44, 0.74],
      // Cadence: G 温暖收束
      [0, 3, 2.92, 0.80],
      [2, 5, 2.96, 0.68],
      [3, 4, 3.00, 0.74],
      [4, 3, 3.05, 0.78],
    ],
  },
  {
    id: 'chordChemistryWalk',
    title: '《Chord Chemistry》Drop-2 和弦旋律漫步 📖',
    pose: 'stretch',
    // Gmaj7 -> Am7 -> G/B -> Cmaj9 -> G6/9
    notes: [
      // Gmaj7
      [0, 3, 0.00, 0.70],
      [2, 4, 0.03, 0.65],
      [3, 4, 0.06, 0.68],
      [4, 3, 0.09, 0.76],
      // Am7
      [0, 5, 0.58, 0.70],
      [2, 5, 0.61, 0.65],
      [3, 5, 0.64, 0.68],
      [4, 5, 0.67, 0.76],
      // G/B (宽跨度温暖第一转位)
      [0, 7, 1.16, 0.72],
      [2, 5, 1.19, 0.65],
      [3, 7, 1.22, 0.68],
      [4, 8, 1.25, 0.78],
      // Cmaj9
      [1, 3, 1.76, 0.72],
      [2, 2, 1.79, 0.65],
      [3, 4, 1.82, 0.68],
      [4, 3, 1.85, 0.74],
      [5, 3, 1.89, 0.78],
      // G6/9 钟声收尾
      [0, 3, 2.48, 0.74],
      [2, 2, 2.52, 0.66],
      [3, 2, 2.56, 0.68],
      [4, 3, 2.60, 0.72],
      [5, 3, 2.65, 0.82],
    ],
  },
  {
    id: 'harpHarmonics',
    title: 'Ted 招牌：竖琴人工泛音星光瀑布 ✦',
    pose: 'harmonics',
    // 实音与高八度泛音交替闪烁，如八音盒水晶瀑布（Gmaj9 泛音列）
    notes: [
      [1, 10, 0.00, 0.68], // G3
      [4, 15, 0.15, 0.62], // D5 harmonic shimmer
      [2, 9,  0.30, 0.66], // B3
      [5, 14, 0.45, 0.64], // F#5 harmonic shimmer
      [3, 7,  0.60, 0.66], // D4
      [5, 15, 0.75, 0.66], // G5 harmonic shimmer
      [3, 11, 0.90, 0.66], // F#4
      [5, 17, 1.05, 0.68], // A5 harmonic shimmer
      [4, 10, 1.20, 0.66], // A4
      [5, 19, 1.36, 0.72], // B5 bell peak!
      [4, 12, 1.56, 0.66], // B4
      [3, 12, 1.78, 0.70], // G4
      [2, 12, 2.02, 0.74], // D4
      [1, 10, 2.28, 0.80], // G3 warm root
    ],
  },
  {
    id: 'hymnInnerVoices',
    title: '《Send in the Clowns》内声部流动圣咏 🕯️',
    pose: 'stretch',
    // 外声部保持不动，中间内声部半音/全音柔美流动（Ted 最感人的编配手法）
    notes: [
      // G(add9)
      [0, 3, 0.00, 0.72],
      [2, 5, 0.04, 0.66],
      [3, 2, 0.08, 0.72],
      [4, 3, 0.12, 0.76],
      // 内声部 A3 -> B3, G3 -> F#3 (Gmaj7)
      [2, 4, 0.68, 0.70],
      [3, 4, 0.72, 0.72],
      // 内声部 F#3 -> E3 (G6)
      [2, 2, 1.28, 0.70],
      [4, 3, 1.32, 0.72],
      // Cm6/G（温柔小下属借用和弦 iv6！）
      [0, 3, 1.88, 0.72],
      [2, 1, 1.92, 0.68],
      [3, 2, 1.96, 0.70],
      [4, 4, 2.00, 0.76],
      // 回到温暖纯净 G 大三和弦
      [0, 3, 2.68, 0.76],
      [2, 5, 2.72, 0.66],
      [3, 4, 2.76, 0.72],
      [4, 3, 2.81, 0.80],
    ],
  },
];

let lastTgIdx = -1;

function pickRandomTgLick({ rootPc = 7, quality = 'major', tuning, fretCount = 22 }) {
  const pool = TG_LICKS.map((_, i) => i).filter((i) => i !== lastTgIdx);
  const idx = pool[Math.floor(Math.random() * pool.length)];
  lastTgIdx = idx;
  const lick = TG_LICKS[idx];

  const majorRoot = quality === 'minor' ? mod12(rootPc + 3) : mod12(rootPc);
  const baseDelta = mod12(majorRoot - 7);
  const stdMidi = [40, 45, 50, 55, 59, 64];
  const candidates = [baseDelta - 12, baseDelta, baseDelta + 12];

  let bestShift = 0;
  let bestScore = -1e9;
  for (const sh of candidates) {
    const mapped = lick.notes.map(([s, f]) => f + sh + (stdMidi[s] - tuning.midi[s]));
    const minF = Math.min(...mapped);
    const maxF = Math.max(...mapped);
    if (minF < 0 || maxF > fretCount) continue;
    const avg = (minF + maxF) / 2;
    // Ted 的和弦把位最偏爱温润的中低把位（4–10品）
    const score = 100 - Math.abs(avg - 6.5);
    if (score > bestScore) {
      bestScore = score;
      bestShift = sh;
    }
  }

  const events = lick.notes.map(([s, f, t, gain = 0.68]) => {
    const adjFret = Math.max(0, Math.min(fretCount, f + bestShift + (stdMidi[s] - tuning.midi[s])));
    return { string: s, fret: adjFret, delayMs: Math.round(t * 1000), gain };
  });

  const lastDelay = events[events.length - 1]?.delayMs || 2200;
  return {
    id: lick.id,
    title: lick.title,
    pose: lick.pose,
    durationMs: lastDelay + 1600,
    events,
  };
}

return { TG_LICKS: TG_LICKS, pickRandomTgLick: pickRandomTgLick };
})();
__m["data/gg-licks.js"] = (() => {
// Guthrie Govan（当代全能融合吉他怪兽、《Waves》《Fives》《Regret #9》、The Aristocrats）5 段招牌乐句
// 涵盖全指板歌唱滑音、半音围绕经过音（Chromatic Enclosure）、双手跨度点弦与深情高音泣诉
const {mod12} = __m["core/notes.js"];

const GG_LICKS = [
  {
    id: 'wavesSlide',
    title: 'Guthrie《Waves》跨把位歌唱大滑音 🌊',
    pose: 'slide',
    // 在 3 弦与 2 弦上像人声一样从低把位一路滑向高把位甜区
    notes: [
      [2, 5,  0.00, 0.78], // G3
      [3, 4,  0.16, 0.76], // B3
      [3, 7,  0.30, 0.80], // slide -> D4
      [3, 9,  0.46, 0.82], // slide -> E4
      [3, 11, 0.64, 0.78], // slide -> F#4
      [4, 12, 0.82, 0.86], // B4 (sweet sustain!)
      [4, 15, 1.18, 0.82], // D5
      [5, 14, 1.34, 0.80], // F#5
      [5, 15, 1.50, 0.88], // G5 climax
      [4, 15, 1.84, 0.76], // D5
      [4, 12, 1.98, 0.78], // B4
      [3, 14, 2.12, 0.76], // A4
      [3, 12, 2.30, 0.86], // G4 resolve
    ],
  },
  {
    id: 'slipperyChromatic',
    title: 'Guthrie《Slippery Thing》半音围绕融合速弹 ⚡',
    pose: 'tap',
    // 经典爵士融合半音夹击（Chromatic Approach -> 目标三音 B 与根音 G），俏皮灵动！
    notes: [
      [2, 5,  0.00, 0.78], // G3
      [3, 3,  0.10, 0.72], // Bb3 (chromatic approach!)
      [3, 4,  0.20, 0.82], // -> B3 (3rd!)
      [3, 7,  0.30, 0.74], // D4
      [4, 5,  0.40, 0.74], // E4
      [4, 6,  0.50, 0.72], // F4 (blues/chromatic passing)
      [4, 7,  0.60, 0.76], // F#4
      [4, 8,  0.70, 0.82], // G4
      [5, 6,  0.81, 0.72], // Bb4
      [5, 7,  0.91, 0.84], // -> B4
      [5, 10, 1.03, 0.78], // D5
      [4, 11, 1.14, 0.72], // Bb4 enclosure
      [4, 13, 1.24, 0.72], // C5 enclosure
      [4, 12, 1.36, 0.88], // -> B4 bullseye target!
      [3, 12, 1.62, 0.84], // G4
    ],
  },
  {
    id: 'fivesSkip',
    title: 'Guthrie《Fives》五拍子跨弦混合点拨 🎲',
    pose: 'slide',
    // 5/8 律动感（1-2-3-4-5 分组），轻快跳跃于开阔音程之间
    notes: [
      // 第一组 5 音
      [1, 10, 0.00, 0.82], // G3
      [2, 12, 0.12, 0.74], // D4
      [3, 11, 0.24, 0.78], // F#4
      [4, 8,  0.36, 0.76], // G4
      [5, 10, 0.48, 0.84], // D5
      // 第二组 5 音
      [1, 7,  0.64, 0.82], // E3
      [2, 9,  0.76, 0.74], // B3
      [3, 9,  0.88, 0.78], // E4
      [4, 7,  1.00, 0.76], // F#4
      [5, 7,  1.12, 0.84], // B4
      // 收束利底亚升四度色彩 -> 大三和弦
      [2, 10, 1.30, 0.78], // C4
      [3, 12, 1.43, 0.78], // G4
      [4, 13, 1.56, 0.78], // C5
      [4, 12, 1.72, 0.84], // B4
      [3, 12, 1.90, 0.86], // G4
    ],
  },
  {
    id: 'tappedLydian',
    title: 'Guthrie 招牌：双手八指利底亚点弦瀑布 🔥',
    pose: 'tap',
    // 左手锤钩 + 右手高八度跨品点弦（G Lydian: G A B C# D E F#）
    notes: [
      [2, 5,  0.00, 0.76], // G3
      [2, 7,  0.09, 0.72], // A3
      [2, 9,  0.18, 0.74], // B3
      [2, 16, 0.27, 0.84], // Right-hand TAP F#4!
      [3, 6,  0.37, 0.74], // C#4 (#11 Lydian!)
      [3, 7,  0.46, 0.74], // D4
      [3, 9,  0.55, 0.74], // E4
      [3, 16, 0.64, 0.84], // Right-hand TAP B4!
      [4, 7,  0.74, 0.74], // F#4
      [4, 8,  0.83, 0.74], // G4
      [4, 10, 0.92, 0.76], // A4
      [4, 17, 1.01, 0.86], // Right-hand TAP E5!
      [5, 9,  1.12, 0.78], // C#5 (#11!)
      [5, 10, 1.22, 0.80], // D5
      [5, 14, 1.34, 0.82], // F#5
      [5, 15, 1.48, 0.90], // G5 resolve!
    ],
  },
  {
    id: 'regretCry',
    title: 'Guthrie《Regret #9》泣诉揉弦高潮句 🌌',
    pose: 'bend',
    // 极具呼吸动态的慢速泣诉推弦感接爆发连复段
    notes: [
      [3, 9,  0.00, 0.74], // E4
      [3, 11, 0.24, 0.76], // F#4
      [3, 12, 0.48, 0.86], // G4 (held)
      [4, 12, 0.92, 0.82], // B4
      [4, 15, 1.18, 0.88], // D5 (emotional cry!)
      [5, 12, 1.62, 0.78], // E5
      [5, 14, 1.73, 0.80], // F#5
      [5, 15, 1.84, 0.88], // G5
      [5, 17, 2.02, 0.92], // A5 soaring peak!
      [5, 15, 2.42, 0.82], // G5
      [5, 14, 2.56, 0.78], // F#5
      [4, 15, 2.70, 0.80], // D5
      [4, 12, 2.88, 0.88], // B4 soulful landing
    ],
  },
];

let lastGgIdx = -1;

function pickRandomGgLick({ rootPc = 7, quality = 'major', tuning, fretCount = 22 }) {
  const pool = GG_LICKS.map((_, i) => i).filter((i) => i !== lastGgIdx);
  const idx = pool[Math.floor(Math.random() * pool.length)];
  lastGgIdx = idx;
  const lick = GG_LICKS[idx];

  const majorRoot = quality === 'minor' ? mod12(rootPc + 3) : mod12(rootPc);
  const baseDelta = mod12(majorRoot - 7);
  const stdMidi = [40, 45, 50, 55, 59, 64];
  const candidates = [baseDelta - 12, baseDelta, baseDelta + 12];

  let bestShift = 0;
  let bestScore = -1e9;
  for (const sh of candidates) {
    const mapped = lick.notes.map(([s, f]) => f + sh + (stdMidi[s] - tuning.midi[s]));
    const minF = Math.min(...mapped);
    const maxF = Math.max(...mapped);
    if (minF < 0 || maxF > fretCount) continue;
    const avg = (minF + maxF) / 2;
    const score = 100 - Math.abs(avg - 10.5);
    if (score > bestScore) {
      bestScore = score;
      bestShift = sh;
    }
  }

  const events = lick.notes.map(([s, f, t, gain = 0.78]) => {
    const adjFret = Math.max(0, Math.min(fretCount, f + bestShift + (stdMidi[s] - tuning.midi[s])));
    return { string: s, fret: adjFret, delayMs: Math.round(t * 1000), gain };
  });

  const lastDelay = events[events.length - 1]?.delayMs || 2200;
  return {
    id: lick.id,
    title: lick.title,
    pose: lick.pose,
    durationMs: lastDelay + 1400,
    events,
  };
}

return { GG_LICKS: GG_LICKS, pickRandomGgLick: pickRandomGgLick };
})();
__m["ui/fretboard.js"] = (() => {
// Telecaster 亮漆枫木指板 + 经典单缺角琴身与双拾音器联动渲染器（v5）
const {noteName} = __m["core/notes.js"];
const {DEFAULT_DEGREES, intervalBetween} = __m["core/theory.js"];
const {pcAt, STRING_COUNT} = __m["core/fretboard-model.js"];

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

function renderFretboard(svg, view, opts) {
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

function showBoxPreview(svg, range) {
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

function setFocusHighlight(svg, predicate) {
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

function pulseMarkerNode(markerEl) {
  if (!markerEl) return;
  const inner = markerEl.querySelector('.marker__inner');
  if (!inner) return;
  inner.classList.remove('is-singing');
  void inner.getBoundingClientRect();
  inner.classList.add('is-singing');
  setTimeout(() => inner.classList.remove('is-singing'), 460);
}

function triggerPluckEffect(svg, string, fret, color = '#0b57d0', transientLabel = '') {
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

function pulseMarkersByPc(svg, pc) {
  svg.querySelectorAll(`.marker[data-pc="${pc}"]:not(.marker--context)`).forEach((m) => pulseMarkerNode(m));
}

function hitTest(event) {
  const pickup = event.target.closest?.('[data-pickup]');
  if (pickup) return { pickup: pickup.dataset.pickup };
  const cell = event.target.closest?.('[data-s]');
  if (!cell) return null;
  return { string: Number(cell.dataset.s), fret: Number(cell.dataset.f) };
}

return { renderFretboard: renderFretboard, showBoxPreview: showBoxPreview, setFocusHighlight: setFocusHighlight, pulseMarkerNode: pulseMarkerNode, triggerPluckEffect: triggerPluckEffect, pulseMarkersByPc: pulseMarkersByPc, hitTest: hitTest };
})();
__m["audio/synth.js"] = (() => {
// 电吉他物理建模 + 拾音器谐振 + 电子管过载 + 弹簧混响合成引擎（纯 Web Audio，零外部音频）
const {midiToFreq} = __m["core/notes.js"];

const TONE_PRESETS = [
  { id: 'neck', label: '琴颈清音', sub: 'Tele Neck Clean' },
  { id: 'twang', label: '琴桥亮音', sub: 'Tele Bridge Twang' },
  { id: 'crunch', label: '微过载', sub: 'Tube Crunch' },
  { id: 'jazz', label: '丝绒爵士', sub: 'Mellow Jazz' },
];

let ctx = null;
let chain = null;
let analyser = null;
let currentTone = 'neck';
const triggerListeners = new Set();
// 缓存不同拾音器拨弦位置的物理弦采样：(toneId:midi) -> AudioBuffer
const bufferCache = new Map();

function onAudioTrigger(fn) {
  triggerListeners.add(fn);
  return () => triggerListeners.delete(fn);
}

/** 读取当前实时音频时域波形（供示波器使用），若未初始化返回 false */
function readWaveform(targetArray) {
  if (!analyser || !ctx || ctx.state !== 'running') return false;
  analyser.getFloatTimeDomainData(targetArray);
  return true;
}

function makeDriveCurve(amount = 0) {
  const n = 8192;
  const curve = new Float32Array(n);
  if (amount <= 0.01) {
    for (let i = 0; i < n; i++) curve[i] = (i * 2) / n - 1;
    return curve;
  }
  const k = amount;
  for (let i = 0; i < n; i++) {
    const x = (i * 2) / n - 1;
    // 微非对称电子管软削波（保留偶次谐波温暖感）
    const asym = x + 0.08 * x * x;
    curve[i] = Math.tanh(asym * k) / Math.tanh(k);
  }
  return curve;
}

function makeSpringReverbImpulse(c) {
  const sr = c.sampleRate;
  const duration = 1.45;
  const len = Math.floor(sr * duration);
  const buf = c.createBuffer(2, len, sr);
  for (let ch = 0; ch < 2; ch++) {
    const d = buf.getChannelData(ch);
    let lp = 0;
    for (let i = 0; i < len; i++) {
      const t = i / sr;
      // 早期箱体反射 + 弹簧混响柔和尾音，经过一阶低通消除金属嘶声
      const env = Math.exp(-t * 3.8) * (1 + 0.25 * Math.sin(t * 48 + ch * 1.3));
      const white = Math.random() * 2 - 1;
      lp = lp * 0.72 + white * 0.28;
      d[i] = lp * env * 0.45;
    }
    // 几个离散早期反射脉冲，增加真实空间感
    for (const ms of [17, 31, 53]) {
      const idx = Math.floor((ms / 1000) * sr) + ch * 37;
      if (idx < len) d[idx] += 0.22;
    }
  }
  return buf;
}

function ensureAudio() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();

    const input = ctx.createGain();

    // 1. 琴体共鸣（低中频温暖度）
    const bodyEq = ctx.createBiquadFilter();
    bodyEq.type = 'peaking';
    bodyEq.frequency.value = 210;
    bodyEq.Q.value = 0.9;

    // 2. 单线圈拾音器特征谐振峰（Pickup Resonance）
    const pickupPeak = ctx.createBiquadFilter();
    pickupPeak.type = 'peaking';

    // 3. 电子管软削波级
    const preGain = ctx.createGain();
    const shaper = ctx.createWaveShaper();
    shaper.oversample = '4x';
    const postGain = ctx.createGain();

    // 4. 12 寸吉他音箱箱体滤波（滤除刺耳极高频与浑浊超低频）
    const cabHighpass = ctx.createBiquadFilter();
    cabHighpass.type = 'highpass';
    cabHighpass.frequency.value = 78;

    const cabLowpass = ctx.createBiquadFilter();
    cabLowpass.type = 'lowpass';

    // 5. 干湿比混响总线 + 轻度压缩防爆音
    const dryGain = ctx.createGain();
    const wetGain = ctx.createGain();
    const convolver = ctx.createConvolver();
    convolver.buffer = makeSpringReverbImpulse(ctx);

    const limiter = ctx.createDynamicsCompressor();
    limiter.threshold.value = -8;
    limiter.knee.value = 12;
    limiter.ratio.value = 6;
    limiter.attack.value = 0.003;
    limiter.release.value = 0.12;

    const master = ctx.createGain();
    master.gain.value = 0.72;

    analyser = ctx.createAnalyser();
    analyser.fftSize = 1024;
    analyser.smoothingTimeConstant = 0.75;

    input
      .connect(bodyEq)
      .connect(pickupPeak)
      .connect(preGain)
      .connect(shaper)
      .connect(postGain)
      .connect(cabHighpass)
      .connect(cabLowpass);

    cabLowpass.connect(dryGain).connect(limiter);
    cabLowpass.connect(convolver).connect(wetGain).connect(limiter);
    limiter.connect(master).connect(analyser).connect(ctx.destination);

    chain = { input, bodyEq, pickupPeak, preGain, shaper, postGain, cabLowpass, dryGain, wetGain };
    applyToneParams(currentTone);
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function applyToneParams(toneId) {
  currentTone = toneId;
  if (!chain || !ctx) return;
  const now = ctx.currentTime;
  const { bodyEq, pickupPeak, preGain, shaper, postGain, cabLowpass, dryGain, wetGain } = chain;

  if (toneId === 'twang') {
    bodyEq.gain.setTargetAtTime(1.2, now, 0.02);
    pickupPeak.frequency.setTargetAtTime(2850, now, 0.02);
    pickupPeak.Q.setTargetAtTime(2.1, now, 0.02);
    pickupPeak.gain.setTargetAtTime(5.2, now, 0.02);
    preGain.gain.setTargetAtTime(1.15, now, 0.02);
    shaper.curve = makeDriveCurve(1.1);
    postGain.gain.setTargetAtTime(0.92, now, 0.02);
    cabLowpass.frequency.setTargetAtTime(5800, now, 0.02);
    cabLowpass.Q.setTargetAtTime(0.75, now, 0.02);
    dryGain.gain.setTargetAtTime(0.84, now, 0.02);
    wetGain.gain.setTargetAtTime(0.24, now, 0.02);
  } else if (toneId === 'crunch') {
    bodyEq.gain.setTargetAtTime(2.8, now, 0.02);
    pickupPeak.frequency.setTargetAtTime(1150, now, 0.02);
    pickupPeak.Q.setTargetAtTime(1.1, now, 0.02);
    pickupPeak.gain.setTargetAtTime(4.5, now, 0.02);
    preGain.gain.setTargetAtTime(2.6, now, 0.02);
    shaper.curve = makeDriveCurve(3.4);
    postGain.gain.setTargetAtTime(0.58, now, 0.02);
    cabLowpass.frequency.setTargetAtTime(3950, now, 0.02);
    cabLowpass.Q.setTargetAtTime(1.05, now, 0.02);
    dryGain.gain.setTargetAtTime(0.82, now, 0.02);
    wetGain.gain.setTargetAtTime(0.28, now, 0.02);
  } else if (toneId === 'jazz') {
    bodyEq.gain.setTargetAtTime(3.6, now, 0.02);
    pickupPeak.frequency.setTargetAtTime(750, now, 0.02);
    pickupPeak.Q.setTargetAtTime(0.8, now, 0.02);
    pickupPeak.gain.setTargetAtTime(2.0, now, 0.02);
    preGain.gain.setTargetAtTime(1.0, now, 0.02);
    shaper.curve = makeDriveCurve(0);
    postGain.gain.setTargetAtTime(1.05, now, 0.02);
    cabLowpass.frequency.setTargetAtTime(1950, now, 0.02);
    cabLowpass.Q.setTargetAtTime(0.65, now, 0.02);
    dryGain.gain.setTargetAtTime(0.78, now, 0.02);
    wetGain.gain.setTargetAtTime(0.32, now, 0.02);
  } else {
    // 默认：Tele Neck 温暖清音
    bodyEq.gain.setTargetAtTime(2.6, now, 0.02);
    pickupPeak.frequency.setTargetAtTime(2250, now, 0.02);
    pickupPeak.Q.setTargetAtTime(1.35, now, 0.02);
    pickupPeak.gain.setTargetAtTime(3.0, now, 0.02);
    preGain.gain.setTargetAtTime(1.08, now, 0.02);
    shaper.curve = makeDriveCurve(0.7);
    postGain.gain.setTargetAtTime(0.95, now, 0.02);
    cabLowpass.frequency.setTargetAtTime(4700, now, 0.02);
    cabLowpass.Q.setTargetAtTime(0.7, now, 0.02);
    dryGain.gain.setTargetAtTime(0.8, now, 0.02);
    wetGain.gain.setTargetAtTime(0.28, now, 0.02);
  }
}

function setTone(toneId) {
  applyToneParams(toneId);
}

/**
 * 改进型扩展 Karplus–Strong 弦合成：
 * 1. 拨片位置梳状激励（模拟拨颈部 vs 琴桥的真实泛音分布）
 * 2. 全通/分数延迟插值校正高把位音准
 * 3. 频率相关阻尼让低音温厚延绵、高音清亮自然
 */
function buildStringBuffer(midi, toneId) {
  const profile = toneId === 'twang' ? 'bright' : toneId === 'jazz' ? 'mellow' : 'warm';
  const key = `${profile}:${midi}`;
  if (bufferCache.has(key)) return bufferCache.get(key);

  const c = ensureAudio();
  const sr = c.sampleRate;
  const freq = midiToFreq(midi);
  const duration = midi < 52 ? 3.1 : 2.6;
  const len = Math.floor(sr * duration);
  const buf = c.createBuffer(1, len, sr);
  const out = buf.getChannelData(0);

  const exactPeriod = sr / freq;
  // 一阶低通环路滤波器带来约 0.5 采样的群延迟，提前补偿确保高把位 100% 准音
  const delaySamples = Math.max(2, exactPeriod - 0.45);
  const N = Math.floor(delaySamples);
  const frac = delaySamples - N;

  // 初始拨弦波形：平滑噪声 + 拨弦点梳状滤波（模拟拨片离开琴弦瞬间的三角驻波）
  const raw = new Float32Array(N + 2);
  const smoothFactor = profile === 'bright' ? 0.28 : profile === 'mellow' ? 0.68 : 0.46;
  let lp = 0;
  for (let i = 0; i < N + 2; i++) {
    const n = Math.random() * 2 - 1;
    lp = lp * smoothFactor + n * (1 - smoothFactor);
    // 叠加轻微基波三角形态，让基音结实饱满不单薄
    const tri = 1 - Math.abs((2 * i) / N - 1) * 2;
    raw[i] = lp * 0.72 + tri * 0.28;
  }

  const pluckRatio = profile === 'bright' ? 0.14 : profile === 'mellow' ? 0.34 : 0.25;
  const combOffset = Math.max(1, Math.floor(N * pluckRatio));
  const ring = new Float32Array(N + 2);
  for (let i = 0; i < N + 2; i++) {
    ring[i] = raw[i] - raw[(i + combOffset) % (N + 1)] * 0.65;
  }

  // 阻尼与亮度参数
  const brightness = profile === 'bright' ? 0.26 : profile === 'mellow' ? 0.52 : 0.36;
  const sustain = Math.min(0.9991, 0.9968 + 0.0021 * Math.min(1, 160 / freq));

  const ringLen = N + 1;
  let wIdx = 0;
  let peak = 0;

  for (let i = 0; i < len; i++) {
    const rIdxA = (wIdx + 1) % ringLen;
    const rIdxB = wIdx;
    // 分数延迟线性插值
    const delayed = ring[rIdxA] * (1 - frac) + ring[rIdxB] * frac;
    const nextDelayed = ring[(rIdxA + 1) % ringLen];
    // 可调亮度低通阻尼
    const filtered = (delayed * (1 - brightness) + nextDelayed * brightness) * sustain;

    // 起始 6ms 拨片擦弦微瞬态（Pick Chirp），增加真实琴感
    let pickTransient = 0;
    if (i < sr * 0.006 && profile !== 'mellow') {
      const pEnv = 1 - i / (sr * 0.006);
      pickTransient = (Math.random() * 2 - 1) * pEnv * (profile === 'bright' ? 0.22 : 0.11);
    }

    const sample = delayed + pickTransient;
    out[i] = sample;
    ring[wIdx] = filtered;
    wIdx = (wIdx + 1) % ringLen;
    const abs = Math.abs(sample);
    if (abs > peak) peak = abs;
  }

  if (peak > 0) {
    const norm = 0.92 / peak;
    for (let i = 0; i < len; i++) out[i] *= norm;
  }

  bufferCache.set(key, buf);
  return buf;
}

function play(midi, { delay = 0, gain = 0.78 } = {}) {
  const c = ensureAudio();
  if (!c || !chain) return;
  const buf = buildStringBuffer(midi, currentTone);
  const src = c.createBufferSource();
  src.buffer = buf;

  const g = c.createGain();
  const t = c.currentTime + delay;
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(gain, t + 0.003);
  g.gain.exponentialRampToValueAtTime(0.0008, t + buf.duration - 0.03);

  src.connect(g).connect(chain.input);
  src.start(t);
  src.stop(t + buf.duration);
  triggerListeners.forEach((fn) => fn({ midi, delay }));
}

function playSequence(midis, { gap = 0.24 } = {}) {
  midis.forEach((m, i) => play(m, { delay: i * gap, gain: 0.72 }));
}

function strum(midis, { gap = 0.038 } = {}) {
  [...midis].sort((a, b) => a - b).forEach((m, i) => play(m, { delay: i * gap, gain: 0.56 }));
}

return { TONE_PRESETS: TONE_PRESETS, onAudioTrigger: onAudioTrigger, readWaveform: readWaveform, setTone: setTone, play: play, playSequence: playSequence, strum: strum };
})();
__m["ui/oscilloscope.js"] = (() => {
// 实时电吉他声波示波器微件（平时静默零功耗，拨弦瞬间唤醒 60fps 真实驻波绘制）
const {readWaveform} = __m["audio/synth.js"];

const buf = new Float32Array(1024);
let rafId = 0;
let idleFrames = 0;
let canvasEl = null;

function drawIdleLine(ctx2d, w, h, color) {
  ctx2d.clearRect(0, 0, w, h);
  ctx2d.beginPath();
  ctx2d.strokeStyle = color;
  ctx2d.globalAlpha = 0.28;
  ctx2d.lineWidth = 1.4;
  ctx2d.moveTo(0, h / 2);
  ctx2d.lineTo(w, h / 2);
  ctx2d.stroke();
  ctx2d.globalAlpha = 1;
}

function attachOscilloscope(canvas) {
  canvasEl = canvas;
  if (!canvasEl) return;
  renderStatic();
}

function syncCanvasSize(canvas) {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const rect = canvas.getBoundingClientRect();
  const w = Math.max(160, Math.round(rect.width || 200));
  const h = Math.max(32, Math.round(rect.height || 38));
  if (canvas.width !== w * dpr || canvas.height !== h * dpr) {
    canvas.width = w * dpr;
    canvas.height = h * dpr;
  }
  const ctx2d = canvas.getContext('2d');
  ctx2d.setTransform(dpr, 0, 0, dpr, 0, 0);
  return { ctx2d, w, h };
}

function strokeColor() {
  const dark = document.documentElement.getAttribute('data-theme') === 'dark';
  return dark ? '#e8836b' : '#b8372c';
}

function renderStatic() {
  if (!canvasEl) return;
  const { ctx2d, w, h } = syncCanvasSize(canvasEl);
  drawIdleLine(ctx2d, w, h, strokeColor());
}

function wakeOscilloscope() {
  if (!canvasEl) return;
  idleFrames = 0;
  if (rafId) return;

  const loop = () => {
    if (!canvasEl) {
      rafId = 0;
      return;
    }
    const { ctx2d, w, h } = syncCanvasSize(canvasEl);
    const col = strokeColor();
    const ok = readWaveform(buf);

    if (!ok) {
      drawIdleLine(ctx2d, w, h, col);
      rafId = 0;
      return;
    }

    // 计算均方根振幅并寻找上升过零点做稳相触发（波形不乱跑，像真示波器锁定基频！）
    let sumSq = 0;
    let triggerIdx = 0;
    let foundZero = false;
    for (let i = 1; i < 512; i++) {
      const v = buf[i];
      sumSq += v * v;
      if (!foundZero && buf[i - 1] < 0 && v >= 0) {
        triggerIdx = i;
        foundZero = true;
      }
    }
    const rms = Math.sqrt(sumSq / 512);
    if (rms < 0.0018) {
      idleFrames += 1;
    } else {
      idleFrames = 0;
    }

    ctx2d.clearRect(0, 0, w, h);

    // 柔和发光底线
    const samplesToDraw = 380;
    const mid = h / 2;
    const gain = Math.min(h * 0.44, h * 0.92);

    ctx2d.beginPath();
    for (let i = 0; i < samplesToDraw; i++) {
      const x = (i / (samplesToDraw - 1)) * w;
      // 两端汉宁包络窗收口，让波形左右边缘优雅归零不截断
      const win = Math.sin((i / (samplesToDraw - 1)) * Math.PI);
      const sample = buf[triggerIdx + i] || 0;
      const y = mid - sample * gain * win;
      if (i === 0) ctx2d.moveTo(x, y);
      else ctx2d.lineTo(x, y);
    }
    ctx2d.strokeStyle = col;
    ctx2d.lineWidth = 1.8;
    ctx2d.lineJoin = 'round';
    ctx2d.lineCap = 'round';
    ctx2d.stroke();

    if (idleFrames > 28) {
      drawIdleLine(ctx2d, w, h, col);
      rafId = 0;
      return;
    }
    rafId = requestAnimationFrame(loop);
  };

  rafId = requestAnimationFrame(loop);
}

return { attachOscilloscope: attachOscilloscope, renderStatic: renderStatic, wakeOscilloscope: wakeOscilloscope };
})();
__m["data/maestro-banter.js"] = (() => {
// 三宗师（Ted Greene · Guthrie Govan · Eric Johnson）海量情境点评与互动题词库
// 采用洗牌不重复抽签器（Shuffle Bag）：同一分类下的所有台词全部轮完一遍前绝不重复！

const bags = new Map();

function pickFromBag(key, list) {
  if (!list || !list.length) return null;
  let bag = bags.get(key);
  if (!bag || !bag.length) {
    // Fisher-Yates 洗牌
    bag = [...list];
    for (let i = bag.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [bag[i], bag[j]] = [bag[j], bag[i]];
    }
    bags.set(key, bag);
  }
  return bag.pop();
}

// 每条语录：{ who: 'ted' | 'guthrie' | 'eric', text: '...', pose?: '...', reply?: { who, text, delay? } }
const BANTER_DB = {
  // ==================== CAGED 五大指型专属深度点评 ====================
  shape_C: [
    { who: 'ted', pose: 'stretch', text: 'C 形是弹和弦旋律的宝藏，1–3 弦就在指尖下，内声部最好走半音 📖' },
    { who: 'ted', pose: 'ponder', text: '按 C 形和弦时不用死抓 5 根弦，只取高音四根弦就是极美的 Drop-2！' },
    { who: 'guthrie', pose: 'slide', text: 'C 形往右滑两品直接无缝接进 A 形，别让食指把你锁在原地 ⚡' },
    { who: 'guthrie', pose: 'tap', text: 'C 形里藏着超顺手的斜向大七琶音，右手在高八度点一下试试？' },
    { who: 'eric', pose: 'dover', text: '我在《Manhattan》里最爱把 C 形拆成跨弦分解，高音像水晶一样透 ♪' },
    { who: 'eric', pose: 'violin', text: 'C 形 2 弦上的根音非常适合接滑音揉弦，音色比 1 弦更厚实！', reply: { who: 'ted', text: '没错，2 弦是歌唱感最暖的一根弦 ✦' } },
    { who: 'ted', pose: 'baroque', text: 'C 形低音在 5 弦，右手拇指交替拨 5、4 弦就能弹出巴洛克低音线条。' },
    { who: 'guthrie', pose: 'groove', text: 'C 形如果横按觉得别扭，记住你只需要看清 5 弦和 2 弦那两个根音锚点！' },
  ],

  shape_A: [
    { who: 'eric', pose: 'violin', text: 'A 形是我弹开离十度和弦（1·5·10）的大本营，把三音翻高八度巨好听 ♪', reply: { who: 'ted', text: '开离十度一响，整个空间都亮起来了 📖' } },
    { who: 'ted', pose: 'stretch', text: 'A 形把三音放在 2 弦上，弹抒情曲时指尖稍微倾斜就能突出甜美旋律。' },
    { who: 'ted', pose: 'ponder', text: '试试把 A 形 2 弦抬高一品变 sus4、放低两品变 sus2，和弦立刻会呼吸！' },
    { who: 'guthrie', pose: 'slide', text: '从 A 形 3 弦一路滑向 G 形，是整条琴颈最顺滑的中把位高速公路 ⚡' },
    { who: 'guthrie', pose: 'tap', text: '小调里这个把位就是第四把位，补一个大六度进去秒变地道 Dorian！' },
    { who: 'eric', pose: 'dover', text: 'A 形五声在 1、2、3 弦全是相隔两品的对称格，弹五连音瀑布超顺手！' },
    { who: 'ted', pose: 'baroque', text: '无名指小横按 2、3、4 弦时留出 1 弦空隙，五音和根音会交织得很漂亮。' },
  ],

  shape_G: [
    { who: 'guthrie', pose: 'groove', text: '全横按 G 形？那是中世纪指力酷刑哈哈，拆成上下两半用才是聪明人 ⚡', reply: { who: 'ted', text: '哈哈我弹了一辈子也只抓其中四根弦 😄' } },
    { who: 'ted', pose: 'stretch', text: 'G 形最迷人的是 6 弦低音配 2、3、4 弦开放三和弦，像钢琴左手十度伴奏！' },
    { who: 'eric', pose: 'dover', text: 'G 形五声其实就是关系小调最经典的「第一把位」，摇滚史上无数神 Solo 都在这 ♪' },
    { who: 'eric', pose: 'violin', text: '在 G 形 3 弦推全音再接 1、2 弦双音，就是最纯正的德州布鲁斯摇滚味！' },
    { who: 'ted', pose: 'harmonics', text: 'G 形中间 2、3、4 弦同品一字排开，右手在 12 品后点竖琴泛音最方便 ✦' },
    { who: 'guthrie', pose: 'tap', text: 'G 形两边跨度宽，最适合左手锤钩配合右手点弦拉出大音程跳跃！' },
  ],

  shape_E: [
    { who: 'eric', pose: 'dover', text: 'E 形把位！《Cliffs of Dover》的五声下行瀑布在这儿弹颗粒感最棒 ♪' },
    { who: 'ted', pose: 'ponder', text: '别总弹六根弦死板大横按，只取 6、4、3、2 弦，爵士味瞬间就出来了 📖' },
    { who: 'guthrie', pose: 'slide', text: 'E 形是所有吉他手的快乐老家——试着从这儿斜着一路滑进右边的 D 形 ⚡' },
    { who: 'guthrie', pose: 'bend', text: '在 E 形把位的三音前半音轻轻做个四分之一音微推弦，味道立刻变野！' },
    { who: 'ted', pose: 'baroque', text: 'E 形 6 弦和 1 弦都是根音，高低八度呼应做对位再直观不过了。' },
    { who: 'eric', pose: 'violin', text: 'E 形只取高音四根弦的小三和弦块，混在快速单音跑动里特别有立体感！' },
    { who: 'ted', pose: 'stretch', text: '把 E 形食指横按松开，只按四声部壳状和弦（Shell Voicing），左手轻松十倍。' },
  ],

  shape_D: [
    { who: 'guthrie', pose: 'tap', text: '注意看 D 形 2 弦往右歪了一格！交完这笔“B弦税”，全指板几何就通透了 ⚡', reply: { who: 'ted', text: '正因这处大三度调弦，吉他和声才如此奇妙 📖' } },
    { who: 'ted', pose: 'harmonics', text: 'D 形集中在高音四根弦，像清脆的小钟琴，最适合放在乐句结尾做点缀 ✦' },
    { who: 'eric', pose: 'violin', text: 'D 形 2 弦上的根音揉弦最有“小提琴歌唱感”，闭上眼听那个泛音延绵 ♪' },
    { who: 'ted', pose: 'stretch', text: '把 D 形往高把位平移，加进 4 弦空弦或低音弦，就能拼出极梦幻的九和弦！' },
    { who: 'guthrie', pose: 'slide', text: 'D 形再往右一步就接回 C 形啦——恭喜你打通完整一圈 CAGED 循环！' },
    { who: 'eric', pose: 'dover', text: '在 D 形高音三根弦上做跨弦六度跳跃，清音下像溪水一样清亮。' },
  ],

  // ==================== 图层与视野切换 ====================
  layer_pentatonic: [
    { who: 'eric', pose: 'dover', text: '五声音阶抽掉了半音尖锐感，怎么弹都和谐，试着每五个音一组打破惯性 ♪' },
    { who: 'guthrie', pose: 'slide', text: '五声是最结实的骨架！等熟了之后随时往两个音中间塞半音经过音加点辣味 ⚡' },
    { who: 'ted', pose: 'ponder', text: '试着把五声音阶里相邻弦的音同时抓响，全是现代感十足的四度与大二度叠置 📖' },
  ],

  layer_scale: [
    { who: 'ted', pose: 'baroque', text: '完整七声音阶补齐了 4 度和 7 度，和声的倾向性与半音导音全活过来了 📖' },
    { who: 'guthrie', pose: 'tap', text: '七声音阶别只顾着从头爬到尾，试试隔一个音跳着弹（三度模进），旋律感翻倍 ⚡' },
    { who: 'eric', pose: 'violin', text: '在五声骨架上轻轻点缀一两个七声特征音（比如大七或六度），色彩最迷人 ♪' },
  ],

  layer_chord: [
    { who: 'ted', pose: 'stretch', text: '记住：每一个和弦指型都不必全按满，挑出 3 个音就是超好用的小三和弦块 📖' },
    { who: 'eric', pose: 'sit', text: '先在脑子里钉死这几个和弦骨架音，Solo 收尾随便落在一个上面都稳稳当当 ♪' },
    { who: 'guthrie', pose: 'groove', text: '和弦音就是即兴时的“安全降落伞”，伴奏怎么变你都能精准踩点 ⚡' },
  ],

  layer_arpeggio: [
    { who: 'eric', pose: 'dover', text: '把位琶音别顺着挨根弦扫，试试跳开一根弦弹，立马变成宽银幕电影感 ♪' },
    { who: 'guthrie', pose: 'tap', text: '琶音配右手高八度点弦，颗粒感比扫拨干净又有现代融合味 ⚡' },
    { who: 'ted', pose: 'harmonics', text: '琶音就是流动的和弦，试着让前一个音保留延音叠进下一个音里 ✦' },
  ],

  overview_on: [
    { who: 'guthrie', pose: 'slide', text: '全景视野开启！试着找一条从 2 品一路斜飞到 17 品的对角线高速公路 ⚡' },
    { who: 'ted', pose: 'ponder', text: '看，五个把位像拼图一样严丝合缝咬合在一起，整块指板其实是一体的 📖' },
    { who: 'eric', pose: 'stroll', text: '横向打通指板之后，换把位滑音那一瞬间的音色变化最迷人了 ♪' },
  ],

  neighbors_on: [
    { who: 'guthrie', pose: 'groove', text: '瞄一眼旁边的淡影音符，随时准备一脚油门滑进隔壁把位 ⚡' },
    { who: 'eric', pose: 'dover', text: '把位交界处的那两颗邻近音，正是跨把位连复段最好的跳板 ♪' },
  ],

  // ==================== 标注模式（音名/音级/呼吸/盲记） ====================
  label_degree: [
    { who: 'ted', pose: 'ponder', text: '看音级学指板是最高效的路子！1·3·5 的几何关系在任何调都永远不变 📖' },
    { who: 'guthrie', pose: 'tap', text: '耳朵听到的色彩其实是音级——认准 3 音和 7 音，你就握住了和声方向盘 ⚡' },
    { who: 'eric', pose: 'sit', text: '盯住红色的 1 级根音做锚点，周围的 2、3、5、6 自然就长在手上了 ♪' },
  ],

  label_breathe: [
    { who: 'ted', pose: 'harmonics', text: '一呼一吸之间把音名和音级叠印进脑海，这个练法深得我心 ✦', reply: { who: 'guthrie', text: '简直像给大脑装了双语字幕 ⚡' } },
    { who: 'eric', pose: 'violin', text: '目光定在一个圆点上静看两次呼吸，音名与度数就自然合二为一了 ♪' },
  ],

  label_none: [
    { who: 'guthrie', pose: 'bend', text: '盲记模式！扔掉拐杖靠耳朵和肌肉记忆走钢丝，这才是真功夫时刻 ⚡' },
    { who: 'ted', pose: 'ponder', text: '不看字的时候，试着每按一个点先在心里唱出它的音名再拨响验证 📖' },
    { who: 'eric', pose: 'sit', text: '闭上视觉提示，注意力全回到触弦手感和音高共鸣上吧 ♪' },
  ],

  label_note: [
    { who: 'ted', pose: 'stretch', text: '记音名先抓稳 C D E F G A B 七个自然音，升降音靠半音邻居顺藤摸瓜就行 📖' },
  ],

  // ==================== 调性、五度圈与音色切换 ====================
  relative_switch: [
    { who: 'ted', pose: 'baroque', text: '妙极了！关系大小调共享完全相同的音集，只是主音引力中心搬了家 📖' },
    { who: 'guthrie', pose: 'slide', text: '看指板：圆点位置一颗没动，换个根音重心，阳光大调秒变深邃小调 ⚡' },
    { who: 'eric', pose: 'dover', text: '我弹大调时最爱用关系小调的五声指型来切入，一招两用 ♪' },
  ],

  key_change: [
    { who: 'ted', pose: 'ponder', text: '每换一个新调，先花三秒钟在 6、5、4 弦上把新根音钉牢 📖' },
    { who: 'guthrie', pose: 'groove', text: '顺着五度圈每天换一个调练同一条乐句，半个月指板就彻底无死角了 ⚡' },
    { who: 'eric', pose: 'sit', text: '不同的调在吉他空弦共鸣下的泛音脾气完全不一样，细听它的色彩 ♪' },
    { who: 'ted', pose: 'stretch', text: '试着不挪手的位置，在同一个 5–8 品区间里直接弹出新调的把位！' },
  ],

  tone_neck: [
    { who: 'ted', pose: 'ponder', text: 'Tele 琴颈拾音器温润如玉，弹密集大七、九和弦层次最清晰了 📖' },
    { who: 'eric', pose: 'sit', text: '干净温厚的前拾音器清音，加一点点弹簧混响就像泡在温水里一样舒服 ♪' },
  ],

  tone_twang: [
    { who: 'guthrie', pose: 'tap', text: '斜置琴桥单线圈那股清脆咬劲出来了！混合拨弦鸡皮疙瘩都起来了 ⚡' },
    { who: 'ted', pose: 'baroque', text: '这颗斜置琴桥让低音弦紧实、高音弦透亮，Leo Fender 当年真是天才设计 📖' },
  ],

  tone_crunch: [
    { who: 'eric', pose: 'violin', text: '甜润的电子管微过载！右手轻拨是清音，重挖下去就有小提琴般的歌唱延音 ♪', reply: { who: 'guthrie', text: '记得检查是不是那节祖传碱性 9V 电池 😂' } },
    { who: 'guthrie', pose: 'bend', text: '微过载最诚实了，既给足延音又保留全部右手触弦动态 ⚡' },
  ],

  tone_jazz: [
    { who: 'ted', pose: 'ponder', text: '关小一点高频毛刺，整个世界都安静下来，最适合深夜一个人慢慢品和弦 📖' },
    { who: 'eric', pose: 'violin', text: '丝绒一样的暗音色！配合高把位柔和拨弦，爵士管乐感拉满 ♪' },
  ],

  // ==================== 音阶/和弦/转位/练习工作区切换 ====================
  harmony_scale: [
    { who: 'guthrie', pose: 'slide', text: '试试切到利底亚（Lydian）或多利亚（Dorian），感受那颗特征音点亮全场的瞬间 ⚡' },
    { who: 'ted', pose: 'ponder', text: '研究新音阶时，先看它跟自然大调或小调差了哪一颗音，一下就记住了 📖' },
  ],

  harmony_chord: [
    { who: 'ted', pose: 'stretch', text: '在任意 4 品窗口里挑出 1、3、7 级再加一颗延伸音，你自己就是和弦化学家 📖' },
    { who: 'eric', pose: 'sit', text: '试听一下 maj9 和 m9，把音程拉开排布比挤在一起好听十倍 ♪' },
  ],

  harmony_triads: [
    { who: 'ted', pose: 'baroque', text: '相邻三根弦的三和弦转位，是全指板伴奏和即兴最核心的黄金积木 📖', reply: { who: 'eric', text: '把中间那个音翻高八度，就是我的招牌开离三和弦 ♪' } },
    { who: 'guthrie', pose: 'tap', text: '顺着一组弦把原位 → 一转 → 二转连起来弹，你会突然看懂整张指板地图 ⚡' },
  ],

  mode_fretmap: [
    { who: 'guthrie', pose: 'tap', text: '记住黄金定律：只要跨过 3 弦与 2 弦之间那道沟，所有音程形状统统往高品 +1 ⚡' },
    { who: 'ted', pose: 'ponder', text: '随便点一个品格当圆心，观察它周围的八度、三度和五度，指板几何一目了然 📖' },
  ],

  mode_quiz: [
    { who: 'guthrie', pose: 'groove', text: '上考场啦！别慌，先从 0–5 品自然音练起，稳扎稳打反应最快 ⚡' },
    { who: 'eric', pose: 'sit', text: '放松肩膀深呼吸，在脑海里先看到把位轮廓再落手 ♪' },
    { who: 'ted', pose: 'ponder', text: '错一题反而印象最深，慢就是顺，顺就是快 📖' },
  ],

  // ==================== 日常待机闲聊（每隔二十多秒偶尔冒一句，鲜活陪伴感） ====================
  idle_chatter: [
    { who: 'ted', pose: 'ponder', text: '练累了就慢下来弹几个空灵的大七和弦，让耳朵享受一会儿余音 📖' },
    { who: 'guthrie', pose: 'groove', text: '不存在“弹错的音”，只要你坚定地往半音邻居滑过去，它就是爵士经过音 ⚡' },
    { who: 'eric', pose: 'sit', text: '右手拨片倾斜一点点擦过琴弦，泛音会比平着拨圆润得多 ♪' },
    { who: 'ted', pose: 'harmonics', text: '试着点一下我或者旁边这两位老友，给你露一手压箱底的小乐句 ✦' },
    { who: 'guthrie', pose: 'slide', text: '点右上角的「⚡ 对琴」，看咱们三个老家伙给你来一场四回合切磋！' },
    { who: 'eric', pose: 'violin', text: '小拇指别躲在指板下面偷懒，让它贴近品丝随时待命 ♪' },
    { who: 'ted', pose: 'baroque', text: '好听的声部连接就像四个人合唱，每个人只轻轻挪动半音或全音 📖' },
    { who: 'guthrie', pose: 'tap', text: '同一个音在 1 弦 5 品和 2 弦 10 品音色截然不同，多对比试试 ⚡' },
  ],
};

function pickCommentary(category) {
  return pickFromBag(category, BANTER_DB[category]);
}

return { BANTER_DB: BANTER_DB, pickCommentary: pickCommentary };
})();
__m["ui/rocker.js"] = (() => {
// 舞台屋顶三宗师常驻陪伴系统 + 丰富日常小动作状态机 + 操作情境互动点评 + 四回合对琴剧场
const {pickCommentary} = __m["data/maestro-banter.js"];

const TG_IDLE = ['idle-peer', 'idle-glasses', 'idle-hum', 'idle-tapfoot'];
const TG_ALL  = ['stretch', 'baroque', 'harmonics', 'ponder', ...TG_IDLE];

const GG_IDLE = ['idle-beard', 'idle-hair', 'idle-noodle', 'idle-groove'];
const GG_ALL  = ['slide', 'tap', 'bend', 'groove', ...GG_IDLE];

const EJ_IDLE = ['idle-sit', 'idle-ear', 'idle-tune', 'idle-stroll'];
const EJ_ALL  = ['dover', 'violin', 'sit', 'stroll', ...EJ_IDLE];

function ejSvgMarkup() {
  return `
  <div class="maestro-bubble" hidden></div>
  <svg class="ej-svg" viewBox="0 0 120 96" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
    <g class="ej-notes">
      <text class="ej-note ej-note--1" x="86" y="24">♪</text>
      <text class="ej-note ej-note--2" x="100" y="15">♫</text>
    </g>
    <ellipse class="ej-shadow" cx="56" cy="91" rx="20" ry="3"/>
    <g class="ej-rig">
      <g class="ej-legs ej-legs--stand">
        <path class="ej-limb ej-leg-l" d="M50,62 L45,88 L39,89"/>
        <path class="ej-limb ej-leg-r" d="M61,62 L66,88 L73,89"/>
      </g>
      <g class="ej-legs ej-legs--sit">
        <path class="ej-limb ej-sit-l" d="M50,63 L42,76 L44,91 L39,92"/>
        <path class="ej-limb ej-sit-r" d="M60,63 L67,76 L64,90 L70,91"/>
      </g>
      <g class="ej-upper">
        <path class="ej-jacket" d="M43,38 Q55,35 67,38 L65,64 L45,64 Z"/>
        <path class="ej-shirt" d="M51,37 L55,47 L59,37 Z"/>
        <path class="ej-strap" d="M46,38 L62,56"/>
        <g class="ej-head">
          <circle class="ej-face" cx="55" cy="24" r="10.5"/>
          <path class="ej-eye ej-eye--open" d="M51.5,24.5 Q52.5,23.5 53.5,24.5 M57.5,24.5 Q58.5,23.5 59.5,24.5"/>
          <path class="ej-eye ej-eye--bliss" d="M51,24 Q52.5,25.8 54,24 M57,24 Q58.5,25.8 60,24"/>
          <path class="ej-smile" d="M53.2,28.5 Q55.5,30 57.8,28.3"/>
          <path class="ej-hair" d="M43.5,25 C42,16 48,11 56,11.5 C64,12 68.5,17 67,25.5 C65.5,20.5 62,17.5 57.5,17 C54,20.5 48.5,21.5 43.5,25 Z"/>
          <path class="ej-hair-line" d="M57,12.5 Q54,16.5 49,19"/>
        </g>
        <g class="ej-guitar">
          <path class="ej-gbody" d="M36,50 C36,44 43,43 49,45 L58,46 C62,46.5 63,51 59,53 C56,54 57,57 53,58 L41,58 C36,57.5 36,54 36,50 Z"/>
          <path class="ej-gpickguard" d="M44,47 L55,47.5 L54,54 L44,53.5 Z"/>
          <line class="ej-gneck" x1="56" y1="49.5" x2="88" y2="41.5"/>
          <path class="ej-ghead" d="M87,41.8 L94,39.2 L95,42.2 L88,43.2 Z"/>
          <line class="ej-gstring" x1="41" y1="51.5" x2="88" y2="41.5"/>
          <g class="ej-hand-fretting">
            <path class="ej-arm" d="M64,41 Q70,48 73,45"/>
            <circle class="ej-hand" cx="74" cy="45" r="2.8"/>
          </g>
        </g>
        <g class="ej-arm-picking">
          <path class="ej-arm" d="M44,41 Q38,48 46,51"/>
          <rect class="ej-cuff" x="40" y="45" width="4.5" height="3" rx="1" transform="rotate(-18 42 46)"/>
          <circle class="ej-hand" cx="47.5" cy="51.5" r="2.7"/>
        </g>
      </g>
    </g>
  </svg>`;
}

function tgSvgMarkup() {
  return `
  <div class="maestro-bubble" hidden></div>
  <svg class="tg-svg" viewBox="0 0 124 98" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
    <g class="tg-notes">
      <text class="tg-note tg-note--1" x="86" y="20">✦</text>
      <text class="tg-note tg-note--2" x="99" y="13">♪</text>
    </g>
    <g class="tg-rig">
      <g class="tg-legs">
        <path class="ej-limb tg-sit-l" d="M51,63 L43,77 L45,91 L40,92"/>
        <path class="ej-limb tg-sit-r" d="M61,63 L69,77 L67,90 L73,91"/>
      </g>
      <g class="tg-upper">
        <path class="tg-sweater" d="M42,38 Q56,35 69,39 L67,65 L44,65 Z"/>
        <path class="ej-shirt" d="M51.5,37.5 L56,45.5 L60.5,37.5 Z"/>
        <line class="tg-knit-line" x1="56" y1="45.5" x2="56" y2="64"/>
        <g class="tg-head">
          <path class="tg-hair-back" d="M42,24 C39,19 42,12 49,11 C54,9.5 62,10 66,13 C71,17 71,24 67.5,27 C66,22 44,22 42,24 Z"/>
          <circle class="ej-face" cx="56" cy="24.5" r="10.6"/>
          <path class="tg-hair" d="M44.5,21.5 C45,14.5 51,12 57,12.5 C63,12.8 67.5,16 67,22 C63.5,18.5 59.5,17.8 55.5,18.5 C51.5,17.8 47.5,19 44.5,21.5 Z"/>
          <g class="tg-glasses">
            <circle cx="52" cy="24.6" r="3.4"/>
            <circle cx="60.2" cy="24.6" r="3.4"/>
            <line x1="55.4" y1="24.4" x2="56.8" y2="24.4"/>
            <line x1="46" y1="23.8" x2="48.6" y2="24.4"/>
            <line x1="63.6" y1="24.4" x2="66.2" y2="23.8"/>
          </g>
          <circle class="tg-pupil" cx="52.3" cy="25" r="0.95"/>
          <circle class="tg-pupil" cx="60.5" cy="25" r="0.95"/>
          <path class="ej-smile" d="M53.2,29.5 Q56.2,31.4 59.2,29.3"/>
        </g>
        <g class="tg-guitar">
          <path class="tg-tele-body" d="M36,53 C35.5,46.5 41.5,44.5 48,46 L57,46.5 C61,46.5 61.5,50.5 58.5,52.5 C56.5,53.8 57.5,57.5 53.5,58.5 L40.5,59.5 C36.5,59.2 36,56.5 36,53 Z"/>
          <path class="tg-tele-pg" d="M44.5,47.5 L55.5,47.5 L54.5,54.5 L44,54.5 Z"/>
          <rect x="39" y="50" width="3.8" height="6.5" rx="0.8" fill="#cbd5e1"/>
          <line class="tg-tele-neck" x1="55" y1="49" x2="88" y2="34"/>
          <path class="tg-tele-head" d="M87.5,34.2 L94.5,30.5 L95.5,33.2 L88.5,35.8 Z"/>
          <line class="ej-gstring" x1="40" y1="53" x2="88" y2="34"/>
          <g class="tg-hand-chord">
            <path class="ej-arm" d="M65,41 Q72,46 75,40.5"/>
            <circle class="ej-hand" cx="75.8" cy="40" r="3"/>
          </g>
        </g>
        <g class="tg-arm-pluck">
          <path class="ej-arm" d="M43.5,42 Q38,50 47.5,52"/>
          <circle class="ej-hand" cx="48.5" cy="52" r="2.9"/>
        </g>
      </g>
    </g>
  </svg>`;
}

function ggSvgMarkup() {
  return `
  <div class="maestro-bubble" hidden></div>
  <svg class="gg-svg" viewBox="0 0 124 96" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
    <g class="gg-notes">
      <text class="gg-note gg-note--1" x="88" y="21">⚡</text>
      <text class="gg-note gg-note--2" x="102" y="13">♫</text>
    </g>
    <ellipse class="ej-shadow" cx="56" cy="91" rx="21" ry="3"/>
    <g class="gg-rig">
      <g class="gg-legs">
        <path class="ej-limb gg-leg-l" d="M49,62 L43,88 L37,89"/>
        <path class="ej-limb gg-leg-r" d="M61,62 L67,88 L74,89"/>
      </g>
      <g class="gg-upper">
        <path class="gg-mane-back" d="M41,22 C36,28 35,39 39,46 C44,44 66,44 71,46 C75,39 74,28 69,22 Z"/>
        <path class="gg-tee" d="M42,39 Q55,36 68,39 L65,63 L45,63 Z"/>
        <path class="ej-strap" d="M46,39 L62,55"/>
        <g class="gg-head">
          <circle class="ej-face" cx="55" cy="24" r="10.4"/>
          <path class="gg-brow" d="M49.5,20.5 Q52,19 54,20.5 M57,20.2 Q59.5,18.8 61.5,20.5"/>
          <circle class="tg-pupil" cx="52" cy="23.5" r="1.15"/>
          <circle class="tg-pupil" cx="59" cy="23.5" r="1.15"/>
          <path class="gg-beard" d="M45,25.5 C45,32.5 50,36.5 55,36.5 C60,36.5 65,32.5 65,25.5 C62.5,27.5 59.5,27 55,27 C50.5,27 47.5,27.5 45,25.5 Z"/>
          <path class="gg-smile-light" d="M52.5,29.5 Q55,31.2 57.5,29.5"/>
          <path class="gg-mane-front" d="M55,13 C47,12.5 41,18 40,29 C41,34 40,39 42.5,42 C44.5,35 44.5,24 47.5,19 C50,16.5 53,15.5 55,15.5 C57,15.5 60,16.5 62.5,19 C65.5,24 65.5,35 67.5,42 C70,39 69,34 70,29 C69,18 63,12.5 55,13 Z"/>
        </g>
        <g class="gg-guitar">
          <path class="gg-strat-body" d="M36,51 C36,45 42,44 48,46 L59,45 C63,44.5 63,47.5 59.5,49 C57,50 58,53 61,54.5 C62.5,55.5 60,58 55,58 L41,58.5 C36.5,58 36,55 36,51 Z"/>
          <rect x="44" y="48.5" width="3.5" height="6.5" rx="1" fill="#18181b"/>
          <rect x="52" y="48.5" width="3.5" height="6.5" rx="1" fill="#18181b"/>
          <line class="gg-roasted-neck" x1="56" y1="49.5" x2="90" y2="40"/>
          <path class="gg-roasted-head" d="M89.5,40.2 L96.5,38 L97,41 L90,42 Z"/>
          <line class="ej-gstring" x1="40" y1="52" x2="90" y2="40"/>
          <g class="gg-hand-left">
            <path class="ej-arm" d="M65,41 Q71,48 75,44"/>
            <circle class="ej-hand" cx="76" cy="43.8" r="2.8"/>
          </g>
        </g>
        <g class="gg-arm-right">
          <path class="ej-arm" d="M43,41 Q37,49 47,51.5"/>
          <circle class="ej-hand" cx="48" cy="51.5" r="2.8"/>
        </g>
      </g>
    </g>
  </svg>`;
}

function mountPermanentMaestro(hostEl, { className, title, markup, allPoses, idlePoses, defaultPose, onPlayLick }) {
  const actor = document.createElement('div');
  actor.className = `${className} is-onstage`;
  actor.setAttribute('role', 'button');
  actor.setAttribute('tabindex', '0');
  actor.setAttribute('title', title);
  actor.innerHTML = markup;
  hostEl.appendChild(actor);

  const bubble = actor.querySelector('.maestro-bubble');
  let visible = true;
  let busyUntil = 0; // Solo 或刚说完话期间，暂停随机待机动作覆盖
  let currentPose = defaultPose;
  let idleTimer = 0;
  let bubbleTimer = 0;
  let roleTimer = 0;

  function setPose(pose) {
    currentPose = allPoses.includes(pose) ? pose : defaultPose;
    allPoses.forEach((p) => actor.classList.toggle(`pose--${p}`, p === currentPose));
  }

  function setRoleState(role) {
    actor.classList.toggle('is-soloing', role === 'soloing');
    actor.classList.toggle('is-listening', role === 'listening');
    actor.classList.toggle('is-talking', role === 'talking');
  }

  function showBubble(text, ms = 4200) {
    if (!bubble || !text || !visible) return;
    bubble.textContent = text;
    bubble.hidden = false;
    bubble.classList.remove('is-pop');
    void bubble.offsetWidth;
    bubble.classList.add('is-pop');
    clearTimeout(bubbleTimer);
    bubbleTimer = setTimeout(() => {
      bubble.hidden = true;
      actor.classList.remove('is-talking');
    }, ms);
  }

  function clearBubble() {
    clearTimeout(bubbleTimer);
    if (bubble) bubble.hidden = true;
    actor.classList.remove('is-talking');
  }

  // 独立自主日常小动作循环：每隔 4.2–8.2 秒自然换一个鲜活小动作（推眼镜、摸胡子、侧耳听音、拧弦钮、晃腿…）
  function scheduleIdleFidget() {
    clearTimeout(idleTimer);
    const wait = 4200 + Math.random() * 4000;
    idleTimer = setTimeout(() => {
      if (visible && Date.now() >= busyUntil && !actor.classList.contains('is-soloing') && !actor.classList.contains('is-listening')) {
        const pool = idlePoses.filter((p) => p !== currentPose);
        const next = pool[Math.floor(Math.random() * pool.length)] || idlePoses[0];
        setPose(next);
      }
      scheduleIdleFidget();
    }, wait);
  }

  /** 常驻模式下：直接切入指定动作并维持 holdMs，结束后自然回归日常小动作（绝不退场消失！） */
  function appear(pose = defaultPose, holdMs = 4500, quote = '', role = 'normal') {
    if (!visible) return;
    busyUntil = Date.now() + holdMs;
    setPose(pose);
    setRoleState(role);
    if (quote) showBubble(quote, Math.min(4600, Math.max(2600, holdMs)));
    clearTimeout(roleTimer);
    if (role !== 'normal') {
      roleTimer = setTimeout(() => {
        if (role !== 'listening') setRoleState('normal');
      }, holdMs);
    }
  }

  function show() {
    visible = true;
    actor.classList.remove('is-hidden');
    actor.classList.add('is-onstage');
  }

  function hide() {
    visible = false;
    clearBubble();
    setRoleState('normal');
    actor.classList.remove('is-onstage');
    actor.classList.add('is-hidden');
  }

  actor.addEventListener('click', (e) => {
    e.stopPropagation();
    const played = onPlayLick?.();
    if (played) {
      appear(played.pose || defaultPose, played.durationMs + 600, played.title, 'soloing');
    }
  });

  setPose(idlePoses[0]);
  scheduleIdleFidget();

  return {
    appear,
    show,
    hide,
    showBubble,
    clearBubble,
    setRoleState,
    setPose,
    isVisible: () => visible,
  };
}

function createStageRocker(hostEl, { onPlayTgLick, onPlayGgLick, onPlayEjLick } = {}) {
  if (!hostEl) return null;

  const ted = mountPermanentMaestro(hostEl, {
    className: 'maestro-stage tg-stage',
    title: 'Ted Greene · 常驻指板导师（点击随机演奏《Chord Chemistry》和声对位乐句！）',
    markup: tgSvgMarkup(),
    allPoses: TG_ALL,
    idlePoses: TG_IDLE,
    defaultPose: 'idle-peer',
    onPlayLick: onPlayTgLick,
  });

  const guthrie = mountPermanentMaestro(hostEl, {
    className: 'maestro-stage gg-stage',
    title: 'Guthrie Govan · 常驻融合导师（点击随机演奏《Waves》大滑音与八指点弦乐句！）',
    markup: ggSvgMarkup(),
    allPoses: GG_ALL,
    idlePoses: GG_IDLE,
    defaultPose: 'idle-groove',
    onPlayLick: onPlayGgLick,
  });

  const eric = mountPermanentMaestro(hostEl, {
    className: 'maestro-stage ej-stage',
    title: 'Eric Johnson · 常驻音色诗人（点击随机演奏《Cliffs of Dover》五声瀑布乐句！）',
    markup: ejSvgMarkup(),
    allPoses: EJ_ALL,
    idlePoses: EJ_IDLE,
    defaultPose: 'idle-sit',
    onPlayLick: onPlayEjLick,
  });

  const map = { ted, guthrie, eric };
  let enabled = true;
  let battling = false;
  let replyTimer = 0;
  let chatterTimer = 0;

  function clearAllBubbles() {
    clearTimeout(replyTimer);
    ted.clearBubble();
    guthrie.clearBubble();
    eric.clearBubble();
  }

  function scheduleIdleChatter() {
    clearTimeout(chatterTimer);
    if (!enabled || battling) return;
    const wait = 23000 + Math.random() * 14000;
    chatterTimer = setTimeout(() => {
      if (enabled && !battling && !document.hidden) {
        comment('idle_chatter');
      }
      scheduleIdleChatter();
    }, wait);
  }

  /** 根据用户的操作类别触发一位大师的专业风趣点评（偶尔还会有另一位大师接话捧哏！） */
  function comment(category) {
    if (!enabled || battling) return;
    const item = pickCommentary(category);
    if (!item) return;

    clearAllBubbles();
    const speaker = map[item.who] || ted;
    speaker.appear(item.pose || 'ponder', 4600, item.text, 'talking');

    if (item.reply) {
      replyTimer = setTimeout(() => {
        if (!enabled || battling) return;
        const partner = map[item.reply.who];
        partner?.appear('groove', 3800, item.reply.text, 'talking');
      }, item.reply.delay || 1650);
    }
    scheduleIdleChatter();
  }

  // 初次进入页面 1.2s 后温柔打个招呼
  setTimeout(() => {
    if (enabled && !battling) {
      ted.appear('idle-glasses', 4200, '嗨！点任意把位或音阶，我们随时给你支招 📖', 'talking');
    }
    scheduleIdleChatter();
  }, 1200);

  return {
    ted,
    guthrie,
    eric,
    comment,
    clearAllBubbles,
    setBattling(flag) {
      battling = Boolean(flag);
      clearTimeout(replyTimer);
      if (!battling) {
        ted.setRoleState('normal');
        guthrie.setRoleState('normal');
        eric.setRoleState('normal');
        scheduleIdleChatter();
      } else {
        clearTimeout(chatterTimer);
      }
    },
    setEnabled(flag) {
      enabled = Boolean(flag);
      if (!enabled) {
        clearTimeout(chatterTimer);
        clearAllBubbles();
        ted.hide();
        guthrie.hide();
        eric.hide();
      } else {
        ted.show();
        guthrie.show();
        eric.show();
        scheduleIdleChatter();
      }
    },
    react(kind) {
      if (!enabled || battling) return;
      if (kind === 'strum') ted.appear('stretch', 3800);
      else if (kind === 'scale') guthrie.appear('slide', 3800);
      else if (kind === 'highBend') eric.appear('violin', 3800);
      else if (kind === 'streak') {
        ted.appear('harmonics', 4200, '和声直觉很稳 ✦', 'talking');
        eric.appear('violin', 4200);
      }
    },
  };
}

return { createStageRocker: createStageRocker };
})();
__m["data/nerd-tips.js"] = (() => {
// 地下室吉他死宅（Guitar Nerd）× 毒舌小黑猫（Mewgenics Cat）随机练琴建议库
// 融合硬核练琴干货与《以撒的结合 / 喵喵的结合》式地下室道具梗，洗牌袋抽签绝不撞车！

const tipBag = [];
const catBag = [];

function drawFrom(bag, source) {
  if (!bag.length) {
    bag.push(...source);
    for (let i = bag.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [bag[i], bag[j]] = [bag[j], bag[i]];
    }
  }
  return bag.pop();
}

const NERD_TIPS = [
  { tag: '道具获得：节拍器之泪', text: '把节拍器开到 55 BPM，只让它在第 2、4 拍响——能稳住不抢拍才算真律动！' },
  { tag: '道具获得：20/20 复眼', text: '眼睛别死盯正在按的手指！提前半拍看向下一个你要跳过去的根音品格！' },
  { tag: '被动加成：小拇指觉醒', text: '看看你的左手小拇指！是不是又翘到外太空去了？贴回指板上方 1 厘米待命！' },
  { tag: '单弦试炼挑战', text: '今天禁欲练法：只准用 3 弦一根弦即兴 3 分钟！逼自己彻底横向打通指板！' },
  { tag: '道具获得：Jazz III 小红拨片', text: '拨片只露出一小尖尖擦弦就够了，握太深在弦里卡住怎么可能弹得快嘛！' },
  { tag: '地下室秘籍：唱谱连线', text: '每拨响一个音同时用嗓子哼出它的音级（1、3、5…），耳朵和手指才能真正通电！' },
  { tag: '诅咒解除：迷失把位', text: '背完一个新把位，立刻闭上眼睛盲弹三遍——睁眼才认识的那叫“看图”，不叫“记住”！' },
  { tag: '道具获得：慢速怀表', text: '弹错三次同一个地方？速度立马砍半！大脑会把你弹错的动作也诚实地存进肌肉记忆里！' },
  { tag: '指板死角清扫', text: '大部分人 1–5 品熟得要命，8–11 品一片漆黑——今天专门锁死 8–11 品练十分钟！' },
  { tag: '呼吸放松检定', text: '检查一下你的右肩膀和下巴！是不是弹着弹着又耸肩咬牙了？呼气沉肩，手腕自然垂下！' },
  { tag: '道具获得：三和弦积木', text: '挑一个调的 1–6–4–5 进行，限制自己只准在 5–8 品这四格里用最近的三和弦转位连起来！' },
  { tag: '八度雷达训练', text: '随便抓一个音（比如 F），10 秒内在 6 根弦上把全部 6 个 F 挨个点出来，超时重来！' },
  { tag: '护弦干净度 +2', text: '电吉他弹得脏，80% 不是按不准，是没弹的那几根空弦在瞎共振！右手鱼际和左手食指肚记得护弦！' },
  { tag: '道具获得：五度圈罗盘', text: '别老待在 C 大调和 G 大调舒适区泡澡啦！今天去降 B 大调和降 A 大调里荒野求生一下！' },
  { tag: '推弦音准审判', text: '推弦前先拨一下目标高两品的实音记住音高，再推上去对比——差一丝丝半音耳朵都会难受的！' },
  { tag: '节奏切分变异', text: '同一条五声连复段，分别从正拍、反拍、三连音第二拍起手弹一遍，立马多出三条新乐句！' },
  { tag: '道具获得：幽灵音符', text: '试试在乐句里掺几个右手闷音“咔哒”声（Ghost Notes），光有音高没有颗粒感可不带劲！' },
  { tag: '极简留白法则', text: '逼自己每弹完一句就停顿呼吸两拍！大师和爬格子机器最大的区别就是“敢停下来”！' },
  { tag: '跨弦跳跃特训', text: '练五声别总挨着弦爬，试试 6 弦直接跳 4 弦、5 弦直接跳 3 弦，线条感瞬间高级十倍！' },
  { tag: '道具获得：生锈琴弦警告', text: '如果高把位泛音怎么弹都发闷，别怀疑人生了，你可能只是三个月没擦弦换弦啦！' },
  { tag: '左手轻功检定', text: '试着用“刚好能让琴弦贴住品丝不打品”的最小力气按弦——按太狠音会偏高，手还容易酸！' },
  { tag: '睡前五分钟回放', text: '晚上躺床上不用抱琴，在脑子里把今天背的 CAGED 把位像放电影一样默画一遍，记忆翻倍！' },
  { tag: '导音引力实验', text: '故意停在 7 级导音或 4 级音上悬着不解决，听听它有多想往 1 级和 3 级上掉下去！' },
  { tag: '动态跨度挑战', text: '同一段琶音连弹三遍：第一遍蚊子叫（pp），第二遍正常说话，第三遍全力咆哮（ff）！' },
];

const CAT_SNARK = [
  '喵呜… 你刚才那一下是爵士经过音，还是单纯按歪了一品？本喵都听见了 🐾',
  '呼噜噜… 别光拿鼠标点指板啦，旁边的真琴都在角落里吃灰喵！',
  '喵！6 弦 1 品是 F，不是 E♯… 好吧乐理上也算，算你过关喵 😾',
  '本喵趴在音箱上睡得正香，切「丝绒爵士」轻点弹谢谢喵~',
  '抓沙发不如爬格子，你今天的小拇指比本喵的尾巴还懒！',
  '喵呜~ 点上面那三个长头发老头，他们弹得比铲屎官好听多了！',
];

const drawNerdTip = () => drawFrom(tipBag, NERD_TIPS);
const drawCatSnark = () => drawFrom(catBag, CAT_SNARK);

return { NERD_TIPS: NERD_TIPS, CAT_SNARK: CAT_SNARK, drawNerdTip: drawNerdTip, drawCatSnark: drawCatSnark };
})();
__m["ui/guitar-nerd.js"] = (() => {
// 指板下方《以撒的结合 × 喵喵的结合》手绘涂鸦风「地下室吉他死宅 (Guitar Nerd) & 毒舌小猫」
// 粗黑不规则手绘墨线 + 歪斜厚底 20/20 眼镜 + 大圆脑袋泪光豆豆眼 + 地下室活板门随机蹦出练琴建议！
const {drawNerdTip, drawCatSnark} = __m["data/nerd-tips.js"];

function nerdMarkup() {
  return `
  <div class="nerd-wrap">
    <!-- 左：从地下室涂鸦活板门钻出来的以撒风 Guitar Nerd -->
    <button type="button" class="nerd-char" id="nerd-char" title="点击地下室吉他死宅，随机抽一条硬核练琴建议！">
      <svg class="nerd-svg" viewBox="0 0 116 94" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <!-- 地下室手绘木头活板门 / 涂鸦黑洞 -->
        <ellipse class="nerd-hole" cx="56" cy="84" rx="34" ry="7.5"/>
        <path class="nerd-hole-rim" d="M20,84 C22,77 90,77 92,84 C88,91 24,91 20,84 Z"/>

        <!-- 死宅弹跳小身板组 -->
        <g class="nerd-body-group">
          <!-- 激动飙出的以撒式水滴汗珠 / 泪珠 -->
          <path class="nerd-sweat nerd-sweat--l" d="M16,28 C12,32 13,37 17,36 C20,35 19,30 16,28 Z"/>
          <path class="nerd-sweat nerd-sweat--r" d="M95,24 C99,28 98,33 94,32 C91,31 92,26 95,24 Z"/>

          <!-- 短粗小圆躯干（印着小音符涂鸦的旧 T 恤） -->
          <path class="nerd-torso" d="M40,60 C38,70 40,81 43,84 L69,84 C72,81 74,70 72,60 Z"/>
          <text x="56" y="76" font-size="11" font-weight="900" text-anchor="middle" fill="#231d1a">♯</text>

          <!-- 左手举着一颗巨大的红色 Jazz III 拨片！ -->
          <g class="nerd-arm-l">
            <path class="nerd-limb" d="M41,65 C30,63 26,55 28,48"/>
            <path class="nerd-pick" d="M21,39 C26,35 34,37 33,44 C32,49 26,53 23,53 C20,51 18,43 21,39 Z"/>
          </g>

          <!-- 右手扶歪斜的厚镜框 / 比划节拍 -->
          <g class="nerd-arm-r">
            <path class="nerd-limb" d="M71,65 C81,63 84,56 80,49"/>
            <circle class="nerd-paw" cx="80" cy="48" r="4"/>
          </g>

          <!-- 以撒标志性超大洋葱圆脑袋（手绘不对称粗墨线 + 侧脸排线阴影） -->
          <g class="nerd-head">
            <path class="nerd-cranium" d="M56,10 C34,9.5 23,23 24,41 C25,57 38,65 56,64.5 C74,64 87,56 87.5,40 C88,22 76,10.5 56,10 Z"/>
            <!-- 头顶翘起的三根呆毛 -->
            <path class="nerd-tuft" d="M53,10 C51,3 46,3 45,6 M56,10 C57,2 62,2 63,5 M59,11 C64,5 68,7 67,10"/>
            <!-- 脸颊以撒风手绘斜排线阴影 -->
            <path class="nerd-hatch" d="M29,48 L33,45 M31,52 L36,48 M79,47 L83,50 M76,51 L81,54"/>

            <!-- 道具【20/20】标志性一大一小歪斜超厚黑框死宅眼镜！ -->
            <g class="nerd-glasses">
              <!-- 左大镜框 -->
              <circle class="nerd-lens" cx="43" cy="38" r="12.2"/>
              <!-- 右略小歪镜框 -->
              <circle class="nerd-lens" cx="69.5" cy="36.8" r="10.8"/>
              <!-- 缠着白色胶布的鼻梁架！ -->
              <path class="nerd-bridge" d="M55,37 L58.8,36.5"/>
              <rect x="54.8" y="34.2" width="4.2" height="5.2" rx="1" fill="#fffdf7" stroke="#231d1a" stroke-width="1.6" transform="rotate(-8 57 37)"/>
              <path class="nerd-bridge" d="M24.5,36 L30.8,37.5 M80.3,36.5 L87,35"/>
            </g>

            <!-- 巨大黑豆豆眼 + 以撒经典双白点泪光高光 + 眼角小泪汪 -->
            <g class="nerd-eyes">
              <circle cx="44" cy="38.5" r="6.2" fill="#1b1614"/>
              <circle cx="41.8" cy="36.2" r="2.1" fill="#ffffff"/>
              <circle cx="45.8" cy="40.5" r="1" fill="#ffffff"/>

              <circle cx="68.8" cy="37.3" r="5.5" fill="#1b1614"/>
              <circle cx="66.8" cy="35.2" r="1.9" fill="#ffffff"/>
              <circle cx="70.5" cy="39.2" r="0.9" fill="#ffffff"/>
            </g>

            <!-- 憨憨波浪猫嘴 + 两颗小门牙！ -->
            <path class="nerd-mouth" d="M48,53 Q52,56.5 56,53 Q60,56.5 64,52.5"/>
            <rect x="52.5" y="53.6" width="3.3" height="3.6" rx="0.8" fill="#ffffff" stroke="#231d1a" stroke-width="1.5"/>
            <rect x="56.2" y="53.6" width="3.3" height="3.6" rx="0.8" fill="#ffffff" stroke="#231d1a" stroke-width="1.5"/>
          </g>
        </g>
      </svg>
    </button>

    <!-- 中：手绘羊皮纸卷轴 / 便签条（显示练琴建议，像以撒捡到道具的横幅！） -->
    <div class="nerd-scroll is-visible" id="nerd-scroll" role="status" aria-live="polite">
      <span class="nerd-scroll__tag" id="nerd-tag">地下室死宅笔记</span>
      <p class="nerd-scroll__text" id="nerd-text">点我或者右边那只臭猫，随时抽一条练琴建议！</p>
    </div>

    <!-- 右：《喵喵的结合 Mewgenics》风缺耳死鱼眼小黑猫（甩尾巴吐槽机器！） -->
    <button type="button" class="mew-cat" id="mew-cat" title="戳一下《喵喵的结合》毒舌监工猫！">
      <svg class="mew-svg" viewBox="0 0 78 68" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <ellipse cx="38" cy="61" rx="20" ry="4" fill="rgba(35,29,26,0.14)"/>
        <!-- 摇晃的弯钩猫尾巴 -->
        <path class="mew-tail" d="M53,55 C67,53 72,41 66,34 C62,30 59,35 63,38"/>
        <!-- 肥圆猫身 -->
        <path class="mew-body" d="M22,59 C19,44 26,35 38,35 C50,35 56,44 54,59 Z"/>
        <!-- 歪耳朵扁圆猫头（左耳带战斗缺口！） -->
        <g class="mew-head">
          <path class="mew-cranium" d="M21,28 L17,11 L29,18 C34,16 42,16 47,18 L58,10 L56,22 L53,24 L56,27 C58,36 50,43 38,43 C26,43 19,36 21,28 Z"/>
          <!-- 额头三道虎斑纹 -->
          <path d="M35,18 L35,23 M38.5,17.5 L38.5,23.5 M42,18 L42,23" stroke="#181412" stroke-width="2" stroke-linecap="round"/>
          <!-- 经典 Mewgenics 半耷拉死鱼眼 -->
          <circle cx="31" cy="29.5" r="4.4" fill="#fffdf7" stroke="#181412" stroke-width="2"/>
          <line x1="26.2" y1="28" x2="35.8" y2="28.6" stroke="#181412" stroke-width="2.4" stroke-linecap="round"/>
          <circle cx="31.2" cy="30.5" r="1.5" fill="#181412"/>

          <circle cx="45.5" cy="29.5" r="4.4" fill="#fffdf7" stroke="#181412" stroke-width="2"/>
          <line x1="40.7" y1="28.6" x2="50.3" y2="28" stroke="#181412" stroke-width="2.4" stroke-linecap="round"/>
          <circle cx="45.3" cy="30.5" r="1.5" fill="#181412"/>

          <!-- ω 歪嘴与胡须 -->
          <path d="M34.5,35.5 Q36.5,37.8 38.2,35.5 Q40,37.8 42,35.5" fill="none" stroke="#181412" stroke-width="1.9" stroke-linecap="round"/>
          <path d="M19,31 L11,29 M19,34 L12,35 M57,31 L65,29 M57,34 L64,35" stroke="#181412" stroke-width="1.7" stroke-linecap="round"/>
        </g>
      </svg>
    </button>
  </div>`;
}

function mountGuitarNerd(slotEl, { onBoingSound } = {}) {
  if (!slotEl) return null;
  slotEl.innerHTML = nerdMarkup();

  const nerdBtn = slotEl.querySelector('#nerd-char');
  const catBtn = slotEl.querySelector('#mew-cat');
  const scrollEl = slotEl.querySelector('#nerd-scroll');
  const tagEl = slotEl.querySelector('#nerd-tag');
  const textEl = slotEl.querySelector('#nerd-text');

  let enabled = true;
  let timer = 0;

  function triggerBoing(targetEl, cls = 'is-boing') {
    if (!targetEl) return;
    targetEl.classList.remove(cls);
    void targetEl.offsetWidth;
    targetEl.classList.add(cls);
  }

  function popScroll(tag, text, isCat = false) {
    if (!enabled) return;
    tagEl.textContent = tag;
    textEl.textContent = text;
    scrollEl.classList.toggle('is-cat', isCat);
    triggerBoing(scrollEl, 'is-unfurl');
  }

  function popRandomTip(withSound = false) {
    if (!enabled) return;
    const item = drawNerdTip();
    triggerBoing(nerdBtn, 'is-boing');
    popScroll(`🎲 ${item.tag}`, item.text, false);
    if (withSound) onBoingSound?.('nerd');
    scheduleNextAutoPop();
  }

  function popCat(withSound = false) {
    if (!enabled) return;
    const snark = drawCatSnark();
    triggerBoing(catBtn, 'is-boing');
    popScroll('🐾 地下室监工猫吐槽', snark, true);
    if (withSound) onBoingSound?.('cat');
    scheduleNextAutoPop();
  }

  function scheduleNextAutoPop() {
    clearTimeout(timer);
    if (!enabled) return;
    // 每隔 15–25 秒随机从活板门蹦出一条新练琴建议（偶尔小黑猫插嘴吐槽！）
    const wait = 15000 + Math.random() * 10000;
    timer = setTimeout(() => {
      if (enabled && !document.hidden) {
        if (Math.random() < 0.22) popCat(false);
        else popRandomTip(false);
      } else {
        scheduleNextAutoPop();
      }
    }, wait);
  }

  nerdBtn?.addEventListener('click', () => popRandomTip(true));
  catBtn?.addEventListener('click', () => popCat(true));

  // 开场 2 秒蹦出第一条练琴建议
  setTimeout(() => {
    if (enabled) popRandomTip(false);
  }, 1900);

  return {
    popRandomTip,
    setEnabled(flag) {
      enabled = Boolean(flag);
      slotEl.hidden = !enabled;
      if (enabled) scheduleNextAutoPop();
      else clearTimeout(timer);
    },
  };
}

return { mountGuitarNerd: mountGuitarNerd };
})();
__m["main.js"] = (() => {
// 应用入口（v7 · 四合一完全体：Tele 琴身双拾音器联动 + 五度圈罗盘 + 实时声波示波器 + 随调弥散极光）
const {getState, setState, getModeState, setModeState, subscribe, resetState} = __m["state.js"];
const {MODES, getMode} = __m["registry.js"];
const {getTuning, TUNINGS} = __m["data/tunings.js"];
const {getScale} = __m["data/scales.js"];
const {getChord, TRIADS} = __m["data/chords.js"];
const {cagedInstances} = __m["data/caged.js"];
const {pickRandomEjLick} = __m["data/ej-licks.js"];
const {pickRandomTgLick} = __m["data/tg-licks.js"];
const {pickRandomGgLick} = __m["data/gg-licks.js"];
const {mod12, noteName, midiToName, resolveFlat, prefersFlat} = __m["core/notes.js"];
const {DEFAULT_DEGREES, intervalBetween} = __m["core/theory.js"];
const {midiAt, pcAt, stringLabel} = __m["core/fretboard-model.js"];
const {ROLE_COLORS} = __m["ui/palette.js"];
const {renderFretboard, hitTest, showBoxPreview, setFocusHighlight, triggerPluckEffect, pulseMarkersByPc} = __m["ui/fretboard.js"];
const {el, group, pills, select, btn, capturePillPositions, animatePillGliders, restorePinnedPopover, pinPopover, pulseToneCard} = __m["ui/controls.js"];
const {attachOscilloscope, wakeOscilloscope, renderStatic: renderScopeIdle} = __m["ui/oscilloscope.js"];
const {createStageRocker} = __m["ui/rocker.js"];
const {mountGuitarNerd} = __m["ui/guitar-nerd.js"];
const audio = __m["audio/synth.js"];

const $ = (s) => document.querySelector(s);
const dom = {
  ambient: $('#ambient'),
  ambientPulse: $('#ambient-pulse'),
  tabs: $('#tabs'),
  glider: $('#nav-glider'),
  toolbar: $('#toolbar'),
  heroLead: $('#hero-lead'),
  compass: $('#compass'),
  scopeTag: $('#scope-tag'),
  scopeCanvas: $('#scope'),
  stageWrap: $('.stage-wrap'),
  railSlot: $('#rail-slot'),
  svg: $('#fretboard'),
  toneStrip: $('#tone-strip'),
  echo: $('#echo'),
  nerdSlot: $('#nerd-slot'),
  dock: $('#dock'),
};

let lastCtx = null;
let echoTimer = null;
let lastBloomAt = 0;

attachOscilloscope(dom.scopeCanvas);

const guitarNerd = mountGuitarNerd(dom.nerdSlot, {
  onBoingSound: (who) => {
    const s = getState();
    if (!s.sound) return;
    const base = 60 + (s.root ?? 7);
    if (who === 'cat') {
      // 小黑猫傲娇高音小二度/三度喵叫拨弦
      audio.play(base + 15, { gain: 0.45 });
      audio.play(base + 14, { delay: 0.09, gain: 0.4 });
    } else {
      // 死宅蹦出道具提示清脆五度双音
      audio.play(base, { gain: 0.48 });
      audio.play(base + 7, { delay: 0.06, gain: 0.52 });
    }
  },
});

let lickTimers = [];
let isJamming = false;
let preJamTone = null;

function stopActiveLick(restoreTone = true) {
  lickTimers.forEach((id) => clearTimeout(id));
  lickTimers = [];
  if (isJamming) {
    isJamming = false;
    stageRocker?.setBattling(false);
    if (restoreTone && preJamTone) {
      audio.setTone(preJamTone);
      preJamTone = null;
    }
    renderToolbar(getState());
  }
}

function scheduleLickEvents(events, tuning, rootPc, sparkColor, offsetMs = 0, toneAtNote = null) {
  events.forEach((ev) => {
    const tid = setTimeout(() => {
      const midi = midiAt(tuning, ev.string, ev.fret);
      const pc = pcAt(tuning, ev.string, ev.fret);
      const activeTone = toneAtNote || getState().tone;
      const gainScale = activeTone === 'crunch' ? 0.72 : 1;
      audio.play(midi, { gain: ev.gain * gainScale });
      const accent = pc === rootPc ? ROLE_COLORS.root : sparkColor;
      const label = lastCtx ? lastCtx.name(pc) : noteName(pc);
      triggerPluckEffect(dom.svg, ev.string, ev.fret, accent, label);
      pulseToneCard(pc);
    }, offsetMs + ev.delayMs);
    lickTimers.push(tid);
  });
}

function runMaestroLick(pickerFn, sparkColor = '#0b57d0', echoPrefix = '🎸') {
  stopActiveLick();
  const s = getState();
  const tuning = getTuning(s.tuning);
  const quality = lastCtx?.quality || 'major';
  const rootPc = s.root ?? 7;
  const lick = pickerFn({ rootPc, quality, tuning, fretCount: s.fretCount });

  if (!s.sound) setState({ sound: true }, { animate: false });
  pingEcho(`${echoPrefix} ${lick.title}`, sparkColor);
  scheduleLickEvents(lick.events, tuning, rootPc, sparkColor, 0, s.tone);
  return lick;
}

// 挂载屋顶三宗师（Ted Greene · Guthrie Govan · Eric Johnson）
const stageRocker = createStageRocker(dom.stageWrap, {
  onPlayTgLick: () => runMaestroLick(pickRandomTgLick, '#d97706', '📖'),
  onPlayGgLick: () => runMaestroLick(pickRandomGgLick, '#0d9488', '⚡'),
  onPlayEjLick: () => runMaestroLick(pickRandomEjLick, '#1a73e8', '🎸'),
});

/** 启动「三宗师四回合对琴（Trade Fours Summit）」：轮流切音色出招 + 互相点头喝彩 + 终章三琴齐鸣大合奏！ */
function toggleJamBattle() {
  if (isJamming) {
    stopActiveLick(true);
    pingEcho('对琴已收拍致意', '#0b57d0');
    return;
  }

  stopActiveLick(false);
  const s = getState();
  if (!s.sound || s.mascot === false) {
    setState({ sound: true, mascot: true }, { animate: false });
  }
  const tuning = getTuning(s.tuning);
  const quality = lastCtx?.quality || 'major';
  const rootPc = s.root ?? 7;
  const fretCount = s.fretCount;

  preJamTone = s.tone || 'neck';
  isJamming = true;
  stageRocker?.setBattling(true);
  renderToolbar(getState());

  const tgLick = pickRandomTgLick({ rootPc, quality, tuning, fretCount });
  const ggLick = pickRandomGgLick({ rootPc, quality, tuning, fretCount });
  const ejLick = pickRandomEjLick({ rootPc, quality, tuning, fretCount });

  const r1Start = 80;
  const r1Dur = (tgLick.events.at(-1)?.delayMs || 2200) + 520;
  const r2Start = r1Start + r1Dur;
  const r2Dur = (ggLick.events.at(-1)?.delayMs || 2200) + 520;
  const r3Start = r2Start + r2Dur;
  const r3Dur = (ejLick.events.at(-1)?.delayMs || 2200) + 560;
  const finaleStart = r3Start + r3Dur;
  const totalHold = finaleStart + 3200;

  // 全员登台就位
  stageRocker?.ted.appear(tgLick.pose, totalHold, `先手 · ${tgLick.title}`, 'soloing');
  stageRocker?.guthrie.appear('groove', totalHold, '', 'listening');
  stageRocker?.eric.appear('sit', totalHold, '', 'listening');

  // Round 1: Ted Greene（温暖琴颈清音 + 琥珀色和声追光）
  lickTimers.push(setTimeout(() => {
    audio.setTone('neck');
    if (dom.scopeTag) dom.scopeTag.textContent = 'JAM · TED (NECK CLEAN)';
    pingEcho(`📖 第一回合 · ${tgLick.title}`, '#d97706');
  }, r1Start));
  scheduleLickEvents(tgLick.events, tuning, rootPc, '#d97706', r1Start, 'neck');
  lickTimers.push(setTimeout(() => {
    stageRocker?.guthrie.showBubble('Sweet voicings! 👌', 1600);
  }, r1Start + Math.round(r1Dur * 0.58)));

  // Round 2: Guthrie Govan（清脆琴桥亮音 + 翡翠青融合电光）
  lickTimers.push(setTimeout(() => {
    audio.setTone('twang');
    if (dom.scopeTag) dom.scopeTag.textContent = 'JAM · GUTHRIE (TWANG)';
    stageRocker?.ted.setRoleState('listening');
    stageRocker?.guthrie.appear(ggLick.pose, totalHold - r2Start, `接招 · ${ggLick.title}`, 'soloing');
    stageRocker?.eric.setRoleState('listening');
    pingEcho(`⚡ 第二回合 · ${ggLick.title}`, '#0d9488');
  }, r2Start));
  scheduleLickEvents(ggLick.events, tuning, rootPc, '#0d9488', r2Start, 'twang');
  lickTimers.push(setTimeout(() => {
    stageRocker?.eric.showBubble('Spicy phrasing! ⚡', 1600);
  }, r2Start + Math.round(r2Dur * 0.58)));

  // Round 3: Eric Johnson（奶油电子管微过载 + 宝石蓝五声瀑布）
  lickTimers.push(setTimeout(() => {
    audio.setTone('crunch');
    if (dom.scopeTag) dom.scopeTag.textContent = 'JAM · ERIC (TUBE CRUNCH)';
    stageRocker?.ted.setRoleState('listening');
    stageRocker?.guthrie.setRoleState('listening');
    stageRocker?.eric.appear(ejLick.pose, totalHold - r3Start, `升华 · ${ejLick.title}`, 'soloing');
    pingEcho(`🎸 第三回合 · ${ejLick.title}`, '#1a73e8');
  }, r3Start));
  scheduleLickEvents(ejLick.events, tuning, rootPc, '#1a73e8', r3Start, 'crunch');
  lickTimers.push(setTimeout(() => {
    stageRocker?.ted.showBubble('Pure violin tone ♪', 1600);
  }, r3Start + Math.round(r3Dur * 0.58)));

  // Finale: 三琴齐鸣终章宽跨度大合奏！
  lickTimers.push(setTimeout(() => {
    audio.setTone('neck');
    if (dom.scopeTag) dom.scopeTag.textContent = 'JAM · TRIO FINALE!';
    stageRocker?.ted.appear('harmonics', 3200, '✦ 三琴齐鸣！', 'soloing');
    stageRocker?.guthrie.appear('bend', 3200, 'Cheers mate! ⚡', 'soloing');
    stageRocker?.eric.appear('violin', 3200, 'Bravo ♪', 'soloing');

    const keyName = lastCtx ? lastCtx.name(rootPc) : noteName(rootPc);
    pingEcho(`✦ 终章合奏 · ${keyName}${quality === 'minor' ? 'm11' : 'maj9'} 三声部齐鸣`, '#0b57d0');

    // 在当前调的 6 根弦上寻找一组开阔优美的终章大九/十一和弦齐奏点亮！
    const targetIntervals = quality === 'minor' ? [0, 7, 10, 14, 15, 19] : [0, 7, 11, 14, 16, 19];
    const colors = ['#d97706', '#d97706', '#0d9488', '#0d9488', '#1a73e8', '#1a73e8'];
    for (let sIdx = 0; sIdx < 6; sIdx++) {
      const wantPc = mod12(rootPc + targetIntervals[sIdx]);
      let chosenFret = 3;
      for (let f = 2; f <= Math.min(15, fretCount); f++) {
        if (pcAt(tuning, sIdx, f) === wantPc) {
          chosenFret = f;
          if (f >= 5) break;
        }
      }
      setTimeout(() => {
        const midi = midiAt(tuning, sIdx, chosenFret);
        audio.play(midi, { gain: 0.58 });
        const lab = lastCtx ? lastCtx.name(wantPc) : noteName(wantPc);
        triggerPluckEffect(dom.svg, sIdx, chosenFret, colors[sIdx], lab);
        pulseToneCard(wantPc);
      }, sIdx * 55);
    }
  }, finaleStart));

  // 演出圆满谢幕，恢复原音色
  lickTimers.push(setTimeout(() => {
    if (!isJamming) return;
    isJamming = false;
    stageRocker?.setBattling(false);
    if (preJamTone) {
      audio.setTone(preJamTone);
      preJamTone = null;
    }
    render({ animate: false });
  }, totalHold - 200));
}

// 任何琴音触发时，同步唤醒实时声波示波器与背景声波微扩散
audio.onAudioTrigger(() => {
  wakeOscilloscope();
  const now = performance.now();
  if (dom.ambientPulse && now - lastBloomAt > 240) {
    lastBloomAt = now;
    dom.ambientPulse.classList.remove('is-blooming');
    void dom.ambientPulse.offsetWidth;
    dom.ambientPulse.classList.add('is-blooming');
  }
});

function pingEcho(text, color = '#0b57d0') {
  dom.echo.replaceChildren(
    el('span', { class: 'echo__dot', style: { '--c': color } }),
    el('span', {}, text),
  );
  dom.echo.classList.remove('is-ping');
  void dom.echo.offsetWidth;
  dom.echo.classList.add('is-ping');
  clearTimeout(echoTimer);
  echoTimer = setTimeout(() => dom.echo.classList.remove('is-ping'), 260);
}

function updateNavGlider() {
  const activeBtn = dom.tabs.querySelector('.nav-btn.is-active');
  if (!activeBtn || !dom.glider) return;
  dom.glider.style.width = `${activeBtn.offsetWidth}px`;
  dom.glider.style.transform = `translateX(${activeBtn.offsetLeft + 3.5}px)`;
}

/** 根据五度圈相位与大小调色彩，平滑流转背景弥散极光色温 */
function syncAmbientAura(ctx) {
  if (!dom.ambient) return;
  const { root, quality, state } = ctx;
  const dark = state.theme === 'dark';
  const fifthIdx = (root * 7) % 12;
  const baseHue = quality === 'minor' ? (215 + fifthIdx * 8) % 360 : (32 + fifthIdx * 14) % 360;
  const secHue = quality === 'minor' ? (baseHue + 48) % 360 : (baseHue + 145) % 360;
  const alphaA = dark ? 0.19 : 0.22;
  const alphaB = dark ? 0.15 : 0.16;
  dom.ambient.style.setProperty('--aura-a', `hsla(${baseHue}, 82%, ${dark ? 52 : 64}%, ${alphaA})`);
  dom.ambient.style.setProperty('--aura-b', `hsla(${secHue}, 76%, ${dark ? 48 : 62}%, ${alphaB})`);
}

function makeContext() {
  const state = getState();
  const mode = getMode(state.mode);
  const tuning = getTuning(state.tuning);
  if (!isJamming) audio.setTone(state.tone || 'neck');

  const ctx = {
    state,
    mode,
    tuning,
    fretCount: state.fretCount,
    root: state.root,
    ms: getModeState(mode.id, mode.defaults || {}),
    setMode: (patch, meta) => setModeState(mode.id, patch, meta),
    setGlobal: (patch, meta) => setState(patch, meta),
    rerender: (opts) => render(opts),
    audio,
    midiAt: (s, f) => midiAt(tuning, s, f),
    roleColor: (role) => ROLE_COLORS[role] || ROLE_COLORS.other,
    previewBox: (range) => showBoxPreview(dom.svg, range),
    focus: (pred) => setFocusHighlight(dom.svg, pred),
    rockerReact: (kind) => stageRocker?.react(kind),
    ringPc: (pc) => {
      pulseMarkersByPc(dom.svg, pc);
      pulseToneCard(pc);
    },
    previewPc: (pc, label) => {
      if (state.sound) audio.play(48 + pc);
      pulseToneCard(pc);
      for (let s = 1; s < 5; s++) {
        for (let f = 0; f <= 12; f++) {
          if (pcAt(tuning, s, f) === pc) {
            triggerPluckEffect(dom.svg, s, f, '#0b57d0');
            pingEcho(`${label}`, '#0b57d0');
            return;
          }
        }
      }
    },
    strumPositions: (positions) => {
      const sorted = [...positions].sort((a, b) => a.string - b.string);
      sorted.forEach((p, i) => {
        setTimeout(() => {
          const midi = midiAt(tuning, p.string, p.fret);
          if (state.sound) audio.play(midi, { gain: 0.56 });
          triggerPluckEffect(dom.svg, p.string, p.fret, '#0b57d0');
          pulseToneCard(pcAt(tuning, p.string, p.fret));
        }, i * 42);
      });
      pingEcho('扫弦试听', '#0b57d0');
      stageRocker?.react('strum');
    },
    playPositions: (positions, gap = 0.2) => {
      positions.forEach((p, i) => {
        setTimeout(() => {
          const midi = midiAt(tuning, p.string, p.fret);
          if (state.sound) audio.play(midi, { gain: 0.72 });
          triggerPluckEffect(dom.svg, p.string, p.fret, '#1a73e8');
          pulseToneCard(pcAt(tuning, p.string, p.fret));
        }, i * gap * 1000);
      });
      pingEcho('顺次试听把位', '#1a73e8');
      stageRocker?.react('scale');
    },
  };

  ctx.quality = mode.quality ? mode.quality(ctx) : 'major';
  ctx.useFlat = resolveFlat(state.accidental, mode.usesRoot ? state.root : null, ctx.quality);
  ctx.name = (pc) => noteName(pc, ctx.useFlat);
  return ctx;
}

/** 渲染上方视觉锚点层：大字杂志抬头 + 五度圈近关系罗盘 + 示波器状态标 */
function renderHeroBar(ctx) {
  const { state, mode, ms, root, quality, tuning, name } = ctx;
  const activeTone = audio.TONE_PRESETS.find((t) => t.id === (state.tone || 'neck')) || audio.TONE_PRESETS[0];
  if (dom.scopeTag) {
    dom.scopeTag.textContent = state.sound ? activeTone.sub.toUpperCase() : 'MUTED';
  }

  let mainTitle;
  let subTitle;
  const keyN = (pc, q = quality) => {
    const f = state.accidental === 'auto' ? prefersFlat(pc, q) : state.accidental === 'flat';
    return noteName(pc, f);
  };

  if (mode.id === 'caged') {
    const layerText = { pentatonic: '五声把位', scale: '七声音阶', chord: '和弦按法', arpeggio: '把位琶音' }[ms.layer];
    mainTitle = el('h1', { class: 'hero-lead__main' }, name(root), el('span', {}, quality === 'minor' ? 'Minor' : 'Major'));
    subTitle = `${name(root)}${quality === 'minor' ? '小调' : '大调'} · CAGED ${layerText} · ${tuning.name.split(' ')[0]}调弦`;
  } else if (mode.id === 'harmony') {
    if (ms.sub === 'scale') {
      const sc = getScale(ms.scale);
      mainTitle = el('h1', { class: 'hero-lead__main' }, name(root), el('span', {}, sc.name.split('（')[0]));
      subTitle = `${sc.group} · 共 ${sc.intervals.length} 音 · 全指板音级映射`;
    } else if (ms.sub === 'chord') {
      const ch = getChord(ms.chord);
      mainTitle = el('h1', { class: 'hero-lead__main' }, `${name(root)}${ch.symbol}`, el('span', {}, ch.name));
      subTitle = `构成音级 ${ch.degrees.join(' · ')}`;
    } else {
      const tr = TRIADS[ms.triadQuality] || TRIADS.maj;
      mainTitle = el('h1', { class: 'hero-lead__main' }, name(root), el('span', {}, `${tr.name}三和弦转位`));
      subTitle = `${['4–6', '3–5', '2–4', '1–3'][ms.triadGroup]} 弦组密集排列`;
    }
  } else if (mode.id === 'fretmap') {
    mainTitle = el('h1', { class: 'hero-lead__main' }, ms.sub === 'notes' ? 'FretMap' : 'Intervals', el('span', {}, ms.sub === 'notes' ? '音名导航' : '音程几何'));
    subTitle = ms.sub === 'notes' ? '八度跨弦规律 · 12 品对称镜像' : '以任意品格为原点观察跨弦音程位移';
  } else {
    mainTitle = el('h1', { class: 'hero-lead__main' }, 'Trainer', el('span', {}, '指板反应训练'));
    subTitle = `历史最高连对 ${ms.best || 0} · 盲视野肌肉记忆强化`;
  }

  dom.heroLead.replaceChildren(mainTitle, el('div', { class: 'hero-lead__sub' }, subTitle));

  // 五度圈微弧罗盘：一键向四度 / 五度 / 关系大小调丝滑转调
  const isMin = quality === 'minor';
  const fourth = mod12(root + 5);
  const fifth = mod12(root + 7);
  const relPc = isMin ? mod12(root + 3) : mod12(root + 9);
  const suf = isMin ? 'm' : '';
  const relLabel = isMin ? `⇄ 关系大调 ${keyN(relPc, 'major')}` : `⇄ 关系小调 ${keyN(relPc, 'minor')}m`;

  const switchRelative = () => {
    if (mode.id === 'caged') {
      setState({
        root: relPc,
        modes: { ...state.modes, caged: { ...(state.modes.caged || {}), quality: isMin ? 'major' : 'minor' } },
      });
    } else if (mode.id === 'harmony') {
      const nextSubPatch = {};
      if (ms.sub === 'scale') {
        if (ms.scale === 'major') nextSubPatch.scale = 'minor';
        else if (ms.scale === 'minor') nextSubPatch.scale = 'major';
        else if (ms.scale === 'majPent') nextSubPatch.scale = 'minPent';
        else if (ms.scale === 'minPent') nextSubPatch.scale = 'majPent';
      } else if (ms.sub === 'triads') {
        nextSubPatch.triadQuality = isMin ? 'maj' : 'min';
      }
      setState({
        root: relPc,
        modes: { ...state.modes, harmony: { ...(state.modes.harmony || {}), ...nextSubPatch } },
      });
    } else {
      setState({ root: relPc });
    }
  };

  dom.compass.replaceChildren(
    el(
      'button',
      {
        type: 'button',
        class: 'compass__node',
        title: '逆时针转至下属四度调',
        onclick: () => setState({ root: fourth }),
      },
      el('small', {}, isMin ? 'iv' : 'IV'),
      `${keyN(fourth)}${suf}`,
    ),
    el('span', { class: 'compass__arc' }, '·'),
    el(
      'span',
      { class: 'compass__node is-center', title: '当前主调中心' },
      el('small', {}, isMin ? 'i' : 'I'),
      `${keyN(root)}${suf}`,
    ),
    el('span', { class: 'compass__arc' }, '·'),
    el(
      'button',
      {
        type: 'button',
        class: 'compass__node',
        title: '顺时针转至属五度调',
        onclick: () => setState({ root: fifth }),
      },
      el('small', {}, isMin ? 'v' : 'V'),
      `${keyN(fifth)}${suf}`,
    ),
    (mode.id === 'caged' || mode.id === 'harmony') &&
      el(
        'button',
        {
          type: 'button',
          class: 'compass__rel',
          title: '切换至共享完全相同音集的平行关系大小调',
          onclick: switchRelative,
        },
        relLabel,
      ),
  );
}

function renderTabs(state) {
  dom.tabs.replaceChildren(
    ...MODES.map((m) =>
      el(
        'button',
        {
          type: 'button',
          class: `nav-btn${m.id === state.mode ? ' is-active' : ''}`,
          onclick: () => setState({ mode: m.id }),
        },
        m.name,
      ),
    ),
  );
  requestAnimationFrame(updateNavGlider);
}

function renderToolbar(state) {
  const isDark = state.theme === 'dark';
  const activeTone = audio.TONE_PRESETS.find((t) => t.id === (state.tone || 'neck')) || audio.TONE_PRESETS[0];

  const labelSwitch = el(
    'div',
    { class: 'toolbar-seg', 'data-pill-key': 'top-label-mode', role: 'radiogroup', 'aria-label': '标注模式' },
    el('span', { class: 'pills__glider', 'aria-hidden': 'true' }),
    [
      { value: 'note', label: '音名' },
      { value: 'degree', label: '音级' },
      { value: 'breathe', label: '呼吸', title: '音名与音级随呼吸节奏自动交替' },
      { value: 'none', label: '盲记' },
    ].map((opt) =>
      el(
        'button',
        {
          type: 'button',
          class: `toolbar-seg__btn${state.labelMode === opt.value ? ' is-active' : ''}`,
          title: opt.title,
          onclick: () => setState({ labelMode: opt.value }, { animate: false }),
        },
        opt.label,
      ),
    ),
  );

  const toneMenu = el(
    'details',
    { class: 'pop-menu', 'data-pop-id': 'top-tone' },
    el(
      'summary',
      { class: `icon-btn${state.sound ? ' is-on' : ''}`, title: `音色：${activeTone.label}` },
      state.sound ? '🎸' : '🔇',
    ),
    el(
      'div',
      { class: 'popover', style: { width: '256px' } },
      el('div', { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center' } },
        el('strong', { style: { fontSize: '12.5px' } }, 'Tele 音色链'),
        btn(state.sound ? '静音' : '开启声音', () => {
          pinPopover('top-tone');
          setState({ sound: !state.sound }, { animate: false });
        }),
      ),
      el(
        'div',
        { class: 'tone-menu-list' },
        audio.TONE_PRESETS.map((t) =>
          el(
            'button',
            {
              type: 'button',
              class: `tone-opt${(state.tone || 'neck') === t.id && state.sound ? ' is-active' : ''}`,
              onclick: () => {
                audio.setTone(t.id);
                setState({ tone: t.id, sound: true }, { animate: false });
                const r = 48 + (state.root ?? 7);
                audio.strum([r, r + 7, r + 12, r + 16], { gap: 0.04 });
                pingEcho(`音色：${t.label}`, '#0b57d0');
                stageRocker?.react(t.id === 'crunch' ? 'crunch' : t.id === 'jazz' ? 'jazz' : 'strum');
              },
            },
            el('span', { style: { fontWeight: '600', fontSize: '12.5px' } }, t.label),
            el('small', {}, t.sub),
          ),
        ),
      ),
    ),
  );

  const settingsMenu = el(
    'details',
    { class: 'pop-menu', 'data-pop-id': 'top-settings' },
    el('summary', { class: 'icon-btn', title: '指板与全局设置' }, '⚙'),
    el(
      'div',
      { class: 'popover' },
      group('调弦', select({
        value: state.tuning,
        options: TUNINGS.map((t) => ({ value: t.id, label: t.name })),
        onChange: (v) => { pinPopover('top-settings'); setState({ tuning: v }); },
      })),
      group('指板品数', pills({
        id: 'pop-frets',
        value: state.fretCount,
        options: [15, 21, 22, 24].map((n) => ({ value: n, label: `${n}品` })),
        onChange: (v) => { pinPopover('top-settings'); setState({ fretCount: v }); },
      })),
      group('升降号偏好', pills({
        id: 'pop-acc',
        value: state.accidental,
        options: [
          { value: 'auto', label: '自动' },
          { value: 'sharp', label: '♯' },
          { value: 'flat', label: '♭' },
        ],
        onChange: (v) => { pinPopover('top-settings'); setState({ accidental: v }); },
      })),
      group('持琴方向', pills({
        id: 'pop-hand',
        value: state.leftHanded ? 'left' : 'right',
        options: [
          { value: 'right', label: '右手琴' },
          { value: 'left', label: '左手琴' },
        ],
        onChange: (v) => { pinPopover('top-settings'); setState({ leftHanded: v === 'left' }); },
      })),
      group('舞台三宗师导师 (Ted · Guthrie · Eric)', pills({
        id: 'pop-mascot',
        value: state.mascot !== false ? 'on' : 'off',
        options: [
          { value: 'on', label: '常驻陪伴' },
          { value: 'off', label: '后台休息' },
        ],
        onChange: (v) => { pinPopover('top-settings'); setState({ mascot: v === 'on' }, { animate: false }); },
      })),
      el('div', { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: '2px' } },
        el('a', { href: 'tests.html', target: '_blank', style: { fontSize: '12px', color: 'var(--ink-3)', textDecoration: 'none' } }, '引擎自检 ↗'),
        btn('恢复默认', () => resetState()),
      ),
    ),
  );

  const jamButton = el(
    'button',
    {
      type: 'button',
      id: 'jam-btn',
      class: `jam-btn${isJamming ? ' is-live' : ''}`,
      title: '召唤 Ted Greene、Guthrie Govan 与 Eric Johnson 在当前调下轮番切音色对琴飙琴！',
      onclick: toggleJamBattle,
    },
    isJamming ? '⏹ 对琴中' : '⚡ 对琴',
  );

  dom.toolbar.replaceChildren(
    labelSwitch,
    jamButton,
    toneMenu,
    el(
      'button',
      {
        type: 'button',
        class: `icon-btn${isDark ? ' is-on' : ''}`,
        onclick: () => setState({ theme: isDark ? 'light' : 'dark' }, { animate: false }),
        title: isDark ? '切换为浅色主题' : '切换为深色主题',
      },
      isDark ? '☾' : '☀',
    ),
    settingsMenu,
  );
}

function render({ animate = true } = {}) {
  capturePillPositions();

  const ctx = makeContext();
  lastCtx = ctx;
  const { state, mode } = ctx;

  document.documentElement.setAttribute('data-theme', state.theme || 'light');
  stageRocker?.setEnabled(state.mascot !== false);
  guitarNerd?.setEnabled(state.mascot !== false);
  syncAmbientAura(ctx);
  renderTabs(state);
  renderToolbar(state);
  renderHeroBar(ctx);

  dom.railSlot.replaceChildren();
  mode.renderRail?.(dom.railSlot, ctx);

  dom.toneStrip.replaceChildren();
  mode.renderToneStrip?.(dom.toneStrip, ctx);

  dom.dock.replaceChildren();
  mode.renderDock?.(dom.dock, ctx);

  const view = mode.getView(ctx) || {};
  renderFretboard(dom.svg, view, {
    tuning: ctx.tuning,
    fretCount: ctx.fretCount,
    leftHanded: state.leftHanded,
    labelMode: view.labelMode || state.labelMode,
    useFlat: ctx.useFlat,
    rootPc: view.rootPc !== undefined ? view.rootPc : (mode.usesRoot ? state.root : null),
    tone: state.tone || 'neck',
    animate,
  });

  restorePinnedPopover();
  animatePillGliders();
  renderScopeIdle();
}

// 点击指板品格或直接点击 Tele 琴身上的琴颈/琴桥拾音器！
dom.svg.addEventListener('click', (e) => {
  const hit = hitTest(e);
  if (!hit || !lastCtx) return;
  const { state, tuning, mode, root } = lastCtx;

  if (hit.pickup) {
    const nextTone = hit.pickup; // 'neck' | 'twang'
    audio.setTone(nextTone);
    setState({ tone: nextTone, sound: true }, { animate: false });
    const r = 48 + (state.root ?? 7);
    audio.strum([r, r + 7, r + 12, r + 16], { gap: 0.04 });
    pingEcho(nextTone === 'neck' ? '已激活：琴颈清音拾音器' : '已激活：琴桥斜置亮音拾音器 (Twang)', '#0b57d0');
    return;
  }

  const midi = midiAt(tuning, hit.string, hit.fret);
  const pc = pcAt(tuning, hit.string, hit.fret);
  const handled = mode.onFretClick?.({ ...hit, midi }, lastCtx);

  if (state.sound && handled !== 'silent') audio.play(midi);
  const accent = pc === root && mode.usesRoot ? ROLE_COLORS.root : '#0b57d0';
  triggerPluckEffect(dom.svg, hit.string, hit.fret, accent);
  pulseToneCard(pc);
  if (hit.fret >= 12) stageRocker?.react('highBend');

  const degText = mode.usesRoot ? ` · ${DEFAULT_DEGREES[intervalBetween(root, pc)]}` : '';
  pingEcho(
    `${midiToName(midi, lastCtx.useFlat)} · ${stringLabel(hit.string)}${hit.fret === 0 ? '空弦' : `${hit.fret}品`}${degText}`,
    accent,
  );
});

document.addEventListener('click', (e) => {
  const clickedDetails = e.target.closest('details.pop-menu');
  document.querySelectorAll('details.pop-menu[open]').forEach((d) => {
    if (d !== clickedDetails) d.removeAttribute('open');
  });
});

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    document.querySelectorAll('details.pop-menu[open]').forEach((d) => d.removeAttribute('open'));
    return;
  }
  if (e.target.closest('input, select, textarea')) return;
  const state = getState();
  if (!getMode(state.mode).usesRoot) return;
  if (e.key === 'ArrowRight') setState({ root: (state.root + 1) % 12 });
  if (e.key === 'ArrowLeft') setState({ root: (state.root + 11) % 12 });
});

window.addEventListener('resize', () => {
  updateNavGlider();
  animatePillGliders();
  renderScopeIdle();
});

// 记录上一次快照，精准感知用户的每一次指型、图层、调性、音色或工作区切换，触发三宗师实时情境点评！
function currentCagedShape(s) {
  const cm = { quality: 'major', posIdx: 0, ...(s.modes?.caged || {}) };
  const tuning = getTuning(s.tuning);
  const all = cagedInstances(s.root, cm.quality, tuning, s.fretCount).filter((i) => i.lo >= -1 && i.hi <= s.fretCount);
  const seen = new Set();
  const five = [];
  for (const inst of all) {
    if (seen.has(inst.shape)) continue;
    seen.add(inst.shape);
    five.push(inst);
    if (five.length === 5) break;
  }
  const idx = Math.min(cm.posIdx, Math.max(0, five.length - 1));
  return five[idx]?.shape || 'G';
}

function snapshot(s) {
  const cm = { quality: 'major', posIdx: 0, layer: 'pentatonic', overview: false, neighbors: false, ...(s.modes?.caged || {}) };
  const hm = { sub: 'scale', scale: 'minPent', chord: 'maj7', triadQuality: 'maj', ...(s.modes?.harmony || {}) };
  return {
    mode: s.mode,
    root: s.root,
    tone: s.tone || 'neck',
    labelMode: s.labelMode,
    cagedQuality: cm.quality,
    cagedPosIdx: cm.posIdx,
    cagedShape: currentCagedShape(s),
    cagedLayer: cm.layer,
    cagedOverview: cm.overview,
    cagedNeighbors: cm.neighbors,
    harmonySub: hm.sub,
    harmonyScale: hm.scale,
    harmonyChord: hm.chord,
  };
}

let prevSnap = snapshot(getState());

function dispatchMaestroCommentary(prev, next) {
  if (!stageRocker || isJamming) return;

  // 1. 切换音色
  if (prev.tone !== next.tone) {
    stageRocker.comment(`tone_${next.tone}`);
    return;
  }
  // 2. 切换标注模式（音名 / 音级 / 呼吸 / 盲记）
  if (prev.labelMode !== next.labelMode) {
    stageRocker.comment(`label_${next.labelMode}`);
    return;
  }
  // 3. 切换顶部大工作区
  if (prev.mode !== next.mode) {
    if (next.mode === 'caged') stageRocker.comment(`shape_${next.cagedShape}`);
    else if (next.mode === 'harmony') stageRocker.comment(`harmony_${next.harmonySub}`);
    else if (next.mode === 'fretmap') stageRocker.comment('mode_fretmap');
    else if (next.mode === 'quiz') stageRocker.comment('mode_quiz');
    return;
  }
  // 4. 关系大小调一键翻转（根音与大小调同时改变）
  if (prev.root !== next.root && prev.cagedQuality !== next.cagedQuality) {
    stageRocker.comment('relative_switch');
    return;
  }
  // 5. 切换根音 / 调
  if (prev.root !== next.root) {
    stageRocker.comment('key_change');
    return;
  }
  // 6. CAGED 内部操作（点进具体指型 C/A/G/E/D、切图层、开全景、开邻近音）
  if (next.mode === 'caged') {
    if (prev.cagedPosIdx !== next.cagedPosIdx || (prev.cagedOverview && !next.cagedOverview)) {
      stageRocker.comment(`shape_${next.cagedShape}`);
      return;
    }
    if (!prev.cagedOverview && next.cagedOverview) {
      stageRocker.comment('overview_on');
      return;
    }
    if (!prev.cagedNeighbors && next.cagedNeighbors) {
      stageRocker.comment('neighbors_on');
      return;
    }
    if (prev.cagedLayer !== next.cagedLayer) {
      stageRocker.comment(`layer_${next.cagedLayer}`);
      return;
    }
    if (prev.cagedQuality !== next.cagedQuality) {
      stageRocker.comment(`shape_${next.cagedShape}`);
      return;
    }
  }
  // 7. 音阶与和弦工作区内部切换
  if (next.mode === 'harmony') {
    if (prev.harmonySub !== next.harmonySub) {
      stageRocker.comment(`harmony_${next.harmonySub}`);
      return;
    }
    if (prev.harmonyScale !== next.harmonyScale) {
      stageRocker.comment('harmony_scale');
      return;
    }
    if (prev.harmonyChord !== next.harmonyChord) {
      stageRocker.comment('harmony_chord');
    }
  }
}

subscribe((s, meta) => {
  render(meta);
  const nextSnap = snapshot(s);
  dispatchMaestroCommentary(prevSnap, nextSnap);
  prevSnap = nextSnap;
});
render();

return { render: render };
})();
})();
