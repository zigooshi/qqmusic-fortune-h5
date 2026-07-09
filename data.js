/* =========================================================================
 * QQ音乐 AI 算命 H5 —— 数据层 & 算命引擎
 * 设计依据：docx 算命 Prompt + 3 个 TAPD 需求单
 *  - 推歌格式：歌名(rec_song) 歌手(rec_singer)
 *  - 五行能量 → 音乐映射（金/木/水/火/土）
 *  - 省流版总结 + 每日运势打分(1-100) + 情感解读（三期需求）
 *  - 内容安全：积极正面基调，禁血光等负面表述
 * ========================================================================= */

/* ---------- 1. 歌曲库（按五行能量 / 情绪场景标注）---------- */
const SONG_DB = [
  // 金 —— 强劲鼓点 / 决断力
  { song: '稻香 (Live)', singer: '周杰伦', element: '金', tag: ['治愈', '能量'], genre: '国语流行' },
  { song: '海阔天空', singer: 'Beyond', element: '金', tag: ['励志', '突破'], genre: '粤语摇滚' },
  { song: 'Lose Yourself', singer: 'Eminem', element: '金', tag: ['冲劲', '事业'], genre: '欧美说唱' },
  { song: '逆战', singer: '张杰', element: '金', tag: ['斗志', '事业'], genre: '国语流行' },
  // 木 —— 生长型 / 创意舒展
  { song: '小幸运', singer: '田馥甄', element: '木', tag: ['治愈', '桃花'], genre: '国语流行' },
  { song: '花海', singer: '周杰伦', element: '木', tag: ['生长', '希望'], genre: '国语流行' },
  { song: '春风十里', singer: '鹿先森乐队', element: '木', tag: ['创意', '清新'], genre: '民谣' },
  { song: 'Yellow', singer: 'Coldplay', element: '木', tag: ['温暖', '陪伴'], genre: '欧美摇滚' },
  // 水 —— 舒缓流动 / 情感疗愈
  { song: '夜空中最亮的星', singer: '逃跑计划', element: '水', tag: ['疗愈', '希望'], genre: '国语摇滚' },
  { song: 'First Love', singer: '宇多田光', element: '水', tag: ['桃花', '情感'], genre: '日语流行' },
  { song: '说好不哭', singer: '周杰伦', element: '水', tag: ['情感', '思念'], genre: '国语流行' },
  { song: 'River Flows in You', singer: 'Yiruma', element: '水', tag: ['静心', '专注'], genre: '纯音乐' },
  // 火 —— 高亢嗓音 / 热情爆发
  { song: '热爱105°C的你', singer: '阿肆', element: '火', tag: ['活力', '桃花'], genre: '国语流行' },
  { song: 'Shake It Off', singer: 'Taylor Swift', element: '火', tag: ['活力', '社交'], genre: '欧美流行' },
  { song: '红日', singer: '李克勤', element: '火', tag: ['励志', '能量'], genre: '粤语流行' },
  { song: 'うっせぇわ', singer: 'Ado', element: '火', tag: ['爆发', '宣泄'], genre: '日语流行' },
  // 土 —— 稳定厚重 / 踏实安定
  { song: '平凡之路', singer: '朴树', element: '土', tag: ['沉淀', '人生'], genre: '民谣' },
  { song: '岁月神偷', singer: '金玟岐', element: '土', tag: ['温暖', '安定'], genre: '国语流行' },
  { song: '理想三旬', singer: '陈鸿宇', element: '土', tag: ['沉淀', '思考'], genre: '民谣' },
  { song: 'Fix You', singer: 'Coldplay', element: '土', tag: ['疗愈', '陪伴'], genre: '欧美摇滚' },
  // 偏个性化（贴合 docx 用户画像：方大同 / BoA / 宇多田光 / 朴宰范 等）
  { song: '春风吹', singer: '方大同', element: '木', tag: ['清新', '治愈'], genre: '国语R&B' },
  { song: 'Only One', singer: 'BoA', element: '火', tag: ['活力', '突破'], genre: '韩语流行' },
  { song: 'MOMMAE', singer: '朴宰范', element: '火', tag: ['社交', '律动'], genre: '韩语R&B' },
  { song: '三人游', singer: '方大同', element: '水', tag: ['情感', '桃花'], genre: '国语R&B' }
];

/* ---------- 2. 十二星座 ---------- */
const ZODIAC = [
  { key: 'aries', name: '白羊座', icon: '♈️', range: '3.21-4.19', element: '火' },
  { key: 'taurus', name: '金牛座', icon: '♉️', range: '4.20-5.20', element: '土' },
  { key: 'gemini', name: '双子座', icon: '♊️', range: '5.21-6.21', element: '木' },
  { key: 'cancer', name: '巨蟹座', icon: '♋️', range: '6.22-7.22', element: '水' },
  { key: 'leo', name: '狮子座', icon: '♌️', range: '7.23-8.22', element: '火' },
  { key: 'virgo', name: '处女座', icon: '♍️', range: '8.23-9.22', element: '土' },
  { key: 'libra', name: '天秤座', icon: '♎️', range: '9.23-10.23', element: '金' },
  { key: 'scorpio', name: '天蝎座', icon: '♏️', range: '10.24-11.22', element: '水' },
  { key: 'sagittarius', name: '射手座', icon: '♐️', range: '11.23-12.21', element: '火' },
  { key: 'capricorn', name: '摩羯座', icon: '♑️', range: '12.22-1.19', element: '土' },
  { key: 'aquarius', name: '水瓶座', icon: '♒️', range: '1.20-2.18', element: '金' },
  { key: 'pisces', name: '双鱼座', icon: '♓️', range: '2.19-3.20', element: '水' }
];

/* ---------- 3. 塔罗牌阵 & 牌库 ---------- */
const TAROT_SPREADS = [
  { key: 'single', name: '单张塔罗牌阵', desc: '一张牌点破今日核心', cards: 1 },
  { key: 'three', name: '三张塔罗牌阵', desc: '过去·现在·未来', cards: 3 },
  { key: 'lover', name: '恋人十字塔罗', desc: '聚焦情感关系走向', cards: 3 },
  { key: 'choice', name: '二选一塔罗', desc: '帮你看清两个选择', cards: 2 }
];
const TAROT_CARDS = [
  { name: '愚者', icon: '🃏', up: '全新开始、无限可能', meaning: '今天适合放下顾虑大胆尝试' },
  { name: '魔术师', icon: '🎩', up: '行动力、创造力爆棚', meaning: '你拥有把想法落地的能量' },
  { name: '女祭司', icon: '🌙', up: '直觉敏锐、内省', meaning: '相信第一感觉，答案在心里' },
  { name: '皇后', icon: '👑', up: '丰盛、温柔、桃花', meaning: '人际与情感都被温柔包裹' },
  { name: '恋人', icon: '💞', up: '联结、心动、抉择', meaning: '一段关系正在升温' },
  { name: '星星', icon: '⭐', up: '希望、疗愈、灵感', meaning: '迷雾散去，前路渐明' },
  { name: '太阳', icon: '☀️', up: '成功、活力、喜悦', meaning: '今天是高光时刻，尽情发光' },
  { name: '力量', icon: '🦁', up: '勇气、自控、坚韧', meaning: '温柔而坚定地掌控全局' },
  { name: '命运之轮', icon: '🎡', up: '转机、机遇', meaning: '好运正在悄悄转向你' },
  { name: '世界', icon: '🌍', up: '圆满、达成', meaning: '一个阶段即将完美收官' }
];

/* ---------- 4. 黄历 宜 / 忌 词库（积极正面）---------- */
const HUANGLI = {
  yi: ['听歌', '开心', '表白', '社交', '签约', '出行', '尝鲜', '复盘', '健身', '清单', '断舍离', '约会', '创作', '学习', '理财'],
  ji: ['熬夜', '内耗', '冲动消费', '争论', '久坐', '拖延', '比较', '钻牛角尖']
};

/* ---------- 5. 五行 → 音乐处方文案（docx 命理/音乐处方指令）---------- */
const ELEMENT_MUSIC = {
  '金': { color: '#ffd479', music: '强劲鼓点、清亮的金属质感编曲', boost: '提升决断力与执行效率' },
  '木': { color: '#7ee0a8', music: '生长舒展的旋律、清新原声吉他', boost: '激发创意与人际舒展' },
  '水': { color: '#7ec8ff', music: '舒缓流动的氛围与钢琴', boost: '抚平焦虑、回归情感本心' },
  '火': { color: '#ff8a8a', music: '高亢嗓音、热烈律动', boost: '点燃热情与社交能量' },
  '土': { color: '#e0c79a', music: '稳定厚重的低频、踏实的民谣', boost: '带来安定感与持久专注' }
};

/* ---------- 6. 十天干（图4 天干罗盘）：诗意名 / 五行 / 性格关键词 / 引言 ---------- */
//  环形顺序（罗盘 10 宫，从顶部顺时针）：甲乙丙丁戊己庚辛壬癸
const STEMS = [
  { gan: '甲', poeticName: '参天之木', element: '木', icon: '🌿', traits: ['正直担当', '目标坚定', '生长向上'], quote: '你如参天大树，向上生长从不将就，扛得住事、立得住人。' },
  { gan: '乙', poeticName: '蔓藤之木', element: '木', icon: '🌱', traits: ['柔韧灵活', '善解人意', '以柔克刚'], quote: '你像蔓生的藤，看似柔软却极具韧性，懂得借势而上。' },
  { gan: '丙', poeticName: '烈火之火', element: '火', icon: '🔥', traits: ['热情外向', '自信·鲁莽', '思想辽阔'], quote: '你带有极强的表达能量，正面、自带光场，易感染他人。' },
  { gan: '丁', poeticName: '灯烛之火', element: '火', icon: '🕯️', traits: ['细腻专注', '温暖持久', '内秀含蓄'], quote: '你如灯烛之火，不张扬却能在暗处给人持久的温度。' },
  { gan: '戊', poeticName: '城垣之土', element: '土', icon: '⛰️', traits: ['沉稳厚重', '可靠包容', '心宽志远'], quote: '你像高山厚土，扛得起责任、容得下人，是别人的靠山。' },
  { gan: '己', poeticName: '田园之土', element: '土', icon: '🌾', traits: ['细致务实', '滋养他人', '内敛聚财'], quote: '你如田园沃土，默默耕耘、滋养四方，福气藏在踏实里。' },
  { gan: '庚', poeticName: '剑锋之金', element: '金', icon: '⚔️', traits: ['果敢决断', '讲义气', '雷厉风行'], quote: '你似出鞘之剑，锋芒果决、行动力强，认定的事绝不拖泥带水。' },
  { gan: '辛', poeticName: '珠玉之金', element: '金', icon: '💎', traits: ['精致敏锐', '审美在线', '外柔内刚'], quote: '你如珠玉之金，温润而有锋芒，懂得把自己打磨成稀有的样子。' },
  { gan: '壬', poeticName: '江河之水', element: '水', icon: '🌊', traits: ['豁达包容', '足智多谋', '奔流不息'], quote: '你像奔涌江河，胸怀宽广、思路灵活，能容万物也能借力远行。' },
  { gan: '癸', poeticName: '雨露之水', element: '水', icon: '💧', traits: ['细腻敏感', '想象丰富', '润物无声'], quote: '你如雨露之水，温柔细腻、滋养无声，灵感与共情都是你的天赋。' }
];

/* 我克者为财（图2 找到你的财星）：日主五行 → 财星五行 */
const WEALTH_MAP = {
  '金': { wealth: '木', label: '金克木' },
  '木': { wealth: '土', label: '木克土' },
  '水': { wealth: '火', label: '水克火' },
  '火': { wealth: '金', label: '火克金' },
  '土': { wealth: '水', label: '土克水' }
};

/* =========================================================================
 * 算命引擎：基于输入做确定性哈希运算（同输入 → 同结果）
 * ========================================================================= */
function hashStr(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h >>> 0);
}
// 基于种子取 [min,max]
function seedRange(seed, min, max) {
  return min + (seed % (max - min + 1));
}
// 基于种子从数组取一项
function seedPick(seed, arr) {
  return arr[seed % arr.length];
}
// 基于种子洗牌取 n 项
function seedShuffle(seed, arr, n) {
  const a = arr.slice();
  let s = seed;
  for (let i = a.length - 1; i > 0; i--) {
    s = (s * 9301 + 49297) % 233280;
    const j = s % (i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a.slice(0, n);
}

// 五行能量分布（确定性）
function calcElements(seed) {
  const keys = ['金', '木', '水', '火', '土'];
  const vals = keys.map((k, i) => 40 + ((seed >> (i * 3)) % 60)); // 40~99
  const max = Math.max(...vals);
  const min = Math.min(...vals);
  const strongest = keys[vals.indexOf(max)];
  const weakest = keys[vals.indexOf(min)];
  return { keys, vals, strongest, weakest };
}

// 选歌：依据用户喜好元素 + 旺/缺元素，结合情绪标签，去重
function pickSongs(seed, primaryElement, weakElement, scene) {
  const want = [primaryElement, weakElement];
  // 优先匹配旺/缺五行的歌
  let pool = SONG_DB.filter(s => want.includes(s.element));
  if (pool.length < 4) pool = SONG_DB.slice();
  const picked = seedShuffle(seed, pool, Math.min(3, pool.length));
  // 保证不重复
  const seen = new Set();
  return picked.filter(s => {
    if (seen.has(s.song)) return false;
    seen.add(s.song); return true;
  });
}

/* ---------- 维度文案生成器 ---------- */
const FORTUNE_TONE = {
  high: ['今天的你自带主角光环', '能量满格的一天', '宇宙正在为你让路'],
  mid: ['稳中有进的一天', '小确幸藏在细节里', '按部就班反而最稳'],
  low: ['适合慢下来充电', '低调蓄力的一天', '把节奏交给自己']
};

function toneByScore(score) {
  if (score >= 80) return seedPick(score, FORTUNE_TONE.high);
  if (score >= 60) return seedPick(score, FORTUNE_TONE.mid);
  return seedPick(score, FORTUNE_TONE.low);
}

/* 统一对外：根据维度 type + 表单 form 生成结果对象 */
function generateFortune(type, form) {
  const todayKey = new Date().toISOString().slice(0, 10);
  const baseSeed = hashStr(type + '|' + JSON.stringify(form) + '|' + todayKey);
  const el = calcElements(baseSeed);
  const score = seedRange(baseSeed, 62, 98); // 偏积极 1-100
  const luckEl = el.strongest;
  const lackEl = el.weakest;
  const elMusic = ELEMENT_MUSIC[luckEl];
  const songs = pickSongs(baseSeed, luckEl, lackEl, type);

  // 推歌理由（运势包装，不推禁忌）
  const recReason = `今日${luckEl}旺，${elMusic.boost}。为你挑了${elMusic.music}的曲子，顺势而听、能量加倍。`;

  // 情感解读（docx 3.12 情感解读 + 三期）
  const loveScore = seedRange(baseSeed >> 4, 55, 95);
  const loveText = loveScore >= 80
    ? '桃花气场强，主动释放善意，容易遇到对的频率。'
    : loveScore >= 65
      ? '情感平稳向好，真诚沟通比技巧更打动人。'
      : '适合先照顾好自己，把心打理舒服，缘分自然来。';

  const result = {
    type, score, tone: toneByScore(score),
    elements: el, luckEl, lackEl, elMusic,
    songs, recReason,
    love: { score: loveScore, text: loveText },
    summary: '', // 省流版，下面按维度补
    detail: [],  // 详细解读条目
    extra: {}    // 各维度专属数据
  };

  if (type === 'bazi') {
    // 日主天干：由出生年份确定（天干循环，4=甲）。确定性。
    const yr = parseInt(form.year, 10);
    const stemIdx = (!isNaN(yr)) ? ((yr - 4) % 10 + 10) % 10 : (baseSeed % 10);
    const stem = STEMS[stemIdx];
    const wealth = WEALTH_MAP[stem.element];
    result.luckEl = stem.element; // 日主五行即罗盘高亮元素
    result.elMusic = ELEMENT_MUSIC[stem.element];
    result.title = '八字命理 · 你的五行';
    result.subtitle = `日主天干 · ${stem.gan}（${stem.poeticName}）`;
    result.extra = { stem, stemIdx, wealth };
    result.summary = `你的日主为「${stem.gan}·${stem.poeticName}」，五行属${stem.element}，${stem.traits.join('、')}。今日运势 ${score} 分，${result.tone}。${loveText}`;
    result.detail = [
      { k: `日主 · ${stem.gan}${stem.poeticName}`, v: stem.quote },
      { k: `你的财星 · ${wealth.label}`, v: `${stem.element}主${wealth.label}，你的财星五行为「${wealth.wealth}」。多接触${wealth.wealth}行的人事物、听${ELEMENT_MUSIC[wealth.wealth].music}，有助于聚拢财气。` },
      { k: '事业财运', v: `${stem.element}行当令助你思路清晰，适合推进关键事项、敲定决策。理财宜稳健，避免冲动跟风。` },
      { k: '情感人际', v: result.love.text },
      { k: '健康提醒', v: `${lackEl}偏弱，注意作息与情绪舒缓，多喝水、多走动，给身体留出恢复时间。` }
    ];
  } else if (type === 'huangli') {
    result.title = '黄道吉日 · 今日喜忌';
    result.subtitle = '今日宜 · 今日忌';
    const yi = seedShuffle(baseSeed, HUANGLI.yi, 3);
    const ji = seedShuffle(baseSeed >> 2, HUANGLI.ji, 2);
    result.extra = { yi, ji };
    result.summary = `今日运势 ${score} 分，${result.tone}。宜「${yi.join('、')}」，忌「${ji.join('、')}」。顺势而为，把好事留给对的时刻。`;
    result.detail = [
      { k: '宜', v: `${yi.join(' · ')}——这些事顺水推舟，做了心情和运气都加分。` },
      { k: '忌', v: `${ji.join(' · ')}——不是不能做，而是今天容易事倍功半，缓一缓更好。` },
      { k: '行动建议', v: `抓住上午的高能时段处理重要事，傍晚用音乐给自己充电。` }
    ];
    // 喜忌场景：推歌不推禁忌相关（已在文案侧规避，这里偏「宜听歌」）
  } else if (type === 'merge') {
    result.title = '艺人合盘 · 今日合盘指数';
    const artist = form.artist || '你的本命';
    result.subtitle = `你 × ${artist}`;
    const matchScore = seedRange(baseSeed >> 3, 70, 99);
    result.score = matchScore;
    result.extra = { artist, matchScore };
    result.summary = `你和 ${artist} 今日合盘指数 ${matchScore} 分，${matchScore >= 90 ? '灵魂共振' : matchScore >= 80 ? '默契满分' : '渐入佳境'}！${elMusic.boost}，一起听歌能量同步。`;
    result.detail = [
      { k: '合拍点', v: `你们都被${luckEl}行能量牵引，对${elMusic.music}的偏好高度同频。` },
      { k: '今日打开方式', v: `循环 ${artist} 的代表作，把 TA 的能量装进你的一天。` },
      { k: '小提示', v: `把今天的好心情分享出去，缘分会在共同喜欢的歌单里发酵。` }
    ];
  } else if (type === 'zodiac') {
    const z = ZODIAC.find(x => x.key === form.zodiac) || ZODIAC[0];
    result.title = `${z.icon} ${z.name} · 今日运势`;
    result.subtitle = '专属音乐庇护所';
    result.luckEl = z.element;
    result.extra = { zodiac: z };
    const lucky = seedShuffle(baseSeed, ZODIAC, 1)[0];
    result.summary = `${z.name}今日运势 ${score} 分，${result.tone}。守护元素「${z.element}」当令，${ELEMENT_MUSIC[z.element].boost}。${loveText}`;
    result.detail = [
      { k: '综合运势', v: `${result.tone}。${z.name}的${z.element}行特质今天很吃香，大胆展现真实的自己。` },
      { k: '爱情运', v: result.love.text },
      { k: '贵人星座', v: `今日贵人：${lucky.name}${lucky.icon}，多和 TA 互动会有惊喜。` },
      { k: '幸运加成', v: `幸运色对应${z.element}行，幸运数字 ${seedRange(baseSeed, 1, 9)}。` }
    ];
  } else if (type === 'tarot') {
    const spread = TAROT_SPREADS.find(s => s.key === form.spread) || TAROT_SPREADS[0];
    const cards = seedShuffle(baseSeed, TAROT_CARDS, spread.cards);
    result.title = '🃏 塔罗占卜 · 专属启示';
    result.subtitle = spread.name;
    result.extra = { spread, cards };
    const posNames = spread.key === 'three' ? ['过去', '现在', '未来']
      : spread.key === 'lover' ? ['你', 'TA', '关系']
        : spread.key === 'choice' ? ['选择A', '选择B'] : ['核心指引'];
    result.summary = `${spread.name}为你抽到「${cards.map(c => c.name).join('·')}」。${cards[0].meaning}。今日运势 ${score} 分，跟随牌面指引顺势而行。`;
    result.detail = cards.map((c, i) => ({ k: `${posNames[i] || '牌' + (i + 1)} · ${c.name}${c.icon}`, v: `${c.up}。${c.meaning}。` }));
  }

  return result;
}

/* =========================================================================
 * 每日运势（单页版）：不依赖任何用户输入，以「当天日期」为种子
 *  - 同一天多次打开 → 结果稳定；跨天 → 自动刷新
 *  - 融合：运势打分 + 今日天干罗盘 + 五行能量 + 今日宜忌 + 情感 + 推歌
 * ========================================================================= */
function generateDaily() {
  const now = new Date();
  const todayKey = now.toISOString().slice(0, 10);      // YYYY-MM-DD
  const seed = hashStr('daily|' + todayKey);
  const el = calcElements(seed);
  const luckEl = el.strongest;
  const lackEl = el.weakest;
  const elMusic = ELEMENT_MUSIC[luckEl];
  const score = seedRange(seed, 62, 98);
  const tone = toneByScore(score);
  const songs = pickSongs(seed, luckEl, lackEl, 'daily');

  // 今日天干：以「距 1984-02-02（甲子日基准）的天数」推算日干，确定性、每天+1
  const base = Date.UTC(1984, 1, 2);                    // 甲日基准
  const days = Math.floor((Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) - base) / 86400000);
  const stemIdx = ((days % 10) + 10) % 10;
  const stem = STEMS[stemIdx];
  const wealth = WEALTH_MAP[stem.element];

  // 今日宜忌
  const yi = seedShuffle(seed, HUANGLI.yi, 3);
  const ji = seedShuffle(seed >>> 2, HUANGLI.ji, 2);

  // 情感解读
  const loveScore = seedRange(seed >>> 4, 55, 95);
  const loveText = loveScore >= 80
    ? '桃花气场强，主动释放善意，容易遇到对的频率。'
    : loveScore >= 65
      ? '情感平稳向好，真诚沟通比技巧更打动人。'
      : '适合先照顾好自己，把心打理舒服，缘分自然来。';

  // 推歌理由
  const recReason = `今日${stem.element}气当令，${elMusic.boost}。为你挑了${elMusic.music}的曲子，顺势而听、能量加倍。`;

  // 日期展示
  const week = ['日', '一', '二', '三', '四', '五', '六'][now.getDay()];
  const dateLabel = `${now.getFullYear()}年${now.getMonth() + 1}月${now.getDate()}日 · 周${week}`;

  // 省流总结（50-100 字）
  const summary = `今日运势 ${score} 分，${tone}。日主天干为「${stem.gan}·${stem.poeticName}」，${stem.traits.slice(0, 2).join('、')}。宜「${yi.slice(0, 2).join('、')}」，忌「${ji[0]}」。${loveText}`;

  return {
    dateLabel, score, tone,
    stem, stemIdx, wealth,
    elements: el, luckEl, lackEl, elMusic,
    yi, ji,
    love: { score: loveScore, text: loveText },
    summary, recReason, songs,
    detail: [
      { k: `日主 · ${stem.gan}${stem.poeticName}`, v: stem.quote },
      { k: `今日财星 · ${wealth.label}`, v: `${stem.element}主${wealth.label}，今日财星五行为「${wealth.wealth}」。多接触${wealth.wealth}行的人事物、听${ELEMENT_MUSIC[wealth.wealth].music}，有助于聚拢财气。` },
      { k: '事业财运', v: `${stem.element}行当令助你思路清晰，适合推进关键事项、敲定决策。理财宜稳健，避免冲动跟风。` },
      { k: '健康提醒', v: `${lackEl}偏弱，注意作息与情绪舒缓，多喝水、多走动，给身体留出恢复时间。` }
    ]
  };
}
if (typeof window !== 'undefined') window.generateDaily = generateDaily;
