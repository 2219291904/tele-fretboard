// 乐理计算：音程、音级、角色（纯函数）
import { mod12 } from './notes.js?v=14';

export const DEFAULT_DEGREES = ['1', '♭2', '2', '♭3', '3', '4', '♭5', '5', '♭6', '6', '♭7', '7'];

export const INTERVAL_NAMES = [
  '纯一度 / 八度', '小二度', '大二度', '小三度', '大三度', '纯四度',
  '三全音', '纯五度', '小六度', '大六度', '小七度', '大七度',
];

/**
 * 根据根音、音程（半音数）与可选的音级标签，构建 pc -> { semi, degree, role } 映射
 */
export function buildPitchMap(rootPc, intervals, degrees) {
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
export function roleOfDegree(degree) {
  const n = parseInt(String(degree).replace(/[^0-9]/g, ''), 10);
  if (n === 1 || n === 8) return 'root';
  if (n === 3) return 'third';
  if (n === 5) return 'fifth';
  if (n === 7) return 'seventh';
  if (n === 9 || n === 11 || n === 13) return 'tension';
  return 'other';
}

/** 两音之间的音程（0–11） */
export function intervalBetween(fromPc, toPc) {
  return mod12(toPc - fromPc);
}

/** 音阶的全/半音结构描述，例如 “全 全 半 全 全 全 半” */
export function stepFormula(intervals) {
  const sorted = [...new Set(intervals.map(mod12))].sort((a, b) => a - b);
  const steps = [];
  for (let i = 0; i < sorted.length; i++) {
    const next = i === sorted.length - 1 ? sorted[0] + 12 : sorted[i + 1];
    steps.push(next - sorted[i]);
  }
  const word = { 1: '半', 2: '全', 3: '全半', 4: '两全' };
  return steps.map((s) => word[s] ?? `${s}`).join(' ');
}
