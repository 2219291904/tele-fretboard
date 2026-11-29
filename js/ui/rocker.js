// 舞台屋顶三宗师常驻陪伴系统 + 丰富日常小动作状态机 + 操作情境互动点评 + 四回合对琴剧场
import { pickCommentary } from '../data/maestro-banter.js?v=14';

const TG_IDLE = ['idle-peer', 'idle-glasses', 'idle-hum', 'idle-tapfoot'];
const TG_ALL  = ['stretch', 'baroque', 'harmonics', 'ponder', ...TG_IDLE];

const GG_IDLE = ['idle-beard', 'idle-hair', 'idle-noodle', 'idle-groove'];
const GG_ALL  = ['slide', 'tap', 'bend', 'groove', ...GG_IDLE];

const EJ_IDLE = ['idle-sit', 'idle-ear', 'idle-tune', 'idle-stroll'];
const EJ_ALL  = ['dover', 'violin', 'sit', 'stroll', ...EJ_IDLE];

function ejSvgMarkup() {
  return `
  <div class="maestro-bubble" hidden></div>
  <svg class="ej-svg" viewBox="0 0 120 96" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
    <g class="ej-notes">
      <text class="ej-note ej-note--1" x="86" y="24">♪</text>
      <text class="ej-note ej-note--2" x="100" y="15">♫</text>
    </g>
    <ellipse class="ej-shadow" cx="56" cy="91" rx="20" ry="3"/>
    <g class="ej-rig">
      <g class="ej-legs ej-legs--stand">
        <path class="ej-limb ej-leg-l" d="M50,62 L45,88 L39,89"/>
        <path class="ej-limb ej-leg-r" d="M61,62 L66,88 L73,89"/>
      </g>
      <g class="ej-legs ej-legs--sit">
        <path class="ej-limb ej-sit-l" d="M50,63 L42,76 L44,91 L39,92"/>
        <path class="ej-limb ej-sit-r" d="M60,63 L67,76 L64,90 L70,91"/>
      </g>
      <g class="ej-upper">
        <path class="ej-jacket" d="M43,38 Q55,35 67,38 L65,64 L45,64 Z"/>
        <path class="ej-shirt" d="M51,37 L55,47 L59,37 Z"/>
        <path class="ej-strap" d="M46,38 L62,56"/>
        <g class="ej-head">
          <circle class="ej-face" cx="55" cy="24" r="10.5"/>
          <path class="ej-eye ej-eye--open" d="M51.5,24.5 Q52.5,23.5 53.5,24.5 M57.5,24.5 Q58.5,23.5 59.5,24.5"/>
          <path class="ej-eye ej-eye--bliss" d="M51,24 Q52.5,25.8 54,24 M57,24 Q58.5,25.8 60,24"/>
          <path class="ej-smile" d="M53.2,28.5 Q55.5,30 57.8,28.3"/>
          <path class="ej-hair" d="M43.5,25 C42,16 48,11 56,11.5 C64,12 68.5,17 67,25.5 C65.5,20.5 62,17.5 57.5,17 C54,20.5 48.5,21.5 43.5,25 Z"/>
          <path class="ej-hair-line" d="M57,12.5 Q54,16.5 49,19"/>
        </g>
        <g class="ej-guitar">
          <path class="ej-gbody" d="M36,50 C36,44 43,43 49,45 L58,46 C62,46.5 63,51 59,53 C56,54 57,57 53,58 L41,58 C36,57.5 36,54 36,50 Z"/>
          <path class="ej-gpickguard" d="M44,47 L55,47.5 L54,54 L44,53.5 Z"/>
          <line class="ej-gneck" x1="56" y1="49.5" x2="88" y2="41.5"/>
          <path class="ej-ghead" d="M87,41.8 L94,39.2 L95,42.2 L88,43.2 Z"/>
          <line class="ej-gstring" x1="41" y1="51.5" x2="88" y2="41.5"/>
          <g class="ej-hand-fretting">
            <path class="ej-arm" d="M64,41 Q70,48 73,45"/>
            <circle class="ej-hand" cx="74" cy="45" r="2.8"/>
          </g>
        </g>
        <g class="ej-arm-picking">
          <path class="ej-arm" d="M44,41 Q38,48 46,51"/>
          <rect class="ej-cuff" x="40" y="45" width="4.5" height="3" rx="1" transform="rotate(-18 42 46)"/>
          <circle class="ej-hand" cx="47.5" cy="51.5" r="2.7"/>
        </g>
      </g>
    </g>
  </svg>`;
}

function tgSvgMarkup() {
  return `
  <div class="maestro-bubble" hidden></div>
  <svg class="tg-svg" viewBox="0 0 124 98" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
    <g class="tg-notes">
      <text class="tg-note tg-note--1" x="86" y="20">✦</text>
      <text class="tg-note tg-note--2" x="99" y="13">♪</text>
    </g>
    <g class="tg-rig">
      <g class="tg-legs">
        <path class="ej-limb tg-sit-l" d="M51,63 L43,77 L45,91 L40,92"/>
        <path class="ej-limb tg-sit-r" d="M61,63 L69,77 L67,90 L73,91"/>
      </g>
      <g class="tg-upper">
        <path class="tg-sweater" d="M42,38 Q56,35 69,39 L67,65 L44,65 Z"/>
        <path class="ej-shirt" d="M51.5,37.5 L56,45.5 L60.5,37.5 Z"/>
        <line class="tg-knit-line" x1="56" y1="45.5" x2="56" y2="64"/>
        <g class="tg-head">
          <path class="tg-hair-back" d="M42,24 C39,19 42,12 49,11 C54,9.5 62,10 66,13 C71,17 71,24 67.5,27 C66,22 44,22 42,24 Z"/>
          <circle class="ej-face" cx="56" cy="24.5" r="10.6"/>
          <path class="tg-hair" d="M44.5,21.5 C45,14.5 51,12 57,12.5 C63,12.8 67.5,16 67,22 C63.5,18.5 59.5,17.8 55.5,18.5 C51.5,17.8 47.5,19 44.5,21.5 Z"/>
          <g class="tg-glasses">
            <circle cx="52" cy="24.6" r="3.4"/>
            <circle cx="60.2" cy="24.6" r="3.4"/>
            <line x1="55.4" y1="24.4" x2="56.8" y2="24.4"/>
            <line x1="46" y1="23.8" x2="48.6" y2="24.4"/>
            <line x1="63.6" y1="24.4" x2="66.2" y2="23.8"/>
          </g>
          <circle class="tg-pupil" cx="52.3" cy="25" r="0.95"/>
          <circle class="tg-pupil" cx="60.5" cy="25" r="0.95"/>
          <path class="ej-smile" d="M53.2,29.5 Q56.2,31.4 59.2,29.3"/>
        </g>
        <g class="tg-guitar">
          <path class="tg-tele-body" d="M36,53 C35.5,46.5 41.5,44.5 48,46 L57,46.5 C61,46.5 61.5,50.5 58.5,52.5 C56.5,53.8 57.5,57.5 53.5,58.5 L40.5,59.5 C36.5,59.2 36,56.5 36,53 Z"/>
          <path class="tg-tele-pg" d="M44.5,47.5 L55.5,47.5 L54.5,54.5 L44,54.5 Z"/>
          <rect x="39" y="50" width="3.8" height="6.5" rx="0.8" fill="#cbd5e1"/>
          <line class="tg-tele-neck" x1="55" y1="49" x2="88" y2="34"/>
          <path class="tg-tele-head" d="M87.5,34.2 L94.5,30.5 L95.5,33.2 L88.5,35.8 Z"/>
          <line class="ej-gstring" x1="40" y1="53" x2="88" y2="34"/>
          <g class="tg-hand-chord">
            <path class="ej-arm" d="M65,41 Q72,46 75,40.5"/>
            <circle class="ej-hand" cx="75.8" cy="40" r="3"/>
          </g>
        </g>
        <g class="tg-arm-pluck">
          <path class="ej-arm" d="M43.5,42 Q38,50 47.5,52"/>
          <circle class="ej-hand" cx="48.5" cy="52" r="2.9"/>
        </g>
      </g>
    </g>
  </svg>`;
}

function ggSvgMarkup() {
  return `
  <div class="maestro-bubble" hidden></div>
  <svg class="gg-svg" viewBox="0 0 124 96" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
    <g class="gg-notes">
      <text class="gg-note gg-note--1" x="88" y="21">⚡</text>
      <text class="gg-note gg-note--2" x="102" y="13">♫</text>
    </g>
    <ellipse class="ej-shadow" cx="56" cy="91" rx="21" ry="3"/>
    <g class="gg-rig">
      <g class="gg-legs">
        <path class="ej-limb gg-leg-l" d="M49,62 L43,88 L37,89"/>
        <path class="ej-limb gg-leg-r" d="M61,62 L67,88 L74,89"/>
      </g>
      <g class="gg-upper">
        <path class="gg-mane-back" d="M41,22 C36,28 35,39 39,46 C44,44 66,44 71,46 C75,39 74,28 69,22 Z"/>
        <path class="gg-tee" d="M42,39 Q55,36 68,39 L65,63 L45,63 Z"/>
        <path class="ej-strap" d="M46,39 L62,55"/>
        <g class="gg-head">
          <circle class="ej-face" cx="55" cy="24" r="10.4"/>
          <path class="gg-brow" d="M49.5,20.5 Q52,19 54,20.5 M57,20.2 Q59.5,18.8 61.5,20.5"/>
          <circle class="tg-pupil" cx="52" cy="23.5" r="1.15"/>
          <circle class="tg-pupil" cx="59" cy="23.5" r="1.15"/>
          <path class="gg-beard" d="M45,25.5 C45,32.5 50,36.5 55,36.5 C60,36.5 65,32.5 65,25.5 C62.5,27.5 59.5,27 55,27 C50.5,27 47.5,27.5 45,25.5 Z"/>
          <path class="gg-smile-light" d="M52.5,29.5 Q55,31.2 57.5,29.5"/>
          <path class="gg-mane-front" d="M55,13 C47,12.5 41,18 40,29 C41,34 40,39 42.5,42 C44.5,35 44.5,24 47.5,19 C50,16.5 53,15.5 55,15.5 C57,15.5 60,16.5 62.5,19 C65.5,24 65.5,35 67.5,42 C70,39 69,34 70,29 C69,18 63,12.5 55,13 Z"/>
        </g>
        <g class="gg-guitar">
          <path class="gg-strat-body" d="M36,51 C36,45 42,44 48,46 L59,45 C63,44.5 63,47.5 59.5,49 C57,50 58,53 61,54.5 C62.5,55.5 60,58 55,58 L41,58.5 C36.5,58 36,55 36,51 Z"/>
          <rect x="44" y="48.5" width="3.5" height="6.5" rx="1" fill="#18181b"/>
          <rect x="52" y="48.5" width="3.5" height="6.5" rx="1" fill="#18181b"/>
          <line class="gg-roasted-neck" x1="56" y1="49.5" x2="90" y2="40"/>
          <path class="gg-roasted-head" d="M89.5,40.2 L96.5,38 L97,41 L90,42 Z"/>
          <line class="ej-gstring" x1="40" y1="52" x2="90" y2="40"/>
          <g class="gg-hand-left">
            <path class="ej-arm" d="M65,41 Q71,48 75,44"/>
            <circle class="ej-hand" cx="76" cy="43.8" r="2.8"/>
          </g>
        </g>
        <g class="gg-arm-right">
          <path class="ej-arm" d="M43,41 Q37,49 47,51.5"/>
          <circle class="ej-hand" cx="48" cy="51.5" r="2.8"/>
        </g>
      </g>
    </g>
  </svg>`;
}

function mountPermanentMaestro(hostEl, { className, title, markup, allPoses, idlePoses, defaultPose, onPlayLick }) {
  const actor = document.createElement('div');
  actor.className = `${className} is-onstage`;
  actor.setAttribute('role', 'button');
  actor.setAttribute('tabindex', '0');
  actor.setAttribute('title', title);
  actor.innerHTML = markup;
  hostEl.appendChild(actor);

  const bubble = actor.querySelector('.maestro-bubble');
  let visible = true;
  let busyUntil = 0; // Solo 或刚说完话期间，暂停随机待机动作覆盖
  let currentPose = defaultPose;
  let idleTimer = 0;
  let bubbleTimer = 0;
  let roleTimer = 0;

  function setPose(pose) {
    currentPose = allPoses.includes(pose) ? pose : defaultPose;
    allPoses.forEach((p) => actor.classList.toggle(`pose--${p}`, p === currentPose));
  }

  function setRoleState(role) {
    actor.classList.toggle('is-soloing', role === 'soloing');
    actor.classList.toggle('is-listening', role === 'listening');
    actor.classList.toggle('is-talking', role === 'talking');
  }

  function showBubble(text, ms = 4200) {
    if (!bubble || !text || !visible) return;
    bubble.textContent = text;
    bubble.hidden = false;
    bubble.classList.remove('is-pop');
    void bubble.offsetWidth;
    bubble.classList.add('is-pop');
    clearTimeout(bubbleTimer);
    bubbleTimer = setTimeout(() => {
      bubble.hidden = true;
      actor.classList.remove('is-talking');
    }, ms);
  }

  function clearBubble() {
    clearTimeout(bubbleTimer);
    if (bubble) bubble.hidden = true;
    actor.classList.remove('is-talking');
  }

  // 独立自主日常小动作循环：每隔 4.2–8.2 秒自然换一个鲜活小动作（推眼镜、摸胡子、侧耳听音、拧弦钮、晃腿…）
  function scheduleIdleFidget() {
    clearTimeout(idleTimer);
    const wait = 4200 + Math.random() * 4000;
    idleTimer = setTimeout(() => {
      if (visible && Date.now() >= busyUntil && !actor.classList.contains('is-soloing') && !actor.classList.contains('is-listening')) {
        const pool = idlePoses.filter((p) => p !== currentPose);
        const next = pool[Math.floor(Math.random() * pool.length)] || idlePoses[0];
        setPose(next);
      }
      scheduleIdleFidget();
    }, wait);
  }

  /** 常驻模式下：直接切入指定动作并维持 holdMs，结束后自然回归日常小动作（绝不退场消失！） */
  function appear(pose = defaultPose, holdMs = 4500, quote = '', role = 'normal') {
    if (!visible) return;
    busyUntil = Date.now() + holdMs;
    setPose(pose);
    setRoleState(role);
    if (quote) showBubble(quote, Math.min(4600, Math.max(2600, holdMs)));
    clearTimeout(roleTimer);
    if (role !== 'normal') {
      roleTimer = setTimeout(() => {
        if (role !== 'listening') setRoleState('normal');
      }, holdMs);
    }
  }

  function show() {
    visible = true;
    actor.classList.remove('is-hidden');
    actor.classList.add('is-onstage');
  }

  function hide() {
    visible = false;
    clearBubble();
    setRoleState('normal');
    actor.classList.remove('is-onstage');
    actor.classList.add('is-hidden');
  }

  actor.addEventListener('click', (e) => {
    e.stopPropagation();
    const played = onPlayLick?.();
    if (played) {
      appear(played.pose || defaultPose, played.durationMs + 600, played.title, 'soloing');
    }
  });

  setPose(idlePoses[0]);
  scheduleIdleFidget();

  return {
    appear,
    show,
    hide,
    showBubble,
    clearBubble,
    setRoleState,
    setPose,
    isVisible: () => visible,
  };
}

export function createStageRocker(hostEl, { onPlayTgLick, onPlayGgLick, onPlayEjLick } = {}) {
  if (!hostEl) return null;

  const ted = mountPermanentMaestro(hostEl, {
    className: 'maestro-stage tg-stage',
    title: 'Ted Greene · 常驻指板导师（点击随机演奏《Chord Chemistry》和声对位乐句！）',
    markup: tgSvgMarkup(),
    allPoses: TG_ALL,
    idlePoses: TG_IDLE,
    defaultPose: 'idle-peer',
    onPlayLick: onPlayTgLick,
  });

  const guthrie = mountPermanentMaestro(hostEl, {
    className: 'maestro-stage gg-stage',
    title: 'Guthrie Govan · 常驻融合导师（点击随机演奏《Waves》大滑音与八指点弦乐句！）',
    markup: ggSvgMarkup(),
    allPoses: GG_ALL,
    idlePoses: GG_IDLE,
    defaultPose: 'idle-groove',
    onPlayLick: onPlayGgLick,
  });

  const eric = mountPermanentMaestro(hostEl, {
    className: 'maestro-stage ej-stage',
    title: 'Eric Johnson · 常驻音色诗人（点击随机演奏《Cliffs of Dover》五声瀑布乐句！）',
    markup: ejSvgMarkup(),
    allPoses: EJ_ALL,
    idlePoses: EJ_IDLE,
    defaultPose: 'idle-sit',
    onPlayLick: onPlayEjLick,
  });

  const map = { ted, guthrie, eric };
  let enabled = true;
  let battling = false;
  let replyTimer = 0;
  let chatterTimer = 0;

  function clearAllBubbles() {
    clearTimeout(replyTimer);
    ted.clearBubble();
    guthrie.clearBubble();
    eric.clearBubble();
  }

  function scheduleIdleChatter() {
    clearTimeout(chatterTimer);
    if (!enabled || battling) return;
    const wait = 23000 + Math.random() * 14000;
    chatterTimer = setTimeout(() => {
      if (enabled && !battling && !document.hidden) {
        comment('idle_chatter');
      }
      scheduleIdleChatter();
    }, wait);
  }

  /** 根据用户的操作类别触发一位大师的专业风趣点评（偶尔还会有另一位大师接话捧哏！） */
  function comment(category) {
    if (!enabled || battling) return;
    const item = pickCommentary(category);
    if (!item) return;

    clearAllBubbles();
    const speaker = map[item.who] || ted;
    speaker.appear(item.pose || 'ponder', 4600, item.text, 'talking');

    if (item.reply) {
      replyTimer = setTimeout(() => {
        if (!enabled || battling) return;
        const partner = map[item.reply.who];
        partner?.appear('groove', 3800, item.reply.text, 'talking');
      }, item.reply.delay || 1650);
    }
    scheduleIdleChatter();
  }

  // 初次进入页面 1.2s 后温柔打个招呼
  setTimeout(() => {
    if (enabled && !battling) {
      ted.appear('idle-glasses', 4200, '嗨！点任意把位或音阶，我们随时给你支招 📖', 'talking');
    }
    scheduleIdleChatter();
  }, 1200);

  return {
    ted,
    guthrie,
    eric,
    comment,
    clearAllBubbles,
    setBattling(flag) {
      battling = Boolean(flag);
      clearTimeout(replyTimer);
      if (!battling) {
        ted.setRoleState('normal');
        guthrie.setRoleState('normal');
        eric.setRoleState('normal');
        scheduleIdleChatter();
      } else {
        clearTimeout(chatterTimer);
      }
    },
    setEnabled(flag) {
      enabled = Boolean(flag);
      if (!enabled) {
        clearTimeout(chatterTimer);
        clearAllBubbles();
        ted.hide();
        guthrie.hide();
        eric.hide();
      } else {
        ted.show();
        guthrie.show();
        eric.show();
        scheduleIdleChatter();
      }
    },
    react(kind) {
      if (!enabled || battling) return;
      if (kind === 'strum') ted.appear('stretch', 3800);
      else if (kind === 'scale') guthrie.appear('slide', 3800);
      else if (kind === 'highBend') eric.appear('violin', 3800);
      else if (kind === 'streak') {
        ted.appear('harmonics', 4200, '和声直觉很稳 ✦', 'talking');
        eric.appear('violin', 4200);
      }
    },
  };
}
