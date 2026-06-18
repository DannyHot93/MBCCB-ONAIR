(function () {
  const token = window.ONAIR_ADMIN_TOKEN || '';
  const adminStatus = document.getElementById('adminStatus');
  const serviceStatus = document.getElementById('serviceStatus');
  const omeStatus = document.getElementById('omeStatus');
  const playlistStatus = document.getElementById('playlistStatus');
  const obsStatus = document.getElementById('obsStatus');
  const statusJson = document.getElementById('statusJson');
  const recentLogs = document.getElementById('recentLogs');

  async function loadStatus() {
    try {
      const response = await fetch('/api/onair/status?adminToken=' + encodeURIComponent(token), {
        cache: 'no-store'
      });
      const status = await response.json();
      adminStatus.textContent = status.status || '-';
      serviceStatus.textContent = status.status || '-';
      omeStatus.textContent = status.omeReachable ? '접근 가능' : '접근 불가';
      playlistStatus.textContent = status.playlistReachable ? '확인됨' : '확인 안 됨';
      obsStatus.textContent = status.obsInput && status.obsInput.estimatedActive ? '수신 중으로 추정' : '수신 안 됨 또는 대기';
      statusJson.textContent = JSON.stringify(status, null, 2);
      recentLogs.textContent = status.admin && status.admin.recentLogs && status.admin.recentLogs.length
        ? JSON.stringify(status.admin.recentLogs, null, 2)
        : '최근 오류 로그가 없습니다.';
    } catch (error) {
      adminStatus.textContent = 'error';
      statusJson.textContent = error.message;
      recentLogs.textContent = error.message;
    }
  }

  loadStatus();
  window.setInterval(loadStatus, 5000);
})();

