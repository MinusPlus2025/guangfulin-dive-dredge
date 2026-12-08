// 《广富林·沉光捕捞》v38 顶级动作探索引擎（《潜水员戴夫》自由潜游撤离 × 《渔帆暗涌》深渊提灯光锥 × 《黑帝斯》冲刺预警战斗）
// - WASD / 方向键：主角林川直接潜入松江古水域自由潜游（0m 水面乌篷舟 → 48m 广富林深渊沉城，三层纵向镜头跟随）
// - 左键短按 / 长按 0.4s：360° 自由瞄准青铜鱼叉 / 蓄力穿刺钢叉（撬开明代铁箍漕粮官匣、一叉穿三鱼）
// - 空格 / 右键：黑帝斯式零前摇水下冲刺闪避（无敌帧 + 水波残影，躲避巨型四鳃鲈皇红线扑杀与暗流）
// - Q 键：抛出江南撒网群捕四鳃鲈与补氧荷花河灯；E 键：凝神慢镜精准狙击弱点
// - 戴夫式氧气 & 渔篓撤离循环：深水打捞装满渔篓，游回水面乌篷船瞬间倾泻变现 + 补满氧气！

import { WATERS, RELICS, BOATS } from './roguelike.js?v=89&rev=046000b1ee';
import { CASE_CLUES } from './story.js?v=105&rev=a475d7462d';
import { getLang, RELIC_NAMES_EN } from './i18n.js?v=97&rev=dfee82633d';

const NIGHT_LOCATIONS_EN = ['Dacang Bridge', 'Xiuye Rapids', 'Guangfulin Ruins', 'Sheshan Star Abyss'];
const HARPOON_RANGE = 340;
const CHARGED_HARPOON_RANGE = 440;
const HARPOON_TARGETS = new Set(['relic', 'fish', 'chest', 'turtle', 'orb', 'jelly', 'clue', 'mine', 'bell', 'boss']);
const DIVE_NOTICES = {
  vortex: {
    tone: 'danger',
    zh: ['子时暗流漩涡', '鱼群与文物向涡心汇聚'],
    en: ['Midnight vortex', 'Fish and relics drift toward the center'],
  },
  chests: {
    tone: 'scene',
    zh: ['暗潮掀开沉船', '深水现出三只明代官银箱'],
    en: ['The tide uncovers a wreck', 'Three Ming silver chests in deep water'],
  },
  anchor: {
    tone: 'danger',
    zh: ['走私船重锚坠落', '冲刺闪避，留意露出的玉琮'],
    en: ['Smugglers dropped an anchor', 'Dash to safety, then look for the jade cong'],
  },
  lanterns: {
    tone: 'scene',
    zh: ['大仓桥放河灯', '五盏河灯顺水漂来，可补氧并延长航时'],
    en: ['Lanterns from Dacang Bridge', 'Five drifting lanterns restore air and time'],
  },
  storm: {
    tone: 'scene',
    zh: ['松江秋汛雷雨', '黄金四鳃鲈王涌入中层水域'],
    en: ['Autumn thunder over Songjiang', 'Golden perch gather in midwater'],
  },
};

const NOTICE_INK = {
  chapter: { title: '#fff2da', detail: '#e8d6b0', rule: 'rgba(226, 189, 118, 0.76)' },
  scene: { title: '#f7e7c4', detail: '#bed8d2', rule: 'rgba(181, 153, 103, 0.68)' },
  depth: { title: '#d9ede8', detail: '#bdd3cf', rule: 'rgba(132, 180, 171, 0.65)' },
  danger: { title: '#ffd2c2', detail: '#ffe4d8', rule: 'rgba(239, 124, 103, 0.82)' },
  boss: { title: '#ffd0b7', detail: '#f3ded2', rule: 'rgba(224, 132, 103, 0.78)' },
};

export class ActionEngine {
  constructor(canvas, audio, callbacks) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.audio = audio;
    this.cb = callbacks;

    this.w = 1280;
    this.h = 720;
    this.waterY = 230;
    this.worldH = 1480; // 纵向 1480px 深水探索空间（0m ~ 48m）
    this.cameraY = 0;
    this.parallaxX = 0; // 真 3D 视差水平偏移（背景 0.16x / 中景 1.0x / 前景水草与景深光斑 1.4x！）
    this.bokeh = Array.from({ length: 14 }, () => ({
      x: Math.random(),
      y: Math.random(),
      r: 18 + Math.random() * 36,
      vx: (Math.random() - 0.5) * 14,
      vy: -8 - Math.random() * 14,
      phase: Math.random() * 6.28,
    }));

    // 离线光锥遮罩画布（《渔帆暗涌》式深渊黑暗 + 林川提灯动态光锥！）
    this.lightCanvas = document.createElement('canvas');
    this.lightCtx = this.lightCanvas.getContext('2d');

    this.images = new Map();
    this._preloadImages();

    this.running = false;
    this.titleBackdrop = true;
    this.time = 0;
    this.hitStop = 0;
    this.shake = 0;
    this.camZoom = 1.0; // 暴击/破匣/震锣电影镜头微缩放冲击（Hades 打击感！）
    this.cinemaFlash = 0; // 电影高光金碧冲击闪光

    // 水面母船（沈伯守船接货，游回船底自动卸货变现 + 补满氧气，卸货时船身真实轻晃！）
    this.boat = { x: 640, vx: 0, bob: 0, rock: 0 };
    this.touchSteer = { active: false, x: 640, y: 360 };
    this.touchLabelExclusions = [];

    // 主角林川：可自由潜游的 2.5D 水下潜水员！
    this.diver = {
      x: 640,
      y: 340,
      vx: 0,
      vy: 0,
      aimAngle: 0,
      facing: 1,
      o2: 100,
      maxO2: 100,
      dashTimer: 0,
      dashCd: 0,
      invuln: 0,
      hurtFlash: 0,
      afterimages: [],
      carry: [], // 随身渔篓未卸货战利品 [{ value, name, relicId, isFish, isKing }]
      carryMax: 6,
      bankFlash: 0,
    };

    this.mouse = { x: 640, y: 460, active: false };
    this.lastMouse = { x: 640, y: 460 };
    this.hoveredTarget = null;
    this.mouseTrail = [];
    this.boatGuideTimer = 0;
    this.lastFullBasketHint = -Infinity;
    this.keys = {};

    this.hooks = [];
    this.nets = [];
    this.entities = [];
    this.particles = [];
    this.popups = [];
    this.shockwaves = [];
    this.hitSparks = [];
    this.coins = [];

    this.waterIdx = 0;
    this.day = 1;
    this.maxDays = 4;
    this.timeLeft = 65;
    this.score = 0;
    this.nightScore = 0;
    this.combo = 0;
    this.maxCombo = 0;
    this.fever = false;
    this.feverTimer = 0;
    this.relicsCaughtThisRun = 0;
    this.museum = new Set();
    this.cluesFound = new Set();

    this.skillCd = 0;
    this.skillMaxCd = 8;
    this.bulletTime = 0;

    this.weapon = 'harpoon';
    this.charging = false;
    this.charge = 0;
    this.chargeReadyPlayed = false;
    this.jadeSonarCd = 0;
    this.jadeSonarTimer = 0;
    // v88 深渊远景巨影（30m+ 水雾深处偶现，营造《渔帆暗涌》式深海敬畏感）
    this.abyssShadow = { x: -0.25, y: 0.78, dir: 1, spd: 0.028, scale: 1.0, active: true };
    // v90 第 4 夜佘山终局：顾清远走私暗船水下探照灯警戒状态
    this.searchlightWarnCd = 0;
    this.searchlightDodgeCd = 0;
    // v96 丝滑入水扑通转场计时器（与 audio.playPlunge() 声画 1:1 同步）
    this.plungeTimer = 0;
    // v98 42m 广富林千年古钟隐藏彩蛋：敲响后 10 秒文脉护体（无限氧气 + 金光涟漪）
    this.bellBlessTimer = 0;
    // v88 前 14 秒零门槛幽灵按键引导状态
    this.ghostHint = { moved: false, fired: false, sonared: false, timer: 14 };
    this.goalCleared = false;

    this.nightBag = { perch: 0, kingPerch: 0, wine: 0, mirror: 0, pottery: 0, scroll: 0, yucong: 0 };
    this.museumMult = 1.0;
    this.bonusO2 = 0; // 永久氧气加成（跨夜持久生效！）
    this.boatId = 'wupeng';
    this.ownedTools = new Set();

    this.activeEvent = null;
    this.eventTriggered = false;
    this.eventBanner = { id: '', timer: 0 };
    this.depthZonesReached = new Set();
    this.depthBanner = { title: '', sub: '', timer: 0 };
    this.o2BeatCd = 0;
    this.lightningFlash = 0;

    this.bounty = null;
    this.bountiesCompleted = 0;
    this.bossKills = 0;
    this.tutStep = 0; // 0: WASD潜游+左键鱼叉 | 1: 空格冲刺或Q撒网 | 2: 游回乌篷船卸货补氧 | 3: 完成

    this.boss = null;
    this.bossSpawned = false;
    this.bossBannerTimer = 0;
    this.fallingAnchor = null;

    this.weather = { id: 'moon', currentVx: 0, goldMult: 1, extraRelics: 0, extraKings: 0 };
    // 《对马岛之魂》式入场电影水墨景题卡（3.4 秒优雅淡入淡出）
    this.sceneTitleCard = { title: WATERS[this.waterIdx].name, sub: WATERS[this.waterIdx].subtitle, timer: 3.4, max: 3.4 };

    // 戴夫式深渊补给与环境叙事：古泉氧气喷眼 + 沉水松江古石碑 + 动态天象潮汛变量
    this.vents = [];
    this.steles = [];
    this.raindrops = Array.from({ length: 46 }, () => ({ x: Math.random(), y: Math.random(), len: 10 + Math.random() * 14, spd: 420 + Math.random() * 220 }));
    this.fallingAnchor = null; // 突发意外：顾清远走私船抛下重锚砸向深渊！

    this.bubbles = Array.from({ length: 42 }, () => ({
      x: Math.random(),
      y: Math.random(),
      r: 1.5 + Math.random() * 3.8,
      spd: 26 + Math.random() * 44,
      phase: Math.random() * 6,
    }));
    this.plankton = Array.from({ length: 64 }, () => ({
      x: Math.random(),
      y: Math.random(),
      r: 1.0 + Math.random() * 2.2,
      vx: (Math.random() - 0.5) * 16,
      vy: (Math.random() - 0.5) * 10,
      phase: Math.random() * 6.28,
    }));

    // 远景生态小鱼群剪影 + 14 只中景活态浅水小虾/银鱼微生态生物（随水流游动且遇鼠标/林川轻惊散开！）
    this.bgShoals = Array.from({ length: 18 }, (_, i) => ({
      x: Math.random(),
      y: 0.14 + (i % 3) * 0.24 + Math.random() * 0.12,
      spd: (i % 2 === 0 ? 1 : -1) * (16 + Math.random() * 14),
      size: 4 + Math.random() * 3.5,
      phase: Math.random() * 6.28,
    }));
    this.seaLife = Array.from({ length: 14 }, (_, i) => ({
      x: Math.random(),
      y: 0.18 + (i % 5) * 0.17 + Math.random() * 0.08,
      vx: (i % 2 === 0 ? 1 : -1) * (24 + Math.random() * 22),
      vy: (Math.random() - 0.5) * 10,
      kind: i % 3 === 0 ? 'shrimp' : 'minnow',
      size: 3.5 + Math.random() * 2.5,
      phase: Math.random() * 6.28,
    }));

    // 贴合前景视差的摇曳水草剪影 + 22 株世界空间多节随水流与鼠标/潜游摆动的真实水底水草群！
    this.kelp = [
      { x: 0.02, h: 210, sway: 1.1, phase: 0.2 },
      { x: 0.055, h: 155, sway: 1.4, phase: 1.5 },
      { x: 0.09, h: 120, sway: 0.9, phase: 2.8 },
      { x: 0.91, h: 135, sway: 1.2, phase: 0.9 },
      { x: 0.945, h: 175, sway: 1.5, phase: 2.1 },
      { x: 0.98, h: 230, sway: 1.0, phase: 3.4 },
    ];
    this.seabedKelp = Array.from({ length: 22 }, (_, i) => ({
      rx: 0.04 + (i / 21) * 0.92 + (Math.sin(i * 3.7) * 0.02),
      ry: i % 3 === 0 ? 0.99 : (i % 3 === 1 ? 0.72 + (i % 4) * 0.05 : 0.44 + (i % 3) * 0.06),
      h: 72 + (i % 5) * 26,
      blades: 2 + (i % 3),
      speed: 1.4 + (i % 4) * 0.35,
      phase: i * 1.13,
      bend: 0,
    }));
    this.diverBubbleAcc = 0;

    this.build = this._defaultBuild();
  }

  _defaultBuild() {
    return {
      twinHook: false,
      magnetRadius: 0,
      thunderEvery: 0,
      fireSpeed: 880,
      reelSpeed: 640,
      heavyResist: false,
      relicScaleBonus: 0,
      smashTimber: false,
      extraTime: 0,
      extraKingFish: 0,
      feverThreshold: 4,
      feverMult: 1.5,
      goldMult: 1.0,
      netRadiusMul: 1.0,
      chargeRateMul: 1.0,
      pierceBonus: 0,
      skillCdMul: 1.0,
      cards: [],
    };
  }

  currentBoatDef() {
    return BOATS.find((b) => b.id === this.boatId) || BOATS[0];
  }

  _preloadImages() {
    const list = [
      ...WATERS.map((w) => w.image),
      ...Object.values(RELICS).map((r) => r.image),
      'assets/underwater_cangcheng.jpg',
      'assets/underwater_xiuye.jpg',
      'assets/underwater_ruins.jpg',
      'assets/underwater_sheshan.jpg',
      'assets/sprites/sprite_diver.png',
      'assets/sprites/sprite_perch.png',
      'assets/sprites/sprite_boss_perch.png',
      'assets/sprites/sprite_chest.png',
      'assets/sprites/sprite_gong.png',
      'assets/sprites/sprite_lantern.png',
      'assets/sprites/sprite_boat.png',
      'assets/sprites/relic_yucong.png',
      'assets/sprites/relic_pottery.png',
      'assets/sprites/relic_mirror.png',
      'assets/sprites/relic_scroll.png',
      'assets/sprites/relic_wine.png',
      'assets/sprites/sprite_stele.png',
      'assets/sprites/sprite_timber.png',
      'assets/sprites/sprite_lucky_carp.png',
      'assets/sprites/sprite_clue.png',
      'assets/sprites/sprite_mine.png',
      'assets/sprites/sprite_bell.png',
    ];
    for (const src of list) {
      if (this.images.has(src)) continue;
      const img = new Image();
      img.src = src;
      this.images.set(src, img);
    }
  }

  resize(w, h) {
    const previous = { w: this.w, h: this.h, waterY: this.waterY, worldH: this.worldH };
    this.w = Math.max(360, w);
    this.h = Math.max(520, h);
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = Math.floor(this.w * dpr);
    this.canvas.height = Math.floor(this.h * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // 低分辨率光锥遮罩（高性能 + 天然柔边！）
    this.lightCanvas.width = Math.max(240, Math.floor(this.w * 0.5));
    this.lightCanvas.height = Math.max(240, Math.floor(this.h * 0.5));

    this.waterY = Math.round(Math.min(250, Math.max(180, this.h * 0.30)));
    this.worldH = Math.max(1380, this.h * 2.05);
    if (previous.w === this.w && previous.h === this.h) return;

    // Keep generated items and in-flight catches reachable when a live game rotates.
    const across = this.w / previous.w;
    const depth = (this.worldH - this.waterY) / (previous.worldH - previous.waterY);
    const screenDepth = (this.diver.y - this.cameraY) / previous.h;
    const mapY = (y) => this.waterY + (y - previous.waterY) * (y > previous.waterY ? depth : 1);
    const points = new Set([
      this.diver, this.boss, this.fallingAnchor,
      this.activeEvent?.kind === 'vortex' ? this.activeEvent : null,
      ...this.entities, ...this.vents, ...this.steles, ...this.hooks, ...this.nets,
      ...this.hooks.flatMap((hook) => [hook.caught, ...hook.pierced]),
      ...this.diver.carry.map((item) => item.evidence),
      ...this.particles, ...this.shockwaves, ...this.popups, ...this.hitSparks, ...this.diver.afterimages,
    ]);
    for (const point of points) {
      if (!point) continue;
      point.x *= across;
      point.y = mapY(point.y);
    }
    for (const net of this.nets) {
      net.sx *= across;
      net.tx *= across;
      net.sy = mapY(net.sy);
      net.ty = mapY(net.ty);
    }
    this.boat.x *= across;
    this.diver.x = Math.max(36, Math.min(this.w - 36, this.diver.x));
    this.diver.y = Math.max(this.waterY + 28, Math.min(this.worldH - 46, this.diver.y));
    this.cameraY = Math.max(0, Math.min(this.worldH - this.h, this.diver.y - screenDepth * this.h));
    this.coins = [];
    this.hoveredTarget = null;
    this.mouseTrail = [];
    for (const pointer of [this.mouse, this.lastMouse, this.touchSteer]) {
      pointer.x *= across;
      pointer.y *= this.h / previous.h;
    }
  }

  startRun(waterIdx = 0) {
    this.titleBackdrop = false;
    this.day = 1;
    this.score = 0;
    this.maxCombo = 0;
    this.relicsCaughtThisRun = 0;
    this.museum = new Set();
    this.cluesFound = new Set();
    this.museumMult = 1.0;
    this.bonusO2 = 0;
    this.boatId = 'wupeng';
    this.ownedTools = new Set();
    this.bountiesCompleted = 0;
    this.bossKills = 0;
    this.tutStep = 0;
    this.build = this._defaultBuild();
    this.startNight(waterIdx);
  }

  startNight(waterIdx) {
    this.waterIdx = waterIdx;
    const wDef = WATERS[this.waterIdx];
    const boatDef = this.currentBoatDef();
    this.timeLeft = 65 + this.build.extraTime + (boatDef.extraTime || 0);
    this.nightScore = 0;
    this.combo = 0;
    this.fever = false;
    this.feverTimer = 0;
    this.skillCd = 0;
    this.bulletTime = 0;
    this.weapon = 'harpoon';
    this.hooks = [];
    this.nets = [];
    this.coins = [];
    this.particles = [];
    this.popups = [];
    this.shockwaves = [];
    this.hitSparks = [];
    this.shake = 0;
    this.hitStop = 0;
    this.camZoom = 1;
    this.charging = false;
    this.charge = 0;
    this.chargeReadyPlayed = false;
    this.jadeSonarCd = 0;
    this.jadeSonarTimer = 0;
    // v88 深渊远景巨影（30m+ 水雾深处偶现，营造《渔帆暗涌》式深海敬畏感）
    this.abyssShadow = { x: -0.25, y: 0.78, dir: 1, spd: 0.028, scale: 1.0, active: true };
    // v90 第 4 夜佘山终局：顾清远走私暗船水下探照灯警戒状态
    this.searchlightWarnCd = 0;
    this.searchlightDodgeCd = 0;
    // v96 丝滑入水扑通转场计时器（与 audio.playPlunge() 声画 1:1 同步）
    this.plungeTimer = 0;
    // v98 42m 广富林千年古钟隐藏彩蛋：敲响后 10 秒文脉护体（无限氧气 + 金光涟漪）
    this.bellBlessTimer = 0;
    // v88 前 14 秒零门槛幽灵按键引导状态
    this.ghostHint = { moved: false, fired: false, sonared: false, timer: 14 };
    this.goalCleared = false;
    this.nightBag = { perch: 0, kingPerch: 0, wine: 0, mirror: 0, pottery: 0, scroll: 0, yucong: 0 };
    this.activeEvent = null;
    this.eventTriggered = false;
    this.eventBanner = { id: '', timer: 0 };
    this.depthZonesReached = new Set();
    this.depthBanner = { title: '', sub: '', timer: 0 };
    this.o2BeatCd = 0;
    this.lightningFlash = 0;
    this.boss = null;
    this.bossSpawned = false;
    this.bossBannerTimer = 0;
    this.fallingAnchor = null;

    // 每夜随机抽取松江真实天象/潮汛变量（大幅提升重玩度与场景视觉差异！）
    const weathers = [
      { id: 'moon', name: '秋汛明月潮', nameEn: 'Autumn Moon Tide', currentVx: 0, goldMult: 1.0, extraRelics: 0, extraKings: 1 },
      { id: 'rain', name: '江南梅雨急流', nameEn: 'Plum Rain Rapids', currentVx: (Math.random() > 0.5 ? 1 : -1) * 58, goldMult: 1.1, extraRelics: 2, extraKings: 0 },
      { id: 'fog',  name: '子夜烟波大雾', nameEn: 'Midnight Mist', currentVx: 0, goldMult: 1.25, extraRelics: 1, extraKings: 0 },
      { id: 'frost', name: '霜降丰渔汛', nameEn: 'Frost Harvest Tide', currentVx: (Math.random() > 0.5 ? 1 : -1) * 28, goldMult: 1.12, extraRelics: 0, extraKings: 3 },
    ];
    this.weather = this.day === 1 ? weathers[0] : weathers[(this.day - 1 + Math.floor(Math.random() * weathers.length)) % weathers.length];
    if (this.day > 1) {
      this.eventBanner = { id: 'tide', timer: 4.2 };
    }
    // 《对马岛之魂》式入场电影水墨景题卡（3.4 秒优雅淡入淡出）
    this.sceneTitleCard = { title: WATERS[this.waterIdx].name, sub: WATERS[this.waterIdx].subtitle, timer: 3.4, max: 3.4 };

    // 戴夫式深渊补给与环境叙事：古泉氧气喷眼 + 沉水松江古石碑 + 动态天象潮汛变量
    this.vents = [];
    this.steles = [];
    this.raindrops = Array.from({ length: 46 }, () => ({ x: Math.random(), y: Math.random(), len: 10 + Math.random() * 14, spd: 420 + Math.random() * 220 }));
    this.fallingAnchor = null; // 突发意外：顾清远走私船抛下重锚砸向深渊！

    // 重置主角林川于水面乌篷船下
    const entryX = this.w * (this.day === 2 && this.waterIdx === 1 && this.cluesFound.has('clue_rope') ? 0.24 : 0.5);
    this.boat.x = entryX;
    this.diver.x = entryX;
    this.diver.y = this.waterY + 95;
    this.diver.vx = 0;
    this.diver.vy = 0;
    this.diver.maxO2 = 100 + this.bonusO2 + boatDef.maxO2Bonus;
    this.diver.o2 = this.diver.maxO2;
    this.diver.carry = [];
    this.diver.carryMax = boatDef.carryMax;
    this.diver.dashTimer = 0;
    this.diver.dashCd = 0;
    this.diver.invuln = 1.0;
    this.diver.afterimages = [];
    this.cameraY = 0;

    this._rollBounty();
    this._populateWaters();
    this.running = true;
    this._emitHud();
  }

  switchWaterLive(waterIdx) {
    this.waterIdx = waterIdx;
    this.hooks = [];
    this.nets = [];
    this._populateWaters();
    this.sceneTitleCard = { title: WATERS[waterIdx].name, sub: WATERS[waterIdx].subtitle, timer: 3.0, max: 3.0 };
    this._emitHud();
  }

  _rollBounty() {
    this.bountyRefreshTimer = 0;
    const isEn = getLang() === 'en';
    const pools = [
      { kind: 'fish', title: isEn ? 'Feast Order: Catch 3 Perch & Bank' : '雅宴急单：活捕 3 条四鳃鲈并带回船', need: 3, progress: 0, reward: 520, done: false },
      { kind: 'relic', title: isEn ? 'Heritage Order: Raise 2 Sunken Relics' : '护宝急令：深潜打捞 2 件沉水文物', need: 2, progress: 0, reward: 680, done: false },
      { kind: 'orb', title: isEn ? 'Naval Drill: Strike 1 Ming Bronze Gong' : '水师试锣：敲响 1 面嘉靖水师铜锣', need: 1, progress: 0, reward: 460, done: false },
    ];
    this.bounty = pools[(this.day - 1 + Math.floor(Math.random() * 2)) % pools.length];
  }

  _advanceBounty(kind) {
    if (!this.bounty || this.bounty.done || this.bounty.kind !== kind) return;
    this.bounty.progress += 1;
    if (this.bounty.progress >= this.bounty.need) {
      this.bounty.done = true;
      this.bountiesCompleted += 1;
      this.score += this.bounty.reward;
      this.nightScore += this.bounty.reward;
      this.audio.playSynergy();
      this.shake = 10;
      this.spawnPopup(this.diver.x, this.diver.y - 68, `✦ 悬赏完成！+${this.bounty.reward}两 ✦`, '#ffe078', 24);
      this.bountyRefreshTimer = 2.4;
    }
  }

  _waterBiome() {
    // 四大松江水域截然不同的水下光影色调、特效与生态分布！
    const biomes = [
      {
        // 0: 仓城古渡（暖琥珀江水 + 水下大仓桥墩与明代漕运沉船底图！）
        underwaterBg: 'assets/underwater_cangcheng.jpg',
        top: '#184b44', mid: '#0b2626', bot: '#040d0f',
        ray: 'rgba(255, 214, 136, 0.16)', caustic: 'rgba(255, 224, 152, 0.08)',
        ruinAlpha: 0.64, plankton: 'rgba(255, 222, 148, ',
        relics: ['wine', 'mirror', 'wine', 'mirror', 'pottery'], relicCount: 9,
        fishCount: 11, kingCount: 2, orbCount: 2, lanternCount: 5, chestCount: 3, timberCount: 5,
        currentLines: false, starParticles: false,
      },
      {
        // 1: 秀野秘潭（清冽碧翠急流河床与迎浪水草底图 + 四鳃鲈与黄金鲈王爆发！）
        underwaterBg: 'assets/underwater_xiuye.jpg',
        top: '#0c5c5e', mid: '#053139', bot: '#021218',
        ray: 'rgba(116, 250, 232, 0.18)', caustic: 'rgba(130, 255, 240, 0.10)',
        ruinAlpha: 0.66, plankton: 'rgba(140, 255, 242, ',
        relics: ['scroll', 'mirror', 'wine'], relicCount: 6,
        fishCount: 20, kingCount: 6, orbCount: 3, lanternCount: 3, chestCount: 1, timberCount: 2,
        currentLines: true, starParticles: false,
      },
      {
        // 2: 广富林沉城（幽邃靛蓝远古水色 + 广富林沉水石牌坊遗址底图！）
        underwaterBg: 'assets/underwater_ruins.jpg',
        top: '#123660', mid: '#071a38', bot: '#020814',
        ray: 'rgba(126, 214, 255, 0.17)', caustic: 'rgba(140, 220, 255, 0.085)',
        ruinAlpha: 0.66, plankton: 'rgba(154, 228, 255, ',
        relics: ['yucong', 'pottery', 'yucong', 'pottery', 'scroll'], relicCount: 13,
        fishCount: 10, kingCount: 2, orbCount: 2, lanternCount: 4, chestCount: 2, timberCount: 4,
        currentLines: false, starParticles: false,
      },
      {
        // 3: 佘山星潭（紫金星夜深渊 + 沉水宋塔飞檐与青铜浑天仪底图！）
        underwaterBg: 'assets/underwater_sheshan.jpg',
        top: '#2a2258', mid: '#131032', bot: '#050512',
        ray: 'rgba(218, 178, 255, 0.19)', caustic: 'rgba(224, 188, 255, 0.095)',
        ruinAlpha: 0.68, plankton: 'rgba(244, 206, 255, ',
        relics: ['yucong', 'scroll', 'pottery', 'mirror'], relicCount: 11,
        fishCount: 15, kingCount: 5, orbCount: 4, lanternCount: 4, chestCount: 3, timberCount: 3,
        currentLines: false, starParticles: true,
      },
    ];
    return biomes[this.waterIdx % biomes.length];
  }

  _populateWaters() {
    this.entities = [];
    const W = this.w;
    const wy = this.waterY;
    const deep = this.worldH - wy;
    const relicScale = 1 + this.build.relicScaleBonus;
    const biome = this._waterBiome();
    const ridgeApproach = this.day === 2 && this.waterIdx === 1 && this.cluesFound.has('clue_rope');
    const ridgeVent = ridgeApproach ? { x: W * 0.24, y: wy + deep * 0.36, r: 50, ridge: true } : null;
    const ropeSpot = this.day === 1 && this.waterIdx === 0 && !this.cluesFound.has('clue_rope')
      ? { x: W * 0.73, y: wy + deep * 0.19 }
      : null;

    // 防重叠空间布点辅助（手绘关卡级排布：绝不让文物、官匣、石碑、气眼互相叠字！）
    const placed = [];
    if (ridgeVent) placed.push(ridgeVent);
    if (ropeSpot) placed.push(ropeSpot);
    const findSpot = (minX, maxX, minY, maxY, minDist = 96) => {
      for (let tries = 0; tries < 28; tries++) {
        const x = minX + Math.random() * Math.max(20, maxX - minX);
        const y = minY + Math.random() * Math.max(20, maxY - minY);
        if (placed.every((p) => Math.hypot(p.x - x, p.y - y) >= minDist)) {
          placed.push({ x, y });
          return { x, y };
        }
      }
      const fallback = { x: minX + Math.random() * Math.max(20, maxX - minX), y: minY + Math.random() * Math.max(20, maxY - minY) };
      placed.push(fallback);
      return fallback;
    };

    // 7. 先布设深渊「古泉气眼」与「沉水松江古石碑」作为关卡锚点
    const v1 = findSpot(W * 0.20, W * 0.38, wy + deep * 0.52, wy + deep * 0.62, 130);
    const v2 = findSpot(W * 0.62, W * 0.80, wy + deep * 0.78, wy + deep * 0.88, 130);
    this.vents = [
      { x: v1.x, y: v1.y, r: 46 },
      { x: v2.x, y: v2.y, r: 48 },
    ];
    if (ridgeVent) this.vents.push(ridgeVent);

    // 8 座不重复松江真实史料古碑（随四大水域切换！）
    const STELE_BY_WATER = [
      [
        { title: '明嘉靖·大仓桥（永丰桥）碑', text: '始建于明嘉靖年间，五孔石拱跨市河，昔年苏松漕粮皆经此桥转运京师。' },
        { title: '明代·水次西仓漕规碑', text: '碑铭“水次西仓岁储漕米数十万石”，大仓桥北岸曾是江南第一粮仓重地。' },
      ],
      [
        { title: '清乾隆·秀野四鳃鲈御碑', text: '《松江府志》载“巨口细鳞，唯秀野桥下独具四鳃”，乾隆南巡赞为江南第一名鱼。' },
        { title: '云间·秀野急流古渡碑', text: '秀野桥下河床骤深、咸淡暗流交汇，乃松江四鳃鲈秋末溯游产卵的天然秘潭。' },
      ],
      [
        { title: '广富林·良渚玉礼遗址碑', text: '四千年前良渚先民于此设坛祭祀，出土玉琮、黑陶鼎，实证“先有松江府，后有上海滩”。' },
        { title: '广富林·新石器地层界碑', text: '1958 年因开挖河道偶然发现，沉水地层叠压崧泽、良渚、广富林三代古文化。' },
      ],
      [
        { title: '北宋熙宁·松江方塔碑', text: '北宋熙宁年间（1068—1094）兴圣教寺九级砖木方塔，飞檐斗拱为江南宋塔之冠。' },
        { title: '光绪廿六年·西佘山天文台碑', text: '1900 年建于西佘山巅，装备远东最大双筒折射望远镜，百年守望松江九峰星夜。' },
      ],
    ];
    const steleLore = STELE_BY_WATER[this.waterIdx % STELE_BY_WATER.length];
    const st1 = findSpot(W * 0.14, W * 0.30, wy + deep * 0.30, wy + deep * 0.42, 130);
    const st2 = findSpot(W * 0.70, W * 0.86, wy + deep * 0.66, wy + deep * 0.78, 130);
    this.steles = [
      { x: st1.x, y: st1.y, discovered: false, ...steleLore[0] },
      { x: st2.x, y: st2.y, discovered: false, ...steleLore[1] },
    ];

    // 1. 中深层松江传世文物（按 4 大水域专属史料池分配，严格防重叠！）
    // 首夜开局 3 秒钩子：在乌篷船正下方 6m 浅水区必刷 1 件「云间青铜古镜」，评委/新玩家下水一眼即见、一击即爽！
    if (this.day === 1 && this.waterIdx === 0) {
      const mDef = RELICS.mirror;
      const gx = Math.min(W - 110, Math.max(110, W * 0.5 + 96));
      const gy = wy + 152;
      placed.push({ x: gx, y: gy });
      this.entities.push({
        kind: 'relic',
        relicId: 'mirror',
        name: mDef.name,
        x: gx,
        y: gy,
        radius: Math.round(mDef.radius * relicScale),
        weight: mDef.weight,
        value: mDef.value,
        color: mDef.color,
        vx: 0,
        phase: 0.4,
        caught: false,
      });
    }
    const relicPool = biome.relics;
    const relicCount = biome.relicCount + (this.weather?.extraRelics || 0);
    for (let i = 0; i < relicCount; i++) {
      const bandMin = i < 3 ? 0.26 : 0.48;
      const bandMax = i < 3 ? 0.48 : 0.90;
      const pos = findSpot(95, W - 95, wy + deep * bandMin, wy + deep * bandMax, 102);
      const depthBand = (pos.y - wy) / deep;
      const id = relicPool[i % relicPool.length];
      const def = RELICS[id];
      this.entities.push({
        kind: 'relic',
        relicId: id,
        name: def.name,
        x: pos.x,
        y: pos.y,
        radius: Math.round(def.radius * relicScale),
        weight: def.weight,
        value: Math.round(def.value * (1 + this.waterIdx * 0.16 + depthBand * 0.35)),
        color: def.color,
        vx: 0,
        phase: Math.random() * Math.PI * 2,
        caught: false,
      });
    }

    // 2. 浅中深层游动四鳃鲈与黄金鲈王（秀野秘潭鱼群爆发，广富林侧重文物！）
    // v89 每片水域必刷 1 件「十二年旧案关键证物」（尚未收集时），推动实机探案剧情！
    const clueDef = CASE_CLUES.find((c) => c.waterIdx === this.waterIdx);
    if (clueDef && !this.cluesFound.has(clueDef.id)) {
      const cpos = ropeSpot || findSpot(120, W - 120, wy + deep * 0.42, wy + deep * 0.82, 96);
      this.entities.push({
        kind: 'clue',
        clueId: clueDef.id,
        name: clueDef.name,
        x: cpos.x,
        y: cpos.y,
        radius: 26,
        weight: 1.05,
        value: 320,
        color: '#ff6e54',
        vx: 0,
        phase: Math.random() * Math.PI * 2,
        caught: false,
      });
    }
    // v89 第 2~4 夜刷新顾清远走私暗船水下暗雷（触碰扣氧，蓄力鱼叉/无敌冲刺可引爆震鱼爆银！）
    if (this.waterIdx >= 1) {
      const mineCount = this.waterIdx >= 2 ? 2 : 1;
      for (let m = 0; m < mineCount; m++) {
        const mpos = findSpot(130, W - 130, wy + deep * 0.36, wy + deep * 0.78, 120);
        this.entities.push({
          kind: 'mine',
          name: '走私暗船水雷',
          x: mpos.x,
          y: mpos.y,
          radius: 24,
          weight: 1.0,
          value: 180,
          color: '#ff4d3d',
          vx: 0,
          phase: m * 2.1,
          caught: false,
        });
      }
    }

    // v98 42m 深渊隐藏彩蛋「广富林千年沉水古钟」（敲响获 10 秒无限氧气文脉护体 + 260两！）
    const bpos = findSpot(160, W - 160, wy + deep * 0.85, wy + deep * 0.92, 90);
    this.entities.push({
      kind: 'bell',
      name: '广富林千年古钟',
      x: bpos.x,
      y: bpos.y,
      radius: 30,
      weight: 2.0,
      value: 260,
      color: '#ffe08a',
      vx: 0,
      phase: 0,
      rung: false,
      caught: false,
    });

    // v102 祥瑞「赤金四鳃鲤皇」奇遇鱼（中层巡游拖曳金尘，捕中立爆 680两 + 满氧 + 黄金狂潮！）
    this.entities.push({
      kind: 'fish',
      relicId: 'perch',
      name: '祥瑞赤金四鳃鲤皇',
      isKing: true,
      isLuckyCarp: true,
      x: Math.random() > 0.5 ? 90 : W - 90,
      y: wy + deep * 0.36,
      radius: 26,
      weight: 0.9,
      value: 680,
      color: '#ffe066',
      vx: (Math.random() > 0.5 ? 1 : -1) * 145,
      phase: 0,
      stunned: 0,
      caught: false,
    });

    const fishCount = biome.fishCount + (this.weather?.extraKings || 0);
    for (let i = 0; i < fishCount; i++) {
      const isKing = i < biome.kingCount + this.build.extraKingFish + (this.weather?.extraKings || 0);
      const dir = Math.random() > 0.5 ? 1 : -1;
      const band = 0.10 + Math.random() * 0.68;
      this.entities.push({
        kind: 'fish',
        relicId: 'perch',
        name: isKing ? '黄金四鳃鲈王' : '秀野四鳃鲈',
        isKing,
        x: 60 + Math.random() * (W - 120),
        y: wy + deep * band,
        radius: isKing ? 28 : 20,
        weight: isKing ? 1.15 : 0.85,
        value: isKing ? 440 : 190,
        color: isKing ? '#ffd166' : '#74e8de',
        vx: dir * (isKing ? 125 : 75 + Math.random() * 55),
        phase: Math.random() * Math.PI * 2,
        stunned: 0,
        caught: false,
      });
    }

    // 3. 明代嘉靖水师震水铜锣（按水域数量差异化！）
    for (let i = 0; i < biome.orbCount; i++) {
      this.entities.push({
        kind: 'orb',
        name: '水师铜锣',
        x: W * (0.18 + (i / Math.max(1, biome.orbCount)) * 0.64) + (Math.random() - 0.5) * 60,
        y: wy + deep * (0.28 + (i % 3) * 0.22),
        radius: 21,
        weight: 0.7,
        value: 180,
        color: '#ffcf6b',
        vx: (i % 2 === 0 ? 1 : -1) * 34,
        phase: i * 1.9,
        caught: false,
      });
    }

    // 4. 松江荷花河灯（仓城古渡最多！）
    for (let i = 0; i < biome.lanternCount; i++) {
      this.entities.push({
        kind: 'jelly',
        name: '荷花河灯 +氧',
        x: 100 + Math.random() * (W - 200),
        y: wy + deep * (0.20 + (i / biome.lanternCount) * 0.62),
        radius: 20,
        weight: 0.5,
        value: 150,
        color: '#ffcf70',
        vx: (i % 2 === 0 ? 1 : -1) * 28,
        phase: i * 1.4,
        caught: false,
      });
    }

    // 5. 明代水次西仓铁箍漕粮官匣（仓城与佘山最多！）
    for (let i = 0; i < biome.chestCount; i++) {
      const cp = findSpot(W * 0.18, W * 0.82, wy + deep * 0.58, wy + deep * 0.88, 115);
      this.entities.push({
        kind: 'turtle',
        name: '铁箍官匣(需蓄力)',
        x: cp.x,
        y: cp.y,
        radius: 27,
        weight: 1.5,
        value: 680,
        color: '#b8c4c8',
        vx: 0,
        phase: i * 2.2,
        caught: false,
      });
    }

    // 6. 沉船古木暗障
    for (let i = 0; i < biome.timberCount; i++) {
      this.entities.push({
        kind: 'timber',
        name: '古船沉木',
        x: 110 + Math.random() * (W - 220),
        y: wy + deep * (0.32 + (i / Math.max(1, biome.timberCount)) * 0.48),
        radius: 26,
        weight: 2.2,
        value: 35,
        color: '#73533d',
        vx: (i % 2 === 0 ? 1 : -1) * 14,
        phase: Math.random() * 6,
        caught: false,
      });
    }
  }

  _spawnBoss() {
    this.bossSpawned = true;
    this.bossBannerTimer = 4.0;
    const fromLeft = Math.random() > 0.5;
    this.boss = {
      x: fromLeft ? 90 : this.w - 90,
      y: Math.min(this.worldH - 180, Math.max(this.waterY + 260, this.diver.y + 80)),
      vx: (fromLeft ? 1 : -1) * 120,
      vy: 0,
      hp: 3,
      maxHp: 3,
      radius: 48,
      hitFlash: 0,
      state: 'patrol', // 'patrol' | 'telegraph' | 'charge' | 'winded'
      stateTimer: 3.2,
      chargeAngle: 0,
      weakWindow: 0,
    };
    this.audio.playSynergy();
    this.shake = 12;
  }

  _triggerRandomEvent() {
    this.eventTriggered = true;
    const roll = Math.random();
    if (roll < 0.22) {
      this.activeEvent = {
        kind: 'vortex',
        timer: 10,
        x: this.w * (0.28 + Math.random() * 0.44),
        y: this.waterY + (this.worldH - this.waterY) * 0.45,
        r: 190,
      };
      this.eventBanner = { id: 'vortex', timer: 4.0 };
      if (this.cb.onLiveCallout) this.cb.onLiveCallout('shenbo', '小心！仓城暗流起漩涡了，按空格冲刺脱身，顺手撒网捞鱼！');
    } else if (roll < 0.44) {
      this.activeEvent = { kind: 'chests', timer: 12 };
      for (let i = 0; i < 3; i++) {
        this.entities.push({
          kind: 'chest',
          name: '沉船官银箱',
          x: this.w * (0.22 + i * 0.28),
          y: this.waterY + (this.worldH - this.waterY) * (0.48 + i * 0.14),
          radius: 26,
          weight: 1.0,
          value: 560,
          color: '#ffd166',
          vx: 0,
          phase: i * 1.4,
          caught: false,
        });
      }
      this.eventBanner = { id: 'chests', timer: 4.0 };
      if (this.cb.onLiveCallout) this.cb.onLiveCallout('suwanqing', '林小哥！底泥掀出三只明代官银箱，快潜下去捞满回船！');
    } else if (roll < 0.64) {
      // 新增意外 4：顾清远走私船抛下生锈铁锚砸向深渊，砸起淤泥露出稀世玉琮！
      this.fallingAnchor = { x: Math.max(140, Math.min(this.w - 140, this.diver.x + (Math.random() - 0.5) * 140)), y: this.waterY - 20, vy: 340, landed: false, timer: 7.5 };
      this.eventBanner = { id: 'anchor', timer: 4.2 };
      if (this.cb.onLiveCallout) this.cb.onLiveCallout('guqingyuan', '哼，想在我眼皮底下捞宝？先接住这门铁锚再说！');
    } else if (roll < 0.82) {
      // 新增意外 5：大仓桥百姓放河灯祈福，5 盏荷花河灯飘落续航拉满！
      for (let i = 0; i < 5; i++) {
        this.entities.push({
          kind: 'jelly',
          name: '祈福荷花河灯 +氧',
          x: this.w * (0.14 + i * 0.18),
          y: this.waterY + 120 + (i % 2) * 140,
          radius: 21,
          weight: 0.5,
          value: 180,
          color: '#ffcf70',
          vx: (i % 2 === 0 ? 1 : -1) * 24,
          phase: i * 1.3,
          caught: false,
        });
      }
      this.eventBanner = { id: 'lanterns', timer: 4.2 };
      if (this.cb.onLiveCallout) this.cb.onLiveCallout('suwanqing', '听！大仓桥上百姓放河灯祈福了，顺手捞几盏补足氧气！');
    } else {
      this.activeEvent = { kind: 'storm', timer: 10 };
      this.lightningFlash = 1.0;
      for (let i = 0; i < 4; i++) {
        this.entities.push({
          kind: 'fish',
          relicId: 'perch',
          name: '雷雨黄金鲈王',
          isKing: true,
          x: i % 2 === 0 ? 80 : this.w - 80,
          y: this.waterY + 180 + i * 110,
          radius: 28,
          weight: 1.0,
          value: 460,
          color: '#ffe078',
          vx: (i % 2 === 0 ? 1 : -1) * 145,
          phase: i,
          stunned: 0,
          caught: false,
        });
      }
      this.eventBanner = { id: 'storm', timer: 4.0 };
      if (this.cb.onLiveCallout) this.cb.onLiveCallout('linchuan', '雷雨来了，正是四鳃鲈王活跃的时辰！准备鱼叉与撒网！');
    }
    this.audio.playSynergy();
    this.shake = 10;
  }

  toggleWeapon() {
    if (!this.running) return;
    this.weapon = this.weapon === 'harpoon' ? 'net' : 'harpoon';
    this.charging = false;
    this.charge = 0;
    this.chargeReadyPlayed = false;
    this.audio.playWoodClick(this.weapon === 'net' ? 1.25 : 0.9);
    if (this.tutStep === 1) this.tutStep = 2;
    this.spawnPopup(
      this.diver.x,
      this.diver.y - 44,
      this.weapon === 'net' ? '🕸 已切换：江南撒网（范围群捕）' : '⚓ 已切换：360° 青铜鱼叉（蓄力穿刺）',
      this.weapon === 'net' ? '#75ffea' : '#ffe296',
      17
    );
    this._emitHud();
  }

  // 黑帝斯式零前摇水下冲刺闪避（Space / 右键）
  triggerDash() {
    if (!this.running || this.diver.dashCd > 0) return;
    let dx = 0;
    let dy = 0;
    if (this.keys.a || this.keys.arrowleft) dx -= 1;
    if (this.keys.d || this.keys.arrowright) dx += 1;
    if (this.keys.w || this.keys.arrowup) dy -= 1;
    if (this.keys.s || this.keys.arrowdown) dy += 1;
    if (dx === 0 && dy === 0) {
      dx = Math.cos(this.diver.aimAngle);
      dy = Math.sin(this.diver.aimAngle);
    } else {
      const mag = Math.hypot(dx, dy) || 1;
      dx /= mag;
      dy /= mag;
    }
    this.diver.vx = dx * 680;
    this.diver.vy = dy * 680;
    this.diver.dashTimer = 0.22;
    this.diver.dashCd = +(0.75 * (this.build.dashCdMult || 1)).toFixed(2);
    this.diver.o2 = Math.max(0, Math.min(this.diver.maxO2, this.diver.o2 + (this.build.dashO2Heal || 0) - 4));
    // v100 冲刺破水空化环爆发 + 水下破浪喷流音效！
    this.audio.playDashSplash?.();
    this.spawnShockwave(this.diver.x, this.diver.y, 'rgba(130, 252, 240, 0.85)', 86);
    this.spawnSplash(this.diver.x, this.diver.y, 12, '#a8faf2');
    this.diver.invuln = 0.36;
    this.audio.playSonar();
    this.spawnSplash(this.diver.x, this.diver.y, 16, '#8ff7ee');
    if (this.tutStep === 1) this.tutStep = 2;
  }

  // v66：鼠标与水下/水面元素的直觉物理与悬停交互（拨水尾迹 + 惊鱼/拨灯 + 悬停磁吸检视 + 点碑/点船直触）
  onPointerMove(x, y) {
    const dx = x - this.lastMouse.x;
    const dy = y - this.lastMouse.y;
    const spd = Math.hypot(dx, dy);
    this.mouse.x = x;
    this.mouse.y = y;
    this.mouse.active = true;
    this.lastMouse.x = x;
    this.lastMouse.y = y;

    const wx = x;
    const wy = y + this.cameraY;

    // 1. 手指划水微光尾迹 + 惊鱼/拨灯真实物理互动
    if (wy > this.waterY + 8 && spd > 5) {
      if (this.mouseTrail.length < 36) {
        this.mouseTrail.push({
          x: wx + (Math.random() - 0.5) * 6,
          y: wy + (Math.random() - 0.5) * 6,
          vx: dx * 0.18 + (Math.random() - 0.5) * 12,
          vy: dy * 0.18 - 10,
          r: Math.min(5.2, 1.8 + spd * 0.08),
          life: 0.45,
          maxLife: 0.45,
        });
      }
      if (spd > 13) {
        for (const e of this.entities) {
          if (e.caught) continue;
          const dist = Math.hypot(e.x - wx, e.y - wy);
          if (e.kind === 'fish' && dist < 72) {
            const awayX = (e.x - wx) / Math.max(1, dist);
            e.vx = awayX * (120 + Math.random() * 55);
            e.phase += 0.9;
            if (Math.random() < 0.35) {
              this.spawnSplash(e.x, e.y, 4, '#a2f7ee');
              if (this.audio.playWaterDart) this.audio.playWaterDart();
            }
          } else if (e.kind === 'jelly' && dist < 60) {
            e.phase += 0.55;
            if (Math.random() < 0.45) {
              this.spawnSplash(e.x, e.y, 3, '#ffe294');
              if (this.audio.playLanternChime) this.audio.playLanternChime();
            }
          }
        }
      }
    }

    // 2. 悬停目标检测（Boss / 水下文物鱼群 / 古石碑 / 气眼 / 水面乌篷船）
    const prevRef = this.hoveredTarget ? this.hoveredTarget.ref : null;
    const next = this._pickHoverTarget(wx, wy);
    this.hoveredTarget = next;
    if (next && next.ref !== prevRef && this.audio.playHoverTick) {
      this.audio.playHoverTick();
    }
    this.canvas.style.cursor = next ? 'pointer' : (this.running ? 'crosshair' : 'default');
  }

  _pickHoverTarget(wx, wy) {
    const isEn = getLang() === 'en';
    if (this.boss) {
      const b = this.boss;
      if (Math.hypot(b.x - wx, b.y - wy) < 62) {
        return {
          kind: 'boss',
          ref: b,
          x: b.x,
          y: b.y,
          r: 58,
          title: isEn ? 'Giant Four-Gilled Perch King' : '秀野巨型四鳃鲈皇',
          sub: isEn ? `HP ${b.hp}/3 · Harpoon or Dash-Counter` : `血量 ${b.hp}/3 · 鱼叉/趁破绽暴击`,
        };
      }
    }
    for (let i = this.entities.length - 1; i >= 0; i--) {
      const e = this.entities[i];
      if (e.caught || e.kind === 'timber') continue;
      const hitR = Math.max(30, (e.radius || 24) + 14);
      if (Math.hypot(e.x - wx, e.y - wy) <= hitR) {
        let title = e.name;
        let sub = '';
        if (e.kind === 'relic') {
          title = isEn ? (RELIC_NAMES_EN[e.relicId] || e.name) : e.name;
          sub = isEn ? `${e.value} Ag · Click to Harpoon` : `估价 ${e.value}两 · 点击射鱼叉打捞`;
        } else if (e.kind === 'turtle') {
          title = isEn ? 'Ming Iron-Bound Chest' : '明代铁箍官匣';
          sub = isEn ? 'Hold L-Click to Charge & Crack' : '长按左键蓄力破甲撬开';
        } else if (e.kind === 'chest') {
          title = isEn ? 'Sunken Silver Coffer' : '明代沉船官银箱';
          sub = isEn ? `${e.value} Ag · Click to Harpoon` : `估价 ${e.value}两 · 点击打捞`;
        } else if (e.kind === 'orb') {
          title = isEn ? 'Ming Naval Bronze Gong' : '嘉靖水师铜锣';
          sub = isEn ? 'Hit to Ring Shockwave & Stun Fish' : '击响震波惊鱼 · 收益翻倍';
        } else if (e.kind === 'jelly') {
          title = isEn ? 'Songjiang Lotus Lantern' : '仓城荷花河灯';
          sub = isEn ? '+5s Time · +38% O₂' : '航时 +5秒 · 补氧 +38%';
        } else if (e.kind === 'clue') {
          const knownClue = CASE_CLUES.find((clue) => clue.id === e.clueId);
          title = isEn ? knownClue?.nameEn || e.name : e.name;
          sub = e.clueId === 'clue_rope'
            ? (isEn ? 'Harpoon, then deliver to Shen · 320 Ag' : '鱼叉打捞，交回船上 · 320 两')
            : (isEn ? 'Harpoon to recover evidence' : '用鱼叉打捞证物');
        } else if (e.kind === 'mine') {
          title = isEn ? '💣 Smuggler Underwater Mine' : '💣 顾清远暗船水下暗雷';
          sub = isEn ? 'Avoid! Or Charged Harpoon to Detonate & Stun Fish' : '勿碰！长按蓄力鱼叉引爆可震晕鱼群爆银！';
        } else if (e.kind === 'bell') {
          title = isEn ? '🔔 Ancient Guangfulin Bell (42m Secret)' : '🔔 广富林千年沉水古钟（深渊彩蛋）';
          sub = isEn ? 'Ring for 10s Infinite O₂ Blessing + 260 Ag!' : '鱼叉敲响获 10 秒「文脉护体」无限氧气 +260两！';
        } else if (e.kind === 'fish') {
          title = isEn ? (e.isKing ? 'Golden Perch King' : 'Four-Gilled Perch') : e.name;
          sub = isEn ? `${e.value} Ag · Q Cast Net / Harpoon` : `估价 ${e.value}两 · 鱼叉或 Q 撒网`;
        }
        if (this._isBasketLoot(e) && !this._hasBasketSpace()) {
          sub = isEn ? 'Basket full · Return to the boat to unload' : '渔篓已满 · 返回船底卸货';
        }
        return { kind: e.kind, ref: e, x: e.x, y: e.y, r: hitR - 6, title, sub };
      }
    }
    for (const st of this.steles) {
      if (Math.hypot(st.x - wx, st.y - wy) < 46) {
        return {
          kind: 'stele',
          ref: st,
          x: st.x,
          y: st.y,
          r: 42,
          title: isEn ? 'Songjiang Historical Stele' : st.title,
          sub: isEn ? (st.discovered ? 'Surveyed ✓ · Click to Re-read' : 'Click to Inspect Inscription (+120 Ag)') : (st.discovered ? '已勘察 ✓ · 点击重读碑文' : '点击直接勘察松江史料碑文 (+120两)'),
        };
      }
    }
    for (const v of this.vents) {
      if (Math.hypot(v.x - wx, v.y - wy) < 48) {
        return {
          kind: 'vent',
          ref: v,
          x: v.x,
          y: v.y,
          r: 36,
          title: isEn ? 'Abyssal O₂ Bubble Vent' : '广富林古泉气眼',
          sub: isEn ? 'Swim through bubbles to refill O₂' : '游入气泡柱持续补满氧气',
        };
      }
    }
    if (Math.hypot(this.boat.x - wx, (this.waterY - 22) - wy) < 88) {
      return {
        kind: 'boat',
        ref: this.boat,
        x: this.boat.x,
        y: this.waterY - 18,
        r: 68,
        title: isEn ? 'Wupeng Mother Boat' : '仓城乌篷母船',
        sub: isEn ? 'Click for Return Beacon · Swim up to Bank Loot' : '点击鸣铃开启归航导引 · 游回船底卸货补氧',
      };
    }
    return null;
  }

  beginPress() {
    if (!this.running) return;
    this.audio.unlock();
    const wx = this.mouse.x;
    const wy = this.mouse.y + this.cameraY;
    this.hoveredTarget = this._pickHoverTarget(wx, wy);

    // 直接点击环境物（青石古碑 / 水面乌篷船）触发沉浸交互，不误耗鱼叉！
    if (this.hoveredTarget && this.hoveredTarget.kind === 'stele') {
      const st = this.hoveredTarget.ref;
      const isEn = getLang() === 'en';
      const first = !st.discovered;
      st.discovered = true;
      if (first) {
        this.score += 120;
        this.nightScore += 120;
        this._spawnCoins(st.x, st.y, 4);
      }
      this.spawnShockwave(st.x, st.y, '#ffe08a', 150);
      this.spawnSplash(st.x, st.y, 16, '#ffe08a');
      this.audio.playSynergy();
      this.spawnPopup(
        st.x,
        st.y - 44,
        isEn ? (first ? '📜 Stele Inscribed! +120 Ag' : '📜 Ancient Stele Reviewed') : (first ? `📜 勘察古碑「${st.title}」+120两` : `📜 重温「${st.title}」`),
        '#ffe294',
        18
      );
      if (this.cb.onLiveCallout) {
        this.cb.onLiveCallout('chenlao', isEn ? `Songjiang Historical Inscription recorded at ${WATERS[this.waterIdx].name}.` : `${st.title}：${st.text}`);
      }
      this._checkGoal();
      this._emitHud();
      return;
    }

    if (this.hoveredTarget && this.hoveredTarget.kind === 'boat') {
      this.boat.rock = 0.13;
      this.boatGuideTimer = 4.0;
      this.spawnShockwave(this.boat.x, this.waterY - 12, '#ffe08a', 120);
      this.spawnSplash(this.boat.x, this.waterY - 4, 12, '#ffe594');
      this.audio.playHit(true, 1);
      this.spawnPopup(
        this.boat.x,
        this.waterY - 44,
        getLang() === 'en' ? '🔔 Boat Lantern Beacon Active — Swim Up to Bank!' : '🔔 船头铜铃鸣响 · 归航金线已点亮！',
        '#ffe08a',
        18
      );
      return;
    }

    // 电影级水下点击折射双水环（每次瞄准点击都有真实水体互动波纹！）
    this.spawnShockwave(wx, wy, 'rgba(130, 248, 238, 0.65)', 54);
    if (this.weapon === 'net') {
      this._throwNet();
      return;
    }
    if (this.hooks.length > 0) return;
    this.charging = true;
    this.charge = 0;
  }

  releasePress() {
    if (!this.running || !this.charging) return;
    const charged = this.charge >= 0.72;
    this.charging = false;
    this.charge = 0;
    this.chargeReadyPlayed = false;
    if (this.ghostHint) this.ghostHint.fired = true;
    this.fireHook(charged);
  }

  _getNetCast() {
    const dx = this.mouse.x - this.diver.x;
    const aimY = Math.max(this.waterY + 30, Math.min(this.worldH - 40, this.mouse.y + this.cameraY));
    const dy = aimY - this.diver.y;
    const reach = Math.min(1, 340 / (Math.hypot(dx, dy) || 1));
    return {
      tx: this.diver.x + dx * reach,
      ty: this.diver.y + dy * reach,
      radius: Math.round(118 * this.build.netRadiusMul),
    };
  }

  _throwNet() {
    if (this.nets.length >= 2) return;
    this.nets.push({
      sx: this.diver.x,
      sy: this.diver.y,
      x: this.diver.x,
      y: this.diver.y,
      ...this._getNetCast(),
      t: 0,
      dur: 0.34,
      expanded: false,
      fade: 0.45,
    });
    if (this.ghostHint) this.ghostHint.fired = true;
    this.audio.playSonar();
  }

  fireHook(charged = false) {
    if (!this.running || this.hooks.length > 0) return;
    this.audio.unlock();
    const { angle: baseAngle } = this._getHarpoonAim();
    const angles = this.build.twinHook ? [baseAngle - 0.14, baseAngle + 0.14] : [baseAngle];
    const spd = this.build.fireSpeed * (charged ? 1.45 : 1.0);

    for (const ang of angles) {
      this.hooks.push({
        x: this.diver.x + Math.cos(ang) * 20,
        y: this.diver.y + Math.sin(ang) * 20,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        angle: ang,
        state: 'shoot',
        caught: null,
        pierced: [],
        charged,
        maxLen: charged ? CHARGED_HARPOON_RANGE : HARPOON_RANGE,
      });
    }
    if (charged) {
      this.audio.playChargeRelease();
      this.shake = 6;
      this.spawnSplash(this.diver.x, this.diver.y, 14, '#ffe082');
    } else {
      if (this.audio.playHarpoonWhoosh) this.audio.playHarpoonWhoosh();
      else this.audio.playWoodClick(1.1);
    }
    if (this.tutStep === 0) this.tutStep = 1;
  }

  _getHarpoonAim() {
    const hovered = this.hoveredTarget;
    const target = hovered && !hovered.ref?.caught && HARPOON_TARGETS.has(hovered.kind) ? hovered : null;
    const dx = (target ? target.x : this.mouse.x) - this.diver.x;
    const dy = (target ? target.y : this.mouse.y + this.cameraY) - this.diver.y;
    return { angle: Math.atan2(dy, dx), distance: target ? Math.hypot(dx, dy) : 0 };
  }

  triggerSonarSkill() {
    if (!this.running || this.skillCd > 0) return;
    this.audio.unlock();
    const duration = 4.2;
    const recovery = this.skillMaxCd - duration;
    this.skillCd = duration + recovery * this.build.skillCdMul;
    this.bulletTime = duration;
    this.shake = 7;
    this.spawnShockwave(this.diver.x, this.diver.y, '#72fff0', 360);
    this.spawnPopup(this.diver.x, this.diver.y - 54, '✦ 凝神慢镜！水下时间骤慢 ✦', '#80ffef', 22);
    for (const e of this.entities) {
      if (e.kind === 'fish' && !e.caught && Math.hypot(e.x - this.diver.x, e.y - this.diver.y) < 420) {
        e.stunned = duration;
      }
    }
    this._emitHud();
  }

  spawnShockwave(x, y, color, maxR = 240) {
    this.shockwaves.push({ x, y, r: 16, maxR, color, alpha: 0.95 });
  }

  spawnSplash(x, y, count = 16, color = '#9ef4eb') {
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 45 + Math.random() * 190;
      this.particles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 20,
        r: 2 + Math.random() * 4,
        color,
        life: 0.42 + Math.random() * 0.4,
        maxLife: 0.82,
      });
    }
  }

  spawnPopup(x, y, text, color = '#ffe594', size = 20) {
    let py = y;
    for (const p of this.popups) {
      if (Math.abs(p.x - x) < 120 && Math.abs(p.y - py) < 28) py -= 28;
    }
    this.popups.push({ x, y: py, text, color, size, life: 1.35, maxLife: 1.35 });
  }

  _spawnCoins(worldX, worldY, count = 7) {
    const sx = worldX;
    const sy = worldY - this.cameraY;
    for (let i = 0; i < count; i++) {
      this.coins.push({
        sx,
        sy,
        cx: sx + (Math.random() - 0.5) * 180,
        cy: sy - 70 - Math.random() * 90,
        tx: this.w - 230,
        ty: 30,
        t: -i * 0.04,
        dur: 0.62 + Math.random() * 0.18,
      });
    }
  }

  _triggerOrbExplosion(ox, oy, isChain = false) {
    this.audio.playSynergy();
    this.shake = isChain ? 18 : 13;
    this.camZoom = isChain ? 1.055 : 1.035;
    this.hitStop = 0.055;
    this.spawnShockwave(ox, oy, isChain ? '#ffe078' : '#72fff0', isChain ? 340 : 250);
    this.spawnSplash(ox, oy, isChain ? 48 : 34, '#ffe078');
    this.spawnPopup(
      ox,
      oy - 22,
      isChain ? '✦ 双锣连环震水！鱼群全晕！✦' : '✦ 水师铜锣震波！惊晕鱼群 ×1.6 ✦',
      isChain ? '#ffe078' : '#75ffea',
      21
    );
    const blastR = isChain ? 420 : 260;
    for (const e of this.entities) {
      if (e.caught || e.kind === 'timber') continue;
      if (Math.hypot(e.x - ox, e.y - oy) < blastR) {
        if (e.kind === 'fish') {
          e.stunned = 5.5;
          e.value = Math.round(e.value * 1.5);
        } else if (e.kind === 'orb' && !isChain) {
          e.caught = true;
          this._triggerOrbExplosion(e.x, e.y, true);
        }
      }
    }
    if (this.boss && Math.hypot(this.boss.x - ox, this.boss.y - oy) < blastR + 40) {
      this._hitBoss(this.boss.x, this.boss.y, true);
    }
  }

  _isBasketLoot(item) {
    return item.kind === 'fish' || item.kind === 'relic' || item.kind === 'chest' || item.kind === 'turtle' || item.clueId === 'clue_rope';
  }

  _hasBasketSpace() {
    return this.diver.carry.length < this.diver.carryMax;
  }

  _showFullBasketHint() {
    if (this.time - this.lastFullBasketHint < 1) return;
    this.lastFullBasketHint = this.time;
    this.spawnPopup(
      this.diver.x,
      this.diver.y - 68,
      getLang() === 'en' ? '⛵ Basket full! Swim up to the boat to unload.' : '⛵ 渔篓已满！游回船底卸货。',
      '#ffcf6b',
      21
    );
  }

  _collectToBasket(item) {
    if (this._isBasketLoot(item) && !this._hasBasketSpace()) {
      this._showFullBasketHint();
      return false;
    }
    item.caught = true;
    if (item.kind === 'jelly') {
      this.timeLeft += 5;
      this.diver.o2 = Math.min(this.diver.maxO2, this.diver.o2 + 38);
      this.audio.playHit(false, this.combo + 1);
      this.spawnPopup(item.x, item.y - 24, getLang() === 'en' ? '🏮 Lotus Lantern! +5s · +38% O₂' : '🏮 荷花河灯！航时 +5秒 · 氧气 +38%', '#ffe294', 20);
      return true;
    }
    if (item.kind === 'orb') {
      this._advanceBounty('orb');
      this._triggerOrbExplosion(item.x, item.y, false);
      return true;
    }
    if (item.kind === 'clue') {
      if (item.clueId === 'clue_rope') {
        this.diver.carry.push({ name: item.name, value: item.value, evidence: item });
        this.audio.playClueDiscovery?.();
        this.spawnShockwave(this.diver.x, this.diver.y, '#ff8e66', 135);
        this._emitHud();
        return true;
      }
      this.cluesFound.add(item.clueId);
      const reward = Math.round(320 * this.build.goldMult);
      this.score += reward;
      this.nightScore += reward;
      this.hitStop = 0.065;
      this.shake = 10;
      this.camZoom = 1.045;
      this._spawnCoins(this.diver.x, this.diver.y, 12);
      this.spawnShockwave(this.diver.x, this.diver.y, '#ff8e66', 260);
      this.spawnSplash(this.diver.x, this.diver.y, 28, '#ffe294');
      this.audio.playClueDiscovery?.();
      this.spawnPopup(
        this.diver.x,
        this.diver.y - 46,
        getLang() === 'en' ? `🔍 Key Evidence Found! +${reward} Ag` : `🔍 关键证物出土「${item.name}」+${reward}两！`,
        '#ffb47a',
        22
      );
      if (this.cb.onClueFound) this.cb.onClueFound(item.clueId);
      this._checkGoal();
      this._emitHud();
      return true;
    }

    this.combo += 1;
    this.maxCombo = Math.max(this.maxCombo, this.combo);
    if (this.build.thunderEvery > 0 && this.combo % this.build.thunderEvery === 0) {
      let hit = false;
      for (const fish of this.entities) {
        if (fish.caught || fish === item || fish.kind !== 'fish') continue;
        if (Math.hypot(fish.x - this.diver.x, fish.y - this.diver.y) > 260) continue;
        fish.stunned = Math.max(fish.stunned || 0, 5.5);
        fish.gongMarked = true;
        hit = true;
      }
      if (hit) {
        this.audio.playGong?.();
        this.spawnShockwave(this.diver.x, this.diver.y, '#ffe078', 260);
        this.spawnPopup(this.diver.x, this.diver.y - 76, getLang() === 'en' ? 'Ming gong · Nearby fish ×2' : '水师鸣锣 · 近处鱼群估价 ×2', '#ffe078', 18);
      }
    }
    // v88 主机级微顿帧（Hitstop）+ 中国五声音阶连击玉磬递增 + 镜头脉冲
    if (item.kind === 'relic' || item.kind === 'chest' || item.kind === 'turtle') {
      this.hitStop = Math.max(this.hitStop, 0.048);
    } else if (item.kind === 'fish' && item.isKing) {
      this.hitStop = Math.max(this.hitStop, 0.032);
    }
    this.audio.playComboChime?.(this.combo);
    // v94 鬼泣/黑帝斯式水下连击里程碑称号播报（×3 破浪 / ×5 惊渊 / ×8 云间神手）
    if (this.combo === 3 || this.combo === 5 || this.combo === 8 || this.combo === 12) {
      const isEn = getLang() === 'en';
      const titles = {
        3: isEn ? '✦ ×3 WAVEBREAKER ✦' : '✦ ×3 破浪连击 ✦',
        5: isEn ? '✦ ×5 ABYSSAL MASTER ✦' : '✦ ×5 惊渊神技 ✦',
        8: isEn ? '✦ ×8 CLOUD-RIVER LEGEND ✦' : '✦ ×8 云间神手 · 冠绝松江 ✦',
        12: isEn ? '✦ ×12 MYTHIC SALVAGER ✦' : '✦ ×12 广富林无双神话 ✦',
      };
      this.spawnShockwave(this.diver.x, this.diver.y, '#ffe078', 220);
      this.spawnPopup(this.diver.x, this.diver.y - 76, titles[this.combo], '#ffe694', 24);
    }
    this.shake = Math.max(this.shake, item.kind === 'relic' ? 7.5 : 3.8);
    this.camZoom = Math.max(this.camZoom, item.kind === 'relic' ? 1.03 : 1.014);
    this.spawnSplash(this.diver.x, this.diver.y, item.kind === 'relic' ? 24 : 12, item.kind === 'relic' ? '#ffe294' : '#8ef7ee');
    if (this.combo >= this.build.feverThreshold && !this.fever) {
      this.fever = true;
      this.feverTimer = 10;
      this.audio.playSynergy();
      this.spawnPopup(this.diver.x, this.diver.y - 62, '🔥 黄金狂潮开启！深潜收益暴涨！', '#ffae52', 23);
    }

    const boatDef = this.currentBoatDef();
    const mult =
      (1 + Math.min(1.5, (this.combo - 1) * 0.16)) *
      (this.fever ? this.build.feverMult : 1.0) *
      this.build.goldMult *
      this.museumMult *
      boatDef.incomeMul *
      (this.weather?.goldMult || 1.0);
    let val = Math.round(item.value * mult * (item.gongMarked ? 2 : 1));
    // v102 祥瑞赤金四鳃鲤皇奇遇奖励 + 铁箍官匣 28% 欧皇双倍暴击！
    if (item.isLuckyCarp) {
      this.diver.o2 = this.diver.maxO2;
      this.fever = true;
      this.feverTimer = Math.max(this.feverTimer, 10);
      this.audio.playLuckyJackpot?.();
      this._spawnCoins(this.diver.x, this.diver.y, 18);
      this.spawnShockwave(this.diver.x, this.diver.y, '#ffe066', 320);
      this.spawnPopup(
        this.diver.x,
        this.diver.y - 68,
        getLang() === 'en' ? `✨ LUCKY GOLDEN CARP! +${val} Ag · Full O₂ & Fever! ✨` : `✨ 祥瑞赤金鲤皇入篓！+${val}两 · 满氧 + 黄金狂潮！✨`,
        '#ffe678',
        22
      );
    } else if ((item.kind === 'chest' || item.kind === 'turtle') && Math.random() < 0.28) {
      val *= 2;
      this.audio.playLuckyJackpot?.();
      this._spawnCoins(this.diver.x, this.diver.y, 14);
      this.spawnShockwave(this.diver.x, this.diver.y, '#ffd966', 240);
      this.spawnPopup(
        this.diver.x,
        this.diver.y - 64,
        getLang() === 'en' ? `✨ LUCKY CRIT ×2! Double Ming Silver (+${val} Ag)! ✨` : `✨ 欧皇暴击 ×2！开出双倍明代官银（+${val}两）！✨`,
        '#ffe678',
        21
      );
    }

    if (item.kind === 'relic' && item.relicId) {
      this._advanceBounty('relic');
      this.relicsCaughtThisRun += 1;
      this.museum.add(item.relicId);
      this.spawnShockwave(this.diver.x, this.diver.y, '#ffe294', 180);
      this.spawnSplash(this.diver.x, this.diver.y, 18, '#ffe294');
      if (this.cb.onRelicFound) this.cb.onRelicFound(item.relicId);
    }

    const isEn = getLang() === 'en';
    const dispName = isEn ? (RELIC_NAMES_EN[item.relicId] || item.name) : item.name;
    const haulKey = item.kind === 'fish' ? (item.isKing ? 'kingPerch' : 'perch') : item.relicId;
    this.diver.carry.push({ name: dispName, value: val, haulKey });
    if (item.kind === 'chest') {
      this.audio.playChestCrack?.();
      this.spawnSplash(this.diver.x, this.diver.y, 24, '#ffd966');
    } else {
      this.audio.playHit(item.kind === 'relic' || item.kind === 'turtle', this.combo);
    }
    this.spawnPopup(
      this.diver.x,
      this.diver.y - 36,
      isEn ? `+Bagged ${dispName} (~${val} Ag · ${this.diver.carry.length}/${this.diver.carryMax})` : `+入篓 ${item.name}（估价 ${val}两 · ${this.diver.carry.length}/${this.diver.carryMax}）`,
      item.kind === 'relic' ? '#75ffea' : '#ffe594',
      17
    );
    if (!this._hasBasketSpace()) this._showFullBasketHint();
    this._checkGoal();
    this._emitHud();
    return true;
  }

  _isAtBoat() {
    return this.diver.y <= this.waterY + 62 && Math.abs(this.diver.x - this.boat.x) < 110;
  }

  _isCarryingLifeline() {
    return this.diver.carry.some(({ evidence }) => evidence?.clueId === 'clue_rope');
  }

  getReturnPreview() {
    const atBoat = this._isAtBoat();
    const cargoCount = this.diver.carry.length;
    const cargoValue = this.diver.carry.reduce((total, item) => total + item.value, 0);
    const evidenceValue = this.diver.carry.reduce((total, item) => total + (item.evidence ? item.value : 0), 0);
    const multiplier = atBoat ? (cargoCount >= 3 ? 1.2 : 1) : 0.55;
    const payout = Math.round((atBoat ? cargoValue : cargoValue - evidenceValue) * multiplier);
    return { atBoat, cargoCount, cargoValue, payout, lost: Math.max(0, cargoValue - payout), evidenceLost: !atBoat && evidenceValue > 0 };
  }

  endNight() {
    if (!this.running) return false;
    const settlement = this.getReturnPreview();
    this.timeLeft = 0;
    this.running = false;
    this._settleCargo(settlement);
    this._emitHud();
    this.cb.onNightEnd?.(settlement);
    return true;
  }

  _settleCargo({ atBoat, cargoCount, payout, lost, evidenceLost }) {
    this.diver.o2 = this.diver.maxO2;
    if (cargoCount === 0) return;

    const cargo = this.diver.carry;
    this.diver.carry = [];
    for (const { evidence, haulKey } of cargo) {
      if (atBoat) {
        if (this.nightBag[haulKey] !== undefined) this.nightBag[haulKey] += 1;
        if (haulKey === 'kingPerch' || haulKey === 'perch') this._advanceBounty('fish');
        if (evidence) {
          this.cluesFound.add(evidence.clueId);
          this.cb.onClueFound?.(evidence.clueId);
        }
      } else if (evidence && this.running) {
        this._releaseHookLoot(evidence);
      }
    }
    this.diver.bankFlash = 1.0;
    this.boat.rock = 0.16; // 满载卸货时乌篷船真实摇晃 + 水面跃起水花！
    this.spawnSplash(this.boat.x, this.waterY - 4, 24, '#ffe594');
    this.score += payout;
    this.nightScore += payout;
    this._spawnCoins(this.boat.x, this.waterY - 12, Math.min(18, 6 + cargoCount * 2));
    this.audio.playCoin();
    const isEn = getLang() === 'en';
    if (atBoat) {
      this.audio.playSynergy();
      if (cargoCount >= 3) {
        // v94 满载归舱金雨狂欢：追加镜头脉冲、双环鎏金震波与五声凯旋尾音！
        this.camZoom = Math.max(this.camZoom, 1.045);
        this.spawnShockwave(this.boat.x, this.waterY - 6, '#ffe078', 240);
        this.spawnSplash(this.boat.x, this.waterY - 8, 32, '#ffd966');
        setTimeout(() => this.audio.playComboChime?.(6), 110);
        setTimeout(() => this.audio.playComboChime?.(8), 230);
      }
      if (this.tutStep === 2) this.tutStep = 3;
      this.spawnPopup(
        this.boat.x,
        this.waterY - 46,
        isEn
          ? (cargoCount >= 3 ? `⛵ Full Haul ×1.2 Bonus → +${payout} Ag!` : `⛵ Banked +${payout} Ag · O₂ Refilled!`)
          : (cargoCount >= 3 ? `⛵ 满载入舱！${cargoCount}件渔获保鲜 ×1.2 → +${payout}两！` : `⛵ 卸货入舱 +${payout}两 · 氧气补满！`),
        '#ffe078',
        24
      );
    } else {
      this.audio.playMiss();
      this.spawnPopup(
        this.boat.x,
        this.waterY - 46,
        isEn ? `⚠ Rescue: ${payout} Ag saved · ${lost} lost${evidenceLost ? ' · Lifeline dropped' : ''}`
          : `⚠ 沈伯接应：保住 ${payout} 两 · 损失 ${lost} 两${evidenceLost ? ' · 断索落水' : ''}`,
        '#ff8a6b',
        21
      );
    }
    this._checkGoal();
  }

  _releaseHookLoot(item) {
    item.caught = false;
    if (!this.entities.includes(item)) this.entities.push(item);
  }

  _checkGoal() {
    const targetScore = WATERS[this.waterIdx].targetScore;
    if (!this.goalCleared && this.nightScore >= targetScore) {
      this.goalCleared = true;
      this.score += 300;
      this.nightScore += 300;
      this._spawnCoins(this.diver.x, this.diver.y, 10);
      this.audio.playSynergy();
      this.spawnPopup(this.diver.x, this.diver.y - 80, '✦ 今夜目标达成！赏银 +300两 · 可继续深潜或归航！', '#72fff0', 22);
    }
  }

  // v96 跃水入渊电影级入场动效（乌篷船摇晃 + 水面双环溅花 + 气泡瀑布！）
  triggerPlungeEntry() {
    this.plungeTimer = 0.85;
    this.boat.rock = 0.14;
    this.diver.x = this.boat.x;
    this.diver.y = this.waterY + 34;
    this.diver.vy = 165;
    this.spawnShockwave(this.boat.x, this.waterY + 4, '#9ef7ee', 140);
    this.spawnSplash(this.boat.x, this.waterY + 6, 26, '#c8fbf6');
  }

  // v85 青玉声呐探宝波（F 键：照亮全图 48m 隐藏传世重宝、铁箍官匣与古碑！）
  triggerJadeSonar() {
    if (!this.running || this.jadeSonarCd > 0) return false;
    this.jadeSonarCd = +(6.5 * (this.build.sonarCdMult || 1)).toFixed(2);
    this.jadeSonarTimer = 4.8;
    if (this.ghostHint) this.ghostHint.sonared = true;
    this.audio.playJadeSonar?.();
    this.spawnShockwave(this.diver.x, this.diver.y, '#6cf5e2', 680);
    this.spawnPopup(
      this.diver.x,
      this.diver.y - 44,
      getLang() === 'en' ? '✦ Jade Sonar! Hidden Relics Marked ✦' : '✦ 青玉声呐回波！深渊重宝方位已标记 ✦',
      '#75ffea',
      19
    );
    return true;
  }

  _hitBoss(bx, by, isCrit = false) {
    if (!this.boss) return;
    const bonusCrit = isCrit || this.boss.state === 'winded';
    this.boss.hp -= bonusCrit ? 2 : 1;
    this.boss.hitFlash = 0.25;
    this.hitStop = 0.065;
    this.shake = bonusCrit ? 18 : 11;
    this.camZoom = bonusCrit ? 1.05 : 1.028;
    this.spawnSplash(bx, by, bonusCrit ? 40 : 24, bonusCrit ? '#ffe078' : '#ff9460');
    this.audio.playHit(true, this.combo + 2);
    if (this.boss.hp <= 0) {
      const reward = Math.round(1350 * this.build.goldMult * this.museumMult);
      this.score += reward;
      this.nightScore += reward;
      this.bossKills += 1;
      this.nightBag.kingPerch += 2;
      // v85 击杀巨鲈皇 0.45 秒史诗子弹时间定格 + 鎏金爆鳞 + 必爆稀世传世玉琮！
      this.hitStop = 0.11;
      this.bulletTime = Math.max(this.bulletTime, 0.45);
      this.camZoom = 1.075;
      this.cinemaFlash = 0.9;
      this._spawnCoins(bx, by, 22);
      this.spawnShockwave(bx, by, '#ffe078', 420);
      this.spawnSplash(bx, by, 48, '#ffd966');
      this.spawnPopup(bx, by - 32, `👑 斩落秀野巨型四鳃鲈皇！+${reward}两！`, '#ffe078', 26);
      this.audio.playSynergy();
      const dropDef = RELICS.yucong;
      if (dropDef) {
        this.entities.push({
          kind: 'relic',
          relicId: 'yucong',
          name: dropDef.name,
          x: bx,
          y: Math.min(this.worldH - 70, by + 18),
          radius: dropDef.radius,
          weight: dropDef.weight,
          value: 880,
          color: dropDef.color,
          vx: 0,
          phase: 0,
          caught: false,
        });
      }
      this.boss = null;
      this._checkGoal();
    } else {
      // v85 残血 (hp === 1) 触发狂暴二阶段：暗渊水涡吸力展开 + 猩红低吼！
      if (this.boss.hp === 1 && !this.boss.phase2) {
        this.boss.phase2 = true;
        this.shake = 18;
        this.cinemaFlash = 0.55;
        this.audio.playBossTelegraph?.();
        this.spawnShockwave(bx, by, '#ff4d3d', 300);
        this.spawnPopup(
          bx,
          by - 48,
          getLang() === 'en' ? '🔥 Boss Phase 2! Abyssal Vortex Unleashed!' : '🔥 鲈皇狂暴二阶段！暗渊漩涡吸力展开！',
          '#ff6b4a',
          23
        );
      } else {
        this.spawnPopup(
          bx,
          by - 28,
          bonusCrit ? `💥 绕后弱点暴击！鲈皇剩余 ${this.boss.hp} 血！` : `命中巨鲈皇！剩余 ${this.boss.hp} 血！`,
          bonusCrit ? '#ffe078' : '#ff9c6b',
          21
        );
      }
    }
    this._emitHud();
  }

  update(rawDt) {
    this.time += rawDt;
    if (this.hitStop > 0) {
      this.hitStop = Math.max(0, this.hitStop - rawDt);
      return;
    }
    if (this.shake > 0) this.shake = Math.max(0, this.shake - rawDt * 28);
    if (this.camZoom > 1.0) this.camZoom += (1.0 - this.camZoom) * Math.min(1, rawDt * 8.5);
    if (this.cinemaFlash > 0) this.cinemaFlash = Math.max(0, this.cinemaFlash - rawDt * 2.4);
    if (this.lightningFlash > 0) this.lightningFlash = Math.max(0, this.lightningFlash - rawDt * 2.2);
    if (this.diver.bankFlash > 0) this.diver.bankFlash = Math.max(0, this.diver.bankFlash - rawDt * 2.0);
    // 仅在实机潜游开始后才递减景题卡与天象横幅计时，避免在剧情过场期间白白消失！
    if (this.running) {
      if (this.eventBanner.timer > 0) this.eventBanner.timer = Math.max(0, this.eventBanner.timer - rawDt);
      if (this.bossBannerTimer > 0) this.bossBannerTimer = Math.max(0, this.bossBannerTimer - rawDt);
      if (this.sceneTitleCard && this.sceneTitleCard.timer > 0) this.sceneTitleCard.timer = Math.max(0, this.sceneTitleCard.timer - rawDt);
    }

    // 动态气泡与浮游微粒
    for (const b of this.bubbles) {
      b.y -= (b.spd * rawDt) / this.worldH;
      if (b.y < 0) { b.y = 1; b.x = Math.random(); }
    }
    for (const p of this.plankton) {
      p.x += (p.vx * rawDt) / this.w;
      p.y += (p.vy * rawDt) / this.worldH;
      if (p.x < 0) p.x = 1;
      if (p.x > 1) p.x = 0;
      if (p.y < 0) p.y = 1;
      if (p.y > 1) p.y = 0;
    }

    // 鼠标微光划水尾迹衰减 + 悬停锁定环实时跟随游动目标（捕获后立即消失）+ 待机/开场也保持实时 3D 鼠标微距视差与生态游动！
    if (this.boatGuideTimer > 0) this.boatGuideTimer = Math.max(0, this.boatGuideTimer - rawDt);
    if (this.hoveredTarget) {
      const ht = this.hoveredTarget;
      if (ht.ref && ht.ref.caught) {
        this.hoveredTarget = null;
      } else if (ht.kind === 'boat') {
        ht.x = this.boat.x;
        ht.y = this.waterY - 18;
      } else if (ht.ref && typeof ht.ref.x === 'number') {
        ht.x = ht.ref.x;
        ht.y = ht.ref.y;
      }
    }
    for (let i = this.mouseTrail.length - 1; i >= 0; i--) {
      const mt = this.mouseTrail[i];
      mt.x += mt.vx * rawDt;
      mt.y += mt.vy * rawDt;
      mt.life -= rawDt;
      if (mt.life <= 0) this.mouseTrail.splice(i, 1);
    }
    if (!this.running) {
      const idleNormX = (this.mouse.x - this.w * 0.5) / Math.max(1, this.w * 0.5);
      this.parallaxX += (idleNormX * 26 - this.parallaxX) * Math.min(1, rawDt * 3.5);
      // 开场主画面同样让鱼群与背景鱼群鲜活游动，第一秒即见活态江南水下世界！
      for (const s of this.bgShoals) {
        s.x += (s.spd * rawDt) / this.w;
        if (s.x < -0.05) s.x = 1.05;
        if (s.x > 1.05) s.x = -0.05;
      }
      for (const e of this.entities) {
        if (e.kind === 'fish' || e.kind === 'jelly') {
          e.x += (e.vx || 0) * rawDt * 0.65;
          if (e.x < 40) { e.x = 40; e.vx = Math.abs(e.vx || 40); }
          if (e.x > this.w - 40) { e.x = this.w - 40; e.vx = -Math.abs(e.vx || 40); }
        }
      }
      return;
    }

    // 凝神慢镜时间缩放
    let worldDt = rawDt;
    if (this.bulletTime > 0) {
      this.bulletTime = Math.max(0, this.bulletTime - rawDt);
      worldDt = rawDt * 0.34;
    }
    if (this.skillCd > 0) this.skillCd = Math.max(0, this.skillCd - rawDt);
    if (this.bountyRefreshTimer > 0) {
      this.bountyRefreshTimer = Math.max(0, this.bountyRefreshTimer - rawDt);
      if (this.bountyRefreshTimer === 0) this._rollBounty();
    }
    if (this.fever) {
      this.feverTimer -= rawDt;
      if (this.feverTimer <= 0) this.fever = false;
    }

    // 实时深度（0..1）驱动水下音色沉浸感 + v77 深度地标电影浮现 + 低氧心跳
    const depthRatio = Math.max(0, Math.min(1, (this.diver.y - this.waterY) / (this.worldH - this.waterY)));
    const depthM = Math.round(depthRatio * 48);
    if (this.depthBanner && this.depthBanner.timer > 0) this.depthBanner.timer -= rawDt;
    if (this.depthZonesReached) {
      const isEn = getLang() === 'en';
      if (depthM >= 20 && !this.depthZonesReached.has(20)) {
        this.depthZonesReached.add(20);
        this.depthBanner = { title: isEn ? '20m · ANCIENT FERRY RUINS' : '20m · 古渡遗址层', sub: isEn ? 'Ming-Qing Canal Relics & Bass Shoals' : '明清漕运古渡 · 四鳃鲈群巡游带', timer: 2.5 };
      } else if (depthM >= 30 && !this.depthZonesReached.has(30)) {
        this.depthZonesReached.add(30);
        this.depthBanner = { title: isEn ? '30m · GUANGFULIN SUNKEN ABYSS' : '30m · 广富林沉城深渊', sub: isEn ? '4,000-Year Root of Shanghai' : '四千年上海之根 · 沉水牌坊遗址', timer: 2.7 };
      } else if (depthM >= 40 && !this.depthZonesReached.has(40)) {
        this.depthZonesReached.add(40);
        this.depthBanner = { title: isEn ? '40m · DEEP RELIC VAULT' : '40m · 暗渊重宝区', sub: isEn ? 'Liangzhu Jade & High-Value Treasures' : '良渚神徽玉琮 · 高危深渊重宝', timer: 2.7 };
      }
    }
    if (this.diver.o2 / this.diver.maxO2 < 0.25) {
      this.o2BeatCd = (this.o2BeatCd || 0) - rawDt;
      if (this.o2BeatCd <= 0) {
        this.audio.playLowO2Heartbeat?.();
        this.o2BeatCd = 0.88;
      }
    } else {
      this.o2BeatCd = 0;
    }
    if (this.audio.setDynamicState) {
      this.audio.setDynamicState({
        boss: !!this.boss,
        fever: this.fever,
        bulletTime: this.bulletTime > 0,
        depth: depthRatio,
      });
    }

    // 倒计时与定时事件
    this.timeLeft -= rawDt;
    if (this.timeLeft <= 0) {
      this.endNight();
      return;
    }
    if (!this.eventTriggered && this.timeLeft <= 44) this._triggerRandomEvent();
    if (!this.bossSpawned && this.timeLeft <= 28) this._spawnBoss();

    // 1. 主角林川自由潜游物理（WASD / 方向键 + 冲刺残影）
    const d = this.diver;
    if (d.dashCd > 0) d.dashCd = Math.max(0, d.dashCd - rawDt);
    if (d.invuln > 0) d.invuln = Math.max(0, d.invuln - rawDt);
    if (d.hurtFlash > 0) d.hurtFlash = Math.max(0, d.hurtFlash - rawDt * 3);

    if (d.dashTimer > 0) {
      d.dashTimer = Math.max(0, d.dashTimer - rawDt);
      d.afterimages.push({ x: d.x, y: d.y, facing: d.facing, alpha: 0.65 });
    } else {
      let ix = 0;
      let iy = 0;
      if (this.keys.a || this.keys.arrowleft) ix -= 1;
      if (this.keys.d || this.keys.arrowright) ix += 1;
      if (this.keys.w || this.keys.arrowup) iy -= 1;
      if (this.keys.s || this.keys.arrowdown) iy += 1;
      // 触屏直觉潜游：手指按住拖动直接引导林川自由潜游！
      if (ix === 0 && iy === 0 && this.touchSteer.active) {
        const tdx = this.touchSteer.x - d.x;
        const tdy = (this.touchSteer.y + this.cameraY) - d.y;
        const tdist = Math.hypot(tdx, tdy);
        if (tdist > 28) {
          ix = tdx / tdist;
          iy = tdy / tdist;
        }
      }
      if (ix !== 0 || iy !== 0) {
        const swimAcc = 1150 * this.currentBoatDef().speedMul;
        const mag = Math.hypot(ix, iy);
        d.vx += (ix / mag) * swimAcc * rawDt;
        d.vy += (iy / mag) * swimAcc * rawDt;
      }
      // 水阻力平滑减速
      const drag = Math.exp(-4.2 * rawDt);
      d.vx *= drag;
      d.vy *= drag;
    }

    // 漩涡引力
    if (this.activeEvent && this.activeEvent.kind === 'vortex') {
      this.activeEvent.timer -= rawDt;
      if (this.activeEvent.timer <= 0) this.activeEvent = null;
    }

    // 天象横向暗流推力 & 下坠铁锚意外更新
    if (this.weather && this.weather.currentVx) {
      d.vx += this.weather.currentVx * rawDt * 1.8;
    }
    if (this.fallingAnchor) {
      const fa = this.fallingAnchor;
      fa.timer -= rawDt;
      if (!fa.landed) {
        fa.y += fa.vy * worldDt;
        if (d.invuln <= 0 && Math.hypot(d.x - fa.x, d.y - fa.y) < 34) {
          d.o2 = Math.max(0, d.o2 - 22);
          d.invuln = 1.1;
          d.hurtFlash = 1.0;
          this.shake = 12;
          this.audio.playMiss();
          this.spawnPopup(d.x, d.y - 34, '⚠ 擦中下坠铁锚！氧气 -22%', '#ff7a5c', 18);
        }
        if (fa.y >= this.worldH - 120) {
          fa.landed = true;
          this.shake = 14;
          this.camZoom = 1.04;
          this.audio.playSynergy();
          this.spawnShockwave(fa.x, fa.y, '#ffe082', 180);
          const def = RELICS.yucong;
          this.entities.push({
            kind: 'relic',
            relicId: 'yucong',
            name: def.name,
            x: fa.x + (fa.x > this.w * 0.5 ? -56 : 56),
            y: fa.y - 26,
            radius: def.radius,
            weight: def.weight,
            value: 760,
            color: def.color,
            vx: 0,
            phase: 0,
            caught: false,
          });
          this.spawnPopup(fa.x, fa.y - 46, '✦ 重锚震开淤泥，露出稀世良渚玉琮 (760两)！', '#ffe078', 20);
        }
      }
      if (fa.timer <= 0) this.fallingAnchor = null;
    }

    d.x = Math.max(36, Math.min(this.w - 36, d.x + d.vx * rawDt));
    d.y = Math.max(this.waterY + 28, Math.min(this.worldH - 46, d.y + d.vy * rawDt));
    // v99 第 2 夜「秀野秘潭」中层碧翠急流推力带（14m–24m 顺流滑行加速！）
    if (this.waterIdx === 1 && this.running && d.dashTimer <= 0) {
      const curTop = this.waterY + (this.worldH - this.waterY) * 0.28;
      const curBot = this.waterY + (this.worldH - this.waterY) * 0.48;
      const sheltered = this.vents.some((v) => v.ridge && Math.abs(d.x - v.x) < v.r + 20);
      if (!sheltered && d.y >= curTop && d.y <= curBot) {
        const flowDir = Math.sin(this.time * 0.22) >= 0 ? 1 : -1;
        d.x = Math.max(36, Math.min(this.w - 36, d.x + flowDir * 72 * rawDt));
      }
    }

    // 瞄准角指向鼠标在世界坐标系中的位置
    const worldMouseY = this.mouse.y + this.cameraY;
    d.aimAngle = Math.atan2(worldMouseY - d.y, this.mouse.x - d.x);
    if (Math.abs(this.mouse.x - d.x) > 8) d.facing = this.mouse.x >= d.x ? 1 : -1;

    // 残影衰减 + 林川呼吸细气泡流
    for (let i = d.afterimages.length - 1; i >= 0; i--) {
      d.afterimages[i].alpha -= rawDt * 2.8;
      if (d.afterimages[i].alpha <= 0) d.afterimages.splice(i, 1);
    }
    this.diverBubbleAcc += rawDt;
    if (this.diverBubbleAcc > 0.16) {
      this.diverBubbleAcc = 0;
      this.particles.push({
        x: d.x + d.facing * 18 + (Math.random() - 0.5) * 6,
        y: d.y - 6,
        vx: (Math.random() - 0.5) * 14,
        vy: -42 - Math.random() * 28,
        r: 1.6 + Math.random() * 2.4,
        color: 'rgba(190, 250, 245, 0.65)',
        life: 0.9,
        maxLife: 0.9,
      });
    }
    // 远景生态鱼群游动 + 14 只活态小虾/银鱼微生态游弋（遇林川/鼠标轻惊四散！）
    for (const s of this.bgShoals) {
      s.x += (s.spd * worldDt) / this.w;
      if (s.x < -0.05) s.x = 1.05;
      if (s.x > 1.05) s.x = -0.05;
    }
    const wxM = this.mouse.x;
    const wyM = this.mouse.y + this.cameraY;
    for (const sl of this.seaLife) {
      const px = sl.x * this.w;
      const py = this.waterY + sl.y * (this.worldH - this.waterY);
      const dm = Math.hypot(px - wxM, py - wyM);
      const dd = Math.hypot(px - d.x, py - d.y);
      const diverRange = d.dashTimer > 0 ? 175 : 125;
      if (dd < diverRange) {
        const boost = d.dashTimer > 0 ? 185 : 125;
        sl.vx = ((px - d.x) / Math.max(8, dd)) * boost;
        sl.vy = ((py - d.y) / Math.max(8, dd)) * (boost * 0.55);
      } else if (dm < 85) {
        sl.vx = ((px - wxM) / Math.max(8, dm)) * 95;
        sl.vy = ((py - wyM) / Math.max(8, dm)) * 45;
      }
      sl.x += (sl.vx * worldDt) / this.w;
      sl.y += (sl.vy * worldDt) / (this.worldH - this.waterY);
      sl.vx *= 0.985;
      if (Math.abs(sl.vx) < 22) sl.vx = (sl.vx >= 0 ? 1 : -1) * 24;
      sl.vy *= 0.95;
      if (sl.x < -0.04) sl.x = 1.04;
      if (sl.x > 1.04) sl.x = -0.04;
      if (sl.y < 0.08) { sl.y = 0.08; sl.vy = Math.abs(sl.vy); }
      if (sl.y > 0.96) { sl.y = 0.96; sl.vy = -Math.abs(sl.vy); }
    }
    // v88 深渊远景巨影缓慢游弋 + 首夜幽灵引导检测
    if (this.abyssShadow) {
      this.abyssShadow.x += this.abyssShadow.dir * this.abyssShadow.spd * worldDt;
      if (this.abyssShadow.x > 1.38) {
        this.abyssShadow.dir = -1;
        this.abyssShadow.y = 0.66 + Math.random() * 0.22;
      } else if (this.abyssShadow.x < -0.38) {
        this.abyssShadow.dir = 1;
        this.abyssShadow.y = 0.66 + Math.random() * 0.22;
      }
    }
    if (this.ghostHint && this.ghostHint.timer > 0) {
      this.ghostHint.timer -= rawDt;
      if (Math.hypot(d.vx, d.vy) > 45) this.ghostHint.moved = true;
    }
    if (this.plungeTimer > 0) {
      this.plungeTimer = Math.max(0, this.plungeTimer - rawDt);
      if (Math.random() < 0.72) {
        this.particles.push({
          x: d.x + (Math.random() - 0.5) * 24,
          y: d.y - 6 + (Math.random() - 0.5) * 14,
          vx: (Math.random() - 0.5) * 32,
          vy: -55 - Math.random() * 48,
          r: 2 + Math.random() * 2.8,
          color: 'rgba(205, 252, 248, 0.78)',
          life: 0.65,
          maxLife: 0.65,
        });
      }
    }
    // v90 第 4 夜「佘山星潭」终局截船机制：顾清远走私暗船猩红探照灯扫射水下！
    if (this.searchlightWarnCd > 0) this.searchlightWarnCd = Math.max(0, this.searchlightWarnCd - rawDt);
    if (this.searchlightDodgeCd > 0) this.searchlightDodgeCd = Math.max(0, this.searchlightDodgeCd - rawDt);
    if (this.waterIdx === 3 && this.running) {
      const sx = this.w * (0.5 + Math.sin(this.time * 0.32) * 0.34);
      const sy = this.waterY - 6;
      const beamAng = Math.PI * 0.5 + Math.sin(this.time * 0.76) * 0.50;
      const dist = Math.hypot(d.x - sx, d.y - sy);
      if (dist < 600 && d.y > this.waterY + 26) {
        const angToDiver = Math.atan2(d.y - sy, d.x - sx);
        let diff = Math.abs(angToDiver - beamAng);
        if (diff > Math.PI) diff = Math.PI * 2 - diff;
        if (diff < 0.135) {
          if (d.dashTimer > 0 || d.invuln > 0) {
            if (this.searchlightDodgeCd <= 0) {
              this.searchlightDodgeCd = 2.5;
              this.score += 80;
              this.nightScore += 80;
              this.spawnPopup(d.x, d.y - 42, getLang() === 'en' ? '✦ Slipped Smuggler Searchlight! +80 Ag' : '✦ 无敌冲刺切过暗船探照灯！+80两', '#75ffea', 18);
              this.audio.playComboChime?.(4);
            }
          } else {
            d.o2 = Math.max(0, d.o2 - 11 * rawDt);
            d.hurtFlash = Math.max(d.hurtFlash, 0.22);
            if (this.searchlightWarnCd <= 0) {
              this.searchlightWarnCd = 3.2;
              this.audio.playMiss?.();
              this.spawnPopup(d.x, d.y - 44, getLang() === 'en' ? '⚠ Caught in Gu’s Searchlight! Dash out!' : '⚠ 暴露在顾清远暗船探照灯下！按空格冲刺脱身！', '#ff7456', 18);
            }
          }
        }
      }
    }

    // 母船在水面轻缓随林川水平跟随，方便随时上浮卸货！
    this.boat.bob = Math.sin(this.time * 2.3) * 4;
    if (this.boat.rock > 0.002) this.boat.rock *= Math.exp(-3.5 * rawDt);
    this.boat.x += (Math.max(120, Math.min(this.w - 120, d.x)) - this.boat.x) * Math.min(1, rawDt * 1.6);

    // 纵向镜头平滑跟随林川 + 3D 水平视差平滑追踪（营造裸眼 3D 纵深立体感！）
    const desiredCamY = Math.max(0, Math.min(this.worldH - this.h, d.y - this.h * 0.46));
    this.cameraY += (desiredCamY - this.cameraY) * Math.min(1, rawDt * 6.5);
    const normX = ((d.x - this.w * 0.5) * 0.65 + (this.mouse.x - this.w * 0.5) * 0.35) / Math.max(1, this.w * 0.5);
    this.parallaxX += (normX * 42 - this.parallaxX) * Math.min(1, rawDt * 4.2);

    // 氧气消耗（越深消耗越快）、古泉气眼深渊补氧、水面乌篷船自动回氧卸货！
    const atBoat = this._isAtBoat();
    let inVent = false;
    for (const v of this.vents) {
      if (Math.abs(d.x - v.x) < v.r && d.y <= v.y + 18 && d.y >= v.y - 170) {
        inVent = true;
        break;
      }
    }
    if (atBoat) {
      d.o2 = Math.min(d.maxO2, d.o2 + rawDt * 68);
      if (d.carry.length > 0) this._settleCargo(this.getReturnPreview());
    } else if (inVent) {
      d.o2 = Math.min(d.maxO2, d.o2 + rawDt * 34);
    } else {
      const drainRate = 3.2 + depthRatio * 4.6;
      if (this.bellBlessTimer > 0) {
        this.bellBlessTimer = Math.max(0, this.bellBlessTimer - rawDt);
        d.o2 = d.maxO2;
      } else {
        d.o2 -= drainRate * rawDt;
      }
      if (d.o2 <= 0) {
        const settlement = this.getReturnPreview();
        for (const hook of this.hooks) {
          if (hook.caught) this._releaseHookLoot(hook.caught);
          for (const item of hook.pierced) this._releaseHookLoot(item);
        }
        this.hooks = [];
        this.nets = [];
        this.charging = false;
        this.charge = 0;
        d.x = this.boat.x;
        d.y = this.waterY + 46;
        d.vx = 0;
        d.vy = 0;
        this._settleCargo(settlement);
        if (!settlement.cargoCount) {
          this.audio.playMiss();
          this.spawnPopup(
            this.boat.x,
            this.waterY + 80,
            getLang() === 'en' ? 'Shen hauled you aboard · Air restored' : '沈伯拉你回船 · 氧气已补满',
            '#ffe594',
            19
          );
        }
      }
    }

    // 提灯靠近沉水古石碑自动勘察解锁松江史料与赏银！
    for (const st of this.steles) {
      if (!st.discovered && Math.hypot(d.x - st.x, d.y - st.y) < 115) {
        st.discovered = true;
        this.score += 150;
        this.nightScore += 150;
        this._spawnCoins(st.x, st.y, 5);
        this.audio.playHit(true, 2);
        this.spawnShockwave(st.x, st.y, '#ffe08a', 140);
        this.spawnPopup(st.x, st.y - 42, `✦ 勘察古碑：${st.title} (+150两)`, '#ffe594', 18);
        if (this.cb.onLiveCallout) this.cb.onLiveCallout('shenbo', `${st.title}：${st.text}`);
        this._checkGoal();
      }
    }

    // 蓄力条推进 + v85 满格青铜剑鸣提示（v100 第 3 夜广富林古玉地脉内蓄力加速 ×1.6 + 缓回氧气！）
    let inJadeLeyline = false;
    if (this.waterIdx === 2 && this.running) {
      const lx = this.w * 0.5;
      const lyTop = this.waterY + (this.worldH - this.waterY) * 0.52;
      if (Math.abs(d.x - lx) < 95 && d.y >= lyTop) {
        inJadeLeyline = true;
        d.o2 = Math.min(d.maxO2, d.o2 + 12 * rawDt);
      }
    }
    if (this.jadeSonarCd > 0) this.jadeSonarCd = Math.max(0, this.jadeSonarCd - rawDt);
    if (this.jadeSonarTimer > 0) this.jadeSonarTimer = Math.max(0, this.jadeSonarTimer - rawDt);
    if (this.charging) {
      const chargeSpeed = this.build.chargeRateMul * (inJadeLeyline ? 1.6 : 1.0);
      this.charge = Math.min(1, this.charge + (rawDt * chargeSpeed) / 0.42);
      if (this.charge >= 0.72 && !this.chargeReadyPlayed) {
        this.chargeReadyPlayed = true;
        this.audio.playChargeReady?.();
        this.spawnShockwave(d.x, d.y, '#ffe078', 74);
      }
    } else {
      this.chargeReadyPlayed = false;
    }

    // 2. 更新鱼叉
    for (let i = this.hooks.length - 1; i >= 0; i--) {
      const h = this.hooks[i];
      if (h.state === 'shoot') {
        h.x += h.vx * rawDt;
        h.y += h.vy * rawDt;
        // v92 鱼叉高速破水空化气泡尾迹（蓄力为鎏金星芒，普通为清透青白气泡！）
        if (Math.random() < (h.charged ? 0.85 : 0.45)) {
          this.particles.push({
            x: h.x + (Math.random() - 0.5) * 6,
            y: h.y + (Math.random() - 0.5) * 6,
            vx: -h.vx * 0.08 + (Math.random() - 0.5) * 24,
            vy: -h.vy * 0.08 - 18,
            r: h.charged ? 2.4 + Math.random() * 2.6 : 1.5 + Math.random() * 1.8,
            color: h.charged ? 'rgba(255, 228, 134, 0.85)' : 'rgba(182, 250, 245, 0.62)',
            life: h.charged ? 0.36 : 0.28,
            maxLife: h.charged ? 0.36 : 0.28,
          });
        }
        const dist = Math.hypot(h.x - d.x, h.y - d.y);
        if (dist > h.maxLen || h.x < 12 || h.x > this.w - 12 || h.y < this.waterY + 8 || h.y > this.worldH - 12) {
          h.state = 'reel';
        }
        // 磁力吸附近处鱼/文物
        if (this.build.magnetRadius > 0) {
          for (const e of this.entities) {
            if (e.caught || (e.kind !== 'fish' && e.kind !== 'relic')) continue;
            const md = Math.hypot(e.x - h.x, e.y - h.y);
            if (md < this.build.magnetRadius && md > 8) {
              e.x += ((h.x - e.x) / md) * 260 * rawDt;
              e.y += ((h.y - e.y) / md) * 260 * rawDt;
            }
          }
        }
        // 命中 Boss
        if (this.boss && Math.hypot(this.boss.x - h.x, this.boss.y - h.y) < this.boss.radius + 14) {
          this.hitSparks.push({ x: h.x, y: h.y, angle: h.angle, life: 0.24, maxLife: 0.24, color: '#ffe078', size: h.charged ? 64 : 44 });
          this._hitBoss(h.x, h.y, h.charged);
          h.state = 'reel';
          continue;
        }
        // 命中实体
        for (const e of this.entities) {
          if (e.caught) continue;
          if (Math.hypot(e.x - h.x, e.y - h.y) < e.radius + 14) {
            if (e.kind === 'timber') {
              if (this.build.smashTimber || h.charged) {
                e.caught = true;
                this.spawnSplash(e.x, e.y, 18, '#a07856');
                this.audio.playMiss();
                this.spawnPopup(e.x, e.y - 16, '劈碎沉木！', '#d8b692', 16);
              } else {
                this.audio.playMiss();
                this.shake = 5;
                h.state = 'reel';
              }
              break;
            }
            if (e.kind === 'bell') {
              if (!e.rung) {
                e.rung = true;
                this.bellBlessTimer = 10.0;
                this.diver.o2 = this.diver.maxO2;
                const reward = Math.round(260 * this.build.goldMult);
                this.score += reward;
                this.nightScore += reward;
                this.hitStop = 0.08;
                this.shake = 14;
                this.camZoom = 1.05;
                this.audio.playAncientBellToll?.();
                setTimeout(() => this.audio.playSynergy?.(), 320);
                this.spawnShockwave(e.x, e.y, '#ffe294', 520);
                this.spawnSplash(e.x, e.y, 40, '#ffe294');
                this._spawnCoins(e.x, e.y, 12);
                for (const fe of this.entities) {
                  if (!fe.caught && fe.kind === 'fish') fe.stunned = Math.max(fe.stunned || 0, 5.5);
                }
                this.spawnPopup(
                  e.x,
                  e.y - 44,
                  getLang() === 'en' ? `🔔 Ancient Bell Rung! 10s Infinite O₂ +${reward} Ag!` : `🔔 敲响广富林千年古钟！10秒文脉护体（无限氧气）+${reward}两！`,
                  '#ffe694',
                  22
                );
                this._checkGoal();
                this._emitHud();
              } else {
                this.audio.playGong?.();
                this.spawnShockwave(e.x, e.y, '#ffe294', 240);
              }
              h.state = 'reel';
              break;
            }
            if (e.kind === 'mine') {
              if (h.charged) {
                e.caught = true;
                this._detonateMine(e.x, e.y, true);
              } else {
                this.audio.playMiss();
                this.shake = 6;
                this.spawnPopup(e.x, e.y - 24, '暗雷外壳坚硬！长按左键蓄力引爆或绕行！', '#ff8e72', 17);
                h.state = 'reel';
              }
              break;
            }
            if (this._isBasketLoot(e) && !this._hasBasketSpace()) {
              this._showFullBasketHint();
              continue;
            }
            if (e.kind === 'turtle' && !h.charged) {
              this.audio.playMiss();
              this.shake = 6;
              this.spawnPopup(e.x, e.y - 24, '铁箍官匣太坚固！长按左键蓄力撬开！', '#ffe08a', 17);
              h.state = 'reel';
              break;
            }
            e.caught = true;
            if (h.charged && e.kind === 'fish' && h.pierced.length < 3 + this.build.pierceBonus) {
              h.pierced.push(e);
              this.hitStop = 0.03;
              this.spawnSplash(e.x, e.y, 14, '#ffe082');
              this.audio.playHit(false, this.combo + 1);
            } else {
              h.caught = e;
              h.state = 'reel';
              this.hitStop = 0.03;
              this.hitSparks.push({ x: e.x, y: e.y, angle: h.angle, life: 0.22, maxLife: 0.22, color: h.charged || e.kind === 'relic' || e.kind === 'clue' ? '#ffe078' : '#8ef7ee', size: h.charged ? 52 : 34 });
              this.spawnSplash(e.x, e.y, 16, '#8ff7ee');
              // v103 蓄力鱼叉重击水下物理推力波：微微推开周边游鱼并激起银鳞微粒！
              if (h.charged) {
                for (const nf of this.entities) {
                  if (nf === e || nf.caught || nf.kind !== 'fish') continue;
                  const nd = Math.hypot(nf.x - e.x, nf.y - e.y);
                  if (nd < 170 && nd > 4) {
                    nf.vx += ((nf.x - e.x) / nd) * 140;
                    this.spawnSplash(nf.x, nf.y, 4, '#d8fbf8');
                  }
                }
              }
              break;
            }
          }
        }
      } else {
        const dx = d.x - h.x;
        const dy = d.y - h.y;
        const dist = Math.hypot(dx, dy);
        const reelSpd = this.build.reelSpeed * (h.caught && !this.build.heavyResist ? 1 / Math.max(0.85, h.caught.weight * 0.78) : 1.1);
        const progress = Math.min(1, reelSpd * rawDt / (dist || 1));
        h.x += dx * progress;
        h.y += dy * progress;
        if (h.caught) { h.caught.x = h.x; h.caught.y = h.y; }
        for (const pe of h.pierced) { pe.x = h.x; pe.y = h.y; }
        if (dist * (1 - progress) < 28) {
          if (h.caught && !this._collectToBasket(h.caught)) this._releaseHookLoot(h.caught);
          for (const item of h.pierced) {
            if (!this._collectToBasket(item)) this._releaseHookLoot(item);
          }
          this.hooks.splice(i, 1);
        }
      }
    }

    // 3. 更新江南撒网
    for (let i = this.nets.length - 1; i >= 0; i--) {
      const n = this.nets[i];
      if (!n.expanded) {
        n.t += rawDt / n.dur;
        const k = Math.min(1, n.t);
        n.x = n.sx + (n.tx - n.sx) * k;
        n.y = n.sy + (n.ty - n.sy) * k;
        if (k >= 1) {
          n.expanded = true;
          this.spawnShockwave(n.x, n.y, '#72fff0', n.radius);
          this.spawnSplash(n.x, n.y, 22, '#72fff0');
          let caughtAny = 0;
          for (const e of this.entities) {
            if (e.caught || e.kind === 'timber' || e.kind === 'turtle' || e.kind === 'mine' || e.kind === 'bell') continue;
            if (Math.hypot(e.x - n.x, e.y - n.y) <= n.radius) {
              if (this._collectToBasket(e)) caughtAny += 1;
            }
          }
          if (caughtAny >= 2) this.spawnPopup(n.x, n.y - 26, `🕸 一网丰收 ×${caughtAny}！`, '#75ffea', 22);
        }
      } else {
        n.fade -= rawDt;
        if (n.fade <= 0) this.nets.splice(i, 1);
      }
    }

    // 4. 更新水下实体与 Boss（黑帝斯式红线预警 + 高速扑杀 + 力竭破绽！）
    for (let i = this.entities.length - 1; i >= 0; i--) {
      const e = this.entities[i];
      if (e.caught) {
        this.entities.splice(i, 1);
        continue;
      }
      if (e.stunned > 0) {
        e.stunned = Math.max(0, e.stunned - worldDt);
        continue;
      }
      if (e.vx !== 0) {
        // 真实水下生态 AI：四鳃鲈呈自然波浪游动；林川靠近或冲刺时会受惊加速逃窜！
        if (e.kind === 'fish') {
          const distToDiver = Math.hypot(e.x - d.x, e.y - d.y);
          const scared = distToDiver < (d.dashTimer > 0 ? 190 : 125) && this.bulletTime <= 0;
          if (scared) {
            const awayDir = e.x >= d.x ? 1 : -1;
            const fleeSpd = e.isKing ? 220 : 165;
            e.vx += (awayDir * fleeSpd - e.vx) * Math.min(1, worldDt * 6);
          } else {
            const baseSpd = e.isKing ? 120 : 82;
            const sign = e.vx >= 0 ? 1 : -1;
            e.vx += (sign * baseSpd - e.vx) * Math.min(1, worldDt * 2.2);
          }
          e.y += Math.sin(this.time * 2.8 + e.phase) * 16 * worldDt;
        }
        e.x += e.vx * worldDt;
        if (e.x < 40) { e.x = 40; e.vx = Math.abs(e.vx); }
        if (e.x > this.w - 40) { e.x = this.w - 40; e.vx = -Math.abs(e.vx); }
      }
      if (this.activeEvent && this.activeEvent.kind === 'vortex' && e.kind !== 'timber') {
        const dx = this.activeEvent.x - e.x;
        const dy = this.activeEvent.y - e.y;
        const dist = Math.hypot(dx, dy) || 1;
        if (dist < this.activeEvent.r * 1.4 && dist > 26) {
          e.x += (dx / dist) * 58 * worldDt;
          e.y += (dy / dist) * 58 * worldDt;
        }
      }
      // v89 走私暗雷触碰检测（无敌冲刺可直接安全引爆震鱼爆银，普通触碰扣氧击退！）
      if (e.kind === 'mine' && !e.caught && Math.hypot(d.x - e.x, d.y - e.y) < e.radius + 20) {
        e.caught = true;
        if (d.invuln > 0 || d.dashTimer > 0) {
          this._detonateMine(e.x, e.y, true);
        } else {
          d.o2 = Math.max(0, d.o2 - 20);
          d.invuln = 1.1;
          d.hurtFlash = 1.0;
          this._detonateMine(e.x, e.y, false);
        }
      }
    }

    if (this.boss) {
      const b = this.boss;
      if (b.hitFlash > 0) b.hitFlash = Math.max(0, b.hitFlash - rawDt);
      b.stateTimer -= worldDt;

      if (b.state === 'patrol') {
        b.x += b.vx * worldDt;
        b.y += Math.sin(this.time * 2.2) * 28 * worldDt;
        if (b.x < 90) { b.x = 90; b.vx = Math.abs(b.vx); }
        if (b.x > this.w - 90) { b.x = this.w - 90; b.vx = -Math.abs(b.vx); }
        if (b.stateTimer <= 0) {
          b.state = 'telegraph';
          b.stateTimer = b.phase2 ? 0.82 : 1.05; // 二阶段预警更紧凑！
          b.chargeAngle = Math.atan2(d.y - b.y, d.x - b.x);
          this.audio.playBossTelegraph?.();
        }
      } else if (b.state === 'telegraph') {
        // 锁定冲锋角度前 0.5s 轻微追踪，后 0.5s 锁定让玩家有绝对公平的闪避窗口！
        if (b.stateTimer > 0.45) b.chargeAngle = Math.atan2(d.y - b.y, d.x - b.x);
        if (b.stateTimer <= 0) {
          b.state = 'charge';
          b.stateTimer = 0.72;
          const spd = b.phase2 ? 690 : 560;
          b.vx = Math.cos(b.chargeAngle) * spd;
          b.vy = Math.sin(b.chargeAngle) * spd;
          this.audio.playSonar();
        }
      } else if (b.state === 'charge') {
        b.x = Math.max(60, Math.min(this.w - 60, b.x + b.vx * worldDt));
        b.y = Math.max(this.waterY + 120, Math.min(this.worldH - 80, b.y + b.vy * worldDt));
        // 检测是否撞击林川（无敌冲刺帧可完美穿过！）
        if (d.invuln <= 0 && Math.hypot(d.x - b.x, d.y - b.y) < b.radius + 20) {
          d.o2 = Math.max(0, d.o2 - 26);
          d.invuln = 1.2;
          d.hurtFlash = 1.0;
          this.shake = 14;
          this.audio.playMiss();
          this.spawnPopup(d.x, d.y - 36, '⚠ 被巨鲈皇撞击！氧气 -26%（按空格冲刺躲避！）', '#ff7052', 19);
        }
        if (b.stateTimer <= 0) {
          b.state = 'winded';
          b.stateTimer = 2.1; // 冲锋后力竭 2.1 秒，露出弱点任玩家绕后暴击！
          b.vx *= 0.15;
          b.vy = 0;
        }
      } else if (b.state === 'winded') {
        b.x += b.vx * worldDt;
        if (b.stateTimer <= 0) {
          b.state = 'patrol';
          b.stateTimer = b.phase2 ? 2.1 : 2.8;
          b.vx = (d.x >= b.x ? 1 : -1) * (b.phase2 ? 175 : 135);
        }
      }
      // v85 二阶段暗渊漩涡柔和吸力（未冲刺时把林川轻微拉向 Boss 周围）
      if (b.phase2 && d.dashTimer <= 0) {
        const vx = b.x - d.x;
        const vy = b.y - d.y;
        const dist = Math.hypot(vx, vy);
        if (dist > 65 && dist < 270) {
          const pull = (1 - dist / 270) * 115 * worldDt;
          d.x += (vx / dist) * pull;
          d.y += (vy / dist) * pull;
        }
      }
    }

    // 5. 粒子、震波、飘字、飞币
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.x += p.vx * rawDt;
      p.y += p.vy * rawDt;
      p.life -= rawDt;
      if (p.life <= 0) this.particles.splice(i, 1);
    }
    for (let i = this.shockwaves.length - 1; i >= 0; i--) {
      const s = this.shockwaves[i];
      s.r += (s.maxR - s.r) * Math.min(1, rawDt * 7.5);
      s.alpha -= rawDt * 1.9;
      if (s.alpha <= 0) this.shockwaves.splice(i, 1);
    }
    // v92 黑帝斯式命中金光斩裂更新 + 林川提灯靠近文物/证物唤醒浮升荧光金尘！
    for (let i = this.hitSparks.length - 1; i >= 0; i--) {
      this.hitSparks[i].life -= rawDt;
      if (this.hitSparks[i].life <= 0) this.hitSparks.splice(i, 1);
    }
    if (this.running && Math.random() < 0.28) {
      for (const e of this.entities) {
        if (e.caught || (e.kind !== 'relic' && e.kind !== 'clue')) continue;
        if (Math.hypot(e.x - d.x, e.y - d.y) < 220) {
          this.particles.push({
            x: e.x + (Math.random() - 0.5) * 34,
            y: e.y + (Math.random() - 0.5) * 18,
            vx: (Math.random() - 0.5) * 16,
            vy: -26 - Math.random() * 24,
            r: 1.8 + Math.random() * 2.0,
            color: e.kind === 'clue' ? '#ff9e78' : '#ffe294',
            life: 0.75,
            maxLife: 0.75,
          });
          break;
        }
      }
    }
    for (let i = this.popups.length - 1; i >= 0; i--) {
      const p = this.popups[i];
      p.y -= 30 * rawDt;
      p.life -= rawDt;
      if (p.life <= 0) this.popups.splice(i, 1);
    }
    for (let i = this.coins.length - 1; i >= 0; i--) {
      const c = this.coins[i];
      c.t += rawDt / c.dur;
      if (c.t >= 1) this.coins.splice(i, 1);
    }

    this._emitHud();
  }

  _emitHud() {
    if (!this.cb.onHud) return;
    const depthM = Math.max(0, Math.round(((this.diver.y - this.waterY) / (this.worldH - this.waterY)) * 48));
    this.cb.onHud({
      day: this.day,
      maxDays: this.maxDays,
      waterIdx: this.waterIdx,
      timeLeft: Math.ceil(this.timeLeft),
      score: this.score,
      nightScore: this.nightScore,
      targetScore: WATERS[this.waterIdx].targetScore,
      goalCleared: this.goalCleared,
      combo: this.combo,
      fever: this.fever,
      feverRatio: this.fever ? this.feverTimer / 10 : Math.min(1, this.combo / this.build.feverThreshold),
      museumCount: this.museum.size,
      skillCd: Math.ceil(this.skillCd),
      bulletTime: this.bulletTime > 0,
      weapon: this.weapon,
      bounty: this.bounty,
      tutStep: this.tutStep,
      depthM,
      o2Pct: Math.round((this.diver.o2 / this.diver.maxO2) * 100),
      carryCount: this.diver.carry.length,
      carryMax: this.diver.carryMax,
      hasBanner: this.bossBannerTimer > 0 || this.eventBanner.timer > 0,
    });
  }

  render() {
    const ctx = this.ctx;
    const W = this.w;
    const H = this.h;
    const wy = this.waterY;
    const camY = this.cameraY;

    ctx.save();
    if (this.camZoom > 1.001) {
      ctx.translate(W * 0.5, H * 0.5);
      ctx.scale(this.camZoom, this.camZoom);
      ctx.translate(-W * 0.5, -H * 0.5);
    }
    if (this.shake > 0.3) {
      ctx.translate((Math.random() - 0.5) * this.shake, (Math.random() - 0.5) * this.shake);
    }

    // === 1. 世界坐标系（随 cameraY 纵向滚动）===
    ctx.save();
    ctx.translate(0, -camY);

    // 1A. 水上 30% 松江实景地标全景
    const wDef = WATERS[this.waterIdx];
    const bgImg = this.images.get(wDef.image);
    if (camY < wy + 20) {
      if (bgImg && bgImg.complete && bgImg.naturalWidth > 0) {
        const iw = bgImg.naturalWidth;
        const ih = bgImg.naturalHeight;
        const scale = Math.max(W / iw, (wy + 30) / ih);
        const dw = iw * scale;
        const dh = ih * scale;
        ctx.drawImage(bgImg, (W - dw) * 0.5, wy - dh + 16, dw, dh);
      } else {
        ctx.fillStyle = '#0d1b24';
        ctx.fillRect(0, 0, W, wy + 20);
      }
      const skyTint = ctx.createLinearGradient(0, 0, 0, wy);
      skyTint.addColorStop(0, 'rgba(5, 11, 16, 0.58)');
      skyTint.addColorStop(0.65, 'rgba(6, 14, 20, 0.14)');
      skyTint.addColorStop(1, 'rgba(9, 34, 42, 0.45)');
      ctx.fillStyle = skyTint;
      ctx.fillRect(0, 0, W, wy);

      // v71 水上江南暮雾飘带 + 14 粒秋夜暖金萤火微光 + 月色水波碎银倒影！
      ctx.save();
      for (let m = 0; m < 3; m++) {
        const mx = ((this.time * (14 + m * 6) + m * W * 0.42) % (W + 420)) - 210;
        const my = wy - 28 - m * 36;
        const mg = ctx.createRadialGradient(mx, my, 12, mx, my, 210);
        mg.addColorStop(0, 'rgba(180, 224, 226, 0.085)');
        mg.addColorStop(1, 'rgba(180, 224, 226, 0)');
        ctx.fillStyle = mg;
        ctx.beginPath();
        ctx.ellipse(mx, my, 210, 28, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalCompositeOperation = 'lighter';
      for (let f = 0; f < 14; f++) {
        const fx = ((f * 97 + Math.sin(this.time * 0.7 + f * 1.9) * 34 + this.time * (8 + (f % 3) * 4)) % W + W) % W;
        const fy = 36 + (f % 5) * ((wy - 56) / 5) + Math.cos(this.time * 1.3 + f * 2.1) * 10;
        const fa = 0.25 + 0.55 * Math.max(0, Math.sin(this.time * 2.6 + f * 1.7));
        const fg = ctx.createRadialGradient(fx, fy, 0.5, fx, fy, 7);
        fg.addColorStop(0, `rgba(255, 236, 168, ${fa.toFixed(2)})`);
        fg.addColorStop(1, 'rgba(255, 196, 86, 0)');
        ctx.fillStyle = fg;
        ctx.beginPath();
        ctx.arc(fx, fy, 7, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // 1B. 四大松江水域专属深度水色与光影氛围（暖琥珀仓城 / 碧翠秀野急流 / 靛蓝广富林沉城 / 紫金佘山星潭！）
    const biome = this._waterBiome();
    const deepGrad = ctx.createLinearGradient(0, wy, 0, this.worldH);
    deepGrad.addColorStop(0, biome.top);
    deepGrad.addColorStop(0.45, biome.mid);
    deepGrad.addColorStop(1, biome.bot);
    ctx.fillStyle = deepGrad;
    ctx.fillRect(0, wy, W, this.worldH - wy);

    const ruinImg = this.images.get(biome.underwaterBg || 'assets/underwater_ruins.jpg');
    if (ruinImg && ruinImg.complete && ruinImg.naturalWidth > 0) {
      ctx.save();
      ctx.globalAlpha = biome.ruinAlpha;
      const rScale = Math.max((W + 120) / ruinImg.naturalWidth, (this.worldH - wy) / ruinImg.naturalHeight);
      const rw = ruinImg.naturalWidth * rScale;
      const rh = ruinImg.naturalHeight * rScale;
      // 远景 3D 视差慢速反向位移 + 柔和江水流动呼吸起伏，让四座水底世界真正“活”在水流中！
      const waterDriftX = Math.sin(this.time * 0.48) * 10;
      const waterDriftY = Math.cos(this.time * 0.38) * 6;
      ctx.drawImage(ruinImg, (W - rw) * 0.5 - this.parallaxX * 0.85 + waterDriftX, wy + (this.worldH - wy - rh) * 0.5 + waterDriftY, rw, rh);
      ctx.restore();
    }

    // 中景/海底 22 株多节 S 形随波摇曳水草（随 4 大水域变色，且会受林川潜游与鼠标水流物理推弯！）
    this._drawSeabedKelp(ctx, W, wy, biome);

    // v80 电影级柔边羽毛丁达尔体积光柱（零硬边条纹！）+ 水面弯月面折射倒影 + 四大水域专属叙事氛围粒子
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 6; i++) {
      const rx = W * (0.08 + i * 0.165) + Math.sin(this.time * 0.45 + i * 1.3) * 38;
      const bw = 95 + (i % 3) * 38;
      const bh = 540 + (i % 2) * 120;
      const breathe = 0.72 + 0.28 * Math.sin(this.time * 0.9 + i * 1.7);
      ctx.save();
      ctx.translate(rx, wy - 6);
      ctx.rotate(0.16 + Math.sin(this.time * 0.35 + i) * 0.035);
      ctx.globalAlpha = breathe * 0.58;
      // 水平羽化渐变（左右边缘彻底透明，消除硬条纹感！）
      const hGrad = ctx.createLinearGradient(-bw, 0, bw, 0);
      hGrad.addColorStop(0, 'rgba(0, 0, 0, 0)');
      hGrad.addColorStop(0.32, biome.caustic || 'rgba(140, 240, 232, 0.08)');
      hGrad.addColorStop(0.5, biome.ray);
      hGrad.addColorStop(0.68, biome.caustic || 'rgba(140, 240, 232, 0.08)');
      hGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = hGrad;
      ctx.beginPath();
      ctx.moveTo(-bw * 0.55, 0);
      ctx.lineTo(bw * 0.55, 0);
      ctx.lineTo(bw * 1.15, bh);
      ctx.lineTo(-bw * 1.15, bh);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
    // 顶部水面折射弯月面微光 + 乌篷船灯水下柔波倒影
    const surfMeniscus = ctx.createLinearGradient(0, wy, 0, wy + 52);
    surfMeniscus.addColorStop(0, 'rgba(175, 248, 240, 0.22)');
    surfMeniscus.addColorStop(0.35, 'rgba(110, 210, 206, 0.08)');
    surfMeniscus.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = surfMeniscus;
    ctx.fillRect(0, wy, W, 52);
    const boatGlowX = this.boat.x + 28;
    const boatRef = ctx.createRadialGradient(boatGlowX, wy + 12, 4, boatGlowX, wy + 28, 125);
    boatRef.addColorStop(0, 'rgba(255, 214, 124, 0.28)');
    boatRef.addColorStop(0.5, 'rgba(255, 184, 86, 0.09)');
    boatRef.addColorStop(1, 'rgba(255, 170, 60, 0)');
    ctx.fillStyle = boatRef;
    ctx.beginPath();
    ctx.ellipse(boatGlowX, wy + 20, 125, 42, 0, 0, Math.PI * 2);
    ctx.fill();

    // 四大水域专属水下叙事氛围微尘（仓城暖金灯屑 / 秀野碧翠水珠 / 广富林玉青古尘 / 佘山星辉微芒）
    const moteCol = this.waterIdx === 0 ? '255, 218, 132' : this.waterIdx === 1 ? '122, 255, 232' : this.waterIdx === 2 ? '132, 224, 255' : '226, 192, 255';
    for (let k = 0; k < 28; k++) {
      const mx = ((k * 137.5 + Math.sin(this.time * 0.5 + k) * 44 + this.time * (this.waterIdx === 1 ? 36 : 8)) % W + W) % W;
      const my = wy + 30 + ((k * 89.3 - this.time * (10 + (k % 4) * 4)) % (this.worldH - wy - 60) + (this.worldH - wy - 60)) % (this.worldH - wy - 60);
      const ma = 0.18 + 0.36 * Math.max(0, Math.sin(this.time * 2.1 + k * 1.4));
      const mr = 1.6 + (k % 3) * 1.1;
      ctx.fillStyle = `rgba(${moteCol}, ${ma.toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(mx, my, mr, 0, Math.PI * 2);
      ctx.fill();
    }

    // 动态闪烁的水下焦散折射光丝（柔化透明度，自然穿透江面）
    ctx.strokeStyle = biome.caustic || 'rgba(170, 252, 242, 0.11)';
    ctx.lineWidth = 1.6;
    for (let c = 0; c < 4; c++) {
      const cy = wy + 28 + c * 68;
      ctx.globalAlpha = 0.72 - c * 0.15;
      ctx.beginPath();
      for (let x = 0; x <= W; x += 36) {
        const y = cy + Math.sin(x * 0.018 + this.time * (1.6 + c * 0.22) + c) * 12 + Math.cos(x * 0.032 - this.time * 1.3) * 5;
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
    // 秀野秘潭专属：横向高速急流银丝！
    if (biome.currentLines) {
      ctx.strokeStyle = 'rgba(155, 255, 245, 0.22)';
      ctx.lineWidth = 1.6;
      for (let i = 0; i < 16; i++) {
        const cx = ((i * 190 + this.time * 240) % (W + 180)) - 90;
        const cy = wy + 80 + (i % 7) * 155;
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.quadraticCurveTo(cx + 45, cy - 6, cx + 90, cy);
        ctx.stroke();
      }
    }
    ctx.restore();

    if (!this.titleBackdrop) {
      ctx.save();
      ctx.strokeStyle = 'rgba(130, 230, 220, 0.12)';
      ctx.fillStyle = 'rgba(160, 235, 225, 0.32)';
      ctx.font = 'bold 11px "PingFang SC", sans-serif';
      ctx.textAlign = 'left';
      ctx.setLineDash([6, 10]);
      const isEnDepth = getLang() === 'en';
      for (const m of [10, 20, 30, 40]) {
        const my = wy + (m / 48) * (this.worldH - wy);
        ctx.beginPath();
        ctx.moveTo(20, my);
        ctx.lineTo(W - 20, my);
        ctx.stroke();
        const depthLabel = isEnDepth
          ? (m === 10 ? 'Shallow Reef' : m === 20 ? 'Sunken Pier' : m === 30 ? 'Guangfulin Abyss' : 'Deep Vault')
          : (m === 10 ? '浅水鱼群层' : m === 20 ? '古渡遗址层' : m === 30 ? '广富林沉城深渊' : '暗渊重宝区');
        ctx.fillText(`— ${m}m ${depthLabel}`, 26, my - 5);
      }
      ctx.restore();
    }

    // 水下柔和动态波光焦散纹（Caustics）+ 远景生态小鱼群剪影
    ctx.save();
    for (let i = 0; i < 9; i++) {
      const cx = W * ((i * 0.12 + this.time * 0.014) % 1.08) - 30;
      const cy = wy + 60 + (i % 3) * 130 + Math.sin(this.time * 1.4 + i) * 18;
      const cg = ctx.createRadialGradient(cx, cy, 6, cx, cy, 110);
      cg.addColorStop(0, 'rgba(155, 248, 238, 0.085)');
      cg.addColorStop(1, 'rgba(155, 248, 238, 0)');
      ctx.fillStyle = cg;
      ctx.beginPath();
      ctx.ellipse(cx, cy, 110, 26, Math.sin(this.time * 0.5 + i) * 0.25, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = 'rgba(7, 30, 38, 0.45)';
    for (const s of this.bgShoals) {
      const sx = s.x * W;
      const sy = wy + s.y * (this.worldH - wy) + Math.sin(this.time * 2.2 + s.phase) * 6;
      const dir = s.spd >= 0 ? 1 : -1;
      ctx.beginPath();
      ctx.ellipse(sx, sy, s.size * 1.8, s.size * 0.7, 0, 0, Math.PI * 2);
      ctx.moveTo(sx - dir * s.size * 1.6, sy);
      ctx.lineTo(sx - dir * s.size * 2.7, sy - s.size * 0.8);
      ctx.lineTo(sx - dir * s.size * 2.7, sy + s.size * 0.8);
      ctx.closePath();
      ctx.fill();
    }
    // v88 深渊远景巨影（30m+ 水雾深处滑过的庞然古鱼剪影，纯视觉敬畏感！）
    if (this.abyssShadow) {
      const as = this.abyssShadow;
      const ax = as.x * W;
      const ay = wy + as.y * (this.worldH - wy) + Math.sin(this.time * 0.7) * 18;
      ctx.save();
      ctx.translate(ax, ay);
      ctx.scale(as.dir, 1);
      ctx.fillStyle = 'rgba(4, 18, 26, 0.34)';
      ctx.beginPath();
      ctx.moveTo(115, 0);
      ctx.quadraticCurveTo(45, -36, -55, -18);
      ctx.quadraticCurveTo(-115, -6, -155, -34);
      ctx.lineTo(-132, 0);
      ctx.lineTo(-158, 32);
      ctx.quadraticCurveTo(-112, 8, -52, 20);
      ctx.quadraticCurveTo(45, 36, 115, 0);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();

    // 中景活态微生态生物（太湖银鱼群 & 透明河虾，增添真实海底生命质感！）
    ctx.save();
    for (const sl of this.seaLife) {
      const sx = sl.x * W;
      const sy = wy + sl.y * (this.worldH - wy) + Math.sin(this.time * 4.5 + sl.phase) * 4;
      const dir = sl.vx >= 0 ? 1 : -1;
      ctx.save();
      ctx.translate(sx, sy);
      ctx.scale(dir, 1);
      if (sl.kind === 'minnow') {
        ctx.fillStyle = 'rgba(182, 248, 242, 0.52)';
        ctx.beginPath();
        ctx.ellipse(0, 0, sl.size * 2.1, sl.size * 0.62, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = 'rgba(255, 246, 206, 0.72)';
        ctx.beginPath();
        ctx.arc(sl.size * 1.1, -0.5, 1.1, 0, Math.PI * 2);
        ctx.fill();
        const wag = Math.sin(this.time * 16 + sl.phase) * 2.2;
        ctx.strokeStyle = 'rgba(160, 242, 236, 0.55)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(-sl.size * 1.9, 0);
        ctx.lineTo(-sl.size * 3.1, wag);
        ctx.stroke();
      } else {
        // 透明河虾（微光体节与摆动触须）
        ctx.strokeStyle = 'rgba(255, 224, 176, 0.48)';
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.arc(0, 0, sl.size * 1.3, 0.2, Math.PI * 1.15);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(sl.size * 1.2, -1);
        ctx.lineTo(sl.size * 3.2, -3 + Math.sin(this.time * 10 + sl.phase) * 2);
        ctx.stroke();
      }
      ctx.restore();
    }
    ctx.restore();

    // 气泡与浮游微粒
    for (const b of this.bubbles) {
      const bx = b.x * W + Math.sin(this.time * 2 + b.phase) * 8;
      const by = wy + b.y * (this.worldH - wy);
      ctx.strokeStyle = 'rgba(180, 250, 245, 0.28)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(bx, by, b.r, 0, Math.PI * 2);
      ctx.stroke();
    }
    for (const p of this.plankton) {
      const alpha = biome.starParticles ? 0.35 + Math.sin(this.time * 4.5 + p.phase) * 0.3 : 0.18 + Math.sin(this.time * 3 + p.phase) * 0.12;
      ctx.fillStyle = `${biome.plankton}${alpha.toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(p.x * W, wy + p.y * (this.worldH - wy), biome.starParticles ? p.r * 1.4 : p.r, 0, Math.PI * 2);
      ctx.fill();
    }

    // 漩涡
    if (this.activeEvent && this.activeEvent.kind === 'vortex') {
      this._drawVortex(ctx, this.activeEvent);
    }
    // v99 第 2 夜「秀野秘潭」可视化碧翠急流推力带（14m–24m 顺流加速绸带）
    if (this.waterIdx === 1 && this.running) {
      const curTop = wy + (this.worldH - wy) * 0.28;
      const curH = (this.worldH - wy) * 0.20;
      const flowDir = Math.sin(this.time * 0.22) >= 0 ? 1 : -1;
      ctx.save();
      const cg = ctx.createLinearGradient(0, curTop, 0, curTop + curH);
      cg.addColorStop(0, 'rgba(92, 245, 224, 0)');
      cg.addColorStop(0.5, 'rgba(92, 245, 224, 0.085)');
      cg.addColorStop(1, 'rgba(92, 245, 224, 0)');
      ctx.fillStyle = cg;
      ctx.fillRect(0, curTop, W, curH);
      ctx.strokeStyle = 'rgba(130, 252, 238, 0.34)';
      ctx.lineWidth = 1.6;
      for (let i = 0; i < 9; i++) {
        const rx = (((i * 190 + this.time * 165 * flowDir) % (W + 180)) + (W + 180)) % (W + 180) - 90;
        const ry = curTop + ((i * 37) % Math.max(40, curH - 20)) + 10;
        ctx.beginPath();
        ctx.moveTo(rx, ry);
        ctx.quadraticCurveTo(rx + 42 * flowDir, ry + Math.sin(this.time * 4 + i) * 7, rx + 84 * flowDir, ry);
        ctx.stroke();
      }
      ctx.restore();
    }
    // v100 第 3 夜「广富林沉城」四千年古玉地脉共鸣柱（26m–48m 缓回氧气 + 鱼叉蓄力加速 ×1.6！）
    if (this.waterIdx === 2 && this.running) {
      const lx = W * 0.5;
      const lyTop = wy + (this.worldH - wy) * 0.52;
      const lyBot = this.worldH;
      const pulse = 0.14 + Math.sin(this.time * 2.6) * 0.05;
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const lg = ctx.createLinearGradient(lx - 95, 0, lx + 95, 0);
      lg.addColorStop(0, 'rgba(114, 255, 232, 0)');
      lg.addColorStop(0.5, `rgba(114, 255, 232, ${pulse.toFixed(3)})`);
      lg.addColorStop(1, 'rgba(114, 255, 232, 0)');
      ctx.fillStyle = lg;
      ctx.fillRect(lx - 95, lyTop, 190, lyBot - lyTop);
      ctx.fillStyle = 'rgba(150, 255, 240, 0.72)';
      ctx.font = 'bold 11px "PingFang SC", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(getLang() === 'en' ? '✦ Ancient Jade Leyline (Fast Charge · +O₂) ✦' : '✦ 广富林古玉地脉（蓄力加速 · 缓回氧气）✦', lx, lyTop + 20);
      ctx.restore();
    }
    // v90 第 4 夜「佘山星潭」顾清远走私暗船水下猩红探照灯束
    if (this.waterIdx === 3 && this.running) {
      const sx = W * (0.5 + Math.sin(this.time * 0.32) * 0.34);
      const sy = wy - 6;
      const beamAng = Math.PI * 0.5 + Math.sin(this.time * 0.76) * 0.50;
      const beamLen = 620;
      const spread = 0.145;
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const sg = ctx.createRadialGradient(sx, sy, 12, sx, sy, beamLen);
      sg.addColorStop(0, 'rgba(255, 86, 62, 0.36)');
      sg.addColorStop(0.45, 'rgba(255, 72, 52, 0.16)');
      sg.addColorStop(1, 'rgba(255, 50, 40, 0)');
      ctx.fillStyle = sg;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.arc(sx, sy, beamLen, beamAng - spread, beamAng + spread);
      ctx.closePath();
      ctx.fill();
      // 暗船船底探照灯源红点
      ctx.fillStyle = 'rgba(255, 110, 82, 0.85)';
      ctx.beginPath();
      ctx.arc(sx, sy + 4, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // 波光水面与乌篷母船（带水下发光接驳回氧区！）
    this._drawWaterSurface(ctx, W, wy);
    this._drawBoatAndDockZone(ctx, wy);

    // 深渊古泉氧气柱 & 沉水松江古石碑 & 下坠走私铁锚
    this._drawVentsAndSteles(ctx);
    if (this.fallingAnchor) {
      const fa = this.fallingAnchor;
      ctx.save();
      ctx.strokeStyle = 'rgba(180, 195, 200, 0.72)';
      ctx.lineWidth = 4;
      ctx.setLineDash([8, 5]);
      ctx.beginPath();
      ctx.moveTo(fa.x, this.waterY - 20);
      ctx.lineTo(fa.x, fa.y);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.translate(fa.x, fa.y);
      ctx.fillStyle = '#3a4248';
      ctx.strokeStyle = '#c8a870';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(0, -18);
      ctx.lineTo(0, 18);
      ctx.moveTo(-22, 6);
      ctx.quadraticCurveTo(0, 26, 22, 6);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, -18, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // 水下实体 + 林川提灯实时 3D 点光源高光反射（靠近铜灯的文物/铜锣/官匣边缘泛起真实暖金高光！）
    const pickupLabels = [];
    for (const e of this.entities) {
      if (e.kind === 'relic') this._drawRelic(ctx, e, pickupLabels);
      else if (e.kind === 'fish') this._drawFish(ctx, e);
      else if (e.kind === 'orb') this._drawOrb(ctx, e);
      else if (e.kind === 'jelly') this._drawJelly(ctx, e);
      else if (e.kind === 'turtle') this._drawTurtle(ctx, e);
      else if (e.kind === 'chest') this._drawChest(ctx, e);
      else if (e.kind === 'timber') this._drawTimber(ctx, e);
      else if (e.kind === 'clue') this._drawClue(ctx, e, pickupLabels);
      else if (e.kind === 'mine') this._drawMine(ctx, e);
      else if (e.kind === 'bell') this._drawBell(ctx, e);

      if (this.running && (e.kind === 'relic' || e.kind === 'orb' || e.kind === 'turtle' || e.kind === 'chest')) {
        const dist = Math.hypot(e.x - this.diver.x, e.y - this.diver.y);
        if (dist < 280) {
          const strength = (1 - dist / 280) * 0.42;
          const lx = e.x + ((this.diver.x - e.x) / Math.max(1, dist)) * (e.radius * 0.45);
          const ly = e.y + ((this.diver.y - e.y) / Math.max(1, dist)) * (e.radius * 0.45);
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          const sg = ctx.createRadialGradient(lx, ly, 2, lx, ly, e.radius * 1.4);
          sg.addColorStop(0, `rgba(255, 224, 146, ${strength.toFixed(3)})`);
          sg.addColorStop(1, 'rgba(255, 190, 90, 0)');
          ctx.fillStyle = sg;
          ctx.beginPath();
          ctx.arc(lx, ly, e.radius * 1.4, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }
    }
    this._drawPickupLabels(ctx, pickupLabels);

    // Boss（含黑帝斯式红线冲撞预警！）
    if (this.boss) this._drawBoss(ctx, this.boss);
    // v85 青玉声呐探宝标记（F 键激活 4.8s：穿透暗渊高亮标注所有重宝、铁箍官匣与未勘察古碑！）
    if (this.jadeSonarTimer > 0) {
      ctx.save();
      const sa = Math.min(1, this.jadeSonarTimer * 1.2);
      const pulse = 0.65 + 0.35 * Math.sin(this.time * 10);
      ctx.globalAlpha = sa * pulse;
      for (const e of this.entities) {
        if (e.caught) continue;
        if (e.kind !== 'relic' && e.kind !== 'chest' && e.kind !== 'turtle' && e.kind !== 'clue') continue;
        ctx.strokeStyle = e.kind === 'clue' ? '#ff9268' : '#75ffea';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(e.x, e.y, (e.radius || 28) + 14 + Math.sin(this.time * 8) * 4, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = '#ffe294';
        ctx.beginPath();
        ctx.moveTo(e.x, e.y - (e.radius || 28) - 24);
        ctx.lineTo(e.x + 6, e.y - (e.radius || 28) - 16);
        ctx.lineTo(e.x, e.y - (e.radius || 28) - 8);
        ctx.lineTo(e.x - 6, e.y - (e.radius || 28) - 16);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    }

    // 撒网与鱼叉
    for (const n of this.nets) this._drawNet(ctx, n);
    for (const h of this.hooks) {
      // v101 广富林磁光环肉鸽卡可视化：发射鱼叉吸附鱼/文物时连出鎏金磁力光丝！
      if (this.build.magnetRadius > 0 && h.state === 'shoot') {
        ctx.save();
        ctx.strokeStyle = 'rgba(255, 224, 134, 0.55)';
        ctx.lineWidth = 1.6;
        ctx.setLineDash([5, 5]);
        for (const e of this.entities) {
          if (e.caught || (e.kind !== 'fish' && e.kind !== 'relic')) continue;
          if (Math.hypot(e.x - h.x, e.y - h.y) < this.build.magnetRadius) {
            ctx.beginPath();
            ctx.moveTo(h.x, h.y);
            ctx.lineTo(e.x, e.y);
            ctx.stroke();
          }
        }
        ctx.setLineDash([]);
        ctx.restore();
      }
      this._drawHook(ctx, h);
    }

    // 主角林川（仅在正式开局潜游后显示，保持开场主画面纯净电影构图！）
    if (this.running) this._drawDiver(ctx);

    // 震波与粒子
    for (const s of this.shockwaves) {
      ctx.save();
      ctx.strokeStyle = s.color;
      ctx.globalAlpha = Math.max(0, s.alpha);
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
    // v92 黑帝斯式命中金光十字斩裂火花
    for (const sp of this.hitSparks) {
      const a = Math.max(0, sp.life / sp.maxLife);
      const len = sp.size * (1.25 - a * 0.4);
      ctx.save();
      ctx.translate(sp.x, sp.y);
      ctx.rotate(sp.angle);
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = a;
      ctx.strokeStyle = sp.color;
      ctx.lineWidth = 3.2 * a;
      ctx.beginPath();
      ctx.moveTo(-len, 0);
      ctx.lineTo(len, 0);
      ctx.moveTo(0, -len * 0.55);
      ctx.lineTo(0, len * 0.55);
      ctx.stroke();
      ctx.restore();
    }
    // 鼠标划水微光涟漪尾迹
    for (const mt of this.mouseTrail) {
      const a = Math.max(0, mt.life / mt.maxLife);
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = `rgba(142, 248, 238, ${(a * 0.45).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(mt.x, mt.y, mt.r * a, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    // 点击乌篷船点亮的归航金色导引线 + v94 满篓靠近船底时自动降下暖金接应光锥！
    if (this.running && this.diver.carry.length > 0 && Math.hypot(this.diver.x - this.boat.x, this.diver.y - this.waterY) < 210) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const hg = ctx.createLinearGradient(this.boat.x, this.waterY, this.boat.x, this.waterY + 170);
      hg.addColorStop(0, 'rgba(255, 224, 134, 0.34)');
      hg.addColorStop(1, 'rgba(255, 210, 102, 0)');
      ctx.fillStyle = hg;
      ctx.beginPath();
      ctx.moveTo(this.boat.x - 42, this.waterY);
      ctx.lineTo(this.boat.x + 42, this.waterY);
      ctx.lineTo(this.boat.x + 88, this.waterY + 170);
      ctx.lineTo(this.boat.x - 88, this.waterY + 170);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
    if (this.running && this.boatGuideTimer > 0) {
      ctx.save();
      ctx.strokeStyle = `rgba(255, 224, 138, ${Math.min(0.8, this.boatGuideTimer * 0.35).toFixed(3)})`;
      ctx.lineWidth = 2;
      ctx.setLineDash([8, 8]);
      ctx.beginPath();
      ctx.moveTo(this.diver.x, this.diver.y);
      ctx.lineTo(this.boat.x, this.waterY - 12);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }
    // 鼠标悬停目标：鎏金旋转锁定环 + 博物馆级检视浮卡
    if (!this.titleBackdrop && this.hoveredTarget) {
      const ht = this.hoveredTarget;
      ctx.save();
      ctx.translate(ht.x, ht.y);
      ctx.globalCompositeOperation = 'lighter';
      const hg = ctx.createRadialGradient(0, 0, ht.r * 0.3, 0, 0, ht.r * 1.45);
      hg.addColorStop(0, 'rgba(255, 224, 146, 0.22)');
      hg.addColorStop(1, 'rgba(255, 210, 110, 0)');
      ctx.fillStyle = hg;
      ctx.beginPath();
      ctx.arc(0, 0, ht.r * 1.45, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalCompositeOperation = 'source-over';
      ctx.save();
      ctx.rotate(this.time * 1.1);
      ctx.strokeStyle = 'rgba(244, 215, 146, 0.85)';
      ctx.lineWidth = 1.6;
      ctx.setLineDash([10, 7]);
      ctx.beginPath();
      ctx.arc(0, 0, ht.r + 4 + Math.sin(this.time * 5) * 2, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
      const tipY = -ht.r - 34;
      ctx.font = 'bold 12px "PingFang SC", sans-serif';
      const w1 = ctx.measureText(ht.title).width;
      ctx.font = '10.5px "PingFang SC", sans-serif';
      const w2 = ctx.measureText(ht.sub).width;
      const bw = Math.max(w1, w2) + 24;
      ctx.fillStyle = 'rgba(7, 15, 21, 0.88)';
      ctx.strokeStyle = 'rgba(232, 200, 128, 0.65)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(-bw * 0.5, tipY - 22, bw, 38, 6);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#f8e6bd';
      ctx.font = 'bold 12px "PingFang SC", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(ht.title, 0, tipY - 7);
      ctx.fillStyle = '#8ef5ea';
      ctx.font = '10.5px "PingFang SC", sans-serif';
      ctx.fillText(ht.sub, 0, tipY + 9);
      ctx.restore();
    }
    for (const p of this.particles) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    ctx.restore(); // 结束世界坐标系

    // === 2. 《渔帆暗涌》式深渊黑暗 + 林川防水铜灯笼动态光锥 ===
    this._renderDepthLanternMask(ctx, W, H, camY);

    // v96 34m+ 深渊水压暗角层次感（随下潜深度柔滑增强，凸显 48m 沉城敬畏感！）
    const curDepthM = Math.max(0, ((this.diver.y - this.waterY) / Math.max(1, this.worldH - this.waterY)) * 48);
    if (this.running && curDepthM >= 32) {
      const pAlpha = Math.min(0.42, ((curDepthM - 32) / 16) * 0.42);
      ctx.save();
      const vg = ctx.createRadialGradient(W * 0.5, H * 0.5, Math.min(W, H) * 0.30, W * 0.5, H * 0.5, Math.max(W, H) * 0.68);
      vg.addColorStop(0, 'rgba(2, 8, 16, 0)');
      vg.addColorStop(1, `rgba(2, 6, 14, ${pAlpha.toFixed(3)})`);
      ctx.fillStyle = vg;
      ctx.fillRect(0, 0, W, H);
      ctx.restore();
    }
    // v97 黄金狂潮（Golden Fever）全屏鎏金脉动光晕边框（黑帝斯式高燃心流视觉反馈！）
    if (this.running && this.fever) {
      const fa = 0.16 + Math.sin(this.time * 7.5) * 0.06;
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const fg = ctx.createRadialGradient(W * 0.5, H * 0.5, Math.min(W, H) * 0.36, W * 0.5, H * 0.5, Math.max(W, H) * 0.68);
      fg.addColorStop(0, 'rgba(255, 206, 92, 0)');
      fg.addColorStop(1, `rgba(255, 196, 72, ${fa.toFixed(3)})`);
      ctx.fillStyle = fg;
      ctx.fillRect(0, 0, W, H);
      ctx.restore();
    }
    // v101 Boss 狂暴二阶段全屏暗渊猩红脉动边框（魂类/黑帝斯式决战压迫感！）
    if (this.running && this.boss && this.boss.phase2) {
      const ba = 0.22 + Math.sin(this.time * 9.5) * 0.08;
      ctx.save();
      const bg = ctx.createRadialGradient(W * 0.5, H * 0.5, Math.min(W, H) * 0.34, W * 0.5, H * 0.5, Math.max(W, H) * 0.68);
      bg.addColorStop(0, 'rgba(255, 42, 32, 0)');
      bg.addColorStop(1, `rgba(220, 32, 26, ${ba.toFixed(3)})`);
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, W, H);
      ctx.restore();
    }

    // === 2B. 前景 3D 视差摇曳水草剪影 + 近镜头虚化景深光斑（Unreal/Ori 电影级立体景深！）===
    ctx.save();
    const kelpParallax = camY * 0.18;
    for (const k of this.kelp) {
      const bx = k.x * W + this.parallaxX * 1.15;
      const by = H + 20 - (kelpParallax % 80) * 0.25;
      const sway = Math.sin(this.time * k.sway + k.phase) * 24;
      ctx.fillStyle = 'rgba(3, 12, 16, 0.68)';
      ctx.beginPath();
      ctx.moveTo(bx - 16, by);
      ctx.quadraticCurveTo(bx - 10 + sway * 0.5, by - k.h * 0.55, bx + sway, by - k.h);
      ctx.quadraticCurveTo(bx + 12 + sway * 0.45, by - k.h * 0.5, bx + 16, by);
      ctx.closePath();
      ctx.fill();
    }
    ctx.globalCompositeOperation = 'lighter';
    for (const bk of this.bokeh) {
      const bx = ((bk.x * W + this.time * bk.vx + this.parallaxX * 1.45) % (W + 120) + (W + 120)) % (W + 120) - 60;
      const by = ((bk.y * H + this.time * bk.vy - camY * 0.35) % (H + 120) + (H + 120)) % (H + 120) - 60;
      const ba = 0.045 + Math.sin(this.time * 1.6 + bk.phase) * 0.025;
      const bg = ctx.createRadialGradient(bx, by, 2, bx, by, bk.r);
      bg.addColorStop(0, `rgba(255, 228, 162, ${ba.toFixed(3)})`);
      bg.addColorStop(1, 'rgba(114, 240, 232, 0)');
      ctx.fillStyle = bg;
      ctx.beginPath();
      ctx.arc(bx, by, bk.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // === 3. 屏幕坐标系：飘字、飞币、低氧红边警报、横幅 ===
    ctx.save();
    for (const p of this.popups) {
      const sy = p.y - camY;
      ctx.globalAlpha = Math.min(1, (p.life / p.maxLife) * 1.4);
      ctx.font = `800 ${p.size}px "PingFang SC", sans-serif`;
      ctx.textAlign = 'center';
      ctx.lineWidth = 4;
      ctx.strokeStyle = 'rgba(4, 10, 14, 0.85)';
      ctx.strokeText(p.text, p.x, sy);
      ctx.fillStyle = p.color;
      ctx.fillText(p.text, p.x, sy);
    }
    ctx.restore();

    // 飞币
    for (const c of this.coins) {
      if (c.t < 0) continue;
      const u = Math.min(1, c.t);
      const x = (1 - u) * (1 - u) * c.sx + 2 * (1 - u) * u * c.cx + u * u * c.tx;
      const y = (1 - u) * (1 - u) * c.sy + 2 * (1 - u) * u * c.cy + u * u * c.ty;
      ctx.save();
      ctx.fillStyle = '#ffd86b';
      ctx.strokeStyle = '#996012';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(x, y, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#301c05';
      ctx.fillRect(x - 2, y - 2, 4, 4);
      ctx.restore();
    }

    // 35mm 电影胶片感青金柔暗角（聚焦林川与水下提灯光锥主体！）
    ctx.save();
    const filmVig = ctx.createRadialGradient(W * 0.5, H * 0.5, H * 0.34, W * 0.5, H * 0.5, W * 0.74);
    filmVig.addColorStop(0, 'rgba(0, 0, 0, 0)');
    filmVig.addColorStop(1, 'rgba(2, 8, 14, 0.44)');
    ctx.fillStyle = filmVig;
    ctx.fillRect(0, 0, W, H);
    if (this.cinemaFlash > 0) {
      const fg = ctx.createRadialGradient(W * 0.5, H * 0.5, 40, W * 0.5, H * 0.5, W * 0.65);
      fg.addColorStop(0, `rgba(255, 232, 160, ${this.cinemaFlash * 0.36})`);
      fg.addColorStop(1, 'rgba(114, 255, 240, 0)');
      ctx.fillStyle = fg;
      ctx.fillRect(0, 0, W, H);
    }
    ctx.restore();

    // 低氧心跳红晕警报 (< 28% O₂)
    const o2Ratio = this.diver.o2 / this.diver.maxO2;
    if (this.running && o2Ratio < 0.28) {
      const pulse = 0.22 + Math.sin(this.time * 10) * 0.14;
      const vg = ctx.createRadialGradient(W * 0.5, H * 0.5, H * 0.25, W * 0.5, H * 0.5, W * 0.65);
      vg.addColorStop(0, 'rgba(255, 40, 30, 0)');
      vg.addColorStop(1, `rgba(255, 48, 36, ${pulse})`);
      ctx.fillStyle = vg;
      ctx.fillRect(0, 0, W, H);
    }

    // 狂潮金边 & 慢镜翡翠边
    if (this.fever || this.bulletTime > 0) {
      ctx.save();
      ctx.strokeStyle = this.bulletTime > 0 ? 'rgba(114, 255, 240, 0.55)' : 'rgba(255, 206, 94, 0.55)';
      ctx.lineWidth = 8;
      ctx.strokeRect(4, 4, W - 8, H - 8);
      ctx.restore();
    }

    if (this.lightningFlash > 0) {
      ctx.fillStyle = `rgba(220, 248, 255, ${this.lightningFlash * 0.4})`;
      ctx.fillRect(0, 0, W, H);
    }

    // 天象特效（梅雨斜雨丝 / 子夜烟波江雾）
    if (this.weather?.id === 'rain') {
      ctx.save();
      ctx.strokeStyle = 'rgba(180, 232, 240, 0.28)';
      ctx.lineWidth = 1.2;
      for (const rd of this.raindrops) {
        const rx = ((rd.x * W + this.time * 120) % (W + 40)) - 20;
        const ry = ((rd.y * H + this.time * rd.spd) % H);
        ctx.beginPath();
        ctx.moveTo(rx, ry);
        ctx.lineTo(rx - 4, ry + rd.len);
        ctx.stroke();
      }
      ctx.restore();
    } else if (this.weather?.id === 'fog') {
      ctx.save();
      const fg = ctx.createLinearGradient(0, 0, 0, H * 0.55);
      fg.addColorStop(0, 'rgba(180, 212, 218, 0.22)');
      fg.addColorStop(1, 'rgba(180, 212, 218, 0)');
      ctx.fillStyle = fg;
      ctx.fillRect(0, 0, W, H * 0.55);
      ctx.restore();
    }

    ctx.restore(); // 界面题签不随场景的击中震动或镜头缩放移动。
    if (this.running) {
      this._drawDiveNotices(ctx);
      this._drawDepthSonar(ctx, W, H);
    }
  }

  _drawDiveNotices(ctx) {
    const isEn = getLang() === 'en';
    const compact = !!this.compactHud;
    const carryingLifeline = this._isCarryingLifeline();
    const title = this.sceneTitleCard;
    const titleVisible = !carryingLifeline && title?.timer > 0.25;
    const banner = this.eventBanner.timer > 0 ? DIVE_NOTICES[this.eventBanner.id] : null;
    const tideActive = this.eventBanner.id === 'tide' && this.eventBanner.timer > 0;
    const tide = tideActive ? (isEn ? `Tonight’s tide · ${this.weather.nameEn}` : `今夜天象 · ${this.weather.name}`) : '';
    const o2Ratio = this.diver.o2 / this.diver.maxO2;
    const deepEnough = this.cameraY > 140;
    const lowOxygen = !this._isAtBoat() && o2Ratio < 0.38;
    const basketFull = deepEnough && this.diver.carry.length >= this.diver.carryMax;
    const depth = Math.max(0, Math.round((this.diver.y - this.waterY) / (this.worldH - this.waterY) * 48));
    let top = (this.hudInset || (compact ? 88 : 62)) + (compact ? 10 : 16);

    const draw = (text, options) => {
      top += this._drawDiveNotice(ctx, top, text, options) + (compact ? 7 : 10);
    };

    if (lowOxygen) {
      draw(
        isEn ? 'Low oxygen' : '氧气告急',
        {
          tone: 'danger',
          boatCue: true,
          detail: carryingLifeline
            ? (isEn ? 'Surface now · Bring Shen the lifeline' : '立即上浮 · 把断索交给沈伯')
            : (isEn ? `Return to the boat (${depth}m)` : `游回乌篷船（${depth}m）`),
        }
      );
    }

    if (this.bossBannerTimer > 0) {
      draw(
        isEn ? 'The Xiuye Perch King emerges' : '秀野巨型四鳃鲈皇现身',
        {
          tone: 'boss',
          detail: isEn ? 'Dash past its charge; strike when it tires' : '冲刺避开扑杀，趁力竭反击',
          alpha: Math.min(1, this.bossBannerTimer * 3),
        }
      );
    } else if (banner) {
      const [heading, detail] = isEn ? banner.en : banner.zh;
      draw(heading, { detail, tone: banner.tone, alpha: Math.min(1, this.eventBanner.timer * 3) });
    }

    if (this.bellBlessTimer > 0) {
      const seconds = this.bellBlessTimer.toFixed(1);
      draw(isEn ? `Ancient bell · Unlimited O₂ ${seconds}s` : `古钟护体 · 无限氧气 ${seconds} 秒`, { tone: 'scene' });
    } else if (carryingLifeline && !lowOxygen) {
      draw(isEn ? 'Lifeline in basket · Surface to reach Shen' : '断索在篓 · 上浮交给沈伯', { tone: 'scene', boatCue: true });
    } else if (basketFull && !lowOxygen) {
      draw(
        isEn ? `Basket full · Unload at the boat (${depth}m)` : `渔篓已满 · 返回船底卸货（${depth}m）`,
        { tone: 'scene', boatCue: true }
      );
    }

    if (titleVisible) {
      const heading = isEn ? `Night ${this.day} · ${NIGHT_LOCATIONS_EN[this.waterIdx] || title.title}` : `第 ${this.day} 夜 · ${title.title}`;
      const details = isEn || (compact && tide) ? tide : [title.sub, tide].filter(Boolean).join('　/　');
      const progress = 1 - title.timer / title.max;
      draw(heading, {
        detail: details,
        tone: 'chapter',
        alpha: Math.max(0, Math.min(1, progress * 6, title.timer * 2)),
      });
    } else {
      if (tide && !banner && this.bossBannerTimer <= 0) {
        draw(tide, { tone: 'depth', alpha: Math.min(1, this.eventBanner.timer * 2.5) });
      }
      if (this.depthBanner?.timer > 0 && this.bossBannerTimer <= 0 && !lowOxygen) {
        draw(this.depthBanner.title, {
          detail: compact ? '' : this.depthBanner.sub,
          tone: 'depth',
          alpha: Math.min(1, this.depthBanner.timer * 2.5),
        });
      }
    }
  }

  _drawDiveNotice(ctx, top, title, { detail = '', tone, alpha = 1, boatCue = false }) {
    const compact = !!this.compactHud;
    const chapter = tone === 'chapter';
    const boss = tone === 'boss';
    const featured = chapter || boss;
    const ink = NOTICE_INK[tone];
    const titleSize = featured ? (compact ? 23 : chapter ? 31 : 27) : (compact ? 16 : 18);
    const labelFont = featured ? `700 ${titleSize}px "Songti SC", "STSong", Georgia, serif` : `650 ${titleSize}px "PingFang SC", sans-serif`;
    const detailFont = `${compact ? 15 : 14}px "PingFang SC", sans-serif`;
    const maxTextWidth = Math.min(560, this.w - (compact ? 88 : 112));
    const reliefWidth = featured ? (compact ? 24 : 34) : 0;
    const reliefTrack = reliefWidth + (featured ? (compact ? 8 : 12) : 0);

    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';
    ctx.font = labelFont;
    const titleInk = ctx.measureText(title);
    const titleWidth = Math.min(maxTextWidth - reliefTrack, titleInk.width);
    const titleHeight = titleInk.actualBoundingBoxAscent + titleInk.actualBoundingBoxDescent;
    const headingHeight = Math.max(titleHeight, reliefWidth * 0.72);
    const titleBaseline = top + (headingHeight - titleHeight) * 0.5 + titleInk.actualBoundingBoxAscent;
    ctx.font = detailFont;
    const detailInk = ctx.measureText(detail);
    const detailWidth = Math.min(maxTextWidth, detailInk.width);
    const detailBaseline = top + headingHeight + (compact ? 11 : 14) + detailInk.actualBoundingBoxAscent;
    const textBottom = detail ? detailBaseline + detailInk.actualBoundingBoxDescent : top + headingHeight;
    const lineY = textBottom + 8;
    const height = Math.ceil(lineY - top + 4);
    const inkWidth = Math.max(titleWidth + reliefTrack, detailWidth);
    const halfWash = inkWidth * 0.5 + (compact ? 30 : 42);
    const edge = halfWash + (compact ? 13 : 20);
    const x = boatCue ? Math.max(edge, Math.min(this.w - edge, this.boat.x)) : this.w * 0.5;

    ctx.globalAlpha = alpha;
    ctx.save();
    ctx.translate(x, top + height * 0.5);
    ctx.scale(halfWash, height * 0.72);
    const wash = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
    wash.addColorStop(0, 'rgba(4, 13, 18, 0.91)');
    wash.addColorStop(0.62, 'rgba(4, 13, 18, 0.67)');
    wash.addColorStop(1, 'rgba(4, 13, 18, 0)');
    ctx.fillStyle = wash;
    ctx.fillRect(-1, -1, 2, 2);
    ctx.restore();

    if (featured) {
      const reliefX = x - (titleWidth + reliefTrack) * 0.5 + reliefWidth * 0.5;
      this._drawBridgeRelief(ctx, reliefX, top + headingHeight * 0.5, reliefWidth / 34, boss);
    }
    ctx.shadowColor = 'rgba(0, 5, 8, 0.95)';
    ctx.shadowBlur = 4;
    ctx.font = labelFont;
    ctx.fillStyle = ink.title;
    ctx.fillText(title, x + reliefTrack * 0.5, titleBaseline, maxTextWidth - reliefTrack);
    if (detail) {
      ctx.font = detailFont;
      ctx.fillStyle = ink.detail;
      ctx.fillText(detail, x, detailBaseline, maxTextWidth);
    }
    ctx.shadowBlur = 0;
    const ruleWidth = Math.min(featured ? 88 : 60, inkWidth * 0.44);
    const rule = ctx.createLinearGradient(x - ruleWidth, lineY, x + ruleWidth, lineY);
    rule.addColorStop(0, 'rgba(0, 0, 0, 0)');
    rule.addColorStop(0.5, ink.rule);
    rule.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = rule;
    ctx.fillRect(x - ruleWidth, lineY, ruleWidth * 2, 1);
    if (boatCue) {
      ctx.strokeStyle = ink.rule;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(x - 4, top - 1);
      ctx.lineTo(x, top - 5);
      ctx.lineTo(x + 4, top - 1);
      ctx.stroke();
    }
    ctx.restore();
    return height;
  }

  _drawBridgeRelief(ctx, x, y, scale, danger) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';

    const copper = ctx.createLinearGradient(0, -10, 0, 8);
    copper.addColorStop(0, '#d4ba86');
    copper.addColorStop(0.45, '#899886');
    copper.addColorStop(0.7, '#507468');
    copper.addColorStop(1, '#7e694c');
    ctx.fillStyle = copper;
    ctx.strokeStyle = '#ac956c';
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.moveTo(-14, 3);
    ctx.bezierCurveTo(-8, 2, -8, -9, 0, -9);
    ctx.bezierCurveTo(8, -9, 8, 2, 14, 3);
    ctx.lineTo(14, 6);
    ctx.bezierCurveTo(8, 5, 7, -5, 0, -5);
    ctx.bezierCurveTo(-7, -5, -8, 5, -14, 6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = '#c5ac79';
    ctx.beginPath();
    ctx.moveTo(0, -5);
    ctx.lineTo(0, -2);
    ctx.moveTo(-2.8, 0.8);
    ctx.lineTo(0, -1);
    ctx.lineTo(2.8, 0.8);
    ctx.stroke();
    ctx.fillStyle = danger ? '#cf7058' : '#d6a565';
    ctx.fillRect(-1.75, 1.5, 3.5, 4.3);
    ctx.strokeStyle = '#a38b61';
    ctx.strokeRect(-1.75, 1.5, 3.5, 4.3);

    ctx.strokeStyle = '#a0b1a0';
    ctx.beginPath();
    ctx.moveTo(-15, 9);
    ctx.bezierCurveTo(-8, 5.5, -6, 11.6, 1, 8.3);
    ctx.bezierCurveTo(7, 5.7, 10, 10.4, 15, 8);
    ctx.moveTo(-12, 11);
    ctx.bezierCurveTo(-8, 8.8, -4, 13, 1, 10.7);
    ctx.bezierCurveTo(7, 8.1, 10, 12.4, 12, 10.5);
    ctx.stroke();
    ctx.restore();
  }

  _drawVentsAndSteles(ctx) {
    // 1. 古泉氧气喷眼（升腾银白气泡柱，悬停其中持续补氧！）
    for (const v of this.vents) {
      ctx.save();
      const colG = ctx.createLinearGradient(v.x, v.y, v.x, v.y - 165);
      colG.addColorStop(0, 'rgba(114, 255, 240, 0.34)');
      colG.addColorStop(0.6, 'rgba(114, 255, 240, 0.14)');
      colG.addColorStop(1, 'rgba(114, 255, 240, 0)');
      ctx.fillStyle = colG;
      ctx.beginPath();
      ctx.moveTo(v.x - 18, v.y);
      ctx.lineTo(v.x + 18, v.y);
      ctx.lineTo(v.x + 34, v.y - 165);
      ctx.lineTo(v.x - 34, v.y - 165);
      ctx.closePath();
      ctx.fill();

      // 泉眼青石底座
      ctx.fillStyle = '#182b33';
      ctx.strokeStyle = 'rgba(124, 244, 232, 0.45)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.ellipse(v.x, v.y, 26, 9, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // 动态上升气泡颗粒（鼠标悬停气眼时气泡加速上涌！）
      const ventHover = this.hoveredTarget && this.hoveredTarget.ref === v;
      const bSpeed = ventHover ? 1.25 : 0.65;
      for (let i = 0; i < (ventHover ? 12 : 8); i++) {
        const u = ((this.time * bSpeed + i * (ventHover ? 0.083 : 0.125)) % 1);
        const bx = v.x + Math.sin(this.time * 4 + i * 2) * (10 + u * 14);
        const by = v.y - u * 155;
        ctx.strokeStyle = `rgba(180, 255, 248, ${(1 - u) * 0.72})`;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(bx, by, 2.2 + (1 - u) * 3.2, 0, Math.PI * 2);
        ctx.stroke();
      }
      if (!this.titleBackdrop) {
        ctx.fillStyle = '#8ef7ee';
        ctx.font = 'bold 10px "PingFang SC", sans-serif';
        ctx.textAlign = 'center';
        const label = getLang() === 'en' ? (v.ridge ? 'Ridge vent · O₂' : 'O₂ Bubble Vent') : (v.ridge ? '石脊气眼 · 补氧' : '古泉气眼 · 补氧');
        ctx.fillText(label, v.x, v.y + 20);
      }
      ctx.restore();
    }

    // 2. 沉水松江古石碑（真实 PBR 透明古碑精灵，彻底告别灰矩形！）
    for (const st of this.steles) {
      ctx.save();
      ctx.translate(st.x, st.y);
      const glow = st.discovered ? 0.65 : 0.28 + Math.sin(this.time * 2.4) * 0.12;
      const g = ctx.createRadialGradient(0, -10, 4, 0, -10, 56);
      g.addColorStop(0, `rgba(255, 214, 120, ${glow})`);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, -10, 56, 0, Math.PI * 2);
      ctx.fill();

      const steleImg = this.images.get('assets/sprites/sprite_stele.png');
      if (steleImg && steleImg.complete && steleImg.naturalWidth > 0) {
        const sw = 68;
        const sh = sw * (steleImg.naturalHeight / steleImg.naturalWidth);
        ctx.drawImage(steleImg, -sw * 0.5, -sh * 0.65, sw, sh);
      }
      if (!this.titleBackdrop && (this._nearFocus(st.x, st.y) || st.discovered)) {
        const isEn = getLang() === 'en';
        ctx.fillStyle = st.discovered ? '#ffe294' : '#d8f4f0';
        ctx.font = 'bold 10px "PingFang SC", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(st.discovered ? (isEn ? 'Stele Surveyed ✓' : `${st.title} ✓`) : (isEn ? 'Ancient Stele · Approach' : '古碑 · 提灯靠近勘察'), 0, 32);
      }
      ctx.restore();
    }
  }

  _drawDepthSonar(ctx, W, H) {
    const x = W - 26;
    const top = Math.max(110, (this.hudInset || 0) + 26);
    const bottomClearance = this.touchUi ? (H <= 600 ? 220 : 170) : 96;
    const len = H - bottomClearance - top;
    if (len < 60) return;
    const toY = (worldY) => top + Math.max(0, Math.min(1, (worldY - this.waterY) / (this.worldH - this.waterY))) * len;

    ctx.save();
    ctx.fillStyle = 'rgba(6, 14, 20, 0.55)';
    ctx.strokeStyle = 'rgba(128, 224, 218, 0.25)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(x - 10, top - 14, 20, len + 28, 10);
    ctx.fill();
    ctx.stroke();

    // 水面船标
    ctx.fillStyle = '#ffe08a';
    ctx.beginPath();
    ctx.arc(x, top, 4.5, 0, Math.PI * 2);
    ctx.fill();

    // 古泉气眼（青色圆点）
    ctx.fillStyle = '#72fff0';
    for (const v of this.vents) {
      ctx.beginPath();
      ctx.arc(x, toY(v.y), 3, 0, Math.PI * 2);
      ctx.fill();
    }
    // v97 十二年旧案关键证物纵尺信标（脉动绯金菱形，直觉提示证物所在水深！）
    for (const e of this.entities) {
      if (e.caught || e.kind !== 'clue') continue;
      const cy = toY(e.y);
      const r = 4.6 + Math.sin(this.time * 8) * 1.2;
      ctx.fillStyle = '#ff9268';
      ctx.beginPath();
      ctx.moveTo(x, cy - r);
      ctx.lineTo(x + r, cy);
      ctx.lineTo(x, cy + r);
      ctx.lineTo(x - r, cy);
      ctx.closePath();
      ctx.fill();
    }

    // 铁箍官匣（金色菱点）
    ctx.fillStyle = '#ffcf6b';
    for (const e of this.entities) {
      if (e.kind === 'turtle' || e.kind === 'chest') {
        ctx.fillRect(x - 2.5, toY(e.y) - 2.5, 5, 5);
      }
    }

    // Boss 红点闪烁
    if (this.boss) {
      ctx.fillStyle = '#ff5238';
      ctx.beginPath();
      ctx.arc(x, toY(this.boss.y), 5 + Math.sin(this.time * 12) * 1.2, 0, Math.PI * 2);
      ctx.fill();
    }

    // 林川当前深度亮白指示标
    const dy = toY(this.diver.y);
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#72fff0';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(x, dy, 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  _renderDepthLanternMask(ctx, W, H, camY) {
    const depthRatio = Math.max(0, Math.min(1, (this.diver.y - this.waterY) / (this.worldH - this.waterY)));
    const darkness = Math.max(0, (depthRatio - 0.18) * 0.82); // 浅水完全明亮，越往深渊越暗，靠提灯照亮！
    if (darkness <= 0.02) return;

    const lc = this.lightCtx;
    const lw = this.lightCanvas.width;
    const lh = this.lightCanvas.height;
    const sx = lw / W;
    const sy = lh / H;

    lc.save();
    lc.globalCompositeOperation = 'source-over';
    lc.clearRect(0, 0, lw, lh);
    lc.fillStyle = `rgba(2, 10, 16, ${Math.min(0.76, darkness)})`;
    lc.fillRect(0, 0, lw, lh);

    // 挖空林川身周柔光 + 随鼠标旋转的明代防水铜灯笼前向光锥！
    const dx = this.diver.x * sx;
    const dy = (this.diver.y - camY) * sy;
    lc.globalCompositeOperation = 'destination-out';

    const rad = lc.createRadialGradient(dx, dy, 18 * sx, dx, dy, 230 * sx);
    rad.addColorStop(0, 'rgba(0,0,0,1)');
    rad.addColorStop(1, 'rgba(0,0,0,0)');
    lc.fillStyle = rad;
    lc.beginPath();
    lc.arc(dx, dy, 230 * sx, 0, Math.PI * 2);
    lc.fill();

    // 方向性提灯光锥
    const ang = this.diver.aimAngle;
    const coneLen = 420 * sx;
    const spread = 0.44;
    const cg = lc.createRadialGradient(dx, dy, 10 * sx, dx, dy, coneLen);
    cg.addColorStop(0, 'rgba(0,0,0,0.95)');
    cg.addColorStop(0.75, 'rgba(0,0,0,0.6)');
    cg.addColorStop(1, 'rgba(0,0,0,0)');
    lc.fillStyle = cg;
    lc.beginPath();
    lc.moveTo(dx, dy);
    lc.arc(dx, dy, coneLen, ang - spread, ang + spread);
    lc.closePath();
    lc.fill();
    lc.restore();

    ctx.drawImage(this.lightCanvas, 0, 0, W, H);
  }

  _drawWaterSurface(ctx, W, wy) {
    ctx.save();
    // 乌篷船头暖灯在水下形成的柔和摇曳倒影（打通水上与水下的电影光影衔接！）
    const rx = this.boat.x + 68;
    const rg = ctx.createRadialGradient(rx, wy + 18, 4, rx, wy + 26, 72);
    rg.addColorStop(0, 'rgba(255, 224, 138, 0.32)');
    rg.addColorStop(1, 'rgba(255, 170, 64, 0)');
    ctx.fillStyle = rg;
    ctx.beginPath();
    ctx.ellipse(rx, wy + 22, 72 + Math.sin(this.time * 4) * 6, 20, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = 'rgba(180, 250, 240, 0.65)';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    for (let x = 0; x <= W; x += 24) {
      const y = wy + Math.sin(x * 0.025 + this.time * 3.0) * 3.5;
      if (x === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
    ctx.restore();
  }

  _drawBoatAndDockZone(ctx, wy) {
    const bx = this.boat.x;
    const by = wy + this.boat.bob - 6;

    // 水下柔和发光「回船卸货/补氧区」光圈
    ctx.save();
    const g = ctx.createRadialGradient(bx, wy + 24, 12, bx, wy + 24, 105);
    g.addColorStop(0, this.diver.carry.length > 0 ? 'rgba(255, 224, 120, 0.36)' : 'rgba(114, 255, 240, 0.22)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(bx, wy + 24, 105, 0, Math.PI * 2);
    ctx.fill();
    if (this.diver.carry.length > 0 && !this._isCarryingLifeline()) {
      ctx.fillStyle = '#ffe594';
      ctx.font = 'bold 12px "PingFang SC", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(
        getLang() === 'en'
          ? `↑ Swim to Boat to Bank (${this.diver.carry.length}) & Refill O₂`
          : `↑ 游回船底卸货变现（${this.diver.carry.length}件）& 补满氧气`,
        bx,
        wy + 46
      );
    }
    ctx.restore();

    // 乌篷舟 / 升级船体（真实 PBR 透明抠图精灵！）
    ctx.save();
    ctx.translate(bx, by - 4);
    ctx.rotate(Math.sin(this.time * 1.8) * 0.025 + Math.sin(this.time * 14) * this.boat.rock);
    if (this.boatId === 'blue_sail') {
      ctx.fillStyle = '#1d4f7a';
      ctx.strokeStyle = '#d9ecf7';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, -18);
      ctx.quadraticCurveTo(36, -62, 10, -104);
      ctx.lineTo(-10, -98);
      ctx.quadraticCurveTo(8, -56, -10, -18);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    const boatImg = this.images.get('assets/sprites/sprite_boat.png');
    if (boatImg && boatImg.complete && boatImg.naturalWidth > 0) {
      const bw = 220;
      const bh = bw * (boatImg.naturalHeight / boatImg.naturalWidth);
      ctx.drawImage(boatImg, -bw * 0.5, -bh * 0.72, bw, bh);
    }
    const lg = ctx.createRadialGradient(82, -18, 2, 82, -18, 34);
    lg.addColorStop(0, 'rgba(255, 226, 140, 0.75)');
    lg.addColorStop(1, 'rgba(255, 160, 50, 0)');
    ctx.fillStyle = lg;
    ctx.beginPath();
    ctx.arc(82, -18, 34, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  _drawDiver(ctx) {
    const d = this.diver;
    const diverImg = this.images.get('assets/sprites/sprite_diver.png');
    const dw = 104;
    const dh = diverImg && diverImg.naturalWidth > 0 ? dw * (diverImg.naturalHeight / diverImg.naturalWidth) : 59;

    // 冲刺水波残影（Hades 手感！）
    for (const a of d.afterimages) {
      ctx.save();
      ctx.translate(a.x, a.y);
      ctx.scale(a.facing, 1);
      ctx.globalAlpha = a.alpha * 0.42;
      if (diverImg && diverImg.complete && diverImg.naturalWidth > 0) {
        ctx.drawImage(diverImg, -dw * 0.5, -dh * 0.5, dw, dh);
      }
      ctx.restore();
    }

    // 360° 瞄准辅助虚线 / 撒网落点圈
    ctx.save();
    if (this.weapon === 'net') {
      const { tx, ty, radius } = this._getNetCast();
      ctx.strokeStyle = 'rgba(117, 255, 234, 0.72)';
      ctx.lineWidth = 2;
      ctx.setLineDash([7, 6]);
      ctx.beginPath();
      ctx.arc(tx, ty, radius, 0, Math.PI * 2);
      ctx.stroke();
    } else if (this.hooks.length === 0) {
      const { angle, distance } = this._getHarpoonAim();
      const charged = this.charging && this.charge >= 0.72;
      const range = charged ? CHARGED_HARPOON_RANGE : HARPOON_RANGE;
      // Extend the short guide only when aimed at an actual target.
      const len = Math.min(distance || (charged ? 260 : 170), range);
      ctx.strokeStyle = charged ? 'rgba(255, 214, 102, 0.92)' : 'rgba(255, 228, 156, 0.42)';
      ctx.lineWidth = this.charging ? 2.6 : 1.5;
      ctx.setLineDash([8, 6]);
      ctx.beginPath();
      ctx.moveTo(d.x, d.y);
      ctx.lineTo(d.x + Math.cos(angle) * len, d.y + Math.sin(angle) * len);
      ctx.stroke();
    }
    ctx.setLineDash([]);
    ctx.restore();

    // === v73 电影级体积提灯光束（Volumetric Brass Lantern Cone，照亮暗渊与漂浮金尘！）===
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const lx0 = d.x + d.facing * 20;
    const ly0 = d.y + 4;
    const coneL = 340;
    const coneSpread = 0.34;
    const beamG = ctx.createRadialGradient(lx0, ly0, 8, lx0, ly0, coneL);
    beamG.addColorStop(0, 'rgba(255, 230, 148, 0.28)');
    beamG.addColorStop(0.45, 'rgba(255, 206, 110, 0.11)');
    beamG.addColorStop(1, 'rgba(255, 180, 72, 0)');
    ctx.fillStyle = beamG;
    ctx.beginPath();
    ctx.moveTo(lx0, ly0);
    ctx.arc(lx0, ly0, coneL, d.aimAngle - coneSpread, d.aimAngle + coneSpread);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // 主角林川真实 PBR 透明精灵（带自然潜游起伏、微倾与提灯暖晕！）
    ctx.save();
    ctx.translate(d.x, d.y + Math.sin(this.time * 4.2) * 2.5);
    const swimTilt = Math.max(-0.34, Math.min(0.34, d.vy * 0.0012));
    ctx.rotate(swimTilt);
    ctx.scale(d.facing, 1);
    const breath = 1 + Math.sin(this.time * 7.5) * 0.025;
    ctx.scale(breath, 2 - breath);

    if (d.hurtFlash > 0) {
      ctx.filter = 'brightness(1.7) sepia(1) hue-rotate(-40deg)';
    }
    if (diverImg && diverImg.complete && diverImg.naturalWidth > 0) {
      ctx.drawImage(diverImg, -dw * 0.5, -dh * 0.5, dw, dh);
    }
    ctx.filter = 'none';

    // 手提铜灯暖光柔晕
    const lg = ctx.createRadialGradient(26, 6, 2, 26, 6, 36);
    lg.addColorStop(0, 'rgba(255, 224, 130, 0.58)');
    lg.addColorStop(1, 'rgba(255, 160, 50, 0)');
    ctx.fillStyle = lg;
    ctx.beginPath();
    ctx.arc(26, 6, 36, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // === Diegetic 身侧弧形氧气条 + 蓄力条 + 渔篓件数 ===
    ctx.save();
    ctx.translate(d.x, d.y);
    // v99 千年古钟文脉护体：林川周身旋转鎏金护体光环！
    if (this.bellBlessTimer > 0) {
      ctx.save();
      ctx.rotate(this.time * 1.8);
      ctx.strokeStyle = `rgba(255, 226, 134, ${(0.55 + Math.sin(this.time * 8) * 0.2).toFixed(2)})`;
      ctx.lineWidth = 2.6;
      ctx.setLineDash([14, 8]);
      ctx.beginPath();
      ctx.arc(0, 0, 52, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }
    const o2Ratio = Math.max(0, Math.min(1, d.o2 / d.maxO2));
    ctx.strokeStyle = 'rgba(10, 22, 30, 0.65)';
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.arc(0, 0, 44, Math.PI * 0.72, Math.PI * 1.28);
    ctx.stroke();
    ctx.strokeStyle = o2Ratio < 0.28 ? '#ff5942' : '#72fff0';
    ctx.lineWidth = 3.6;
    ctx.beginPath();
    ctx.arc(0, 0, 44, Math.PI * 0.72, Math.PI * (0.72 + 0.56 * o2Ratio));
    ctx.stroke();

    if (this.charging && this.charge > 0.04) {
      const ready = this.charge >= 0.72;
      ctx.strokeStyle = ready ? '#ffe078' : '#9eeae2';
      ctx.lineWidth = ready ? 5.0 : 4.2;
      ctx.beginPath();
      ctx.arc(0, 0, 44, -Math.PI * 0.28, -Math.PI * 0.28 + Math.PI * 0.56 * this.charge);
      ctx.stroke();
      // 蓄力满格瞬间触发鱼叉尖端金色星芒闪耀（静音也能直觉感知破甲就绪！）
      if (ready) {
        const tx = Math.cos(d.aimAngle) * 44;
        const ty = Math.sin(d.aimAngle) * 44;
        const sg = ctx.createRadialGradient(tx, ty, 1, tx, ty, 18);
        sg.addColorStop(0, 'rgba(255, 246, 198, 0.95)');
        sg.addColorStop(1, 'rgba(255, 200, 72, 0)');
        ctx.fillStyle = sg;
        ctx.beginPath();
        ctx.arc(tx, ty, 18, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    const depthM = Math.max(0, Math.round(((d.y - this.waterY) / (this.worldH - this.waterY)) * 48));
    ctx.fillStyle = 'rgba(7, 16, 22, 0.76)';
    ctx.beginPath();
    ctx.roundRect(-42, -52, 84, 18, 8);
    ctx.fill();
    ctx.fillStyle = d.carry.length >= d.carryMax ? '#ffcf6b' : '#d8f4f0';
    ctx.font = 'bold 10.5px "PingFang SC", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(getLang() === 'en' ? `${depthM}m · Bag ${d.carry.length}/${d.carryMax}` : `${depthM}m · 篓 ${d.carry.length}/${d.carryMax}`, 0, -39);
    // v88 首夜前 14 秒零门槛幽灵按键引导（做出对应操作自动推进消散）
    if (this.day === 1 && this.ghostHint && this.ghostHint.timer > 0 && !(this.ghostHint.moved && this.ghostHint.fired && this.ghostHint.sonared)) {
      const isEn = getLang() === 'en';
      const tap = this.weapon === 'net'
        ? (isEn ? 'Tap the water to cast' : '轻点水域撒网')
        : (isEn ? 'Tap a target · hold to charge' : '轻点目标，长按可蓄力');
      const click = this.weapon === 'net'
        ? (isEn ? 'Click the water to cast' : '点击水域撒网')
        : (isEn ? 'Click to catch · hold to charge' : '点击捕捞，长按可蓄力');
      const hints = this.touchUi
        ? [isEn ? 'Drag to swim' : '拖动水面下方潜游', tap, isEn ? 'Tap Sonar to find clues' : '点声呐找线索']
        : [isEn ? 'WASD · Swim' : 'WASD 潜游', click, isEn ? 'F · Jade Sonar' : 'F · 青玉声呐'];
      const hintTxt = !this.ghostHint.moved ? hints[0] : !this.ghostHint.fired ? hints[1] : hints[2];
      const ha = Math.min(0.88, this.ghostHint.timer * 0.45);
      ctx.save();
      ctx.globalAlpha = ha;
      ctx.font = 'bold 11px "PingFang SC", sans-serif';
      const hw = ctx.measureText(hintTxt).width + 22;
      ctx.fillStyle = 'rgba(7, 18, 25, 0.78)';
      ctx.strokeStyle = 'rgba(117, 255, 234, 0.65)';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.roundRect(-hw * 0.5, 42, hw, 22, 11);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#9efbf0';
      ctx.textAlign = 'center';
      ctx.fillText(hintTxt, 0, 57);
      ctx.restore();
    }
    ctx.restore();
  }

  _drawHook(ctx, h) {
    ctx.save();
    // 戴夫式拉扯张力绳索：收鱼/重宝时绳索微微弯曲震动！
    const mx = (this.diver.x + h.x) * 0.5;
    const my = (this.diver.y + h.y) * 0.5 + (h.caught ? Math.sin(this.time * 36) * 8 : 0);
    ctx.strokeStyle = h.charged ? '#ffe078' : '#d8b46c';
    ctx.lineWidth = h.charged ? 3 : 2;
    ctx.beginPath();
    ctx.moveTo(this.diver.x, this.diver.y);
    ctx.quadraticCurveTo(mx, my, h.x, h.y);
    ctx.stroke();

    ctx.translate(h.x, h.y);
    ctx.rotate(h.angle);
    // 蓄力满格青铜鱼叉附加破水黄金穿刺光锥！
    if (h.charged) {
      const cg = ctx.createRadialGradient(8, 0, 2, 0, 0, 28);
      cg.addColorStop(0, 'rgba(255, 240, 150, 0.92)');
      cg.addColorStop(1, 'rgba(255, 184, 60, 0)');
      ctx.fillStyle = cg;
      ctx.beginPath();
      ctx.arc(4, 0, 28, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = h.charged ? '#fff0a8' : '#e0b868';
    ctx.beginPath();
    ctx.moveTo(16, 0);
    ctx.lineTo(-6, -8);
    ctx.lineTo(-2, 0);
    ctx.lineTo(-6, 8);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  _drawNet(ctx, n) {
    ctx.save();
    const r = n.expanded ? n.radius : 20 + n.t * 44;
    ctx.globalAlpha = n.expanded ? Math.max(0, n.fade / 0.45) : 0.9;
    ctx.strokeStyle = '#75ffea';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(n.x, n.y, r, 0, Math.PI * 2);
    ctx.stroke();
    for (let a = 0; a < Math.PI; a += Math.PI / 5) {
      ctx.beginPath();
      ctx.moveTo(n.x - Math.cos(a) * r, n.y - Math.sin(a) * r);
      ctx.lineTo(n.x + Math.cos(a) * r, n.y + Math.sin(a) * r);
      ctx.stroke();
    }
    ctx.restore();
  }

  // 顶级美术去噪原则：仅在林川靠近或提灯/鼠标瞄准扫过时浮现物品名与估价，告别满屏浮字！
  _nearFocus(x, y) {
    if (this.titleBackdrop) return false;
    const dDiver = Math.hypot(this.diver.x - x, this.diver.y - y);
    const dMouse = Math.hypot(this.mouse.x - x, this.mouse.y + this.cameraY - y);
    return dDiver < 195 || dMouse < 125;
  }

  _drawSeabedKelp(ctx, W, wy, biome) {
    const deep = this.worldH - wy;
    const isRapid = !!biome.currentLines;
    const baseColors = [
      'rgba(32, 74, 58, 0.52)',  // 仓城暖绿水草
      'rgba(18, 108, 92, 0.58)', // 秀野碧翠长水草
      'rgba(18, 66, 94, 0.52)',  // 广富林幽蓝水草
      'rgba(52, 42, 88, 0.52)',  // 佘山紫金深渊水草
    ];
    const strokeCol = baseColors[this.waterIdx] || baseColors[0];
    const wxMouse = this.mouse.x;
    const wyMouse = this.mouse.y + this.cameraY;

    ctx.save();
    for (const k of this.seabedKelp) {
      const x0 = k.rx * W;
      const y0 = wy + k.ry * deep;
      // 鼠标划水或林川游近时产生真实物理推弯！
      let targetBend = isRapid ? 26 : 0;
      const dm = Math.hypot(wxMouse - x0, wyMouse - (y0 - k.h * 0.5));
      if (dm < 110) targetBend += ((x0 - wxMouse) / Math.max(12, dm)) * (1 - dm / 110) * 34;
      if (this.running) {
        const dd = Math.hypot(this.diver.x - x0, this.diver.y - (y0 - k.h * 0.5));
        if (dd < 120) targetBend += ((x0 - this.diver.x) / Math.max(12, dd)) * (1 - dd / 120) * 38;
      }
      k.bend += (targetBend - k.bend) * 0.08;

      for (let b = 0; b < k.blades; b++) {
        const bx = x0 + (b - (k.blades - 1) * 0.5) * 11;
        const bh = k.h * (b === 1 ? 1.0 : 0.78);
        const spd = k.speed * (isRapid ? 1.85 : 1.0);
        const sway1 = Math.sin(this.time * spd + k.phase + b * 0.9) * (isRapid ? 18 : 11) + k.bend * 0.45;
        const sway2 = Math.sin(this.time * spd + k.phase + b * 0.9 + 1.1) * (isRapid ? 32 : 20) + k.bend;
        ctx.strokeStyle = strokeCol;
        ctx.lineWidth = b === 1 ? 5.2 : 3.6;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(bx, y0);
        ctx.bezierCurveTo(
          bx + sway1 * 0.6, y0 - bh * 0.35,
          bx + sway1, y0 - bh * 0.7,
          bx + sway2, y0 - bh
        );
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  _drawPickupLabels(ctx, labels) {
    if (!labels.length) return;
    const transform = ctx.getTransform();
    const pixelX = this.canvas.width / this.w;
    const pixelY = this.canvas.height / this.h;
    const placed = this.touchLabelExclusions.map(({ x, y, w, h }) => ({
      left: (x * pixelX - transform.e) / transform.a,
      right: ((x + w) * pixelX - transform.e) / transform.a,
      top: (y * pixelY - transform.f) / transform.d,
      bottom: ((y + h) * pixelY - transform.f) / transform.d,
    }));
    const top = Math.max(this.waterY + 8, this.cameraY + Math.max(10, this.hudInset || 0));
    const bottom = this.cameraY + this.h - 18;
    const height = 20;
    labels.sort((a, b) => Number(b.keyEvidence) - Number(a.keyEvidence));
    ctx.save();
    ctx.font = '600 11.5px "PingFang SC", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const label of labels) {
      if (label.y < top - 45 || label.y > bottom + 30) continue;
      const width = Math.min(this.w - 20, Math.ceil(ctx.measureText(label.text).width) + 16);
      const space = label.away * 25;
      const offsets = [[0, 0], [0, space], [-42, 0], [42, 0], [0, -space], [0, space * 2], [0, -space * 2], [0, -space * 3]];
      const position = offsets
        .map(([dx, dy]) => ({
          x: Math.max(10, Math.min(this.w - width - 10, label.x - width / 2 + dx)),
          y: Math.max(top, Math.min(bottom - height, label.y + dy)),
        }))
        .find(({ x, y }) => !placed.some((box) => (
          x < box.right + 5 && x + width > box.left - 5 &&
          y < box.bottom + 5 && y + height > box.top - 5
        )));
      if (!position) continue;
      const { x, y } = position;
      placed.push({ left: x, right: x + width, top: y, bottom: y + height });
      ctx.fillStyle = 'rgba(5, 13, 20, 0.86)';
      ctx.strokeStyle = label.keyEvidence ? 'rgba(255, 153, 108, 0.72)' : 'rgba(246, 209, 126, 0.52)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(x, y, width, height, 5);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = label.keyEvidence ? '#ffd3ac' : '#ffe7a0';
      ctx.fillText(label.text, x + width / 2, y + height / 2, width - 12);
    }
    ctx.restore();
  }

  _drawRelic(ctx, e, labels) {
    const r = e.radius;
    const bob = Math.sin(this.time * 2.1 + e.phase) * 5.5;
    const tilt = Math.sin(this.time * 1.45 + e.phase * 1.3) * 0.085;
    const pulse = 0.88 + Math.sin(this.time * 2.8 + e.phase) * 0.14;
    ctx.save();
    ctx.translate(e.x, e.y + bob);
    const g = ctx.createRadialGradient(0, 0, r * 0.2, 0, 0, r * 2.25 * pulse);
    g.addColorStop(0, `${e.color}66`);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, r * 2.25 * pulse, 0, Math.PI * 2);
    ctx.fill();

    // 缓慢浮升的微气泡（赋予文物真实水底质感）
    const bu = (this.time * 0.38 + e.phase) % 1;
    ctx.strokeStyle = `rgba(195, 252, 246, ${(1 - bu) * 0.55})`;
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.arc(Math.sin(this.time * 3 + e.phase) * 8, -r * 0.6 - bu * 36, 1.8 + (1 - bu) * 1.6, 0, Math.PI * 2);
    ctx.stroke();

    ctx.save();
    ctx.rotate(tilt);
    // 3D 水底立体投影，赋予文物雕塑级体积感！
    ctx.shadowColor = 'rgba(2, 10, 15, 0.62)';
    ctx.shadowBlur = 16;
    ctx.shadowOffsetY = 9;
    const cutImg = this.images.get(`assets/sprites/relic_${e.relicId}.png`);
    if (cutImg && cutImg.complete && cutImg.naturalWidth > 0) {
      const sz = r * 2.25;
      const rw = cutImg.naturalWidth >= cutImg.naturalHeight ? sz : sz * (cutImg.naturalWidth / cutImg.naturalHeight);
      const rh = cutImg.naturalHeight > cutImg.naturalWidth ? sz : sz * (cutImg.naturalHeight / cutImg.naturalWidth);
      ctx.drawImage(cutImg, -rw * 0.5, -rh * 0.5, rw, rh);
    }
    ctx.shadowColor = 'transparent';
    ctx.shadowBlur = 0;
    ctx.shadowOffsetY = 0;
    // 周期性水下古物璀璨星芒高光闪烁！
    const glint = Math.max(0, Math.sin(this.time * 2.2 + e.phase * 2.1) - 0.72) / 0.28;
    if (glint > 0.02) {
      ctx.save();
      ctx.translate(r * 0.35, -r * 0.35);
      ctx.globalAlpha = glint * 0.9;
      ctx.strokeStyle = '#fff5cf';
      ctx.lineWidth = 1.6;
      const gl = 6 + glint * 8;
      ctx.beginPath();
      ctx.moveTo(-gl, 0); ctx.lineTo(gl, 0);
      ctx.moveTo(0, -gl); ctx.lineTo(0, gl);
      ctx.stroke();
      ctx.restore();
    }
    ctx.restore();

    if (!e.caught && this._nearFocus(e.x, e.y)) {
      const isEn = getLang() === 'en';
      const rName = isEn ? (RELIC_NAMES_EN[e.relicId] || e.name) : e.name;
      labels.push({
        text: isEn ? `${rName} · ${e.value}` : `${rName} · ${e.value}两`,
        x: e.x, y: e.y + bob + r + 6, away: 1, keyEvidence: false,
      });
    }
    ctx.restore();
  }

  _drawFish(ctx, e) {
    ctx.save();
    const bobY = Math.sin(this.time * 4.2 + e.phase) * 3.6;
    ctx.translate(e.x, e.y + bobY);
    if (e.vx < 0) ctx.scale(-1, 1);
    // 真实鱼身游动俯仰角 + 尾鳍摆动伸缩 + 水底投影与鱼鳞反光！
    ctx.rotate(Math.cos(this.time * 4.2 + e.phase) * 0.085);
    const swim = 1 + Math.sin(this.time * (e.isKing ? 12 : 9) + e.phase) * 0.055;
    ctx.scale(swim, 2 - swim);
    const img = this.images.get(e.isLuckyCarp ? 'assets/sprites/sprite_lucky_carp.png' : (e.isKing ? 'assets/sprites/sprite_boss_perch.png' : 'assets/sprites/sprite_perch.png'));
    const fw = e.isKing ? 96 : 68;
    const fh = img && img.naturalWidth > 0 ? fw * (img.naturalHeight / img.naturalWidth) : fw * 0.52;
    if (e.isKing) {
      const g = ctx.createRadialGradient(0, 0, 8, 0, 0, 48);
      g.addColorStop(0, 'rgba(255, 214, 102, 0.42)');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, 0, 48, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.shadowColor = 'rgba(2, 12, 16, 0.52)';
    ctx.shadowBlur = 12;
    ctx.shadowOffsetY = 7;
    if (img && img.complete && img.naturalWidth > 0) {
      ctx.drawImage(img, -fw * 0.5, -fh * 0.5, fw, fh);
    }
    ctx.shadowColor = 'transparent';
    ctx.shadowBlur = 0;
    ctx.shadowOffsetY = 0;
    // 鱼身鳞片随水流掠过的青银微光（v102 祥瑞赤金鲤皇周身散发鎏金圣光与飘落金尘！）
    if (e.isLuckyCarp) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const lg = ctx.createRadialGradient(0, 0, 6, 0, 0, 44);
      lg.addColorStop(0, 'rgba(255, 232, 128, 0.58)');
      lg.addColorStop(1, 'rgba(255, 196, 56, 0)');
      ctx.fillStyle = lg;
      ctx.beginPath();
      ctx.arc(0, 0, 44, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    const scaleShine = Math.max(0, Math.sin(this.time * 3.4 + e.phase * 1.7) - 0.65) / 0.35;
    if (scaleShine > 0.05) {
      ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = `rgba(190, 255, 245, ${(scaleShine * 0.22).toFixed(2)})`;
      ctx.beginPath();
      ctx.ellipse(4, -2, fw * 0.22, fh * 0.16, -0.2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  _drawBoss(ctx, b) {
    if (b.state === 'telegraph') {
      ctx.save();
      const pulse = 0.55 + Math.sin(this.time * 28) * 0.35;
      ctx.strokeStyle = `rgba(255, 64, 48, ${pulse})`;
      ctx.lineWidth = 6;
      ctx.setLineDash([14, 8]);
      ctx.beginPath();
      ctx.moveTo(b.x, b.y);
      ctx.lineTo(b.x + Math.cos(b.chargeAngle) * 440, b.y + Math.sin(b.chargeAngle) * 440);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }

    ctx.save();
    ctx.translate(b.x, b.y);
    // v85 二阶段暗渊漩涡视觉环
    if (b.phase2) {
      ctx.save();
      ctx.rotate(this.time * 2.8);
      ctx.strokeStyle = 'rgba(255, 88, 62, 0.45)';
      ctx.lineWidth = 2.5;
      ctx.setLineDash([18, 14]);
      ctx.beginPath();
      ctx.arc(0, 0, 128 + Math.sin(this.time * 8) * 8, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }
    const dir = b.vx < 0 ? -1 : 1;
    ctx.save();
    ctx.scale(dir, 1);
    const swim = 1 + Math.sin(this.time * 9) * 0.04;
    ctx.scale(swim, 2 - swim);
    const g = ctx.createRadialGradient(0, 0, 16, 0, 0, 100);
    g.addColorStop(0, b.state === 'winded' ? 'rgba(255, 224, 110, 0.55)' : b.state === 'telegraph' ? 'rgba(255, 60, 40, 0.62)' : 'rgba(130, 210, 200, 0.32)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, 100, 0, Math.PI * 2);
    ctx.fill();

    const bossImg = this.images.get('assets/sprites/sprite_boss_perch.png');
    if (b.hitFlash > 0) ctx.filter = 'brightness(2.2)';
    if (bossImg && bossImg.complete && bossImg.naturalWidth > 0) {
      const bw = 188;
      const bh = bw * (bossImg.naturalHeight / bossImg.naturalWidth);
      ctx.drawImage(bossImg, -bw * 0.5, -bh * 0.5, bw, bh);
    }
    ctx.filter = 'none';
    ctx.restore();

    ctx.fillStyle = 'rgba(10, 14, 18, 0.85)';
    ctx.beginPath();
    ctx.roundRect(-52, -62, 104, 18, 6);
    ctx.fill();
    for (let i = 0; i < b.maxHp; i++) {
      ctx.fillStyle = i < b.hp ? '#ff6a3c' : 'rgba(255,255,255,0.18)';
      ctx.fillRect(-44 + i * 30, -57, 24, 8);
    }
    if (b.state === 'winded') {
      // v95 破绽弱点鎏金呼吸锁定准星（一眼识别 2× 暴击窗口！）
      ctx.save();
      ctx.rotate(this.time * 2.2);
      ctx.strokeStyle = `rgba(255, 224, 120, ${(0.72 + Math.sin(this.time * 12) * 0.25).toFixed(2)})`;
      ctx.lineWidth = 2.6;
      ctx.setLineDash([12, 8]);
      ctx.beginPath();
      ctx.arc(0, 0, 56 + Math.sin(this.time * 10) * 4, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
      ctx.fillStyle = '#ffe078';
      ctx.font = 'bold 13px "PingFang SC", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(getLang() === 'en' ? '✦ VULNERABLE! STRIKE FOR 2× CRIT! ✦' : '✦ 破绽！快蓄力反击暴击！✦', 0, -72);
    }
    ctx.restore();
  }

  _drawOrb(ctx, e) {
    ctx.save();
    ctx.translate(e.x, e.y + Math.sin(this.time * 2.4 + e.phase) * 4.5);
    const ringR = 28 + Math.sin(this.time * 3.2 + e.phase) * 5;
    ctx.strokeStyle = `rgba(255, 214, 120, ${(0.22 + Math.sin(this.time * 3.2 + e.phase) * 0.14).toFixed(2)})`;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(0, 0, ringR, 0, Math.PI * 2);
    ctx.stroke();
    ctx.save();
    ctx.rotate(Math.sin(this.time * 1.6 + e.phase) * 0.12);
    const img = this.images.get('assets/sprites/sprite_gong.png');
    if (img && img.complete && img.naturalWidth > 0) {
      const gw = 54;
      const gh = gw * (img.naturalHeight / img.naturalWidth);
      ctx.drawImage(img, -gw * 0.5, -gh * 0.5, gw, gh);
    }
    ctx.restore();
    if (this._nearFocus(e.x, e.y)) {
      ctx.fillStyle = '#ffe594';
      ctx.font = 'bold 10.5px "PingFang SC", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(getLang() === 'en' ? 'Ming Naval Gong' : '嘉靖水师铜锣', 0, 38);
    }
    ctx.restore();
  }

  _drawJelly(ctx, e) {
    ctx.save();
    ctx.translate(e.x, e.y + Math.sin(this.time * 2.8 + e.phase) * 5.5);
    const flick = 34 + Math.sin(this.time * 7.5 + e.phase) * 5;
    const g = ctx.createRadialGradient(0, -2, 4, 0, -2, flick);
    g.addColorStop(0, 'rgba(255, 220, 128, 0.65)');
    g.addColorStop(1, 'rgba(255, 160, 56, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, -2, flick, 0, Math.PI * 2);
    ctx.fill();
    ctx.save();
    ctx.rotate(Math.sin(this.time * 1.9 + e.phase) * 0.14);
    const img = this.images.get('assets/sprites/sprite_lantern.png');
    if (img && img.complete && img.naturalWidth > 0) {
      const lw = 58;
      const lh = lw * (img.naturalHeight / img.naturalWidth);
      ctx.drawImage(img, -lw * 0.5, -lh * 0.5, lw, lh);
    }
    ctx.restore();
    // 河灯向上飘散的暖金火星微粒
    const su = (this.time * 0.55 + e.phase) % 1;
    ctx.fillStyle = `rgba(255, 234, 165, ${(1 - su) * 0.8})`;
    ctx.beginPath();
    ctx.arc(Math.sin(this.time * 4 + e.phase) * 10, -14 - su * 28, 2.0 * (1 - su * 0.5), 0, Math.PI * 2);
    ctx.fill();
    if (this._nearFocus(e.x, e.y)) {
      ctx.fillStyle = '#ffebc2';
      ctx.font = 'bold 10.5px "PingFang SC", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(getLang() === 'en' ? 'Lotus Lantern +5s/+O₂' : '荷花河灯 +5秒/+氧', 0, -28);
    }
    ctx.restore();
  }

  _drawTurtle(ctx, e) {
    ctx.save();
    const bob = Math.sin(this.time * 1.5 + (e.phase || 0)) * 2.8;
    ctx.translate(e.x, e.y + bob);
    // 铁箍官匣箱缝隐隐透出的鎏金宝光 + 逃逸微气泡
    const gg = ctx.createRadialGradient(0, 0, 6, 0, 0, 48);
    gg.addColorStop(0, `rgba(255, 210, 108, ${(0.24 + Math.sin(this.time * 3 + (e.phase || 0)) * 0.12).toFixed(2)})`);
    gg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = gg;
    ctx.beginPath();
    ctx.arc(0, 0, 48, 0, Math.PI * 2);
    ctx.fill();
    ctx.save();
    ctx.rotate(Math.sin(this.time * 1.1 + (e.phase || 0)) * 0.045);
    const img = this.images.get('assets/sprites/sprite_chest.png');
    if (img && img.complete && img.naturalWidth > 0) {
      const cw = 72;
      const ch = cw * (img.naturalHeight / img.naturalWidth);
      ctx.drawImage(img, -cw * 0.5, -ch * 0.5, cw, ch);
    }
    ctx.restore();
    if (this._nearFocus(e.x, e.y)) {
      ctx.fillStyle = 'rgba(8, 16, 22, 0.8)';
      ctx.beginPath();
      ctx.roundRect(-58, -42, 116, 17, 4);
      ctx.fill();
      ctx.fillStyle = '#ffe08a';
      ctx.font = 'bold 10.5px "PingFang SC", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(getLang() === 'en' ? 'Iron Chest (Charge)' : '铁箍官匣(需蓄力)', 0, -30);
    }
    ctx.restore();
  }

  _drawChest(ctx, e) {
    ctx.save();
    ctx.translate(e.x, e.y + Math.sin(this.time * 1.8 + (e.phase || 1)) * 3.2);
    ctx.save();
    ctx.rotate(Math.sin(this.time * 1.3 + (e.phase || 1)) * 0.05);
    const img = this.images.get('assets/sprites/sprite_chest.png');
    if (img && img.complete && img.naturalWidth > 0) {
      const cw = 64;
      const ch = cw * (img.naturalHeight / img.naturalWidth);
      ctx.drawImage(img, -cw * 0.5, -ch * 0.5, cw, ch);
    }
    ctx.restore();
    if (this._nearFocus(e.x, e.y)) {
      ctx.fillStyle = '#ffe078';
      ctx.font = 'bold 10.5px "PingFang SC", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(getLang() === 'en' ? 'Silver Coffer 560 Ag' : '官银箱 560两', 0, -32);
    }
    ctx.restore();
  }

  _drawTimber(ctx, e) {
    ctx.save();
    ctx.translate(e.x, e.y + Math.sin(this.time * 1.3 + e.phase) * 4.5);
    ctx.rotate(Math.sin(this.time * 0.95 + e.phase) * 0.11);
    const img = this.images.get('assets/sprites/sprite_timber.png');
    if (img && img.complete && img.naturalWidth > 0) {
      const tw = 96;
      const th = tw * (img.naturalHeight / img.naturalWidth);
      ctx.drawImage(img, -tw * 0.5, -th * 0.5, tw, th);
    }
    ctx.restore();
  }

  _drawVortex(ctx, v) {
    ctx.save();
    ctx.translate(v.x, v.y);
    ctx.rotate(this.time * 3.8);
    for (let ring = 1; ring <= 4; ring++) {
      ctx.strokeStyle = `rgba(114, 255, 240, ${0.48 - ring * 0.09})`;
      ctx.lineWidth = 3.5 - ring * 0.5;
      ctx.setLineDash([18, 12]);
      ctx.beginPath();
      ctx.arc(0, 0, ring * 34, 0, Math.PI * 1.75);
      ctx.stroke();
    }
    ctx.restore();
  }

  // v89 走私暗船水下暗雷引爆（蓄力鱼叉/无敌冲刺安全引爆可震晕周围鱼群×1.8并爆出走私银两！）
  _detonateMine(mx, my, safeBonus = false) {
    this.shake = 16;
    this.hitStop = 0.055;
    this.spawnShockwave(mx, my, safeBonus ? '#ffae52' : '#ff5544', 280);
    this.spawnSplash(mx, my, 32, safeBonus ? '#ffd966' : '#ff7052');
    this.audio.playGong?.();
    const blastR = 250;
    for (const e of this.entities) {
      if (e.caught || e.kind === 'timber' || e.kind === 'mine') continue;
      if (Math.hypot(e.x - mx, e.y - my) < blastR && e.kind === 'fish') {
        e.stunned = 5.0;
        e.value = Math.round(e.value * 1.8);
      }
    }
    if (this.boss && Math.hypot(this.boss.x - mx, this.boss.y - my) < blastR + 40) {
      this._hitBoss(this.boss.x, this.boss.y, true);
    }
    if (safeBonus) {
      const reward = Math.round(180 * this.build.goldMult);
      this.score += reward;
      this.nightScore += reward;
      this._spawnCoins(mx, my, 8);
      this.audio.playCoin?.();
      this.spawnPopup(mx, my - 34, getLang() === 'en' ? `💥 Smuggler Mine Cleared! +${reward} Ag` : `💥 智破走私暗雷！鱼群震晕 ×1.8 · +${reward}两！`, '#ffd966', 20);
      this._checkGoal();
      this._emitHud();
    } else {
      this.audio.playMiss?.();
      this.spawnPopup(mx, my - 34, getLang() === 'en' ? '⚠ Hit Smuggler Mine! -20% O₂' : '⚠ 误触走私暗雷！氧气 -20%（蓄力鱼叉可远程引爆）', '#ff7052', 19);
    }
  }

  // v89 十二年旧案关键证物（发光青铜密筒 + 绯金探案脉冲环）
  _drawClue(ctx, e, labels) {
    ctx.save();
    const bob = Math.sin(this.time * 2.6 + e.phase) * 4.5;
    ctx.translate(e.x, e.y + bob);
    const pulse = 32 + Math.sin(this.time * 5.2 + e.phase) * 6;
    ctx.strokeStyle = `rgba(255, 142, 102, ${(0.45 + Math.sin(this.time * 5.2) * 0.25).toFixed(2)})`;
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.arc(0, 0, pulse, 0, Math.PI * 2);
    ctx.stroke();

    const g = ctx.createRadialGradient(0, 0, 4, 0, 0, 38);
    g.addColorStop(0, 'rgba(255, 224, 146, 0.72)');
    g.addColorStop(0.55, 'rgba(255, 118, 76, 0.34)');
    g.addColorStop(1, 'rgba(255, 100, 60, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, 38, 0, Math.PI * 2);
    ctx.fill();

    ctx.rotate(Math.sin(this.time * 1.8 + e.phase) * 0.14);
    const cImg = this.images.get('assets/sprites/sprite_clue.png');
    const lifeline = e.clueId === 'clue_rope';
    if (lifeline) {
      const links = [[-21, 3, -0.6], [-13, -3, -0.46], [-4, -5, 0.02], [5, -3, 0.45], [13, 2, 0.74], [24, 9, 0.45]];
      for (const [x, y, angle] of links) {
        ctx.beginPath();
        ctx.ellipse(x, y, 7.6, 4.3, angle, 0, Math.PI * 2);
        ctx.strokeStyle = '#302520';
        ctx.lineWidth = 5.2;
        ctx.stroke();
        ctx.strokeStyle = '#ac8b62';
        ctx.lineWidth = 2.6;
        ctx.stroke();
        ctx.beginPath();
        ctx.ellipse(x, y, 7.2, 4.3, angle, Math.PI, 1.8 * Math.PI);
        ctx.strokeStyle = '#d8c290';
        ctx.lineWidth = 1.15;
        ctx.stroke();
      }
    } else if (cImg && cImg.complete && cImg.naturalWidth > 0) {
      ctx.drawImage(cImg, -34, -34, 68, 68);
    } else {
      ctx.fillStyle = '#3d2b1f';
      ctx.strokeStyle = '#ffd978';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.roundRect(-16, -9, 32, 18, 5);
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
    if (!this.titleBackdrop && !e.caught) {
      labels.push({
        text: getLang() === 'en' ? (lifeline ? 'Severed lifeline' : 'Case evidence') : e.name,
        x: e.x, y: e.y + bob - (lifeline ? 33 : 58), away: -1, keyEvidence: true,
      });
    }
  }

  // v89 顾清远走私暗船水下铁壳暗雷（系留铁链 + 慢闪猩红警灯）
  _drawMine(ctx, e) {
    ctx.save();
    const bob = Math.sin(this.time * 2.1 + e.phase) * 5;
    // 系留锚链
    ctx.strokeStyle = 'rgba(70, 84, 92, 0.55)';
    ctx.lineWidth = 2;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(e.x, e.y + bob + 18);
    ctx.lineTo(e.x, Math.min(this.worldH - 12, e.y + 120));
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.translate(e.x, e.y + bob);
    const blink = 0.5 + 0.5 * Math.sin(this.time * 7 + e.phase);
    const rg = ctx.createRadialGradient(0, 0, 6, 0, 0, 40);
    rg.addColorStop(0, `rgba(255, 72, 54, ${(0.38 * blink).toFixed(2)})`);
    rg.addColorStop(1, 'rgba(255, 40, 30, 0)');
    ctx.fillStyle = rg;
    ctx.beginPath();
    ctx.arc(0, 0, 40, 0, Math.PI * 2);
    ctx.fill();

    // v104 高精度黑铁走私水雷精灵（随水波微旋 + 猩红核心脉动）
    const mImg = this.images.get('assets/sprites/sprite_mine.png');
    if (mImg && mImg.complete && mImg.naturalWidth > 0) {
      ctx.save();
      ctx.rotate(Math.sin(this.time * 0.8 + e.phase) * 0.18);
      ctx.drawImage(mImg, -31, -31, 62, 62);
      ctx.restore();
    } else {
      ctx.fillStyle = '#20282e';
      ctx.beginPath();
      ctx.arc(0, 0, 16, 0, Math.PI * 2);
      ctx.fill();
    }
    if (this._nearFocus(e.x, e.y)) {
      ctx.fillStyle = '#ff9882';
      ctx.font = 'bold 10.5px "PingFang SC", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(getLang() === 'en' ? '💣 Mine (Charge to Blast)' : '💣 走私暗雷（蓄力引爆）', 0, -26);
    }
    ctx.restore();
  }

  // v98 42m 深渊隐藏彩蛋「广富林千年沉水青铜古钟」
  _drawBell(ctx, e) {
    ctx.save();
    ctx.translate(e.x, e.y + Math.sin(this.time * 1.4) * 2.5);
    const glow = e.rung ? 0.45 : 0.25 + Math.sin(this.time * 3.2) * 0.12;
    const g = ctx.createRadialGradient(0, 0, 8, 0, 0, 54);
    g.addColorStop(0, `rgba(255, 224, 134, ${glow.toFixed(2)})`);
    g.addColorStop(1, 'rgba(255, 196, 72, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, 54, 0, Math.PI * 2);
    ctx.fill();

    // v104 高精度广富林千年青铜古钟精灵
    const bImg = this.images.get('assets/sprites/sprite_bell.png');
    if (bImg && bImg.complete && bImg.naturalWidth > 0) {
      ctx.drawImage(bImg, -36, -38, 72, 72);
    } else {
      ctx.fillStyle = e.rung ? '#4b4024' : '#263836';
      ctx.strokeStyle = '#ffd978';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(0, 0, 20, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    if (!this.titleBackdrop && (this._nearFocus(e.x, e.y) || !e.rung)) {
      ctx.fillStyle = '#ffe694';
      ctx.font = 'bold 10.5px "PingFang SC", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(
        e.rung
          ? (getLang() === 'en' ? '🔔 Bell Blessed ✓' : '🔔 古钟已鸣 · 文脉长明')
          : (getLang() === 'en' ? '🔔 42m Ancient Bell' : '🔔 广富林千年古钟'),
        0,
        -35
      );
    }
    ctx.restore();
  }
}
