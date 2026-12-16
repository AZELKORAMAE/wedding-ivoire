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

// Keep every line laid out as a single text node, including joined Arabic letters.
// Only the ink changes. Reading order, selection and line wrapping stay intact.
function animateScroll() {
  if (reduce.matches || !('IntersectionObserver' in window)) return;
  root.classList.add('motion');
  const canWrite = CSS.highlights && window.Highlight && Intl.Segmenter;
  const unfinished = new Map();
  if (canWrite) {
    CSS.highlights.set('unwritten', new Highlight());
    CSS.highlights.set('nib', new Highlight());
  }

  function write(el) {
    if (!canWrite || reduce.matches) return;
    const node = el.firstChild;
    const segmenter = new Intl.Segmenter(el.lang || root.lang);
    const stops = [...segmenter.segment(node.data)].map(s => s.index);
    const duration = Math.min(2200, Math.max(620, stops.length * 40));
    const start = performance.now() + Number(el.dataset.delay || 0);
    const tail = new Range();
    const tip = new Range();
    tail.selectNodeContents(node);
    CSS.highlights.get('unwritten').add(tail);
    let frame;
    function finish() {
      cancelAnimationFrame(frame);
      CSS.highlights.get('unwritten').delete(tail);
      CSS.highlights.get('nib').delete(tip);
      unfinished.delete(el);
    }
    unfinished.set(el, finish);
    function advance(time) {
      const count = Math.floor((time - start) / duration * stops.length);
      if (count >= stops.length || !node.isConnected || reduce.matches) return finish();
      if (count > 0) {
        tail.setStart(node, stops[count]);
        tip.setStart(node, stops[count-1]);
        tip.setEnd(node, stops[count]);
        CSS.highlights.get('nib').add(tip);
      }
      frame = requestAnimationFrame(advance);
    }
    frame = requestAnimationFrame(advance);
  }
  const observer = new IntersectionObserver(entries => {
    for (const {target,isIntersecting} of entries) {
      if (!isIntersecting) continue;
      observer.unobserve(target);
      target.classList.add('visible');
      if (target.matches('[data-write]')) write(target);
    }
  }, {rootMargin:'0px 0px -7% 0px'});
  all('.reveal, [data-write], .timer, .day .rings, .star, .letter').forEach(el => observer.observe(el));
  function finishAll() {
    for (const finish of unfinished.values()) finish();
  }
  reduce.addEventListener('change', finishAll);
  $('#languages').addEventListener('click', finishAll, true);
}
animateScroll();
// Midnight in London falls at 23:00 UTC on the previous day in July.
const wedding = Date.parse('2027-07-27T00:00:00+01:00');
function countdown() {
  const total = Math.max(0, Math.floor((wedding - Date.now()) / 1000));
  const values = [Math.floor(total/86400), Math.floor(total/3600)%24, Math.floor(total/60)%60, total%60];
  all('.timer b').forEach((field,i) => {
    const value = String(values[i]).padStart(2, '0');
    if (field.textContent === value) return;
    field.textContent = value;
    if (!reduce.matches && field.closest('.timer.visible') && field.getBoundingClientRect().bottom > 0) {
      field.animate([{opacity:.35,transform:'translateY(-.13em)'},{opacity:1,transform:'none'}], {duration:370,easing:'ease-out'});
    }
  });
  if (total === 0) {
    $('.timer').hidden = true;
    $('.countdown').textContent = english ? 'Our wedding' : 'Notre mariage';
  }
}
countdown();
setInterval(countdown, 1000);

const form = $('#guest-form');
const result = $('#result');
const statusLine = $('#status');
const manual = $('#manual');
const fields = [...form.querySelectorAll('input')];
// The optional private invitation link can address a manual reply to the couple.
// Verify the contact before using it. The link never controls the server recipient.
let contact = '';
const candidate = new URLSearchParams(location.hash.slice(1)).get('wa');
if (/^\d{7,15}$/.test(candidate) && window.crypto?.subtle) {
  crypto.subtle.digest('SHA-256',new TextEncoder().encode(candidate)).then(bytes => {
    const hash = Array.from(new Uint8Array(bytes), n => n.toString(16).padStart(2,'0')).join('');
    if (hash === '3a5ac2363523b95660e42f12fdeea1fdda6526c75a8b83d1da8bee7b9b1012e5') contact = candidate;
  });
}
const messages = {
  direct: ['Il reste à envoyer le message prérempli aux mariés sur WhatsApp pour confirmer.', 'Send the prefilled WhatsApp message to the couple to confirm.'],
  invalid: ['Indiquez votre prénom et votre nom.', 'Please enter your first and last name.'],
  sending: ['Envoi en cours…', 'Sending…'],
  sent: ['Votre confirmation a été transmise à WhatsApp.', 'Your confirmation was submitted to WhatsApp.'],
  manual: ['L’envoi automatique est indisponible. Sélectionnez les mariés dans WhatsApp et envoyez le message pour confirmer.', 'Automatic sending is unavailable. Select the couple in WhatsApp and send the message to confirm.'],
  unknown: ['Envoi non vérifié. Vérifiez auprès des mariés avant de réessayer.', 'We could not verify the response. Check with the couple before trying again.'],
  wait: ['Veuillez patienter avant de réessayer.', 'Please wait before trying again.']
};
let state = '';
function showStatus(next) {
  state = next;
  const label = state === 'manual' && contact ? 'direct' : state;
  statusLine.textContent = messages[label]?.[english ? 1 : 0] || '';
  $('#confirm').hidden = state === 'manual';
  manual.hidden = !['manual','unknown'].includes(state);
  form.querySelector(".note").hidden = !manual.hidden;
  if (!manual.hidden) {
    const who = fields.map(field => field.value.trim()).join(' ');
    const answer = english ? 'I’m happy to accept your wedding invitation!' :
      'J’ai bien reçu votre invitation et je confirme ma présence au mariage !';
    manual.href = 'https://wa.me/' + contact + '?text=' + encodeURIComponent('AZ-ELKORAMAE & WISSAL,\n' + answer + '\n' + who);
  } else manual.removeAttribute('href');
}
function centerReply(target) {
  const box = $('#rsvp .reveal');
  const space = window.visualViewport?.height || innerHeight;
  (space > box.offsetHeight + 120 ? box : target).scrollIntoView({block:'center'});
}
$('#received').onclick = () => {
  $('#received').setAttribute('aria-expanded','true');
  $('#receipt').hidden = true;
  form.hidden = false;
  fields[0].focus({preventScroll:true});
  centerReply(form);
};
form.oninput = () => showStatus('');
form.onsubmit = async e => {
  e.preventDefault();
  if (['sending','sent','manual'].includes(state)) return;
  const invalid = fields.find(field => !/^[\p{L}][\p{L}\p{M} .’'ʼ‐‑-]*$/u.test(field.value.trim()));
  if (invalid) {
    showStatus('invalid');
    invalid.focus();
    return;
  }
  const [firstName,lastName] = fields.map(field => field.value.trim());
  showStatus('sending');
  form.setAttribute('aria-busy','true');
  $('#confirm').disabled = true;
  fields.forEach(field => field.readOnly = true);
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 14000);
  try {
    const response = await fetch('/api/rsvp', {
      method:'POST', headers:{'Content-Type':'application/json'},
      body: JSON.stringify({firstName,lastName}), signal:controller.signal
    });
    const data = await response.json().catch(() => ({}));
    if (response.ok && data.accepted === true) {
      form.hidden = true;
      $('#guest').textContent = firstName;
      result.hidden = false;
      result.focus({preventScroll:true});
      showStatus('sent');
    } else if (response.status === 429) showStatus('wait');
    else if (response.status === 400) showStatus('invalid');
    else showStatus(response.status === 504 ? 'unknown' : 'manual');
  } catch {
    showStatus('unknown');
  } finally {
    clearTimeout(timeout);
    form.removeAttribute('aria-busy');
    $('#confirm').disabled = false;
    fields.forEach(field => field.readOnly = false);
    centerReply(state === 'sent' ? result : statusLine);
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
  showStatus(state);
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
