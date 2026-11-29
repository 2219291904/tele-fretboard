// 应用入口（v7 · 四合一完全体：Tele 琴身双拾音器联动 + 五度圈罗盘 + 实时声波示波器 + 随调弥散极光）
import { getState, setState, getModeState, setModeState, subscribe, resetState } from './state.js?v=14';
import { MODES, getMode } from './registry.js?v=14';
import { getTuning, TUNINGS } from './data/tunings.js?v=14';
import { getScale } from './data/scales.js?v=14';
import { getChord, TRIADS } from './data/chords.js?v=14';
import { cagedInstances } from './data/caged.js?v=14';
import { pickRandomEjLick } from './data/ej-licks.js?v=14';
import { pickRandomTgLick } from './data/tg-licks.js?v=14';
import { pickRandomGgLick } from './data/gg-licks.js?v=14';
import { mod12, noteName, midiToName, resolveFlat, prefersFlat } from './core/notes.js?v=14';
import { DEFAULT_DEGREES, intervalBetween } from './core/theory.js?v=14';
import { midiAt, pcAt, stringLabel } from './core/fretboard-model.js?v=14';
import { ROLE_COLORS } from './ui/palette.js?v=14';
import {
  renderFretboard,
  hitTest,
  showBoxPreview,
  setFocusHighlight,
  triggerPluckEffect,
  pulseMarkersByPc,
} from './ui/fretboard.js?v=14';
import {
  el,
  group,
  pills,
  select,
  btn,
  capturePillPositions,
  animatePillGliders,
  restorePinnedPopover,
  pinPopover,
  pulseToneCard,
} from './ui/controls.js?v=14';
import { attachOscilloscope, wakeOscilloscope, renderStatic as renderScopeIdle } from './ui/oscilloscope.js?v=14';
import { createStageRocker } from './ui/rocker.js?v=14';
import { mountGuitarNerd } from './ui/guitar-nerd.js?v=14';
import * as audio from './audio/synth.js?v=14';

const $ = (s) => document.querySelector(s);
const dom = {
  ambient: $('#ambient'),
  ambientPulse: $('#ambient-pulse'),
  tabs: $('#tabs'),
  glider: $('#nav-glider'),
  toolbar: $('#toolbar'),
  heroLead: $('#hero-lead'),
  compass: $('#compass'),
  scopeTag: $('#scope-tag'),
  scopeCanvas: $('#scope'),
  stageWrap: $('.stage-wrap'),
  railSlot: $('#rail-slot'),
  svg: $('#fretboard'),
  toneStrip: $('#tone-strip'),
  echo: $('#echo'),
  nerdSlot: $('#nerd-slot'),
  dock: $('#dock'),
};

let lastCtx = null;
let echoTimer = null;
let lastBloomAt = 0;

attachOscilloscope(dom.scopeCanvas);

const guitarNerd = mountGuitarNerd(dom.nerdSlot, {
  onBoingSound: (who) => {
    const s = getState();
    if (!s.sound) return;
    const base = 60 + (s.root ?? 7);
    if (who === 'cat') {
      // 小黑猫傲娇高音小二度/三度喵叫拨弦
      audio.play(base + 15, { gain: 0.45 });
      audio.play(base + 14, { delay: 0.09, gain: 0.4 });
    } else {
      // 死宅蹦出道具提示清脆五度双音
      audio.play(base, { gain: 0.48 });
      audio.play(base + 7, { delay: 0.06, gain: 0.52 });
    }
  },
});

let lickTimers = [];
let isJamming = false;
let preJamTone = null;

function stopActiveLick(restoreTone = true) {
  lickTimers.forEach((id) => clearTimeout(id));
  lickTimers = [];
  if (isJamming) {
    isJamming = false;
    stageRocker?.setBattling(false);
    if (restoreTone && preJamTone) {
      audio.setTone(preJamTone);
      preJamTone = null;
    }
    renderToolbar(getState());
  }
}

function scheduleLickEvents(events, tuning, rootPc, sparkColor, offsetMs = 0, toneAtNote = null) {
  events.forEach((ev) => {
    const tid = setTimeout(() => {
      const midi = midiAt(tuning, ev.string, ev.fret);
      const pc = pcAt(tuning, ev.string, ev.fret);
      const activeTone = toneAtNote || getState().tone;
      const gainScale = activeTone === 'crunch' ? 0.72 : 1;
      audio.play(midi, { gain: ev.gain * gainScale });
      const accent = pc === rootPc ? ROLE_COLORS.root : sparkColor;
      const label = lastCtx ? lastCtx.name(pc) : noteName(pc);
      triggerPluckEffect(dom.svg, ev.string, ev.fret, accent, label);
      pulseToneCard(pc);
    }, offsetMs + ev.delayMs);
    lickTimers.push(tid);
  });
}

function runMaestroLick(pickerFn, sparkColor = '#0b57d0', echoPrefix = '🎸') {
  stopActiveLick();
  const s = getState();
  const tuning = getTuning(s.tuning);
  const quality = lastCtx?.quality || 'major';
  const rootPc = s.root ?? 7;
  const lick = pickerFn({ rootPc, quality, tuning, fretCount: s.fretCount });

  if (!s.sound) setState({ sound: true }, { animate: false });
  pingEcho(`${echoPrefix} ${lick.title}`, sparkColor);
  scheduleLickEvents(lick.events, tuning, rootPc, sparkColor, 0, s.tone);
  return lick;
}

// 挂载屋顶三宗师（Ted Greene · Guthrie Govan · Eric Johnson）
const stageRocker = createStageRocker(dom.stageWrap, {
  onPlayTgLick: () => runMaestroLick(pickRandomTgLick, '#d97706', '📖'),
  onPlayGgLick: () => runMaestroLick(pickRandomGgLick, '#0d9488', '⚡'),
  onPlayEjLick: () => runMaestroLick(pickRandomEjLick, '#1a73e8', '🎸'),
});

/** 启动「三宗师四回合对琴（Trade Fours Summit）」：轮流切音色出招 + 互相点头喝彩 + 终章三琴齐鸣大合奏！ */
function toggleJamBattle() {
  if (isJamming) {
    stopActiveLick(true);
    pingEcho('对琴已收拍致意', '#0b57d0');
    return;
  }

  stopActiveLick(false);
  const s = getState();
  if (!s.sound || s.mascot === false) {
    setState({ sound: true, mascot: true }, { animate: false });
  }
  const tuning = getTuning(s.tuning);
  const quality = lastCtx?.quality || 'major';
  const rootPc = s.root ?? 7;
  const fretCount = s.fretCount;

  preJamTone = s.tone || 'neck';
  isJamming = true;
  stageRocker?.setBattling(true);
  renderToolbar(getState());

  const tgLick = pickRandomTgLick({ rootPc, quality, tuning, fretCount });
  const ggLick = pickRandomGgLick({ rootPc, quality, tuning, fretCount });
  const ejLick = pickRandomEjLick({ rootPc, quality, tuning, fretCount });

  const r1Start = 80;
  const r1Dur = (tgLick.events.at(-1)?.delayMs || 2200) + 520;
  const r2Start = r1Start + r1Dur;
  const r2Dur = (ggLick.events.at(-1)?.delayMs || 2200) + 520;
  const r3Start = r2Start + r2Dur;
  const r3Dur = (ejLick.events.at(-1)?.delayMs || 2200) + 560;
  const finaleStart = r3Start + r3Dur;
  const totalHold = finaleStart + 3200;

  // 全员登台就位
  stageRocker?.ted.appear(tgLick.pose, totalHold, `先手 · ${tgLick.title}`, 'soloing');
  stageRocker?.guthrie.appear('groove', totalHold, '', 'listening');
  stageRocker?.eric.appear('sit', totalHold, '', 'listening');

  // Round 1: Ted Greene（温暖琴颈清音 + 琥珀色和声追光）
  lickTimers.push(setTimeout(() => {
    audio.setTone('neck');
    if (dom.scopeTag) dom.scopeTag.textContent = 'JAM · TED (NECK CLEAN)';
    pingEcho(`📖 第一回合 · ${tgLick.title}`, '#d97706');
  }, r1Start));
  scheduleLickEvents(tgLick.events, tuning, rootPc, '#d97706', r1Start, 'neck');
  lickTimers.push(setTimeout(() => {
    stageRocker?.guthrie.showBubble('Sweet voicings! 👌', 1600);
  }, r1Start + Math.round(r1Dur * 0.58)));

  // Round 2: Guthrie Govan（清脆琴桥亮音 + 翡翠青融合电光）
  lickTimers.push(setTimeout(() => {
    audio.setTone('twang');
    if (dom.scopeTag) dom.scopeTag.textContent = 'JAM · GUTHRIE (TWANG)';
    stageRocker?.ted.setRoleState('listening');
    stageRocker?.guthrie.appear(ggLick.pose, totalHold - r2Start, `接招 · ${ggLick.title}`, 'soloing');
    stageRocker?.eric.setRoleState('listening');
    pingEcho(`⚡ 第二回合 · ${ggLick.title}`, '#0d9488');
  }, r2Start));
  scheduleLickEvents(ggLick.events, tuning, rootPc, '#0d9488', r2Start, 'twang');
  lickTimers.push(setTimeout(() => {
    stageRocker?.eric.showBubble('Spicy phrasing! ⚡', 1600);
  }, r2Start + Math.round(r2Dur * 0.58)));

  // Round 3: Eric Johnson（奶油电子管微过载 + 宝石蓝五声瀑布）
  lickTimers.push(setTimeout(() => {
    audio.setTone('crunch');
    if (dom.scopeTag) dom.scopeTag.textContent = 'JAM · ERIC (TUBE CRUNCH)';
    stageRocker?.ted.setRoleState('listening');
    stageRocker?.guthrie.setRoleState('listening');
    stageRocker?.eric.appear(ejLick.pose, totalHold - r3Start, `升华 · ${ejLick.title}`, 'soloing');
    pingEcho(`🎸 第三回合 · ${ejLick.title}`, '#1a73e8');
  }, r3Start));
  scheduleLickEvents(ejLick.events, tuning, rootPc, '#1a73e8', r3Start, 'crunch');
  lickTimers.push(setTimeout(() => {
    stageRocker?.ted.showBubble('Pure violin tone ♪', 1600);
  }, r3Start + Math.round(r3Dur * 0.58)));

  // Finale: 三琴齐鸣终章宽跨度大合奏！
  lickTimers.push(setTimeout(() => {
    audio.setTone('neck');
    if (dom.scopeTag) dom.scopeTag.textContent = 'JAM · TRIO FINALE!';
    stageRocker?.ted.appear('harmonics', 3200, '✦ 三琴齐鸣！', 'soloing');
    stageRocker?.guthrie.appear('bend', 3200, 'Cheers mate! ⚡', 'soloing');
    stageRocker?.eric.appear('violin', 3200, 'Bravo ♪', 'soloing');

    const keyName = lastCtx ? lastCtx.name(rootPc) : noteName(rootPc);
    pingEcho(`✦ 终章合奏 · ${keyName}${quality === 'minor' ? 'm11' : 'maj9'} 三声部齐鸣`, '#0b57d0');

    // 在当前调的 6 根弦上寻找一组开阔优美的终章大九/十一和弦齐奏点亮！
    const targetIntervals = quality === 'minor' ? [0, 7, 10, 14, 15, 19] : [0, 7, 11, 14, 16, 19];
    const colors = ['#d97706', '#d97706', '#0d9488', '#0d9488', '#1a73e8', '#1a73e8'];
    for (let sIdx = 0; sIdx < 6; sIdx++) {
      const wantPc = mod12(rootPc + targetIntervals[sIdx]);
      let chosenFret = 3;
      for (let f = 2; f <= Math.min(15, fretCount); f++) {
        if (pcAt(tuning, sIdx, f) === wantPc) {
          chosenFret = f;
          if (f >= 5) break;
        }
      }
      setTimeout(() => {
        const midi = midiAt(tuning, sIdx, chosenFret);
        audio.play(midi, { gain: 0.58 });
        const lab = lastCtx ? lastCtx.name(wantPc) : noteName(wantPc);
        triggerPluckEffect(dom.svg, sIdx, chosenFret, colors[sIdx], lab);
        pulseToneCard(wantPc);
      }, sIdx * 55);
    }
  }, finaleStart));

  // 演出圆满谢幕，恢复原音色
  lickTimers.push(setTimeout(() => {
    if (!isJamming) return;
    isJamming = false;
    stageRocker?.setBattling(false);
    if (preJamTone) {
      audio.setTone(preJamTone);
      preJamTone = null;
    }
    render({ animate: false });
  }, totalHold - 200));
}

// 任何琴音触发时，同步唤醒实时声波示波器与背景声波微扩散
audio.onAudioTrigger(() => {
  wakeOscilloscope();
  const now = performance.now();
  if (dom.ambientPulse && now - lastBloomAt > 240) {
    lastBloomAt = now;
    dom.ambientPulse.classList.remove('is-blooming');
    void dom.ambientPulse.offsetWidth;
    dom.ambientPulse.classList.add('is-blooming');
  }
});

function pingEcho(text, color = '#0b57d0') {
  dom.echo.replaceChildren(
    el('span', { class: 'echo__dot', style: { '--c': color } }),
    el('span', {}, text),
  );
  dom.echo.classList.remove('is-ping');
  void dom.echo.offsetWidth;
  dom.echo.classList.add('is-ping');
  clearTimeout(echoTimer);
  echoTimer = setTimeout(() => dom.echo.classList.remove('is-ping'), 260);
}

function updateNavGlider() {
  const activeBtn = dom.tabs.querySelector('.nav-btn.is-active');
  if (!activeBtn || !dom.glider) return;
  dom.glider.style.width = `${activeBtn.offsetWidth}px`;
  dom.glider.style.transform = `translateX(${activeBtn.offsetLeft + 3.5}px)`;
}

/** 根据五度圈相位与大小调色彩，平滑流转背景弥散极光色温 */
function syncAmbientAura(ctx) {
  if (!dom.ambient) return;
  const { root, quality, state } = ctx;
  const dark = state.theme === 'dark';
  const fifthIdx = (root * 7) % 12;
  const baseHue = quality === 'minor' ? (215 + fifthIdx * 8) % 360 : (32 + fifthIdx * 14) % 360;
  const secHue = quality === 'minor' ? (baseHue + 48) % 360 : (baseHue + 145) % 360;
  const alphaA = dark ? 0.19 : 0.22;
  const alphaB = dark ? 0.15 : 0.16;
  dom.ambient.style.setProperty('--aura-a', `hsla(${baseHue}, 82%, ${dark ? 52 : 64}%, ${alphaA})`);
  dom.ambient.style.setProperty('--aura-b', `hsla(${secHue}, 76%, ${dark ? 48 : 62}%, ${alphaB})`);
}

function makeContext() {
  const state = getState();
  const mode = getMode(state.mode);
  const tuning = getTuning(state.tuning);
  if (!isJamming) audio.setTone(state.tone || 'neck');

  const ctx = {
    state,
    mode,
    tuning,
    fretCount: state.fretCount,
    root: state.root,
    ms: getModeState(mode.id, mode.defaults || {}),
    setMode: (patch, meta) => setModeState(mode.id, patch, meta),
    setGlobal: (patch, meta) => setState(patch, meta),
    rerender: (opts) => render(opts),
    audio,
    midiAt: (s, f) => midiAt(tuning, s, f),
    roleColor: (role) => ROLE_COLORS[role] || ROLE_COLORS.other,
    previewBox: (range) => showBoxPreview(dom.svg, range),
    focus: (pred) => setFocusHighlight(dom.svg, pred),
    rockerReact: (kind) => stageRocker?.react(kind),
    ringPc: (pc) => {
      pulseMarkersByPc(dom.svg, pc);
      pulseToneCard(pc);
    },
    previewPc: (pc, label) => {
      if (state.sound) audio.play(48 + pc);
      pulseToneCard(pc);
      for (let s = 1; s < 5; s++) {
        for (let f = 0; f <= 12; f++) {
          if (pcAt(tuning, s, f) === pc) {
            triggerPluckEffect(dom.svg, s, f, '#0b57d0');
            pingEcho(`${label}`, '#0b57d0');
            return;
          }
        }
      }
    },
    strumPositions: (positions) => {
      const sorted = [...positions].sort((a, b) => a.string - b.string);
      sorted.forEach((p, i) => {
        setTimeout(() => {
          const midi = midiAt(tuning, p.string, p.fret);
          if (state.sound) audio.play(midi, { gain: 0.56 });
          triggerPluckEffect(dom.svg, p.string, p.fret, '#0b57d0');
          pulseToneCard(pcAt(tuning, p.string, p.fret));
        }, i * 42);
      });
      pingEcho('扫弦试听', '#0b57d0');
      stageRocker?.react('strum');
    },
    playPositions: (positions, gap = 0.2) => {
      positions.forEach((p, i) => {
        setTimeout(() => {
          const midi = midiAt(tuning, p.string, p.fret);
          if (state.sound) audio.play(midi, { gain: 0.72 });
          triggerPluckEffect(dom.svg, p.string, p.fret, '#1a73e8');
          pulseToneCard(pcAt(tuning, p.string, p.fret));
        }, i * gap * 1000);
      });
      pingEcho('顺次试听把位', '#1a73e8');
      stageRocker?.react('scale');
    },
  };

  ctx.quality = mode.quality ? mode.quality(ctx) : 'major';
  ctx.useFlat = resolveFlat(state.accidental, mode.usesRoot ? state.root : null, ctx.quality);
  ctx.name = (pc) => noteName(pc, ctx.useFlat);
  return ctx;
}

/** 渲染上方视觉锚点层：大字杂志抬头 + 五度圈近关系罗盘 + 示波器状态标 */
function renderHeroBar(ctx) {
  const { state, mode, ms, root, quality, tuning, name } = ctx;
  const activeTone = audio.TONE_PRESETS.find((t) => t.id === (state.tone || 'neck')) || audio.TONE_PRESETS[0];
  if (dom.scopeTag) {
    dom.scopeTag.textContent = state.sound ? activeTone.sub.toUpperCase() : 'MUTED';
  }

  let mainTitle;
  let subTitle;
  const keyN = (pc, q = quality) => {
    const f = state.accidental === 'auto' ? prefersFlat(pc, q) : state.accidental === 'flat';
    return noteName(pc, f);
  };

  if (mode.id === 'caged') {
    const layerText = { pentatonic: '五声把位', scale: '七声音阶', chord: '和弦按法', arpeggio: '把位琶音' }[ms.layer];
    mainTitle = el('h1', { class: 'hero-lead__main' }, name(root), el('span', {}, quality === 'minor' ? 'Minor' : 'Major'));
    subTitle = `${name(root)}${quality === 'minor' ? '小调' : '大调'} · CAGED ${layerText} · ${tuning.name.split(' ')[0]}调弦`;
  } else if (mode.id === 'harmony') {
    if (ms.sub === 'scale') {
      const sc = getScale(ms.scale);
      mainTitle = el('h1', { class: 'hero-lead__main' }, name(root), el('span', {}, sc.name.split('（')[0]));
      subTitle = `${sc.group} · 共 ${sc.intervals.length} 音 · 全指板音级映射`;
    } else if (ms.sub === 'chord') {
      const ch = getChord(ms.chord);
      mainTitle = el('h1', { class: 'hero-lead__main' }, `${name(root)}${ch.symbol}`, el('span', {}, ch.name));
      subTitle = `构成音级 ${ch.degrees.join(' · ')}`;
    } else {
      const tr = TRIADS[ms.triadQuality] || TRIADS.maj;
      mainTitle = el('h1', { class: 'hero-lead__main' }, name(root), el('span', {}, `${tr.name}三和弦转位`));
      subTitle = `${['4–6', '3–5', '2–4', '1–3'][ms.triadGroup]} 弦组密集排列`;
    }
  } else if (mode.id === 'fretmap') {
    mainTitle = el('h1', { class: 'hero-lead__main' }, ms.sub === 'notes' ? 'FretMap' : 'Intervals', el('span', {}, ms.sub === 'notes' ? '音名导航' : '音程几何'));
    subTitle = ms.sub === 'notes' ? '八度跨弦规律 · 12 品对称镜像' : '以任意品格为原点观察跨弦音程位移';
  } else {
    mainTitle = el('h1', { class: 'hero-lead__main' }, 'Trainer', el('span', {}, '指板反应训练'));
    subTitle = `历史最高连对 ${ms.best || 0} · 盲视野肌肉记忆强化`;
  }

  dom.heroLead.replaceChildren(mainTitle, el('div', { class: 'hero-lead__sub' }, subTitle));

  // 五度圈微弧罗盘：一键向四度 / 五度 / 关系大小调丝滑转调
  const isMin = quality === 'minor';
  const fourth = mod12(root + 5);
  const fifth = mod12(root + 7);
  const relPc = isMin ? mod12(root + 3) : mod12(root + 9);
  const suf = isMin ? 'm' : '';
  const relLabel = isMin ? `⇄ 关系大调 ${keyN(relPc, 'major')}` : `⇄ 关系小调 ${keyN(relPc, 'minor')}m`;

  const switchRelative = () => {
    if (mode.id === 'caged') {
      setState({
        root: relPc,
        modes: { ...state.modes, caged: { ...(state.modes.caged || {}), quality: isMin ? 'major' : 'minor' } },
      });
    } else if (mode.id === 'harmony') {
      const nextSubPatch = {};
      if (ms.sub === 'scale') {
        if (ms.scale === 'major') nextSubPatch.scale = 'minor';
        else if (ms.scale === 'minor') nextSubPatch.scale = 'major';
        else if (ms.scale === 'majPent') nextSubPatch.scale = 'minPent';
        else if (ms.scale === 'minPent') nextSubPatch.scale = 'majPent';
      } else if (ms.sub === 'triads') {
        nextSubPatch.triadQuality = isMin ? 'maj' : 'min';
      }
      setState({
        root: relPc,
        modes: { ...state.modes, harmony: { ...(state.modes.harmony || {}), ...nextSubPatch } },
      });
    } else {
      setState({ root: relPc });
    }
  };

  dom.compass.replaceChildren(
    el(
      'button',
      {
        type: 'button',
        class: 'compass__node',
        title: '逆时针转至下属四度调',
        onclick: () => setState({ root: fourth }),
      },
      el('small', {}, isMin ? 'iv' : 'IV'),
      `${keyN(fourth)}${suf}`,
    ),
    el('span', { class: 'compass__arc' }, '·'),
    el(
      'span',
      { class: 'compass__node is-center', title: '当前主调中心' },
      el('small', {}, isMin ? 'i' : 'I'),
      `${keyN(root)}${suf}`,
    ),
    el('span', { class: 'compass__arc' }, '·'),
    el(
      'button',
      {
        type: 'button',
        class: 'compass__node',
        title: '顺时针转至属五度调',
        onclick: () => setState({ root: fifth }),
      },
      el('small', {}, isMin ? 'v' : 'V'),
      `${keyN(fifth)}${suf}`,
    ),
    (mode.id === 'caged' || mode.id === 'harmony') &&
      el(
        'button',
        {
          type: 'button',
          class: 'compass__rel',
          title: '切换至共享完全相同音集的平行关系大小调',
          onclick: switchRelative,
        },
        relLabel,
      ),
  );
}

function renderTabs(state) {
  dom.tabs.replaceChildren(
    ...MODES.map((m) =>
      el(
        'button',
        {
          type: 'button',
          class: `nav-btn${m.id === state.mode ? ' is-active' : ''}`,
          onclick: () => setState({ mode: m.id }),
        },
        m.name,
      ),
    ),
  );
  requestAnimationFrame(updateNavGlider);
}

function renderToolbar(state) {
  const isDark = state.theme === 'dark';
  const activeTone = audio.TONE_PRESETS.find((t) => t.id === (state.tone || 'neck')) || audio.TONE_PRESETS[0];

  const labelSwitch = el(
    'div',
    { class: 'toolbar-seg', 'data-pill-key': 'top-label-mode', role: 'radiogroup', 'aria-label': '标注模式' },
    el('span', { class: 'pills__glider', 'aria-hidden': 'true' }),
    [
      { value: 'note', label: '音名' },
      { value: 'degree', label: '音级' },
      { value: 'breathe', label: '呼吸', title: '音名与音级随呼吸节奏自动交替' },
      { value: 'none', label: '盲记' },
    ].map((opt) =>
      el(
        'button',
        {
          type: 'button',
          class: `toolbar-seg__btn${state.labelMode === opt.value ? ' is-active' : ''}`,
          title: opt.title,
          onclick: () => setState({ labelMode: opt.value }, { animate: false }),
        },
        opt.label,
      ),
    ),
  );

  const toneMenu = el(
    'details',
    { class: 'pop-menu', 'data-pop-id': 'top-tone' },
    el(
      'summary',
      { class: `icon-btn${state.sound ? ' is-on' : ''}`, title: `音色：${activeTone.label}` },
      state.sound ? '🎸' : '🔇',
    ),
    el(
      'div',
      { class: 'popover', style: { width: '256px' } },
      el('div', { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center' } },
        el('strong', { style: { fontSize: '12.5px' } }, 'Tele 音色链'),
        btn(state.sound ? '静音' : '开启声音', () => {
          pinPopover('top-tone');
          setState({ sound: !state.sound }, { animate: false });
        }),
      ),
      el(
        'div',
        { class: 'tone-menu-list' },
        audio.TONE_PRESETS.map((t) =>
          el(
            'button',
            {
              type: 'button',
              class: `tone-opt${(state.tone || 'neck') === t.id && state.sound ? ' is-active' : ''}`,
              onclick: () => {
                audio.setTone(t.id);
                setState({ tone: t.id, sound: true }, { animate: false });
                const r = 48 + (state.root ?? 7);
                audio.strum([r, r + 7, r + 12, r + 16], { gap: 0.04 });
                pingEcho(`音色：${t.label}`, '#0b57d0');
                stageRocker?.react(t.id === 'crunch' ? 'crunch' : t.id === 'jazz' ? 'jazz' : 'strum');
              },
            },
            el('span', { style: { fontWeight: '600', fontSize: '12.5px' } }, t.label),
            el('small', {}, t.sub),
          ),
        ),
      ),
    ),
  );

  const settingsMenu = el(
    'details',
    { class: 'pop-menu', 'data-pop-id': 'top-settings' },
    el('summary', { class: 'icon-btn', title: '指板与全局设置' }, '⚙'),
    el(
      'div',
      { class: 'popover' },
      group('调弦', select({
        value: state.tuning,
        options: TUNINGS.map((t) => ({ value: t.id, label: t.name })),
        onChange: (v) => { pinPopover('top-settings'); setState({ tuning: v }); },
      })),
      group('指板品数', pills({
        id: 'pop-frets',
        value: state.fretCount,
        options: [15, 21, 22, 24].map((n) => ({ value: n, label: `${n}品` })),
        onChange: (v) => { pinPopover('top-settings'); setState({ fretCount: v }); },
      })),
      group('升降号偏好', pills({
        id: 'pop-acc',
        value: state.accidental,
        options: [
          { value: 'auto', label: '自动' },
          { value: 'sharp', label: '♯' },
          { value: 'flat', label: '♭' },
        ],
        onChange: (v) => { pinPopover('top-settings'); setState({ accidental: v }); },
      })),
      group('持琴方向', pills({
        id: 'pop-hand',
        value: state.leftHanded ? 'left' : 'right',
        options: [
          { value: 'right', label: '右手琴' },
          { value: 'left', label: '左手琴' },
        ],
        onChange: (v) => { pinPopover('top-settings'); setState({ leftHanded: v === 'left' }); },
      })),
      group('舞台三宗师导师 (Ted · Guthrie · Eric)', pills({
        id: 'pop-mascot',
        value: state.mascot !== false ? 'on' : 'off',
        options: [
          { value: 'on', label: '常驻陪伴' },
          { value: 'off', label: '后台休息' },
        ],
        onChange: (v) => { pinPopover('top-settings'); setState({ mascot: v === 'on' }, { animate: false }); },
      })),
      el('div', { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: '2px' } },
        el('a', { href: 'tests.html', target: '_blank', style: { fontSize: '12px', color: 'var(--ink-3)', textDecoration: 'none' } }, '引擎自检 ↗'),
        btn('恢复默认', () => resetState()),
      ),
    ),
  );

  const jamButton = el(
    'button',
    {
      type: 'button',
      id: 'jam-btn',
      class: `jam-btn${isJamming ? ' is-live' : ''}`,
      title: '召唤 Ted Greene、Guthrie Govan 与 Eric Johnson 在当前调下轮番切音色对琴飙琴！',
      onclick: toggleJamBattle,
    },
    isJamming ? '⏹ 对琴中' : '⚡ 对琴',
  );

  dom.toolbar.replaceChildren(
    labelSwitch,
    jamButton,
    toneMenu,
    el(
      'button',
      {
        type: 'button',
        class: `icon-btn${isDark ? ' is-on' : ''}`,
        onclick: () => setState({ theme: isDark ? 'light' : 'dark' }, { animate: false }),
        title: isDark ? '切换为浅色主题' : '切换为深色主题',
      },
      isDark ? '☾' : '☀',
    ),
    settingsMenu,
  );
}

export function render({ animate = true } = {}) {
  capturePillPositions();

  const ctx = makeContext();
  lastCtx = ctx;
  const { state, mode } = ctx;

  document.documentElement.setAttribute('data-theme', state.theme || 'light');
  stageRocker?.setEnabled(state.mascot !== false);
  guitarNerd?.setEnabled(state.mascot !== false);
  syncAmbientAura(ctx);
  renderTabs(state);
  renderToolbar(state);
  renderHeroBar(ctx);

  dom.railSlot.replaceChildren();
  mode.renderRail?.(dom.railSlot, ctx);

  dom.toneStrip.replaceChildren();
  mode.renderToneStrip?.(dom.toneStrip, ctx);

  dom.dock.replaceChildren();
  mode.renderDock?.(dom.dock, ctx);

  const view = mode.getView(ctx) || {};
  renderFretboard(dom.svg, view, {
    tuning: ctx.tuning,
    fretCount: ctx.fretCount,
    leftHanded: state.leftHanded,
    labelMode: view.labelMode || state.labelMode,
    useFlat: ctx.useFlat,
    rootPc: view.rootPc !== undefined ? view.rootPc : (mode.usesRoot ? state.root : null),
    tone: state.tone || 'neck',
    animate,
  });

  restorePinnedPopover();
  animatePillGliders();
  renderScopeIdle();
}

// 点击指板品格或直接点击 Tele 琴身上的琴颈/琴桥拾音器！
dom.svg.addEventListener('click', (e) => {
  const hit = hitTest(e);
  if (!hit || !lastCtx) return;
  const { state, tuning, mode, root } = lastCtx;

  if (hit.pickup) {
    const nextTone = hit.pickup; // 'neck' | 'twang'
    audio.setTone(nextTone);
    setState({ tone: nextTone, sound: true }, { animate: false });
    const r = 48 + (state.root ?? 7);
    audio.strum([r, r + 7, r + 12, r + 16], { gap: 0.04 });
    pingEcho(nextTone === 'neck' ? '已激活：琴颈清音拾音器' : '已激活：琴桥斜置亮音拾音器 (Twang)', '#0b57d0');
    return;
  }

  const midi = midiAt(tuning, hit.string, hit.fret);
  const pc = pcAt(tuning, hit.string, hit.fret);
  const handled = mode.onFretClick?.({ ...hit, midi }, lastCtx);

  if (state.sound && handled !== 'silent') audio.play(midi);
  const accent = pc === root && mode.usesRoot ? ROLE_COLORS.root : '#0b57d0';
  triggerPluckEffect(dom.svg, hit.string, hit.fret, accent);
  pulseToneCard(pc);
  if (hit.fret >= 12) stageRocker?.react('highBend');

  const degText = mode.usesRoot ? ` · ${DEFAULT_DEGREES[intervalBetween(root, pc)]}` : '';
  pingEcho(
    `${midiToName(midi, lastCtx.useFlat)} · ${stringLabel(hit.string)}${hit.fret === 0 ? '空弦' : `${hit.fret}品`}${degText}`,
    accent,
  );
});

document.addEventListener('click', (e) => {
  const clickedDetails = e.target.closest('details.pop-menu');
  document.querySelectorAll('details.pop-menu[open]').forEach((d) => {
    if (d !== clickedDetails) d.removeAttribute('open');
  });
});

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    document.querySelectorAll('details.pop-menu[open]').forEach((d) => d.removeAttribute('open'));
    return;
  }
  if (e.target.closest('input, select, textarea')) return;
  const state = getState();
  if (!getMode(state.mode).usesRoot) return;
  if (e.key === 'ArrowRight') setState({ root: (state.root + 1) % 12 });
  if (e.key === 'ArrowLeft') setState({ root: (state.root + 11) % 12 });
});

window.addEventListener('resize', () => {
  updateNavGlider();
  animatePillGliders();
  renderScopeIdle();
});

// 记录上一次快照，精准感知用户的每一次指型、图层、调性、音色或工作区切换，触发三宗师实时情境点评！
function currentCagedShape(s) {
  const cm = { quality: 'major', posIdx: 0, ...(s.modes?.caged || {}) };
  const tuning = getTuning(s.tuning);
  const all = cagedInstances(s.root, cm.quality, tuning, s.fretCount).filter((i) => i.lo >= -1 && i.hi <= s.fretCount);
  const seen = new Set();
  const five = [];
  for (const inst of all) {
    if (seen.has(inst.shape)) continue;
    seen.add(inst.shape);
    five.push(inst);
    if (five.length === 5) break;
  }
  const idx = Math.min(cm.posIdx, Math.max(0, five.length - 1));
  return five[idx]?.shape || 'G';
}

function snapshot(s) {
  const cm = { quality: 'major', posIdx: 0, layer: 'pentatonic', overview: false, neighbors: false, ...(s.modes?.caged || {}) };
  const hm = { sub: 'scale', scale: 'minPent', chord: 'maj7', triadQuality: 'maj', ...(s.modes?.harmony || {}) };
  return {
    mode: s.mode,
    root: s.root,
    tone: s.tone || 'neck',
    labelMode: s.labelMode,
    cagedQuality: cm.quality,
    cagedPosIdx: cm.posIdx,
    cagedShape: currentCagedShape(s),
    cagedLayer: cm.layer,
    cagedOverview: cm.overview,
    cagedNeighbors: cm.neighbors,
    harmonySub: hm.sub,
    harmonyScale: hm.scale,
    harmonyChord: hm.chord,
  };
}

let prevSnap = snapshot(getState());

function dispatchMaestroCommentary(prev, next) {
  if (!stageRocker || isJamming) return;

  // 1. 切换音色
  if (prev.tone !== next.tone) {
    stageRocker.comment(`tone_${next.tone}`);
    return;
  }
  // 2. 切换标注模式（音名 / 音级 / 呼吸 / 盲记）
  if (prev.labelMode !== next.labelMode) {
    stageRocker.comment(`label_${next.labelMode}`);
    return;
  }
  // 3. 切换顶部大工作区
  if (prev.mode !== next.mode) {
    if (next.mode === 'caged') stageRocker.comment(`shape_${next.cagedShape}`);
    else if (next.mode === 'harmony') stageRocker.comment(`harmony_${next.harmonySub}`);
    else if (next.mode === 'fretmap') stageRocker.comment('mode_fretmap');
    else if (next.mode === 'quiz') stageRocker.comment('mode_quiz');
    return;
  }
  // 4. 关系大小调一键翻转（根音与大小调同时改变）
  if (prev.root !== next.root && prev.cagedQuality !== next.cagedQuality) {
    stageRocker.comment('relative_switch');
    return;
  }
  // 5. 切换根音 / 调
  if (prev.root !== next.root) {
    stageRocker.comment('key_change');
    return;
  }
  // 6. CAGED 内部操作（点进具体指型 C/A/G/E/D、切图层、开全景、开邻近音）
  if (next.mode === 'caged') {
    if (prev.cagedPosIdx !== next.cagedPosIdx || (prev.cagedOverview && !next.cagedOverview)) {
      stageRocker.comment(`shape_${next.cagedShape}`);
      return;
    }
    if (!prev.cagedOverview && next.cagedOverview) {
      stageRocker.comment('overview_on');
      return;
    }
    if (!prev.cagedNeighbors && next.cagedNeighbors) {
      stageRocker.comment('neighbors_on');
      return;
    }
    if (prev.cagedLayer !== next.cagedLayer) {
      stageRocker.comment(`layer_${next.cagedLayer}`);
      return;
    }
    if (prev.cagedQuality !== next.cagedQuality) {
      stageRocker.comment(`shape_${next.cagedShape}`);
      return;
    }
  }
  // 7. 音阶与和弦工作区内部切换
  if (next.mode === 'harmony') {
    if (prev.harmonySub !== next.harmonySub) {
      stageRocker.comment(`harmony_${next.harmonySub}`);
      return;
    }
    if (prev.harmonyScale !== next.harmonyScale) {
      stageRocker.comment('harmony_scale');
      return;
    }
    if (prev.harmonyChord !== next.harmonyChord) {
      stageRocker.comment('harmony_chord');
    }
  }
}

subscribe((s, meta) => {
  render(meta);
  const nextSnap = snapshot(s);
  dispatchMaestroCommentary(prevSnap, nextSnap);
  prevSnap = nextSnap;
});
render();
