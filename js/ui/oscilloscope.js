// 实时电吉他声波示波器微件（平时静默零功耗，拨弦瞬间唤醒 60fps 真实驻波绘制）
import { readWaveform } from '../audio/synth.js?v=14';

const buf = new Float32Array(1024);
let rafId = 0;
let idleFrames = 0;
let canvasEl = null;

function drawIdleLine(ctx2d, w, h, color) {
  ctx2d.clearRect(0, 0, w, h);
  ctx2d.beginPath();
  ctx2d.strokeStyle = color;
  ctx2d.globalAlpha = 0.28;
  ctx2d.lineWidth = 1.4;
  ctx2d.moveTo(0, h / 2);
  ctx2d.lineTo(w, h / 2);
  ctx2d.stroke();
  ctx2d.globalAlpha = 1;
}

export function attachOscilloscope(canvas) {
  canvasEl = canvas;
  if (!canvasEl) return;
  renderStatic();
}

function syncCanvasSize(canvas) {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const rect = canvas.getBoundingClientRect();
  const w = Math.max(160, Math.round(rect.width || 200));
  const h = Math.max(32, Math.round(rect.height || 38));
  if (canvas.width !== w * dpr || canvas.height !== h * dpr) {
    canvas.width = w * dpr;
    canvas.height = h * dpr;
  }
  const ctx2d = canvas.getContext('2d');
  ctx2d.setTransform(dpr, 0, 0, dpr, 0, 0);
  return { ctx2d, w, h };
}

function strokeColor() {
  const dark = document.documentElement.getAttribute('data-theme') === 'dark';
  return dark ? '#e8836b' : '#b8372c';
}

export function renderStatic() {
  if (!canvasEl) return;
  const { ctx2d, w, h } = syncCanvasSize(canvasEl);
  drawIdleLine(ctx2d, w, h, strokeColor());
}

export function wakeOscilloscope() {
  if (!canvasEl) return;
  idleFrames = 0;
  if (rafId) return;

  const loop = () => {
    if (!canvasEl) {
      rafId = 0;
      return;
    }
    const { ctx2d, w, h } = syncCanvasSize(canvasEl);
    const col = strokeColor();
    const ok = readWaveform(buf);

    if (!ok) {
      drawIdleLine(ctx2d, w, h, col);
      rafId = 0;
      return;
    }

    // 计算均方根振幅并寻找上升过零点做稳相触发（波形不乱跑，像真示波器锁定基频！）
    let sumSq = 0;
    let triggerIdx = 0;
    let foundZero = false;
    for (let i = 1; i < 512; i++) {
      const v = buf[i];
      sumSq += v * v;
      if (!foundZero && buf[i - 1] < 0 && v >= 0) {
        triggerIdx = i;
        foundZero = true;
      }
    }
    const rms = Math.sqrt(sumSq / 512);
    if (rms < 0.0018) {
      idleFrames += 1;
    } else {
      idleFrames = 0;
    }

    ctx2d.clearRect(0, 0, w, h);

    // 柔和发光底线
    const samplesToDraw = 380;
    const mid = h / 2;
    const gain = Math.min(h * 0.44, h * 0.92);

    ctx2d.beginPath();
    for (let i = 0; i < samplesToDraw; i++) {
      const x = (i / (samplesToDraw - 1)) * w;
      // 两端汉宁包络窗收口，让波形左右边缘优雅归零不截断
      const win = Math.sin((i / (samplesToDraw - 1)) * Math.PI);
      const sample = buf[triggerIdx + i] || 0;
      const y = mid - sample * gain * win;
      if (i === 0) ctx2d.moveTo(x, y);
      else ctx2d.lineTo(x, y);
    }
    ctx2d.strokeStyle = col;
    ctx2d.lineWidth = 1.8;
    ctx2d.lineJoin = 'round';
    ctx2d.lineCap = 'round';
    ctx2d.stroke();

    if (idleFrames > 28) {
      drawIdleLine(ctx2d, w, h, col);
      rafId = 0;
      return;
    }
    rafId = requestAnimationFrame(loop);
  };

  rafId = requestAnimationFrame(loop);
}
