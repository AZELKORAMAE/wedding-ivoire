const $ = selector => document.querySelector(selector);
const all = selector => document.querySelectorAll(selector);
const root = document.documentElement;
const cover = $('#cover');
const music = $('#music');
const sound = $('#sound');
const main = $('main');
const reduce = matchMedia('(prefers-reduced-motion: reduce)');
let english = false;
let silent = false;

main.inert = true;
history.scrollRestoration = 'manual';
window.scrollTo({top: 0, behavior: 'instant'});

function soundState() {
  const playing = !music.paused;
  sound.setAttribute('aria-pressed', playing);
  sound.setAttribute('aria-label', english ? 'Music' : 'Musique');
  sound.title = playing ? (english ? 'Pause music' : 'Couper la musique') :
    (english ? 'Play music' : 'Lancer la musique');
}
async function play() {
  try {
    await music.play();
  } catch {
    soundState();
    sound.title = english ? 'Try playing again' : 'Relancer la musique';
  }
}
music.addEventListener('play', soundState);
music.addEventListener('pause', soundState);
sound.onclick = () => {
  silent = !music.paused;
  if (silent) music.pause();
  else play();
};
soundState();

function enter() {
  cover.hidden = true;
  root.classList.remove('closed', 'opening');
  main.inert = false;
  $('#welcome').focus({preventScroll:true});
}
$('#open').onclick = () => {
  if (root.classList.contains('opening')) return;
  if (!silent && music.paused) play();
  if (reduce.matches) return enter();
  root.classList.add('opening');
  cover.inert = true;
  setTimeout(enter, 3650);
};
$('#replay').onclick = () => {
  window.scrollTo({top:0, behavior:'instant'});
  root.classList.add('closed');
  main.inert = true;
  cover.hidden = false;
  cover.inert = false;
  $('#open').focus({preventScroll:true});
};

if (!reduce.matches && 'IntersectionObserver' in window) {
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.add('visible');
      observer.unobserve(entry.target);
    }
  }, {threshold:.08});
  root.classList.add('motion');
  all('.reveal').forEach(el => observer.observe(el));
}

// Midnight in London falls at 23:00 UTC on the previous day in July.
const wedding = Date.parse('2027-07-27T00:00:00+01:00');
function countdown() {
  const total = Math.max(0, Math.floor((wedding - Date.now()) / 1000));
  const values = [Math.floor(total/86400), Math.floor(total/3600)%24, Math.floor(total/60)%60, total%60];
  all('.timer b').forEach((field,i) => {
    const value = String(values[i]).padStart(2, '0');
    if (field.textContent !== value) field.textContent = value;
  });
  if (total === 0) {
    $('.timer').hidden = true;
    $('.countdown').textContent = english ? 'Our wedding' : 'Notre mariage';
  }
}
countdown();
setInterval(countdown, 1000);

const form = $('form');
const result = $('#result');
const message = $('textarea');
const statusLine = $('[role=status]');
const share = $('#share');
const attending = () => form.elements.attending.value === 'yes';
share.hidden = !navigator.share;
function reply() {
  const guest = $('#guest').value.trim();
  const party = $('#party').value.trim();
  const answer = attending() ?
    (english ? 'I would love to celebrate with you!' : 'Je serai là avec joie !') :
    (english ? 'Sadly, I won’t be able to join you.' : 'Je ne pourrai malheureusement pas être là.');
  const guests = attending() && party ? (english ? ' Guests: ' : ' Avec moi : ') + party + '.' : '';
  const thanks = english ? 'Thank you for inviting me to your wedding on 27 July 2027.' :
    'Merci pour votre invitation au mariage du 27 juillet 2027.';
  message.value = 'AZ-ELKORAMAE & WISSAL,\n' + thanks + ' ' + answer + guests + '\n' + guest;
}
form.onchange = () => all('.party').forEach(e => e.hidden = !attending());
form.onsubmit = e => {
  e.preventDefault();
  reply();
  form.hidden = true;
  result.hidden = false;
  message.focus();
};
$('#edit').onclick = () => {
  result.hidden = true;
  form.hidden = false;
  statusLine.textContent = english ? statusLine.dataset.en : statusLine.dataset.fr;
  $('#guest').focus();
};
$('#copy').onclick = async () => {
  try {
    await navigator.clipboard.writeText(message.value);
    statusLine.textContent = english ? 'Copied. Paste your reply into a message to the couple.' :
      'Réponse copiée. Collez-la dans un message aux mariés.';
  } catch {
    message.focus();
    message.select();
    statusLine.textContent = english ? 'Copy the selected message.' : 'Copiez le message sélectionné.';
  }
};
share.onclick = async () => {
  try {
    await navigator.share({text:message.value});
  } catch (err) {
    if (err.name !== 'AbortError') statusLine.textContent = english ?
      'Sharing is unavailable. Copy your message instead.' : 'Partage indisponible. Vous pouvez copier votre message.';
  }
};
all('[data-en]').forEach(el => el.dataset.fr = el.textContent);
all('#languages button').forEach(button => button.onclick = () => {
  root.lang = button.lang;
  english = root.lang === 'en';
  document.title = 'AZ-ELKORAMAE & WISSAL · ' + (english ? '27 July 2027' : '27 juillet 2027');
  all('#languages button').forEach(el => el.setAttribute('aria-pressed', el === button));
  all('[data-en]').forEach(el => el.textContent = el.dataset[root.lang]);
  $('.next').setAttribute('aria-label', english ? 'Continue' : 'Suite');
  if (!result.hidden) reply();
  soundState();
  countdown();
});

// Falling petals turn in a gentle crosswind. Ripples catch the light near the swans.
const canvas = $('#air');
const ctx = canvas.getContext('2d');
let w, h, last = 0, frame;
const petals = Array.from({length:32}, () => ({
  x:Math.random(), y:Math.random(), phase:Math.random()*6.28, depth:.25+.75*Math.random()
}));
const sparks = Array.from({length:70}, () => ({
  x:Math.random(), y:Math.random(), phase:Math.random()*6.28
}));
function fit() {
  const dpr = Math.min(devicePixelRatio, 2);
  w = innerWidth;
  h = innerHeight;
  canvas.width = w*dpr;
  canvas.height = h*dpr;
  ctx.setTransform(dpr,0,0,dpr,0,0);
}
function draw(ms) {
  frame = requestAnimationFrame(draw);
  if (ms-last < 30) return;
  const dt = Math.min((ms-last)*.001, .06);
  last = ms;
  const t = ms*.001;
  const opening = root.classList.contains('opening');
  const closed = !cover.hidden && !opening;
  ctx.clearRect(0,0,w,h);
  if (closed) {
    const line = w/h < .75 ? .683 : .742;
    for (const s of sparks) {
      const opacity = Math.max(0,Math.sin(s.phase+t*1.8))**6;
      if (opacity < .03) continue;
      const x = w*(.16+.68*s.x)+Math.cos(t+s.phase)*5;
      const y = h*(line+.15*s.y);
      ctx.fillStyle = 'rgba(255,251,221,'+opacity+')';
      ctx.beginPath();
      ctx.ellipse(x,y,opacity*5,opacity*.85,0,0,Math.PI*2);
      ctx.fill();
      if (s.phase>4.4) ctx.fillRect(x-.6,y-opacity*4,1.2,opacity*8);
    }
  }
  for (const [i,p] of petals.entries()) {
    const z = p.depth;
    const angle = t*(.58+z)+p.phase;
    const r = (w<620 ? 7 : 10)*z;
    p.y = (p.y+dt*(16+29*z)*(opening ? 2.4 : 1)/(h+40))%1;
    p.x = (p.x+dt*(8+12*Math.sin(t*.7+p.phase))/(w+100)+1)%1;
    if (i >= (opening ? 32 : closed ? (w<620 ? 13 : 24) : 8)) continue;
    ctx.save();
    ctx.translate(p.x*(w+100)-50+28*Math.cos(angle), p.y*(h+40)-20);
    ctx.rotate(angle+.4*Math.cos(t));
    ctx.scale(r,r*(.18+.69*Math.abs(Math.cos(angle*1.3))));
    ctx.globalAlpha = (closed || opening ? .93 : .42)*z;
    const gradient = ctx.createLinearGradient(-1,-1,1,.8);
    gradient.addColorStop(0,i%3 ? '#fff' : '#ffebdf');
    gradient.addColorStop(.56,'#fffaf1');
    gradient.addColorStop(1,i%2 ? '#e9ad9d' : '#e2be83');
    ctx.fillStyle=gradient;
    ctx.beginPath();
    ctx.moveTo(-1,.18);
    ctx.bezierCurveTo(-.45,-1.15,.79,-.98,1,-.22);
    ctx.bezierCurveTo(.8,.54,.14,.9,-1,.18);
    ctx.fill();
    ctx.restore();
  }
}
function animate() {
  cancelAnimationFrame(frame);
  if (!reduce.matches && !document.hidden && (!cover.hidden || scrollY < innerHeight)) {
    frame = requestAnimationFrame(draw);
  } else ctx.clearRect(0,0,w,h);
}
fit();
animate();
window.addEventListener('resize',fit);
document.addEventListener('visibilitychange',animate);
reduce.addEventListener('change',animate);
window.addEventListener('scroll',animate,{passive:true});
