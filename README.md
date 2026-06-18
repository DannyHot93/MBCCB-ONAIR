# MBC충북 Return PGM / Intercom Monitoring

웹 기반 방송국 실시간 PGM 리턴 및 인터컴 모니터링 시스템 운영 기록입니다.

## 현재 운영 상태

- 운영 주소: `http://221.160.132.103:8000/`
- 실제 서비스 파일: `D:\Return_server\MBCCB_Return.html`
- nginx 컨테이너: `mbc-web-server`
- nginx 바인드 마운트:
  - Host: `D:\Return_server\MBCCB_Return.html`
  - Container: `/usr/share/nginx/html/index.html`
- OME 컨테이너: `ome`
- WebRTC 시그널링: `ws://${window.location.hostname}:3333/app/stream_o`
- OBS 송출:
  - RTMP 서버: `rtmp://127.0.0.1/app`
  - Stream key: `stream_o`

## 저장소 파일 구조

- `site/MBCCB_Return.html`
  - 현재 운영 중인 웹 페이지 백업본입니다.
- `site/latency_pattern.html`
  - OBS 브라우저 소스로 추가하는 지연 측정용 픽셀 패턴 파일입니다.
- `infra/Server.xml`
  - OvenMediaEngine 설정 백업입니다.
- `infra/app.xml`
  - OME app 설정 참고 파일입니다.
- `docs/OBS방송서버셋팅.txt`
  - OBS 송출 설정 메모입니다.
- `docs/latency-pattern-setup.md`
  - 픽셀 패턴 지연 측정 설정 방법입니다.
- `backups/MBCCB_Return.original_20260520_110615.html`
  - 고도화 전 원본 HTML 백업입니다.
- `return_server_snapshot/`
  - `D:\Return_server` 전체 파일 스냅샷입니다.

## 주요 변경 이력

### 1. 독립 검증 파일 작성

처음에는 기존 운영 파일을 보호하기 위해 `MBCCB_returnPGM.html` 별도 파일로 고도화 작업을 시작했습니다.
이후 nginx 컨테이너가 `D:\Return_server\MBCCB_Return.html`만 `/usr/share/nginx/html/index.html`로 마운트하고 있는 것이 확인되어, 최종 운영본은 `MBCCB_Return.html`로 배포했습니다.

중복 혼선을 줄이기 위해 `MBCCB_returnPGM.html`은 삭제했습니다.

### 2. 영상/오디오 모드

추가된 버튼:

- `영상 모드`
- `오디오 모드 (데이터 절약)`

초기에는 오디오 모드에서 WebRTC 플레이어를 재생성하고 `webrtcConfig.video = false`를 적용했습니다.
하지만 이 방식은 딜레이 증가와 프레임 꼬임 현상이 있어 최종적으로 같은 WebRTC 연결을 유지하는 방식으로 변경했습니다.

현재는 안정성과 저지연을 우선합니다.

### 3. 음량 슬라이더 제거

L/R 개별 음량 슬라이더를 Web Audio API로 구현하려고 시도했습니다.
현장 테스트에서 실제 볼륨 제어가 안정적으로 동작하지 않아 UI 혼선을 막기 위해 제거했습니다.

### 4. 자동재생 정책 대응

카카오톡 등 외부 앱에서 크롬으로 주소를 넘길 때 브라우저 자동재생 정책 때문에 WebRTC가 무한 대기하는 문제가 있었습니다.

최종 방식:

- 페이지 진입 시 바로 자동재생하지 않음
- 영상 영역에 `방송 보기` 버튼 표시
- 사용자가 버튼을 누르면 영상과 오디오가 함께 재생됨

### 5. 플레이어 컨트롤 정리

OvenPlayer 기본 컨트롤에서 일시정지 버튼을 누르면 영상은 멈추고 오디오는 계속 나오는 문제가 있었습니다.

최종 방식:

- OvenPlayer 기본 컨트롤 비활성화
- 일시정지/재생 버튼 제거
- 자체 `전체화면 보기` 버튼 제공
- 전체화면 상태에서는 자체 `전체화면 해제` 버튼 제공

### 6. PC 레이아웃

PC 화면에서는 다음 구조로 정리했습니다.

- 왼쪽: 플레이어, 전체화면 버튼, 모니터링 제어, 오디오 안내
- 오른쪽: Minnit 채팅창

창 크기를 줄여도 가능한 한 2열 구조를 유지합니다.
너무 좁아지면 1열로 내려가며, 채팅창은 사라지지 않고 안내 메시지 아래로 내려갑니다.

### 7. 모바일 레이아웃

모바일에서는 `모니터링 / 채팅창` 탭을 사용합니다.

- 탭 위치: 플레이어 아래, `전체화면 보기` 버튼 왼쪽
- 채팅 탭을 눌러도 영상은 위에 유지됨
- 아래 영역만 모니터링 정보 또는 채팅창으로 전환됨
- 기존 `채팅창 보이기/숨기기` 버튼은 제거됨

### 8. Minnit Chat 설정

Minnit Chat은 외부 호스팅 iframe/embed 방식입니다.
서버 부하에는 거의 영향을 주지 않습니다.

확인된 업로드 설정:

- 무료 플랜에서도 이미지/GIF 업로드 가능
- 파일당 5MB
- 월 100MB 제한
- JPG / PNG / GIF 권장
- HEIC, PDF, 일반 문서 파일은 제한될 수 있음

사진 업로드가 안 됐던 원인은 확장자 문제였습니다.

## 딜레이 관련 운영 메모

장시간 스트리밍 시 지연이 0.5초 수준에서 2초 이상으로 증가한 적이 있습니다.

확인 결과:

- 브라우저 새로고침: 해결 안 됨
- Docker/OME 재시작: 해결 안 됨
- OBS 재시작: 해결 안 됨
- PC 재부팅: 해결됨

따라서 원인은 웹 페이지나 OME보다는 다음 가능성이 큽니다.

- Windows 장시간 가동 누적 상태
- 캡처카드 드라이버 상태
- GPU/NVENC 드라이버 상태
- OBS가 물고 있는 장치 상태
- Windows 오디오/비디오 장치 스택

권장 운영:

- 장시간 운영 전 PC 재부팅
- 방송 시작 전 OBS/OME 상태 확인
- 지연이 증가하면 PC 재부팅이 가장 확실한 복구 방법

## 원복 방법

고도화 전 원본으로 되돌리려면:

```powershell
Copy-Item -LiteralPath 'D:\Return_server\MBCCB_Return.original_20260520_110615.html' -Destination 'D:\Return_server\MBCCB_Return.html' -Force
```

nginx는 `D:\Return_server\MBCCB_Return.html`을 직접 마운트하고 있으므로, 파일을 덮어쓰면 운영 페이지가 바뀝니다.

## 현재 Docker 확인 명령

```powershell
docker ps
```

OME 재시작:

```powershell
docker restart ome
```

웹 서버 컨테이너 확인:

```powershell
docker inspect mbc-web-server --format '{{json .Mounts}}'
```

## GitHub 업로드 참고

이 작업 환경에는 Git이 PATH에 없고, GitHub CLI(`gh`)만 설치되어 있었습니다.
GitHub CLI 인증이 아직 되어 있지 않아 업로드 전 다음 중 하나가 필요합니다.

```powershell
gh auth login
```

또는 `GH_TOKEN` 환경변수 설정이 필요합니다.
