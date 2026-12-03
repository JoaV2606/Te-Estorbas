let audio;
let soundOn = true;
try { soundOn = localStorage.getItem('te-estorbas-muted') !== 'true'; } catch {}

const tones = {
  jump:[[240,375,0,.10,'triangle']],
  copy:[[290,190,0,.13,'triangle'],[560,390,.07,.18,'sine']],
  fall:[[235,95,0,.24,'triangle']],
  fuse:[[620,810,0,.09,'sine'],[990,1150,.07,.1,'triangle']],
  win:[[390,392,0,.14,'triangle'],[520,523,.09,.15,'triangle'],[660,662,.18,.27,'triangle']],
};

function unlockAudio() {
  if (!soundOn) return;
  const API = window.AudioContext || window.webkitAudioContext;
  if (!API) return;
  audio ??= new API();
  if (audio.state === 'suspended') audio.resume().catch(()=>{});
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
