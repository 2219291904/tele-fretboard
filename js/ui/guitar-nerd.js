// 指板下方《以撒的结合 × 喵喵的结合》手绘涂鸦风「地下室吉他死宅 (Guitar Nerd) & 毒舌小猫」
// 粗黑不规则手绘墨线 + 歪斜厚底 20/20 眼镜 + 大圆脑袋泪光豆豆眼 + 地下室活板门随机蹦出练琴建议！
import { drawNerdTip, drawCatSnark } from '../data/nerd-tips.js?v=14';

function nerdMarkup() {
  return `
  <div class="nerd-wrap">
    <!-- 左：从地下室涂鸦活板门钻出来的以撒风 Guitar Nerd -->
    <button type="button" class="nerd-char" id="nerd-char" title="点击地下室吉他死宅，随机抽一条硬核练琴建议！">
      <svg class="nerd-svg" viewBox="0 0 116 94" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <!-- 地下室手绘木头活板门 / 涂鸦黑洞 -->
        <ellipse class="nerd-hole" cx="56" cy="84" rx="34" ry="7.5"/>
        <path class="nerd-hole-rim" d="M20,84 C22,77 90,77 92,84 C88,91 24,91 20,84 Z"/>

        <!-- 死宅弹跳小身板组 -->
        <g class="nerd-body-group">
          <!-- 激动飙出的以撒式水滴汗珠 / 泪珠 -->
          <path class="nerd-sweat nerd-sweat--l" d="M16,28 C12,32 13,37 17,36 C20,35 19,30 16,28 Z"/>
          <path class="nerd-sweat nerd-sweat--r" d="M95,24 C99,28 98,33 94,32 C91,31 92,26 95,24 Z"/>

          <!-- 短粗小圆躯干（印着小音符涂鸦的旧 T 恤） -->
          <path class="nerd-torso" d="M40,60 C38,70 40,81 43,84 L69,84 C72,81 74,70 72,60 Z"/>
          <text x="56" y="76" font-size="11" font-weight="900" text-anchor="middle" fill="#231d1a">♯</text>

          <!-- 左手举着一颗巨大的红色 Jazz III 拨片！ -->
          <g class="nerd-arm-l">
            <path class="nerd-limb" d="M41,65 C30,63 26,55 28,48"/>
            <path class="nerd-pick" d="M21,39 C26,35 34,37 33,44 C32,49 26,53 23,53 C20,51 18,43 21,39 Z"/>
          </g>

          <!-- 右手扶歪斜的厚镜框 / 比划节拍 -->
          <g class="nerd-arm-r">
            <path class="nerd-limb" d="M71,65 C81,63 84,56 80,49"/>
            <circle class="nerd-paw" cx="80" cy="48" r="4"/>
          </g>

          <!-- 以撒标志性超大洋葱圆脑袋（手绘不对称粗墨线 + 侧脸排线阴影） -->
          <g class="nerd-head">
            <path class="nerd-cranium" d="M56,10 C34,9.5 23,23 24,41 C25,57 38,65 56,64.5 C74,64 87,56 87.5,40 C88,22 76,10.5 56,10 Z"/>
            <!-- 头顶翘起的三根呆毛 -->
            <path class="nerd-tuft" d="M53,10 C51,3 46,3 45,6 M56,10 C57,2 62,2 63,5 M59,11 C64,5 68,7 67,10"/>
            <!-- 脸颊以撒风手绘斜排线阴影 -->
            <path class="nerd-hatch" d="M29,48 L33,45 M31,52 L36,48 M79,47 L83,50 M76,51 L81,54"/>

            <!-- 道具【20/20】标志性一大一小歪斜超厚黑框死宅眼镜！ -->
            <g class="nerd-glasses">
              <!-- 左大镜框 -->
              <circle class="nerd-lens" cx="43" cy="38" r="12.2"/>
              <!-- 右略小歪镜框 -->
              <circle class="nerd-lens" cx="69.5" cy="36.8" r="10.8"/>
              <!-- 缠着白色胶布的鼻梁架！ -->
              <path class="nerd-bridge" d="M55,37 L58.8,36.5"/>
              <rect x="54.8" y="34.2" width="4.2" height="5.2" rx="1" fill="#fffdf7" stroke="#231d1a" stroke-width="1.6" transform="rotate(-8 57 37)"/>
              <path class="nerd-bridge" d="M24.5,36 L30.8,37.5 M80.3,36.5 L87,35"/>
            </g>

            <!-- 巨大黑豆豆眼 + 以撒经典双白点泪光高光 + 眼角小泪汪 -->
            <g class="nerd-eyes">
              <circle cx="44" cy="38.5" r="6.2" fill="#1b1614"/>
              <circle cx="41.8" cy="36.2" r="2.1" fill="#ffffff"/>
              <circle cx="45.8" cy="40.5" r="1" fill="#ffffff"/>

              <circle cx="68.8" cy="37.3" r="5.5" fill="#1b1614"/>
              <circle cx="66.8" cy="35.2" r="1.9" fill="#ffffff"/>
              <circle cx="70.5" cy="39.2" r="0.9" fill="#ffffff"/>
            </g>

            <!-- 憨憨波浪猫嘴 + 两颗小门牙！ -->
            <path class="nerd-mouth" d="M48,53 Q52,56.5 56,53 Q60,56.5 64,52.5"/>
            <rect x="52.5" y="53.6" width="3.3" height="3.6" rx="0.8" fill="#ffffff" stroke="#231d1a" stroke-width="1.5"/>
            <rect x="56.2" y="53.6" width="3.3" height="3.6" rx="0.8" fill="#ffffff" stroke="#231d1a" stroke-width="1.5"/>
          </g>
        </g>
      </svg>
    </button>

    <!-- 中：手绘羊皮纸卷轴 / 便签条（显示练琴建议，像以撒捡到道具的横幅！） -->
    <div class="nerd-scroll is-visible" id="nerd-scroll" role="status" aria-live="polite">
      <span class="nerd-scroll__tag" id="nerd-tag">地下室死宅笔记</span>
      <p class="nerd-scroll__text" id="nerd-text">点我或者右边那只臭猫，随时抽一条练琴建议！</p>
    </div>

    <!-- 右：《喵喵的结合 Mewgenics》风缺耳死鱼眼小黑猫（甩尾巴吐槽机器！） -->
    <button type="button" class="mew-cat" id="mew-cat" title="戳一下《喵喵的结合》毒舌监工猫！">
      <svg class="mew-svg" viewBox="0 0 78 68" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <ellipse cx="38" cy="61" rx="20" ry="4" fill="rgba(35,29,26,0.14)"/>
        <!-- 摇晃的弯钩猫尾巴 -->
        <path class="mew-tail" d="M53,55 C67,53 72,41 66,34 C62,30 59,35 63,38"/>
        <!-- 肥圆猫身 -->
        <path class="mew-body" d="M22,59 C19,44 26,35 38,35 C50,35 56,44 54,59 Z"/>
        <!-- 歪耳朵扁圆猫头（左耳带战斗缺口！） -->
        <g class="mew-head">
          <path class="mew-cranium" d="M21,28 L17,11 L29,18 C34,16 42,16 47,18 L58,10 L56,22 L53,24 L56,27 C58,36 50,43 38,43 C26,43 19,36 21,28 Z"/>
          <!-- 额头三道虎斑纹 -->
          <path d="M35,18 L35,23 M38.5,17.5 L38.5,23.5 M42,18 L42,23" stroke="#181412" stroke-width="2" stroke-linecap="round"/>
          <!-- 经典 Mewgenics 半耷拉死鱼眼 -->
          <circle cx="31" cy="29.5" r="4.4" fill="#fffdf7" stroke="#181412" stroke-width="2"/>
          <line x1="26.2" y1="28" x2="35.8" y2="28.6" stroke="#181412" stroke-width="2.4" stroke-linecap="round"/>
          <circle cx="31.2" cy="30.5" r="1.5" fill="#181412"/>

          <circle cx="45.5" cy="29.5" r="4.4" fill="#fffdf7" stroke="#181412" stroke-width="2"/>
          <line x1="40.7" y1="28.6" x2="50.3" y2="28" stroke="#181412" stroke-width="2.4" stroke-linecap="round"/>
          <circle cx="45.3" cy="30.5" r="1.5" fill="#181412"/>

          <!-- ω 歪嘴与胡须 -->
          <path d="M34.5,35.5 Q36.5,37.8 38.2,35.5 Q40,37.8 42,35.5" fill="none" stroke="#181412" stroke-width="1.9" stroke-linecap="round"/>
          <path d="M19,31 L11,29 M19,34 L12,35 M57,31 L65,29 M57,34 L64,35" stroke="#181412" stroke-width="1.7" stroke-linecap="round"/>
        </g>
      </svg>
    </button>
  </div>`;
}

export function mountGuitarNerd(slotEl, { onBoingSound } = {}) {
  if (!slotEl) return null;
  slotEl.innerHTML = nerdMarkup();

  const nerdBtn = slotEl.querySelector('#nerd-char');
  const catBtn = slotEl.querySelector('#mew-cat');
  const scrollEl = slotEl.querySelector('#nerd-scroll');
  const tagEl = slotEl.querySelector('#nerd-tag');
  const textEl = slotEl.querySelector('#nerd-text');

  let enabled = true;
  let timer = 0;

  function triggerBoing(targetEl, cls = 'is-boing') {
    if (!targetEl) return;
    targetEl.classList.remove(cls);
    void targetEl.offsetWidth;
    targetEl.classList.add(cls);
  }

  function popScroll(tag, text, isCat = false) {
    if (!enabled) return;
    tagEl.textContent = tag;
    textEl.textContent = text;
    scrollEl.classList.toggle('is-cat', isCat);
    triggerBoing(scrollEl, 'is-unfurl');
  }

  function popRandomTip(withSound = false) {
    if (!enabled) return;
    const item = drawNerdTip();
    triggerBoing(nerdBtn, 'is-boing');
    popScroll(`🎲 ${item.tag}`, item.text, false);
    if (withSound) onBoingSound?.('nerd');
    scheduleNextAutoPop();
  }

  function popCat(withSound = false) {
    if (!enabled) return;
    const snark = drawCatSnark();
    triggerBoing(catBtn, 'is-boing');
    popScroll('🐾 地下室监工猫吐槽', snark, true);
    if (withSound) onBoingSound?.('cat');
    scheduleNextAutoPop();
  }

  function scheduleNextAutoPop() {
    clearTimeout(timer);
    if (!enabled) return;
    // 每隔 15–25 秒随机从活板门蹦出一条新练琴建议（偶尔小黑猫插嘴吐槽！）
    const wait = 15000 + Math.random() * 10000;
    timer = setTimeout(() => {
      if (enabled && !document.hidden) {
        if (Math.random() < 0.22) popCat(false);
        else popRandomTip(false);
      } else {
        scheduleNextAutoPop();
      }
    }, wait);
  }

  nerdBtn?.addEventListener('click', () => popRandomTip(true));
  catBtn?.addEventListener('click', () => popCat(true));

  // 开场 2 秒蹦出第一条练琴建议
  setTimeout(() => {
    if (enabled) popRandomTip(false);
  }, 1900);

  return {
    popRandomTip,
    setEnabled(flag) {
      enabled = Boolean(flag);
      slotEl.hidden = !enabled;
      if (enabled) scheduleNextAutoPop();
      else clearTimeout(timer);
    },
  };
}
