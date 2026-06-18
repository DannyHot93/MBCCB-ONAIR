# Windows PC 배포 방법

이 문서는 현재 사용 중인 Windows 웹 서버 PC에서 ONAIR를 실행하는 방법입니다.

## 1. 먼저 알아둘 점

기존 MBCCB Return monitoring은 그대로 둡니다. ONAIR는 별도 폴더, 별도 컨테이너, 별도 포트로 실행합니다.

기존 서비스와 ONAIR의 역할은 아래처럼 나뉩니다.

| 서비스 | 기존 Return monitoring | 새 ONAIR |
| --- | --- | --- |
| 웹 | 기존 nginx | `onair-web` |
| 미디어 서버 | 기존 `ome` | `onair-ome` |
| OBS 입력 | 기존 설정 유지 | `11935` 포트 |
| 시청 방식 | WebRTC | LL-HLS |

## 2. 준비물

- Windows 웹 서버 PC
- Docker Desktop
- 이 저장소 파일
- 외부 접속을 위한 공유기 포트 포워딩 권한

## 3. .env 만들기

PowerShell에서 `onair` 폴더로 이동합니다.

```powershell
cd "저장소경로\onair"
```

`.env.example`을 `.env`로 복사합니다.

```powershell
Copy-Item .env.example .env
```

`.env` 파일에서 아래 값은 반드시 바꿉니다.

```text
ONAIR_ACCESS_TOKEN=시청자용긴토큰
ONAIR_ADMIN_TOKEN=관리자용긴토큰
```

초보자 기준으로는 영어, 숫자, 특수문자를 섞어 길게 만드는 것이 좋습니다.

주의: 시청 주소와 관리자 주소에는 토큰이 포함됩니다. 주소를 전달하면 토큰도 같이 전달되므로 공유 범위를 조심합니다.

## 4. 서버 주소 설정

외부 IP가 `221.160.132.103`이라면 `.env`를 아래처럼 맞춥니다.

```text
ONAIR_PUBLIC_BASE_URL=http://221.160.132.103:18080
ONAIR_LLHLS_PLAYLIST_URL=http://221.160.132.103:13333/onair/onair/master.m3u8
ONAIR_OME_HOST_IP=221.160.132.103
```

서버가 바뀌면 코드 수정 없이 이 값만 바꾸면 됩니다.

## 5. 실행

PowerShell에서 아래 명령을 실행합니다.

초보자는 스크립트 방식을 권장합니다.

```powershell
.\scripts\Start-ONAIR.ps1
```

수동으로 실행하려면 아래 명령을 씁니다.

```powershell
docker compose up -d
```

성공 확인:

```powershell
docker compose ps
```

`onair-ome`, `onair-web`이 `running`이면 1차 성공입니다.

실제 테스트를 진행할 때는 [TEST_CHECKLIST.md](TEST_CHECKLIST.md)를 열어 결과를 하나씩 기록합니다.

상태와 로그를 다시 확인할 때:

```powershell
.\scripts\Status-ONAIR.ps1
```

ONAIR만 중지할 때:

```powershell
.\scripts\Stop-ONAIR.ps1
```

위 중지 스크립트는 기존 MBCCB Return monitoring 컨테이너를 건드리지 않습니다.

## 6. 접속 주소

시청 페이지:

```text
http://서버IP:18080/onair?token=시청자용긴토큰
```

관리자 페이지:

```text
http://서버IP:18080/admin/onair?adminToken=관리자용긴토큰
```

상태 API:

```text
http://서버IP:18080/api/onair/status
```

## 7. 모바일 테스트 방법

### iPhone Safari

1. iPhone에서 Safari를 엽니다.
2. 아래 주소를 입력합니다.

```text
http://서버IP:18080/onair?token=시청자용긴토큰
```

3. OBS 방송이 들어오면 `ONAIR 수신 중`이 표시되는지 확인합니다.
4. 전체화면 버튼을 눌러 가로 화면에서도 영상이 잘 보이는지 확인합니다.

iPhone Safari는 HLS를 기본 지원하므로 별도 플레이어 설치가 필요 없습니다.

### Android Chrome

1. Android 휴대폰에서 Chrome을 엽니다.
2. 아래 주소를 입력합니다.

```text
http://서버IP:18080/onair?token=시청자용긴토큰
```

3. `ONAIR 수신 중`과 영상 재생을 확인합니다.

Android Chrome은 기본 HLS 지원이 제한적일 수 있어 ONAIR 웹에서 `hls.js`로 재생합니다.

### 외부 LTE/5G

1. 휴대폰 Wi-Fi를 끕니다.
2. LTE 또는 5G 상태에서 시청 주소를 엽니다.
3. 영상이 안 나오면 공유기 포트 포워딩과 Windows 방화벽을 확인합니다.

## 8. 공유기 포트 포워딩

외부 모바일 LTE/5G에서 보려면 공유기에서 Windows PC로 아래 포트를 열어야 합니다.

| 외부 포트 | 내부 PC 포트 | 용도 |
| ---: | ---: | --- |
| 18080 | 18080 | ONAIR 웹 |
| 11935 | 11935 | OBS RTMP 입력 |
| 13333 | 13333 | LL-HLS HTTP 재생 |

OME 관리자 API 포트는 현재 구성에서 외부에 열지 않습니다.
OME LL-HLS TLS 포트도 1차 구성에서는 열지 않습니다. HTTPS가 필요하면 나중에 reverse proxy와 인증서를 붙입니다.

## 9. Windows 방화벽 확인

외부 휴대폰에서 접속이 안 되면 Windows 방화벽이 포트를 막고 있을 수 있습니다.

관리자 권한 PowerShell에서 아래 명령으로 ONAIR용 포트를 열 수 있습니다.

```powershell
New-NetFirewallRule -DisplayName "ONAIR Web 18080" -Direction Inbound -Protocol TCP -LocalPort 18080 -Action Allow
New-NetFirewallRule -DisplayName "ONAIR RTMP 11935" -Direction Inbound -Protocol TCP -LocalPort 11935 -Action Allow
New-NetFirewallRule -DisplayName "ONAIR LLHLS 13333" -Direction Inbound -Protocol TCP -LocalPort 13333 -Action Allow
```

이 명령은 Windows 방화벽 규칙을 추가합니다. 기존 MBCCB Return monitoring 설정은 변경하지 않습니다.

## 10. LL-HLS 주소 확인

OBS 송출이 시작된 뒤 브라우저에서 아래 주소를 열어봅니다.

```text
http://서버IP:13333/onair/onair/master.m3u8
```

성공하면 영상이 아니라 여러 줄의 텍스트가 보입니다. 이 텍스트가 LL-HLS playlist입니다.

## 11. 서버 교체 시 해야 할 일

나중에 더 좋은 서버로 바뀌면 아래만 옮기면 됩니다.

1. 새 서버에 Docker Desktop 또는 Docker 설치
2. 저장소 복사
3. `onair/.env` 복사 또는 새로 작성
4. 새 서버 IP 또는 도메인으로 `.env` 주소 변경
5. 공유기 포트 포워딩 변경
6. OBS 송출 주소 변경

코드 수정은 하지 않는 것이 목표입니다.
