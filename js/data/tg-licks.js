// Ted Greene（“指板和声炼金术士”、《Chord Chemistry》作者、50s Telecaster 宗师）5 段招牌和弦旋律与对位乐句
// 包含多声部滚奏和弦（0.03s 琶音滚奏）与巴洛克反向对位低音线条，自动移调并在指板上多弦同步绽放！
import { mod12 } from '../core/notes.js?v=14';

export const TG_LICKS = [
  {
    id: 'jazzTurnaround',
    title: 'Ted 招牌：ii9 – V13♭9 – Imaj9 丝绒爵士解决 🍂',
    pose: 'ponder',
    // Am9 -> D13(b9) -> Gmaj9（《Modern Chord Progressions》最灵魂的变化属十三解决！）
    notes: [
      // Am9 (A2 - G3 - C4 - E4 - B4)
      [0, 5, 0.00, 0.68],
      [2, 5, 0.04, 0.64],
      [3, 5, 0.08, 0.66],
      [4, 5, 0.12, 0.68],
      [5, 7, 0.17, 0.78],
      // 旋律过渡音 A4
      [5, 5, 0.62, 0.68],
      // D13(b9) (D3 - F#3 - C4 - Eb4 - B4)
      [1, 5, 0.88, 0.70],
      [2, 4, 0.92, 0.64],
      [3, 5, 0.96, 0.66],
      [4, 4, 1.00, 0.68],
      [5, 7, 1.05, 0.78],
      // Gmaj9 (G2 - F#3 - A3 - D4 - F#4)
      [0, 3, 1.80, 0.74],
      [2, 4, 1.85, 0.65],
      [3, 2, 1.90, 0.68],
      [4, 3, 1.95, 0.70],
      [5, 2, 2.01, 0.80],
    ],
  },
  {
    id: 'baroqueCounterpoint',
    title: 'Ted 招牌：巴赫式 Tele 双声部反向对位 🎼',
    pose: 'baroque',
    // 低音声部稳步下行 (G -> F# -> E -> D -> C -> D -> G)，高音声部灵动对位交织
    notes: [
      // Beat 1: G2 + B3 -> D4
      [0, 3, 0.00, 0.76],
      [3, 4, 0.02, 0.72],
      [4, 3, 0.24, 0.70],
      // Beat 2: F#2 + D4 -> A3
      [0, 2, 0.48, 0.75],
      [4, 3, 0.50, 0.74],
      [3, 2, 0.72, 0.68],
      // Beat 3: E3 + G4 -> E4
      [2, 2, 0.96, 0.74],
      [5, 3, 0.98, 0.78],
      [4, 5, 1.20, 0.70],
      // Beat 4: D3 + F#4 -> D4
      [1, 5, 1.44, 0.74],
      [5, 2, 1.46, 0.76],
      [4, 3, 1.68, 0.68],
      // Beat 5: C3 + E4 -> D3 + F#3 + C4 (D7)
      [1, 3, 1.92, 0.75],
      [4, 5, 1.95, 0.76],
      [1, 5, 2.34, 0.72],
      [2, 4, 2.37, 0.66],
      [3, 5, 2.40, 0.70],
      [4, 3, 2.44, 0.74],
      // Cadence: G 温暖收束
      [0, 3, 2.92, 0.80],
      [2, 5, 2.96, 0.68],
      [3, 4, 3.00, 0.74],
      [4, 3, 3.05, 0.78],
    ],
  },
  {
    id: 'chordChemistryWalk',
    title: '《Chord Chemistry》Drop-2 和弦旋律漫步 📖',
    pose: 'stretch',
    // Gmaj7 -> Am7 -> G/B -> Cmaj9 -> G6/9
    notes: [
      // Gmaj7
      [0, 3, 0.00, 0.70],
      [2, 4, 0.03, 0.65],
      [3, 4, 0.06, 0.68],
      [4, 3, 0.09, 0.76],
      // Am7
      [0, 5, 0.58, 0.70],
      [2, 5, 0.61, 0.65],
      [3, 5, 0.64, 0.68],
      [4, 5, 0.67, 0.76],
      // G/B (宽跨度温暖第一转位)
      [0, 7, 1.16, 0.72],
      [2, 5, 1.19, 0.65],
      [3, 7, 1.22, 0.68],
      [4, 8, 1.25, 0.78],
      // Cmaj9
      [1, 3, 1.76, 0.72],
      [2, 2, 1.79, 0.65],
      [3, 4, 1.82, 0.68],
      [4, 3, 1.85, 0.74],
      [5, 3, 1.89, 0.78],
      // G6/9 钟声收尾
      [0, 3, 2.48, 0.74],
      [2, 2, 2.52, 0.66],
      [3, 2, 2.56, 0.68],
      [4, 3, 2.60, 0.72],
      [5, 3, 2.65, 0.82],
    ],
  },
  {
    id: 'harpHarmonics',
    title: 'Ted 招牌：竖琴人工泛音星光瀑布 ✦',
    pose: 'harmonics',
    // 实音与高八度泛音交替闪烁，如八音盒水晶瀑布（Gmaj9 泛音列）
    notes: [
      [1, 10, 0.00, 0.68], // G3
      [4, 15, 0.15, 0.62], // D5 harmonic shimmer
      [2, 9,  0.30, 0.66], // B3
      [5, 14, 0.45, 0.64], // F#5 harmonic shimmer
      [3, 7,  0.60, 0.66], // D4
      [5, 15, 0.75, 0.66], // G5 harmonic shimmer
      [3, 11, 0.90, 0.66], // F#4
      [5, 17, 1.05, 0.68], // A5 harmonic shimmer
      [4, 10, 1.20, 0.66], // A4
      [5, 19, 1.36, 0.72], // B5 bell peak!
      [4, 12, 1.56, 0.66], // B4
      [3, 12, 1.78, 0.70], // G4
      [2, 12, 2.02, 0.74], // D4
      [1, 10, 2.28, 0.80], // G3 warm root
    ],
  },
  {
    id: 'hymnInnerVoices',
    title: '《Send in the Clowns》内声部流动圣咏 🕯️',
    pose: 'stretch',
    // 外声部保持不动，中间内声部半音/全音柔美流动（Ted 最感人的编配手法）
    notes: [
      // G(add9)
      [0, 3, 0.00, 0.72],
      [2, 5, 0.04, 0.66],
      [3, 2, 0.08, 0.72],
      [4, 3, 0.12, 0.76],
      // 内声部 A3 -> B3, G3 -> F#3 (Gmaj7)
      [2, 4, 0.68, 0.70],
      [3, 4, 0.72, 0.72],
      // 内声部 F#3 -> E3 (G6)
      [2, 2, 1.28, 0.70],
      [4, 3, 1.32, 0.72],
      // Cm6/G（温柔小下属借用和弦 iv6！）
      [0, 3, 1.88, 0.72],
      [2, 1, 1.92, 0.68],
      [3, 2, 1.96, 0.70],
      [4, 4, 2.00, 0.76],
      // 回到温暖纯净 G 大三和弦
      [0, 3, 2.68, 0.76],
      [2, 5, 2.72, 0.66],
      [3, 4, 2.76, 0.72],
      [4, 3, 2.81, 0.80],
    ],
  },
];

let lastTgIdx = -1;

export function pickRandomTgLick({ rootPc = 7, quality = 'major', tuning, fretCount = 22 }) {
  const pool = TG_LICKS.map((_, i) => i).filter((i) => i !== lastTgIdx);
  const idx = pool[Math.floor(Math.random() * pool.length)];
  lastTgIdx = idx;
  const lick = TG_LICKS[idx];

  const majorRoot = quality === 'minor' ? mod12(rootPc + 3) : mod12(rootPc);
  const baseDelta = mod12(majorRoot - 7);
  const stdMidi = [40, 45, 50, 55, 59, 64];
  const candidates = [baseDelta - 12, baseDelta, baseDelta + 12];

  let bestShift = 0;
  let bestScore = -1e9;
  for (const sh of candidates) {
    const mapped = lick.notes.map(([s, f]) => f + sh + (stdMidi[s] - tuning.midi[s]));
    const minF = Math.min(...mapped);
    const maxF = Math.max(...mapped);
    if (minF < 0 || maxF > fretCount) continue;
    const avg = (minF + maxF) / 2;
    // Ted 的和弦把位最偏爱温润的中低把位（4–10品）
    const score = 100 - Math.abs(avg - 6.5);
    if (score > bestScore) {
      bestScore = score;
      bestShift = sh;
    }
  }

  const events = lick.notes.map(([s, f, t, gain = 0.68]) => {
    const adjFret = Math.max(0, Math.min(fretCount, f + bestShift + (stdMidi[s] - tuning.midi[s])));
    return { string: s, fret: adjFret, delayMs: Math.round(t * 1000), gain };
  });

  const lastDelay = events[events.length - 1]?.delayMs || 2200;
  return {
    id: lick.id,
    title: lick.title,
    pose: lick.pose,
    durationMs: lastDelay + 1600,
    events,
  };
}
