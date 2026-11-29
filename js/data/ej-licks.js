// Eric Johnson 5 段标志性经典乐句库（以 G 大调 / E 小调 标准调弦为基准品位）
// 每一步：[string(0=6弦..5=1弦), fretInG, beatTime(秒), gain(可选)]
// 播放时会根据当前用户所选的调（自动识别关系大小调！）平移到最舒服的把位，并在指板上逐音追光弹奏！
import { mod12 } from '../core/notes.js?v=14';

export const EJ_LICKS = [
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
export function pickRandomEjLick({ rootPc = 7, quality = 'major', tuning, fretCount = 22 }) {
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
