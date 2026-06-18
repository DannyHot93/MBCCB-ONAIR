const { spawn } = require('child_process');
const http = require('http');
const path = require('path');

const rootDir = path.resolve(__dirname, '..');
const webDir = path.join(rootDir, 'web');
const port = String(19080 + Math.floor(Math.random() * 1000));
const playlistPort = String(21080 + Math.floor(Math.random() * 1000));
const baseUrl = `http://127.0.0.1:${port}`;
const playlistUrl = `http://127.0.0.1:${playlistPort}/onair/onair/master.m3u8`;
const viewerToken = 'smoke-viewer-token';
const adminToken = 'smoke-admin-token';

let mediaSequence = 1;
let segmentName = 'segment-1.m4s';

function playlistBody() {
  return [
    '#EXTM3U',
    '#EXT-X-VERSION:7',
    '#EXT-X-TARGETDURATION:6',
    `#EXT-X-MEDIA-SEQUENCE:${mediaSequence}`,
    '#EXT-X-MAP:URI="init.mp4"',
    '#EXTINF:6.000,',
    segmentName,
    ''
  ].join('\n');
}

const playlistServer = http.createServer((req, res) => {
  if (req.url === '/onair/onair/master.m3u8') {
    res.writeHead(200, { 'Content-Type': 'application/vnd.apple.mpegurl' });
    res.end(playlistBody());
    return;
  }
  res.writeHead(404, { 'Content-Type': 'text/plain' });
  res.end('Not found');
});

const server = spawn(process.execPath, ['server.js'], {
  cwd: webDir,
  env: {
    ...process.env,
    PORT: port,
    SERVICE_NAME: 'ONAIR',
    ONAIR_ENABLE_AUTH: 'true',
    ONAIR_ACCESS_TOKEN: viewerToken,
    ONAIR_ADMIN_TOKEN: adminToken,
    ONAIR_LLHLS_PLAYLIST_URL: 'http://localhost:13333/onair/onair/master.m3u8',
    ONAIR_STATUS_PLAYLIST_URL: playlistUrl,
    ONAIR_STATUS_STALE_SECONDS: '1',
    ONAIR_LOG_LEVEL: 'error'
  },
  stdio: ['ignore', 'pipe', 'pipe']
});

let output = '';
server.stdout.on('data', (chunk) => {
  output += chunk.toString();
});
server.stderr.on('data', (chunk) => {
  output += chunk.toString();
});

function wait(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function request(pathname) {
  const response = await fetch(`${baseUrl}${pathname}`, { redirect: 'manual' });
  const text = await response.text();
  return {
    status: response.status,
    location: response.headers.get('location') || '',
    text
  };
}

function assert(condition, message) {
  if (!condition) {
    throw new Error(message);
  }
}

async function waitForServer() {
  const startedAt = Date.now();
  while (Date.now() - startedAt < 5000) {
    try {
      const response = await request('/api/onair/status');
      if (response.status === 200) return;
    } catch (error) {
      await wait(100);
    }
  }
  throw new Error(`Server did not start. Output:\n${output}`);
}

function updateMockPlaylist() {
  mediaSequence += 1;
  segmentName = `segment-${mediaSequence}.m4s`;
}

async function listen(serverToStart, listenPort) {
  await new Promise((resolve, reject) => {
    serverToStart.once('error', reject);
    serverToStart.listen(Number(listenPort), '127.0.0.1', resolve);
  });
}

async function close(serverToClose) {
  await new Promise((resolve) => {
    serverToClose.close(() => resolve());
  });
}

async function run() {
  await listen(playlistServer, playlistPort);
  await waitForServer();

  const onairDenied = await request('/onair');
  assert(onairDenied.status === 401, '/onair without token should return 401');

  const onairAllowed = await request(`/onair?token=${viewerToken}`);
  assert(onairAllowed.status === 302, '/onair with token should redirect');
  assert(onairAllowed.location === `/watch?token=${viewerToken}`, '/onair redirect should preserve token');

  const watchDenied = await request('/watch');
  assert(watchDenied.status === 401, '/watch without token should return 401');

  const watchAllowed = await request(`/watch?token=${viewerToken}`);
  assert(watchAllowed.status === 200, '/watch with token should return 200');
  assert(watchAllowed.text.includes('ONAIR'), '/watch should render ONAIR text');
  assert(watchAllowed.text.includes('방송 신호 준비 중'), '/watch should render ready message');

  const adminDenied = await request('/admin/onair');
  assert(adminDenied.status === 401, '/admin/onair without token should return 401');

  const adminAllowed = await request(`/admin/onair?adminToken=${adminToken}`);
  assert(adminAllowed.status === 200, '/admin/onair with admin token should return 200');
  assert(adminAllowed.text.includes('ONAIR'), '/admin/onair should render ONAIR text');

  updateMockPlaylist();
  const status = await request('/api/onair/status');
  assert(status.status === 200, '/api/onair/status should return 200');
  const statusJson = JSON.parse(status.text);
  assert(statusJson.service === 'ONAIR', 'status service should be ONAIR');
  assert(statusJson.status === 'live', 'status should be live when playlist is updating');
  assert(statusJson.omeReachable === true, 'status should mark OME as reachable when playlist server responds');
  assert(statusJson.playlistReachable === true, 'status should mark playlist as reachable');
  assert(Boolean(statusJson.lastSegmentUpdatedAt), 'status should include lastSegmentUpdatedAt');
  assert(Boolean(statusJson.serverTime), 'status should include serverTime');

  await wait(1700);
  const staleStatus = await request('/api/onair/status');
  const staleStatusJson = JSON.parse(staleStatus.text);
  assert(staleStatusJson.status === 'offline', 'status should become offline when playlist stops changing');
  assert(staleStatusJson.segmentAgeSeconds >= 1, 'stale status should include segmentAgeSeconds');

  updateMockPlaylist();
  const liveAgainStatus = await request('/api/onair/status');
  const liveAgainStatusJson = JSON.parse(liveAgainStatus.text);
  assert(liveAgainStatusJson.status === 'live', 'status should become live again after playlist changes');

  console.log('ONAIR smoke test passed');
}

run()
  .catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  })
  .finally(() => {
    server.kill('SIGTERM');
    close(playlistServer);
  });
