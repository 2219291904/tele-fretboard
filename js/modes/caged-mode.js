// 工作区 1 · CAGED 把位（极简 5 步轻轨 + 纯净聚光灯指板 + 底部三段式悬浮胶囊坞）
import { cagedInstances, CAGED_SETS, shapeLabel } from '../data/caged.js?v=14';
import { buildPitchMap } from '../core/theory.js?v=14';
import { pcAt, positionsOf, hasStandardIntervals, midiAt } from '../core/fretboard-model.js?v=14';
import { ROLE_COLORS, SHAPE_COLORS } from '../ui/palette.js?v=14';
import { el, keyPopover, pills, btn, dockSep, miniToneStrip } from '../ui/controls.js?v=14';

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

export default {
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
