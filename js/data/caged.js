// CAGED 系统数据与计算
//
// 所有形状都以“C 调 / C 小调”为参照写成绝对品位（标准调弦），
// 计算其它调时整体平移即可。
//   chord  : 该形状的经典和弦按法 [弦, 品]
//   window : 每根弦上该把位覆盖的品位范围 [最低品, 最高品]，用于推导五声/音阶把位
// 弦序号：0 = 6 弦（低音 E） … 5 = 1 弦（高音 E）
import { mod12 } from '../core/notes.js?v=14';
import { hasStandardIntervals } from '../core/fretboard-model.js?v=14';

export const SHAPE_ORDER = ['C', 'A', 'G', 'E', 'D'];

const win = (lo, hi, overrides = {}) =>
  [0, 1, 2, 3, 4, 5].map((s) => overrides[s] ?? [lo, hi]);

// 大调形状（以 C 大调为参照）
export const MAJOR_SHAPES = {
  C: { chord: [[1, 3], [2, 2], [3, 0], [4, 1], [5, 0]], window: win(0, 3), roots: '5 弦（无名指）与 2 弦' },
  A: { chord: [[1, 3], [2, 5], [3, 5], [4, 5], [5, 3]], window: win(2, 5, { 4: [3, 6] }), roots: '5 弦与 3 弦' },
  G: { chord: [[0, 8], [1, 7], [2, 5], [3, 5], [4, 5], [5, 8]], window: win(4, 8), roots: '6 弦、3 弦与 1 弦' },
  E: { chord: [[0, 8], [1, 10], [2, 10], [3, 9], [4, 8], [5, 8]], window: win(7, 10), roots: '6 弦、4 弦与 1 弦' },
  D: { chord: [[2, 10], [3, 12], [4, 13], [5, 12]], window: win(9, 13), roots: '4 弦与 2 弦' },
};

// 小调形状（以 C 小调为参照）
// 小调把位与其关系大调的把位完全重合：Cm↔D、Am↔C、Gm↔A、Em↔G、Dm↔E
export const MINOR_SHAPES = {
  C: { chord: [[1, 3], [2, 1], [3, 0], [4, 1], [5, 3]], window: win(0, 4), roots: '5 弦与 2 弦' },
  A: { chord: [[1, 3], [2, 5], [3, 5], [4, 4], [5, 3]], window: win(3, 6), roots: '5 弦与 3 弦' },
  G: { chord: [[0, 8], [1, 6], [2, 5], [3, 5], [4, 8], [5, 8]], window: win(5, 8, { 4: [6, 9] }), roots: '6 弦、3 弦与 1 弦' },
  E: { chord: [[0, 8], [1, 10], [2, 10], [3, 8], [4, 8], [5, 8]], window: win(7, 11), roots: '6 弦、4 弦与 1 弦' },
  D: { chord: [[2, 10], [3, 12], [4, 13], [5, 11]], window: win(10, 13), roots: '4 弦与 2 弦' },
};

export const CAGED_SETS = {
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

export const shapeLabel = (shape, quality) => (quality === 'minor' ? `${shape}m 形` : `${shape} 形`);

/**
 * 计算某个调下指板范围内所有 CAGED 形状实例
 * @returns {Array<{shape, offset, window:[[lo,hi]...], chord:[[s,f]...], lo, hi}>}
 */
export function cagedInstances(rootPc, quality, tuning, fretCount) {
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
