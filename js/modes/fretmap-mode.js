// 工作区 3 · 音名与音程（悬浮胶囊坞版）
import { NATURAL_PCS } from '../core/notes.js?v=14';
import { DEFAULT_DEGREES, INTERVAL_NAMES, intervalBetween } from '../core/theory.js?v=14';
import { allPositions, positionsOf, pcAt, stringLabel } from '../core/fretboard-model.js?v=14';
import { NOTE_COLORS, ROLE_COLORS } from '../ui/palette.js?v=14';
import { el, pills, multiPills, btn, dockSep } from '../ui/controls.js?v=14';

const IV_COLORS = [
  '#d93025', '#747775', '#e37400', '#1a73e8', '#0b57d0', '#558b2f',
  '#c2185b', '#188038', '#8d6e63', '#b06000', '#9334e6', '#6a1b9a',
];

export default {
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
