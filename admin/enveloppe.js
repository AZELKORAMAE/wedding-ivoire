const guest = document.querySelector('#guest');
const surname = document.querySelector('#surname');
const paper = document.querySelector('canvas');
const ctx = paper.getContext('2d');
const download = document.querySelector('#download');
const share = document.querySelector('#share');
const help = document.querySelector('#help');
const caption = document.querySelector('#caption');
const background = new Image();
const site = 'https://wedding-ivoire.vercel.app/';
function invitation() {
  const clean = input => input.value.trim().replace(/\s+/g, ' ');
  let first = clean(guest);
  let last = clean(surname);
  // Preserve the previous workflow of pasting a full name into one field.
  if (first.includes(' ') && !last) {
    const space = first.indexOf(' ');
    last = first.slice(space + 1);
    first = first.slice(0, space);
  }
  const english = document.querySelector('[value=en]').checked;
  const url = new URL(site);
  if (english) url.searchParams.set('lang', 'en');
  // The fragment stays in the browser and is not part of the HTTP request.
  const params = new URLSearchParams();
  if (first) params.set('firstName', first);
  if (last) params.set('lastName', last);
  url.hash = params.toString();
  return {recipient: [first, last].filter(Boolean).join(' '), english, url: url.href};
}
const manual = help.textContent;
let ready = false;
let file;
let revision = 0;

function drawEnvelope(recipient, english) {
  const center = paper.width / 2;
  const navy = '#203c55';
  const gold = '#95672e';
  ctx.drawImage(background, 0, 0, paper.width, paper.height);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  function line(text, y, face, size, color, spacing = 0, max = 860) {
    ctx.fillStyle = color;
    ctx.letterSpacing = spacing + 'px';
    ctx.font = size + 'px ' + face;
    const width = ctx.measureText(text).width;
    if (width > max) ctx.font = Math.floor(size * max / width) + 'px ' + face;
    ctx.fillText(text, center, y, max);
  }

  line(english ? 'WEDDING INVITATION' : 'INVITATION AU MARIAGE', 614, 'Jost', 27, gold, 7);
  line('AZ-ELKORAMAE & WISSAL', 732, 'Cormorant', 78, navy, 1, 968);
  line(english ? '27 JULY 2027   ·   LONDON' : '27 JUILLET 2027   ·   LONDRES', 832, 'Jost', 28, navy, 5);
  const greeting = english ? 'With all our love' : 'Avec tout notre amour';
  const arabic = /[\u0600-\u06ff]/.test(recipient);
  ctx.direction = arabic ? 'rtl' : 'ltr';
  line(recipient || greeting, 963, arabic ? 'serif' : 'Script', arabic ? 63 : 84, gold, 0, 878);
  ctx.direction = 'ltr';

  ctx.fillStyle = navy;
  ctx.beginPath();
  ctx.roundRect(center - 293, 1066, 586, 110, 55);
  ctx.fill();
  ctx.strokeStyle = '#dfc493';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(center - 285, 1074, 570, 94, 47);
  ctx.stroke();
  line(english ? 'OPEN INVITATION' : 'OUVRIR L’INVITATION', 1122, 'Jost', 29, '#fffaf1', 4, 530);
  line('wedding-ivoire.vercel.app', 1242, 'Jost', 26, navy, 1.4);
}

// A one-page PDF. The JPEG captures the same typography as the preview,
// including Arabic names. One standard URI annotation covers the whole page.
function makePdf(jpeg, url) {
  const chunks = [];
  const offsets = [0];
  const encoder = new TextEncoder();
  let length = 0;
  function append(data) {
    const bytes = typeof data === 'string' ? encoder.encode(data) : data;
    length += bytes.byteLength;
    chunks.push(bytes);
  }
  function object(number, body, stream) {
    offsets[number] = length;
    append(number + ' 0 obj\n<< ' + body);
    if (stream) {
      append(' /Length ' + stream.byteLength + ' >>\nstream\n');
      append(stream);
      append('\nendstream');
    } else {
      append(' >>');
    }
    append('\nendobj\n');
  }
  append('%PDF-1.4\n%âãÏÓ\n');
  object(1, '/Type /Catalog /Pages 2 0 R');
  object(2, '/Type /Pages /Kids [3 0 R] /Count 1');
  object(3, '/Type /Page /Parent 2 0 R /MediaBox [0 0 561 701] /Resources << /XObject << /Envelope 4 0 R >> >> /Contents 5 0 R /Annots [6 0 R]');
  object(4, '/Type /XObject /Subtype /Image /Width 1122 /Height 1402 /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode', jpeg);
  object(5, '', encoder.encode('q 561 0 0 701 0 0 cm /Envelope Do Q'));
  object(6, '/Type /Annot /Subtype /Link /Rect [0 0 561 701] /Border [0 0 0] /Contents (AZ-ELKORAMAE & WISSAL - 27 July 2027) /A << /S /URI /URI (' + url + ') >>');
  const start = length;
  append('xref\n0 7\n0000000000 65535 f \n');
  for (const offset of offsets.slice(1)) append(String(offset).padStart(10, '0') + ' 00000 n \n');
  append('trailer\n<< /Size 7 /Root 1 0 R >>\nstartxref\n' + start + '\n%%EOF\n');
  return chunks;
}

async function prepare() {
  if (!ready) return;
  const version = ++revision;
  file = null;
  download.disabled = share.disabled = true;
  caption.textContent = 'Préparation de l’enveloppe…';
  const {recipient, english, url} = invitation();
  try {
    drawEnvelope(recipient, english);
    const blob = await new Promise(resolve => paper.toBlob(resolve, 'image/jpeg', .91));
    const bytes = await blob.arrayBuffer();
    if (version !== revision) return;
    const name = recipient.replace(/[^\p{L}\p{M}\d]+/gu,'-').replace(/^-|-$/g,'');
    file = new File(makePdf(bytes, url), 'Invitation' + (name ? '-' + name : '-Ivoire') + '.pdf', {type:'application/pdf'});
    download.disabled = false;
    caption.textContent = 'PDF cliquable · 1 page · ' + Math.ceil(file.size / 1024) + ' Ko';
    share.hidden = !(navigator.share && navigator.canShare?.({files:[file]}));
    share.disabled = false;
    help.textContent = share.hidden ? manual : 'Touchez « Partager le PDF », puis choisissez WhatsApp.';
  } catch {
    if (version === revision) caption.textContent = 'Création impossible. Rechargez la page pour réessayer.';
  }
}

document.querySelector('.recipient').addEventListener('input', prepare);
document.querySelector('fieldset').addEventListener('change', prepare);
download.onclick = () => {
  if (!file) return;
  const a = document.createElement('a');
  a.href = URL.createObjectURL(file);
  a.download = file.name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 60000);
  help.textContent = manual;
};
share.onclick = async () => {
  if (!file) return;
  try {
    await navigator.share({files:[file]});
  } catch (error) {
    if (error.name !== 'AbortError') help.textContent = 'Téléchargez le PDF puis joignez-le à votre conversation WhatsApp.';
  }
};
document.querySelector('#copy').onclick = async () => {
  const {url} = invitation();
  try {
    await navigator.clipboard.writeText(url);
    help.textContent = 'Lien copié. Vous pouvez le joindre au PDF dans WhatsApp.';
  } catch {
    help.textContent = url;
  }
};

background.src = '/assets/enveloppe.webp';
Promise.all([
  background.decode(), document.fonts.load('28px Jost'),
  document.fonts.load('78px Cormorant'), document.fonts.load('84px Script')
]).then(() => {
  ready = true;
  prepare();
}).catch(() => {
  caption.textContent = 'Impossible de charger le papier ou les polices. Rechargez la page.';
});
