const fs = require('fs');
const path = require('path');

const FONTS_DIR = path.join(__dirname, '../../assets/fonts');

let cachedEmbeddedFontCss = null;

/**
 * Builds and caches in-memory @font-face declarations for Amiri (400 & 700)
 * from local WOFF2 subsets so Puppeteer never waits on external Google Fonts CDNs.
 */
function getEmbeddedAmiriFontCSS() {
  if (cachedEmbeddedFontCss !== null) {
    return cachedEmbeddedFontCss;
  }

  const subsets = [
    {
      file: 'Amiri-400-arabic.woff2',
      weight: 400,
      range: 'U+0600-06FF, U+0750-077F, U+0870-088E, U+0890-0891, U+0897-08E1, U+08E3-08FF, U+200C-200E, U+2010-2011, U+204F, U+2E41, U+FB50-FDFF, U+FE70-FEFF'
    },
    {
      file: 'Amiri-400-latin-ext.woff2',
      weight: 400,
      range: 'U+0100-02BA, U+02BD-02C5, U+02C7-02CC, U+02CE-02D7, U+02DD-02FF, U+1E00-1EFF, U+2020, U+20A0-20AB, U+20AD-20C0, U+2113, U+2C60-2C7F, U+A720-A7FF'
    },
    {
      file: 'Amiri-400-latin.woff2',
      weight: 400,
      range: 'U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD'
    },
    {
      file: 'Amiri-700-arabic.woff2',
      weight: 700,
      range: 'U+0600-06FF, U+0750-077F, U+0870-088E, U+0890-0891, U+0897-08E1, U+08E3-08FF, U+200C-200E, U+2010-2011, U+204F, U+2E41, U+FB50-FDFF, U+FE70-FEFF'
    },
    {
      file: 'Amiri-700-latin-ext.woff2',
      weight: 700,
      range: 'U+0100-02BA, U+02BD-02C5, U+02C7-02CC, U+02CE-02D7, U+02DD-02FF, U+1E00-1EFF, U+2020, U+20A0-20AB, U+20AD-20C0, U+2113, U+2C60-2C7F, U+A720-A7FF'
    },
    {
      file: 'Amiri-700-latin.woff2',
      weight: 700,
      range: 'U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD'
    }
  ];

  const rules = [];
  for (const s of subsets) {
    const fullPath = path.join(FONTS_DIR, s.file);
    if (!fs.existsSync(fullPath)) {
      cachedEmbeddedFontCss = '';
      return '';
    }
    const base64 = fs.readFileSync(fullPath).toString('base64');
    rules.push(
      `@font-face { font-family: 'Amiri'; font-style: normal; font-weight: ${s.weight}; font-display: block; src: url(data:font/woff2;base64,${base64}) format('woff2'); unicode-range: ${s.range}; }`
    );
  }

  cachedEmbeddedFontCss = rules.join('\n    ');
  return cachedEmbeddedFontCss;
}

/**
 * Resolves an available Chrome / Chromium / Edge binary across Windows, Linux, and macOS
 * when Puppeteer's bundled Chromium was skipped or unavailable.
 */
function resolveBrowserExecutable(puppeteer) {
  const envPath = process.env.PUPPETEER_EXECUTABLE_PATH || process.env.CHROME_BIN;
  if (envPath && fs.existsSync(envPath)) {
    return envPath;
  }

  try {
    const bundled = typeof puppeteer.executablePath === 'function' ? puppeteer.executablePath() : null;
    if (bundled && fs.existsSync(bundled)) {
      return bundled;
    }
  } catch (_) {}

  const candidates = [];
  if (process.platform === 'win32') {
    const pf = process.env.ProgramFiles || 'C:\\Program Files';
    const pfx86 = process.env['ProgramFiles(x86)'] || 'C:\\Program Files (x86)';
    const localAppData = process.env.LOCALAPPDATA || '';
    candidates.push(
      path.join(pf, 'Google\\Chrome\\Application\\chrome.exe'),
      path.join(pfx86, 'Google\\Chrome\\Application\\chrome.exe'),
      localAppData ? path.join(localAppData, 'Google\\Chrome\\Application\\chrome.exe') : '',
      path.join(pf, 'Microsoft\\Edge\\Application\\msedge.exe'),
      path.join(pfx86, 'Microsoft\\Edge\\Application\\msedge.exe')
    );
  } else if (process.platform === 'darwin') {
    candidates.push(
      '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
      '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
      '/Applications/Chromium.app/Contents/MacOS/Chromium'
    );
  } else {
    candidates.push(
      '/usr/bin/google-chrome-stable',
      '/usr/bin/google-chrome',
      '/usr/bin/chromium-browser',
      '/usr/bin/chromium',
      '/snap/bin/chromium'
    );
  }

  for (const candidate of candidates) {
    if (candidate && fs.existsSync(candidate)) {
      return candidate;
    }
  }

  return undefined;
}

module.exports = {
  getEmbeddedAmiriFontCSS,
  resolveBrowserExecutable
};
