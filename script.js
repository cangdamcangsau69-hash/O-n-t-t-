// Full-screen Oẳn Tù Tì — audio, confetti, emoji, splash intro

// DOM
const splash = document.getElementById('splash');
const splashCount = document.getElementById('splash-count');
const skipBtn = document.getElementById('skipBtn');

const soundToggle = document.getElementById('soundToggle');
const fsToggle = document.getElementById('fsToggle');
const bgMusic = document.getElementById('bg-music');

const choices = document.querySelectorAll('.choice');
const userPickEl = document.getElementById('userPick');
const botPickEl = document.getElementById('botPick');
const resultEl = document.getElementById('result');
const playAgainBtn = document.getElementById('playAgain');

const confettiCanvas = document.getElementById('confetti-canvas');
const confettiCtx = confettiCanvas.getContext ? confettiCanvas.getContext('2d') : null;

// settings
const options = ['keo','bua','bao'];
let soundOn = false;
let confettiParticles = [];
let timeouts = [];

// ---- splash intro (3s, auto hide đảm bảo) ----
let splashSec = 3;
const splashInterval = setInterval(()=>{
  if (!splashCount) return;
  splashCount.textContent = splashSec;
  splashSec--;
  if(splashSec < 0){
    clearInterval(splashInterval);
    hideSplash();
  }
}, 1000);

skipBtn.addEventListener('click', hideSplash);

function hideSplash(){
  if (!splash) return;
  splash.style.transition = 'opacity .4s ease, transform .4s';
  splash.style.opacity = 0;
  splash.style.transform = 'scale(0.98)';
  // đảm bảo ẩn hoàn toàn và vô hiệu hóa pointer
  splash.style.pointerEvents = 'none';
  setTimeout(()=> {
    splash.remove();
    document.getElementById('game').style.display = 'block';
  }, 600);
}

// ---- Fullscreen toggle ----
fsToggle.addEventListener('click', async () => {
  if(!document.fullscreenElement){
    await document.documentElement.requestFullscreen().catch(()=>{});
    fsToggle.textContent = 'Thoát toàn màn hình';
  } else {
    await document.exitFullscreen().catch(()=>{});
    fsToggle.textContent = 'Toàn màn hình';
  }
});

// ---- WebAudio simple synth for effects ----
const AudioCtx = window.AudioContext || window.webkitAudioContext;
const audioCtx = AudioCtx ? new AudioCtx() : null;
function playTone(freq, type='sine', time=0.12, gain=0.12){
  if(!audioCtx) return;
  const o = audioCtx.createOscillator();
  const g = audioCtx.createGain();
  o.type = type; o.frequency.value = freq;
  g.gain.value = gain;
  o.connect(g); g.connect(audioCtx.destination);
  o.start(); o.stop(audioCtx.currentTime + time);
}
function playWin(){ playTone(880,'sine',0.06,0.08); setTimeout(()=>playTone(1100,'sine',0.06,0.06),80); setTimeout(()=>playTone(1320,'sine',0.08,0.05),160); }
function playLose(){ playTone(220,'sawtooth',0.18,0.12); setTimeout(()=>playTone(160,'sawtooth',0.12,0.07),140); }
function playDraw(){ playTone(440,'triangle',0.12,0.07); }

// ---- sound toggle (resume audio context on user gesture) ----
soundToggle.addEventListener('click', ()=>{
  if(audioCtx && audioCtx.state === 'suspended') audioCtx.resume();
  soundOn = !soundOn;
  if(soundOn){
    bgMusic.play().catch(()=>{});
    soundToggle.textContent = 'Tắt âm thanh';
  } else {
    bgMusic.pause();
    soundToggle.textContent = 'Bật âm thanh';
  }
});

// unlock audio on first interaction (help mobile)
document.body.addEventListener('click', ()=> {
  if(audioCtx && audioCtx.state === 'suspended') audioCtx.resume();
}, {once:true});

// ---- game logic ----
function decide(u,b){
  if(u===b) return 'draw';
  if((u==='keo' && b==='bao') || (u==='bua' && b==='keo') || (u==='bao' && b==='bua')) return 'win';
  return 'lose';
}
function emojiFor(k){ if(k==='keo') return '✌️'; if(k==='bua') return '✊'; if(k==='bao') return '🖐️'; return '—'; }

choices.forEach(btn => {
  btn.addEventListener('click', ()=>{
    if(audioCtx && audioCtx.state === 'suspended') audioCtx.resume();
    clearPending();
    const u = btn.dataset.choice;
    const b = options[Math.floor(Math.random()*options.length)];
    userPickEl.textContent = `${emojiFor(u)} ${u.toUpperCase()}`;
    botPickEl.textContent = `${emojiFor(b)} ${b.toUpperCase()}`;

    const outcome = decide(u,b);

    // small press feedback
    btn.animate([{transform:'translateY(0)'},{transform:'translateY(6px)'}],{duration:160,fill:'forwards'});

    if(outcome==='win'){
      resultEl.textContent = '🎉 Bạn thắng!';
      resultEl.style.color = '#1e7e34';
      if(soundOn) playWin();
      spawnConfetti(70);
      spawnEmojis(['🎉','😍','👏'], 22);
      flashCard('#e6ffe9');
    } else if(outcome==='lose'){
      resultEl.textContent = '😜 Máy thắng!';
      resultEl.style.color = '#c82333';
      if(soundOn) playLose();
      spawnConfetti(36);
      spawnEmojis(['😅','😵','💥'], 14);
      flashCard('#fff0f6');
    } else {
      resultEl.textContent = '🤝 Hòa!';
      resultEl.style.color = '#0d6efd';
      if(soundOn) playDraw();
      spawnConfetti(18);
      spawnEmojis(['🤝','🙂'], 10);
      flashCard('#fffaf0');
    }
  });
});

playAgainBtn.addEventListener('click', ()=>{
  clearPending();
  userPickEl.textContent = '—';
  botPickEl.textContent = '—';
  resultEl.textContent = 'Chờ lựa chọn...';
  resultEl.style.color = '';
});

// ---- helper clear timeouts ----
function clearPending(){
  timeouts.forEach(t => clearTimeout(t));
  timeouts = [];
}

// ---- confetti canvas ----
function resizeCanvas(){ confettiCanvas.width = window.innerWidth; confettiCanvas.height = window.innerHeight; }
window.addEventListener('resize', resizeCanvas);
resizeCanvas();

function spawnConfetti(n=30){
  if(!confettiCtx) return;
  for(let i=0;i<n;i++){
    confettiParticles.push({
      x: Math.random()*confettiCanvas.width,
      y: -10-Math.random()*200,
      r: 6+Math.random()*8,
      tilt: Math.random()*30,
      color: `hsl(${Math.random()*360},85%,60%)`,
      speed: 2 + Math.random()*5,
      rot: Math.random()*360
    });
  }
}
function confettiLoop(){
  if(!confettiCtx) return;
  confettiCtx.clearRect(0,0,confettiCanvas.width, confettiCanvas.height);
  for(let i=0;i<confettiParticles.length;i++){
    const p = confettiParticles[i];
    p.y += p.speed;
    p.x += Math.sin((p.y + p.rot)*0.02)*1.6;
    p.rot += 2;
    confettiCtx.fillStyle = p.color;
    confettiCtx.beginPath();
    confettiCtx.ellipse(p.x, p.y, p.r, p.r*0.6, p.rot*Math.PI/180, 0, Math.PI*2);
    confettiCtx.fill();
    if(p.y > confettiCanvas.height + 60){ confettiParticles.splice(i,1); i--; }
  }
  requestAnimationFrame(confettiLoop);
}
confettiLoop();

// ---- emoji floating ----
function spawnEmojis(list=['🎉'], count=10){
  for(let i=0;i<count;i++){
    const d = document.createElement('div');
    d.className = 'emoji';
    d.style.left = (20 + Math.random()*60) + '%';
    d.style.top = (50 + Math.random()*30) + '%';
    d.textContent = list[Math.floor(Math.random()*list.length)];
    document.body.appendChild(d);
    timeouts.push(setTimeout(()=> d.remove(), 1600 + Math.random()*700));
  }
}

// ---- flash card lights ----
function flashCard(color){
  const card = document.querySelector('.card');
  const prev = card.style.boxShadow;
  card.style.boxShadow = `0 0 50px ${color}`;
  timeouts.push(setTimeout(()=> card.style.boxShadow = prev || '0 18px 40px rgba(11,22,39,0.08)', 520));
}

// unlock audio context on first gesture
document.body.addEventListener('click', ()=> { if(audioCtx && audioCtx.state === 'suspended') audioCtx.resume(); }, {once:true});
