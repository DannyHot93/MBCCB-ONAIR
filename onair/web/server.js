const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const rootDir = __dirname;
const publicDir = path.join(rootDir, 'public');
const viewsDir = path.join(rootDir, 'views');

const config = {
  serviceName: process.env.SERVICE_NAME || 'ONAIR',
  streamApp: process.env.STREAM_APP || 'onair',
  streamName: process.env.STREAM_NAME || 'onair',
  port: Number(process.env.PORT || 18080),
  publicBaseUrl: process.env.ONAIR_PUBLIC_BASE_URL || 'http://localhost:18080',
  playlistUrl: process.env.ONAIR_LLHLS_PLAYLIST_URL || 'http://localhost:13333/onair/onair/master.m3u8',
  statusPlaylistUrl: process.env.ONAIR_STATUS_PLAYLIST_URL || process.env.ONAIR_LLHLS_PLAYLIST_URL || 'http://onair-ome:3333/onair/onair/master.m3u8',
  statusStaleSeconds: parsePositiveNumber(process.env.ONAIR_STATUS_STALE_SECONDS, 20),
  omeHost: process.env.ONAIR_OME_HOST || 'onair-ome',
  authEnabled: String(process.env.ONAIR_ENABLE_AUTH || 'true').toLowerCase() === 'true',
  accessToken: process.env.ONAIR_ACCESS_TOKEN || '',
  adminToken: process.env.ONAIR_ADMIN_TOKEN || '',
  allowedIps: splitList(process.env.ONAIR_ALLOWED_IPS || ''),
  allowedOrigins: splitList(process.env.ONAIR_ALLOWED_ORIGINS || ''),
  maxViewers: process.env.ONAIR_MAX_VIEWERS || '',
  logLevel: process.env.ONAIR_LOG_LEVEL || 'info'
};

const recentLogs = [];
const playlistState = {
  fingerprint: '',
  changedAt: null
};

function splitList(value) {
  return value.split(',').map((item) => item.trim()).filter(Boolean);
}

function parsePositiveNumber(value, fallback) {
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

function log(level, message, meta = {}) {
  const entry = {
    time: new Date().toISOString(),
    level,
    message,
    meta
  };
  recentLogs.unshift(entry);
  recentLogs.splice(80);
  if (level === 'error' || config.logLevel === 'debug' || level !== 'debug') {
    console.log(JSON.stringify(entry));
  }
}

function timingSafeEqualText(a, b) {
  if (!a || !b) return false;
  const left = Buffer.from(String(a));
  const right = Buffer.from(String(b));
  if (left.length !== right.length) return false;
  return crypto.timingSafeEqual(left, right);
}

function getRequestToken(req, url) {
  const auth = req.headers.authorization || '';
  if (auth.toLowerCase().startsWith('bearer ')) return auth.slice(7).trim();
  return url.searchParams.get('token') || url.searchParams.get('adminToken') || '';
}

function getClientIp(req) {
  const forwarded = req.headers['x-forwarded-for'];
  const raw = Array.isArray(forwarded) ? forwarded[0] : forwarded;
  const value = raw ? raw.split(',')[0].trim() : req.socket.remoteAddress || '';
  return value.replace(/^::ffff:/, '');
}

function isIpAllowed(req) {
  if (!config.allowedIps.length) return true;
  return config.allowedIps.includes(getClientIp(req));
}

function isViewerAllowed(req, url) {
  if (!isIpAllowed(req)) return false;
  if (!config.authEnabled) return true;
  return timingSafeEqualText(getRequestToken(req, url), config.accessToken);
}

function isAdminAllowed(req, url) {
  if (!isIpAllowed(req)) return false;
  return timingSafeEqualText(getRequestToken(req, url), config.adminToken);
}

function send(res, status, body, headers = {}) {
  res.writeHead(status, {
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'DENY',
    'Referrer-Policy': 'no-referrer',
    'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
    ...headers
  });
  res.end(body);
}

function sendJson(req, res, status, body) {
  const origin = req.headers.origin || '';
  const headers = { 'Content-Type': 'application/json; charset=utf-8' };
  if (origin && config.allowedOrigins.includes(origin)) {
    headers['Access-Control-Allow-Origin'] = origin;
    headers.Vary = 'Origin';
  }
  send(res, status, JSON.stringify(body, null, 2), headers);
}

function sendFile(res, filePath, contentType) {
  fs.readFile(filePath, (error, content) => {
    if (error) {
      send(res, 404, 'Not found', { 'Content-Type': 'text/plain; charset=utf-8' });
      return;
    }
    send(res, 200, content, { 'Content-Type': contentType });
  });
}

function renderTemplate(fileName, values) {
  let html = fs.readFileSync(path.join(viewsDir, fileName), 'utf8');
  for (const [key, value] of Object.entries(values)) {
    html = html.replaceAll(`{{${key}}}`, String(value));
  }
  return html;
}

async function fetchText(url, options = {}) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), options.timeoutMs || 3000);
  try {
    const response = await fetch(url, {
      method: options.method || 'GET',
      headers: options.headers || {},
      signal: controller.signal
    });
    const text = options.method === 'HEAD' ? '' : await response.text();
    return { ok: response.ok, status: response.status, headers: response.headers, text };
  } finally {
    clearTimeout(timeout);
  }
}

function extractLastMediaItem(playlistText, playlistUrl) {
  const lines = playlistText.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
  const mediaLines = lines.filter((line) => !line.startsWith('#') && (line.includes('.m4s') || line.includes('.mp4') || line.includes('.ts')));
  const partLines = lines.filter((line) => line.startsWith('#EXT-X-PART:'));
  const mediaSequence = lines.find((line) => line.startsWith('#EXT-X-MEDIA-SEQUENCE:')) || '';
  const lastProgramDateTime = [...lines].reverse().find((line) => line.startsWith('#EXT-X-PROGRAM-DATE-TIME:'));
  const lastMediaLine = mediaLines[mediaLines.length - 1] || '';
  const lastPartLine = partLines[partLines.length - 1] || '';
  const lastMediaUrl = lastMediaLine ? new URL(lastMediaLine, playlistUrl).toString() : '';
  const programDateTime = lastProgramDateTime ? lastProgramDateTime.replace('#EXT-X-PROGRAM-DATE-TIME:', '') : '';
  return { lastMediaUrl, lastMediaLine, lastPartLine, mediaSequence, programDateTime };
}

function getPlaylistFingerprint(playlistText, media) {
  const stableBasis = [
    media.mediaSequence,
    media.lastMediaLine,
    media.lastPartLine
  ].join('|');

  return crypto
    .createHash('sha1')
    .update(stableBasis || playlistText)
    .digest('hex');
}

async function buildStatus(includeAdmin) {
  const serverTime = new Date();
  const status = {
    service: config.serviceName,
    status: 'ready',
    omeReachable: false,
    playlistReachable: false,
    playlistUrl: config.playlistUrl,
    lastSegmentUpdatedAt: null,
    segmentAgeSeconds: null,
    obsInput: {
      estimatedActive: false,
      reason: 'LL-HLS playlist not checked yet'
    },
    lastError: null,
    serverTime: serverTime.toISOString()
  };

  try {
    const playlist = await fetchText(config.statusPlaylistUrl);
    status.omeReachable = playlist.status !== 0;
    status.playlistReachable = playlist.ok;

    if (!playlist.ok) {
      status.status = playlist.status === 404 ? 'ready' : 'offline';
      status.lastError = `LL-HLS playlist request failed with HTTP ${playlist.status}`;
      status.obsInput.reason = 'Playlist is not available yet. OBS may not be sending.';
    } else {
      const media = extractLastMediaItem(playlist.text, config.statusPlaylistUrl);
      const fingerprint = getPlaylistFingerprint(playlist.text, media);
      if (playlistState.fingerprint !== fingerprint) {
        playlistState.fingerprint = fingerprint;
        playlistState.changedAt = serverTime;
      }

      let lastUpdatedAt = playlistState.changedAt || serverTime;
      if (media.programDateTime) {
        const programDateTime = new Date(media.programDateTime);
        if (!Number.isNaN(programDateTime.getTime())) {
          lastUpdatedAt = programDateTime;
        }
      }

      status.lastSegmentUpdatedAt = lastUpdatedAt.toISOString();
      status.segmentAgeSeconds = Math.max(0, Math.round((serverTime.getTime() - lastUpdatedAt.getTime()) / 1000));
      status.obsInput.estimatedActive = status.segmentAgeSeconds <= config.statusStaleSeconds;
      status.obsInput.reason = status.obsInput.estimatedActive
        ? 'Playlist is reachable and appears to be updating.'
        : 'Playlist exists, but it has not changed recently.';
      status.status = status.obsInput.estimatedActive ? 'live' : 'offline';
    }
  } catch (error) {
    status.status = 'error';
    status.lastError = error.name === 'AbortError' ? 'OME status request timed out' : error.message;
    status.obsInput.reason = 'Could not reach OME or LL-HLS playlist.';
    log('error', 'status check failed', { error: status.lastError });
  }

  if (includeAdmin) {
    status.admin = {
      statusPlaylistUrl: config.statusPlaylistUrl,
      omeHost: config.omeHost,
      streamApp: config.streamApp,
      streamName: config.streamName,
      authEnabled: config.authEnabled,
      allowedIps: config.allowedIps,
      maxViewers: config.maxViewers,
      statusStaleSeconds: config.statusStaleSeconds,
      recentLogs: recentLogs.slice(0, 30)
    };
    status.admin.playlistFingerprint = playlistState.fingerprint;
  }

  return status;
}

function clientConfigJson() {
  return JSON.stringify({
    service: config.serviceName,
    playlistUrl: config.playlistUrl,
    statusUrl: '/api/onair/status',
    authEnabled: config.authEnabled
  }).replace(/</g, '\\u003c');
}

function safeJson(value) {
  return JSON.stringify(value).replace(/</g, '\\u003c');
}

async function handleRequest(req, res) {
  const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  const pathname = url.pathname;

  if (req.method === 'OPTIONS') {
    send(res, 204, '', { 'Access-Control-Allow-Methods': 'GET, OPTIONS' });
    return;
  }

  if (pathname.startsWith('/public/')) {
    const relative = pathname.replace('/public/', '');
    if (relative.includes('..')) {
      send(res, 400, 'Bad request', { 'Content-Type': 'text/plain; charset=utf-8' });
      return;
    }
    const ext = path.extname(relative);
    const type = ext === '.css' ? 'text/css; charset=utf-8' : 'application/javascript; charset=utf-8';
    sendFile(res, path.join(publicDir, relative), type);
    return;
  }

  if (pathname === '/') {
    const suffix = url.search || '';
    send(res, 302, '', { Location: `/watch${suffix}` });
    return;
  }

  if (pathname === '/onair') {
    if (!isViewerAllowed(req, url)) {
      send(res, 401, 'ONAIR access token is required.', { 'Content-Type': 'text/plain; charset=utf-8' });
      log('info', 'viewer access denied', { ip: getClientIp(req), route: '/onair' });
      return;
    }
    const suffix = url.search || '';
    send(res, 302, '', { Location: `/watch${suffix}` });
    return;
  }

  if (pathname === '/watch') {
    if (!isViewerAllowed(req, url)) {
      send(res, 401, 'ONAIR access token is required.', { 'Content-Type': 'text/plain; charset=utf-8' });
      log('info', 'viewer access denied', { ip: getClientIp(req), route: '/watch' });
      return;
    }
    const html = renderTemplate('watch.html', {
      SERVICE_NAME: config.serviceName,
      CLIENT_CONFIG_JSON: clientConfigJson()
    });
    send(res, 200, html, { 'Content-Type': 'text/html; charset=utf-8' });
    return;
  }

  if (pathname === '/api/onair/status') {
    const includeAdmin = isAdminAllowed(req, url);
    const status = await buildStatus(includeAdmin);
    sendJson(req, res, 200, status);
    return;
  }

  if (pathname === '/admin/onair') {
    if (!isAdminAllowed(req, url)) {
      send(res, 401, 'ONAIR admin token is required.', { 'Content-Type': 'text/plain; charset=utf-8' });
      log('info', 'admin access denied', { ip: getClientIp(req) });
      return;
    }
    const html = renderTemplate('admin.html', {
      SERVICE_NAME: config.serviceName,
      ADMIN_TOKEN_JSON: safeJson(getRequestToken(req, url)),
      CLIENT_CONFIG_JSON: clientConfigJson()
    });
    send(res, 200, html, { 'Content-Type': 'text/html; charset=utf-8' });
    return;
  }

  send(res, 404, 'Not found', { 'Content-Type': 'text/plain; charset=utf-8' });
}

const server = http.createServer((req, res) => {
  handleRequest(req, res).catch((error) => {
    log('error', 'request failed', { error: error.message, url: req.url });
    send(res, 500, 'Internal server error', { 'Content-Type': 'text/plain; charset=utf-8' });
  });
});

server.listen(config.port, () => {
  log('info', `${config.serviceName} web server started`, {
    port: config.port,
    authEnabled: config.authEnabled,
    playlistUrl: config.playlistUrl
  });
});
