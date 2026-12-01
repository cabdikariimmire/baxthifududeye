const fs = require('fs');
const path = require('path');
const QRCode = require('qrcode');

const AUTH_BASE_DIR = path.join(__dirname, '../../../whatsapp_auth');
const SLOT_NAMES = ['primary', 'backup'];
const MAX_RETRIES = 6;
const CONNECT_TIMEOUT_MS = 25000;

function createSlotState(name) {
  return {
    name,
    authDir: path.join(AUTH_BASE_DIR, name),
    sock: null,
    status: 'disconnected', // 'disconnected' | 'connecting' | 'qr' | 'connected'
    qrDataUrl: null,
    connectedPhone: '',
    connectedName: '',
    lastError: '',
    lastConnectedAt: null,
    retryCount: 0,
    manuallyDisconnected: false,
    connectingPromise: null,
    reconnectTimer: null,
    connectTimeoutTimer: null
  };
}

const slots = {
  primary: createSlotState('primary'),
  backup: createSlotState('backup')
};

function migrateLegacyAuthIfNeeded() {
  try {
    const legacyCreds = path.join(AUTH_BASE_DIR, 'creds.json');
    const primaryDir = slots.primary.authDir;
    const primaryCreds = path.join(primaryDir, 'creds.json');

    if (fs.existsSync(legacyCreds) && !fs.existsSync(primaryCreds)) {
      fs.mkdirSync(primaryDir, { recursive: true });
      const entries = fs.readdirSync(AUTH_BASE_DIR, { withFileTypes: true });
      for (const entry of entries) {
        if (entry.isFile()) {
          fs.renameSync(
            path.join(AUTH_BASE_DIR, entry.name),
            path.join(primaryDir, entry.name)
          );
        }
      }
      console.log('[WhatsApp] Migrated legacy auth session into primary slot');
    }
  } catch (err) {
    console.warn('[WhatsApp] Legacy auth migration warning:', err.message);
  }
}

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

function hasRegisteredSession(authDir) {
  try {
    const credsPath = path.join(authDir, 'creds.json');
    if (!fs.existsSync(credsPath)) return false;
    const raw = JSON.parse(fs.readFileSync(credsPath, 'utf8'));
    return Boolean(raw?.registered || raw?.me?.id);
  } catch (_) {
    return false;
  }
}

function clearTimers(slot) {
  if (slot.reconnectTimer) {
    clearTimeout(slot.reconnectTimer);
    slot.reconnectTimer = null;
  }
  if (slot.connectTimeoutTimer) {
    clearTimeout(slot.connectTimeoutTimer);
    slot.connectTimeoutTimer = null;
  }
}

function teardownSocket(slot) {
  if (slot.sock) {
    try {
      slot.sock.ev.removeAllListeners();
      slot.sock.end();
    } catch (_) {}
    slot.sock = null;
  }
}

function getSlotStatus(slotName) {
  const s = slots[slotName] || slots.primary;
  return {
    slot: s.name,
    status: s.status,
    qrDataUrl: s.status === 'qr' ? s.qrDataUrl : null,
    connectedPhone: s.connectedPhone,
    connectedName: s.connectedName,
    lastError: s.lastError,
    lastConnectedAt: s.lastConnectedAt,
    hasSavedSession: hasRegisteredSession(s.authDir)
  };
}

function getActiveSlotName() {
  if (slots.primary.status === 'connected' && slots.primary.sock) return 'primary';
  if (slots.backup.status === 'connected' && slots.backup.sock) return 'backup';
  return null;
}

function getStatus() {
  const primary = getSlotStatus('primary');
  const backup = getSlotStatus('backup');
  const activeSlot = getActiveSlotName();
  const active = activeSlot ? getSlotStatus(activeSlot) : primary;

  const overallStatus = activeSlot
    ? 'connected'
    : primary.status !== 'disconnected'
    ? primary.status
    : backup.status;

  return {
    status: overallStatus,
    activeSlot,
    qrDataUrl: active.qrDataUrl,
    connectedPhone: active.connectedPhone,
    connectedName: active.connectedName,
    lastError: active.lastError,
    slots: {
      primary,
      backup
    }
  };
}

async function connect(slotName = 'primary', options = {}) {
  const safeSlot = SLOT_NAMES.includes(slotName) ? slotName : 'primary';
  const slot = slots[safeSlot];
  const { force = false, resetAuth = false } = options || {};

  if (slot.status === 'connected' && slot.sock && !force) {
    return getStatus();
  }

  // If admin explicitly requests a fresh QR or reset while stuck connecting, tear down cleanly
  if (force || resetAuth) {
    clearTimers(slot);
    teardownSocket(slot);
    slot.connectingPromise = null;
    slot.retryCount = 0;
    slot.qrDataUrl = null;
    slot.lastError = '';
    if (resetAuth || (slot.status === 'connecting' && !hasRegisteredSession(slot.authDir))) {
      try {
        fs.rmSync(slot.authDir, { recursive: true, force: true });
      } catch (_) {}
    }
  } else if (slot.connectingPromise) {
    return slot.connectingPromise;
  }

  slot.manuallyDisconnected = false;

  slot.connectingPromise = (async () => {
    try {
      clearTimers(slot);
      slot.lastError = '';
      slot.status = 'connecting';
      fs.mkdirSync(slot.authDir, { recursive: true });

      const baileys = await import('@whiskeysockets/baileys');
      const makeWASocket = baileys.default?.default || baileys.default || baileys.makeWASocket;
      const { useMultiFileAuthState, DisconnectReason, fetchLatestBaileysVersion, fetchLatestWaWebVersion } = baileys;

      const { state, saveCreds } = await useMultiFileAuthState(slot.authDir);

      let version;
      try {
        const waWeb = typeof fetchLatestWaWebVersion === 'function'
          ? await Promise.race([
              fetchLatestWaWebVersion(),
              new Promise((_, reject) => setTimeout(() => reject(new Error('WA Web version timeout')), 4500))
            ])
          : null;
        if (waWeb?.version && Array.isArray(waWeb.version)) {
          version = waWeb.version;
        }
      } catch (_) {}

      if (!version && typeof fetchLatestBaileysVersion === 'function') {
        try {
          const latest = await Promise.race([
            fetchLatestBaileysVersion(),
            new Promise((_, reject) => setTimeout(() => reject(new Error('Baileys version timeout')), 4500))
          ]);
          version = latest?.version;
        } catch (_) {
          version = undefined;
        }
      }

      teardownSocket(slot);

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

      const sock = makeWASocket({
        ...(version ? { version } : {}),
        auth: state,
        printQRInTerminal: false,
        browser: safeSlot === 'primary' ? ['Baxthi Primary', 'Chrome', '1.0.0'] : ['Baxthi Backup', 'Chrome', '1.0.0'],
        logger: silentLogger,
        keepAliveIntervalMs: 25000,
        connectTimeoutMs: 30000,
        defaultQueryTimeoutMs: 30000,
        retryRequestDelayMs: 2000,
        markOnlineOnConnect: false,
        syncFullHistory: false
      });

      slot.sock = sock;

      // Guard against hanging indefinitely in 'connecting' without emitting qr or open
      slot.connectTimeoutTimer = setTimeout(() => {
        if (slot.status === 'connecting' && slot.sock === sock) {
          console.warn(`[WhatsApp:${safeSlot}] Connection timed out waiting for QR/open`);
          teardownSocket(slot);
          slot.status = 'disconnected';
          slot.lastError = 'انتهت مهلة الاتصال. اضغط توليد رمز QR للمحاولة مجدداً.';
        }
      }, CONNECT_TIMEOUT_MS);

      sock.ev.on('creds.update', saveCreds);

      sock.ev.on('connection.update', async (update) => {
        if (slot.sock !== sock) return;
        const { connection, lastDisconnect, qr } = update;

        if (qr) {
          clearTimers(slot);
          slot.status = 'qr';
          slot.lastError = '';
          try {
            slot.qrDataUrl = await QRCode.toDataURL(qr, {
              width: 300,
              margin: 2,
              color: { dark: '#061513', light: '#FFFFFF' }
            });
          } catch (err) {
            slot.lastError = err.message;
          }
        }

        if (connection === 'open') {
          clearTimers(slot);
          slot.status = 'connected';
          slot.qrDataUrl = null;
          slot.lastError = '';
          slot.retryCount = 0;
          slot.lastConnectedAt = new Date().toISOString();
          const me = sock?.user;
          slot.connectedPhone = me?.id ? me.id.split(':')[0].split('@')[0] : '';
          slot.connectedName = me?.name || (safeSlot === 'primary' ? 'Baxthi Primary' : 'Baxthi Backup');
          console.log(`[WhatsApp:${safeSlot}] Connected as:`, slot.connectedPhone, slot.connectedName);
        }

        if (connection === 'close') {
          clearTimers(slot);
          const code = lastDisconnect?.error?.output?.statusCode;
          const loggedOut = code === DisconnectReason?.loggedOut || code === 401;
          const restartRequired = code === DisconnectReason?.restartRequired || code === 515;
          const isRegistered = Boolean(state?.creds?.registered || state?.creds?.me?.id || hasRegisteredSession(slot.authDir));

          slot.connectedPhone = '';
          slot.connectedName = '';
          slot.qrDataUrl = null;

          if (slot.manuallyDisconnected) {
            slot.status = 'disconnected';
            slot.sock = null;
            return;
          }

          if (loggedOut) {
            slot.status = 'disconnected';
            slot.retryCount = 0;
            slot.lastError = 'تم تسجيل الخروج من الجلسة. يرجى مسح رمز QR مرة أخرى.';
            try {
              fs.rmSync(slot.authDir, { recursive: true, force: true });
            } catch (_) {}
            slot.sock = null;
            return;
          }

          // If not paired yet (e.g. QR timed out 408 or failed before scanning), do NOT spin forever
          if (!isRegistered && !restartRequired) {
            slot.status = 'disconnected';
            slot.sock = null;
            slot.lastError = 'انتهت صلاحية رمز QR أو تعذر الاتصال. اضغط توليد رمز QR مجدداً.';
            return;
          }

          // Paired session dropped temporarily or needs 515 restart -> reconnect cleanly with backoff
          if (restartRequired) {
            slot.status = 'connecting';
            slot.reconnectTimer = setTimeout(() => {
              slot.connectingPromise = null;
              connect(safeSlot).catch(() => {});
            }, 600);
            return;
          }

          if (slot.retryCount < MAX_RETRIES) {
            slot.retryCount += 1;
            const delayMs = Math.min(30000, 2000 * Math.pow(1.7, slot.retryCount - 1));
            slot.status = 'connecting';
            console.warn(`[WhatsApp:${safeSlot}] Connection closed (code ${code || 'unknown'}). Reconnecting in ${Math.round(delayMs)}ms (attempt ${slot.retryCount}/${MAX_RETRIES})`);
            slot.reconnectTimer = setTimeout(() => {
              slot.connectingPromise = null;
              connect(safeSlot).catch(() => {});
            }, delayMs);
          } else {
            slot.status = 'disconnected';
            slot.sock = null;
            slot.lastError = `تعذر إعادة الاتصال التلقائي (رمز ${code || 'network'}). سيحاول النظام تلقائياً أو اضغط إعادة الربط.`;
          }
        }
      });

      // Wait briefly (up to 3.5s) for QR or immediate open so the HTTP response often returns the QR directly!
      await new Promise((resolve) => {
        const start = Date.now();
        const check = setInterval(() => {
          if (slot.status === 'qr' || slot.status === 'connected' || slot.status === 'disconnected' || Date.now() - start > 3500) {
            clearInterval(check);
            resolve();
          }
        }, 150);
      });

      return getStatus();
    } catch (err) {
      clearTimers(slot);
      slot.status = 'disconnected';
      slot.lastError = err.message || 'Failed to initialize WhatsApp socket';
      console.error(`[WhatsApp:${safeSlot}] Connect error:`, err);
      return getStatus();
    } finally {
      slot.connectingPromise = null;
    }
  })();

  return slot.connectingPromise;
}

async function disconnect(slotName = 'primary') {
  const safeSlot = SLOT_NAMES.includes(slotName) ? slotName : 'primary';
  const slot = slots[safeSlot];
  slot.manuallyDisconnected = true;
  clearTimers(slot);
  slot.connectingPromise = null;

  try {
    if (slot.sock) {
      try {
        await slot.sock.logout();
      } catch (_) {}
      teardownSocket(slot);
    }
    fs.rmSync(slot.authDir, { recursive: true, force: true });
  } catch (_) {}

  slot.status = 'disconnected';
  slot.qrDataUrl = null;
  slot.connectedPhone = '';
  slot.connectedName = '';
  slot.lastError = '';
  slot.retryCount = 0;
  return getStatus();
}

async function sendWithSlot(slotName, digits, text) {
  const slot = slots[slotName];
  if (!slot || slot.status !== 'connected' || !slot.sock) {
    throw new Error('WHATSAPP_NOT_CONNECTED');
  }

  let jid = `${digits}@s.whatsapp.net`;
  try {
    const [check] = await slot.sock.onWhatsApp(digits);
    if (check?.exists && check?.jid) {
      jid = check.jid;
    }
  } catch (_) {}

  await slot.sock.sendMessage(jid, { text });
  return { phone: digits, jid, slot: slotName };
}

async function sendMessage(rawPhone, text) {
  const digits = normalizePhone(rawPhone);
  if (!digits || digits.length < 8) {
    throw new Error('INVALID_PHONE_NUMBER');
  }

  const order = [];
  if (slots.primary.status === 'connected' && slots.primary.sock) order.push('primary');
  if (slots.backup.status === 'connected' && slots.backup.sock) order.push('backup');

  if (order.length === 0) {
    throw new Error('WHATSAPP_NOT_CONNECTED');
  }

  let lastErr = null;
  for (const slotName of order) {
    try {
      return await sendWithSlot(slotName, digits, text);
    } catch (err) {
      lastErr = err;
      console.warn(`[WhatsApp:${slotName}] Send failed, trying failover if available:`, err.message);
    }
  }

  throw lastErr || new Error('WHATSAPP_NOT_CONNECTED');
}

async function broadcastMessage(recipients, text) {
  if (!getActiveSlotName()) {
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
  migrateLegacyAuthIfNeeded();

  for (const slotName of SLOT_NAMES) {
    const slot = slots[slotName];
    if (hasRegisteredSession(slot.authDir)) {
      connect(slotName).catch(() => {});
    }
  }

  // Persistent watchdog: if a paired session drops to disconnected (e.g. after transient VPS outage), recover it automatically
  setInterval(() => {
    for (const slotName of SLOT_NAMES) {
      const slot = slots[slotName];
      if (!slot.manuallyDisconnected && slot.status === 'disconnected' && !slot.connectingPromise && hasRegisteredSession(slot.authDir)) {
        slot.retryCount = 0;
        connect(slotName).catch(() => {});
      }
    }
  }, 60000);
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
