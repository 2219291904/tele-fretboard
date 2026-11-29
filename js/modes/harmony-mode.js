// 工作区 2 · 音阶与和弦（悬浮胶囊坞版）
import { SCALES, getScale, isMinorish } from '../data/scales.js?v=14';
import { CHORDS, getChord, TRIADS } from '../data/chords.js?v=14';
import { buildPitchMap, roleOfDegree } from '../core/theory.js?v=14';
import { positionsOf, pcAt } from '../core/fretboard-model.js?v=14';
import { mod12 } from '../core/notes.js?v=14';
import { ROLE_COLORS } from '../ui/palette.js?v=14';
import { el, group, keyPopover, pills, select, fretRange, btn, dockSep, miniToneStrip, pinPopover } from '../ui/controls.js?v=14';

const INV_COLORS = ['#d93025', '#1a73e8', '#e37400'];

export function findTriadVoicings(tuning, fretCount, rootPc, triad, lowString, inversions = [0, 1, 2]) {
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

export default {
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
