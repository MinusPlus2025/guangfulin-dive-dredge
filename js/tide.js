// The lantern stays on the find. The swimmer casts the line of sight.
import { createWaterView } from './water-view.js?v=105&rev=5612b96489';

const storeKey = 'guangfulin.shadow.1';
const dock = { x: 682, y: 113 };
const firstLight = { x: 425, y: 463 };
const clamp = (x, min, max) => Math.max(min, Math.min(max, x));
const length = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const keys = new Set(['w','s','a','d','arrowup','arrowdown','arrowleft','arrowright']);

function readLog() {
  const clean = { trace: null, mark: 0, endings: [], volume: .72, audible: true };
  try {
    const saved = JSON.parse(localStorage.getItem(storeKey));
    if (!saved || !Array.isArray(saved.endings)) return clean;
    const valid = id => id === 'sherd' || id === 'print';
    clean.endings = [...new Set(saved.endings.filter(valid))];
    if (valid(saved.trace) && [0,1,2].includes(saved.mark)) {
      clean.trace = saved.trace;
      clean.mark = saved.mark;
    }
    if (Number.isFinite(saved.volume)) clean.volume = clamp(saved.volume, 0, 1);
    if (typeof saved.audible === 'boolean') clean.audible = saved.audible;
    if (typeof saved.calm === 'boolean') clean.calm = saved.calm;
  } catch { /* Keep the in-memory log playable with storage disabled. */ }
  return clean;
}

function makeDive(log) {
  const second = !!log.trace;
  const sherd = log.trace === 'sherd';
  const anchor = second ? (sherd ? { x: 1056, y: 359 } : { x: 818, y: 570 }) : firstLight;
  const seals = second ? [
    { x: 743, y: 246 }, { x: 1153, y: 175 }, { x: 508, y: 566 }
  ] : [
    { x: 194, y: 240, type: 'sherd' }, { x: 908, y: 562, type: 'print' }
  ];
  const order = Math.floor(Math.random() * 3);
  seals.forEach((seal, i) => {
    seal.mark = second ? (order + i) % 3 : i;
    seal.aligned = 0;
    seal.rejected = false;
  });
  return {
    second, sherd, anchor, seals, dock, mark: log.mark, found: null,
    player: { ...dock, vx: 0, vy: 0, direction: second ? 1 : -1, speed: 0, stroke: 0 },
    bubbles: (second && !sherd ? [[680,445],[1015,257]] : [[576,352]]).map(([x,y]) => ({x,y})),
    air: 100, time: 0, mode: 'seek', flash: 0, cooldown: 0, current: 0, tipTime: 0,
    firstMove: false, boost: 0, lock: null, misses: 0, warning: false, paired: 0,
    patrol: { x:913, y:60, slope:0, exposure:0, recovery:0, inLight:false }
  };
}

export function mountTide(getLang, launchOriginal, originalMute) {
  const el = id => document.getElementById(id);
  const title = el('titleOverlay');
  const sea = el('tideSea');
  const settings = el('tideSettings');
  const log = readLog();
  const sound = window.createDiveAudio();
  const view = createWaterView(sea);
  const pressed = new Set();
  const touch = matchMedia('(pointer: coarse)').matches;
  const choose = (zh, en) => getLang() === 'en' ? en : zh;
  const set = (id, val) => {
    const node = el(id);
    if (node.textContent !== String(val)) node.textContent = val;
  };
  const media = matchMedia('(prefers-reduced-motion: reduce)');
  let calm = log.calm ?? media.matches;
  let pointer;
  let run;
  let mode = 'menu';
  let last = 0;
  let lastDraw = 0;
  let stored = true;
  let mutedByDevice = false;

  function save() {
    try {
      localStorage.setItem(storeKey, JSON.stringify(log));
      stored = true;
    } catch { stored = false; }
  }

  function commands() {
    return touch ? choose('按住水面游动，拖动转向', 'Hold to swim. Drag to turn.') :
      choose('按住水面游动，或用 WASD / 方向键', 'Hold to swim or use WASD / arrow keys');
  }

  function refreshAudio() {
    const active = log.audible && log.volume > 0 && !mutedByDevice;
    const label = active ? choose('静音', 'Mute') : choose('打开声音', 'Enable sound');
    el('tideMute').setAttribute('aria-pressed', String(active));
    el('tideMute').setAttribute('aria-label', label);
    el('tideMute').title = label;
  }

  function localize() {
    set('district', choose('广富林', 'GUANGFULIN'));
    set('tideHeading', choose('沉光捕捞', 'Dive & Dredge'));
    set('tidePrologue', log.trace ?
      choose('祖父的灯，还在等你照完最后一笔。', 'One last stroke awaits your lantern.') :
      choose('十二年前，祖父留下一盏灯。\n今晚，水底有人把它点亮了。', 'Grandfather left his lantern twelve years ago.\nTonight it gleams beneath the lake.'));
    set('tideEnter', log.trace ? choose('续潜 · 第二夜','Night II · Resume') :
      choose('借灯夜潜','Lantern dive'));
    set('btnStart', choose('四夜旧案','Four-night story'));
    set('btnTitleLang', choose('EN','中'));
    set('tideOrigin', choose('上海 · 松江广富林　｜　水下遗迹与故事为虚构', 'Guangfulin, Songjiang · A fictional underwater mystery'));
    set('airLabel', choose('余气','Air'));
    set('tideSetTitle', mode === 'dive' ? choose('暂停潜游','Paused') : choose('行舟设置','Settings'));
    set('tideHelp', commands() + '\n' + choose('靠近金光放灯。游到灯和石纹之间，稳住光束。看清纹路后，游回乌篷船。','Swim to the gold light. Line yourself up between the lamp and a carving. Hold steady, then return to the boat.'));
    set('tideResume', mode === 'dive' ? choose('继续潜游','Resume') : choose('完成','Done'));
    set('toTitle', choose('放弃本潜，回岸','Abandon dive'));
    set('exitTide', choose('回到岸上','Main menu'));
    el('tidePause').setAttribute('aria-label', mode === 'dive' ? choose('暂停','Pause') : choose('设置','Settings'));
    settings.querySelector('[for=tideVolume]').textContent = choose('夜潜音量','Dive volume');
    settings.querySelector('[for=tideCalm]').textContent = choose('减少动态效果','Reduce motion');
    el('tideCalm').checked = calm;
    el('tideVolume').value = Math.round(log.volume * 100);
    refreshAudio();
  }

  function clearInput() {
    pressed.clear();
    pointer = null;
  }

  function change(next) {
    clearInput();
    mode = next;
    title.classList.toggle('submerged', next === 'dive');
    el('tidalMenu').hidden = next !== 'menu';
    el('tideHud').hidden = next !== 'dive';
    el('gloaming').hidden = next === 'dive';
    el('tideOrigin').hidden = next !== 'menu';
    el('btnTitleLang').hidden = next !== 'menu';
    el('tideReport').hidden = next !== 'report';
    el('tidePause').hidden = next === 'report';
    el('toTitle').hidden = next !== 'dive';
    settings.querySelector('.cinema-boat-pill').hidden = next === 'dive';
    last = 0;
    lastDraw = 0;
    localize();
    if (mode !== 'dive') {
      run = null;
      sound.update({ submerged: false });
    }
    const focus = next === 'menu' ? el('tideEnter') : next === 'report' ? el('nextTide') : sea;
    focus.focus({ preventScroll: true });
  }

  function enableSound() {
    sound.volume(log.volume);
    return sound.enable(log.audible && log.volume > 0).then(enabled => {
      mutedByDevice = !enabled && log.audible && log.volume > 0;
      refreshAudio();
      return enabled;
    });
  }

  function start() {
    if (!view.ready || mode === 'dive') return;
    run = makeDive(log);
    change('dive');
    view.reset(run);
    updateHud();
    enableSound().then(enabled => {
      if (enabled && mode === 'dive') sound.cue('plunge');
    });
  }

  function report(won) {
    const { second, found, air, time, sherd, misses } = run;
    const picked = second ? sherd : found === 'sherd';
    let heading, story;
    if (!won) {
      heading = choose('沈伯收了绳','Shen hauled you back');
      story = choose('“别追那道光了。见了冒泡的气眼，先换一口气。”\n这次的发现留在了水底。','“Take a breath at the bubbling vent before you chase the light.” This dive’s discovery stayed below.');
    } else if (!second) {
      log.trace = found;
      log.mark = Math.floor(Math.random() * 3);
      heading = picked ? choose('背面有人刻过字','A mark on the back') : choose('纸上多了一道水路','A passage on paper');
      story = picked ?
        choose('陶片背面，刻着祖父的船印。沈伯指向东柱。“认准灯上的纹，连着照两次。当心暗船的红光。”','Grandfather’s mark points east. Match two carvings by lantern light. Dodge the red searchlight.') :
        choose('陶片留在桥下。水纹一直伸到井口。沈伯圈出两处气眼。“照齐两道纹，避开暗船的红光。”','The rubbing reveals two air vents near the well. Match both marks. Dodge the red searchlight.');
    } else {
      if (!log.endings.includes(log.trace)) log.endings.push(log.trace);
      log.trace = null;
      heading = picked ? choose('刻痕里的归舟','A course for home') : choose('掌心里的水路','A channel in your palm');
      story = picked ?
        choose('两片刻纹合起来，竟是乌篷船的侧影。船头站着一大一小两个人。小的那个，手里提着灯。','The carvings form the outline of a boat. Two figures stand at its bow, one tall and one small. The child is carrying a lamp.') :
        choose('水纹合拢，船下涌起一串气泡。沈伯把手按在拓纸上。“十二年前，他就是从这儿把你托上来的。”','The lines meet. Bubbles rise under the bow. Shen touches the rubbing. “Twelve years ago, this is where he lifted you to the surface.”');
    }
    if (won) save();
    set('tideSeal', won ? choose('广富林　／　夜潜手记','GUANGFULIN  /  LOGBOOK') : choose('余气耗尽','OUT OF AIR'));
    set('tideEnding', heading);
    set('tideStory', story);
    set('tideReceipt', !stored ? choose('本机存储不可用，本页可继续','Local save unavailable. Continue in this tab.') :
      choose('潜游 ' + Math.ceil(time) + ' 秒　·　余气 ' + Math.ceil(air) + '%' + (second ? '　·　错纹 ' + misses : ''),
        Math.ceil(time) + ' s  ·  ' + Math.ceil(air) + '% air' + (second ? '  ·  ' + misses + ' misreads' : '')));
    set('nextTide', !won ? choose('再潜一次','Try again') : second ? choose('再探首夜','Dive again') : choose('潜入第二夜','Night II'));
    sound.cue(won ? 'home' : 'failure');
    change('report');
  }

  function hint(zh, en, seconds = 2.2) {
    run.tip = choose(zh, en);
    run.tipTime = seconds;
  }

  function kick() {
    if (!run || run.cooldown > 0 || settings.open) return;
    const p = run.player;
    const motion = direction();
    let dx = motion.x;
    let dy = motion.y;
    if (!dx && !dy) {
      dx = p.direction;
      dy = 0;
    }
    const size = Math.hypot(dx, dy);
    p.vx = dx * 365 / size;
    p.vy = dy * 365 / size;
    run.cooldown = 1.65;
    run.boost = .22;
    run.air = Math.max(0, run.air - 2);
    run.firstMove = true;
    sound.cue('stroke');
    view.burst(p, 9);
  }

  function direction() {
    const down = (a,b) => Number(pressed.has(a) || pressed.has(b));
    let x = down('d','arrowright') - down('a','arrowleft');
    let y = down('s','arrowdown') - down('w','arrowup');
    if (!x && !y && pointer) {
      if (pointer.edge) Object.assign(pointer, view.toWorld(pointer));
      x = pointer.x - run.player.x;
      y = pointer.y - run.player.y;
      const reach = Math.max(34, Math.hypot(x, y));
      return { x:x/reach, y:y/reach };
    }
    const size = Math.max(1, Math.hypot(x,y));
    return { x:x/size, y:y/size };
  }

  function swimmer(dt) {
    const p = run.player;
    const force = direction();
    const moving = Math.hypot(force.x, force.y) > .05;
    if (moving) run.firstMove = true;
    const heavy = run.found === 'sherd';
    const speed = heavy ? 133 : 173;
    const phase = run.time * .86;
    const stream = Math.exp(-(((p.y - 327) / 84) ** 2));
    const against = Math.sin(phase) * stream * (run.second ? 91 : 64);
    run.current = against;
    const drag = 1 - Math.exp(-dt * (run.boost > 0 ? 1.9 : moving ? 7.3 : 10.5));
    const crossflow = run.mode === 'align' && run.sherd ? .25 : 1;
    p.vx += (force.x * speed + against * crossflow - p.vx) * drag;
    p.vy += (force.y * speed + (heavy ? 8 : 0) - p.vy) * drag;
    p.x = clamp(p.x + p.vx*dt, 46,1330);
    p.y = clamp(p.y + p.vy*dt, 87,685);
    if (Math.abs(p.vx) > 13) p.direction = Math.sign(p.vx);
    p.speed = Math.hypot(p.vx,p.vy);
    p.stroke += dt * (1.9 + p.speed * .048);
    run.cooldown = Math.max(0,run.cooldown - dt);
    run.boost = Math.max(0,run.boost - dt);
    run.flash = Math.max(0,run.flash - dt);
    run.tipTime = Math.max(0,run.tipTime - dt);
    if (run.mode === 'seek' && length(p,dock) < 78) {
      run.air = Math.min(100, run.air + dt * 21);
    } else {
      const drain = 1.42 + p.y / 730 + (moving ? .51 : 0) + (run.mode === 'align' ? .27 : 0);
      run.air = Math.max(0, run.air - drain * dt);
    }
    for (const vent of run.bubbles) {
      if (vent.used || length(vent,p) > 39 || run.air > 94) continue;
      run.air = Math.min(100, run.air + 18);
      vent.used = true;
      view.burst(vent, 18);
      sound.cue('bell');
      hint('气眼换气　+18%', 'Air vent  +18%');
    }
  }

  function align(dt) {
    const lamp = run.anchor;
    const p = run.player;
    const reach = length(p, lamp);
    let active = null;
    for (const seal of run.seals) {
      const distance = length(seal,lamp);
      const dx = (seal.x - lamp.x) / distance;
      const dy = (seal.y - lamp.y) / distance;
      const forward = (p.x-lamp.x) * dx + (p.y-lamp.y) * dy;
      const offset = Math.abs((p.x-lamp.x) * dy - (p.y-lamp.y) * dx);
      if (seal.rejected || seal.done) continue;
      const inside = forward > 56 && forward < distance + 44 && offset < 23 + reach*.1;
      if (inside) active = seal;
      const rate = run.second ? .71 : .9;
      seal.aligned = clamp(seal.aligned + (inside ? rate : -1.5) * dt,0,1);
      if (seal.aligned < 1) continue;
      if (run.second && seal.mark !== run.mark) {
        seal.rejected = true;
        run.air = Math.max(0, run.air - 7);
        run.misses++;
        sound.cue('break');
        view.burst(seal, 13);
        hint('错纹，泥沙涌起　−7%', 'Wrong carving. Silt cloud  −7%');
        run.lock = null;
        return;
      }
      if (run.second && !run.paired) {
        run.paired = 1;
        run.flash = 1;
        run.mark = (run.mark + 1 + Math.floor(Math.random()*2)) % 3;
        run.lock = null;
        for (const other of run.seals) {
          other.rejected = false;
          other.aligned = 0;
          other.done = other === seal;
        }
        view.burst(seal, 12);
        sound.cue('bell');
        hint('第一道已合，灯上浮出第二道纹', 'First imprint joined. Match the new mark.');
        return;
      }
      run.found = seal.type || 'joined';
      run.mode = 'return';
      run.flash = 1;
      run.lock = null;
      sound.cue('found');
      view.burst(seal, 18);
      hint(run.second ? '两纹已合，跟着灯影回船' : run.found === 'sherd' ? '陶片入篓，负重下沉' : '原处留拓，陶片归位',
        run.second ? 'A match. Follow the light home.' : run.found === 'sherd' ? 'Carrying the sherd. Swim up.' : 'Rubbing taken. Sherd left in place.');
      return;
    }
    if (active && active !== run.lock) sound.cue('scan');
    run.lock = active;
  }

  function watchBoat(dt) {
    const guard = run.patrol;
    const p = run.player;
    // Both sides of the moving searchlight use the same world-space edges as the renderer.
    guard.slope = .79 * Math.sin(run.time * .87) - .26;
    guard.recovery = Math.max(0, guard.recovery - dt);
    const depth = p.y-guard.y;
    const width = depth * .175;
    const dx = Math.abs(p.x - guard.x - depth*guard.slope);
    const inside = depth > 80 && dx < width;
    guard.inLight = inside && !guard.recovery && run.boost <= 0;
    guard.exposure = clamp(guard.exposure + dt*(guard.inLight ? .95 : -1.75),0,1);
    if (guard.exposure >= 1) {
      run.air = Math.max(0,run.air-12);
      guard.exposure = 0;
      guard.recovery = 3;
      sound.cue('alarm');
      view.burst(p,14);
      hint('暗船发现了你　−12%','Spotted by the barge  −12%');
    }
  }

  function updateHud() {
    const danger = run.air < 24;
    const holding = run.mode === 'align';
    const home = run.mode === 'return';
    const air = Math.ceil(run.air);
    set('airValue', air);
    el('tideAir').classList.toggle('urgent', danger);
    el('tideAir').querySelector('i').style.transform = 'scaleX(' + air/100 + ')';
    const target = run.second ? (run.sherd ? choose('东柱','East pillar') : choose('井口','Well')) : choose('桥边陶片','Bridge sherd');
    set('tideChapter', run.second ? choose('第二夜　·　合纹 ' + (home ? 2 : run.paired) + '/2','II   /   Imprints ' + (home ? 2 : run.paired) + '/2') : choose('第一夜　·　桥下灯','I   /   Bridge light'));
    let goal = home ? choose('游回乌篷船','Return to the boat') : choose('游向' + target + '的金光','Find the gold light · ' + target);
    if (holding) goal = run.lock ? choose('稳住光束','Hold steady') :
      run.second ? choose('照出相同的纹样','Match the lamp carving') : choose('游向石纹，稳住灯影','Align with a carving');
    set('tideGoal', goal);
    let line = commands();
    if (run.firstMove) line = run.second ? choose('避开暗船红光　·　气泡可补气','Dodge red light. Bubbles restore air.') :
      choose('靠近金光放灯　·　气泡可补气','Approach the glow to set the lamp. Bubbles restore air.');
    if (holding) line = run.second ? choose('游到灯与同纹之间，停住片刻','Hold between the lantern and its matching mark') :
      choose('左上取陶片　　右下留拓印','Up-left for sherd · Down-right for rubbing');
    if (home) line = choose('逆流时蹬水，回到船底交付','Kick against the current. Surface under the boat.');
    if (run.tipTime > 0) line = run.tip;
    if (run.patrol.inLight) line = choose('红光正在追踪你，快蹬水！','In the searchlight! Kick away!');
    if (danger) line = home ? choose('余气告急，立即上浮到船底','Low air! Surface under the boat.') :
      run.bubbles.some(b => !b.used) ? choose('余气告急，游向气泡补气','Low air! Find bubbles.') : choose('余气告急，尽快合纹返航','Air low! Finish the imprint and return.');
    set('tideHint', line);
    set('kick', run.cooldown > 0 ? run.cooldown.toFixed(1) : choose('蹬水','Kick'));
    el('kick').classList.toggle('rest', run.cooldown > 0);
  }

  function tick(dt) {
    run.time += dt;
    swimmer(dt);
    const p = run.player;
    if (run.mode === 'seek' && length(p, run.anchor) < 49) {
      run.mode = 'align';
      run.tipTime = 0;
      run.flash = .65;
      sound.cue('lamp');
      view.burst(run.anchor, 12);
    }
    if (run.second) watchBoat(dt);
    if (run.mode === 'align') align(dt);
    if (!run.air) return report(false);
    if (run.mode === 'return' && length(p,dock) < 84 && p.y < 167) return report(true);
    if (run.air <= 24 && !run.warning) {
      run.warning = true;
      sound.cue('alarm');
    }
    const focus = run.mode === 'return' ? dock : run.anchor;
    sound.update({ submerged:true, depth:p.y/700, speed:p.speed/200, flow:Math.abs(run.current)/90,
      air:run.air/100, near:1-length(focus,p)/400, pan:(focus.x-p.x)/260 });
    updateHud();
  }

  function animate(now) {
    if (mode === 'story') return;
    const dt = last ? Math.min(.1, Math.max(0,(now-last)/1000)) : 0;
    last = now;
    if (!settings.open && !document.hidden && view.ready) {
      if (run) {
        let remaining = dt;
        while (remaining > 0 && run) {
          const step = Math.min(1/60,remaining);
          tick(step);
          remaining -= step;
        }
      }
      if (run || !lastDraw || now-lastDraw > (calm ? 500 : 40)) {
        view.paint(run, now/1000, dt, calm, getLang() === 'en');
        lastDraw = now;
      }
    }
    requestAnimationFrame(animate);
  }

  function pause() {
    clearInput();
    if (!settings.open) settings.showModal();
    sound.pause(true);
  }
  function mute() {
    log.audible = !log.audible || !log.volume || mutedByDevice;
    if (!log.volume) log.volume = .72;
    enableSound();
    save();
  }
  el('tideEnter').disabled = true;
  view.load().then(() => {
    el('tideEnter').disabled = false;
    lastDraw = 0;
  }).catch(() => {
    set('tidePrologue', choose('画面载入失败，请刷新或完整解压。','Missing artwork. Reload or extract the full ZIP.'));
  });
  el('btnStart').addEventListener('click', () => {
    if (mode !== 'menu') return;
    mode = 'story';
    sound.dispose();
    if (!log.audible || !log.volume) originalMute();
    launchOriginal();
  });
  el('btnTitleLang').addEventListener('click', localize);
  el('tideEnter').addEventListener('click', start);
  el('nextTide').addEventListener('click', start);
  el('exitTide').addEventListener('click', () => change('menu'));
  el('tideMute').addEventListener('click', mute);
  el('tidePause').addEventListener('click', pause);
  el('tideResume').addEventListener('click', () => settings.close());
  el('toTitle').addEventListener('click', () => {
    settings.close();
    change('menu');
  });
  el('tideVolume').addEventListener('input', e => {
    log.volume = Number(e.target.value)/100;
    log.audible = log.volume > 0;
    enableSound();
    save();
  });
  el('tideCalm').addEventListener('change', e => {
    log.calm = calm = e.target.checked;
    save();
  });
  settings.addEventListener('close', () => {
    last = lastDraw = 0;
    sound.pause(document.hidden);
    if (run) sea.focus({ preventScroll: true });
  });
  el('kick').addEventListener('click', kick);
  sea.addEventListener('pointerdown', e => {
    if (!run || pointer || e.button !== 0 || settings.open) return;
    sea.setPointerCapture(e.pointerId);
    sea.focus({ preventScroll: true });
    pointer = { id:e.pointerId };
    steer(e);
  });
  function steer(e) {
    if (pointer?.id !== e.pointerId) return;
    const edge = e.clientX < 55 || e.clientX > innerWidth-55 ||
      e.clientY < 70 || e.clientY > innerHeight-55;
    Object.assign(pointer, view.toWorld(e), { edge, clientX:e.clientX, clientY:e.clientY });
  }
  sea.addEventListener('pointermove', steer);
  for (const event of ['lostpointercapture','pointercancel','pointerup']) {
    sea.addEventListener(event, e => {
      if (e.pointerId === pointer?.id) pointer = null;
    });
  }
  window.addEventListener('keydown', e => {
    if (mode === 'story' || e.altKey || e.ctrlKey || e.metaKey || settings.open) return;
    const key = e.key.toLowerCase();
    if (key === 'm') {
      if (!e.repeat) mute();
    } else if (key === 'escape' && mode !== 'report') {
      if (!e.repeat) pause();
    } else if (run && keys.has(key)) {
      pressed.add(key);
    } else if (run && e.code === 'Space' && !(e.target instanceof HTMLButtonElement)) {
      if (!e.repeat) kick();
    } else return;
    e.preventDefault();
    e.stopImmediatePropagation();
  }, true);
  window.addEventListener('keyup', e => pressed.delete(e.key.toLowerCase()));
  window.addEventListener('blur', () => {
    clearInput();
    if (run && !settings.open) pause();
  });
  document.addEventListener('visibilitychange', () => {
    if (mode === 'story') return;
    last = 0;
    if (document.hidden && run) pause();
    sound.pause(settings.open || document.hidden);
  });
  window.addEventListener('resize', () => {
    clearInput();
    lastDraw = 0;
  });
  localize();
  requestAnimationFrame(animate);
}
