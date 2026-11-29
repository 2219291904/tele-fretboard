// 电吉他物理建模 + 拾音器谐振 + 电子管过载 + 弹簧混响合成引擎（纯 Web Audio，零外部音频）
import { midiToFreq } from '../core/notes.js?v=14';

export const TONE_PRESETS = [
  { id: 'neck', label: '琴颈清音', sub: 'Tele Neck Clean' },
  { id: 'twang', label: '琴桥亮音', sub: 'Tele Bridge Twang' },
  { id: 'crunch', label: '微过载', sub: 'Tube Crunch' },
  { id: 'jazz', label: '丝绒爵士', sub: 'Mellow Jazz' },
];

let ctx = null;
let chain = null;
let analyser = null;
let currentTone = 'neck';
const triggerListeners = new Set();
// 缓存不同拾音器拨弦位置的物理弦采样：(toneId:midi) -> AudioBuffer
const bufferCache = new Map();

export function onAudioTrigger(fn) {
  triggerListeners.add(fn);
  return () => triggerListeners.delete(fn);
}

/** 读取当前实时音频时域波形（供示波器使用），若未初始化返回 false */
export function readWaveform(targetArray) {
  if (!analyser || !ctx || ctx.state !== 'running') return false;
  analyser.getFloatTimeDomainData(targetArray);
  return true;
}

function makeDriveCurve(amount = 0) {
  const n = 8192;
  const curve = new Float32Array(n);
  if (amount <= 0.01) {
    for (let i = 0; i < n; i++) curve[i] = (i * 2) / n - 1;
    return curve;
  }
  const k = amount;
  for (let i = 0; i < n; i++) {
    const x = (i * 2) / n - 1;
    // 微非对称电子管软削波（保留偶次谐波温暖感）
    const asym = x + 0.08 * x * x;
    curve[i] = Math.tanh(asym * k) / Math.tanh(k);
  }
  return curve;
}

function makeSpringReverbImpulse(c) {
  const sr = c.sampleRate;
  const duration = 1.45;
  const len = Math.floor(sr * duration);
  const buf = c.createBuffer(2, len, sr);
  for (let ch = 0; ch < 2; ch++) {
    const d = buf.getChannelData(ch);
    let lp = 0;
    for (let i = 0; i < len; i++) {
      const t = i / sr;
      // 早期箱体反射 + 弹簧混响柔和尾音，经过一阶低通消除金属嘶声
      const env = Math.exp(-t * 3.8) * (1 + 0.25 * Math.sin(t * 48 + ch * 1.3));
      const white = Math.random() * 2 - 1;
      lp = lp * 0.72 + white * 0.28;
      d[i] = lp * env * 0.45;
    }
    // 几个离散早期反射脉冲，增加真实空间感
    for (const ms of [17, 31, 53]) {
      const idx = Math.floor((ms / 1000) * sr) + ch * 37;
      if (idx < len) d[idx] += 0.22;
    }
  }
  return buf;
}

function ensureAudio() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();

    const input = ctx.createGain();

    // 1. 琴体共鸣（低中频温暖度）
    const bodyEq = ctx.createBiquadFilter();
    bodyEq.type = 'peaking';
    bodyEq.frequency.value = 210;
    bodyEq.Q.value = 0.9;

    // 2. 单线圈拾音器特征谐振峰（Pickup Resonance）
    const pickupPeak = ctx.createBiquadFilter();
    pickupPeak.type = 'peaking';

    // 3. 电子管软削波级
    const preGain = ctx.createGain();
    const shaper = ctx.createWaveShaper();
    shaper.oversample = '4x';
    const postGain = ctx.createGain();

    // 4. 12 寸吉他音箱箱体滤波（滤除刺耳极高频与浑浊超低频）
    const cabHighpass = ctx.createBiquadFilter();
    cabHighpass.type = 'highpass';
    cabHighpass.frequency.value = 78;

    const cabLowpass = ctx.createBiquadFilter();
    cabLowpass.type = 'lowpass';

    // 5. 干湿比混响总线 + 轻度压缩防爆音
    const dryGain = ctx.createGain();
    const wetGain = ctx.createGain();
    const convolver = ctx.createConvolver();
    convolver.buffer = makeSpringReverbImpulse(ctx);

    const limiter = ctx.createDynamicsCompressor();
    limiter.threshold.value = -8;
    limiter.knee.value = 12;
    limiter.ratio.value = 6;
    limiter.attack.value = 0.003;
    limiter.release.value = 0.12;

    const master = ctx.createGain();
    master.gain.value = 0.72;

    analyser = ctx.createAnalyser();
    analyser.fftSize = 1024;
    analyser.smoothingTimeConstant = 0.75;

    input
      .connect(bodyEq)
      .connect(pickupPeak)
      .connect(preGain)
      .connect(shaper)
      .connect(postGain)
      .connect(cabHighpass)
      .connect(cabLowpass);

    cabLowpass.connect(dryGain).connect(limiter);
    cabLowpass.connect(convolver).connect(wetGain).connect(limiter);
    limiter.connect(master).connect(analyser).connect(ctx.destination);

    chain = { input, bodyEq, pickupPeak, preGain, shaper, postGain, cabLowpass, dryGain, wetGain };
    applyToneParams(currentTone);
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function applyToneParams(toneId) {
  currentTone = toneId;
  if (!chain || !ctx) return;
  const now = ctx.currentTime;
  const { bodyEq, pickupPeak, preGain, shaper, postGain, cabLowpass, dryGain, wetGain } = chain;

  if (toneId === 'twang') {
    bodyEq.gain.setTargetAtTime(1.2, now, 0.02);
    pickupPeak.frequency.setTargetAtTime(2850, now, 0.02);
    pickupPeak.Q.setTargetAtTime(2.1, now, 0.02);
    pickupPeak.gain.setTargetAtTime(5.2, now, 0.02);
    preGain.gain.setTargetAtTime(1.15, now, 0.02);
    shaper.curve = makeDriveCurve(1.1);
    postGain.gain.setTargetAtTime(0.92, now, 0.02);
    cabLowpass.frequency.setTargetAtTime(5800, now, 0.02);
    cabLowpass.Q.setTargetAtTime(0.75, now, 0.02);
    dryGain.gain.setTargetAtTime(0.84, now, 0.02);
    wetGain.gain.setTargetAtTime(0.24, now, 0.02);
  } else if (toneId === 'crunch') {
    bodyEq.gain.setTargetAtTime(2.8, now, 0.02);
    pickupPeak.frequency.setTargetAtTime(1150, now, 0.02);
    pickupPeak.Q.setTargetAtTime(1.1, now, 0.02);
    pickupPeak.gain.setTargetAtTime(4.5, now, 0.02);
    preGain.gain.setTargetAtTime(2.6, now, 0.02);
    shaper.curve = makeDriveCurve(3.4);
    postGain.gain.setTargetAtTime(0.58, now, 0.02);
    cabLowpass.frequency.setTargetAtTime(3950, now, 0.02);
    cabLowpass.Q.setTargetAtTime(1.05, now, 0.02);
    dryGain.gain.setTargetAtTime(0.82, now, 0.02);
    wetGain.gain.setTargetAtTime(0.28, now, 0.02);
  } else if (toneId === 'jazz') {
    bodyEq.gain.setTargetAtTime(3.6, now, 0.02);
    pickupPeak.frequency.setTargetAtTime(750, now, 0.02);
    pickupPeak.Q.setTargetAtTime(0.8, now, 0.02);
    pickupPeak.gain.setTargetAtTime(2.0, now, 0.02);
    preGain.gain.setTargetAtTime(1.0, now, 0.02);
    shaper.curve = makeDriveCurve(0);
    postGain.gain.setTargetAtTime(1.05, now, 0.02);
    cabLowpass.frequency.setTargetAtTime(1950, now, 0.02);
    cabLowpass.Q.setTargetAtTime(0.65, now, 0.02);
    dryGain.gain.setTargetAtTime(0.78, now, 0.02);
    wetGain.gain.setTargetAtTime(0.32, now, 0.02);
  } else {
    // 默认：Tele Neck 温暖清音
    bodyEq.gain.setTargetAtTime(2.6, now, 0.02);
    pickupPeak.frequency.setTargetAtTime(2250, now, 0.02);
    pickupPeak.Q.setTargetAtTime(1.35, now, 0.02);
    pickupPeak.gain.setTargetAtTime(3.0, now, 0.02);
    preGain.gain.setTargetAtTime(1.08, now, 0.02);
    shaper.curve = makeDriveCurve(0.7);
    postGain.gain.setTargetAtTime(0.95, now, 0.02);
    cabLowpass.frequency.setTargetAtTime(4700, now, 0.02);
    cabLowpass.Q.setTargetAtTime(0.7, now, 0.02);
    dryGain.gain.setTargetAtTime(0.8, now, 0.02);
    wetGain.gain.setTargetAtTime(0.28, now, 0.02);
  }
}

export function setTone(toneId) {
  applyToneParams(toneId);
}

/**
 * 改进型扩展 Karplus–Strong 弦合成：
 * 1. 拨片位置梳状激励（模拟拨颈部 vs 琴桥的真实泛音分布）
 * 2. 全通/分数延迟插值校正高把位音准
 * 3. 频率相关阻尼让低音温厚延绵、高音清亮自然
 */
function buildStringBuffer(midi, toneId) {
  const profile = toneId === 'twang' ? 'bright' : toneId === 'jazz' ? 'mellow' : 'warm';
  const key = `${profile}:${midi}`;
  if (bufferCache.has(key)) return bufferCache.get(key);

  const c = ensureAudio();
  const sr = c.sampleRate;
  const freq = midiToFreq(midi);
  const duration = midi < 52 ? 3.1 : 2.6;
  const len = Math.floor(sr * duration);
  const buf = c.createBuffer(1, len, sr);
  const out = buf.getChannelData(0);

  const exactPeriod = sr / freq;
  // 一阶低通环路滤波器带来约 0.5 采样的群延迟，提前补偿确保高把位 100% 准音
  const delaySamples = Math.max(2, exactPeriod - 0.45);
  const N = Math.floor(delaySamples);
  const frac = delaySamples - N;

  // 初始拨弦波形：平滑噪声 + 拨弦点梳状滤波（模拟拨片离开琴弦瞬间的三角驻波）
  const raw = new Float32Array(N + 2);
  const smoothFactor = profile === 'bright' ? 0.28 : profile === 'mellow' ? 0.68 : 0.46;
  let lp = 0;
  for (let i = 0; i < N + 2; i++) {
    const n = Math.random() * 2 - 1;
    lp = lp * smoothFactor + n * (1 - smoothFactor);
    // 叠加轻微基波三角形态，让基音结实饱满不单薄
    const tri = 1 - Math.abs((2 * i) / N - 1) * 2;
    raw[i] = lp * 0.72 + tri * 0.28;
  }

  const pluckRatio = profile === 'bright' ? 0.14 : profile === 'mellow' ? 0.34 : 0.25;
  const combOffset = Math.max(1, Math.floor(N * pluckRatio));
  const ring = new Float32Array(N + 2);
  for (let i = 0; i < N + 2; i++) {
    ring[i] = raw[i] - raw[(i + combOffset) % (N + 1)] * 0.65;
  }

  // 阻尼与亮度参数
  const brightness = profile === 'bright' ? 0.26 : profile === 'mellow' ? 0.52 : 0.36;
  const sustain = Math.min(0.9991, 0.9968 + 0.0021 * Math.min(1, 160 / freq));

  const ringLen = N + 1;
  let wIdx = 0;
  let peak = 0;

  for (let i = 0; i < len; i++) {
    const rIdxA = (wIdx + 1) % ringLen;
    const rIdxB = wIdx;
    // 分数延迟线性插值
    const delayed = ring[rIdxA] * (1 - frac) + ring[rIdxB] * frac;
    const nextDelayed = ring[(rIdxA + 1) % ringLen];
    // 可调亮度低通阻尼
    const filtered = (delayed * (1 - brightness) + nextDelayed * brightness) * sustain;

    // 起始 6ms 拨片擦弦微瞬态（Pick Chirp），增加真实琴感
    let pickTransient = 0;
    if (i < sr * 0.006 && profile !== 'mellow') {
      const pEnv = 1 - i / (sr * 0.006);
      pickTransient = (Math.random() * 2 - 1) * pEnv * (profile === 'bright' ? 0.22 : 0.11);
    }

    const sample = delayed + pickTransient;
    out[i] = sample;
    ring[wIdx] = filtered;
    wIdx = (wIdx + 1) % ringLen;
    const abs = Math.abs(sample);
    if (abs > peak) peak = abs;
  }

  if (peak > 0) {
    const norm = 0.92 / peak;
    for (let i = 0; i < len; i++) out[i] *= norm;
  }

  bufferCache.set(key, buf);
  return buf;
}

export function play(midi, { delay = 0, gain = 0.78 } = {}) {
  const c = ensureAudio();
  if (!c || !chain) return;
  const buf = buildStringBuffer(midi, currentTone);
  const src = c.createBufferSource();
  src.buffer = buf;

  const g = c.createGain();
  const t = c.currentTime + delay;
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(gain, t + 0.003);
  g.gain.exponentialRampToValueAtTime(0.0008, t + buf.duration - 0.03);

  src.connect(g).connect(chain.input);
  src.start(t);
  src.stop(t + buf.duration);
  triggerListeners.forEach((fn) => fn({ midi, delay }));
}

export function playSequence(midis, { gap = 0.24 } = {}) {
  midis.forEach((m, i) => play(m, { delay: i * gap, gain: 0.72 }));
}

export function strum(midis, { gap = 0.038 } = {}) {
  [...midis].sort((a, b) => a - b).forEach((m, i) => play(m, { delay: i * gap, gain: 0.56 }));
}
