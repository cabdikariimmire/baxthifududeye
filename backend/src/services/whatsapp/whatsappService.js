const fs = require('fs');
const path = require('path');
const QRCode = require('qrcode');

const AUTH_DIR = path.join(__dirname, '../../../whatsapp_auth');

let sock = null;
let status = 'disconnected'; // 'disconnected' | 'connecting' | 'qr' | 'connected'
let qrDataUrl = null;
let connectedPhone = '';
let connectedName = '';
let lastError = '';
let connectingPromise = null;

function normalizePhone(raw) {
  if (!raw || typeof raw !== 'string') return '';
  let digits = raw.replace(/[^\d+]/g, '');
  if (digits.startsWith('+')) digits = digits.slice(1);
  if (digits.startsWith('00')) digits = digits.slice(2);
  // Handle Somali local numbers like 061xxxxxxx or 61xxxxxxx
  if (digits.startsWith('0') && digits.length === 10) {
    digits = '252' + digits.slice(1);
  } else if (/^(61|62|63|65|66|68|69|77)\d{7}$/.test(digits)) {
    digits = '252' + digits;
  }
  return digits;
}

function getStatus() {
  return {
    status,
    qrDataUrl: status === 'qr' ? qrDataUrl : null,
    connectedPhone,
    connectedName,
    lastError
  };
}

async function connect() {
  if (status === 'connected' && sock) {
    return getStatus();
  }
  if (connectingPromise) {
    return connectingPromise;
  }

  connectingPromise = (async () => {
    try {
      lastError = '';
      status = 'connecting';
      fs.mkdirSync(AUTH_DIR, { recursive: true });

      const baileys = await import('@whiskeysockets/baileys');
      const makeWASocket = baileys.default?.default || baileys.default || baileys.makeWASocket;
      const { useMultiFileAuthState, DisconnectReason, fetchLatestBaileysVersion } = baileys;

      const { state, saveCreds } = await useMultiFileAuthState(AUTH_DIR);
      let version;
      try {
        const latest = await fetchLatestBaileysVersion();
        version = latest?.version;
      } catch (_) {
        version = undefined;
      }

      if (sock) {
        try {
          sock.ev.removeAllListeners();
          sock.end();
        } catch (_) {}
        sock = null;
      }

      const silentLogger = {
        level: 'silent',
        fatal: () => {},
        error: () => {},
        warn: () => {},
        info: () => {},
        debug: () => {},
        trace: () => {},
        child: () => silentLogger
      };

      sock = makeWASocket({
        ...(version ? { version } : {}),
        auth: state,
        printQRInTerminal: false,
        browser: ['Baxthi Studio', 'Chrome', '1.0.0'],
        logger: silentLogger
      });

      sock.ev.on('creds.update', saveCreds);

      sock.ev.on('connection.update', async (update) => {
        const { connection, lastDisconnect, qr } = update;

        if (qr) {
          status = 'qr';
          try {
            qrDataUrl = await QRCode.toDataURL(qr, {
              width: 300,
              margin: 2,
              color: { dark: '#061513', light: '#FFFFFF' }
            });
          } catch (err) {
            lastError = err.message;
          }
        }

        if (connection === 'open') {
          status = 'connected';
          qrDataUrl = null;
          lastError = '';
          const me = sock?.user;
          connectedPhone = me?.id ? me.id.split(':')[0].split('@')[0] : '';
          connectedName = me?.name || 'Baxthi WhatsApp';
          console.log('[WhatsApp] Connected as:', connectedPhone, connectedName);
        }

        if (connection === 'close') {
          const code = lastDisconnect?.error?.output?.statusCode;
          const loggedOut = code === DisconnectReason?.loggedOut || code === 401;
          connectedPhone = '';
          connectedName = '';
          qrDataUrl = null;

          if (loggedOut) {
            status = 'disconnected';
            lastError = 'Session logged out. Please scan QR code again.';
            try {
              fs.rmSync(AUTH_DIR, { recursive: true, force: true });
            } catch (_) {}
            sock = null;
          } else {
            status = 'connecting';
            setTimeout(() => {
              connectingPromise = null;
              connect().catch(() => {});
            }, 3000);
          }
        }
      });

      return getStatus();
    } catch (err) {
      status = 'disconnected';
      lastError = err.message || 'Failed to initialize WhatsApp socket';
      console.error('[WhatsApp] Connect error:', err);
      return getStatus();
    } finally {
      connectingPromise = null;
    }
  })();

  return connectingPromise;
}

async function disconnect() {
  try {
    if (sock) {
      try {
        await sock.logout();
      } catch (_) {}
      try {
        sock.end();
      } catch (_) {}
      sock = null;
    }
    fs.rmSync(AUTH_DIR, { recursive: true, force: true });
  } catch (_) {}
  status = 'disconnected';
  qrDataUrl = null;
  connectedPhone = '';
  connectedName = '';
  lastError = '';
  return getStatus();
}

async function sendMessage(rawPhone, text) {
  if (status !== 'connected' || !sock) {
    throw new Error('WHATSAPP_NOT_CONNECTED');
  }
  const digits = normalizePhone(rawPhone);
  if (!digits || digits.length < 8) {
    throw new Error('INVALID_PHONE_NUMBER');
  }

  let jid = `${digits}@s.whatsapp.net`;
  try {
    const [check] = await sock.onWhatsApp(digits);
    if (check?.exists && check?.jid) {
      jid = check.jid;
    }
  } catch (_) {}

  await sock.sendMessage(jid, { text });
  return { phone: digits, jid };
}

async function broadcastMessage(recipients, text) {
  if (status !== 'connected' || !sock) {
    throw new Error('WHATSAPP_NOT_CONNECTED');
  }
  let sent = 0;
  let failed = 0;
  const errors = [];

  for (const r of recipients) {
    try {
      await sendMessage(r.phone, text);
      sent++;
    } catch (err) {
      failed++;
      errors.push({ phone: r.phone, name: r.name, error: err.message });
    }
    // Safe pause between messages to avoid WhatsApp rate limits
    await new Promise((res) => setTimeout(res, 1100));
  }

  return { total: recipients.length, sent, failed, errors };
}

function initIfSavedSession() {
  try {
    if (fs.existsSync(path.join(AUTH_DIR, 'creds.json'))) {
      connect().catch(() => {});
    }
  } catch (_) {}
}

module.exports = {
  normalizePhone,
  getStatus,
  connect,
  disconnect,
  sendMessage,
  broadcastMessage,
  initIfSavedSession
};
