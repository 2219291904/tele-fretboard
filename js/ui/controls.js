// 轻量灵动 UI 控件库（Floating Dock 版 · 支持 FLIP 滑块、按需选调浮层与微型音符互动条）
import { NATURAL_PCS, noteName, prefersFlat } from '../core/notes.js?v=14';

const pillMemory = new Map();
let pinnedPopId = null;

export function pinPopover(id) {
  pinnedPopId = id;
}

export function restorePinnedPopover() {
  if (!pinnedPopId) return;
  const target = document.querySelector(`details[data-pop-id="${pinnedPopId}"]`);
  if (target) target.setAttribute('open', '');
  pinnedPopId = null;
}

export function capturePillPositions() {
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

export function animatePillGliders() {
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

export function pulseToneCard(pc) {
  document.querySelectorAll(`.tone-card[data-tone-pc="${pc}"]`).forEach((card) => {
    card.classList.remove('is-singing');
    void card.offsetWidth;
    card.classList.add('is-singing');
    setTimeout(() => card.classList.remove('is-singing'), 420);
  });
}

export function el(tag, attrs = {}, ...children) {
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

export function group(label, control) {
  return el('div', { class: 'group' }, el('span', { class: 'group__label' }, label), control);
}

export function dockSep() {
  return el('span', { class: 'dock-sep', 'aria-hidden': 'true' });
}

/** 悬浮坞选调胶囊（平时只占一个按钮，点开浮出 12 音 + 可选大小调面板，选好根音自动收起） */
export function keyPopover({ ctx, label, quality, onQualityChange }) {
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
export function pills({ value, options, onChange, id }) {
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

export function multiPills({ values, options, onChange }) {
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

export function select({ value, options, onChange }) {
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

export function btn(label, onClick, variant = '') {
  return el('button', { type: 'button', class: `btn${variant ? ` btn--${variant}` : ''}`, onclick: onClick }, label);
}

export function fretRange({ min, max, fretCount, onChange }) {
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
export function miniToneStrip(pitchMap, ctx) {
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
