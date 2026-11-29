// 三宗师（Ted Greene · Guthrie Govan · Eric Johnson）海量情境点评与互动题词库
// 采用洗牌不重复抽签器（Shuffle Bag）：同一分类下的所有台词全部轮完一遍前绝不重复！

const bags = new Map();

function pickFromBag(key, list) {
  if (!list || !list.length) return null;
  let bag = bags.get(key);
  if (!bag || !bag.length) {
    // Fisher-Yates 洗牌
    bag = [...list];
    for (let i = bag.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [bag[i], bag[j]] = [bag[j], bag[i]];
    }
    bags.set(key, bag);
  }
  return bag.pop();
}

// 每条语录：{ who: 'ted' | 'guthrie' | 'eric', text: '...', pose?: '...', reply?: { who, text, delay? } }
export const BANTER_DB = {
  // ==================== CAGED 五大指型专属深度点评 ====================
  shape_C: [
    { who: 'ted', pose: 'stretch', text: 'C 形是弹和弦旋律的宝藏，1–3 弦就在指尖下，内声部最好走半音 📖' },
    { who: 'ted', pose: 'ponder', text: '按 C 形和弦时不用死抓 5 根弦，只取高音四根弦就是极美的 Drop-2！' },
    { who: 'guthrie', pose: 'slide', text: 'C 形往右滑两品直接无缝接进 A 形，别让食指把你锁在原地 ⚡' },
    { who: 'guthrie', pose: 'tap', text: 'C 形里藏着超顺手的斜向大七琶音，右手在高八度点一下试试？' },
    { who: 'eric', pose: 'dover', text: '我在《Manhattan》里最爱把 C 形拆成跨弦分解，高音像水晶一样透 ♪' },
    { who: 'eric', pose: 'violin', text: 'C 形 2 弦上的根音非常适合接滑音揉弦，音色比 1 弦更厚实！', reply: { who: 'ted', text: '没错，2 弦是歌唱感最暖的一根弦 ✦' } },
    { who: 'ted', pose: 'baroque', text: 'C 形低音在 5 弦，右手拇指交替拨 5、4 弦就能弹出巴洛克低音线条。' },
    { who: 'guthrie', pose: 'groove', text: 'C 形如果横按觉得别扭，记住你只需要看清 5 弦和 2 弦那两个根音锚点！' },
  ],

  shape_A: [
    { who: 'eric', pose: 'violin', text: 'A 形是我弹开离十度和弦（1·5·10）的大本营，把三音翻高八度巨好听 ♪', reply: { who: 'ted', text: '开离十度一响，整个空间都亮起来了 📖' } },
    { who: 'ted', pose: 'stretch', text: 'A 形把三音放在 2 弦上，弹抒情曲时指尖稍微倾斜就能突出甜美旋律。' },
    { who: 'ted', pose: 'ponder', text: '试试把 A 形 2 弦抬高一品变 sus4、放低两品变 sus2，和弦立刻会呼吸！' },
    { who: 'guthrie', pose: 'slide', text: '从 A 形 3 弦一路滑向 G 形，是整条琴颈最顺滑的中把位高速公路 ⚡' },
    { who: 'guthrie', pose: 'tap', text: '小调里这个把位就是第四把位，补一个大六度进去秒变地道 Dorian！' },
    { who: 'eric', pose: 'dover', text: 'A 形五声在 1、2、3 弦全是相隔两品的对称格，弹五连音瀑布超顺手！' },
    { who: 'ted', pose: 'baroque', text: '无名指小横按 2、3、4 弦时留出 1 弦空隙，五音和根音会交织得很漂亮。' },
  ],

  shape_G: [
    { who: 'guthrie', pose: 'groove', text: '全横按 G 形？那是中世纪指力酷刑哈哈，拆成上下两半用才是聪明人 ⚡', reply: { who: 'ted', text: '哈哈我弹了一辈子也只抓其中四根弦 😄' } },
    { who: 'ted', pose: 'stretch', text: 'G 形最迷人的是 6 弦低音配 2、3、4 弦开放三和弦，像钢琴左手十度伴奏！' },
    { who: 'eric', pose: 'dover', text: 'G 形五声其实就是关系小调最经典的「第一把位」，摇滚史上无数神 Solo 都在这 ♪' },
    { who: 'eric', pose: 'violin', text: '在 G 形 3 弦推全音再接 1、2 弦双音，就是最纯正的德州布鲁斯摇滚味！' },
    { who: 'ted', pose: 'harmonics', text: 'G 形中间 2、3、4 弦同品一字排开，右手在 12 品后点竖琴泛音最方便 ✦' },
    { who: 'guthrie', pose: 'tap', text: 'G 形两边跨度宽，最适合左手锤钩配合右手点弦拉出大音程跳跃！' },
  ],

  shape_E: [
    { who: 'eric', pose: 'dover', text: 'E 形把位！《Cliffs of Dover》的五声下行瀑布在这儿弹颗粒感最棒 ♪' },
    { who: 'ted', pose: 'ponder', text: '别总弹六根弦死板大横按，只取 6、4、3、2 弦，爵士味瞬间就出来了 📖' },
    { who: 'guthrie', pose: 'slide', text: 'E 形是所有吉他手的快乐老家——试着从这儿斜着一路滑进右边的 D 形 ⚡' },
    { who: 'guthrie', pose: 'bend', text: '在 E 形把位的三音前半音轻轻做个四分之一音微推弦，味道立刻变野！' },
    { who: 'ted', pose: 'baroque', text: 'E 形 6 弦和 1 弦都是根音，高低八度呼应做对位再直观不过了。' },
    { who: 'eric', pose: 'violin', text: 'E 形只取高音四根弦的小三和弦块，混在快速单音跑动里特别有立体感！' },
    { who: 'ted', pose: 'stretch', text: '把 E 形食指横按松开，只按四声部壳状和弦（Shell Voicing），左手轻松十倍。' },
  ],

  shape_D: [
    { who: 'guthrie', pose: 'tap', text: '注意看 D 形 2 弦往右歪了一格！交完这笔“B弦税”，全指板几何就通透了 ⚡', reply: { who: 'ted', text: '正因这处大三度调弦，吉他和声才如此奇妙 📖' } },
    { who: 'ted', pose: 'harmonics', text: 'D 形集中在高音四根弦，像清脆的小钟琴，最适合放在乐句结尾做点缀 ✦' },
    { who: 'eric', pose: 'violin', text: 'D 形 2 弦上的根音揉弦最有“小提琴歌唱感”，闭上眼听那个泛音延绵 ♪' },
    { who: 'ted', pose: 'stretch', text: '把 D 形往高把位平移，加进 4 弦空弦或低音弦，就能拼出极梦幻的九和弦！' },
    { who: 'guthrie', pose: 'slide', text: 'D 形再往右一步就接回 C 形啦——恭喜你打通完整一圈 CAGED 循环！' },
    { who: 'eric', pose: 'dover', text: '在 D 形高音三根弦上做跨弦六度跳跃，清音下像溪水一样清亮。' },
  ],

  // ==================== 图层与视野切换 ====================
  layer_pentatonic: [
    { who: 'eric', pose: 'dover', text: '五声音阶抽掉了半音尖锐感，怎么弹都和谐，试着每五个音一组打破惯性 ♪' },
    { who: 'guthrie', pose: 'slide', text: '五声是最结实的骨架！等熟了之后随时往两个音中间塞半音经过音加点辣味 ⚡' },
    { who: 'ted', pose: 'ponder', text: '试着把五声音阶里相邻弦的音同时抓响，全是现代感十足的四度与大二度叠置 📖' },
  ],

  layer_scale: [
    { who: 'ted', pose: 'baroque', text: '完整七声音阶补齐了 4 度和 7 度，和声的倾向性与半音导音全活过来了 📖' },
    { who: 'guthrie', pose: 'tap', text: '七声音阶别只顾着从头爬到尾，试试隔一个音跳着弹（三度模进），旋律感翻倍 ⚡' },
    { who: 'eric', pose: 'violin', text: '在五声骨架上轻轻点缀一两个七声特征音（比如大七或六度），色彩最迷人 ♪' },
  ],

  layer_chord: [
    { who: 'ted', pose: 'stretch', text: '记住：每一个和弦指型都不必全按满，挑出 3 个音就是超好用的小三和弦块 📖' },
    { who: 'eric', pose: 'sit', text: '先在脑子里钉死这几个和弦骨架音，Solo 收尾随便落在一个上面都稳稳当当 ♪' },
    { who: 'guthrie', pose: 'groove', text: '和弦音就是即兴时的“安全降落伞”，伴奏怎么变你都能精准踩点 ⚡' },
  ],

  layer_arpeggio: [
    { who: 'eric', pose: 'dover', text: '把位琶音别顺着挨根弦扫，试试跳开一根弦弹，立马变成宽银幕电影感 ♪' },
    { who: 'guthrie', pose: 'tap', text: '琶音配右手高八度点弦，颗粒感比扫拨干净又有现代融合味 ⚡' },
    { who: 'ted', pose: 'harmonics', text: '琶音就是流动的和弦，试着让前一个音保留延音叠进下一个音里 ✦' },
  ],

  overview_on: [
    { who: 'guthrie', pose: 'slide', text: '全景视野开启！试着找一条从 2 品一路斜飞到 17 品的对角线高速公路 ⚡' },
    { who: 'ted', pose: 'ponder', text: '看，五个把位像拼图一样严丝合缝咬合在一起，整块指板其实是一体的 📖' },
    { who: 'eric', pose: 'stroll', text: '横向打通指板之后，换把位滑音那一瞬间的音色变化最迷人了 ♪' },
  ],

  neighbors_on: [
    { who: 'guthrie', pose: 'groove', text: '瞄一眼旁边的淡影音符，随时准备一脚油门滑进隔壁把位 ⚡' },
    { who: 'eric', pose: 'dover', text: '把位交界处的那两颗邻近音，正是跨把位连复段最好的跳板 ♪' },
  ],

  // ==================== 标注模式（音名/音级/呼吸/盲记） ====================
  label_degree: [
    { who: 'ted', pose: 'ponder', text: '看音级学指板是最高效的路子！1·3·5 的几何关系在任何调都永远不变 📖' },
    { who: 'guthrie', pose: 'tap', text: '耳朵听到的色彩其实是音级——认准 3 音和 7 音，你就握住了和声方向盘 ⚡' },
    { who: 'eric', pose: 'sit', text: '盯住红色的 1 级根音做锚点，周围的 2、3、5、6 自然就长在手上了 ♪' },
  ],

  label_breathe: [
    { who: 'ted', pose: 'harmonics', text: '一呼一吸之间把音名和音级叠印进脑海，这个练法深得我心 ✦', reply: { who: 'guthrie', text: '简直像给大脑装了双语字幕 ⚡' } },
    { who: 'eric', pose: 'violin', text: '目光定在一个圆点上静看两次呼吸，音名与度数就自然合二为一了 ♪' },
  ],

  label_none: [
    { who: 'guthrie', pose: 'bend', text: '盲记模式！扔掉拐杖靠耳朵和肌肉记忆走钢丝，这才是真功夫时刻 ⚡' },
    { who: 'ted', pose: 'ponder', text: '不看字的时候，试着每按一个点先在心里唱出它的音名再拨响验证 📖' },
    { who: 'eric', pose: 'sit', text: '闭上视觉提示，注意力全回到触弦手感和音高共鸣上吧 ♪' },
  ],

  label_note: [
    { who: 'ted', pose: 'stretch', text: '记音名先抓稳 C D E F G A B 七个自然音，升降音靠半音邻居顺藤摸瓜就行 📖' },
  ],

  // ==================== 调性、五度圈与音色切换 ====================
  relative_switch: [
    { who: 'ted', pose: 'baroque', text: '妙极了！关系大小调共享完全相同的音集，只是主音引力中心搬了家 📖' },
    { who: 'guthrie', pose: 'slide', text: '看指板：圆点位置一颗没动，换个根音重心，阳光大调秒变深邃小调 ⚡' },
    { who: 'eric', pose: 'dover', text: '我弹大调时最爱用关系小调的五声指型来切入，一招两用 ♪' },
  ],

  key_change: [
    { who: 'ted', pose: 'ponder', text: '每换一个新调，先花三秒钟在 6、5、4 弦上把新根音钉牢 📖' },
    { who: 'guthrie', pose: 'groove', text: '顺着五度圈每天换一个调练同一条乐句，半个月指板就彻底无死角了 ⚡' },
    { who: 'eric', pose: 'sit', text: '不同的调在吉他空弦共鸣下的泛音脾气完全不一样，细听它的色彩 ♪' },
    { who: 'ted', pose: 'stretch', text: '试着不挪手的位置，在同一个 5–8 品区间里直接弹出新调的把位！' },
  ],

  tone_neck: [
    { who: 'ted', pose: 'ponder', text: 'Tele 琴颈拾音器温润如玉，弹密集大七、九和弦层次最清晰了 📖' },
    { who: 'eric', pose: 'sit', text: '干净温厚的前拾音器清音，加一点点弹簧混响就像泡在温水里一样舒服 ♪' },
  ],

  tone_twang: [
    { who: 'guthrie', pose: 'tap', text: '斜置琴桥单线圈那股清脆咬劲出来了！混合拨弦鸡皮疙瘩都起来了 ⚡' },
    { who: 'ted', pose: 'baroque', text: '这颗斜置琴桥让低音弦紧实、高音弦透亮，Leo Fender 当年真是天才设计 📖' },
  ],

  tone_crunch: [
    { who: 'eric', pose: 'violin', text: '甜润的电子管微过载！右手轻拨是清音，重挖下去就有小提琴般的歌唱延音 ♪', reply: { who: 'guthrie', text: '记得检查是不是那节祖传碱性 9V 电池 😂' } },
    { who: 'guthrie', pose: 'bend', text: '微过载最诚实了，既给足延音又保留全部右手触弦动态 ⚡' },
  ],

  tone_jazz: [
    { who: 'ted', pose: 'ponder', text: '关小一点高频毛刺，整个世界都安静下来，最适合深夜一个人慢慢品和弦 📖' },
    { who: 'eric', pose: 'violin', text: '丝绒一样的暗音色！配合高把位柔和拨弦，爵士管乐感拉满 ♪' },
  ],

  // ==================== 音阶/和弦/转位/练习工作区切换 ====================
  harmony_scale: [
    { who: 'guthrie', pose: 'slide', text: '试试切到利底亚（Lydian）或多利亚（Dorian），感受那颗特征音点亮全场的瞬间 ⚡' },
    { who: 'ted', pose: 'ponder', text: '研究新音阶时，先看它跟自然大调或小调差了哪一颗音，一下就记住了 📖' },
  ],

  harmony_chord: [
    { who: 'ted', pose: 'stretch', text: '在任意 4 品窗口里挑出 1、3、7 级再加一颗延伸音，你自己就是和弦化学家 📖' },
    { who: 'eric', pose: 'sit', text: '试听一下 maj9 和 m9，把音程拉开排布比挤在一起好听十倍 ♪' },
  ],

  harmony_triads: [
    { who: 'ted', pose: 'baroque', text: '相邻三根弦的三和弦转位，是全指板伴奏和即兴最核心的黄金积木 📖', reply: { who: 'eric', text: '把中间那个音翻高八度，就是我的招牌开离三和弦 ♪' } },
    { who: 'guthrie', pose: 'tap', text: '顺着一组弦把原位 → 一转 → 二转连起来弹，你会突然看懂整张指板地图 ⚡' },
  ],

  mode_fretmap: [
    { who: 'guthrie', pose: 'tap', text: '记住黄金定律：只要跨过 3 弦与 2 弦之间那道沟，所有音程形状统统往高品 +1 ⚡' },
    { who: 'ted', pose: 'ponder', text: '随便点一个品格当圆心，观察它周围的八度、三度和五度，指板几何一目了然 📖' },
  ],

  mode_quiz: [
    { who: 'guthrie', pose: 'groove', text: '上考场啦！别慌，先从 0–5 品自然音练起，稳扎稳打反应最快 ⚡' },
    { who: 'eric', pose: 'sit', text: '放松肩膀深呼吸，在脑海里先看到把位轮廓再落手 ♪' },
    { who: 'ted', pose: 'ponder', text: '错一题反而印象最深，慢就是顺，顺就是快 📖' },
  ],

  // ==================== 日常待机闲聊（每隔二十多秒偶尔冒一句，鲜活陪伴感） ====================
  idle_chatter: [
    { who: 'ted', pose: 'ponder', text: '练累了就慢下来弹几个空灵的大七和弦，让耳朵享受一会儿余音 📖' },
    { who: 'guthrie', pose: 'groove', text: '不存在“弹错的音”，只要你坚定地往半音邻居滑过去，它就是爵士经过音 ⚡' },
    { who: 'eric', pose: 'sit', text: '右手拨片倾斜一点点擦过琴弦，泛音会比平着拨圆润得多 ♪' },
    { who: 'ted', pose: 'harmonics', text: '试着点一下我或者旁边这两位老友，给你露一手压箱底的小乐句 ✦' },
    { who: 'guthrie', pose: 'slide', text: '点右上角的「⚡ 对琴」，看咱们三个老家伙给你来一场四回合切磋！' },
    { who: 'eric', pose: 'violin', text: '小拇指别躲在指板下面偷懒，让它贴近品丝随时待命 ♪' },
    { who: 'ted', pose: 'baroque', text: '好听的声部连接就像四个人合唱，每个人只轻轻挪动半音或全音 📖' },
    { who: 'guthrie', pose: 'tap', text: '同一个音在 1 弦 5 品和 2 弦 10 品音色截然不同，多对比试试 ⚡' },
  ],
};

export function pickCommentary(category) {
  return pickFromBag(category, BANTER_DB[category]);
}
