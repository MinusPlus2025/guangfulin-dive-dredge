// 《广富林·沉光捕捞》v40 电影级「留白与剧情叙事音景」引擎（对标《旷野之息》《渔帆暗涌》）
// 彻底告别吵闹循环配乐！核心设计哲学：
// 1. 留白与真实自然水底声景（轻柔江流、深水低频暗涌、浮升气泡）为底，绝不一直循环放歌！
// 2. 仅在关键剧情节点与高光时刻「优雅渐入一段乐句，随后自然消融回宁静水声」：
//    - 幕间剧情对话：极轻柔的电影级暖弦铺底（极低音量不抢戏），第三幕顾清远反目触发震心低锣
//    - 潜入新水域：奏响 1 段该松江地标专属短乐章（8~10秒），随后淡出归于宁静潜游
//    - 首次潜入 25m 广富林深渊：触发 1 声悠远深水青铜编钟
//    - 出土松江传世文物 / 满载回船：奏响清透玉磬/竖琴短乐句
//    - 秀野巨型四鳃鲈皇现身：紧张战乐动态渐入，击败瞬间收尾归于平静！

const CUE_URLS = {
  cutscene: './assets/audio/bgm_cutscene.mp3?v=75',
  act1: './assets/audio/bgm_act1_cangcheng.mp3?v=86',
  act2: './assets/audio/bgm_act2_xiuye.mp3?v=87',
  act3: './assets/audio/bgm_act3_guangfulin.mp3?v=75',
  act4: './assets/audio/bgm_act4_sheshan.mp3?v=75',
  dock: './assets/audio/bgm_dock.mp3?v=75',
  boatsong: './assets/audio/song_boatman.mp3?v=86',
};

const SFX_URLS = {
  gong: './assets/audio/sfx_gong_boom.mp3?v=36',
  relic: './assets/audio/sfx_catch_relic.mp3?v=36',
  fish: './assets/audio/sfx_catch_fish.mp3?v=36',
  coin: './assets/audio/sfx_coin.mp3?v=36',
  thud: './assets/audio/sfx_heavy_thud.mp3?v=36',
  plunge: './assets/audio/sfx_plunge.mp3?v=69',
};

// v69 三层实景自然环境音场（江南夜水+乌篷船桨 / 深渊潜游水流气泡 / 仓城古街夜市烟火），随水深与场景实时无感交叉淡入淡出！
const AMB_URLS = {
  surface: './assets/audio/amb_surface_night.mp3?v=69',
  underwater: './assets/audio/amb_underwater_deep.mp3?v=69',
  street: './assets/audio/amb_street_pier.mp3?v=69',
};

// v68 松江实景人声环境与角色配音（经户外暖混响母带处理，融入水乡夜色！）
const VO_URLS = {
  shenbo: './assets/audio/vo_shenbo.mp3?v=68',
  su: './assets/audio/vo_su.mp3?v=68',
  gu: './assets/audio/vo_gu.mp3?v=68',
  chant: './assets/audio/vo_chant.mp3?v=68',
  pier: './assets/audio/vo_pier.mp3?v=68',
};

export class DredgeAudio {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.masterFilter = null;
    this.musicBus = null;
    this.musicWarmFilter = null;
    this.sfxBus = null;
    this.waterFilter = null;
    this.waterGain = null;

    this.muted = false;
    this.started = false;
    this.mode = 'cutscene';
    this.actId = 1;
    this.state = { boss: false, fever: false, bulletTime: false, depth: 0 };

    this.bgmBuffers = new Map();
    this.sfxBuffers = new Map();
    this.voBuffers = new Map();
    this.ambBuffers = new Map();
    this.ambGains = {};
    this.ambStarted = new Set();
    this.loadingPromises = new Map();
    this.voSource = null;
    this.natureTimer = null;

    this.currentSource = null;
    this.currentGain = null;
    this.fadeOutTimer = null;
    this.deepBellPlayed = false;
    this.bossMusicActive = false;
  }

  unlock() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();

      this.masterFilter = this.ctx.createBiquadFilter();
      this.masterFilter.type = 'lowpass';
      this.masterFilter.frequency.value = 16000;

      this.master = this.ctx.createGain();
      this.master.gain.value = this.muted ? 0 : 0.92;

      // v73 电影级母带压限器（DynamicsCompressor）：大幅提升全频段冲击力、温暖低频与音场饱满度，零破音！
      this.compressor = this.ctx.createDynamicsCompressor();
      this.compressor.threshold.value = -14;
      this.compressor.knee.value = 18;
      this.compressor.ratio.value = 4.2;
      this.compressor.attack.value = 0.005;
      this.compressor.release.value = 0.16;

      // 释放高频通透度（11500Hz），让古筝、洞箫、大提琴与水花细节清澈有感染力！
      this.musicWarmFilter = this.ctx.createBiquadFilter();
      this.musicWarmFilter.type = 'lowpass';
      this.musicWarmFilter.frequency.value = 11500;

      this.musicBus = this.ctx.createGain();
      this.musicBus.gain.value = 0.82;

      this.sfxBus = this.ctx.createGain();
      this.sfxBus.gain.value = 0.96;

      this.musicBus.connect(this.musicWarmFilter);
      this.musicWarmFilter.connect(this.masterFilter);
      this.sfxBus.connect(this.masterFilter);
      this.masterFilter.connect(this.compressor);
      this.compressor.connect(this.master);
      this.master.connect(this.ctx.destination);

      this._startWaterAmbience();
      this._startNatureAmbience();
      this._preloadAll();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  _preloadAll() {
    for (const [k, url] of Object.entries(CUE_URLS)) {
      this._loadBuffer(`bgm:${k}`, url, this.bgmBuffers, k);
    }
    for (const [k, url] of Object.entries(SFX_URLS)) {
      this._loadBuffer(`sfx:${k}`, url, this.sfxBuffers, k);
    }
    for (const [k, url] of Object.entries(VO_URLS)) {
      this._loadBuffer(`vo:${k}`, url, this.voBuffers, k);
    }
    for (const [k, url] of Object.entries(AMB_URLS)) {
      this._loadBuffer(`amb:${k}`, url, this.ambBuffers, k).then((buf) => {
        if (buf) this._ensureAmbLayer(k, buf);
      });
    }
  }

  _loadBuffer(cacheKey, url, map, key) {
    if (map.has(key)) return Promise.resolve(map.get(key));
    if (this.loadingPromises.has(cacheKey)) return this.loadingPromises.get(cacheKey);
    const p = fetch(url)
      .then((r) => {
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        return r.arrayBuffer();
      })
      .then((ab) => this.ctx.decodeAudioData(ab))
      .then((buf) => {
        map.set(key, buf);
        if (cacheKey === `bgm:${this.mode}` && this.started && !this.currentSource) {
          this._playStoryCue(this.mode, 30, true, this.mode === 'cutscene' ? 0.68 : 0.74);
        }
        return buf;
      })
      .catch(() => null);
    this.loadingPromises.set(cacheKey, p);
    return p;
  }

  // 真实细腻的江南夜水与深渊暗涌环境音（留白时的主角！）
  _startWaterAmbience() {
    const rate = this.ctx.sampleRate;
    const len = rate * 5;
    const buf = this.ctx.createBuffer(2, len, rate);
    for (let ch = 0; ch < 2; ch++) {
      const d = buf.getChannelData(ch);
      let last = 0;
      for (let i = 0; i < len; i++) {
        const w = Math.random() * 2 - 1;
        last = (last + 0.02 * w) / 1.02;
        d[i] = last * 3.2;
      }
    }
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    src.loop = true;
    this.waterFilter = this.ctx.createBiquadFilter();
    this.waterFilter.type = 'lowpass';
    this.waterFilter.frequency.value = 340;
    this.waterGain = this.ctx.createGain();
    this.waterGain.gain.value = 0.085;
    src.connect(this.waterFilter);
    this.waterFilter.connect(this.waterGain);
    this.waterGain.connect(this.masterFilter);
    src.start();
  }

  startBGM() {
    this.unlock();
    this.started = true;
    this._playStoryCue(this.mode, 30, true, this.mode === 'cutscene' ? 0.68 : 0.74);
  }

  // 切换剧情段落：先奏响该水域专属「听觉地标签名音」，再柔化渐入 13 秒主题乐句，随后优雅留白呼吸！
  setMode(newMode) {
    this.mode = CUE_URLS[newMode] ? newMode : 'act1';
    this.deepBellPlayed = false;
    this.bossMusicActive = false;
    if (this.ctx && this.waterFilter && this.waterGain) {
      const now = this.ctx.currentTime;
      const wf = this.mode === 'act2' ? 1180 : this.mode === 'act3' ? 200 : this.mode === 'act4' ? 480 : this.mode === 'dock' ? 260 : 360;
      const wg = this.mode === 'act2' ? 0.21 : this.mode === 'cutscene' ? 0.06 : this.mode === 'act3' ? 0.14 : 0.11;
      this.waterFilter.frequency.setTargetAtTime(wf, now, 0.35);
      this.waterGain.gain.setTargetAtTime(wg, now, 0.35);
    }
    if (this.started && this.ctx) {
      this._updateAmbienceMix();
      // 四大水域切换瞬间的辨识度听觉签名（耳朵一秒听出换场景！）
      if (this.mode === 'act2') this.playSonar();
      else if (this.mode === 'act3') this._playSfxBuffer('gong', 0.55, 0.76);
      else if (this.mode === 'act4') this._playSfxBuffer('gong', 0.68, 1.05);
      else if (this.mode === 'act1') this._playSfxBuffer('relic', 0.42, 0.92);

      const dur = this.mode === 'cutscene' ? 16 : this.mode === 'dock' ? 16 : 16;
      // v73：饱满电影级持续配乐（音量充足、层次清晰，与三层自然环境音浑然一体！）
      this._playStoryCue(this.mode, dur, true, this.mode === 'act4' ? 0.82 : this.mode === 'cutscene' ? 0.58 : 0.68);
    }
  }

  setStoryAct(actId) {
    this.actId = Math.max(1, Math.min(4, actId || 1));
    this.setMode(`act${this.actId}`);
  }

  _stopCurrentCue(fadeSec = 0.8) {
    clearTimeout(this.fadeOutTimer);
    if (!this.ctx || !this.currentSource || !this.currentGain) return;
    const now = this.ctx.currentTime;
    const oldSrc = this.currentSource;
    const oldGain = this.currentGain;
    oldGain.gain.cancelScheduledValues(now);
    oldGain.gain.setValueAtTime(Math.max(0.0001, oldGain.gain.value), now);
    oldGain.gain.linearRampToValueAtTime(0.0001, now + fadeSec);
    setTimeout(() => {
      try { oldSrc.stop(); } catch (_) {}
      try { oldSrc.disconnect(); } catch (_) {}
    }, Math.round(fadeSec * 1000) + 80);
    this.currentSource = null;
    this.currentGain = null;
  }

  // 播放一段非死循环的电影级剧情乐句（自然渐入 → 轻柔呼吸 → 自然消融于水声）
  _playStoryCue(cueKey, playSeconds = 9.0, loop = false, vol = 0.68) {
    if (!this.ctx) return;
    const buf = this.bgmBuffers.get(cueKey);
    if (!buf) {
      if (CUE_URLS[cueKey]) this._loadBuffer(`bgm:${cueKey}`, CUE_URLS[cueKey], this.bgmBuffers, cueKey);
      return;
    }
    this._stopCurrentCue(0.75);

    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    src.loop = loop;

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(vol, now + 1.1);

    src.connect(g);
    g.connect(this.musicBus);
    src.start(now);

    this.currentSource = src;
    this.currentGain = g;

    if (!loop) {
      const holdMs = Math.max(2000, Math.round((playSeconds - 2.2) * 1000));
      this.fadeOutTimer = setTimeout(() => {
        if (this.currentSource === src) {
          this._stopCurrentCue(2.2); // 2.2 秒极柔和淡出，进入《旷野之息》式宁静留白！
        }
      }, holdMs);
    }
  }

  // 根据真实潜游剧情状态动态触发音乐（潜入深渊编钟 / Boss 战乐渐入 / 击败归于平静！）
  setDynamicState({ boss = false, fever = false, bulletTime = false, depth = 0 }) {
    const prevBT = this.state.bulletTime;
    this.state = { boss, fever, bulletTime, depth };
    if (!this.ctx || !this.masterFilter) return;
    const now = this.ctx.currentTime;

    // 随下潜深度自然收窄水下音场（最低保留 3800Hz 通透度，保证 ElevenLabs 原声洞箫/古筝/二胡在深渊依然清澈震撼！）
    const depthCutoff = Math.max(3800, 16000 - Math.pow(Math.max(0, Math.min(1, depth)), 1.3) * 11800);
    const targetFreq = bulletTime ? 720 : depthCutoff;
    this.masterFilter.frequency.setTargetAtTime(targetFreq, now, bulletTime ? 0.06 : 0.22);
    if (bulletTime && !prevBT) this.playBulletTimeDrop();
    this._updateAmbienceMix();

    // 首次潜入 25m+ 广富林深渊：叠加 1 声空灵古铜钟回响（不打断正在循环的电影级原声！）
    if (depth >= 0.52 && !this.deepBellPlayed && !boss) {
      this.deepBellPlayed = true;
      this._playSfxBuffer('gong', 0.36, 0.72);
    }

    // Boss 现身：切换战鼓 Boss 原声；Boss 击败或离开：无缝淡回当前水域原声！
    if (boss && !this.bossMusicActive) {
      this.bossMusicActive = true;
      this._playStoryCue('act4', 30, true, 0.78);
    } else if (!boss && this.bossMusicActive) {
      this.bossMusicActive = false;
      this._playStoryCue(this.mode, 30, true, 0.72);
    }
  }

  // v68 动态自然水乡与深渊有机环境音调度（虫鸣微风 / 乌篷木船摇曳 / 水底冒泡 / 仓城炭炉噼啪）
  _startNatureAmbience() {
    if (this.natureTimer) clearInterval(this.natureTimer);
    this.natureTimer = setInterval(() => {
      if (!this.ctx || this.muted || this.ctx.state !== 'running') return;
      const now = this.ctx.currentTime;
      if (this.mode === 'dock') {
        // 仓城夜泊码头：炭炉微弱火星噼啪 + 偶尔远处水乡微风虫鸣
        if (Math.random() < 0.55) {
          this._playHearthCrackle(now);
        }
        if (Math.random() < 0.22) {
          this._playNightCricket(now);
        }
      } else if (this.state.depth >= 0.22) {
        // 深水潜游：自然浮升气泡咕噜声 + 偶尔深渊远古低频回响
        if (Math.random() < 0.65) {
          this._playBubblePop(now);
        }
      } else {
        // 水面与浅水：江南夜虫轻鸣 + 乌篷船木桨轻摇声
        if (Math.random() < 0.35) {
          this._playNightCricket(now);
        } else if (Math.random() < 0.30) {
          this._playBoatCreak(now);
        }
      }
    }, 1900);
  }

  _playBubblePop(now) {
    const count = 2 + Math.floor(Math.random() * 3);
    for (let i = 0; i < count; i++) {
      const t = now + i * (0.07 + Math.random() * 0.08);
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      const f0 = 320 + Math.random() * 260;
      osc.frequency.setValueAtTime(f0, t);
      osc.frequency.exponentialRampToValueAtTime(f0 * 2.1, t + 0.065);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.032, t + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.075);
      osc.connect(g);
      g.connect(this.masterFilter);
      osc.start(t);
      osc.stop(t + 0.08);
    }
  }

  _playNightCricket(now) {
    for (let i = 0; i < 3; i++) {
      const t = now + i * 0.14;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(4150 + (Math.random() - 0.5) * 180, t);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.012, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.09);
      osc.connect(g);
      g.connect(this.masterFilter);
      osc.start(t);
      osc.stop(t + 0.1);
    }
  }

  _playBoatCreak(now) {
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(145 + Math.random() * 30, now);
    osc.frequency.linearRampToValueAtTime(112, now + 0.32);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.022, now + 0.08);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.36);
    osc.connect(g);
    g.connect(this.masterFilter);
    osc.start(now);
    osc.stop(now + 0.38);
  }

  _playHearthCrackle(now) {
    const len = Math.floor(this.ctx.sampleRate * 0.04);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / (len * 0.25));
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const hp = this.ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 1800;
    const g = this.ctx.createGain();
    g.gain.value = 0.045;
    src.connect(hp);
    hp.connect(g);
    g.connect(this.masterFilter);
    src.start(now);
  }

  // 播放松江实景人声环境 / 关键角色配音（不重叠，轻柔融于水乡音场）
  playVoice(key, vol = 0.72) {
    if (!this.ctx || this.muted) return;
    const buf = this.voBuffers.get(key);
    if (!buf) {
      if (VO_URLS[key]) this._loadBuffer(`vo:${key}`, VO_URLS[key], this.voBuffers, key);
      return;
    }
    if (this.voSource) {
      try { this.voSource.stop(); } catch (_) {}
      this.voSource = null;
    }
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const g = this.ctx.createGain();
    g.gain.value = vol;
    src.connect(g);
    g.connect(this.sfxBus);
    src.start();
    this.voSource = src;
    src.onended = () => { if (this.voSource === src) this.voSource = null; };
  }

  playBoatSong() {
    this.unlock();
    this.bossMusicActive = false;
    this._playStoryCue('boatsong', 28.0, false, 0.82);
    // 船歌奏响 1.6 秒后轻柔叠入江南女声诗意船歌吟唱！
    setTimeout(() => {
      if (this.mode === 'dock' && !this.muted) this.playVoice('chant', 0.56);
    }, 1600);
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.master && this.ctx) {
      this.master.gain.setTargetAtTime(this.muted ? 0 : 0.84, this.ctx.currentTime, 0.05);
    }
    return this.muted;
  }

  _playSfxBuffer(key, vol = 0.82, rate = 1.0) {
    if (!this.ctx || this.muted) return false;
    const buf = this.sfxBuffers.get(key);
    if (!buf) return false;
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    src.playbackRate.value = rate;
    const g = this.ctx.createGain();
    g.gain.value = vol;
    src.connect(g);
    g.connect(this.sfxBus);
    src.start();
    return true;
  }

  playStoryStinger(kind = 'betrayal') {
    if (!this.ctx || this.muted) return;
    if (kind === 'betrayal') {
      this._stopCurrentCue(0.3);
      this._playSfxBuffer('gong', 0.96, 0.8);
    } else if (kind === 'guardian') {
      this._playSfxBuffer('relic', 0.88, 1.0);
    } else if (kind === 'tycoon') {
      this._playSfxBuffer('coin', 0.85, 1.02);
    }
  }

  playCharacterMotif(speakerId) {
    if (!this.ctx || this.muted) return;
    if (speakerId === 'guqingyuan') this._playSfxBuffer('gong', 0.34, 1.12);
    else if (speakerId === 'chenlao') this._playSfxBuffer('gong', 0.32, 0.82);
    else if (speakerId === 'axiupo') this._playSfxBuffer('relic', 0.36, 1.18);
    else if (speakerId === 'suwanqing') this._playSfxBuffer('coin', 0.36, 0.9);
    else if (speakerId === 'shenbo') this._playSfxBuffer('thud', 0.32, 0.86);
    else this._playSfxBuffer('fish', 0.34, 0.96);
  }

  playBulletTimeDrop() {
    if (!this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(128, now);
    osc.frequency.exponentialRampToValueAtTime(32, now + 0.5);
    g.gain.setValueAtTime(0.32, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.58);
    osc.connect(g);
    g.connect(this.master);
    osc.start(now);
    osc.stop(now + 0.6);
  }

  playSonar() {
    if (!this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    const jit = 0.88 + Math.random() * 0.22;
    const len = Math.floor(this.ctx.sampleRate * 0.24);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / (len * 0.32));
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(1100 * jit, now);
    bp.frequency.exponentialRampToValueAtTime(320 * jit, now + 0.22);
    const g = this.ctx.createGain();
    g.gain.value = 0.24;
    src.connect(bp);
    bp.connect(g);
    g.connect(this.sfxBus);
    src.start(now);
  }

  playWoodClick(pitch = 1.0) {
    if (!this.ctx || this.muted) return;
    this._playSfxBuffer('thud', 0.28, 1.32 * pitch);
  }

  // 顶级视听微交互：悬停码头人物/灯笼时的清脆木磬轻响（《黑帝斯》手感！）
  playHoverTick() {
    if (!this.ctx || this.muted || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(740 + Math.random() * 90, now);
    osc.frequency.exponentialRampToValueAtTime(1120, now + 0.045);
    g.gain.setValueAtTime(0.055, now);
    g.gain.exponentialRampToValueAtTime(0.0008, now + 0.06);
    osc.connect(g);
    g.connect(this.sfxBus);
    osc.start(now);
    osc.stop(now + 0.065);
  }

  playHit(perfect = false, combo = 1) {
    if (!this.ctx || this.muted) return;
    const rate = Math.min(1.25, 0.92 + (combo - 1) * 0.045) * (0.98 + Math.random() * 0.04);
    if (perfect) this._playSfxBuffer('relic', 0.92, rate);
    else this._playSfxBuffer('fish', 0.86, rate);
    // 叠加低频打击冲击波（拳拳到肉的捕获质感！）
    const now = this.ctx.currentTime;
    const sub = this.ctx.createOscillator();
    const sg = this.ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(perfect ? 118 : 96, now);
    sub.frequency.exponentialRampToValueAtTime(38, now + 0.16);
    sg.gain.setValueAtTime(perfect ? 0.34 : 0.22, now);
    sg.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
    sub.connect(sg); sg.connect(this.sfxBus);
    sub.start(now); sub.stop(now + 0.2);
  }

  playChargeRelease() {
    if (!this.ctx || this.muted) return;
    this._playSfxBuffer('relic', 0.7, 1.12);
    this.playSonar();
  }

  playMiss() {
    if (!this.ctx || this.muted) return;
    this._playSfxBuffer('thud', 0.78, 0.88 + Math.random() * 0.12);
  }

  playSynergy() {
    if (!this.ctx || this.muted) return;
    this._playSfxBuffer('gong', 0.88, 0.95 + Math.random() * 0.08);
  }

  _ensureAmbLayer(key, buf) {
    if (!this.ctx || this.ambStarted.has(key)) return;
    this.ambStarted.add(key);
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    src.loop = true;
    const g = this.ctx.createGain();
    g.gain.value = 0.0001;
    src.connect(g);
    g.connect(this.masterFilter);
    src.start();
    this.ambGains[key] = g;
    this._updateAmbienceMix();
  }

  _updateAmbienceMix() {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const d = Math.max(0, Math.min(1, this.state.depth || 0));
    const isDock = this.mode === 'dock';
    const isCut = this.mode === 'cutscene';
    const targetSurface = isDock ? 0.14 : isCut ? 0.34 : Math.max(0.04, (1 - d * 1.45) * 0.42);
    const targetUnder   = (isDock || isCut) ? 0.0001 : Math.min(0.46, 0.14 + d * 0.36);
    const targetStreet  = isDock ? 0.44 : 0.0001;
    if (this.ambGains.surface)    this.ambGains.surface.gain.setTargetAtTime(targetSurface, now, 0.45);
    if (this.ambGains.underwater) this.ambGains.underwater.gain.setTargetAtTime(targetUnder, now, 0.45);
    if (this.ambGains.street)     this.ambGains.street.gain.setTargetAtTime(targetStreet, now, 0.55);
  }

  playPlunge() {
    if (!this.ctx || this.muted) return;
    this._playSfxBuffer('plunge', 0.88, 0.96 + Math.random() * 0.08);
  }

  // v72 材质专属水下微音效：鱼叉破水、惊鱼甩尾水波、荷花河灯温润铃响
  playHarpoonWhoosh() {
    if (!this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    const len = Math.floor(this.ctx.sampleRate * 0.16);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / (len * 0.35));
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(1600, now);
    bp.frequency.exponentialRampToValueAtTime(380, now + 0.15);
    const g = this.ctx.createGain();
    g.gain.value = 0.32;
    src.connect(bp); bp.connect(g); g.connect(this.sfxBus);
    src.start(now);
    this._playSfxBuffer('thud', 0.22, 1.55);
  }

  playWaterDart() {
    if (!this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(220, now);
    osc.frequency.exponentialRampToValueAtTime(95, now + 0.12);
    g.gain.setValueAtTime(0.08, now);
    g.gain.exponentialRampToValueAtTime(0.0008, now + 0.14);
    osc.connect(g); g.connect(this.masterFilter);
    osc.start(now); osc.stop(now + 0.15);
  }

  playLanternChime() {
    if (!this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(1046.5 + Math.random() * 120, now);
    g.gain.setValueAtTime(0.055, now);
    g.gain.exponentialRampToValueAtTime(0.0005, now + 0.45);
    osc.connect(g); g.connect(this.masterFilter);
    osc.start(now); osc.stop(now + 0.48);
  }

  playCoin() {
    if (!this.ctx || this.muted) return;
    this._playSfxBuffer('coin', 0.74, 0.94 + Math.random() * 0.12);
  }

  // v77 低氧 (<25%) 水下柔和双拍心跳（lub-dub），强化撤离回船生死张力
  playLowO2Heartbeat() {
    if (!this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    const thump = (t, f0, f1, peak) => {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f0, t);
      osc.frequency.exponentialRampToValueAtTime(f1, t + 0.14);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(peak, t + 0.025);
      g.gain.exponentialRampToValueAtTime(0.0005, t + 0.18);
      osc.connect(g); g.connect(this.sfxBus);
      osc.start(t); osc.stop(t + 0.2);
    };
    thump(now, 64, 38, 0.24);
    thump(now + 0.18, 54, 32, 0.17);
  }

  // v85 蓄力满格青铜剑鸣（清越泛音，听感一秒确认破甲就绪）
  playChargeReady() {
    if (!this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    [587.33, 880, 1174.66].forEach((freq, idx) => {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = idx === 0 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.015, now + 0.28);
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(0.11 / (idx + 1), now + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0005, now + 0.36);
      osc.connect(g); g.connect(this.sfxBus);
      osc.start(now); osc.stop(now + 0.38);
    });
  }

  // v85 铁箍官匣破甲木裂 + 碎银倾泻声
  playChestCrack() {
    if (!this.ctx || this.muted) return;
    this._playSfxBuffer('thud', 0.85, 0.82);
    setTimeout(() => this._playSfxBuffer('coin', 0.82, 1.08), 90);
    setTimeout(() => this._playSfxBuffer('relic', 0.72, 1.04), 170);
  }

  // v85 Boss 猩红冲撞预警深渊低吼
  playBossTelegraph() {
    if (!this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc2.type = 'sine';
    osc.frequency.setValueAtTime(92, now);
    osc.frequency.exponentialRampToValueAtTime(46, now + 0.55);
    osc2.frequency.setValueAtTime(62, now);
    osc2.frequency.exponentialRampToValueAtTime(34, now + 0.55);
    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(340, now);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.28, now + 0.06);
    g.gain.exponentialRampToValueAtTime(0.0008, now + 0.6);
    osc.connect(lp); osc2.connect(lp); lp.connect(g); g.connect(this.sfxBus);
    osc.start(now); osc2.start(now);
    osc.stop(now + 0.62); osc2.stop(now + 0.62);
  }

  // v85 青玉声呐探宝波（F 键水下玉磬回波）
  playJadeSonar() {
    if (!this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    [0, 0.24, 0.52].forEach((delay, idx) => {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      const f = idx === 0 ? 784 : idx === 1 ? 1046.5 : 1318.5;
      osc.frequency.setValueAtTime(f, now + delay);
      osc.frequency.exponentialRampToValueAtTime(f * 0.985, now + delay + 0.65);
      const peak = 0.16 * Math.pow(0.58, idx);
      g.gain.setValueAtTime(0.0001, now + delay);
      g.gain.linearRampToValueAtTime(peak, now + delay + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0005, now + delay + 0.72);
      osc.connect(g); g.connect(this.sfxBus);
      osc.start(now + delay); osc.stop(now + delay + 0.75);
    });
  }

  // v88 中国五声音阶连击玉磬（宫商角徵羽逐级攀升，营造《黑帝斯》式心流正反馈！）
  playComboChime(combo = 1) {
    if (!this.ctx || this.muted) return;
    const scale = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.51];
    const idx = Math.min(scale.length - 1, Math.max(0, combo - 1));
    const baseFreq = scale[idx];
    const now = this.ctx.currentTime;
    [1, 2.0].forEach((mult, i) => {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = i === 0 ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(baseFreq * mult, now);
      osc.frequency.exponentialRampToValueAtTime(baseFreq * mult * 1.006, now + 0.24);
      const peak = i === 0 ? 0.14 : 0.045;
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(peak, now + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0005, now + (i === 0 ? 0.42 : 0.24));
      osc.connect(g);
      g.connect(this.sfxBus);
      osc.start(now);
      osc.stop(now + 0.44);
    });
  }

  // v100 无敌冲刺水下破浪喷流音效（滤波水声扫频 + 气泡低频推力！）
  playDashSplash() {
    if (!this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    const len = Math.floor(this.ctx.sampleRate * 0.24);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (len * 0.42));
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(1100, now);
    bp.frequency.exponentialRampToValueAtTime(280, now + 0.22);
    bp.Q.value = 1.6;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.32, now + 0.02);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
    src.connect(bp); bp.connect(g); g.connect(this.sfxBus);
    src.start(now);
  }

  // v104 42m 广富林千年青铜古钟深鸣（真实多泛音拍频余韵，3.6 秒悠远回荡！）
  playAncientBellToll() {
    if (!this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    const partials = [
      { f: 110.0, gain: 0.30, dur: 3.6 },
      { f: 221.2, gain: 0.16, dur: 2.9 },
      { f: 330.8, gain: 0.10, dur: 2.2 },
      { f: 523.2, gain: 0.06, dur: 1.6 },
      { f: 880.0, gain: 0.035, dur: 0.9 },
    ];
    for (const p of partials) {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(p.f, now);
      osc.frequency.exponentialRampToValueAtTime(p.f * 0.996, now + p.dur);
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(p.gain, now + 0.018);
      g.gain.exponentialRampToValueAtTime(0.0005, now + p.dur);
      osc.connect(g); g.connect(this.sfxBus);
      osc.start(now); osc.stop(now + p.dur + 0.05);
    }
  }

  // v104 十二年旧案关键证物出土悬疑玉磬乐句（破案高光听感！）
  playClueDiscovery() {
    if (!this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    const notes = [440, 523.25, 659.25, 880, 1046.5];
    notes.forEach((f, idx) => {
      const t = now + idx * 0.085;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = idx % 2 === 0 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(f, t);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.14 * Math.pow(0.88, idx), t + 0.014);
      g.gain.exponentialRampToValueAtTime(0.0005, t + 0.65);
      osc.connect(g); g.connect(this.sfxBus);
      osc.start(t); osc.stop(t + 0.68);
    });
  }

  // v104 祥瑞赤金鲤皇 / 官匣欧皇暴击 ×2 五声庆典连奏！
  playLuckyJackpot() {
    if (!this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.51, 1567.98];
    notes.forEach((f, idx) => {
      const t = now + idx * 0.065;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, t);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.16, t + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0005, t + 0.48);
      osc.connect(g); g.connect(this.sfxBus);
      osc.start(t); osc.stop(t + 0.5);
    });
    setTimeout(() => this._playSfxBuffer('coin', 0.88, 1.12), 180);
  }
}
