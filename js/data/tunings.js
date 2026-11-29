// 调弦数据（MIDI 音高，从 6 弦到 1 弦）
export const TUNINGS = [
  { id: 'standard', name: '标准 E A D G B E', midi: [40, 45, 50, 55, 59, 64] },
  { id: 'halfDown', name: '降半音 E♭ A♭ D♭ G♭ B♭ E♭', midi: [39, 44, 49, 54, 58, 63] },
  { id: 'dropD', name: 'Drop D  D A D G B E', midi: [38, 45, 50, 55, 59, 64] },
  { id: 'dropC', name: 'Drop C  C G C F A D', midi: [36, 43, 48, 53, 57, 62] },
  { id: 'dadgad', name: 'DADGAD', midi: [38, 45, 50, 55, 57, 62] },
  { id: 'openG', name: '开放 G  D G D G B D', midi: [38, 43, 50, 55, 59, 62] },
  { id: 'openD', name: '开放 D  D A D F♯ A D', midi: [38, 45, 50, 54, 57, 62] },
  { id: 'openE', name: '开放 E  E B E G♯ B E', midi: [40, 47, 52, 56, 59, 64] },
];

export const getTuning = (id) => TUNINGS.find((t) => t.id === id) ?? TUNINGS[0];
