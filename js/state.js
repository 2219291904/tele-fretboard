// 全局状态管理（v2 · 默认明亮干净 Google Surface 浅色主题）
const STORAGE_KEY = 'tele-studio-state-v3';

export const DEFAULT_STATE = {
  mode: 'caged',
  theme: 'light',       // light | dark
  tone: 'neck',         // neck | twang | crunch | jazz
  root: 7,              // G
  accidental: 'auto',   // auto | sharp | flat
  labelMode: 'note',    // note | degree | none
  tuning: 'standard',
  fretCount: 22,
  leftHanded: false,
  sound: true,
  mascot: true,         // 舞台屋顶 Eric Johnson 小人彩蛋开关
  modes: {},
};

function load() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
    return { ...DEFAULT_STATE, ...saved, modes: { ...(saved.modes || {}) } };
  } catch {
    return { ...DEFAULT_STATE };
  }
}

let state = load();
const subscribers = new Set();

function save() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    /* ignore */
  }
}

export const getState = () => state;

export function setState(patch, meta = {}) {
  state = { ...state, ...patch };
  save();
  subscribers.forEach((fn) => fn(state, meta));
}

export function getModeState(id, defaults = {}) {
  return { ...defaults, ...(state.modes[id] || {}) };
}

export function setModeState(id, patch, meta = {}) {
  setState({ modes: { ...state.modes, [id]: { ...(state.modes[id] || {}), ...patch } } }, meta);
}

export function resetState() {
  state = { ...DEFAULT_STATE, modes: {} };
  save();
  subscribers.forEach((fn) => fn(state, {}));
}

export function subscribe(fn) {
  subscribers.add(fn);
  return () => subscribers.delete(fn);
}
