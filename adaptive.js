/* =========================================================================
 * Intent-Aware Adaptive Engine —— 意图感知自适应引擎
 *  - 时间模式：晨间(极简) / 白天(标准) / 傍晚(丰富渐变)
 *  - 行为驱动：bento 网格按使用频率自动 resize (1x1 -> 2x2)
 *  - 压力响应：快速打字/频繁删改 -> 扩留白、降饱和
 *  - 品牌色微移：随时段 + 状态轻微偏移色相
 *  - 决策透明：每一步写入 decisionLog，供 PM 唤出验证
 *  - 核心约束：所有切换平滑无感，用户不应察觉"布局变了"
 * ========================================================================= */
const Adaptive = (() => {
  const LS_FREQ = 'fortune_dim_freq';
  const LS_LASTMODE = 'fortune_last_mode';

  const decisionLog = [];
  function log(signal, decision) {
    decisionLog.push({ t: new Date().toLocaleTimeString('zh-CN', { hour12: false }), signal, decision });
    if (decisionLog.length > 40) decisionLog.shift();
  }

  /* ---------- 1. 时间模式 ---------- */
  function timeMode() {
    const h = new Date().getHours();
    if (h >= 5 && h < 11) return 'morning';   // 晨间通勤：极简专注
    if (h >= 11 && h < 17) return 'day';       // 白天：标准
    return 'evening';                          // 傍晚/夜间：丰富渐变
  }
  const MODE_LABEL = { morning: '晨间 · 极简专注', day: '白天 · 标准', evening: '傍晚 · 沉浸渐变', stress: '压力 · 舒缓留白' };

  /* ---------- 2. 行为频率（持久化） ---------- */
  function getFreq() {
    try { return JSON.parse(localStorage.getItem(LS_FREQ) || '{}'); } catch (e) { return {}; }
  }
  function bumpFreq(type) {
    const f = getFreq();
    f[type] = (f[type] || 0) + 1;
    try { localStorage.setItem(LS_FREQ, JSON.stringify(f)); } catch (e) {}
    log('行为', `「${type}」使用次数 +1 → ${f[type]} 次`);
    return f;
  }
  // 返回使用频率最高的维度（无记录则 null）
  function topDim() {
    const f = getFreq();
    let top = null, max = 0;
    Object.keys(f).forEach(k => { if (f[k] > max) { max = f[k]; top = k; } });
    return max >= 2 ? top : null; // 至少用过 2 次才认为是"高频"
  }
  // bento 尺寸：高频->2x2(full)，次高频->2x1(wide)，其余 1x1
  function bentoSize(type) {
    const f = getFreq();
    const entries = Object.entries(f).sort((a, b) => b[1] - a[1]);
    if (!entries.length) return 'm'; // 冷启动统一中号
    const rank = entries.findIndex(e => e[0] === type);
    const c = f[type] || 0;
    if (rank === 0 && c >= 3) return 'xl';  // 2x2
    if (rank <= 1 && c >= 2) return 'l';    // 2x1
    return 'm';
  }

  /* ---------- 3. 压力检测（输入节奏 + 删改） ---------- */
  const stress = { keyTimes: [], backspaces: 0, active: false };
  function feedKey(isBackspace) {
    const now = Date.now();
    stress.keyTimes.push(now);
    stress.keyTimes = stress.keyTimes.filter(t => now - t < 4000); // 4s 窗口
    if (isBackspace) stress.backspaces++;
    // 4s 内 >12 次按键，或删改 >5 次 → 判定为压力
    const fast = stress.keyTimes.length > 12;
    const messy = stress.backspaces > 5;
    const nowStress = fast || messy;
    if (nowStress && !stress.active) {
      stress.active = true;
      log('状态', `检测到${fast ? '快速输入' : ''}${fast && messy ? '+' : ''}${messy ? '频繁删改' : ''} → 切换舒缓留白模式`);
      apply('stress');
    }
    return stress.active;
  }
  function relaxStress() {
    if (stress.active) {
      stress.active = false; stress.backspaces = 0; stress.keyTimes = [];
      log('状态', '输入恢复平稳 → 退出压力模式，还原常规留白');
      apply(timeMode());
    }
  }

  /* ---------- 4. 应用模式：改 data-mode + 品牌色相位 ---------- */
  let currentMode = null;
  function brandHue(mode) {
    // 深紫宇宙主色，随模式/状态轻微偏移色相与饱和（视觉签名漂移）
    const map = {
      morning: { h: 258, s: 42, l: 62 },  // 晨间：清冷薰衣草紫
      day:     { h: 268, s: 54, l: 62 },  // 白天：标准宇宙紫
      evening: { h: 277, s: 64, l: 66 },  // 傍晚：霓虹紫罗兰
      stress:  { h: 264, s: 28, l: 66 }   // 压力：降饱和、柔和
    };
    return map[mode] || map.day;
  }
  function apply(mode) {
    if (mode === currentMode) return;
    const prev = currentMode;
    currentMode = mode;
    const root = document.documentElement;
    root.setAttribute('data-mode', mode);
    const hue = brandHue(mode);
    root.style.setProperty('--brand-h', hue.h);
    root.style.setProperty('--brand-s', hue.s + '%');
    root.style.setProperty('--brand-l', hue.l + '%');
    try { localStorage.setItem(LS_LASTMODE, mode); } catch (e) {}
    if (prev) log('切换', `模式 ${MODE_LABEL[prev] || prev} → ${MODE_LABEL[mode]}（平滑过渡）`);
    document.dispatchEvent(new CustomEvent('adaptive:mode', { detail: { mode, prev } }));
  }

  /* ---------- 5. 启动 ---------- */
  function init() {
    const m = timeMode();
    log('时间', `当前 ${new Date().getHours()} 点 → ${MODE_LABEL[m]}`);
    const top = topDim();
    if (top) log('行为', `历史最高频维度：「${top}」，将放大其入口`);
    else log('行为', '冷启动 / 无明显偏好 → 均衡布局');
    apply(m);
    return m;
  }

  return {
    init, apply, timeMode, MODE_LABEL,
    bumpFreq, topDim, bentoSize, getFreq,
    feedKey, relaxStress,
    get mode() { return currentMode; },
    get log() { return decisionLog; }
  };
})();
window.Adaptive = Adaptive;
