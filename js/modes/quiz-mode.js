// 工作区 4 · 互动练习（极简专注舞台 + 底部答题胶囊坞）
import { mod12, NATURAL_PCS, noteName } from '../core/notes.js?v=14';
import { pcAt, stringLabel, allPositions } from '../core/fretboard-model.js?v=14';
import { buildPitchMap } from '../core/theory.js?v=14';
import { cagedInstances, CAGED_SETS, SHAPE_ORDER, shapeLabel } from '../data/caged.js?v=14';
import { ROLE_COLORS } from '../ui/palette.js?v=14';
import { el, group, pills, multiPills, fretRange, btn, dockSep, pinPopover } from '../ui/controls.js?v=14';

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

export default {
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
