// 音名与音高基础工具（纯函数，无 DOM）

export const mod12 = (n) => ((n % 12) + 12) % 12;

const SHARP_NAMES = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B'];
const FLAT_NAMES = ['C', 'D♭', 'D', 'E♭', 'E', 'F', 'G♭', 'G', 'A♭', 'A', 'B♭', 'B'];

export const NATURAL_PCS = [0, 2, 4, 5, 7, 9, 11];

export function noteName(pc, useFlat = false) {
  return (useFlat ? FLAT_NAMES : SHARP_NAMES)[mod12(pc)];
}

export function isNatural(pc) {
  return NATURAL_PCS.includes(mod12(pc));
}

export function midiToFreq(midi) {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

export function midiToName(midi, useFlat = false) {
  return noteName(midi, useFlat) + (Math.floor(midi / 12) - 1);
}

// 习惯上使用降号的调
const FLAT_MAJOR_KEYS = new Set([5, 10, 3, 8, 1]); // F B♭ E♭ A♭ D♭
const FLAT_MINOR_KEYS = new Set([2, 7, 0, 5, 10, 3]); // Dm Gm Cm Fm B♭m E♭m

/** 根据调性判断是否倾向使用降号 */
export function prefersFlat(rootPc, quality = 'major') {
  const pc = mod12(rootPc);
  return quality === 'minor' ? FLAT_MINOR_KEYS.has(pc) : FLAT_MAJOR_KEYS.has(pc);
}

/** 结合用户设置（auto / sharp / flat）决定是否用降号 */
export function resolveFlat(accidental, rootPc, quality = 'major') {
  if (accidental === 'flat') return true;
  if (accidental === 'sharp') return false;
  if (rootPc == null) return false;
  return prefersFlat(rootPc, quality);
}
