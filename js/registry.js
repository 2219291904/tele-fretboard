// 4 个不重叠的核心工作区注册表
import cagedMode from './modes/caged-mode.js?v=14';
import harmonyMode from './modes/harmony-mode.js?v=14';
import fretmapMode from './modes/fretmap-mode.js?v=14';
import quizMode from './modes/quiz-mode.js?v=14';

export const MODES = [cagedMode, harmonyMode, fretmapMode, quizMode];

export const getMode = (id) => MODES.find((m) => m.id === id) ?? MODES[0];
