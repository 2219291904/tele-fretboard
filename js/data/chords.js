// 和弦数据：intervals 为真实半音数（9 度 = 14），degrees 为对应音级标签
export const CHORDS = [
  // 三和弦
  { id: 'maj', symbol: '', name: '大三和弦', group: '三和弦', intervals: [0, 4, 7], degrees: ['1', '3', '5'] },
  { id: 'min', symbol: 'm', name: '小三和弦', group: '三和弦', intervals: [0, 3, 7], degrees: ['1', '♭3', '5'] },
  { id: 'dim', symbol: '°', name: '减三和弦', group: '三和弦', intervals: [0, 3, 6], degrees: ['1', '♭3', '♭5'] },
  { id: 'aug', symbol: '+', name: '增三和弦', group: '三和弦', intervals: [0, 4, 8], degrees: ['1', '3', '♯5'] },
  { id: 'sus2', symbol: 'sus2', name: '挂二和弦', group: '三和弦', intervals: [0, 2, 7], degrees: ['1', '2', '5'] },
  { id: 'sus4', symbol: 'sus4', name: '挂四和弦', group: '三和弦', intervals: [0, 5, 7], degrees: ['1', '4', '5'] },
  { id: 'five', symbol: '5', name: '强力和弦', group: '三和弦', intervals: [0, 7], degrees: ['1', '5'] },
  // 七和弦
  { id: 'maj7', symbol: 'maj7', name: '大七和弦', group: '七和弦', intervals: [0, 4, 7, 11], degrees: ['1', '3', '5', '7'] },
  { id: 'dom7', symbol: '7', name: '属七和弦', group: '七和弦', intervals: [0, 4, 7, 10], degrees: ['1', '3', '5', '♭7'] },
  { id: 'm7', symbol: 'm7', name: '小七和弦', group: '七和弦', intervals: [0, 3, 7, 10], degrees: ['1', '♭3', '5', '♭7'] },
  { id: 'm7b5', symbol: 'm7♭5', name: '半减七和弦', group: '七和弦', intervals: [0, 3, 6, 10], degrees: ['1', '♭3', '♭5', '♭7'] },
  { id: 'dim7', symbol: '°7', name: '减七和弦', group: '七和弦', intervals: [0, 3, 6, 9], degrees: ['1', '♭3', '♭5', '𝄫7'] },
  { id: 'mMaj7', symbol: 'm(maj7)', name: '小大七和弦', group: '七和弦', intervals: [0, 3, 7, 11], degrees: ['1', '♭3', '5', '7'] },
  { id: 'dom7sus4', symbol: '7sus4', name: '属七挂四', group: '七和弦', intervals: [0, 5, 7, 10], degrees: ['1', '4', '5', '♭7'] },
  // 六和弦与延伸
  { id: 'six', symbol: '6', name: '大六和弦', group: '六和弦 / 延伸', intervals: [0, 4, 7, 9], degrees: ['1', '3', '5', '6'] },
  { id: 'm6', symbol: 'm6', name: '小六和弦', group: '六和弦 / 延伸', intervals: [0, 3, 7, 9], degrees: ['1', '♭3', '5', '6'] },
  { id: 'add9', symbol: 'add9', name: '加九和弦', group: '六和弦 / 延伸', intervals: [0, 4, 7, 14], degrees: ['1', '3', '5', '9'] },
  { id: 'dom9', symbol: '9', name: '属九和弦', group: '六和弦 / 延伸', intervals: [0, 4, 7, 10, 14], degrees: ['1', '3', '5', '♭7', '9'] },
  { id: 'maj9', symbol: 'maj9', name: '大九和弦', group: '六和弦 / 延伸', intervals: [0, 4, 7, 11, 14], degrees: ['1', '3', '5', '7', '9'] },
  { id: 'm9', symbol: 'm9', name: '小九和弦', group: '六和弦 / 延伸', intervals: [0, 3, 7, 10, 14], degrees: ['1', '♭3', '5', '♭7', '9'] },
  { id: 'dom7b9', symbol: '7♭9', name: '属七降九', group: '六和弦 / 延伸', intervals: [0, 4, 7, 10, 13], degrees: ['1', '3', '5', '♭7', '♭9'] },
  { id: 'dom7s9', symbol: '7♯9', name: '属七升九（亨德里克斯）', group: '六和弦 / 延伸', intervals: [0, 4, 7, 10, 15], degrees: ['1', '3', '5', '♭7', '♯9'] },
  { id: 'dom13', symbol: '13', name: '属十三和弦', group: '六和弦 / 延伸', intervals: [0, 4, 7, 10, 21], degrees: ['1', '3', '5', '♭7', '13'] },
];

export const getChord = (id) => CHORDS.find((c) => c.id === id) ?? CHORDS[0];

/** 三和弦（用于转位练习） */
export const TRIADS = {
  maj: { name: '大三', intervals: [0, 4, 7], degrees: ['1', '3', '5'] },
  min: { name: '小三', intervals: [0, 3, 7], degrees: ['1', '♭3', '5'] },
  dim: { name: '减三', intervals: [0, 3, 6], degrees: ['1', '♭3', '♭5'] },
  aug: { name: '增三', intervals: [0, 4, 8], degrees: ['1', '3', '♯5'] },
};
