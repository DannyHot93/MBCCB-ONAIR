(function () {
  const config = window.ONAIR_CONFIG || {};
  const video = document.getElementById('onairVideo');
  const stateLayer = document.getElementById('stateLayer');
  const stateTitle = document.getElementById('stateTitle');
  const stateMessage = document.getElementById('stateMessage');
  const liveBadge = document.getElementById('liveBadge');
  const statusText = document.getElementById('statusText');
  const networkText = document.getElementById('networkText');
  const reconnectBtn = document.getElementById('reconnectBtn');
  const fullscreenBtn = document.getElementById('fullscreenBtn');
  const muteBtn = document.getElementById('muteBtn');

  let hls = null;
  let retryTimer = null;
  let statusTimer = null;

  function setState(kind, title, message) {
    stateTitle.textContent = title;
    stateMessage.textContent = message;
    statusText.textContent = title;
    liveBadge.textContent = title;
    liveBadge.classList.toggle('live', kind === 'live');
    liveBadge.classList.toggle('error', kind === 'error');
    stateLayer.classList.toggle('hidden', kind === 'live');
  }

  function destroyHls() {
    if (hls) {
      hls.destroy();
      hls = null;
    }
  }

  function scheduleReconnect() {
    window.clearTimeout(retryTimer);
    retryTimer = window.setTimeout(connectPlayer, 5000);
  }

  function connectPlayer() {
    window.clearTimeout(retryTimer);
    destroyHls();
    setState('loading', '방송 신호 준비 중', 'ONAIR 신호가 들어오면 자동으로 연결합니다.');

    if (!config.playlistUrl) {
      setState('error', 'ONAIR 수신 불가', '재생 주소가 설정되지 않았습니다.');
      return;
    }

    if (video.canPlayType('application/vnd.apple.mpegurl')) {
      video.src = config.playlistUrl;
      video.load();
      video.play().catch(function () {
        setState('loading', '방송 신호 준비 중', '화면을 한 번 누른 뒤 다시 연결을 눌러 주세요.');
      });
      return;
    }

    if (window.Hls && window.Hls.isSupported()) {
      hls = new window.Hls({
        lowLatencyMode: true,
        liveSyncDurationCount: 3,
        maxLiveSyncPlaybackRate: 1.2
      });

      hls.on(window.Hls.Events.ERROR, function (_, data) {
        if (!data || !data.fatal) return;
        setState('error', 'ONAIR 수신 불가', '네트워크 상태를 확인해 주세요.');
        scheduleReconnect();
      });

      hls.on(window.Hls.Events.MANIFEST_PARSED, function () {
        video.play().catch(function () {
          setState('loading', '방송 신호 준비 중', '화면을 한 번 누른 뒤 다시 연결을 눌러 주세요.');
        });
      });

      hls.loadSource(config.playlistUrl);
      hls.attachMedia(video);
      return;
    }

    setState('error', 'ONAIR 수신 불가', '이 브라우저는 HLS 재생을 지원하지 않습니다.');
  }

  async function refreshStatus() {
    try {
      const response = await fetch(config.statusUrl || '/api/onair/status', { cache: 'no-store' });
      const status = await response.json();

      if (status.status === 'live') {
        networkText.textContent = '정상';
        if (!video.paused && video.readyState >= 2) {
          setState('live', 'ONAIR 수신 중', '');
        }
      } else if (status.status === 'ready') {
        networkText.textContent = '대기 중';
        if (video.paused || video.readyState < 2) {
          setState('loading', '방송 신호 준비 중', 'OBS 송출이 시작되면 자동으로 연결합니다.');
        }
      } else {
        networkText.textContent = '네트워크 상태를 확인해 주세요';
        if (video.paused || video.readyState < 2) {
          setState('error', 'ONAIR 수신 불가', '네트워크 상태를 확인해 주세요.');
        }
      }
    } catch (error) {
      networkText.textContent = '네트워크 상태를 확인해 주세요';
    }
  }

  video.addEventListener('playing', function () {
    setState('live', 'ONAIR 수신 중', '');
  });

  video.addEventListener('waiting', function () {
    setState('loading', '방송 신호 준비 중', '버퍼를 채우는 중입니다.');
  });

  video.addEventListener('error', function () {
    setState('error', 'ONAIR 수신 불가', '네트워크 상태를 확인해 주세요.');
    scheduleReconnect();
  });

  reconnectBtn.addEventListener('click', connectPlayer);

  fullscreenBtn.addEventListener('click', function () {
    if (video.webkitEnterFullscreen) {
      video.webkitEnterFullscreen();
      return;
    }
    const target = video.parentElement;
    if (target.requestFullscreen) target.requestFullscreen();
  });

  muteBtn.addEventListener('click', function () {
    video.muted = !video.muted;
    muteBtn.textContent = video.muted ? '음소거 해제' : '음소거';
  });

  connectPlayer();
  refreshStatus();
  statusTimer = window.setInterval(refreshStatus, 5000);
  window.addEventListener('beforeunload', function () {
    window.clearInterval(statusTimer);
    window.clearTimeout(retryTimer);
    destroyHls();
  });
})();

