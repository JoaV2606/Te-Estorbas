let audio;
let soundOn = true;
let musicOn = true;
let musicVolume = .6;
let music;
let musicScene = 'menu';
let loadedMusic;
let duckMusic = false;
try { soundOn = localStorage.getItem('te-estorbas-muted') !== 'true'; } catch {}
try {
  musicOn = localStorage.getItem('te-estorbas-music') !== 'false';
  const saved = localStorage.getItem('te-estorbas-music-volume');
  if (saved!==null && Number.isFinite(Number(saved))) musicVolume=Math.min(1,Math.max(0,Number(saved)));
} catch {}

const tones = {
  jump:[[240,375,0,.10,'triangle']],
  land:[[135,58,0,.09,'sine']],
  copy:[[290,190,0,.13,'triangle'],[560,390,.07,.18,'sine']],
  fall:[[235,95,0,.24,'triangle']],
  fuse:[[620,810,0,.09,'sine'],[990,1150,.07,.1,'triangle']],
  win:[[390,392,0,.14,'triangle'],[520,523,.09,.15,'triangle'],[660,662,.18,.27,'triangle']],
};

function unlockAudio() {
  const API = window.AudioContext || window.webkitAudioContext;
  if (soundOn && API) {
    try {
      audio ??= new API();
      if (audio.state === 'suspended') audio.resume().catch(()=>{});
    } catch {}
  }
  if(musicOn) {
    if(!music) {
      const player=document.getElementById('ambience');
      if(typeof player?.play!=='function') return;
      music=player;
      music.volume=0;
    }
    syncMusic();
  }
}

function setMusicScene(scene) {
  musicScene=scene;
  syncMusic();
}

function syncMusic() {
  if(!music) return;
  if(!musicOn||document.hidden) {music.pause();return;}
  if(loadedMusic!==musicScene) {
    music.pause();
    const path=`music/${musicScene}.mp3`;
    music.src=globalThis.embeddedAssets?.[path] ?? `assets/${path}`;
    music.volume=0;
    loadedMusic=musicScene;
  }
  if(music.paused) music.play().catch(()=>{});
}

function mixMusic() {
  if(!music||music.paused) return;
  const target=musicVolume*(duckMusic ? .19 : .54);
  const distance=target-music.volume;
  if(Math.abs(distance)>.0005) music.volume+=distance*.105;
  else if(distance!==0) music.volume=target;
}

function beep(key) {
  if (!soundOn || audio?.state !== 'running') return;
  for (const [start,end,offset,duration,type] of tones[key]) {
    const now=audio.currentTime+offset;
    const oscillator=audio.createOscillator();
    const volume=audio.createGain();
    oscillator.type=type;
    oscillator.frequency.setValueAtTime(start,now);
    oscillator.frequency.exponentialRampToValueAtTime(end,now+duration);
    volume.gain.setValueAtTime(.001,now);
    volume.gain.exponentialRampToValueAtTime(.12,now+.018);
    volume.gain.exponentialRampToValueAtTime(.001,now+duration);
    oscillator.connect(volume).connect(audio.destination);
    oscillator.start(now);
    oscillator.stop(now+duration);
  }
}
