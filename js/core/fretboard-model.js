// 指板模型：(弦, 品) 与音高的对应关系
// 约定：string 0 = 6 弦（最低音 E），string 5 = 1 弦（最高音 E）
import { mod12 } from './notes.js?v=14';

export const STRING_COUNT = 6;

export function midiAt(tuning, string, fret) {
  return tuning.midi[string] + fret;
}

export function pcAt(tuning, string, fret) {
  return mod12(midiAt(tuning, string, fret));
}

/** 中文弦名：string 0 -> “6 弦” */
export function stringLabel(string) {
  return `${STRING_COUNT - string} 弦`;
}

/** 遍历指板上的全部位置 */
export function allPositions(tuning, fretCount) {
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
export function positionsOf(tuning, fretCount, pcs, { fretMin = 0, fretMax = fretCount } = {}) {
  const has = (pc) => (pcs instanceof Map || pcs instanceof Set ? pcs.has(pc) : pcs.includes(pc));
  return allPositions(tuning, fretCount).filter(
    (p) => p.fret >= fretMin && p.fret <= fretMax && has(p.pc),
  );
}

/** 判断调弦的相邻弦音程是否与标准调弦一致（如降半音调弦） */
export function hasStandardIntervals(tuning) {
  const std = [0, 5, 10, 15, 19, 24];
  return tuning.midi.every((m, i) => m - tuning.midi[0] === std[i]);
}
