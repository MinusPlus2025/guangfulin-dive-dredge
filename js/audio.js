// 水声、夜市与操作反馈构成底层声景。作曲只用于入水、交战和船歌段落。

const CUE_URLS = {
  act2: './assets/audio/bgm_act2_xiuye.mp3?v=87',
  act3: './assets/audio/bgm_act3_guangfulin.mp3?v=75',
  act4: './assets/audio/bgm_act4_sheshan.mp3?v=75',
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
  pier: './assets/audio/vo_pier.mp3?v=68',
};

const MASTER_LEVEL = 0.84;
const VOICE_START_WINDOW_MS = 1000;
const DIVE_INTRO_START_WINDOW_MS = 1600;
// 按各幕实际入水播放的前九秒做响度校准。
const DIVE_INTRO_LEVEL = { act1: 0.40, act2: 0.30, act3: 0.42, act4: 0.37 };

export class DredgeAudio {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.masterFilter = null;
    this.worldGain = null;
    this.musicBus = null;
    this.musicWarmFilter = null;
    this.sfxBus = null;
    this.waterFilter = null;
    this.waterGain = null;

    this.muted = false;
    this.pageHidden = false;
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
    this.voiceRevision = 0;
    this.warningUntil = 0;
    this.warningLevel = 1;
    this.natureTimer = null;

    this.currentSource = null;
    this.currentGain = null;
    this.currentCue = null;
    this.cueRevision = 0;
    this.sceneRevision = 0;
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
      this.worldGain = this.ctx.createGain();

      this.master = this.ctx.createGain();
      this.master.gain.value = this.muted || this.pageHidden ? 0 : MASTER_LEVEL;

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
      this.masterFilter.connect(this.worldGain);
      this.worldGain.connect(this.compressor);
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
        return buf;
      })
      .catch(() => null)
      .finally(() => this.loadingPromises.delete(cacheKey));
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

  startSoundscape() {
    this.unlock();
    this.started = true;
  }

  setMode(newMode) {
    this.mode = newMode;
    this.sceneRevision += 1;
    this.cueRevision += 1;
    this._stopCurrentCue(0.45);
    this.warningUntil = 0;
    this.stopVoice();
    this._updateForegroundMix();
    this.bossMusicActive = false;
    this.state = { boss: false, fever: false, bulletTime: false, depth: 0 };
    if (this.ctx && this.waterFilter && this.waterGain) {
      const now = this.ctx.currentTime;
      this.masterFilter.frequency.setTargetAtTime(16000, now, 0.18);
      const wf = this.mode === 'act2' ? 1180 : this.mode === 'act3' ? 200 : this.mode === 'act4' ? 480 : this.mode === 'dock' ? 260 : 360;
      const wg = this.mode === 'act2' ? 0.21 : this.mode === 'cutscene' || this.mode === 'finale' ? 0.06 : this.mode === 'act3' ? 0.14 : 0.11;
      this.waterFilter.frequency.setTargetAtTime(wf, now, 0.35);
      this.waterGain.gain.setTargetAtTime(wg, now, 0.35);
    }
    if (this.started && this.ctx) {
      this._updateAmbienceMix();
      if (DIVE_INTRO_LEVEL[this.mode]) this._requestCue(this.mode, 9, false, DIVE_INTRO_LEVEL[this.mode]);
    }
  }

  setStoryAct(actId) {
    this.actId = Math.max(1, Math.min(4, actId || 1));
    this.setMode(`act${this.actId}`);
  }

  _stopCurrentCue(fadeSec = 0.8) {
    if (!this.ctx || !this.currentSource || !this.currentGain) return;
    const now = this.ctx.currentTime;
    const gain = this.currentGain.gain;
    if (typeof gain.cancelAndHoldAtTime === 'function') {
      gain.cancelAndHoldAtTime(now);
    } else {
      const level = gain.value;
      gain.cancelScheduledValues(now);
      gain.setValueAtTime(level, now);
    }
    gain.linearRampToValueAtTime(0, now + fadeSec);
    this.currentSource.stop(now + fadeSec);
    this.currentSource = null;
    this.currentGain = null;
    this.currentCue = null;
    this._updateAmbienceMix();
  }

  async _requestCue(cueKey, seconds, loop, volume) {
    // 第一幕的入水片段与船歌共享原声，乐句仍各自计时。
    const sourceKey = cueKey === 'act1' ? 'boatsong' : cueKey;
    const url = CUE_URLS[sourceKey];
    if (!this.ctx || !url) return false;
    const request = ++this.cueRevision;
    const requestedAt = performance.now();
    const buffer = this.bgmBuffers.get(sourceKey) ||
      await this._loadBuffer(`bgm:${sourceKey}`, url, this.bgmBuffers, sourceKey);
    if (!buffer || request !== this.cueRevision) return false;
    if (cueKey === 'boatsong') {
      if (this.ctx.state !== 'running') return false;
    } else if (!loop && performance.now() - requestedAt > DIVE_INTRO_START_WINDOW_MS) {
      return false;
    }
    return this._playStoryCue(cueKey, buffer, seconds, loop, volume);
  }

  // 用 AudioContext 时钟安排渐入和结束，避免页面计时器降频后乐句播过场。
  _playStoryCue(cueKey, buffer, playSeconds, loop, volume) {
    this._stopCurrentCue(0.75);

    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    src.loop = loop;

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0, now);
    const duration = Math.min(playSeconds, buffer.duration);
    g.gain.linearRampToValueAtTime(volume, now + (loop ? 1.1 : Math.min(1.1, duration / 4)));
    if (!loop) {
      const fadeOut = Math.min(2.2, duration / 3);
      g.gain.setValueAtTime(volume, now + duration - fadeOut);
      g.gain.linearRampToValueAtTime(0, now + duration);
    }

    src.connect(g);
    g.connect(this.musicBus);
    src.start(now);
    if (!loop) src.stop(now + duration);

    this.currentSource = src;
    this.currentGain = g;
    this.currentCue = cueKey;
    this._updateAmbienceMix();
    src.onended = () => {
      src.disconnect();
      g.disconnect();
      if (this.currentSource !== src) return;
      this.currentSource = null;
      this.currentGain = null;
      this.currentCue = null;
      this._updateAmbienceMix();
    };
    return true;
  }

  // 根据真实潜游剧情状态动态触发音乐（潜入深渊编钟 / Boss 战乐渐入 / 击败归于平静！）
  setDynamicState({ boss = false, fever = false, bulletTime = false, depth = 0 }) {
    if (!/^act[1-4]$/.test(this.mode)) return;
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

    // 战鼓只在鲈皇交战时持续。战斗结束，回到水声。
    if (boss && !this.bossMusicActive) {
      this.bossMusicActive = true;
      this._requestCue('act4', 30, true, 0.60);
    } else if (!boss && this.bossMusicActive) {
      this.bossMusicActive = false;
      this.cueRevision += 1;
      this._stopCurrentCue(0.55);
    }
  }

  // v68 动态自然水乡与深渊有机环境音调度（虫鸣微风 / 乌篷木船摇曳 / 水底冒泡 / 仓城炭炉噼啪）
  _startNatureAmbience() {
    if (this.natureTimer) clearInterval(this.natureTimer);
    this.natureTimer = setInterval(() => {
      if (!this.ctx || this.muted || this.pageHidden || this.ctx.state !== 'running' || this.mode === 'finale' || this.currentCue === 'boatsong') return;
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
  async playVoice(key, vol = 0.72) {
    if (!this.ctx || this.muted || !VO_URLS[key]) return;
    this.stopVoice();
    const revision = this.voiceRevision;
    const deadline = performance.now() + VOICE_START_WINDOW_MS;
    const buf = this.voBuffers.get(key) ||
      await this._loadBuffer(`vo:${key}`, VO_URLS[key], this.voBuffers, key);
    if (!buf || this.muted || revision !== this.voiceRevision || performance.now() > deadline) return;
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const g = this.ctx.createGain();
    g.gain.value = vol * 1.55;
    src.connect(g);
    g.connect(this.compressor);
    this.voSource = src;
    this._updateForegroundMix();
    src.start();
    src.onended = () => {
      src.disconnect();
      g.disconnect();
      if (this.voSource === src) {
        this.voSource = null;
        this._updateForegroundMix();
      }
    };
  }

  stopVoice() {
    this.voiceRevision += 1;
    if (!this.voSource) return;
    try { this.voSource.stop(); } catch (_) {}
    this.voSource = null;
    this._updateForegroundMix();
  }

  _duckForWarning(seconds, level) {
    const now = this.ctx.currentTime;
    this.warningLevel = now < this.warningUntil ? Math.min(this.warningLevel, level) : level;
    this.warningUntil = Math.max(this.warningUntil, now + seconds);
    this._updateForegroundMix();
  }

  _updateForegroundMix() {
    if (!this.worldGain) return;
    const now = this.ctx.currentTime;
    const gain = this.worldGain.gain;
    if (typeof gain.cancelAndHoldAtTime === 'function') gain.cancelAndHoldAtTime(now);
    else {
      const current = gain.value;
      gain.cancelScheduledValues(now);
      gain.setValueAtTime(current, now);
    }
    const warning = this.warningUntil > now;
    const level = this.voSource ? 0.46 : warning ? this.warningLevel : 1;
    gain.setTargetAtTime(level, now, level < 1 ? 0.025 : 0.12);
    if (warning && !this.voSource) gain.setTargetAtTime(1, this.warningUntil, 0.12);
  }

  async playBoatSong({ full = false } = {}) {
    if (this.mode !== 'dock' && !(full && this.mode === 'finale')) return false;
    this.unlock();
    this.stopVoice();
    return this._requestCue('boatsong', full ? 45 : 28, false, 0.60);
  }

  stopBoatSong() {
    if (this.mode !== 'dock' && this.mode !== 'finale') return;
    this.cueRevision += 1;
    this._stopCurrentCue(0.4);
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.muted) this.stopVoice();
    this._updateMasterLevel();
    return this.muted;
  }

  setPageHidden(hidden) {
    this.pageHidden = hidden;
    this._updateMasterLevel();
  }

  _updateMasterLevel() {
    if (this.master && this.ctx) {
      const level = this.muted || this.pageHidden ? 0 : MASTER_LEVEL;
      this.master.gain.setTargetAtTime(level, this.ctx.currentTime, 0.05);
    }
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
    src.onended = () => {
      src.disconnect();
      g.disconnect();
    };
    src.start();
    return true;
  }

  _scheduleSfxBuffer(key, volume, rate, delayMs) {
    const revision = this.sceneRevision;
    setTimeout(() => {
      if (this.sceneRevision === revision) this._playSfxBuffer(key, volume, rate);
    }, delayMs);
  }

  playStoryStinger(kind = 'betrayal') {
    if (!this.ctx || this.muted) return;
    if (kind === 'betrayal') {
      this._stopCurrentCue(0.3);
      this._playSfxBuffer('gong', 0.52, 0.8);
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
    const now = this.ctx.currentTime;
    // A short confirmation leaves the longer gong identifiable as a world event.
    [392, 523.25].forEach((freq, idx) => {
      const t = now + idx * 0.075;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = idx === 0 ? 'triangle' : 'sine';
      osc.frequency.value = freq;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.095 - idx * 0.022, t + 0.014);
      g.gain.exponentialRampToValueAtTime(0.0005, t + 0.19);
      osc.connect(g);
      g.connect(this.sfxBus);
      osc.onended = () => { osc.disconnect(); g.disconnect(); };
      osc.start(t);
      osc.stop(t + 0.2);
    });
  }

  playGong() {
    this._playSfxBuffer('gong', 0.82, 0.96);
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
    const isFinale = this.mode === 'finale';
    const isSinging = this.currentCue === 'boatsong';
    const targetSurface = isDock ? 0.14 : isFinale ? 0.16 : isCut ? 0.34 : Math.max(0.04, (1 - d * 1.45) * 0.42);
    const targetUnder   = (isDock || isCut || isFinale) ? 0.0001 : Math.min(0.46, 0.14 + d * 0.36);
    const targetStreet  = isDock ? (isSinging ? 0.16 : 0.44) : 0.0001;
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
    this._duckForWarning(0.40, 0.72);
    const pulse = (t, f0, f1, peak) => {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f0, t);
      osc.frequency.exponentialRampToValueAtTime(f1, t + 0.14);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(peak, t + 0.025);
      g.gain.exponentialRampToValueAtTime(0.0005, t + 0.18);
      osc.connect(g); g.connect(this.compressor);
      osc.onended = () => { osc.disconnect(); g.disconnect(); };
      osc.start(t); osc.stop(t + 0.2);
    };
    pulse(now, 64, 38, 0.20);
    pulse(now, 244, 144, 0.085);
    pulse(now + 0.18, 54, 32, 0.14);
    pulse(now + 0.18, 205, 122, 0.059);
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
    this._scheduleSfxBuffer('coin', 0.82, 1.08, 90);
    this._scheduleSfxBuffer('relic', 0.72, 1.04, 170);
  }

  // v85 Boss 猩红冲撞预警深渊低吼
  playBossTelegraph() {
    if (!this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    this._duckForWarning(0.60, 0.56);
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
    osc.connect(lp); osc2.connect(lp); lp.connect(g); g.connect(this.compressor);
    osc.onended = () => { osc.disconnect(); osc2.disconnect(); lp.disconnect(); g.disconnect(); };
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
    if (!this.ctx || this.muted || combo < 2) return;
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
    this._scheduleSfxBuffer('coin', 0.88, 1.12, 180);
  }
}
