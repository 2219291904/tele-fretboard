// 手绘独立游戏墨水色盘（Isaac / Mewgenics 温暖复古手账质感）
export const ROLE_COLORS = {
  root: '#c8332b',    // 以撒红心朱砂 —— 根音锚点
  third: '#2f669e',   // 手账钢笔蓝 —— 三音
  fifth: '#3d7d47',   // 苔藓墨绿 —— 五音
  seventh: '#7c4299', // 紫水晶墨水 —— 七音
  tension: '#cc6b19', // 焦糖琥珀 —— 延伸音
  other: '#362d29',   // 炭笔浓黑 —— 其它音阶音
};

export const ROLE_LABELS = {
  root: '根音 1',
  third: '三音',
  fifth: '五音',
  seventh: '七音',
  tension: '延伸音',
  other: '音阶音',
};

export const SHAPE_COLORS = {
  C: '#c8332b',
  A: '#cc6b19',
  G: '#3d7d47',
  E: '#2f669e',
  D: '#7c4299',
};

export const NOTE_COLORS = [
  '#c8332b', '#ad2b59', '#cc6b19', '#a66d14', '#8f7514', '#527d2c',
  '#3d7d47', '#1f7378', '#2f669e', '#3c4a99', '#703591', '#99265c',
];

export function roleLegend(roles) {
  return roles.map((r) => ({ color: ROLE_COLORS[r], label: ROLE_LABELS[r], role: r }));
}
