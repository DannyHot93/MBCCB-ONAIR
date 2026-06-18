# 문제 해결 순서

영상이 나오지 않을 때는 아래 순서대로 확인합니다. 위에서부터 차례대로 확인하면 원인을 찾기 쉽습니다.

## 1. 컨테이너가 실행 중인지 확인

PowerShell에서 `onair` 폴더로 이동한 뒤 실행합니다.

초보자는 먼저 아래 스크립트를 실행합니다.

```powershell
.\scripts\Status-ONAIR.ps1
```

수동으로 확인하려면 아래 명령을 실행합니다.

```powershell
docker compose ps
```

정상이라면 `onair-ome`, `onair-web`이 `running` 상태입니다.

## 2. ONAIR 웹페이지가 열리는지 확인

브라우저에서 아래 주소를 엽니다.

```text
http://localhost:18080/onair?token=시청토큰
```

페이지가 열리면 웹 서버는 동작 중입니다.

Node.js가 설치되어 있다면 아래 명령으로 웹 라우트와 토큰 보호만 따로 확인할 수 있습니다.

```powershell
cd web
npm run smoke
cd ..
```

성공하면 `ONAIR smoke test passed`가 표시됩니다.

## 3. 상태 API 확인

아래 주소를 엽니다.

```text
http://localhost:18080/api/onair/status
```

상태 의미:

| status | 의미 |
| --- | --- |
| live | ONAIR 수신 중 |
| ready | 서버는 켜져 있고 방송 신호 대기 중 |
| offline | playlist가 오래되었거나 방송이 끊긴 상태 |
| error | OME 또는 playlist 확인 중 오류 |

상태 API는 LL-HLS playlist 내용이 계속 바뀌는지를 보고 OBS 입력 상태를 추정합니다.
playlist가 열리더라도 내용이 오래 바뀌지 않으면 `offline`으로 볼 수 있습니다.

기본 기준은 20초입니다.

```text
ONAIR_STATUS_STALE_SECONDS=20
```

모바일망이나 현장 네트워크가 불안정해서 너무 빨리 `offline`으로 보이면 `.env`에서 이 값을 30초 또는 40초처럼 조금 키운 뒤 ONAIR를 다시 시작합니다.

## 4. OBS 송출 주소 확인

OBS 방송 설정이 아래와 같은지 확인합니다.

```text
서버: rtmp://서버IP:11935/onair
스트림 키: onair
```

`1935`는 기존 Return monitoring에서 쓰는 포트일 수 있으므로 ONAIR에서는 기본적으로 `11935`를 사용합니다.

`.env`의 `ONAIR_OME_HOST_IP`도 확인합니다.

```text
ONAIR_OME_HOST_IP=서버IP
```

내부 테스트만 할 때는 `127.0.0.1`이어도 되지만, 외부 공개 테스트를 할 때는 서버 외부 IP 또는 도메인을 넣는 것을 권장합니다.

## 5. LL-HLS playlist 확인

브라우저에서 아래 주소를 열어봅니다.

```text
http://localhost:13333/onair/onair/master.m3u8
```

텍스트가 보이면 playlist가 생성된 것입니다.

404가 나오면 OBS 송출이 아직 들어오지 않았거나 stream 이름이 다를 수 있습니다.

## 6. 모바일에서만 안 나올 때

확인할 것:

1. 같은 Wi-Fi인지, LTE/5G인지 확인합니다.
2. 외부 LTE/5G라면 공유기 포트 포워딩을 확인합니다.
3. Windows 방화벽에서 `18080`, `11935`, `13333` 포트가 열려 있는지 확인합니다.
4. iPhone Safari는 native HLS로 재생합니다.
5. Android Chrome은 hls.js로 재생합니다.
6. HTTPS가 필요한 환경인지 확인합니다. 1차 구성은 HTTP이며, HTTPS는 나중에 reverse proxy와 인증서로 붙입니다.

관리자 권한 PowerShell에서 방화벽 포트를 열 때는 아래 명령을 사용할 수 있습니다.

```powershell
New-NetFirewallRule -DisplayName "ONAIR Web 18080" -Direction Inbound -Protocol TCP -LocalPort 18080 -Action Allow
New-NetFirewallRule -DisplayName "ONAIR RTMP 11935" -Direction Inbound -Protocol TCP -LocalPort 11935 -Action Allow
New-NetFirewallRule -DisplayName "ONAIR LLHLS 13333" -Direction Inbound -Protocol TCP -LocalPort 13333 -Action Allow
```

확실하지 않음: 일부 모바일 브라우저나 사내망 보안 장비는 HTTP 영상 재생을 제한할 수 있습니다.

## 7. 로그 확인

웹 로그:

```powershell
docker compose logs onair-web
```

OME 로그:

```powershell
docker compose logs onair-ome
```

최근 로그만 한 번에 보려면 아래 스크립트를 실행해도 됩니다.

```powershell
.\scripts\Status-ONAIR.ps1
```

## 8. 기존 Return monitoring 확인

ONAIR를 올린 뒤에도 기존 주소가 그대로 열리는지 확인합니다.

```text
http://221.160.132.103:8000/
```

기존 Return monitoring은 ONAIR와 별도 컨테이너, 별도 포트로 운영해야 합니다.
