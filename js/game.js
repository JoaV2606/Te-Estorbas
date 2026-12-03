const W = 960, H = 460, PW = 32, PH = 37, LIMIT = 2400;
const el = id => document.getElementById(id);
const canvas = el('game');
const ctx = canvas.getContext('2d');
function asset(path) {
  const picture = new Image();
  picture.src = globalThis.embeddedAssets?.[path] ?? `assets/${path}`;
  return picture;
}
const sprites = Object.fromEntries(['idle','run','jump','jump-v2','copy','copy-run-a','copy-run-b','copy-jump']
  .map(name=>[name,asset(`sprites/${name}.png`)]));
const art = Object.fromEntries(['catwalk','door','switch','marker','gate','fuse'].map(name=>[name,asset(`art/${name}.png`)]));
const backdrops = Object.fromEntries(['workshop','turbines','vault'].map(name=>[name,asset(`art/${name}.webp`)]));
const ready = image => image.complete && image.naturalWidth;
const input = createInput();
const buttons = [...document.querySelectorAll('[data-input]')];
const params = new URLSearchParams(location.hash.slice(1));
const linkRoom = Number(params.get('sala')) - 1;
const linkVersion = params.get('v');
const challengeIsWeekly = linkVersion==='4' && params.has('extra');
const challengeRoom = challengeIsWeekly
  ? weeklyLevels.findIndex(room=>room.id===params.get('extra'))
  : ['2','3','4'].includes(linkVersion) ? linkRoom : legacyRooms[linkRoom];
const challengeCopies = Number(params.get('copias'));
const challengeTime = Number(params.get('tiempo'));
const hasChallenge = Number.isInteger(challengeCopies) && challengeCopies >= 1 && challengeCopies <= 3 && Number.isInteger(challengeTime) && challengeTime > 0 && challengeTime <= LIMIT;
const previous = Array(levels.length).fill(null);
const storage = {
  read(key) { try {return localStorage.getItem(key);} catch {return null;} },
  write(key,value) { try {localStorage.setItem(key,value);} catch {} },
};
try {
  const data=JSON.parse(storage.read('te-estorbas-campaign') ?? 'null');
  const records=data ?? JSON.parse(storage.read('te-estorbas-records') ?? '[]');
  if(Array.isArray(records)) records.slice(0,data?levels.length:legacyRooms.length).forEach((record,index)=>{
    if(Number.isInteger(record?.copies)&&record.copies>=1&&record.copies<=3&&Number.isInteger(record.tick)&&record.tick>0&&record.tick<=LIMIT) previous[data?index:legacyRooms[index]]=record;
  });
} catch {}
let levelIndex = 0, level, player, copies, trail, ignored, tick, mode, replay, collected, fuseFrames;
let receivedReplay = null, weekly = false;
let chapterIndex = 0, panelReturn, noticeTimer;
let warnedAboutCopy = false;
const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
const savedEffects = storage.read('te-estorbas-effects');
let effects = savedEffects===null ? !reducedMotion : savedEffects==='true';
const particles = [];
const matchesChallenge = () => hasChallenge&&weekly===challengeIsWeekly&&levelIndex===challengeRoom;

function button(label, handler, primary = false) {
  const node = document.createElement('button');
  node.type = 'button';
  node.textContent = label;
  node.classList.toggle('primary', primary);
  node.addEventListener('click', handler);
  return node;
}

const nextRoom = () => Math.max(0,previous.findIndex(record=>!record));
const clearInput = () => {
  input.clear();
  buttons.forEach(node=>node.classList.remove('pressed'));
};
const focusBoard = () => el('game').focus({preventScroll:true});

function syncLayers() {
  const panelOpen=!el('panel').hidden;
  const overlayOpen=!el('overlay').hidden;
  el('menu').inert=panelOpen || overlayOpen;
  el('game-shell').inert=panelOpen || overlayOpen;
  el('overlay').inert=panelOpen;
}

function showMenu(focus=true) {
  clearInput();
  dismissNotice();
  el('panel').hidden=true;
  closeOverlay();
  mode='menu';
  el('game-shell').hidden=true;
  el('menu').hidden=false;
  const cleared=previous.filter(Boolean).length;
  el('progress').textContent=`${cleared} / ${levels.length} niveles superados`;
  el('play').textContent=cleared>0&&cleared<levels.length ? 'Continuar' : 'Jugar';
  if(focus) el('play').focus({preventScroll:true});
}

function renderChapters() {
  const toggles=chapters.map((chapter,index)=>{
    const node=button(chapter.name,()=>{
      chapterIndex=index;
      renderChapters();
      el('chapters').children[index].focus({preventScroll:true});
    });
    const difficulty=document.createElement('small');
    difficulty.textContent=chapter.rank;
    node.append(difficulty);
    node.setAttribute('aria-pressed',String(chapterIndex===index));
    return node;
  });
  el('chapters').replaceChildren(...toggles);
  const offset=chapterIndex*5;
  el('rooms').replaceChildren(...levels.slice(offset,offset+5).map((room,i)=>{
    const index=offset+i;
    const item=document.createElement('li');
    const node=button('',()=>beginRoom(index));
    const record=previous[index];
    const details=[String(index+1).padStart(2,'0'),room.name,record?`${record.copies} ${record.copies===1?'copia':'copias'} · ${seconds(record.tick)}`:''];
    for(const text of details){const label=document.createElement('span');label.textContent=text;node.append(label);}
    item.append(node);
    return item;
  }));
}

function openPanel(kind) {
  clearInput();
  panelReturn=document.activeElement;
  el('panel-title').textContent=kind==='levels'?'Elegir nivel':'Opciones';
  el('level-select').hidden=kind!=='levels';
  el('options').hidden=kind!=='options';
  if(kind==='levels') {
    chapterIndex=Math.floor((mode==='menu'||weekly?nextRoom():levelIndex)/5);
    renderChapters();
  }
  el('panel').hidden=false;
  syncLayers();
  el('close-panel').focus({preventScroll:true});
}

function closePanel() {
  el('panel').hidden=true;
  syncLayers();
  panelReturn?.focus({preventScroll:true});
}

function notice(message) {
  clearTimeout(noticeTimer);
  el('notice').hidden=false;
  el('notice').textContent=message;
  noticeTimer=setTimeout(()=>{el('notice').hidden=true;},3500);
}

function dismissNotice() {
  clearTimeout(noticeTimer);
  el('notice').hidden=true;
}

function beginRoom(index,isWeekly=false) {
  unlockAudio();
  loadRoom(index,isWeekly);
}

function loadRoom(index, isWeekly = false) {
  levelIndex = index;
  weekly = isWeekly;
  level = (weekly?weeklyLevels:levels)[index];
  const chapter=weekly?null:chapters[Math.floor(index/5)];
  copies = [];
  replay = null;
  el('panel').hidden = true;
  el('menu').hidden = true;
  el('game-shell').hidden = false;
  el('room-number').textContent = weekly ? 'Reto semanal · Nivel extra' : `${chapter.name} · ${String(index + 1).padStart(2,'0')} / ${levels.length}`;
  el('room-title').textContent = level.name;
  startAttempt();
}

function startAttempt() {
  clearInput();
  dismissNotice();
  warnedAboutCopy=false;
  particles.length=0;
  player = {x:level.start[0], y:level.start[1]-PH, vx:0, vy:0, ground:true, face:1, pose:0};
  trail = [snapshot()];
  tick = 0;
  collected = new Set();
  fuseFrames = level.fuses.map(()=>Infinity);
  ignored = new Set(copies.map((_, index) => index));
  mode = 'play';
  closeOverlay();
  el('copies').replaceChildren(...Array.from({length:3}, (_, index) => {
    const slot = document.createElement('span');
    slot.className = index < copies.length ? 'slot active' : 'slot';
    slot.setAttribute('aria-hidden','true');
    return slot;
  }));
  el('copies').setAttribute('aria-label', `${copies.length} de 3 copias activas`);
  showFuses();
  focusBoard();
}

function showFuses() {
  el('fuses').hidden=!level.fuses.length;
  el('fuses').textContent=`Fusibles ${collected.size}/${level.fuses.length}`;
}

function overlay(tag, title, message, actions) {
  clearInput();
  el('pause-card').hidden=true;
  el('result-card').hidden=false;
  el('overlay-tag').textContent = tag;
  el('overlay-title').textContent = title;
  el('overlay-body').textContent = message;
  el('overlay-actions').replaceChildren(...actions.map(([label, run], i) => button(label,run,i === 0)));
  el('overlay').hidden = false;
  syncLayers();
  el('overlay-actions').querySelector('button').focus({preventScroll:true});
}

function closeOverlay() {
  if (el('overlay').contains(document.activeElement)) document.activeElement.blur();
  el('overlay').hidden = true;
  el('overlay').classList.remove('is-paused');
  syncLayers();
}

function resumeGame() {
  mode='play';
  closeOverlay();
  focusBoard();
}

function pauseGame() {
  if(mode==='pause') {resumeGame();return;}
  if(mode!=='play') return;
  clearInput();
  dismissNotice();
  mode='pause';
  const hint=matchesChallenge()
    ? `Marca a superar · ${challengeCopies} ${challengeCopies===1?'copia':'copias'} y ${seconds(challengeTime)}. ${level.hint}` : level.hint;
  el('pause-context').textContent=el('room-number').textContent;
  el('pause-level').textContent=level.name;
  el('pause-time').textContent=seconds(tick);
  el('pause-copies').textContent=`${copies.length} / 3`;
  el('pause-fuse-stat').hidden=!level.fuses.length;
  el('pause-fuses').textContent=`${collected.size} / ${level.fuses.length}`;
  el('pause-hint').textContent=hint;
  el('result-card').hidden=true;
  el('pause-card').hidden=false;
  el('overlay').classList.add('is-paused');
  el('overlay').hidden=false;
  syncLayers();
  el('pause-resume').focus({preventScroll:true});
}

function saveCopy() {
  if (copies.length < 3) {
    copies.push({frames:trail});
    beep('copy');
    startAttempt();
    return;
  }
  mode = 'choose';
  const choices = copies.map((_, index) => [`Reemplazar ${index + 1}`, () => {
    copies[index] = {frames:trail};
    beep('copy');
    startAttempt();
  }]);
  overlay('Límite de copias','Elige una copia','Puedes reemplazar una de las tres copias o descartar este intento.',[
    ...choices,['Descartar intento',startAttempt],
  ]);
}

function offerCopy(tag,title,message) {
  mode='rewind';
  overlay(tag,title,message,[['Crear copia (R)',saveCopy],['Volver sin guardar',startAttempt],['Menú principal',showMenu]]);
}

function rewind(fell = false) {
  if (mode==='rewind') {saveCopy();return;}
  if (mode!=='play') return;
  if (fell) {
    beep('fall');
    offerCopy('Intento fallido','¡Al vacío!','Pulsa R para que una copia repita tus movimientos en el siguiente intento.');
  } else if(tick>=8) saveCopy();
  else notice('Muévete un poco y pulsa R para crear tu copia.');
}

const seconds = frame => `${(frame / 60).toFixed(1)} s`;
const snapshot = () => ({x:player.x,y:player.y,face:player.face,pose:player.pose});
const overlap = (a,b,slack=0) => a.x < b.x+PW-slack && a.x+PW > b.x+slack && a.y < b.y+PH-slack && a.y+PH > b.y+slack;
const ghostAt = (copy, frame) => {
  const index=Math.min(frame,copy.frames.length-1);
  const ghost=copy.frames[index];
  if(ghost.y>=H+PH) return null;
  if(ghost.pose===2) return ghost;
  const moving=frame===index&&index>0&&Math.abs(ghost.x-copy.frames[index-1].x)>.01;
  return {...ghost,pose:moving?1:0};
};
const ghostsAt = frame => copies.map(copy => ghostAt(copy, Math.max(0,frame)));
const activePlates = actors => level.plates.map(([x,y]) => actors.some(actor => actor && Math.abs(actor.x+PW/2-x)<27 && Math.abs(actor.y+PH-y)<2));
const pulsePhase = (frame,[,,period,,offset]) => (frame+offset)%period;
const pulseClosed = frame => level.pulse && pulsePhase(frame,level.pulse)<level.pulse[2]-level.pulse[3];

function moveHorizontal(oldX, oldY, velocity, solids, before, closed, pulse) {
  let left=0, right=W-PW;
  function floorLimit(x,y,w,h) {
    if(oldY+PH<=y+1||oldY>=y+h) return;
    if(oldX+PW<=x+2) right=Math.min(right,x-PW);
    else if(oldX>=x+w-2) left=Math.max(left,x+w);
  }
  for(const [x,y,w] of level.floors) floorLimit(x,y,w,H+PH-y);
  if(closed) floorLimit(level.gate[0],level.gate[1]-122,18,122);
  if(pulse) floorLimit(level.pulse[0],level.pulse[1]-122,18,122);

  let solidLeft=left, solidRight=right;
  solids.forEach((ghost,index)=>{
    if(!ghost||oldY+PH<=ghost.y+1||oldY>=ghost.y+PH) return;
    const old=before[index] ?? ghost;
    if(oldX+PW<=old.x+2) solidRight=Math.min(solidRight,ghost.x-PW);
    else if(oldX>=old.x+PW-2) solidLeft=Math.max(solidLeft,ghost.x+PW);
  });
  if(solidLeft<=solidRight) {left=solidLeft;right=solidRight;}
  // When two recordings converge on the same space, keep the real robot stable.
  else return Math.max(left,Math.min(right,oldX));
  return Math.max(left,Math.min(right,oldX+velocity));
}

function step() {
  if (mode === 'replay') {
    replay.frame++;
    if (replay.frame >= (replay.tracks?.at(-1) ?? trail).length-1) {
      if (replay.tracks) { startAttempt();return; }
      mode = 'win';
      finish();
    }
    return;
  }
  if (mode !== 'play') return;
  const direction = input.takeDirection();
  const jump = input.takeJump();
  if (!tick && !direction && !jump) return;
  const before = ghostsAt(tick);
  const ghosts = ghostsAt(++tick);
  ghosts.forEach((ghost,index) => {
    if (ghost && !overlap(player,ghost)) ignored.delete(index);
  });
  const solids = ghosts.map((ghost,index) => ignored.has(index) ? null : ghost);
  const closed = level.gate && !activePlates([player,...ghosts]).every(Boolean);
  const pulse = pulseClosed(tick);
  const oldX = player.x, oldY = player.y;
  const wasGrounded = player.ground;
  if (jump && player.ground) {
    beep('jump');
    player.vy = -10.8;
    player.ground = false;
  }
  if (direction) player.face = direction;
  const carry = solids.findIndex((ghost,index) => ghost && before[index] &&
    Math.abs(oldY+PH-before[index].y)<1 && oldX+PW>before[index].x+3 && oldX<before[index].x+PW-3);
  const carryX = carry === -1 ? 0 : solids[carry].x - before[carry].x;
  const carryY = carry === -1 || jump ? 0 : solids[carry].y - before[carry].y;
  player.vx = direction*4.9;
  player.x = moveHorizontal(oldX,oldY,player.vx+carryX,solids,before,closed,pulse);
  player.vy = Math.min(player.vy+.62,15);
  player.y += player.vy+carryY;
  player.ground = false;
  let landing = Infinity;
  for (const [x,y,w] of level.floors) {
    if (player.x+PW>x+2 && player.x<x+w-2 && oldY+PH<=y+2 && player.y+PH>=y && player.vy>=0) landing=Math.min(landing,y);
  }
  solids.forEach((ghost,index) => {
    if (!ghost || !before[index] || player.x+PW<=ghost.x+3 || player.x>=ghost.x+PW-3) return;
    if (oldY+PH<=before[index].y+2 && player.y+PH>=ghost.y && player.vy>=0) landing=Math.min(landing,ghost.y);
  });
  if (landing < Infinity) {
    player.y=landing-PH;
    player.vy=0;
    player.ground=true;
    if(!wasGrounded) burst(player.x+PW/2,landing,'#efb396',6);
  }
  player.pose = player.ground ? Number(Math.abs(player.x-oldX)>.01) : 2;
  trail.push(snapshot());
  level.fuses.forEach(([x,y],index)=>{
    if (!collected.has(index)&&Math.abs(player.x+PW/2-x)<21&&Math.abs(player.y+PH/2-y)<23) {
      fuseFrames[index]=tick;
      collected.add(index);showFuses();beep('fuse');burst(x,y,'#beffce',12);
    }
  });
  const atExit=Math.abs(player.x+PW/2-level.exit[0])<22 && Math.abs(player.y+PH-level.exit[1])<16;
  if(atExit&&!copies.length&&!warnedAboutCopy) {
    warnedAboutCopy=true;
    notice('La salida requiere una copia. Pulsa R para crearla.');
  }
  if (atExit && copies.length>0 && !closed && collected.size===level.fuses.length) {
    mode='win';
    replay={frame:0};
    beep('win');
    if(!weekly) {
      const record=previous[levelIndex];
      if (!record || copies.length<record.copies || (copies.length===record.copies && tick<record.tick)) {
        previous[levelIndex]={copies:copies.length,tick};
        storage.write('te-estorbas-campaign',JSON.stringify(previous));
      }
    }
    finish();
  } else if (player.y>H+PH) rewind(true);
  else if (tick>=LIMIT) offerCopy('Fin del intento','Se cerró el bucle','Pulsa R para guardar tu recorrido como copia.');
}

function finish() {
  const target = matchesChallenge();
  const won = target && (copies.length < challengeCopies || (copies.length === challengeCopies && tick < challengeTime));
  const title = won ? '¡Marca superada!' : weekly ? '¡Reto superado!' : levelIndex===levels.length-1 ? '¡Núcleo estabilizado!' : '¡Nivel superado!';
  const actions = [];
  if (!weekly&&levelIndex < levels.length-1) actions.push(['Siguiente nivel',() => loadRoom(levelIndex+1)]);
  actions.push(['Ver repetición',() => { replay.frame=0;mode='replay';closeOverlay(); }]);
  if (location.protocol !== 'file:') actions.push(['Copiar enlace del reto',share]);
  actions.push(['Volver a jugar',() => loadRoom(levelIndex,weekly)]);
  actions.push(['Menú principal',showMenu]);
  overlay('Salida alcanzada',title,`${copies.length} ${copies.length===1?'copia':'copias'} · ${seconds(tick)} del último intento`,actions);
}

function challengeParams() {
  const room = weekly ? {v:4,extra:level.id} : {v:3,sala:levelIndex+1};
  return new URLSearchParams({...room,copias:copies.length,tiempo:tick});
}

async function share() {
  const url = new URL(location.href);
  const challenge = challengeParams();
  const current = el('overlay-actions').querySelector('button:focus');
  const tracks = [...copies.map(copy=>copy.frames),trail];
  try {
    const packed=await encodeReplay(tracks);
    if(packed) challenge.set('repeticion',packed);
  } catch {}
  if(mode!=='win' || tracks.at(-1)!==trail) return;
  url.hash=challenge;
  try {
    await navigator.clipboard.writeText(url.href);
    el('overlay-body').textContent = 'Enlace del reto copiado.';
  } catch {
    const field = document.createElement('input');
    field.value=url.href;
    field.readOnly=true;
    field.setAttribute('aria-label','Enlace del reto');
    el('overlay-body').replaceChildren(field);
    if (current && !el('overlay').hidden) {field.focus();field.select();}
  }
}

function rect(x,y,w,h,color) {
  ctx.fillStyle=color;
  ctx.fillRect(Math.round(x),Math.round(y),w,h);
}

function burst(x,y,color,count) {
  if(!effects) return;
  for(let i=0;i<count;i++) particles.push({x,y,color,vx:(Math.random()-.5)*4,vy:-.5-Math.random()*2,life:12+Math.random()*12});
}

function advanceParticles() {
  for(const p of particles) {p.x+=p.vx;p.y+=p.vy;p.vy+=.14;p.life--;}
  for(let i=particles.length-1;i>=0;i--) if(particles[i].life<=0) particles.splice(i,1);
}

const scenery = document.createElement('canvas');
scenery.width=W;scenery.height=H;
const background = scenery.getContext('2d');
const gradient = background.createLinearGradient(0,0,0,H);
gradient.addColorStop(0,'#39283e');gradient.addColorStop(.76,'#734758');gradient.addColorStop(1,'#342538');
background.fillStyle=gradient;background.fillRect(0,0,W,H);
background.strokeStyle='#e6a18a15';
for(let x=24;x<W;x+=32) {background.beginPath();background.moveTo(x,0);background.lineTo(x,H);background.stroke();}
for(let y=20;y<H;y+=32) {background.beginPath();background.moveTo(0,y);background.lineTo(W,y);background.stroke();}
background.fillStyle='#cf888266';background.beginPath();background.arc(716,150,91,0,Math.PI*2);background.fill();
background.fillStyle='#513650';
for(let x=0;x<W;x+=40) {const h=25+(x*17)%66;background.fillRect(x,315-h,34,h+145);}
background.fillStyle='#a7748260';
for(let x=10;x<W;x+=40) {background.fillRect(x,301-(x*17)%51,13,3);}
background.fillStyle='#2b2033';background.fillRect(0,321,W,139);
background.fillStyle='#51384e';background.fillRect(0,321,W,3);
for(let x=10;x<W;x+=56) {background.fillStyle='#211b2c';background.fillRect(x,355,32,68);background.fillStyle='#785360';background.fillRect(x,355,32,2);}

function actorSprite(pose, ghost, frame) {
  if(pose===2) return ghost ? sprites['copy-jump'] : ready(sprites['jump-v2']) ? sprites['jump-v2'] : sprites.jump;
  if(pose===1) {
    const stride=Math.floor(frame/5)%2;
    if(ghost) return sprites[stride?'copy-run-b':'copy-run-a'];
    return sprites[stride?'idle':'run'];
  }
  return ghost?sprites.copy:sprites.idle;
}

function drawActor(actor, frame, ghost = false) {
  if (!actor) return;
  const sprite=actorSprite(actor.pose,ghost,frame);
  ctx.save();
  ctx.translate(Math.round(actor.x+PW/2),Math.round(actor.y+PH));
  ctx.scale(actor.face,1);
  ctx.imageSmoothingEnabled=false;
  if (ready(sprite)) {
    const h=45, w=h*sprite.naturalWidth/sprite.naturalHeight;
    ctx.drawImage(sprite,-Math.round(w/2),-h,w,h);
  } else {
    rect(-14,-34,28,27,ghost?'#a9f1c6':'#ff815f');
    rect(-10,-28,20,12,'#fff0db');
    rect(-4,-25,3,5,'#211b2c');rect(4,-25,3,5,'#211b2c');
    rect(-13,-7,10,7,'#211b2c');rect(3,-7,10,7,'#211b2c');
  }
  ctx.restore();
}

function render() {
  if (mode==='menu') return;
  const frame=mode==='replay'?replay.frame:tick;
  const tracks=mode==='replay'?replay.tracks:null;
  const actor=mode==='replay'?(tracks?.at(-1) ?? trail)[frame]:player;
  const ghosts=tracks ? tracks.slice(0,-1).map(frames=>ghostAt({frames},frame)) : ghostsAt(frame);
  const visibleFuses=tracks ? level.fuses.map(([x,y])=>!tracks.at(-1).slice(0,frame+1).some(body=>Math.abs(body.x+PW/2-x)<21&&Math.abs(body.y+PH/2-y)<23)) : fuseFrames.map(t=>t>frame);
  const plates=activePlates([actor,...ghosts]);
  const hasCopy=ghosts.length>0;
  const unlocked=hasCopy&&plates.every(Boolean)&&visibleFuses.every(visible=>!visible);
  ctx.drawImage(scenery,0,0);
  const backdrop=backdrops[weekly?level.art:chapters[Math.floor(levelIndex/5)].art];
  if(ready(backdrop)) {
    const scale=Math.max(W/backdrop.width,H/backdrop.height);
    const width=backdrop.width*scale, height=backdrop.height*scale;
    ctx.drawImage(backdrop,(W-width)/2,(H-height)/2,width,height);
    rect(0,0,W,H,'#16122031');
  }
  if(effects) {
    for(let i=0;i<24;i++) {
      const x=(i*137+frame*.21)%W;
      const y=(i*53+Math.sin(frame/70+i)*14+220)%H;
      rect(x,y,i%5===0?2:1,i%5===0?2:1,i%3?'#ffb57d35':'#adf0cc59');
    }
  }
  for (const [x,y,w] of level.floors) {
    rect(x,y,w,H-y,'#25212d');
    if(ready(art.catwalk)){
      const segments=Math.ceil(w/132);
      for(let i=0;i<segments;i++) ctx.drawImage(art.catwalk,x+w*i/segments,y,w/segments,38);
    } else {
      rect(x,y+2,w,7,'#d17a73');rect(x,y+9,w,5,'#725164');
    }
    rect(x,y,w,2,'#ecac86');
    if(H-y>64) {
      rect(x,y+39,w,3,'#4c3446');
      for(let offset=22;offset<w-12;offset+=58) {
        rect(x+offset,y+45,10,3,'#4c3446');
        rect(x+offset,y+49,15,2,'#191620');
      }
    }
  }
  const [sx,sy]=level.start;
  rect(sx-12,sy-4,56,4,'#e8a386');
  ctx.font='600 18px "Pixelify Sans", sans-serif';ctx.textAlign='center';ctx.fillStyle='#f0b49b';ctx.fillText('Inicio',sx+16,sy-56);
  for(const [x,y] of level.marks) {
    rect(x-23,y-4,46,4,'#a9f1c6');
    if(ready(art.marker))ctx.drawImage(art.marker,x-11,y-70,22,22);
    else {rect(x-2,y-61,4,9,'#a9f1c6');rect(x-6,y-54,12,3,'#a9f1c6');}
  }
  level.fuses.forEach(([x,y],index)=>{
    if(!visibleFuses[index]) return;
    const floatY=y+(effects?Math.sin(frame/13+index)*3:0);
    if(ready(art.fuse))ctx.drawImage(art.fuse,x-13,floatY-13,26,26);
    else rect(x-5,floatY-5,10,10,'#e5ffe9');
  });
  level.plates.forEach(([x,y],index) => {
    const color=plates[index]?'#a9f1c6':'#ffb46f';
    if(ready(art.switch))ctx.drawImage(art.switch,x-24,y-(plates[index]?8:14),48,plates[index]?8:14);
    rect(x-20,y-4,40,4,color);
    if(!weekly&&levelIndex===0&&!hasCopy) {
      rect(x-11,y-70,22,22,'#271e2a');
      ctx.fillStyle='#ffbb8d';
      ctx.fillText('R',x,y-54);
    }
  });
  if(level.gate){
    const [x,y]=level.gate;
    rect(x-9,y-128,36,10,'#1b1826');
    const open=plates.every(Boolean);
    rect(x-4,y-126,26,5,open?'#a9f1c6':'#ff815f');
    if(!open) {
      if(ready(art.gate))ctx.drawImage(art.gate,x,y-122,18,122);
      else for(let a=y-122;a<y;a+=14) rect(x,a,18,10,'#f77c67');
    }
  }
  if(level.pulse) {
    const [x,y,period,openFrames]=level.pulse;
    const phase=pulsePhase(frame,level.pulse);
    const closed=pulseClosed(frame);
    const signal=closed?'#ffad71':'#b1f3d2';
    rect(x-10,y-130,38,12,'#1d1928');
    rect(x-8,y-126,Math.max(2,34*(closed?phase/(period-openFrames):1-(phase-(period-openFrames))/openFrames)),3,signal);
    rect(x-3,y-3,24,3,signal);
    if(closed) {
      if(ready(art.gate))ctx.drawImage(art.gate,x,y-118,18,118);
      else for(let a=y-118;a<y;a+=12) rect(x,a,18,8,signal);
    }
  }
  const [ex,ey]=level.exit;
  const door=unlocked?'#a9f1c6':'#c69aab';
  if(ready(art.door)) {
    ctx.globalAlpha=unlocked?1:.62;
    ctx.drawImage(art.door,ex-29,ey-77,58,77);
    ctx.globalAlpha=1;
  } else {
    rect(ex-27,ey-74,54,74,'#201a2a');rect(ex-23,ey-70,46,64,door);rect(ex-19,ey-65,38,59,'#30273b');
    rect(ex-15,ey-61,30,52,unlocked?'#426760':'#583c50');rect(ex+7,ey-32,5,5,door);
  }
  ctx.fillStyle=door;ctx.fillText('Salida',ex,ey-84);
  ghosts.forEach((ghost,index)=>{
    drawActor(ghost,frame,true);
    if(!ghost) return;
    ctx.fillStyle='#b8f8d1';ctx.fillText(String(index+1),ghost.x+PW/2,ghost.y-13);
  });
  drawActor(actor,frame);
  if(effects) for(const p of particles) {
    ctx.globalAlpha=Math.min(1,p.life/12);
    rect(p.x,p.y,2,2,p.color);
    ctx.globalAlpha=1;
  }
  const time=seconds(frame);
  if(el('clock').textContent!==time) el('clock').textContent=time;
}

const keys={ArrowLeft:'left',KeyA:'left',ArrowRight:'right',KeyD:'right',Space:'jump',ArrowUp:'jump',KeyW:'jump'};
function onKeyDown(event) {
  if(event.altKey||event.ctrlKey||event.metaKey||event.isComposing||event.target?.matches?.('input, textarea, select, [contenteditable]')) return;
  const {code,repeat}=event;
  if(code==='Escape'&&!repeat) {
    if(!el('panel').hidden) closePanel();
    else if(mode==='replay') {
      if(replay.tracks) startAttempt();
      else {mode='win';finish();}
    } else if(mode==='play'||mode==='pause') pauseGame();
    return;
  }
  if(mode==='pause'&&el('panel').hidden&&code==='KeyL'&&!repeat) {loadRoom(levelIndex,weekly);return;}
  if(code==='KeyR'&&!repeat&&(mode==='play'||mode==='rewind')) {rewind();return;}
  if(mode!=='play') return;
  const action=keys[code];
  const nativeSpace=code==='Space'&&event.target?.closest?.('button:not([data-input="jump"])');
  if(action&&!nativeSpace) {
    event.preventDefault();
    if(!repeat) {unlockAudio();input.pressKey(code,action);}
  }
  if(code==='KeyL'&&!repeat) loadRoom(levelIndex,weekly);
}

window.addEventListener('keydown',onKeyDown);
window.addEventListener('keyup',event=>input.releaseKey(event.code));
window.addEventListener('blur',clearInput);
window.addEventListener('pagehide',clearInput);
document.addEventListener('visibilitychange',()=>{
  if(!document.hidden) return;
  clearInput();
  if(mode==='play'&&tick>0) pauseGame();
});
function releasePointer(event) {
  const type=input.pointerAction(event.pointerId);
  if(!type) return;
  input.releasePointer(event.pointerId);
  buttons.find(node=>node.dataset.input===type)?.classList.toggle('pressed',input.pointerHeld(type));
}

for(const event of ['pointerup','pointercancel','lostpointercapture']) window.addEventListener(event,releasePointer,true);
buttons.forEach(node=>{
  const type=node.dataset.input;
  node.addEventListener('pointerdown',event=>{
    if(mode!=='play'||event.button!==0) return;
    event.preventDefault();
    unlockAudio();
    try {node.setPointerCapture(event.pointerId);} catch {}
    input.pressPointer(event.pointerId,type);
    node.classList.add('pressed');
  });
  node.addEventListener('pointermove',event=>{
    if(event.pointerType!=='mouse'||!input.pointerAction(event.pointerId)) return;
    const {left,top,right,bottom}=node.getBoundingClientRect();
    if(!(event.buttons&1)||event.clientX<left||event.clientX>right||event.clientY<top||event.clientY>bottom) releasePointer(event);
  });
  node.addEventListener('click',event=>{
    if(event.detail!==0||mode!=='play') return;
    unlockAudio();
    if(type==='jump') input.tapJump();
    else input.tapMotion(type);
  });
});
el('rewind').addEventListener('click',()=>{rewind();if(mode==='play') focusBoard();});
el('pause').addEventListener('click',pauseGame);
el('pause-resume').addEventListener('click',resumeGame);
el('pause-restart').addEventListener('click',()=>loadRoom(levelIndex,weekly));
el('pause-options').addEventListener('click',()=>openPanel('options'));
el('pause-menu').addEventListener('click',()=>showMenu());
el('play').addEventListener('click',()=>beginRoom(nextRoom()));
el('weekly').addEventListener('click',()=>beginRoom(weeklyRoomAt(),true));
el('show-levels').addEventListener('click',()=>openPanel('levels'));
el('show-options').addEventListener('click',()=>openPanel('options'));
el('close-panel').addEventListener('click',closePanel);

function toggleLabel(id,enabled) {
  el(id).setAttribute('aria-pressed',String(enabled));
  el(id).textContent=enabled?'Activado':'Desactivado';
}
toggleLabel('sound',soundOn);
toggleLabel('effects',effects);
el('sound').addEventListener('click',()=>{
  soundOn=!soundOn;
  toggleLabel('sound',soundOn);
  storage.write('te-estorbas-muted',String(!soundOn));
  if(soundOn) unlockAudio();
});
el('effects').addEventListener('click',()=>{
  effects=!effects;
  if(!effects) particles.length=0;
  toggleLabel('effects',effects);
  storage.write('te-estorbas-effects',String(effects));
});

if ((challengeIsWeekly?weeklyLevels:levels)[challengeRoom]&&params.has('tiempo')) {
  loadRoom(challengeRoom,challengeIsWeekly);
  const changedRoom=!challengeIsWeekly&&[0,2,8,17].includes(challengeRoom);
  if(!hasChallenge) notice('Este nivel ahora requiere crear una copia con R.');
  if(hasChallenge) decodeReplay(changedRoom&&linkVersion!=='3'?null:params.get('repeticion'),challengeCopies,challengeTime).then(tracks=>{
    if (!matchesChallenge() || tick || mode!=='play') return;
    receivedReplay=tracks;
    mode='challenge';
    const actions=[['Jugar el reto',()=>beginRoom(challengeRoom,challengeIsWeekly)]];
    if(tracks) actions.push(['Ver la repetición',()=>{replay={frame:0,tracks:receivedReplay};mode='replay';closeOverlay();focusBoard();}]);
    actions.push(['Menú principal',showMenu]);
    overlay('Reto recibido','Supera esta marca',`${challengeCopies} ${challengeCopies===1?'copia':'copias'} · ${seconds(challengeTime)}`,actions);
  });
} else showMenu(false);
let last=0, elapsed=0;
function loop(now) {
  if(last) elapsed+=Math.min(now-last,100);
  last=now;
  while(elapsed>=1000/60){step();if(mode==='play'||mode==='replay') advanceParticles();elapsed-=1000/60;}
  render();
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
