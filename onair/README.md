# ONAIR 모바일 시청 서비스

이 폴더는 기존 **MBCCB Return monitoring**을 건드리지 않고, 별도의 **ONAIR 모바일 시청 서비스**를 추가하기 위한 독립 구성입니다.

처음 실행하는 경우에는 먼저 [START_HERE.md](START_HERE.md)를 열어 순서대로 진행합니다.

현재 목표 구조는 아래와 같습니다.

```text
OBS
-> OME, OvenMediaEngine
-> LL-HLS
-> ONAIR 웹
```

## 중요한 원칙

- 기존 Return monitoring 파일, 라우트, nginx, OME 컨테이너는 바꾸지 않습니다.
- ONAIR는 `onair/` 폴더 안에서 별도 Docker Compose로 실행합니다.
- 기존 서비스와 충돌하지 않도록 ONAIR 전용 포트를 씁니다.
- 실제 방송을 외부에 공개하기 전에는 저작권, 송출권, 초상권, 지역 제한, 광고/음악 권리를 반드시 확인해야 합니다.

## 기본 포트

| 용도 | 포트 | 설명 |
| --- | ---: | --- |
| ONAIR 웹 | 18080 | 모바일 브라우저가 접속하는 페이지 |
| ONAIR RTMP 입력 | 11935 | OBS가 OME로 송출하는 포트 |
| ONAIR LL-HLS 출력 | 13333 | 브라우저가 영상을 가져오는 HTTP 포트 |

기존 Return monitoring에서 쓰는 `8000`, `1935`, `3333`과 겹치지 않도록 일부러 다른 포트를 사용합니다.

## 빠른 시작

1. Windows 웹 서버 PC에서 Docker Desktop을 실행합니다.
2. 이 저장소의 `onair` 폴더로 이동합니다.
3. `.env.example`을 `.env`로 복사합니다.
4. `.env`에서 토큰 값을 바꿉니다.
5. 아래 명령을 실행합니다.

초보자는 이 스크립트를 권장합니다.

```powershell
.\scripts\Start-ONAIR.ps1
```

또는 Docker Compose 명령을 직접 실행할 수 있습니다.

```powershell
docker compose up -d
```

성공하면 브라우저에서 아래 주소를 엽니다.

```text
http://localhost:18080/onair?token=시청자용긴토큰
```

외부 모바일에서 접속할 때는 `localhost` 대신 Windows 웹 서버 PC의 외부 IP 또는 도메인을 사용합니다.

## OBS 송출 주소

OBS 설정에서 아래처럼 입력합니다.

```text
서버: rtmp://서버IP:11935/onair
스트림 키: onair
```

예시:

```text
rtmp://221.160.132.103:11935/onair
```

## 주요 화면

- `/onair`: ONAIR 시청 페이지로 이동
- `/watch`: ONAIR 시청 페이지
- `/api/onair/status`: ONAIR 상태 JSON
- `/admin/onair`: 관리자 상태 페이지

관리자 페이지 예시:

```text
http://localhost:18080/admin/onair?adminToken=관리자용긴토큰
```

## 문서

- [START_HERE.md](START_HERE.md): 처음 실행할 때 보는 짧은 순서
- [OBS_SETUP.md](docs/OBS_SETUP.md): OBS 설정 방법
- [DEPLOYMENT.md](docs/DEPLOYMENT.md): Windows PC 배포 방법
- [SECURITY.md](docs/SECURITY.md): 토큰, 보안, 권리 확인
- [CDN_EXPANSION.md](docs/CDN_EXPANSION.md): 나중에 CDN을 붙이는 방법
- [TROUBLESHOOTING.md](docs/TROUBLESHOOTING.md): 안 나올 때 확인 순서
- [TEST_CHECKLIST.md](docs/TEST_CHECKLIST.md): Windows PC에서 실제 테스트할 때 체크하는 표
- [IMPLEMENTATION_STATUS.md](docs/IMPLEMENTATION_STATUS.md): 현재 구현/검증 상태 요약

## 운영 스크립트

| 스크립트 | 용도 |
| --- | --- |
| `scripts/Start-ONAIR.ps1` | ONAIR 컨테이너 시작 |
| `scripts/Status-ONAIR.ps1` | 컨테이너 상태와 최근 로그 확인 |
| `scripts/Stop-ONAIR.ps1` | ONAIR 컨테이너 중지 |

이 스크립트들은 `onair/` 안의 Docker Compose만 다룹니다. 기존 MBCCB Return monitoring 컨테이너는 건드리지 않습니다.

## OME Docker 이미지

ONAIR는 공식 OME Docker 이미지인 `ovenmedialabs/ovenmediaengine:latest`를 사용합니다.

OME 설정 파일은 컨테이너 안의 아래 경로로 읽힙니다.

```text
/opt/ovenmediaengine/bin/origin_conf/Server.xml
```

1차 운영은 인증서 없이 HTTP로 시작합니다. HTTPS가 필요해지면 `proxy/nginx.conf.example`을 참고해 별도 reverse proxy와 인증서를 붙이는 방식으로 확장합니다.

## 웹 기본 동작 테스트

Node.js가 설치된 환경에서는 Docker를 띄우기 전에 ONAIR 웹 라우트와 토큰 보호를 빠르게 확인할 수 있습니다.

```powershell
cd web
npm run smoke
```

성공하면 `ONAIR smoke test passed`가 표시됩니다. 이 테스트는 OBS 송출이나 실제 LL-HLS 재생까지 확인하지는 않습니다.
대신 `/onair`, `/watch`, `/admin/onair` 접근 보호와 `/api/onair/status`의 기본 live/offline 판정은 확인합니다.
