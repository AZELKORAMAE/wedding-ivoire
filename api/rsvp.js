const { createHash } = require('node:crypto');

// Best-effort protection for repeated submissions within a warm Vercel instance.
const requests = new Map();
const confirmations = new Map();
function prune(map, now) {
  for (const [key, entry] of map) if (entry.until <= now) map.delete(key);
}
function name(value) {
  if (typeof value !== 'string' || value.length > 100) return '';
  const clean = value.normalize('NFC').trim().replace(/ +/g, ' ');
  return clean.length <= 50 && /^\p{L}[\p{L}\p{M} .’'ʼ‐‑-]*$/u.test(clean) ? clean : '';
}

async function notify(config, firstName, lastName) {
  const { token, sender, recipient, template, language } = config;
  const response = await fetch('https://graph.facebook.com/v23.0/' + sender + '/messages', {
    method: 'POST',
    headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
    signal: AbortSignal.timeout(8500),
    body: JSON.stringify({
      messaging_product: 'whatsapp', to: recipient, type: 'template',
      template: {
        name: template, language: { code: language },
        components: [{
          type: 'body',
          parameters: [firstName, lastName].map(text => ({ type: 'text', text }))
        }]
      }
    })
  });
  if (!response.ok) return 502;
  const message = (await response.json()).messages?.[0];
  return message?.id && message.message_status !== 'rejected' ? 200 : 502;
}

module.exports = async function rsvp(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  const finish = status => res.status(status).json({accepted:status === 200});
  if (req.method !== 'POST') {
    res.setHeader('Allow','POST');
    return finish(405);
  }
  if (!/^application\/json(?:;|$)/i.test(req.headers['content-type'] || '')) return finish(415);
  if (Number(req.headers['content-length']) > 1024) return finish(413);
  if (req.headers.origin && req.headers.origin !== 'https://' + req.headers.host &&
      !(process.env.VERCEL_ENV !== 'production' && req.headers.origin === 'http://' + req.headers.host)) return finish(403);
  const first = name(req.body?.firstName);
  const last = name(req.body?.lastName);
  if (!first || !last) return finish(400);
  const config = {
    token: process.env.WHATSAPP_TOKEN,
    sender: process.env.WHATSAPP_PHONE_NUMBER_ID,
    recipient: (process.env.WHATSAPP_TO || '').replace(/^\+/, ''),
    template: process.env.WHATSAPP_TEMPLATE || 'confirmation_mariage',
    language: process.env.WHATSAPP_LANGUAGE || 'fr'
  };
  if (!config.token || !/^\d+$/.test(config.sender || '') || !/^[1-9]\d{6,14}$/.test(config.recipient)) {
    return finish(503);
  }
  const now = Date.now();
  prune(requests, now);
  prune(confirmations, now);
  const ip = req.headers['x-real-ip'] || req.socket?.remoteAddress || 'local';
  const bucket = requests.get(ip) || { count:0, until:now + 60000 };
  if (bucket.count >= 10 || requests.size >= 5000) return finish(429);
  bucket.count++;
  requests.set(ip, bucket);

  const key = createHash('sha256').update(JSON.stringify([ip,first,last])).digest('hex');
  const pending = confirmations.get(key);
  if (pending) return finish(await pending.task);
  const task = notify(config, first, last).catch(() => 504);
  confirmations.set(key, { task, until:now + 120000 });
  const status = await task;
  if (status !== 200) confirmations.delete(key);
  return finish(status);
};
