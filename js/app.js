// 《广富林·沉光捕捞》主控入口：绑定实时动作引擎、肉鸽三选一构筑、图鉴与海报导出
import { WATERS, RELICS, ROGUE_CARDS, BOATS, TOOLS, PIER_EVENTS } from './roguelike.js?v=89&rev=a8575398c0';
import { CHARACTERS, ACTS, SCENE_HISTORY, RELIC_HISTORY_CALLOUTS, BOAT_SONG_LYRICS, LIFE_VIGNETTES, CASE_CLUES, resolveTrueEnding, getAct1OpeningLine, getAct2OpeningLine, MIRROR_CLUE_CALLOUT } from './story.js?v=105&rev=bf6e4ac8d3';
import { ActionEngine } from './engine.js?v=105&rev=6beefd7aa5';
import { DredgeAudio } from './audio.js?v=105&rev=a64d3a18af';
import { getLang, setLang, t, ACT_TITLES_EN, CHARACTERS_EN, ACTS_EN, SCENE_HISTORY_EN, GUIDE_EN, RELIC_NAMES_EN, RELIC_ERA_EN, RELIC_CALLOUTS_EN } from './i18n.js?v=97&rev=b434598a61';

const $ = (id) => document.getElementById(id);
const storyTerms = /(\d[\d,]*[ \u00a0]?(?:两|米|秒|Ag)|断刃救生铁索|断刃救生索|旧救生索|大仓桥墩|广富林|四鳃鲈|秀野石脊|走私旧案|云间夜泊船歌)/gu;

function renderReadingCopy(element, copy) {
  const lines = Array.isArray(copy) ? copy : [copy];
  const fragment = document.createDocumentFragment();
  for (const line of lines) {
    const row = document.createElement('span');
    row.className = 'reading-line';
    String(line || '').split(storyTerms).forEach((part, index) => {
      if (!part) return;
      if (index % 2 === 0) {
        row.append(part);
      } else {
        const phrase = document.createElement('span');
        phrase.className = 'copy-unit';
        phrase.textContent = part;
        row.append(phrase);
      }
    });
    fragment.append(row);
  }
  element.replaceChildren(fragment);
}

// 仓城行市：松江三大特产低买高卖状态
const TRADE_GOODS = [
  { id: 'cloth', name: '松江蓝印花布', base: 180, qty: 0, price: 180, trend: 0 },
  { id: 'ricewine', name: '仓城十年花雕', base: 240, qty: 0, price: 240, trend: 0 },
  { id: 'paper', name: '云间书画宣纸', base: 310, qty: 0, price: 310, trend: 0 },
];
let marketTrades = 0;
let boatCustomName = '云间破浪号';
let storyPath = 'neutral'; // 'neutral' | 'guardian' | 'tycoon'
const firstDiscoveries = new Set();
let lastNightBestRelic = null;

// 电影级四幕视觉小说剧情控制器（演出时暂停倒计时，支持命运抉择与一键跳过）
let vnState = { act: null, idx: 0 };

function updateMusicBtn() {
  const b = $('btnMute');
  if (!b) return;
  const isEn = getLang() === 'en';
  b.textContent = isEn ? (audio.muted ? 'Muted' : 'Sound') : (audio.muted ? '已静音' : '声音');
  b.title = isEn ? 'Toggle sound (M)' : '开关声音（M）';
  b.setAttribute('aria-pressed', String(audio.muted));
}

function applyLanguage() {
  const lang = getLang();
  document.documentElement.lang = lang === 'en' ? 'en' : 'zh-CN';
  const touch = matchMedia('(pointer: coarse)').matches;
  document.body.classList.toggle('lang-en', lang === 'en');
  document.title = t('docTitle');
  const setTxt = (sel, val) => { const el = document.querySelector(sel); if (el) el.textContent = val; };
  const setHtml = (sel, val) => { const el = document.querySelector(sel); if (el) el.innerHTML = val; };
  const touchLabels = lang === 'en' ? { w: 'Swim up', a: 'Swim left', s: 'Dive', d: 'Swim right' }
    : { w: '上浮', a: '向左游', s: '下潜', d: '向右游' };
  document.querySelectorAll('[data-tkey]').forEach((button) => button.setAttribute('aria-label', touchLabels[button.dataset.tkey]));
  for (const [id, label] of Object.entries(lang === 'en'
    ? { tBtnSonar: 'Sonar', tBtnDash: 'Dash', tBtnFire: 'Harpoon' }
    : { tBtnSonar: '声呐', tBtnDash: '冲刺', tBtnFire: '蓄力叉' })) {
    const labelNode = $(id)?.querySelector('[data-touch-label]');
    if (labelNode) labelNode.textContent = label;
    $(id)?.setAttribute('aria-label', label);
  }

  setTxt('.title-kicker', t('titleKicker'));
  setTxt('.cinema-logo', t('titleLogo'));
  setHtml('.cinema-tagline', t('titleTagline'));
  const castSpans = document.querySelectorAll('.cinema-cast .cast-mini span');
  const castLabels = t('cast');
  castSpans.forEach((sp, i) => { if (castLabels[i]) sp.textContent = castLabels[i]; });
  setTxt('.cinema-boat-pill label', t('boatLabel'));
  setTxt('#btnStart', t('startBtn'));
  setTxt('.brand-tag', t('brandTag'));
  setTxt('.brand-title', t('brandTitle'));
  setTxt('#elTimerPill span', t('timerLbl'));
  setTxt('.score-pill span', t('scoreLbl'));
  setTxt('#btnDockEarly', t('dockEarlyBtn'));
  setTxt('#btnGuide', t('guideBtn'));
  setTxt('#btnJournal', lang === 'en' ? '📜 Journal' : '📜 志略');
  setHtml('.ctrl-hint', t('ctrlHint'));
  setTxt('#btnSkipVN', t('vnSkip'));
  setTxt('.dock-scene-title', t('dockTitle'));
  setTxt('.dock-sail-quick', t('dockSailQuick'));
  setTxt('.dock-scene-hint', t('dockHint'));
  setTxt('#btnCloseDrawer', t('closeDrawer'));
  setTxt('.hs-life strong', t('hsLifeTitle'));
  setTxt('.hs-su strong', t('hsSuTitle'));
  setTxt('.hs-event strong', t('hsEventTitle'));
  setTxt('.hs-shen strong', t('hsShenTitle'));
  setTxt('.hs-sail strong', t('hsSailTitle'));
  setTxt('.hs-sail small', t('hsSailSub'));
  setTxt('#guideOverlay .kicker', t('guideKicker'));
  setTxt('#guideOverlay h2', t('guideTitle'));
  setTxt('#btnCloseGuide', t('guideClose'));
  const GUIDE_ZH = {
    keycaps: [
      ['WASD + 左键', '自由潜游 · 360° 鱼叉', '潜入 48m 广富林深渊，长按左键 0.4s 蓄力撬明代官匣、引爆暗雷'],
      ['空格 / 右键', '无敌冲刺闪避', '零前摇水下疾冲，穿过暗船探照灯与四鳃鲈皇红线扑杀后绕后暴击'],
      ['Q / E / F', '撒网 · 慢镜 · 青玉声呐', 'Q 撒网群捕，E 凝神慢镜，F 青玉声呐标出深渊重宝与旧案铁证！'],
    ],
    chips: [
      '<b>🔍 旧案铁证：</b>四大水域各藏 1 件关键证物，集齐 3 件解锁隐藏真结局 S',
      '<b>💣 走私暗雷：</b>勿直接触碰！长按蓄力鱼叉或无敌冲刺可引爆震晕鱼群 ×1.8',
      '<b>🏮 荷花河灯 / 气眼：</b>触碰或捕获立即补氧 +5 秒，深潜续航必备',
      '<b>🔔 水师铜锣：</b>击响震波惊晕鱼群并翻倍估价，连击触发五声音阶玉磬',
      '<b>🐟 巨型四鳃鲈皇：</b>冲刺躲过红线扑杀，趁鎏金弱点准星暴击必爆玉琮',
      '<b>⌨ 快捷按键：</b>J 开关志略 · M 静音 · Esc 关弹窗 · 游回乌篷船底满载卸货',
    ],
  };
  const gData = lang === 'en' ? GUIDE_EN : GUIDE_ZH;
  const touchKeycaps = lang === 'en' ? [
    ['Drag / Tap', 'Swim & use the harpoon', 'Drag to swim. Tap a target to fire or hold on it to charge.'],
    ['Dash', 'Evade the charge', 'Tap Dash to cross the red warning line, then fire when the perch slows.'],
    ['Net / Focus / Sonar', 'Switch tools', 'Use Sonar to locate evidence and swim back to the boat to unload.'],
  ] : [
    ['拖动／轻点', '潜游与捕捞', '拖动水下画面潜游。轻点目标抛叉，按住目标可以蓄力。'],
    ['冲刺', '闪避扑杀', '红线出现时点冲刺闪开，等鲈皇力竭再反击。'],
    ['撒网／慢镜／声呐', '切换捕捞工具', '开声呐找证物，游回船底卸货和补氧。'],
  ];
  document.querySelectorAll('#guideOverlay .keycap-item').forEach((item, i) => {
    const g = (touch ? touchKeycaps : gData.keycaps)[i];
    if (!g) return;
    const k = item.querySelector('kbd'); if (k) k.textContent = g[0];
    const st = item.querySelector('strong'); if (st) st.textContent = g[1];
    const sp = item.querySelector('span'); if (sp) sp.textContent = g[2];
  });
  document.querySelectorAll('#guideOverlay .leg-chip').forEach((ch, i) => {
    if (touch && i === 5) {
      ch.textContent = lang === 'en' ? 'An emergency return saves some cargo. Swim back to bank the full haul.' : '请求接应只保住部分渔获，游回船底可完整交割。';
      return;
    }
    if (gData.chips[i]) ch.innerHTML = gData.chips[i];
  });
  setTxt('#btnPoster', t('btnPoster'));
  setTxt('#btnReplay', t('btnReplay'));
  if ($('inputBoatName')) {
    if (lang === 'en' && $('inputBoatName').value === '云间破浪号') $('inputBoatName').value = 'Cloudbreaker';
    else if (lang === 'zh' && $('inputBoatName').value === 'Cloudbreaker') $('inputBoatName').value = '云间破浪号';
  }
  if ($('btnLang')) $('btnLang').textContent = lang === 'en' ? '中文' : 'EN';
  if ($('btnTitleLang')) $('btnTitleLang').textContent = lang === 'en' ? '🌐 切换中文' : '🌐 EN / English';
  if ($('btnBoatSong') && !$('btnBoatSong').textContent.includes('…')) $('btnBoatSong').textContent = t('boatSongBtn');
  updateMusicBtn();
  if (typeof renderWaterNav === 'function') renderWaterNav();
}

function playActCutscene(day) {
  const act = ACTS[day];
  if (!act) return;
  audio.actId = day;
  audio.setMode('cutscene');
  updateMusicBtn();
  engine.running = false;
  setDiveControlsEnabled(false);
  vnState = { act, idx: 0 };
  const actEn = getLang() === 'en' ? ACT_TITLES_EN[day] : null;
  $('vnActTitle').textContent = actEn ? actEn.title : act.actTitle;
  $('vnLoc').textContent = actEn ? actEn.loc : act.location;
  $('cinemaBars')?.classList.add('active');
  $('vnOverlay').classList.remove('hidden');
  renderVNLine();
}

function renderVNLine() {
  const isEn = getLang() === 'en';
  const openingLine = vnState.idx !== 0 ? null
    : vnState.act === ACTS[1] ? getAct1OpeningLine(isEn)
    : vnState.act === ACTS[2] ? getAct2OpeningLine(engine.cluesFound.has('clue_rope'), isEn)
    : null;
  const line = openingLine || vnState.act.lines[vnState.idx];
  if (!line) {
    closeVN();
    return;
  }
  const ch = CHARACTERS[line.speaker] || CHARACTERS.linchuan;
  audio.stopVoice();
  // 第三幕顾清远反目瞬间触发震天大锣悬疑重音 + 真人感冷笑配音！
  if (vnState.act === ACTS[3] && ch.id === 'guqingyuan' && vnState.idx === 2) {
    audio.playStoryStinger('betrayal');
    audio.playVoice('gu', 0.82);
  }
  $('vnPortrait').src = ch.avatar;
  const chEn = isEn ? CHARACTERS_EN[ch.id] : null;
  $('vnSpeaker').textContent = chEn ? chEn.name : ch.name;
  $('vnSpeaker').style.color = ch.color;
  $('vnRole').textContent = chEn ? chEn.role : ch.role;
  const actKey = Object.keys(ACTS).find((k) => ACTS[k] === vnState.act);
  const enLines = isEn && actKey ? ACTS_EN[actKey] : null;
  renderReadingCopy($('vnText'), openingLine?.text || (isEn ? line.textEn || enLines?.[vnState.idx] : null) || line.text);

  const chBox = $('vnChoices');
  const nextRow = $('vnNextRow');
  const CHOICES_EN = {
    2: {
      optA: {
        label: '[Guard Heritage] Catalog every relic & confront the mastermind! (All Silver +15%)',
        bonusText: 'You grip your grandfather’s harpoon—swearing every Songjiang treasure will stay in the Guangfulin Museum!',
      },
      optB: {
        label: '[Merchant Path] Leverage Su Wanqing’s trade routes for a faster hull! (+380 Ag now)',
        bonusText: 'Su Wanqing hands you Cangcheng silver notes: "Bigger hull, bigger voice—bring back a full haul tonight!"',
      },
    },
    3: {
      optA: {
        label: '[Save the Roots] Join Curator Chen to rescue the Liangzhu Jade Cong first! (All Silver +15%)',
        bonusText: 'Curator Chen smiles through tears: "Just like your grandfather Lin Yuanzhou—dive now!"',
      },
      optB: {
        label: '[Cut His Supply] Pry open Gu Qingyuan’s sunken silver coffers first! (+380 Ag now)',
        bonusText: 'Old Shen slaps the rail: "Starve his smuggling funds—let’s see how he charters a barge out of Huangpu!"',
      },
    },
  };

  if (line.choice) {
    nextRow.classList.add('hidden');
    chBox.classList.remove('hidden');
    chBox.innerHTML = '';
    const chEnAct = isEn && actKey ? CHOICES_EN[actKey] : null;
    for (const key of ['optA', 'optB']) {
      const opt = line.choice[key];
      const optEn = chEnAct ? chEnAct[key] : null;
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'vn-choice-btn';
      b.textContent = optEn ? optEn.label : opt.label;
      b.addEventListener('click', () => {
        storyPath = opt.path;
        if (opt.path === 'guardian') {
          engine.museumMult = +(engine.museumMult + 0.15).toFixed(2);
        } else {
          engine.score += 380;
          $('elScore').textContent = `${engine.score}`;
        }
        audio.playStoryStinger(opt.path);
        chBox.classList.add('hidden');
        nextRow.classList.remove('hidden');
        renderReadingCopy($('vnText'), optEn ? optEn.bonusText : opt.bonusText);
        $('btnNextVN').textContent = t('vnStartDive');
        $('btnNextVN').focus({ preventScroll: true });
      });
      chBox.appendChild(b);
    }
    const firstChoice = chBox.querySelector('button');
    firstChoice.focus({ preventScroll: true });
    firstChoice.scrollIntoView({ block: 'nearest' });
  } else {
    chBox.classList.add('hidden');
    nextRow.classList.remove('hidden');
    $('btnNextVN').textContent = vnState.idx >= vnState.act.lines.length - 1 ? t('vnStartDive') : t('vnNext');
    $('btnNextVN').focus({ preventScroll: true });
  }
}

function closeVN() {
  $('vnOverlay').classList.add('hidden');
  $('cinemaBars')?.classList.remove('active');
  if (engine.timeLeft > 0) {
    resumeDive();
    engine.triggerPlungeEntry?.();
    audio.setStoryAct(engine.waterIdx + 1);
    audio.playPlunge();
    updateMusicBtn();
    const w = WATERS[engine.waterIdx];
    const sh = SCENE_HISTORY[w.id];
    const shEn = getLang() === 'en' ? SCENE_HISTORY_EN[w.id] : null;
    if (engine.day === 2 && engine.cluesFound.has('clue_rope')) {
      const isEn = getLang() === 'en';
      const line = getAct2OpeningLine(true, isEn);
      showLiveCallout(line.speaker, line.text, isEn ? 'Xiūyě · Ridge Approach' : '秀野 · 石脊入口');
    } else if (sh && engine.day !== 1) {
      showLiveCallout(sh.speaker, shEn ? shEn.line : sh.line, shEn ? shEn.tag : sh.tag);
    }
  }
}

let calloutTimer = null;
function showLiveCallout(speakerId, text, histTag = '') {
  const ch = CHARACTERS[speakerId] || CHARACTERS.linchuan;
  const isEn = getLang() === 'en';
  const chEn = isEn ? CHARACTERS_EN[ch.id] : null;
  $('lcAvatar').src = ch.avatar;
  $('lcName').textContent = chEn ? chEn.name : ch.name;
  $('lcName').style.color = ch.color;
  $('lcHistTag').textContent = histTag || (chEn ? chEn.role : ch.role);
  renderReadingCopy($('lcText'), text);
  const box = $('liveCallout');
  box.classList.remove('hidden');
  box.style.animation = 'none';
  void box.offsetWidth;
  box.style.animation = '';
  clearTimeout(calloutTimer);
  const readableLength = Array.isArray(text) ? text.join('').length : String(text || '').length;
  calloutTimer = setTimeout(() => box.classList.add('hidden'), Math.min(9000, Math.max(5200, readableLength * (isEn ? 47 : 113))));
}

$('btnNextVN').addEventListener('click', () => {
  audio.playWoodClick(1.1);
  vnState.idx += 1;
  renderVNLine();
});
$('btnSkipVN').addEventListener('click', () => {
  audio.playWoodClick(0.95);
  closeVN();
});

const canvas = $('gameCanvas');
const audio = new DredgeAudio();

let relicToastTimer = null;
function showRelicToast(relicId) {
  const def = RELICS[relicId];
  if (!def) return;
  const isFirst = !firstDiscoveries.has(relicId);
  firstDiscoveries.add(relicId);
  if (!lastNightBestRelic || def.value >= (RELICS[lastNightBestRelic]?.value || 0)) {
    lastNightBestRelic = relicId;
  }
  const isEn = getLang() === 'en';
  const rName = isEn ? (RELIC_NAMES_EN[relicId] || def.name) : def.name;
  const rEra = isEn ? (RELIC_ERA_EN[relicId] || def.era) : def.era;
  const kEl = document.querySelector('#relicToast .rt-kicker');
  if (kEl) {
    kEl.textContent = isFirst
      ? (isEn ? '✦ FIRST DISCOVERY · SONGJIANG TREASURE ✦' : '✦ 传世首现 · 广富林水下重宝入藏 ✦')
      : (isEn ? '✦ GUANGFULIN RELIC CATALOGED ✦' : '✦ 广富林水下文物入藏 ✦');
  }
  $('rtImg').src = def.image;
  $('rtName').textContent = rName;
  $('rtEra').textContent = isEn ? `${rEra} · Base ${def.value} Ag` : `${def.era} · 基础估价 ${def.value}两`;
  const toastEl = $('relicToast');
  toastEl.classList.remove('hidden');
  toastEl.style.borderColor = isFirst ? 'rgba(255, 224, 130, 0.92)' : '';
  toastEl.style.boxShadow = isFirst ? '0 0 28px rgba(255, 210, 102, 0.42), 0 14px 36px rgba(0,0,0,0.65)' : '';
  clearTimeout(relicToastTimer);
  relicToastTimer = setTimeout(() => toastEl.classList.add('hidden'), isFirst ? 4200 : 3200);
  const rh = RELIC_HISTORY_CALLOUTS[relicId];
  if (isFirst && engine.day === 1 && relicId === 'mirror') {
    const hint = MIRROR_CLUE_CALLOUT;
    showLiveCallout(hint.speaker, isEn ? hint.en : hint.zh, isEn ? 'Mark on the mirror' : '镜背暗记');
    return;
  }
  if (rh) {
    const lineEn = isEn ? RELIC_CALLOUTS_EN[relicId] : null;
    showLiveCallout(rh.speaker, lineEn || rh.line, isEn ? `${rEra} · Heritage` : `${def.era} · 历史实景`);
  }
}

const engine = new ActionEngine(canvas, audio, {
  onHud: syncHud,
  onRelicFound: showRelicToast,
  onClueFound: (clueId) => {
    const c = CASE_CLUES.find((x) => x.id === clueId);
    if (!c) return;
    const isEn = getLang() === 'en';
    const line = clueId === 'clue_rope' ? getAct2OpeningLine(true, isEn) : null;
    showLiveCallout(line?.speaker || c.speaker, line?.text || (isEn ? c.calloutEn : c.callout), isEn ? `Case Evidence (${engine.cluesFound.size}/4)` : `旧案铁证 ${engine.cluesFound.size}/4`);
  },
  onLiveCallout: (sp, txt) => showLiveCallout(sp, txt, getLang() === 'en' ? 'Midnight Alert' : '子时危机'),
  onNightEnd: handleNightEnd,
});

function renderWaterNav() {
  const nav = $('waterNav');
  nav.innerHTML = '';
  const wNames = t('waters');
  WATERS.forEach((w, idx) => {
    const label = document.createElement('span');
    const current = engine.waterIdx === idx;
    label.className = `water-tab${current ? ' active' : ''}`;
    label.textContent = wNames[idx] || w.name;
    if (current) label.setAttribute('aria-current', 'step');
    nav.appendChild(label);
  });
}

function syncHud(info) {
  const isEn = getLang() === 'en';
  const wNames = t('waters');
  $('elDay').textContent = isEn ? `Night ${info.day}/${info.maxDays}` : `第 ${info.day} / ${info.maxDays} 夜`;
  $('elWaterLabel').textContent = wNames[info.waterIdx] || WATERS[info.waterIdx].name;
  $('elTimer').textContent = `${info.timeLeft}s`;
  $('elTimerPill').classList.toggle('urgent', info.timeLeft <= 10);
  $('elScore').textContent = `${info.score}`;
  const goalEl = $('elGoal');
  if (goalEl) {
    goalEl.textContent = info.goalCleared
      ? (isEn ? 'Goal ✓' : '目标达成 ✓')
      : (isEn ? `Goal ${info.nightScore}/${info.targetScore}` : `目标 ${info.nightScore}/${info.targetScore}`);
  }
  const mBtn = $('btnMuseum');
  if (mBtn) mBtn.innerHTML = `${t('museumLbl')} <span id="elMuseum">${info.museumCount}/6</span>`;
  const ff = $('elFeverFill');
  if (ff) ff.style.width = `${Math.round((info.feverRatio || 0) * 100)}%`;

  // 更新双武器按钮状态与左上悬赏条
  const wb = $('btnWeapon');
  if (wb) {
    const isNet = info.weapon === 'net';
    wb.textContent = engine.touchUi
      ? (isEn ? (isNet ? 'Switch to harpoon' : 'Switch to net') : (isNet ? '换鱼叉' : '换撒网'))
      : (isNet ? t('weaponNet') : t('weaponHarpoon'));
    wb.classList.toggle('net-mode', isNet);
    const fire = $('tBtnFire');
    const fireLabel = isEn ? (isNet ? 'Cast net' : 'Harpoon') : (isNet ? '撒网' : '蓄力叉');
    if (fire.getAttribute('aria-label') !== fireLabel) {
      fire.setAttribute('aria-label', fireLabel);
      fire.querySelector('[data-touch-label]').textContent = fireLabel;
    }
  }
  if (info.bounty) {
    $('bountyBar').classList.remove('hidden');
    $('elBountyText').textContent = info.bounty.title;
    $('elBountyProg').textContent = `${info.bounty.progress}/${info.bounty.need}`;
    $('elBountyReward').textContent = isEn ? `+${info.bounty.reward} Ag` : `+${info.bounty.reward}两`;
  }

  // v91 极简去噪：已由主角身下轻透明「幽灵按键引导」接管新手引导，隐藏左上冗余大字条，保持电影视野纯净！
  const tc = $('tutCoach');
  if (tc) tc.classList.add('hidden');

  const cp = $('elComboPill');
  if (info.fever) {
    cp.classList.remove('hidden');
    cp.innerHTML = isEn ? `🔥 GOLDEN FEVER <strong>×${info.combo}</strong>` : `🔥 黄金狂潮 <strong>×${info.combo}</strong>`;
  } else if (info.combo >= 2) {
    cp.classList.remove('hidden');
    cp.innerHTML = isEn ? `Combo <strong>×${info.combo}</strong>` : `连击 <strong>×${info.combo}</strong>`;
  } else {
    cp.classList.add('hidden');
  }

  const sb = $('btnSkill');
  if (sb) {
    if (info.bulletTime) {
      sb.textContent = t('skillActive');
      sb.classList.remove('cd');
    } else if (info.skillCd > 0) {
      sb.textContent = getLang() === 'en' ? `Focus CD (${info.skillCd}s)` : `凝神冷却 (${info.skillCd}s)`;
      sb.classList.add('cd');
    } else {
      sb.textContent = engine.touchUi ? (isEn ? 'Focus' : '凝神慢镜') : t('skillReady');
      sb.classList.remove('cd');
    }
  }
  const jsb = $('btnJadeSonar');
  if (jsb) {
    const cd = Math.ceil(engine.jadeSonarCd || 0);
    if (cd > 0) {
      jsb.textContent = isEn ? `Sonar CD (${cd}s)` : `声呐冷却 (${cd}s)`;
      jsb.classList.add('cd');
    } else {
      jsb.textContent = t('sonarReady');
      jsb.classList.remove('cd');
    }
  }
}

function renderBuildBadges() {
  const box = $('buildBadges');
  box.innerHTML = '';
  for (const c of engine.build.cards) {
    const span = document.createElement('span');
    span.className = 'badge-chip';
    span.textContent = `${c.icon} ${c.name}`;
    box.appendChild(span);
  }
}

const DOCK_SPRITES = 'assets/sprites/';
const ENCOUNTER_ART = {
  antique_box: 'sprite_chest.png',
  scholar_help: 'relic_scroll.png',
  storm_bet: 'sprite_lantern.png',
};
const VIGNETTE_ART = ['relic_wine.png', 'sprite_lantern.png', 'relic_scroll.png'];
const DRAFT_ART = {
  twin_hook: 'logo_emblem.png',
  magnet_reel: 'relic_mirror.png',
  jade_thunder: 'sprite_gong.png',
  turbo_winch: 'sprite_boat.png',
  shanghai_root: 'relic_pottery.png',
  pierce_timber: 'sprite_timber.png',
  fever_master: 'sprite_lucky_carp.png',
  extra_time: 'sprite_lantern.png',
  jade_compass: 'relic_yucong.png',
  dash_surge: 'sprite_diver.png',
};

function dockCardInfo(title, description, art, status = '') {
  return `<div class="dock-card-info">
    ${art ? `<img class="dock-card-thumb" src="${DOCK_SPRITES}${art}" alt="">` : ''}
    <div class="dock-card-copy"><h4>${title}</h4><p>${description}</p>${status}</div>
  </div>`;
}

function renderNightFeast() {
  const bag = engine.nightBag;
  const relicTotal = bag.wine + bag.mirror + bag.pottery + bag.scroll + bag.yucong;
  const isEn = getLang() === 'en';
  $('elBagSummary').textContent = isEn
    ? `Perch ${bag.perch} · King perch ${bag.kingPerch} · Relics ${relicTotal}`
    : `四鳃鲈 ${bag.perch} · 鲈王 ${bag.kingPerch} · 文物 ${relicTotal}`;
  updateDockBalance();

  const recipes = [
    {
      id: 'feast_steamed',
      name: '御膳清蒸四鳃鲈',
      nameEn: 'Steamed Songjiang Perch',
      desc: '用 2 条四鳃鲈摆席，得 520 两。',
      descEn: 'Serve 2 four-gill perch for 520 silver.',
      art: 'sprite_perch.png',
      can: bag.perch >= 2,
      run: () => {
        bag.perch -= 2;
        engine.score += 520;
        firstDiscoveries.add('御膳清蒸四鳃鲈');
        audio.playCoin();
      },
    },
    {
      id: 'feast_drunken',
      name: '醉鲈云间玉露宴',
      nameEn: 'Yunjian Drunken Perch Banquet',
      desc: '用黄金鲈王，或四鳃鲈与米酒摆席，得 920 两。',
      descEn: 'Serve a king perch, or a four-gill perch with rice wine, for 920 silver.',
      art: 'relic_wine.png',
      can: bag.kingPerch >= 1 || (bag.perch >= 1 && bag.wine >= 1),
      run: () => {
        if (bag.kingPerch >= 1) bag.kingPerch -= 1;
        else { bag.perch -= 1; bag.wine -= 1; }
        engine.score += 920;
        firstDiscoveries.add('醉鲈云间玉露宴');
        audio.playSynergy();
      },
    },
    {
      id: 'feast_exhibit',
      name: '玉琮映星·广富林特展',
      nameEn: 'Jade Under Starlight',
      desc: '捐展 1 件沉水文物，永久提升水域收益 +25%。',
      descEn: 'Donate 1 recovered relic to permanently increase catch value by 25%.',
      art: 'relic_yucong.png',
      can: relicTotal >= 1,
      run: () => {
        for (const k of ['wine', 'mirror', 'pottery', 'scroll', 'yucong']) {
          if (bag[k] >= 1) { bag[k] -= 1; break; }
        }
        engine.museumMult = +(engine.museumMult + 0.25).toFixed(2);
        firstDiscoveries.add('玉琮映星·广富林特展');
        audio.playSynergy();
      },
    },
  ];

  const grid = $('feastGrid');
  grid.innerHTML = '';
  for (const r of recipes) {
    const exhibited = r.id === 'feast_exhibit';
    const status = firstDiscoveries.has(r.name)
      ? `<span class="first-disc-tag">${isEn ? 'Recorded' : '已录'}</span>`
      : '';
    const action = exhibited ? (isEn ? 'Donate relic' : '捐展') : (isEn ? 'Serve dish' : '摆席');
    const unavailable = exhibited ? (isEn ? 'No relics to donate' : '无文物可捐') : (isEn ? 'Missing ingredients' : '食材不足');
    const card = document.createElement('div');
    card.className = 'feast-card';
    card.innerHTML = `
      ${dockCardInfo(isEn ? r.nameEn : r.name, isEn ? r.descEn : r.desc, r.art, status)}
      <button class="feast-btn" type="button" ${r.can ? '' : 'disabled'}>${r.can ? action : unavailable}</button>
    `;
    card.querySelector('.feast-btn').addEventListener('click', () => {
      if (!r.can) return;
      r.run();
      $('elScore').textContent = `${engine.score}`;
      renderNightFeast();
      renderShipyard();
      renderMarket();
    });
    grid.appendChild(card);
  }
}

function updateDockBalance() {
  const isEn = getLang() === 'en';
  $('elDraftSub').textContent = isEn
    ? `Tonight +${engine.nightScore} · On hand ${engine.score} Ag`
    : `今夜 +${engine.nightScore} 两 · 可用 ${engine.score} 两`;
}

function renderShipyard() {
  const isEn = getLang() === 'en';
  const grid = $('shipyardGrid');
  grid.innerHTML = '';
  const curBoat = engine.currentBoatDef();
  const curBoatName = isEn ? curBoat.nameEn : curBoat.name;
  $('lblShipyardBoats').textContent = isEn ? 'Vessels & Salvage Gear' : '船只与捕捞装备';
  $('lblShipyardMarket').textContent = isEn ? 'Cangcheng Market' : '仓城行市';
  $('elShopSilver').textContent = isEn
    ? `Available Silver: ${engine.score} Ag (Vessel: ${curBoatName})`
    : `可用纹银：${engine.score} 两（当前船只：${curBoat.name}）`;

  // 1. 下一艘可升级的新船
  const nextBoat = BOATS.find((b) => b.cost > 0 && b.id !== engine.boatId && !(engine.boatId === 'blue_sail' && b.id === 'bronze_barge'));
  if (nextBoat) {
    const canBuy = engine.score >= nextBoat.cost;
    const bName = isEn ? nextBoat.nameEn : nextBoat.name;
    const bDesc = isEn ? nextBoat.descEn : nextBoat.desc;
    const c = document.createElement('div');
    c.className = 'feast-card';
    c.innerHTML = `
      ${dockCardInfo(bName, bDesc, 'sprite_boat.png')}
      <button class="feast-btn" type="button" ${canBuy ? '' : 'disabled'}>${canBuy ? (isEn ? `Buy Vessel (${nextBoat.cost} Ag)` : `购买新船（${nextBoat.cost} 两）`) : (isEn ? `Need ${nextBoat.cost} Ag` : `需 ${nextBoat.cost} 两纹银`)}</button>
    `;
    c.querySelector('button').addEventListener('click', () => {
      if (engine.score < nextBoat.cost) return;
      engine.score -= nextBoat.cost;
      engine.boatId = nextBoat.id;
      audio.playSynergy();
      $('elScore').textContent = `${engine.score}`;
      renderNightFeast();
      renderShipyard();
      renderMarket();
    });
    grid.appendChild(c);
  }

  // 2. 尚未购置的捕捞神兵工具（最多展示 2 项保持 3 列清爽！）
  const availTools = TOOLS.filter((t) => !engine.ownedTools.has(t.id)).slice(0, nextBoat ? 2 : 3);
  for (const tool of availTools) {
    const canBuy = engine.score >= tool.cost;
    const tName = isEn ? tool.nameEn : tool.name;
    const tDesc = isEn ? tool.descEn : tool.desc;
    const c = document.createElement('div');
    c.className = 'feast-card';
    c.innerHTML = `
      ${dockCardInfo(tName, tDesc, tool.id === 'jade_compass' ? 'relic_yucong.png' : '')}
      <button class="feast-btn" type="button" ${canBuy ? '' : 'disabled'}>${canBuy ? (isEn ? `Buy Gear (${tool.cost} Ag)` : `购置工具（${tool.cost} 两）`) : (isEn ? `Need ${tool.cost} Ag` : `需 ${tool.cost} 两纹银`)}</button>
    `;
    c.querySelector('button').addEventListener('click', () => {
      if (engine.score < tool.cost) return;
      engine.score -= tool.cost;
      engine.ownedTools.add(tool.id);
      tool.apply(engine.build);
      audio.playSynergy();
      $('elScore').textContent = `${engine.score}`;
      renderNightFeast();
      renderShipyard();
      renderMarket();
    });
    grid.appendChild(c);
  }
}

function renderPierDilemma() {
  const ev = PIER_EVENTS[(engine.day - 1) % PIER_EVENTS.length];
  const isEn = getLang() === 'en';
  const box = $('dilemmaBox');
  box.classList.remove('hidden');
  $('dilemmaObject').src = DOCK_SPRITES + ENCOUNTER_ART[ev.id];
  $('dlTitle').textContent = isEn ? ev.titleEn : ev.title;
  renderReadingCopy($('dlDesc'), isEn ? ev.descEn : ev.desc);
  const acts = $('dlActions');
  const res = $('dlResult');
  acts.innerHTML = '';
  res.classList.add('hidden');

  const resolve = (opt) => {
    if (opt.cost > 0 && engine.score < opt.cost) return;
    engine.score -= opt.cost;
    let msg = '';
    if (opt.kind === 'gamble_box') {
      if (Math.random() < 0.65) {
        engine.score += 920;
        engine.museum.add('yucong');
        audio.playSynergy();
        msg = isEn ? 'The box holds a Liangzhu jade cong. Catalogue it and gain 600 silver after the cost.' : '匣中是良渚神徽玉琮。玉琮入藏，扣除开匣费后净得 600 两。';
      } else {
        audio.playMiss();
        msg = isEn ? 'The box holds only pottery shards. You lose the 320 silver you paid.' : '匣中只有几片碎陶。开匣花去 320 两。';
      }
    } else if (opt.kind === 'scholar_buff') {
      engine.museumMult = +(engine.museumMult + 0.2).toFixed(2);
      audio.playSynergy();
      msg = isEn ? `The scholar shares a lead on Dong Qichang’s paintings. Catch value is now ×${engine.museumMult.toFixed(2)}.`
        : `书生赠你一张董其昌藏画图。渔获估价永久提升至 ×${engine.museumMult.toFixed(2)}。`;
    } else if (opt.kind === 'storm_lamp') {
      engine.build.extraTime += 10;
      engine.build.extraKingFish += 1;
      audio.playSynergy();
      msg = isEn ? 'Night lamp fitted. You gain 10 seconds and one additional king perch next night.' : '夜航灯已装好。下一夜航时 +10 秒，另有一条黄金鲈王。';
    } else {
      engine.score += 120;
      audio.playCoin();
      msg = isEn ? 'You take 120 silver for the journey.' : '你收下 120 两，留作盘缠。';
    }
    $('elScore').textContent = `${engine.score}`;
    const evBadge = $('hsEventBadge');
    if (evBadge) evBadge.textContent = isEn ? 'Encounter resolved' : '奇遇已结';
    acts.innerHTML = '';
    renderReadingCopy(res, msg);
    res.classList.remove('hidden');
    res.focus();
    renderNightFeast();
    renderShipyard();
  };

  for (const opt of [ev.optA, ev.optB]) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'feast-btn';
    b.textContent = isEn ? opt.labelEn : opt.label;
    b.disabled = opt.cost > 0 && engine.score < opt.cost;
    b.addEventListener('click', () => resolve(opt));
    acts.appendChild(b);
  }
}

function rollMarketPrices() {
  const isEn = getLang() === 'en';
  const GOOD_EN = { cloth: 'Songjiang Indigo Cloth', ricewine: '10-Yr Huadiao Wine', paper: 'Yunjian Xuan Paper' };
  let hotName = '';
  for (const g of TRADE_GOODS) {
    const mult = 0.72 + Math.random() * 0.72; // 0.72x ~ 1.44x 波动
    g.price = Math.round((g.base * mult) / 10) * 10;
    g.trend = g.price >= g.base * 1.15 ? 1 : g.price <= g.base * 0.88 ? -1 : 0;
    if (g.trend === 1) hotName = isEn ? (GOOD_EN[g.id] || g.name) : g.name;
  }
  $('elMarketHint').textContent = hotName
    ? (isEn ? `${hotName} is trading high tonight` : `今夜「${hotName}」涨价`)
    : (isEn ? 'Compare tonight’s offers with the base prices' : '可对照基准价买卖');
}

function renderMarket() {
  const isEn = getLang() === 'en';
  const GOOD_EN = { cloth: 'Songjiang Indigo Cloth', ricewine: '10-Yr Huadiao Wine', paper: 'Yunjian Xuan Paper' };
  const grid = $('marketGrid');
  grid.innerHTML = '';
  for (const g of TRADE_GOODS) {
    const gName = isEn ? (GOOD_EN[g.id] || g.name) : g.name;
    const tag =
      g.trend === 1
        ? `<span class="market-price-up">${isEn ? '↑ High' : '↑ 涨价'}</span>`
        : g.trend === -1
          ? `<span class="market-price-down">${isEn ? '↓ Low' : '↓ 跌价'}</span>`
          : `<span>${isEn ? '— Steady' : '— 平稳'}</span>`;
    const c = document.createElement('div');
    c.className = 'feast-card';
    c.innerHTML = `
      ${dockCardInfo(gName,
        isEn ? `Base ${g.base} Ag · Owned <strong>${g.qty}</strong>` : `基准 ${g.base} 两 · 持有 <strong>${g.qty}</strong> 件`,
        g.id === 'ricewine' ? 'relic_wine.png' : '',
        `<p class="dock-market-price"><strong>${g.price}${isEn ? ' Ag' : ' 两'}</strong> ${tag}</p>`)}
      <div class="trade-row">
        <button class="feast-btn btn-buy" type="button" ${engine.score < g.price ? 'disabled' : ''}>${isEn ? 'Buy' : '买入'}</button>
        <button class="feast-btn btn-sell" type="button" ${g.qty <= 0 ? 'disabled' : ''}>${isEn ? 'Sell' : '卖出'}</button>
      </div>
    `;
    c.querySelector('.btn-buy').addEventListener('click', () => {
      if (engine.score < g.price) return;
      engine.score -= g.price;
      g.qty += 1;
      marketTrades += 1;
      audio.playWoodClick(1.2);
      $('elScore').textContent = `${engine.score}`;
      renderMarket();
      renderShipyard();
      updateDockBalance();
    });
    c.querySelector('.btn-sell').addEventListener('click', () => {
      if (g.qty <= 0) return;
      g.qty -= 1;
      engine.score += g.price;
      marketTrades += 1;
      audio.playCoin();
      $('elScore').textContent = `${engine.score}`;
      renderMarket();
      renderShipyard();
      updateDockBalance();
    });
    grid.appendChild(c);
  }
}

const HOTSPOT_META = {
  life: {
    avatar: 'assets/char_shenbo.jpg',
    speaker: 'shenbo',
    title: '仓城烟火 · 夜泊生活小景',
    titleEn: 'Cangcheng Hearth · Midnight Vignette',
    quote: '',
    quoteEn: '',
  },
  feast: {
    avatar: 'assets/char_suwanqing.jpg',
    speaker: 'suwanqing',
    title: '苏晚晴 · 秀野夜宴',
    titleEn: 'Su Wanqing · Xiuye Night Banquet',
    quote: '鲜鲈入席，古物入展。',
    quoteEn: 'Fresh perch for the table, relics for the exhibition.',
  },
  event: {
    avatar: 'assets/char_guqingyuan.jpg',
    speaker: 'guqingyuan',
    title: '大仓桥洞 · 密信奇遇',
    titleEn: 'Bridge Arch · Midnight Encounter',
    quote: '',
    quoteEn: '',
  },
  shipyard: {
    avatar: 'assets/char_shenbo.jpg',
    speaker: 'shenbo',
    title: '沈伯 · 仓城船坊与行市',
    titleEn: 'Old Shen · Shipyard & Specialty Market',
    quote: '',
    quoteEn: '',
  },
  draft: {
    avatar: 'assets/char_linchuan.jpg',
    speaker: 'linchuan',
    title: '选秘宝启航',
    titleEn: 'Choose a Relic & Sail',
    quote: '选定一件秘宝，便启程驶向下一片水域。',
    quoteEn: 'Choose one relic before sailing to the next water.',
  },
};

let dockOpener = null;
function openDockHotspot(name, opener) {
  const meta = HOTSPOT_META[name];
  if (!meta) return;
  const isEn = getLang() === 'en';
  stopBoatSongTimers();
  audio.playWoodClick(0.95);
  if (name === 'shipyard') {
    renderMarket();
    renderShipyard();
  }
  $('ddAvatar').src = meta.avatar;
  $('ddTitle').textContent = isEn && meta.titleEn ? meta.titleEn : meta.title;
  renderReadingCopy($('ddQuote'), isEn ? meta.quoteEn : meta.quote);
  $('ddQuote').classList.toggle('hidden', !(isEn ? meta.quoteEn : meta.quote));
  $('paneLife').classList.toggle('hidden', name !== 'life');
  $('paneFeast').classList.toggle('hidden', name !== 'feast');
  $('paneEvent').classList.toggle('hidden', name !== 'event');
  $('paneShipyard').classList.toggle('hidden', name !== 'shipyard');
  $('paneDraft').classList.toggle('hidden', name !== 'draft');
  const drawer = $('dockDrawer');
  drawer.dataset.dockPane = name;
  drawer.classList.remove('hidden');
  dockOpener = opener;
  $('dockDrawerBody').scrollTop = 0;
  $('btnCloseDrawer').focus({ preventScroll: true });
}

// 唱响《云间夜泊船歌》并在大仓桥月色水面上同步飘出四句诗意唱词！
const boatSongLyric = $('boatSongLyric');
const boatSongHome = boatSongLyric.previousElementSibling;
let boatSongTimers = [];
let boatSongRequest = 0;
function stopBoatSongTimers() {
  boatSongRequest += 1;
  audio.stopBoatSong();
  boatSongTimers.forEach((tm) => clearTimeout(tm));
  boatSongTimers = [];
  boatSongLyric.classList.add('hidden');
  boatSongLyric.textContent = '';
  boatSongHome.after(boatSongLyric);
  $('btnBoatSong').textContent = t('boatSongBtn');
}
async function playBoatSongWithLyrics(inNightTalk = false) {
  stopBoatSongTimers();
  if ($('draftOverlay').classList.contains('hidden')) return;
  if (inNightTalk) $('lifeResult').after(boatSongLyric);
  const request = boatSongRequest;
  const btn = $('btnBoatSong');
  btn.textContent = getLang() === 'en' ? 'Loading song…' : '船歌载入中…';
  const started = await audio.playBoatSong();
  if (request !== boatSongRequest) return;
  if (!started) {
    btn.textContent = getLang() === 'en' ? 'Song unavailable · Retry' : '船歌暂不可用 · 重试';
    if (boatSongLyric.parentElement === $('lifeResult').parentElement) {
      boatSongLyric.textContent = getLang() === 'en' ? 'Return to the pier to retry the song.' : '返回码头后可重试船歌。';
      boatSongLyric.classList.remove('hidden');
    }
    return;
  }
  btn.textContent = t('boatSongPlaying');
  const lyrics = t('boatLyrics');
  BOAT_SONG_LYRICS.forEach((item, idx) => {
    boatSongTimers.push(
      setTimeout(() => {
        boatSongLyric.textContent = lyrics[idx] || item.text;
        boatSongLyric.classList.remove('hidden', 'lyric-pop');
        void boatSongLyric.offsetWidth;
        boatSongLyric.classList.add('lyric-pop');
        if (idx === 0 && document.activeElement === $('lifeResult')) {
          boatSongLyric.scrollIntoView({ block: 'nearest' });
        }
      }, item.ms)
    );
  });
  boatSongTimers.push(
    setTimeout(() => {
      boatSongLyric.classList.add('hidden');
      btn.textContent = t('boatSongReplay');
    }, 27600)
  );
}

$('btnBoatSong').addEventListener('click', () => playBoatSongWithLyrics());

function renderLifeVignette() {
  const vignetteIndex = (engine.day - 1) % LIFE_VIGNETTES.length;
  const v = LIFE_VIGNETTES[vignetteIndex];
  if (!v) return;
  const isEn = getLang() === 'en';
  HOTSPOT_META.life.avatar = v.avatar;
  HOTSPOT_META.life.speaker = v.speaker;
  HOTSPOT_META.life.title = v.title;
  HOTSPOT_META.life.titleEn = v.titleEn;
  $('lifeObject').src = DOCK_SPRITES + VIGNETTE_ART[vignetteIndex];
  $('lifeReaction').classList.add('hidden');
  renderReadingCopy($('lifeDesc'), isEn ? v.descEn : v.desc);
  const acts = $('lifeActions');
  const res = $('lifeResult');
  acts.innerHTML = '';
  res.classList.add('hidden');
  const badge = $('hsLifeBadge');
  if (badge) badge.textContent = isEn ? 'By the brazier' : '炭炉酒暖';

  const pick = (opt) => {
    if (opt.kind === 'o2_buff') {
      engine.bonusO2 += 18;
      engine.diver.maxO2 += 18;
    } else if (opt.kind === 'silver_clue') {
      engine.score += 260;
      $('elScore').textContent = `${engine.score}`;
    } else if (opt.kind === 'speed_buff') {
      engine.build.fireSpeed = Math.round(engine.build.fireSpeed * 1.15);
      engine.build.reelSpeed = Math.round(engine.build.reelSpeed * 1.15);
    } else if (opt.kind === 'sing_boost') {
      engine.museumMult = +(engine.museumMult + 0.15).toFixed(2);
      playBoatSongWithLyrics(true);
    } else if (opt.kind === 'finale_power') {
      engine.museumMult = +(engine.museumMult + 0.2).toFixed(2);
      engine.build.feverThreshold = Math.max(2, engine.build.feverThreshold - 1);
    } else if (opt.kind === 'finale_time') {
      engine.build.extraTime += 12;
    }
    if (opt.kind !== 'sing_boost') audio.playSynergy();
    acts.innerHTML = '';
    renderReadingCopy(res, isEn ? opt.resultEn : opt.result);
    res.classList.remove('hidden');
    res.focus();
    if (badge) badge.textContent = isEn ? 'Story visited' : '已听夜话';
    updateDockBalance();
    renderShipyard();
  };

  for (const opt of [v.optA, v.optB]) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'feast-btn';
    b.textContent = isEn ? opt.labelEn : opt.label;
    b.addEventListener('click', () => pick(opt));
    acts.appendChild(b);
  }
}

function closeDockDrawer() {
  audio.playWoodClick(0.95);
  if (boatSongLyric.parentElement === $('lifeResult').parentElement) boatSongHome.after(boatSongLyric);
  $('dockDrawer').classList.add('hidden');
  dockOpener?.focus({ preventScroll: true });
  dockOpener = null;
}

document.querySelectorAll('[data-hotspot]').forEach((b) => {
  b.addEventListener('click', () => openDockHotspot(b.dataset.hotspot, b));
});
$('btnCloseDrawer').addEventListener('click', closeDockDrawer);

function handleNightEnd(settlement) {
  clearDiveInput();
  setDiveControlsEnabled(false);
  clearTimeout(calloutTimer);
  $('liveCallout').classList.add('hidden');
  $('relicToast').classList.add('hidden');
  if (engine.day >= engine.maxDays) {
    for (const g of TRADE_GOODS) {
      if (g.qty > 0) { engine.score += g.qty * g.price; g.qty = 0; }
    }
    showFinale();
    return;
  }
  audio.setMode('dock');
  audio.playCoin();
  updateMusicBtn();
  const isEn = getLang() === 'en';
  const nextWaterIdx = engine.day % WATERS.length;
  const nextWater = WATERS[nextWaterIdx];
  const nextWaterName = isEn ? (t('waters')[nextWaterIdx] || nextWater.name) : nextWater.name;
  const bestDef = lastNightBestRelic ? RELICS[lastNightBestRelic] : null;
  const bestName = bestDef ? (isEn ? (RELIC_NAMES_EN[lastNightBestRelic] || bestDef.name) : bestDef.name) : '';
  const trail = [isEn ? `Relics ${engine.museum.size}/6 · Clues ${engine.cluesFound.size}/4`
    : `馆藏 ${engine.museum.size}/6 · 铁证 ${engine.cluesFound.size}/4`];
  if (settlement?.lost > 0 || settlement?.evidenceLost) {
    trail.push(isEn ? `Rescue haul ${settlement.payout} Ag${settlement.evidenceLost ? ' · Lifeline lost' : ''}`
      : `抢救入账 ${settlement.payout} 两${settlement.evidenceLost ? ' · 断索留在水下' : ''}`);
  } else if (engine.day === 1 && engine.cluesFound.has('clue_rope')) {
    trail.push(isEn ? 'Next · Xiuye Ridge' : '下一站 · 秀野石脊');
  } else {
    trail.push(isEn ? `Next · ${nextWaterName}` : `下一站 · ${nextWaterName}`);
  }
  $('elDraftKicker').textContent = isEn ? `Night ${engine.day} · Docked` : `第 ${engine.day} 夜归航`;
  renderReadingCopy($('dockTrail'), trail);
  const evBadge = $('hsEventBadge');
  if (evBadge) evBadge.textContent = isEn ? 'New Encounter !' : '今夜有新奇遇 !';
  rollMarketPrices();
  renderLifeVignette();
  if (bestDef) {
    const reaction = $('lifeReaction');
    renderReadingCopy(reaction, isEn ? `Shen meets you on the steps. “You found ${bestName} down there.”`
      : `沈伯提灯迎上石阶：“你带回了${bestName}。”`);
    reaction.classList.remove('hidden');
    lastNightBestRelic = null;
  }
  renderPierDilemma();
  renderNightFeast();
  renderMarket();
  renderShipyard();
  $('dockDrawer').classList.add('hidden');
  stopBoatSongTimers();

  const permanent = [
    engine.build.twinHook && 'twin_hook',
    engine.build.thunderEvery > 0 && 'jade_thunder',
    engine.build.smashTimber && 'pierce_timber',
  ];
  const pool = ROGUE_CARDS.filter((card) => !permanent.includes(card.id));
  const grid = $('draftCards');
  grid.innerHTML = '';

  for (let pick = 0; pick < 3 && pool.length > 0; pick += 1) {
    const [card] = pool.splice(Math.floor(Math.random() * pool.length), 1);
    const el = document.createElement('button');
    el.type = 'button';
    el.className = 'rogue-card tarot-card';
    el.innerHTML = `
      <span>
        <img class="dock-relic-preview" src="${DOCK_SPRITES}${DRAFT_ART[card.id]}" alt="">
        <span class="rc-top"><span class="rc-tag">${isEn ? card.tagEn || card.tag : card.tag}</span></span>
        <strong class="rc-name">${isEn ? card.nameEn || card.name : card.name}</strong>
        <span class="rc-description">${isEn ? card.descEn || card.desc : card.desc}</span>
      </span>
      <span class="rc-pick">${isEn ? 'Equip & sail →' : '装备并启航 →'}</span>
    `;
    el.addEventListener('click', () => {
      stopBoatSongTimers();
      card.apply(engine.build);
      engine.build.cards.push(card);
      renderBuildBadges();
      audio.playSynergy();
      $('dockDrawer').classList.add('hidden');
      dockOpener = null;
      $('draftOverlay').classList.add('hidden');
      engine.day += 1;
      engine.startNight((engine.day - 1) % WATERS.length);
      renderWaterNav();
      playActCutscene(engine.day);
    });
    grid.appendChild(el);
  }
  $('draftOverlay').classList.remove('hidden');
}

let divePanelOpener = null;
let pausedByTabHide = false;

function setDiveControlsEnabled(enabled) {
  for (const id of ['hudTop', 'hudBottom', 'touchControls']) $(id).inert = !enabled;
}

function resumeDive() {
  if (engine.timeLeft <= 0) return;
  pausedByTabHide = document.hidden;
  engine.running = !document.hidden;
  setDiveControlsEnabled(true);
}

function openDivePanel(id, closeId, opener) {
  clearDiveInput();
  engine.running = false;
  setDiveControlsEnabled(false);
  divePanelOpener = opener;
  const panel = $(id);
  panel.classList.remove('hidden');
  panel.firstElementChild.scrollTop = 0;
  $(closeId).focus({ preventScroll: true });
}

function closeDivePanel(id) {
  const panel = $(id);
  if (panel.classList.contains('hidden')) return;
  panel.classList.add('hidden');
  const opener = divePanelOpener;
  divePanelOpener = null;
  resumeDive();
  opener?.focus({ preventScroll: true });
}

function openJournal() {
  if (!engine.running) return;
  const isEn = getLang() === 'en';
  $('jnKicker').textContent = isEn ? '✦ SONGJIANG CHRONICLE · QUESTS & BONDS ✦' : '✦ 云间沉光手札 · 主线任务与人物关系 ✦';
  $('jnTitle').textContent = isEn ? 'Main Investigation & Character Relationships' : '松江旧案 · 剧情脉络与人物图谱';
  $('jnQuestHead').textContent = isEn ? '🧭 Main Story Quests' : '🧭 主线调查任务';
  $('jnBondHead').textContent = isEn ? '🕸 Character Relationships (6)' : '🕸 六大松江人物关系';
  $('btnCloseJournal').textContent = isEn ? 'Resume Dive ✕' : '返回水下 ✕';

  const quests = isEn
    ? [
        { day: 1, title: 'Act I · Survey Dacang Bridge', desc: 'Look for the mark on the bronze mirror, then bring the lifeline to Shen to chart a route through Xiuye.' },
        { day: 2, title: 'Act II · Truth of Xiuye Rapids', desc: 'Investigate the severed lifeline from 12 years ago & choose your path.' },
        { day: 3, title: 'Act III · Expose Smuggling in Guangfulin', desc: 'Join Curator Chen to thwart Gu Qingyuan’s forged export permits.' },
        { day: 4, title: 'Act IV · Final Intercept at Sheshan', desc: 'Stop the smuggling barge beneath Fangta Pagoda & reclaim the relics.' },
      ]
    : [
        { day: 1, title: '第一幕 · 勘察大仓桥', desc: '看清唐代铜镜背后的暗记，把断索带回船交给沈伯，就能从石脊进入秀野深潭。' },
        { day: 2, title: '第二幕 · 查明秀野断缆真相', desc: '揭开十二年前暴雨夜救生缆被割断的旧案，抉择护宝或商道。' },
        { day: 3, title: '第三幕 · 广富林反目护宝', desc: '携手陈老馆长当面戳穿顾清远伪造海外借展批文的走私阴谋。' },
        { day: 4, title: '第四幕 · 佘山方塔终局截船', desc: '在北宋方塔与西佘山天文台水域拦下走私暗船，守护四千年文脉。' },
      ];
  const qBox = $('journalQuests');
  qBox.innerHTML = '';
  for (const q of quests) {
    const missedLifeline = q.day === 1 && engine.day > 1 && !engine.cluesFound.has('clue_rope');
    const cls = missedLifeline ? '' : engine.day > q.day ? 'done' : engine.day === q.day ? 'active' : '';
    const tag = missedLifeline ? (isEn ? ' · Lifeline unrecovered' : ' · 断索未交回')
      : engine.day > q.day ? (isEn ? ' ✓ Done' : ' ✓ 已完成') : engine.day === q.day ? (isEn ? ' · Active' : ' · 进行中') : (isEn ? ' · Locked' : ' · 待解锁');
    const div = document.createElement('div');
    div.className = `quest-item ${cls}`;
    div.innerHTML = `<strong>${q.title}<span style="opacity:.75;font-weight:500">${tag}</span></strong><p>${q.desc}</p>`;
    qBox.appendChild(div);
  }
  // v89 在手札主线栏下方追加「🔍 十二年旧案水下证物档案 (0/4)」
  const clueHead = document.createElement('h3');
  clueHead.style.marginTop = '14px';
  clueHead.textContent = isEn
    ? `🔍 Case Evidence Dossier (${engine.cluesFound.size}/4)`
    : `🔍 十二年旧案水下证物档案 (${engine.cluesFound.size}/4)`;
  qBox.appendChild(clueHead);
  for (const c of CASE_CLUES) {
    const got = engine.cluesFound.has(c.id);
    const div = document.createElement('div');
    div.className = `quest-item ${got ? 'done' : ''}`;
    div.innerHTML = `<strong>${got ? '✓ ' : '🔒 '}${isEn ? c.nameEn : c.name}<span style="opacity:.72;font-weight:500"> · ${c.tag}</span></strong><p>${got ? c.dossier : (isEn ? 'Hidden deep underwater — press F (Jade Sonar) to locate!' : '沉睡于对应水域深处，按 F 键开启青玉声呐即可定位打捞！')}</p>`;
    qBox.appendChild(div);
  }

  const betrayed = engine.day >= 3;
  const bonds = [
    { id: 'linchuan', relZh: '主角 · 林远舟之孙', relEn: 'Protagonist · Grandson of Lin Yuanzhou', stZh: '提灯寻真', stEn: 'Lantern Seeker', hostile: false },
    { id: 'shenbo', relZh: '祖父挚友 · 守船老舵', relEn: 'Grandfather’s Friend · Mentor', stZh: '生死信赖', stEn: 'Trusted Mentor', hostile: false },
    { id: 'suwanqing', relZh: '仓城酒楼掌柜 · 情报盟友', relEn: 'Cangcheng Innkeeper · Trade Ally', stZh: '暗线盟友', stEn: 'Close Ally', hostile: false },
    { id: 'axiupo', relZh: '非遗老绣娘 · 遗物保管人', relEn: 'Indigo Master · Keepsake Guardian', stZh: '乡邻温情', stEn: 'Warm Guardian', hostile: false },
    { id: 'chenlao', relZh: '1958 考古老领队 · 护宝泰斗', relEn: '1958 Lead Archaeologist · Mentor', stZh: '护脉同道', stEn: 'Heritage Ally', hostile: false },
    {
      id: 'guqingyuan',
      relZh: betrayed ? '走私幕后黑手 · 十二年断缆真凶' : '广富林古玩考据学者（行踪可疑）',
      relEn: betrayed ? 'Smuggling Mastermind · True Culprit' : 'Antiquities Scholar (Suspicious)',
      stZh: betrayed ? '彻底反目' : '身份成谜',
      stEn: betrayed ? 'Hostile Rival' : 'Mysterious',
      hostile: betrayed,
    },
  ];
  const bBox = $('journalBonds');
  bBox.innerHTML = '';
  for (const b of bonds) {
    const ch = CHARACTERS[b.id];
    const chEn = CHARACTERS_EN[b.id];
    const card = document.createElement('div');
    card.className = 'bond-card';
    card.innerHTML = `
      <img src="${ch.avatar}" alt="${ch.name}" />
      <div>
        <strong>${isEn && chEn ? chEn.name : ch.name}</strong>
        <span class="bond-rel">${isEn ? b.relEn : b.relZh}</span>
        <span class="bond-status ${b.hostile ? 'hostile' : ''}">${isEn ? b.stEn : b.stZh}</span>
      </div>
    `;
    bBox.appendChild(card);
  }
  openDivePanel('journalOverlay', 'btnCloseJournal', $('btnJournal'));
}

function openMuseum() {
  if (!engine.running) return;
  const isEn = getLang() === 'en';
  const mk = document.querySelector('#museumOverlay .kicker');
  const mh = document.querySelector('#museumOverlay h2');
  const mb = $('btnCloseMuseum');
  if (mk) {
    mk.textContent = isEn
      ? `✦ GUANGFULIN UNDERWATER MUSEUM · ${engine.museum.size}/6 CATALOGED · VALUE ×${engine.museumMult.toFixed(2)} ✦`
      : `✦ 广富林水下博物馆 · 馆藏进度 ${engine.museum.size}/6 · 全水域估价加成 ×${engine.museumMult.toFixed(2)} ✦`;
  }
  if (mh) mh.textContent = isEn ? 'Six Heritage Relics of Songjiang' : '松江六大传世名物 · 考古鉴宝录';
  if (mb) mb.textContent = isEn ? 'Resume Dive' : '继续捕捞';
  const PROVENANCE = {
    wine: { zh: '明嘉靖水次西仓漕运封坛佳酿，温饮佐四鳃鲈为仓城绝味。', en: 'Ming-era aged rice wine sealed along Dacang Bridge grain wharves.' },
    perch: { zh: '《松江府志》载唯秀野桥下最佳，清乾隆南巡亲赞“江南第一名鱼”。', en: 'Praised by Emperor Qianlong; iconic four-gilled perch of Xiuye Bridge.' },
    mirror: { zh: '唐天宝十年置华亭县（松江古称），镜背铭文暗藏祖父沉船记号。', en: 'Tang-dynasty Huating bronze mirror bearing grandfather’s submerged mark.' },
    pottery: { zh: '1958 年广富林考古出土四千年黑陶文化层，黑如漆、薄如纸。', en: '4,000-year Neolithic black pottery excavated at Guangfulin since 1958.' },
    scroll: { zh: '明末松江画派宗师董其昌真迹，笔墨尽显云间九峰三泖山水意韵。', en: 'Masterwork of Ming painter Dong Qichang depicting Songjiang’s Nine Peaks.' },
    yucong: { zh: '距今四千余年良渚神徽玉琮，内圆外方，乃上海之根镇馆重宝。', en: '4,000-year Liangzhu jade cong—the crown jewel of Shanghai’s ancient root.' },
  };
  const grid = $('museumGrid');
  grid.innerHTML = '';
  for (const def of Object.values(RELICS)) {
    const owned = engine.museum.has(def.id);
    const rName = isEn ? (RELIC_NAMES_EN[def.id] || def.name) : def.name;
    const rEra = isEn ? (RELIC_ERA_EN[def.id] || def.era) : def.era;
    const note = PROVENANCE[def.id]?.[isEn ? 'en' : 'zh'] || '';
    const card = document.createElement('div');
    card.className = `mus-card ${owned ? '' : 'locked'}`;
    card.innerHTML = `
      <img src="${def.image}" alt="${rName}" />
      <h4>${owned ? rName : '???'}</h4>
      <p>${owned ? (isEn ? `${rEra} · Base ${def.value} Ag` : `${def.era} · 基础 ${def.value}两`) : (isEn ? 'Dive deep into Songjiang waters to discover' : '潜入松江深水打捞解锁')}</p>
      ${owned && note ? `<p style="margin-top:4px;font-size:11px;opacity:.82;line-height:1.45">${note}</p>` : ''}
    `;
    grid.appendChild(card);
  }
  openDivePanel('museumOverlay', 'btnCloseMuseum', $('btnMuseum'));
}

function showFinale() {
  audio.setMode('finale');
  const isEn = getLang() === 'en';
  const s = engine.score;
  const ending = resolveTrueEnding({
    score: s,
    museumCount: engine.museum.size,
    bossKills: engine.bossKills,
    boatId: engine.boatId,
    storyPath,
    boatName: boatCustomName,
    cluesCount: engine.cluesFound.size,
    isEn,
  });
  $('elFinBoatTag').textContent = `✦ ${ending.code} · 「${boatCustomName}」 ✦`;
  $('elRank').textContent = ending.title;
  renderReadingCopy($('elFinPoem'), ending.poem);
  renderReadingCopy($('elFinEpilogue'), ending.epilogue);
  $('elFinScore').textContent = isEn ? `${s} Ag` : `${s} 两`;
  $('elFinMuseum').textContent = `${engine.museum.size} / 6`;
  $('elFinCombo').textContent = isEn
    ? `×${engine.maxCombo} · Clues ${engine.cluesFound.size}/4`
    : `×${engine.maxCombo} · 铁证 ${engine.cluesFound.size}/4`;
  const finSpans = document.querySelectorAll('#finaleOverlay .finale-stats span');
  if (finSpans.length >= 3) {
    finSpans[0].textContent = isEn ? 'Total Silver' : '总计纹银';
    finSpans[1].textContent = isEn ? 'Guangfulin Relics' : '广富林馆藏';
    finSpans[2].textContent = isEn ? 'Max Combo / Clues' : '最高连击 / 旧案铁证';
  }
  if ($('btnCopyShare')) $('btnCopyShare').textContent = isEn ? '📋 Copy Share Card' : '📋 复制战绩晒单';

  // 颁发松江传奇成就勋章（中英双语）
  const badges = [];
  if (engine.boatId === 'blue_sail') badges.push(isEn ? '◈ Indigo Flagship Captain' : '◈ 蓝印楼船船主');
  if (engine.museum.size >= 4) badges.push(isEn ? '◈ Guangfulin Curator' : '◈ 广富林镇馆宗师');
  if (engine.bossKills >= 1) badges.push(isEn ? `◈ Perch King Slayer ×${engine.bossKills}` : `◈ 巨鲈王屠龙手 ×${engine.bossKills}`);
  if (engine.cluesFound.size >= 3) badges.push(isEn ? `◈ Master Detective ${engine.cluesFound.size}/4` : `◈ 云间大侦探 · 铁证 ${engine.cluesFound.size}/4`);
  if (marketTrades >= 2) badges.push(isEn ? '◈ Cangcheng Trade Tycoon' : '◈ 仓城行市商圣');
  if (firstDiscoveries.size >= 2) badges.push(isEn ? `◈ First Discoveries ×${firstDiscoveries.size}` : `◈ 奇珍首次发现 ×${firstDiscoveries.size}`);
  if (engine.maxCombo >= 5) badges.push(isEn ? '◈ Golden Fever Master' : '◈ 黄金狂潮大师');
  if (badges.length === 0) badges.push(isEn ? '◈ Songjiang Night Explorer' : '◈ 云间夜航初探');
  $('finaleBadges').innerHTML = badges.map((b) => `<span class="ach-badge">${b}</span>`).join('');

  // v92 本地荣誉殿堂持久化（记录历史最高纹银、最佳结局与通关次数，二周目主界面优雅展示）
  try {
    const prev = JSON.parse(localStorage.getItem('guangfulin_records_v1') || '{}');
    const rec = {
      bestScore: Math.max(prev.bestScore || 0, s),
      bestEnding: (s >= (prev.bestScore || 0) || !prev.bestEnding) ? ending.title : prev.bestEnding,
      bestClues: Math.max(prev.bestClues || 0, engine.cluesFound.size),
      runs: (prev.runs || 0) + 1,
    };
    localStorage.setItem('guangfulin_records_v1', JSON.stringify(rec));
    renderTitleHallOfFame();
  } catch {}

  $('finaleOverlay').classList.remove('hidden');
  $('finaleOverlay').firstElementChild.scrollTop = 0;
  $('btnReplay').focus({ preventScroll: true });
  if (ending.code.startsWith('SECRET TRUE ENDING S')) audio.playBoatSong({ full: true });
  else audio.playSynergy();
}

function exportPoster() {
  const c = document.createElement('canvas');
  c.width = 1200;
  c.height = 675;
  const ctx = c.getContext('2d');
  ctx.drawImage(canvas, 0, 0, 1200, 675);
  const g = ctx.createLinearGradient(0, 320, 0, 675);
  g.addColorStop(0, 'rgba(5, 14, 20, 0.12)');
  g.addColorStop(1, 'rgba(5, 14, 20, 0.96)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 1200, 675);
  ctx.strokeStyle = '#e0b868';
  ctx.lineWidth = 4;
  ctx.strokeRect(24, 24, 1152, 627);
  ctx.strokeStyle = 'rgba(224, 184, 104, 0.45)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(34, 34, 1132, 607);

  // 右上角朱红篆印「松江 · 上海之根」
  ctx.fillStyle = 'rgba(188, 54, 42, 0.92)';
  ctx.fillRect(1026, 48, 126, 38);
  ctx.strokeStyle = '#ffdfb0';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(1030, 52, 118, 30);
  ctx.fillStyle = '#fff6e6';
  ctx.font = 'bold 16px "Songti SC", serif';
  ctx.fillText('松江·上海之根', 1038, 73);

  ctx.fillStyle = '#c84438';
  ctx.fillRect(56, 446, 108, 34);
  ctx.fillStyle = '#fff6e6';
  ctx.font = 'bold 19px "Songti SC", serif';
  ctx.fillText('云间古渡', 70, 470);

  ctx.fillStyle = '#ffebc2';
  ctx.font = 'bold 44px "Songti SC", "PingFang SC", serif';
  ctx.fillText(`广富林·沉光捕捞｜${boatCustomName} · ${$('elRank').textContent}`, 56, 532);

  ctx.fillStyle = '#ffe09e';
  ctx.font = '22px "Songti SC", serif';
  ctx.fillText($('elFinPoem').textContent, 56, 574);

  ctx.fillStyle = '#cbe0de';
  ctx.font = '20px "PingFang SC", sans-serif';
  ctx.fillText(
    `四夜总计 ${engine.score} 两纹银 · 广富林馆藏 ${engine.museum.size}/6 · 旧案铁证 ${engine.cluesFound.size}/4 · 最高连击 ×${engine.maxCombo}`,
    56,
    616
  );
  const a = document.createElement('a');
  a.href = c.toDataURL('image/png');
  a.download = `广富林沉光捕捞-${boatCustomName}-松江传奇海报.png`;
  a.click();
}

function startGame() {
  stopBoatSongTimers();
  audio.unlock();
  audio.startSoundscape();
  const rawName = ($('inputBoatName')?.value || '').trim();
  boatCustomName = rawName || '云间破浪号';
  $('titleOverlay').classList.add('hidden');
  $('finaleOverlay').classList.add('hidden');
  $('draftOverlay').classList.add('hidden');
  $('hudTop').classList.remove('hidden');
  $('hudBottom').classList.remove('hidden');
  for (const g of TRADE_GOODS) g.qty = 0;
  marketTrades = 0;
  storyPath = 'neutral';
  firstDiscoveries.clear();
  lastNightBestRelic = null;
  engine.startRun(0);
  renderWaterNav();
  renderBuildBadges();
  playActCutscene(1);
}

$('btnStart').addEventListener('click', startGame);
$('btnReplay').addEventListener('click', startGame);
$('btnPoster').addEventListener('click', exportPoster);
$('btnCopyShare')?.addEventListener('click', async () => {
  const rank = $('elRank')?.textContent || '松江夜渡传人';
  const txt = `🏮 我驾驶「${boatCustomName}」在《广富林·沉光捕捞》达成【${rank}】！四夜收获 ${engine.score} 两纹银 · 馆藏 ${engine.museum.size}/6 · 旧案铁证 ${engine.cluesFound.size}/4 · 最高连击 ×${engine.maxCombo}！点击即玩松江水下四千年沉城 👉 https://minusplus2025.github.io/guangfulin-dive-dredge/`;
  try {
    await navigator.clipboard.writeText(txt);
    $('btnCopyShare').textContent = getLang() === 'en' ? '✓ Copied! Share Now' : '✓ 已复制战绩，快去晒单！';
    setTimeout(() => { $('btnCopyShare').textContent = getLang() === 'en' ? '📋 Copy Share Card' : '📋 复制战绩晒单'; }, 2600);
  } catch {
    $('btnCopyShare').textContent = '✓ 已生成战绩';
  }
});
$('btnJournal').addEventListener('click', openJournal);
$('btnCloseJournal').addEventListener('click', () => closeDivePanel('journalOverlay'));
$('btnMuseum').addEventListener('click', openMuseum);
$('btnCloseMuseum').addEventListener('click', () => closeDivePanel('museumOverlay'));
const returnDialog = $('returnDialog');
$('btnDockEarly').addEventListener('click', () => {
  if (!engine.running) return;
  audio.playWoodClick(1.0);
  const preview = engine.getReturnPreview();
  if (preview.atBoat || !preview.cargoCount) {
    engine.endNight();
    return;
  }
  const isEn = getLang() === 'en';
  $('returnTitle').textContent = isEn ? 'Call for an emergency return?' : '请沈伯接应归航？';
  $('returnSummary').textContent = isEn
    ? `Shen can salvage ${preview.payout} of ${preview.cargoValue} silver from your basket.${preview.evidenceLost ? ' The lifeline will be left behind.' : ''} Swim to the boat for a full haul.`
    : `沈伯能抢救渔篓中的 ${preview.payout} 两（原估价 ${preview.cargoValue} 两）。${preview.evidenceLost ? '断索会留在水下。' : ''}游回船底可完整交割。`;
  $('returnCancel').textContent = isEn ? 'Keep diving' : '继续潜游';
  $('returnConfirm').textContent = isEn ? 'Call Shen' : '请求接应';
  clearDiveInput();
  engine.running = false;
  returnDialog.returnValue = 'cancel';
  returnDialog.showModal();
});
returnDialog.addEventListener('close', () => {
  if (returnDialog.returnValue === 'confirm') {
    engine.running = true;
    engine.endNight();
  } else resumeDive();
});
$('btnGuide').addEventListener('click', () => {
  if (engine.running) openDivePanel('guideOverlay', 'btnCloseGuide', $('btnGuide'));
});
$('btnCloseGuide').addEventListener('click', () => closeDivePanel('guideOverlay'));
$('btnWeapon').addEventListener('click', () => engine.toggleWeapon());
$('btnSkill').addEventListener('click', () => engine.triggerSonarSkill());
function toggleSound() {
  audio.unlock();
  audio.toggleMute();
  updateMusicBtn();
}
$('btnMute').addEventListener('click', toggleSound);
const toggleLang = () => {
  audio.unlock();
  audio.playHoverTick();
  setLang(getLang() === 'zh' ? 'en' : 'zh');
  applyLanguage();
};
$('btnLang')?.addEventListener('click', toggleLang);
$('btnTitleLang')?.addEventListener('click', toggleLang);
document.querySelectorAll('.pier-hotspot, .tool-btn, .btn-cta').forEach((el) => {
  el.addEventListener('mouseenter', () => audio.playHoverTick());
});
applyLanguage();

function renderTitleHallOfFame() {
  const el = $('titleRecordPill');
  if (!el) return;
  try {
    const rec = JSON.parse(localStorage.getItem('guangfulin_records_v1') || 'null');
    if (!rec || !rec.runs) { el.classList.add('hidden'); return; }
    el.textContent = getLang() === 'en'
      ? `🏆 Hall of Fame · Best ${rec.bestScore} Ag · Evidence ${rec.bestClues}/4 · ${rec.runs} Run(s)`
      : `🏆 云间荣誉殿堂 · 最高 ${rec.bestScore}两 · 铁证 ${rec.bestClues}/4 · 「${rec.bestEnding}」`;
    el.classList.remove('hidden');
  } catch {
    el.classList.add('hidden');
  }
}
renderTitleHallOfFame();

// 键鼠顶级动作操控：WASD 自由潜游 / 左键 360° 鱼叉(长按蓄力) / 空格或右键 无敌冲刺闪避 / Q 撒网 / E 凝神慢镜 / F 青玉声呐 / J 志略 / M 静音 / Esc 关弹窗
window.addEventListener('keydown', (e) => {
  if (e.target instanceof HTMLElement && (e.target.matches('input, textarea, select') || e.target.isContentEditable)) return;
  if (returnDialog.open) return;
  const key = e.key.toLowerCase();
  if (key === 'm' && !e.repeat) {
    toggleSound();
    return;
  }
  const modal = document.querySelector('[aria-modal="true"]:not(.hidden)');
  if (modal) {
    if (e.key === 'Escape') {
      if (modal.id === 'dockDrawer') closeDockDrawer();
      else if (['journalOverlay', 'museumOverlay', 'guideOverlay'].includes(modal.id)) closeDivePanel(modal.id);
      else return;
      e.preventDefault();
    } else if (e.key === 'Tab') {
      const buttons = Array.from(modal.querySelectorAll('button:not(:disabled)'))
        .filter((button) => button.getClientRects().length > 0);
      const edge = e.shiftKey ? buttons.at(0) : buttons.at(-1);
      if (document.activeElement === edge || !buttons.includes(document.activeElement)) {
        e.preventDefault();
        (e.shiftKey ? buttons.at(-1) : buttons.at(0))?.focus();
      }
    } else if (key === 'j' && !e.repeat && modal.id === 'journalOverlay') {
      closeDivePanel('journalOverlay');
    } else if (modal.id === 'vnOverlay' && (e.code === 'Space' || e.key === 'Enter')) {
      if (e.repeat) e.preventDefault();
      else if (!modal.contains(document.activeElement) && !$('vnNextRow').classList.contains('hidden')) {
        e.preventDefault();
        $('btnNextVN').click();
      }
    }
    return;
  }
  if (!engine.running) return;
  engine.keys[key] = true;
  if (e.repeat) return;
  if (key === 'j') {
    openJournal();
  } else if (e.code === 'Space' && !(e.target instanceof HTMLButtonElement)) {
    e.preventDefault();
    engine.triggerDash();
  } else if (key === 'e') {
    engine.triggerSonarSkill();
  } else if (key === 'f') {
    engine.triggerJadeSonar();
  } else if (key === 'q') {
    engine.toggleWeapon();
  }
});
$('btnJadeSonar')?.addEventListener('click', () => {
  if (engine.running) engine.triggerJadeSonar();
});
window.addEventListener('keyup', (e) => {
  engine.keys[e.key.toLowerCase()] = false;
});
function clearDiveInput() {
  for (const k in engine.keys) engine.keys[k] = false;
  canvasTouch = null;
  canvasFirePointer = null;
  touchFirePointer = null;
  engine.touchSteer.active = false;
  cancelCharge();
}
window.addEventListener('blur', clearDiveInput);
document.addEventListener('visibilitychange', () => {
  audio.setPageHidden(document.hidden);
  if (document.hidden) {
    clearDiveInput();
    if (engine.running) {
      pausedByTabHide = true;
      engine.running = false;
    }
  } else if (pausedByTabHide) {
    pausedByTabHide = false;
    if (!document.querySelector('[aria-modal="true"]:not(.hidden)') &&
        $('draftOverlay').classList.contains('hidden') && !returnDialog.open) resumeDive();
  }
});
audio.setPageHidden(document.hidden);

let canvasTouch = null;
let canvasFirePointer = null;
let touchFirePointer = null;

function canvasPoint(e) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (e.clientX - rect.left) * engine.w / rect.width,
    y: (e.clientY - rect.top) * engine.h / rect.height,
  };
}

function cancelCharge() {
  engine.charging = false;
  engine.charge = 0;
  engine.chargeReadyPlayed = false;
}

canvas.addEventListener('pointermove', (e) => {
  if (e.pointerType === 'touch' && canvasTouch?.id !== e.pointerId) return;
  const { x, y } = canvasPoint(e);
  engine.onPointerMove(x, y);
  if (e.pointerType !== 'touch') return;
  if (!canvasTouch.dragging && Math.hypot(e.clientX - canvasTouch.x, e.clientY - canvasTouch.y) >= 10) {
    canvasTouch.dragging = true;
    if (canvasTouch.action === 'charge') cancelCharge();
    engine.touchSteer.active = true;
  }
  engine.touchSteer.x = x;
  engine.touchSteer.y = y;
});
canvas.addEventListener('pointerleave', () => {
  engine.hoveredTarget = null;
  engine.canvas.style.cursor = 'default';
});
// 开场主画面也响应鼠标微距 3D 视差探视
window.addEventListener('pointermove', (e) => {
  if (!engine.running && e.pointerType !== 'touch') Object.assign(engine.mouse, canvasPoint(e));
});
canvas.addEventListener('contextmenu', (e) => e.preventDefault());
canvas.addEventListener('pointerdown', (e) => {
  if (!engine.running) return;
  if (e.button === 2) {
    engine.triggerDash();
    return;
  }
  if (e.button !== 0 || canvasTouch || canvasFirePointer !== null) return;
  const { x, y } = canvasPoint(e);
  engine.onPointerMove(x, y);
  canvas.setPointerCapture(e.pointerId);
  if (e.pointerType === 'touch') {
    const deferredTap = engine.weapon === 'net' || ['stele', 'boat'].includes(engine.hoveredTarget?.kind);
    const action = touchFirePointer !== null ? null : deferredTap ? 'tap' : 'charge';
    canvasTouch = { id: e.pointerId, x: e.clientX, y: e.clientY, dragging: false, action };
    if (action === 'charge') engine.beginPress();
  } else {
    canvasFirePointer = e.pointerId;
    engine.beginPress();
  }
});

function finishCanvasPointer(e, cancelled) {
  if (canvasTouch?.id === e.pointerId) {
    const { action, dragging } = canvasTouch;
    canvasTouch = null;
    engine.touchSteer.active = false;
    if (action && !dragging) {
      if (cancelled) cancelCharge();
      else {
        if (action === 'tap') engine.beginPress();
        engine.releasePress();
      }
    }
  } else if (canvasFirePointer === e.pointerId) {
    canvasFirePointer = null;
    if (cancelled) cancelCharge();
    else engine.releasePress();
  }
}
canvas.addEventListener('pointerup', (e) => finishCanvasPointer(e, false));
canvas.addEventListener('pointercancel', (e) => finishCanvasPointer(e, true));
canvas.addEventListener('lostpointercapture', (e) => finishCanvasPointer(e, true));

// v90 触屏设备虚拟摇杆与动作键绑定（PC 端自动隐藏）
document.querySelectorAll('[data-tkey]').forEach((btn) => {
  const k = btn.dataset.tkey;
  let heldBy = null;
  btn.addEventListener('pointerdown', (e) => {
    if (!engine.running || heldBy !== null) return;
    e.preventDefault();
    heldBy = e.pointerId;
    btn.setPointerCapture(e.pointerId);
    engine.keys[k] = true;
  });
  const up = (e) => {
    if (heldBy !== e.pointerId) return;
    heldBy = null;
    engine.keys[k] = false;
  };
  btn.addEventListener('pointerup', up);
  btn.addEventListener('pointercancel', up);
  btn.addEventListener('lostpointercapture', up);
});
const touchFire = $('tBtnFire');
touchFire?.addEventListener('pointerdown', (e) => {
  if (!engine.running || touchFirePointer !== null || engine.charging) return;
  e.preventDefault();
  touchFirePointer = e.pointerId;
  touchFire.setPointerCapture(e.pointerId);
  audio.unlock();
  engine.beginPress();
});
function finishTouchFire(e, cancelled) {
  if (touchFirePointer !== e.pointerId) return;
  touchFirePointer = null;
  if (cancelled) cancelCharge();
  else engine.releasePress();
}
touchFire?.addEventListener('pointerup', (e) => finishTouchFire(e, false));
touchFire?.addEventListener('pointercancel', (e) => finishTouchFire(e, true));
touchFire?.addEventListener('lostpointercapture', (e) => finishTouchFire(e, true));
$('tBtnDash')?.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); audio.unlock(); engine.triggerDash(); });
$('tBtnSonar')?.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); audio.unlock(); engine.triggerJadeSonar(); });

const touchMedia = matchMedia('(pointer: coarse)');
const compactHud = matchMedia('(max-width: 700px), (max-width: 950px) and (max-height: 520px)');
const diveControlButtons = document.querySelectorAll('#touchControls button, #hudBottom button');
function measureHud() {
  const bounds = canvas.getBoundingClientRect();
  if (!bounds.width || !bounds.height) return;
  const xScale = engine.w / bounds.width;
  const yScale = engine.h / bounds.height;
  const topHudEnd = Math.max($('hudTop').getBoundingClientRect().bottom, $('bountyBar').getBoundingClientRect().bottom);
  engine.hudInset = Math.max(0, topHudEnd - bounds.top) * yScale;
  engine.touchLabelExclusions = Array.from(diveControlButtons, (button) => button.getBoundingClientRect())
    .filter((rect) => rect.width && rect.height)
    .map((rect) => ({
      x: (rect.left - bounds.left) * xScale,
      y: (rect.top - bounds.top) * yScale,
      w: rect.width * xScale,
      h: rect.height * yScale,
    }));
}
function handleResize() {
  clearDiveInput();
  engine.resize(window.innerWidth, window.innerHeight);
  engine.touchUi = touchMedia.matches;
  engine.compactHud = compactHud.matches;
  measureHud();
}
window.addEventListener('resize', handleResize);
touchMedia.addEventListener('change', handleResize);
const hudObserver = new ResizeObserver(measureHud);
hudObserver.observe($('hudTop'));
hudObserver.observe($('bountyBar'));
diveControlButtons.forEach((button) => hudObserver.observe(button));
handleResize();
// 开场背后直接跑着生机勃勃的广富林水下世界！
engine.waterIdx = 2;
engine._populateWaters();

let lastT = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - lastT) / 1000);
  lastT = now;
  engine.update(dt);
  engine.render();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

window.__SONGJIANG_ACTION__ = { engine, startGame };
