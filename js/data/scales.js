// 音阶数据：intervals 为相对根音的半音数；degrees 可选，未给出时使用默认音级名
export const SCALES = [
  // 基础
  { id: 'major', name: '大调（伊奥尼亚）', group: '基础', intervals: [0, 2, 4, 5, 7, 9, 11] },
  { id: 'minor', name: '自然小调（爱奥利亚）', group: '基础', intervals: [0, 2, 3, 5, 7, 8, 10] },
  { id: 'majPent', name: '大调五声', group: '五声 / 布鲁斯', intervals: [0, 2, 4, 7, 9] },
  { id: 'minPent', name: '小调五声', group: '五声 / 布鲁斯', intervals: [0, 3, 5, 7, 10] },
  { id: 'blues', name: '小调布鲁斯', group: '五声 / 布鲁斯', intervals: [0, 3, 5, 6, 7, 10] },
  { id: 'majBlues', name: '大调布鲁斯', group: '五声 / 布鲁斯', intervals: [0, 2, 3, 4, 7, 9] },
  // 教会调式
  { id: 'dorian', name: '多利亚', group: '调式', intervals: [0, 2, 3, 5, 7, 9, 10] },
  { id: 'phrygian', name: '弗里几亚', group: '调式', intervals: [0, 1, 3, 5, 7, 8, 10] },
  { id: 'lydian', name: '利底亚', group: '调式', intervals: [0, 2, 4, 6, 7, 9, 11], degrees: ['1', '2', '3', '♯4', '5', '6', '7'] },
  { id: 'mixolydian', name: '混合利底亚', group: '调式', intervals: [0, 2, 4, 5, 7, 9, 10] },
  { id: 'locrian', name: '洛克利亚', group: '调式', intervals: [0, 1, 3, 5, 6, 8, 10] },
  // 小调变体
  { id: 'harmonicMinor', name: '和声小调', group: '小调变体', intervals: [0, 2, 3, 5, 7, 8, 11] },
  { id: 'melodicMinor', name: '旋律小调', group: '小调变体', intervals: [0, 2, 3, 5, 7, 9, 11] },
  { id: 'phrygianDominant', name: '弗里几亚属音阶', group: '小调变体', intervals: [0, 1, 4, 5, 7, 8, 10] },
  // 对称音阶
  { id: 'wholeTone', name: '全音音阶', group: '对称音阶', intervals: [0, 2, 4, 6, 8, 10], degrees: ['1', '2', '3', '♯4', '♯5', '♭7'] },
  { id: 'dimHW', name: '减音阶（半全）', group: '对称音阶', intervals: [0, 1, 3, 4, 6, 7, 9, 10], degrees: ['1', '♭2', '♯2', '3', '♯4', '5', '6', '♭7'] },
  { id: 'dimWH', name: '减音阶（全半）', group: '对称音阶', intervals: [0, 2, 3, 5, 6, 8, 9, 11], degrees: ['1', '2', '♭3', '4', '♭5', '♭6', '6', '7'] },
  { id: 'chromatic', name: '半音阶', group: '对称音阶', intervals: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11] },
];

export const getScale = (id) => SCALES.find((s) => s.id === id) ?? SCALES[0];

/** 是否为小调色彩（含小三度而不含大三度） */
export const isMinorish = (intervals) => intervals.includes(3) && !intervals.includes(4);
