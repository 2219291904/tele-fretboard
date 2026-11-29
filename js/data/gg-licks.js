// Guthrie Govan（当代全能融合吉他怪兽、《Waves》《Fives》《Regret #9》、The Aristocrats）5 段招牌乐句
// 涵盖全指板歌唱滑音、半音围绕经过音（Chromatic Enclosure）、双手跨度点弦与深情高音泣诉
import { mod12 } from '../core/notes.js?v=14';

export const GG_LICKS = [
  {
    id: 'wavesSlide',
    title: 'Guthrie《Waves》跨把位歌唱大滑音 🌊',
    pose: 'slide',
    // 在 3 弦与 2 弦上像人声一样从低把位一路滑向高把位甜区
    notes: [
      [2, 5,  0.00, 0.78], // G3
      [3, 4,  0.16, 0.76], // B3
      [3, 7,  0.30, 0.80], // slide -> D4
      [3, 9,  0.46, 0.82], // slide -> E4
      [3, 11, 0.64, 0.78], // slide -> F#4
      [4, 12, 0.82, 0.86], // B4 (sweet sustain!)
      [4, 15, 1.18, 0.82], // D5
      [5, 14, 1.34, 0.80], // F#5
      [5, 15, 1.50, 0.88], // G5 climax
      [4, 15, 1.84, 0.76], // D5
      [4, 12, 1.98, 0.78], // B4
      [3, 14, 2.12, 0.76], // A4
      [3, 12, 2.30, 0.86], // G4 resolve
    ],
  },
  {
    id: 'slipperyChromatic',
    title: 'Guthrie《Slippery Thing》半音围绕融合速弹 ⚡',
    pose: 'tap',
    // 经典爵士融合半音夹击（Chromatic Approach -> 目标三音 B 与根音 G），俏皮灵动！
    notes: [
      [2, 5,  0.00, 0.78], // G3
      [3, 3,  0.10, 0.72], // Bb3 (chromatic approach!)
      [3, 4,  0.20, 0.82], // -> B3 (3rd!)
      [3, 7,  0.30, 0.74], // D4
      [4, 5,  0.40, 0.74], // E4
      [4, 6,  0.50, 0.72], // F4 (blues/chromatic passing)
      [4, 7,  0.60, 0.76], // F#4
      [4, 8,  0.70, 0.82], // G4
      [5, 6,  0.81, 0.72], // Bb4
      [5, 7,  0.91, 0.84], // -> B4
      [5, 10, 1.03, 0.78], // D5
      [4, 11, 1.14, 0.72], // Bb4 enclosure
      [4, 13, 1.24, 0.72], // C5 enclosure
      [4, 12, 1.36, 0.88], // -> B4 bullseye target!
      [3, 12, 1.62, 0.84], // G4
    ],
  },
  {
    id: 'fivesSkip',
    title: 'Guthrie《Fives》五拍子跨弦混合点拨 🎲',
    pose: 'slide',
    // 5/8 律动感（1-2-3-4-5 分组），轻快跳跃于开阔音程之间
    notes: [
      // 第一组 5 音
      [1, 10, 0.00, 0.82], // G3
      [2, 12, 0.12, 0.74], // D4
      [3, 11, 0.24, 0.78], // F#4
      [4, 8,  0.36, 0.76], // G4
      [5, 10, 0.48, 0.84], // D5
      // 第二组 5 音
      [1, 7,  0.64, 0.82], // E3
      [2, 9,  0.76, 0.74], // B3
      [3, 9,  0.88, 0.78], // E4
      [4, 7,  1.00, 0.76], // F#4
      [5, 7,  1.12, 0.84], // B4
      // 收束利底亚升四度色彩 -> 大三和弦
      [2, 10, 1.30, 0.78], // C4
      [3, 12, 1.43, 0.78], // G4
      [4, 13, 1.56, 0.78], // C5
      [4, 12, 1.72, 0.84], // B4
      [3, 12, 1.90, 0.86], // G4
    ],
  },
  {
    id: 'tappedLydian',
    title: 'Guthrie 招牌：双手八指利底亚点弦瀑布 🔥',
    pose: 'tap',
    // 左手锤钩 + 右手高八度跨品点弦（G Lydian: G A B C# D E F#）
    notes: [
      [2, 5,  0.00, 0.76], // G3
      [2, 7,  0.09, 0.72], // A3
      [2, 9,  0.18, 0.74], // B3
      [2, 16, 0.27, 0.84], // Right-hand TAP F#4!
      [3, 6,  0.37, 0.74], // C#4 (#11 Lydian!)
      [3, 7,  0.46, 0.74], // D4
      [3, 9,  0.55, 0.74], // E4
      [3, 16, 0.64, 0.84], // Right-hand TAP B4!
      [4, 7,  0.74, 0.74], // F#4
      [4, 8,  0.83, 0.74], // G4
      [4, 10, 0.92, 0.76], // A4
      [4, 17, 1.01, 0.86], // Right-hand TAP E5!
      [5, 9,  1.12, 0.78], // C#5 (#11!)
      [5, 10, 1.22, 0.80], // D5
      [5, 14, 1.34, 0.82], // F#5
      [5, 15, 1.48, 0.90], // G5 resolve!
    ],
  },
  {
    id: 'regretCry',
    title: 'Guthrie《Regret #9》泣诉揉弦高潮句 🌌',
    pose: 'bend',
    // 极具呼吸动态的慢速泣诉推弦感接爆发连复段
    notes: [
      [3, 9,  0.00, 0.74], // E4
      [3, 11, 0.24, 0.76], // F#4
      [3, 12, 0.48, 0.86], // G4 (held)
      [4, 12, 0.92, 0.82], // B4
      [4, 15, 1.18, 0.88], // D5 (emotional cry!)
      [5, 12, 1.62, 0.78], // E5
      [5, 14, 1.73, 0.80], // F#5
      [5, 15, 1.84, 0.88], // G5
      [5, 17, 2.02, 0.92], // A5 soaring peak!
      [5, 15, 2.42, 0.82], // G5
      [5, 14, 2.56, 0.78], // F#5
      [4, 15, 2.70, 0.80], // D5
      [4, 12, 2.88, 0.88], // B4 soulful landing
    ],
  },
];

let lastGgIdx = -1;

export function pickRandomGgLick({ rootPc = 7, quality = 'major', tuning, fretCount = 22 }) {
  const pool = GG_LICKS.map((_, i) => i).filter((i) => i !== lastGgIdx);
  const idx = pool[Math.floor(Math.random() * pool.length)];
  lastGgIdx = idx;
  const lick = GG_LICKS[idx];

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
    const score = 100 - Math.abs(avg - 10.5);
    if (score > bestScore) {
      bestScore = score;
      bestShift = sh;
    }
  }

  const events = lick.notes.map(([s, f, t, gain = 0.78]) => {
    const adjFret = Math.max(0, Math.min(fretCount, f + bestShift + (stdMidi[s] - tuning.midi[s])));
    return { string: s, fret: adjFret, delayMs: Math.round(t * 1000), gain };
  });

  const lastDelay = events[events.length - 1]?.delayMs || 2200;
  return {
    id: lick.id,
    title: lick.title,
    pose: lick.pose,
    durationMs: lastDelay + 1400,
    events,
  };
}
