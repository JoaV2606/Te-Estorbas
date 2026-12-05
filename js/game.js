const W = 960, H = 460, PW = 32, PH = 37, LIMIT = 2400;
const RUN_SPEED = 4.9, GROUND_GAIN = 3.3, AIR_GAIN = 2.5;
const JUMP_SPEED = -10.8, GRAVITY = .62, TAP_JUMP_SPEED = -4.2;
const COYOTE_FRAMES = 5, BUFFER_FRAMES = 6, MIN_RISE_FRAMES = 5;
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
const backdrops = Object.fromEntries(['workshop','viaduct','turbines','substation','vault','core','greenhouse'].map(name=>[name,asset(`art/${name}.webp`)]));
const materials = {
  workshop:['#25212d','#ecac86','#4c3446'], viaduct:['#222b40','#b7d5ea','#384762'],
  turbines:['#232c31','#bcd4b3','#3c5359'], substation:['#32212d','#ffb56d','#634135'],
  vault:['#24263d','#cac4f0','#46466a'], core:['#172936','#81e6e4','#315364'],
  greenhouse:['#253137','#abdbad','#394b43'],
};
const ready = image => image.complete && image.naturalWidth;
const input = createInput();
const buttons = [...document.querySelectorAll('[data-input]')];
const params = new URLSearchParams(location.hash.slice(1));
const linkRoom = Number(params.get('sala')) - 1;
const linkVersion = params.get('v');
const challengeIsWeekly = ['4','5'].includes(linkVersion) && params.has('extra');
const challengeRoom = challengeIsWeekly
  ? weeklyLevels.findIndex(room=>room.id===params.get('extra'))
  : ['2','3','4','5'].includes(linkVersion) ? linkRoom : legacyRooms[linkRoom];
const challengeCopies = Number(params.get('copias'));
const challengeTime = Number(params.get('tiempo'));
const hasChallenge = Number.isInteger(challengeCopies) && challengeCopies >= 1 && challengeCopies <= 3 && Number.isInteger(challengeTime) && challengeTime > 0 && challengeTime <= LIMIT;
const linkedRoom = (challengeIsWeekly?weeklyLevels:levels)[challengeRoom];
const outdatedChallenge = linkedRoom?.revised && linkVersion!=='5';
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
const matchesChallenge = () => hasChallenge&&!outdatedChallenge&&weekly===challengeIsWeekly&&levelIndex===challengeRoom;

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
  if(player) player.jumpQueue=0;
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
  duckMusic=false;
  setMusicScene('menu');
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
  setMusicScene(weekly?level.art:chapter.art);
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
  player = {x:level.start[0],y:level.start[1]-PH,vx:0,vy:0,ground:true,face:1,pose:0,coyote:0,jumpQueue:0,rise:-1};
  trail = [snapshot()];
  tick = 0;
  collected = new Set();
  fuseFrames = level.fuses.map(()=>Infinity);
  ignored = new Set(copies.map((_, index) => index));
  mode = 'play';
  duckMusic=false;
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
  duckMusic=false;
  closeOverlay();
  focusBoard();
}

function pauseGame() {
  if(mode==='pause') {resumeGame();return;}
  if(mode!=='play') return;
  clearInput();
  dismissNotice();
  mode='pause';
  duckMusic=true;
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

function liftPosition(lift,frame) {
  const mix=(1-Math.cos((frame+(lift.offset??0))*2*Math.PI/lift.period))/2;
  return [lift.x+lift.dx*mix,lift.y+lift.dy*mix,lift.w];
}

const onSurface = (x,feet,[left,top,width]) => Math.abs(feet-top)<1 && x+PW>left+2 && x<left+width-2;
const touchesFuse = (actor,x,y) => Math.abs(actor.x+PW/2-x)<21 && Math.abs(actor.y+PH/2-y)<23;
const approach = (current,target,amount) => current+Math.max(-amount,Math.min(amount,target-current));

function applyMotionInput(direction,requestedJump,holdingJump) {
  player.jumpQueue = requestedJump ? BUFFER_FRAMES : Math.max(0,player.jumpQueue-1);
  player.coyote = player.ground ? COYOTE_FRAMES : Math.max(0,player.coyote-1);
  const launched = player.jumpQueue>0&&player.coyote>0;
  if(launched) {
    player.jumpQueue=0;
    player.coyote=0;
    player.rise=0;
    player.vy=JUMP_SPEED;
    player.ground=false;
    beep('jump');
  }
  if(player.rise>=0) {
    if(!holdingJump&&player.rise>=MIN_RISE_FRAMES) player.vy=Math.max(player.vy,TAP_JUMP_SPEED);
    player.rise=player.vy<0?player.rise+1:-1;
  }
  // Releasing a direction stops commanded motion, including in the air.
  if(!direction) player.vx=0;
  else player.vx=approach(player.vx,direction*RUN_SPEED,player.ground||launched?GROUND_GAIN:AIR_GAIN);
  return launched;
}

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
  const requestedJump = input.takeJump();
  if (!tick && !direction && !requestedJump) return;
  const before = ghostsAt(tick);
  const ghosts = ghostsAt(++tick);
  ghosts.forEach((ghost,index) => {
    if (ghost && !overlap(player,ghost)) ignored.delete(index);
  });
  const solids = ghosts.map((ghost,index) => ignored.has(index) ? null : ghost);
  const closed = level.gate && !activePlates([player,...ghosts]).every(Boolean);
  const pulse = pulseClosed(tick);
  const oldLifts = level.lifts.map(lift=>liftPosition(lift,tick-1));
  const lifts = level.lifts.map(lift=>liftPosition(lift,tick));
  const oldX = player.x, oldY = player.y;
  const wasGrounded = player.ground;
  const launched = applyMotionInput(direction,requestedJump,input.held('jump'));
  if (direction) player.face = direction;
  const carry = solids.findIndex((ghost,index) => ghost && before[index] &&
    Math.abs(oldY+PH-before[index].y)<1 && oldX+PW>before[index].x+3 && oldX<before[index].x+PW-3);
  const liftUnderfoot = wasGrounded ? oldLifts.findIndex(surface=>onSurface(oldX,oldY+PH,surface)) : -1;
  const carryX = carry!==-1 ? solids[carry].x-before[carry].x : liftUnderfoot!==-1 ? lifts[liftUnderfoot][0]-oldLifts[liftUnderfoot][0] : 0;
  const carryY = launched ? 0 : carry!==-1 ? solids[carry].y-before[carry].y : liftUnderfoot!==-1 ? lifts[liftUnderfoot][1]-oldLifts[liftUnderfoot][1] : 0;
  player.x = moveHorizontal(oldX,oldY,player.vx+carryX,solids,before,closed,pulse);
  if(direction&&direction*(player.x-oldX-carryX)<.05) player.vx=0;
  player.vy = Math.min(player.vy+GRAVITY,15);
  player.y += player.vy+carryY;
  player.ground = false;
  let landing = Infinity;
  for (const [x,y,w] of [...level.floors,...level.ledges]) {
    if (player.x+PW>x+2 && player.x<x+w-2 && oldY+PH<=y+2 && player.y+PH>=y && player.vy>=0) landing=Math.min(landing,y);
  }
  lifts.forEach(([x,y,w],i)=>{
    const oldTop=oldLifts[i][1];
    if(player.x+PW<=x+2 || player.x>=x+w-2 || oldY+PH>oldTop+2 || player.y+PH<y) return;
    if(player.y-oldY>=y-oldTop-.001) landing=Math.min(landing,y);
  });
  solids.forEach((ghost,index) => {
    if (!ghost || !before[index] || player.x+PW<=ghost.x+3 || player.x>=ghost.x+PW-3) return;
    if (oldY+PH<=before[index].y+2 && player.y+PH>=ghost.y && player.vy>=0) landing=Math.min(landing,ghost.y);
  });
  if (landing < Infinity) {
    if(!wasGrounded&&player.vy>5) beep('land');
    player.y=landing-PH;
    player.vy=0;
    player.ground=true;
    player.rise=-1;
    if(!wasGrounded) burst(player.x+PW/2,landing,'#efb396',6);
  }
  player.pose = player.ground ? Number(direction!==0&&Math.abs(player.x-oldX)>.01) : 2;
  trail.push(snapshot());
  level.fuses.forEach(([x,y],index)=>{
    if (!collected.has(index)&&touchesFuse(player,x,y)) {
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
      if (!record || (level.revised&&record.layout!==5) || copies.length<record.copies || (copies.length===record.copies && tick<record.tick)) {
        previous[levelIndex]={copies:copies.length,tick,layout:5};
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
  const room = weekly ? {v:5,extra:level.id} : {v:5,sala:levelIndex+1};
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

function drawSceneryParticles(theme,frame) {
  if(!effects) return;
  const rain=['viaduct','greenhouse'].includes(theme);
  const electrical=['core','vault'].includes(theme);
  for(let i=0;i<(rain?36:22);i++) {
    const x=(i*137+frame*(rain?1.35:.21))%W;
    const y=(i*53+(rain?frame*3.1:Math.sin(frame/70+i)*14)+220)%H;
    if(rain) {
      for(let j=0;j<3;j++) rect(x-j,y+j*3,1,3,i%4?'#a6c0ef23':'#d2defc58');
    } else {
      rect(x,y,i%5===0?2:1,i%5===0?2:1,electrical?'#a5ebf462':i%3?'#ffb57d35':'#adf0cc59');
    }
  }
}

function drawTrack(lift) {
  const x=lift.x+lift.w/2;
  for(let i=0;i<=16;i++) {
    const progress=i/16;
    rect(x+lift.dx*progress-2,lift.y+lift.dy*progress+7,4,4,i%2?'#827890':'#493a55');
  }
  rect(x-6,lift.y+5,12,8,'#89738a');
  rect(x+lift.dx-6,lift.y+lift.dy+5,12,8,'#89738a');
}

function drawCatwalk(x,y,w,height,color) {
  if(ready(art.catwalk)) {
    const segments=Math.ceil(w/132);
    for(let i=0;i<segments;i++) ctx.drawImage(art.catwalk,x+w*i/segments,y,w/segments,height);
  } else rect(x,y+2,w,height-2,'#6d4a5f');
  rect(x,y,w,2,color);
}

function drawBeam(x,y,open,signal,frame) {
  const top=y-122;
  const gap=Math.round(98*open);
  rect(x-9,top-8,36,10,'#211927');
  rect(x-4,top-6,26,4,signal);
  if(gap<98) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(x-2,top,22,122-gap);
    ctx.clip();
    if(ready(art.gate)) ctx.drawImage(art.gate,x,top,18,122);
    else for(let a=top;a<y;a+=14) rect(x,a,18,9,signal);
    if(effects) rect(x+7,top+(frame*2)%98,4,10,'#ffeea37c');
    ctx.restore();
  }
  rect(x-2,y-6,22,6,'#52334d');
  rect(x+3,y-4,12,2,signal);
}

function drawDoor(x,y,opening,unlocked,frame) {
  const signal=unlocked?'#a9f1c6':'#d8a9ba';
  if(ready(art.door)) ctx.drawImage(art.door,x-29,y-77,58,77);
  else {rect(x-27,y-76,54,76,'#65344b');rect(x-20,y-59,40,57,'#381e32');}
  if(opening>0) {
    const aperture=[x-15,y-60,30,57];
    ctx.save();
    ctx.beginPath();
    ctx.rect(...aperture);
    ctx.clip();
    rect(...aperture,'#182232');
    rect(x-11,y-57,22,53,'#22453e');
    rect(x-13,y-8,26,5,'#6cbaa0');
    if(effects) {
      for(let i=0;i<4;i++) rect(x-9+i*5,y-8-(frame+i*17)%48,2,3,'#b5ffe4a1');
    }
    if(ready(art.door)) {
      // Only the metal leaf slides. The casing stays anchored to the platform.
      const travel=Math.round(opening*58);
      ctx.drawImage(art.door,x-29,y-77-travel,58,77);
    } else rect(x-15,y-60,30,Math.floor(57*(1-opening)),'#65344b');
    ctx.restore();
  }
  rect(x-8,y-73,16,3,signal);
  ctx.fillStyle=signal;
  ctx.fillText('Salida',x,y-84);
}

function transition(frame,test) {
  if(!effects) return Number(test(frame));
  let total=0;
  for(let i=0;i<10;i++) total+=Number(test(Math.max(0,frame-i)));
  return total/10;
}

function render() {
  if (mode==='menu') return;
  const frame=mode==='replay'?replay.frame:tick;
  const tracks=mode==='replay'?replay.tracks:null;
  const actor=mode==='replay'?(tracks?.at(-1) ?? trail)[frame]:player;
  const ghosts=tracks ? tracks.slice(0,-1).map(frames=>ghostAt({frames},frame)) : ghostsAt(frame);
  const collectedAt=tracks?replay.fuseFrames:fuseFrames;
  const visibleFuses=collectedAt.map(time=>time>frame);
  const atFrame = time => tracks
    ? [tracks.at(-1)[time],...tracks.slice(0,-1).map(frames=>ghostAt({frames},time))]
    : [trail[time],...ghostsAt(time)];
  const plates=activePlates([actor,...ghosts]);
  const hasCopy=ghosts.length>0;
  const unlocked=hasCopy&&plates.every(Boolean)&&visibleFuses.every(visible=>!visible);
  const plateHistory=new Map([[frame,plates]]);
  function platesAt(time) {
    if(!plateHistory.has(time)) plateHistory.set(time,activePlates(atFrame(time)));
    return plateHistory.get(time);
  }
  ctx.drawImage(scenery,0,0);
  const theme=weekly?level.art:chapters[Math.floor(levelIndex/5)].art;
  const backdrop=backdrops[theme];
  const [steel,edge,rib]=materials[theme];
  if(ready(backdrop)) {
    const scale=Math.max(W/backdrop.width,H/backdrop.height);
    const width=backdrop.width*scale, height=backdrop.height*scale;
    ctx.drawImage(backdrop,(W-width)/2,(H-height)/2,width,height);
    rect(0,0,W,H,'#16122031');
  }
  drawSceneryParticles(theme,frame);
  level.lifts.forEach(drawTrack);
  for (const [x,y,w] of level.floors) {
    rect(x,y,w,H-y,steel);
    drawCatwalk(x,y,w,38,edge);
    if(H-y>64) {
      rect(x,y+39,w,3,rib);
      for(let offset=22;offset<w-12;offset+=58) {
        rect(x+offset,y+45,10,3,rib);
        rect(x+offset,y+49,15,2,'#191620');
      }
    }
  }
  for(const [x,y,w] of level.ledges) drawCatwalk(x,y,w,17,edge);
  for(const lift of level.lifts) {
    const [x,y,w]=liftPosition(lift,frame);
    drawCatwalk(x,y,w,20,'#b7e9f8');
    rect(x+5,y+6,6,3,'#94d9ea');
    rect(x+w-11,y+6,6,3,'#94d9ea');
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
    const angle=frame/13+index;
    const floatY=y+(effects?Math.sin(angle)*4:0);
    const width=effects?19+7*Math.abs(Math.cos(angle)):26;
    if(effects) rect(x-15,floatY-2,30,4,'#a3f4c43a');
    if(ready(art.fuse))ctx.drawImage(art.fuse,x-width/2,floatY-13,width,26);
    else rect(x-5,floatY-5,10,10,'#e5ffe9');
  });
  level.plates.forEach(([x,y],index) => {
    const color=plates[index]?'#a9f1c6':'#ffb46f';
    const height=Math.round(14-6*transition(frame,time=>platesAt(time)[index]));
    if(ready(art.switch))ctx.drawImage(art.switch,x-24,y-height,48,height);
    rect(x-20,y-4,40,4,color);
    if(!weekly&&levelIndex===0&&!hasCopy) {
      rect(x-11,y-70,22,22,'#271e2a');
      ctx.fillStyle='#ffbb8d';
      ctx.fillText('R',x,y-54);
    }
  });
  if(level.gate){
    const [x,y]=level.gate;
    const open=plates.every(Boolean);
    drawBeam(x,y,transition(frame,time=>platesAt(time).every(Boolean)),open?'#a9f1c6':'#ff815f',frame);
  }
  if(level.pulse) {
    const [x,y,period,openFrames]=level.pulse;
    const phase=pulsePhase(frame,level.pulse);
    const closed=pulseClosed(frame);
    const signal=closed?'#ffad71':'#b1f3d2';
    drawBeam(x,y,transition(frame,time=>!pulseClosed(time)),signal,frame);
    rect(x-10,y-130,38,12,'#1d1928');
    rect(x-8,y-126,Math.max(2,34*(closed?phase/(period-openFrames):1-(phase-(period-openFrames))/openFrames)),3,signal);
  }
  const [ex,ey]=level.exit;
  const opening=hasCopy?transition(frame,time=>platesAt(time).every(Boolean)&&collectedAt.every(fuseTick=>fuseTick<=time)):0;
  drawDoor(ex,ey,opening,unlocked,frame);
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
window.addEventListener('pagehide',()=>{clearInput();music?.pause();});
window.addEventListener('pageshow',syncMusic);
document.addEventListener('pointerdown',unlockAudio,{capture:true,once:true});
document.addEventListener('keydown',unlockAudio,{capture:true,once:true});
document.addEventListener('visibilitychange',()=>{
  syncMusic();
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
toggleLabel('music',musicOn);
toggleLabel('effects',effects);
function showMusicVolume() {
  const percent=Math.round(musicVolume*100);
  el('music-volume').value=percent;
  el('music-volume').disabled=!musicOn;
  el('music-value').textContent=`${percent}%`;
}
showMusicVolume();
el('music').addEventListener('click',()=>{
  musicOn=!musicOn;
  storage.write('te-estorbas-music',String(musicOn));
  toggleLabel('music',musicOn);
  showMusicVolume();
  if(musicOn) unlockAudio();
  else syncMusic();
});
el('music-volume').addEventListener('input',event=>{
  musicVolume=Number(event.target.value)/100;
  storage.write('te-estorbas-music-volume',String(musicVolume));
  showMusicVolume();
});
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

if (linkedRoom&&params.has('tiempo')) {
  loadRoom(challengeRoom,challengeIsWeekly);
  const changedRoom=!challengeIsWeekly&&[0,2,8,17].includes(challengeRoom);
  if(outdatedChallenge) notice('Esta sala tiene un recorrido nuevo. Se abrió la versión actual del nivel.');
  else if(!hasChallenge) notice('Este nivel ahora requiere crear una copia con R.');
  else decodeReplay(changedRoom&&!['3','5'].includes(linkVersion)?null:params.get('repeticion'),challengeCopies,challengeTime).then(tracks=>{
    if (!matchesChallenge() || tick || mode!=='play') return;
    receivedReplay=tracks;
    mode='challenge';
    const actions=[['Jugar el reto',()=>beginRoom(challengeRoom,challengeIsWeekly)]];
    if(tracks) actions.push(['Ver la repetición',()=>{
      const fuseFrames=level.fuses.map(([x,y])=>{
        const index=receivedReplay.at(-1).findIndex(actor=>touchesFuse(actor,x,y));
        return index<0?Infinity:index;
      });
      replay={frame:0,tracks:receivedReplay,fuseFrames};
      mode='replay';closeOverlay();focusBoard();
    }]);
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
  mixMusic();
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
