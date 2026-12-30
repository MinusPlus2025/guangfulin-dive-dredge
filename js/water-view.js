// Coordinates follow the bridge, carved pillars and shaft in the original 1376 × 768 artwork.
const TAU = Math.PI * 2;
const cos = Math.cos, sin = Math.sin;
const clamp = (x, low, high) => Math.max(low, Math.min(high, x));
const gold = '#ffda89', jade = '#b6ffed';
const motifs = [
  new Path2D('M-14 5L-4 -8L6 5M2 -1L8 -8L15 3M-11 10H12'),
  new Path2D('M-14 -4 Q-7 -11 0 -4 T14 -4 M-14 4 Q-7 -3 0 4 T14 4 M0 10L0 12'),
  new Path2D('M0 -13L10 0L0 13L-10 0Z M-14 0L0 -5L14 0L0 5Z')
];

export function createWaterView(canvas) {
  const c = canvas.getContext('2d',{alpha:false});
  const art = {};
  const camera = { x:0, y:0, zoom:1 };
  const bubbles = [];
  const fish = [];
  let width, height, dpr, ready = false;
  let sway = 0, tilt = 0;
  const names = {
    shore:'scene_guangfulin.jpg', depth:'underwater_ruins.jpg',
    boat:'sprites/sprite_boat.png', hero:'sprites/sprite_diver.png',
    pot:'sprites/relic_pottery.png', lotus:'sprites/sprite_lantern.png',
    perch:'sprites/sprite_perch.png', seal:'sprites/logo_emblem.png'
  };
  const load = async () => {
    await Promise.all(Object.entries(names).map(async ([id,path]) => {
      const img = new Image();
      img.src = 'assets/' + path;
      await img.decode();
      art[id] = img;
    }));
    ready = true;
  };

  function fit() {
    const rect = canvas.getBoundingClientRect();
    width = rect.width;
    height = rect.height;
    dpr = Math.min(devicePixelRatio || 1, 2, Math.sqrt(2450000 / (width*height)));
    const w = Math.max(1, Math.round(width*dpr));
    const h = Math.max(1, Math.round(height*dpr));
    if (w !== canvas.width || h !== canvas.height) {
      canvas.width = w;
      canvas.height = h;
    }
    c.setTransform(dpr,0,0,dpr,0,0);
  }

  function reset(run) {
    bubbles.length = fish.length = 0;
    camera.x = run.dock.x;
    camera.y = 275;
    tilt = 0;
    for (let i=0; i<38; i++) {
      const bank = i % 3;
      fish.push({ x: 75 + Math.random()*1230, y:160+145*bank+Math.random()*95,
        bank, phase:i*1.97, vx:0, vy:0, size:12+Math.random()*28 });
    }
  }

  function toWorld(event) {
    const rect = canvas.getBoundingClientRect();
    return { x:camera.x+(event.clientX-rect.left-width/2)/camera.zoom,
      y:camera.y+(event.clientY-rect.top-height/2)/camera.zoom };
  }

  function glow(x,y,r,rgb,level) {
    const light = c.createRadialGradient(x,y,0,x,y,r);
    light.addColorStop(0,'rgba('+rgb+','+level+')');
    light.addColorStop(.23,'rgba('+rgb+','+level*.49+')');
    light.addColorStop(1,'rgba('+rgb+',0)');
    c.fillStyle = light;
    c.fillRect(x-r,y-r,2*r,2*r);
  }

  function circle(x,y,r,color,weight=0) {
    c.beginPath();
    c.arc(x,y,r,0,TAU);
    if (weight) {
      c.lineWidth = weight;
      c.strokeStyle = color;
      c.stroke();
    } else {
      c.fillStyle = color;
      c.fill();
    }
  }

  function image(img,x,y,w) {
    const h = w*img.height/img.width;
    c.drawImage(img,x-w/2,y-h/2,w,h);
  }

  function surface(t,calm) {
    const tall = width < height;
    const zoom = Math.max(width/1376,height*(tall?.86:1)/768);
    const w = 1376*zoom, h = 768*zoom;
    const x = (width-w)*(tall?.66:.44);
    const y = (height-h)*(tall?-.1:.46);
    c.fillStyle = '#03161c';
    c.fillRect(0,0,width,height);
    c.drawImage(art.shore,x,y,w,h);
    const water = y + 406*zoom;
    const cx = tall ? width*.68 : width*.755;
    const boatY = water + Math.min(height*.142,width*.095);
    const boatW = Math.min(width*(tall?.48:.253), height*.54);
    const float = calm ? 0 : sin(t*1.17)*1.8;
    const lampX = cx+boatW*.261;
    const lampY = boatY-boatW*.083 + float;
    c.save();
    c.translate(cx,boatY+float);
    c.rotate(calm ? 0 : .009*sin(t*.94));
    image(art.boat,0,0,boatW);
    c.scale(1,-.74);
    c.globalAlpha = .3;
    image(art.boat,0,-boatW*.253,boatW);
    c.restore();
    c.save();
    c.globalCompositeOperation = 'screen';
    glow(lampX,lampY,boatW*.23,'255,132,38',.44);
    glow(lampX,lampY,boatW*.045,'255,193,71',.96);
    for (let i=0; i<32; i++) {
      const k=i/32;
      const line = boatW*(.012+k*.053)*(.77+.26*sin(i*4.7+t*2));
      c.fillStyle = 'rgba(255,180,76,' + (.62*(1-k)) + ')';
      c.fillRect(lampX-line/2 + sin(i*5+t*2)*k*9,boatY+(k*.243+.103)*boatW,line,.85);
    }
    for (let i=0;i<60;i++) {
      const px = ((i*79.157 + t*(1+i%3))%1021)/1021*width;
      const py = water + 6 + (i*37%103)/103 * Math.max(0,height-water);
      c.fillStyle = 'rgba(200,242,240,'+(.055+.05*sin(t+i))+')';
      c.fillRect(px,py,6+i%33,.8);
    }
    c.restore();
  }

  function shaft(x,y,angle,w,r,rgb,opacity) {
    c.save();
    c.translate(x,y);
    c.rotate(angle);
    const light = c.createLinearGradient(0,0,r,0);
    light.addColorStop(0,'rgba('+rgb+','+opacity+')');
    light.addColorStop(.55,'rgba('+rgb+','+opacity*.39+')');
    light.addColorStop(1,'rgba('+rgb+',0)');
    c.globalCompositeOperation = 'screen';
    c.fillStyle = light;
    c.beginPath();
    c.moveTo(0,-2);
    c.lineTo(r,-w);
    c.lineTo(r,w);
    c.lineTo(0,2);
    c.fill();
    c.restore();
  }

  function depths(run,t) {
    const p = run.player;
    c.drawImage(art.depth,0,0,1376,768);
    c.fillStyle = run.second ? '#02132982' : '#00111d43';
    c.fillRect(0,0,1376,768);
    const x = run.dock.x;
    for (let i=0; i<9; i++) {
      shaft(x+sin(i*3.2)*138,8,1.62+sin(t*.24+i*13.47)*.41,29+i*4,490+i*28,'93,231,202',.04+.045*sin(i+1)**2);
    }
    c.save();
    c.beginPath();
    c.moveTo(0,0);
    c.lineTo(1376,0);
    for (let u=1376;u>=0;u-=8) c.lineTo(u,63+sin(u*.03+t)*2.3+cos(u*.013-t*1.45)*3);
    c.closePath();
    c.clip();
    c.drawImage(art.shore,0,0,1376,427,0,-226,1376,304);
    c.fillStyle = '#01263370';
    c.fillRect(0,0,1376,100);
    c.restore();
    const drift = sin(t*1.8)*2;
    image(art.boat,x,43+drift,242);
    const lampX = x+63;
    shaft(lampX,64,1.69+sin(t)*.05,72,210,'253,184,91',.52);
    glow(lampX,25+drift,69,'255,133,40',.61);
    glow(lampX,24+drift,13,'255,196,80',.97);
    for (let i=0; i<16; i++) {
      c.fillStyle = 'rgba(207,255,237,'+(.18+.13*sin(t*2+i))+')';
      c.fillRect((i*319+t*10)%1456-40,63+sin(t+i)*3,68,1);
    }
    // Surface light vanishes with depth. The portable lamp relights only its immediate surroundings.
    const r = run.second ? 242 : 294;
    const shade = c.createRadialGradient(p.x,p.y,25,p.x,p.y,r*1.9);
    shade.addColorStop(0,'rgba(0,9,18,0)');
    shade.addColorStop(.6,'rgba(0,10,17,.18)');
    shade.addColorStop(1, run.second ? '#000c1ca8' : '#00101a83');
    c.fillStyle = shade;
    c.fillRect(0,0,1376,768);
    const flow = run.current;
    for (let i=0; i<86; i++) {
      const px = 57+(i*433.899 + t*4 + sway*(i%3+1)*.48 + 1376)%1376;
      const py = ((i*227.364+sin(t*.48+i)*12)%752);
      const bright = Math.max(0, 1-Math.hypot(px-p.x,py-p.y)/190);
      c.fillStyle = 'rgba(204,243,219,'+(.18+bright*.46)+')';
      c.fillRect(px,py, 1.2+bright*1.2, 1.6);
    }
    if (Math.abs(flow)>9) {
      for (let i=0; i<32; i++) {
        const px = (i*193+sway*2.6+1376*3)%1376;
        const py = 279+(i*271%103)+sin(i+t)*6;
        c.fillStyle = 'rgba(151,231,214,'+Math.abs(flow)/460+')';
        c.fillRect(px,py,flow*.24,1.25);
      }
    }
  }

  function searchlight(run) {
    const g = run.patrol;
    c.save();
    c.translate(g.x,g.y);
    c.scale(-1,1);
    image(art.boat,-40,-12,177);
    c.restore();
    const beam = c.createLinearGradient(0,g.y,0,738);
    const red = g.recovery ? .11 : .42;
    beam.addColorStop(0,'rgba(255,80,31,'+red+')');
    beam.addColorStop(.58,'rgba(254,91,59,'+red*.54+')');
    beam.addColorStop(1,'rgba(222,87,43,.06)');
    c.fillStyle = beam;
    c.beginPath();
    c.moveTo(g.x,g.y);
    c.lineTo(g.x+(g.slope-.175)*688,g.y+688);
    c.lineTo(g.x+(g.slope+.175)*688,g.y+688);
    c.fill();
    glow(g.x,g.y,42,'255,73,41',.76);
    circle(g.x,g.y,4,'#ffb278');
    if (g.exposure>0) {
      c.beginPath();
      c.arc(run.player.x,run.player.y,58,-Math.PI/2,TAU*g.exposure-Math.PI/2);
      c.strokeStyle = '#ffa37b';
      c.lineWidth = 4;
      c.stroke();
    }
  }

  function school(run,t,dt,calm) {
    const p = run.player;
    for (const f of fish) {
      const dx = f.x-p.x, dy = f.y-p.y;
      const r = Math.max(1,Math.hypot(dx,dy));
      const scared = Math.max(0,1-r/135);
      const speed = (f.bank === 1 ? -1 : 1)*(23+f.size*.44);
      const stream = Math.abs(f.y-327)<75 ? run.current*.56 : 0;
      const level = 165 + f.bank*152 + cos(t*.53+f.phase)*39+sin(f.x*.007)*49;
      const k = 1-Math.exp(-dt*3.4);
      f.vx += (speed + 198*scared*dx/r + stream - f.vx)*k;
      f.vy += ((level-f.y)*.8 + 177*scared*dy/r - f.vy)*k;
      if (!calm) {
        f.x += f.vx*dt;
        f.y += f.vy*dt;
        if (f.x>1420) f.x = -42;
        if (f.x< -43) f.x = 1419;
      }
      c.save();
      c.translate(f.x,f.y);
      c.scale(f.vx < 0 ? -1 : 1,1);
      c.rotate(Math.atan2(f.vy,Math.abs(f.vx)+35)*.7);
      c.globalAlpha = .32+scared*.46;
      image(art.perch,0,0,f.size);
      c.restore();
    }
  }

  function burst(p,count) {
    for (let i=0; i<count; i++) {
      bubbles.push({ x:p.x, y:p.y, vx:(Math.random()-.5)*75,
        vy: -33-Math.random()*62, size:Math.random()*3.7+1, life:1, phase:i });
    }
  }

  function breath(run,t,dt,calm) {
    for (const vent of run.bubbles) {
      if (vent.used) continue;
      glow(vent.x,vent.y,45,'85,239,220',.37);
      for (let i=0; i<12; i++) {
        const k = (t*.6+i/12)%1;
        const x = vent.x+sin(k*6+i)*10;
        const y = vent.y-k*56;
        circle(x,y,1.8+(i%4),'rgba(169,251,242,'+(.8-k*.65)+')',1.1);
      }
    }
    if (!calm && Math.random()<dt*4) {
      const p = run.player;
      burst({x:p.x+26*p.direction,y:p.y-11},1);
    }
    for (let i=bubbles.length-1;i>=0;i--) {
      const b=bubbles[i];
      b.life -= dt*.69;
      if (b.life<=0 || b.y<65) {
        bubbles.splice(i,1);
        continue;
      }
      b.x += dt*(b.vx+cos(t*3+b.phase)*8);
      b.y += dt*b.vy;
      circle(b.x,b.y,b.size,'rgba(200,250,238,'+b.life*.65+')',.92);
      circle(b.x-b.size*.35,b.y-b.size*.51,b.size*.26,'rgba(227,255,251,'+b.life*.87+')');
    }
  }

  function diver(run,t,dt,calm) {
    const p = run.player;
    const side = p.direction;
    const angle = clamp(Math.atan2(p.vy,Math.abs(p.vx)+60),-.79,1.10);
    tilt += (angle-tilt)*(1-Math.exp(-dt*8));
    const kick = calm ? 0 : sin(p.stroke)*Math.min(.29,.065+p.speed*.0014);
    c.save();
    c.translate(p.x,p.y+(calm?0:sin(t*1.9)*2.3));
    c.scale(side,1);
    c.rotate(tilt+.22);
    const size = run.mode === 'align' ? 100:112;
    c.scale(size/351,size/351);
    c.translate(-177,-95);
    if (run.mode !== 'align') {
      shaft(269,172,.16,146,660,'255,196,102',.34);
      glow(269,172,237,'255,157,47',.29);
    }
    // Knee and ankle pivots use independent silhouettes from the original diver.
    const hero = art.hero;
    function limb(points,cx,cy,rotation) {
      c.save();
      c.translate(cx,cy);
      c.rotate(rotation);
      c.translate(-cx,-cy);
      c.clip(points);
      c.drawImage(hero,0,0,351,199);
      c.restore();
    }
    limb(backLeg,107,133,-kick*.95);
    limb(frontLeg,132,139,kick);
    limb(torso,0,0,0);
    if (run.mode !== 'align') glow(269,174,49,'255,188,59',.82);
    if (run.found === 'sherd') image(art.pot,161,133,64);
    c.restore();
  }
  const backLeg = new Path2D('M0 92H99L114 127L98 144L75 140L0 135Z');
  const frontLeg = new Path2D('M0 201V136L75 141L97 133L132 111L144 149L133 201Z');
  const torso = new Path2D('M0 0H351V201H144V151L116 152L110 133L99 126L96 101L0 96Z');

  function drawMark(x,y,mark,color,scale=1) {
    c.save();
    c.translate(x,y);
    c.scale(scale,scale);
    c.strokeStyle = color;
    c.lineWidth = 2.25;
    c.lineCap = 'round';
    c.lineJoin = 'round';
    c.stroke(motifs[mark]);
    c.restore();
  }

  function candle(run,t) {
    const a = run.anchor;
    const p = run.player;
    if (run.mode === 'return') {
      glow(run.dock.x,run.dock.y,138,'255,166,60',.44);
      if (run.found === 'print') image(art.pot,a.x,a.y,63);
      return;
    }
    if (run.mode === 'seek') {
      glow(a.x,a.y,119,'255,154,55',.52);
      shaft(a.x,a.y,-Math.PI/2,18,143,'255,198,97',.42);
      image(run.second ? art.seal : art.pot,a.x,a.y,run.second ? 56:68);
      circle(a.x,a.y,42+4*sin(t*2),gold,1.6);
      return;
    }
    const from = Math.atan2(p.y-a.y,p.x-a.x);
    const reach = Math.hypot(p.x-a.x,p.y-a.y);
    if (reach>19) {
      shaft(a.x,a.y,from,78,660,'255,188,64',.54);
      shaft(a.x,a.y,from,9,590,'255,221,133',.79);
    }
    for (const seal of run.seals) {
      const screenX = (seal.x-camera.x)*camera.zoom + width/2;
      const screenY = (seal.y-camera.y)*camera.zoom + height/2;
      const clipped = screenX<34 || screenX>width-34 || screenY<topGuard() || screenY>bottomGuard();
      if (seal.done) {
        if (clipped) continue;
        circle(seal.x,seal.y,29,gold,2.6);
        drawMark(seal.x,seal.y,seal.mark,gold,1.22);
        continue;
      }
      if (seal.rejected) continue;
      const active = run.lock === seal;
      const color = active ? '#ffecaa' : jade;
      const spot = active ? '255,180,59' : '61,228,199';
      glow(seal.x,seal.y,active?92:62,spot,active?.76:.37);
      const angle = Math.atan2(seal.y-a.y,seal.x-a.x);
      for (let i=0;i<9;i++) {
        const k = ((t*.18+i/9)%1)*.82+.12;
        const x = a.x+(seal.x-a.x)*k, y = a.y+(seal.y-a.y)*k;
        c.save();
        c.translate(x,y);
        c.rotate(angle);
        c.fillStyle = active ? '#ffe29e' : '#a0e1ca97';
        c.fillRect(-2,-.8,4.5,1.6);
        c.restore();
      }
      if (clipped) continue;
      circle(seal.x,seal.y,25,'#04212bc2');
      circle(seal.x,seal.y,25,color,1.5);
      drawMark(seal.x,seal.y,seal.mark,color,1.16);
      if (seal.aligned>0) {
        c.beginPath();
        c.arc(seal.x,seal.y,32,-Math.PI/2,TAU*seal.aligned-Math.PI/2);
        c.strokeStyle = gold;
        c.lineWidth = 5;
        c.stroke();
      }
    }
    glow(a.x,a.y,95,'255,147,47',.7);
    image(art.lotus,a.x,a.y,62);
    if (run.second) {
      circle(a.x,a.y-51,23,'#331f13dc');
      circle(a.x,a.y-51,23,gold,1.7);
      drawMark(a.x,a.y-51,run.mark,gold);
    }
  }

  function topGuard() {
    return width<height ? 156 : height<500 ? 80 : 108;
  }
  function bottomGuard() {
    return height-(width<height ? 113 : height<500 ? 66 : 91);
  }
  const edgeMarks = [];
  function bearing(point, label, color, mark, progress=0) {
    const sx = (point.x-camera.x)*camera.zoom+width/2;
    const sy = (point.y-camera.y)*camera.zoom+height/2;
    const top = topGuard(), bottom = bottomGuard();
    let y = clamp(sy,top,bottom);
    let x = clamp(sx,34,width-34);
    const outside = x!==sx || y!==sy;
    if (!outside && mark!=null) return;
    if (outside) {
      for (const prior of edgeMarks) {
        if (Math.abs(x-prior.x)<46 && Math.abs(y-prior.y)<46) {
          if (x>34 && x<width-34) x = prior.x < width/2 ? prior.x+47 : prior.x-47;
          else y = prior.y < (top+bottom)/2 ? prior.y+47 : prior.y-47;
        }
      }
      edgeMarks.push({x,y});
    }
    c.save();
    c.translate(x,y);
    c.shadowColor = '#01141e';
    c.shadowBlur = 6;
    if (outside) {
      c.save();
      c.rotate(Math.atan2(sy-y,sx-x));
      c.fillStyle = color;
      c.beginPath();
      c.moveTo(26,0);
      c.lineTo(16,-6);
      c.lineTo(16,6);
      c.fill();
      c.restore();
      if (mark!=null) {
        circle(0,0,16,'#03252ed6');
        drawMark(0,0,mark,color,.74);
        if (progress>0) {
          c.beginPath();
          c.arc(0,0,18,-Math.PI/2,TAU*progress-Math.PI/2);
          c.strokeStyle = gold;
          c.lineWidth = 3;
          c.stroke();
        }
      } else circle(0,0,6,color);
    }
    if (label) {
      c.font = '600 14px "Songti SC",serif';
      c.fillStyle = color;
      c.textAlign = 'center';
      const half = c.measureText(label).width/2;
      const labelX = clamp(x,half+10,width-half-10)-x;
      const offset = outside ? 26 : (sy<top+40 ? 48 : -46);
      c.fillText(label,labelX,offset);
    }
    c.restore();
  }

  function paint(run,time,dt,calm,en) {
    fit();
    const t=calm ? 0:time;
    if (!run) return surface(t,calm);
    const p=run.player;
    // Keep room above and below for the HUD, including in a tall portrait viewport.
    const headroom = width < height ? 145 : height < 500 ? 62 : 82;
    const footroom = height < 500 ? 36 : 25;
    const zoom = Math.max(width/1376, (height-headroom-footroom)/768, .63);
    const halfW = width/zoom/2, halfH = height/zoom/2;
    const blend = calm ? 1 : 1-Math.exp(-dt*5.2);
    camera.zoom = zoom;
    camera.x = clamp(camera.x+(p.x-camera.x)*blend,halfW,1376-halfW);
    camera.y = clamp(camera.y+(p.y-camera.y)*blend,halfH-headroom/zoom,768-halfH+footroom/zoom);
    c.save();
    c.translate(width/2-camera.x*zoom,height/2-camera.y*zoom);
    c.scale(zoom,zoom);
    if (!calm) sway += dt*run.current;
    c.fillStyle = '#001019';
    c.fillRect(0,-320,1376,1408);
    c.drawImage(art.shore,0,0,1376,427,0,-226,1376,304);
    c.fillStyle = '#01263370';
    c.fillRect(0,-226,1376,226);
    depths(run,t);
    if (run.second) searchlight(run);
    school(run,t,dt,calm);
    candle(run,t);
    breath(run,t,dt,calm);
    diver(run,t,dt,calm);
    if (run.flash>0 && !calm) {
      const a=run.anchor;
      glow(a.x,a.y,265,'241,184,80',run.flash*.55);
      circle(a.x,a.y,55+(1-run.flash)*170,'rgba(254,219,154,'+run.flash*.58+')',1.8);
    }
    c.restore();
    edgeMarks.length=0;
    if (run.mode === 'seek') bearing(run.anchor,en?'Light':'灯影',gold);
    else if (run.mode === 'return') bearing(run.dock,'',gold);
    else {
      for (const s of run.seals) if (!s.rejected && !s.done) bearing(s,'',jade,s.mark,s.aligned);
      if (run.second) {
        const x = (run.anchor.x-camera.x)*zoom+width/2;
        if (x<32 || x>width-32) bearing(run.anchor,'',gold,run.mark);
      }
    }
    if (run.air<24) {
      const haze = c.createRadialGradient(width/2,height/2,Math.min(width,height)*.34,width/2,height/2,Math.hypot(width,height)/2);
      haze.addColorStop(0,'#a4321200');
      haze.addColorStop(1,'rgba(166,51,20,'+(.46+.09*sin(t*4))+')');
      c.fillStyle = haze;
      c.fillRect(0,0,width,height);
    }
  }

  return { load, reset, paint, toWorld, burst, get ready() { return ready; } };
}
