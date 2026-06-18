# ONAIR 구현 상태

이 문서는 현재 저장소 기준으로 무엇이 준비되었고, 무엇을 Windows 웹 서버 PC에서 더 확인해야 하는지 정리합니다.

## 구현 완료된 항목

| 항목 | 현재 상태 | 근거 |
| --- | --- | --- |
| 기존 Return monitoring 분리 | ONAIR는 `onair/` 아래 별도 구성 | 기존 `site/`, `infra/` 파일 수정 없음 |
| OME Docker Compose | 구성 파일 작성됨 | `onair/docker-compose.yml` |
| OME 공식 이미지 | 공식 이미지 사용 | `ovenmedialabs/ovenmediaengine:latest` |
| OBS RTMP 입력 | ONAIR 전용 포트 설계 | 외부 `11935` -> 컨테이너 `1935` |
| LL-HLS 출력 | ONAIR 전용 HTTP 포트 설계 | 외부 `13333` -> 컨테이너 `3333` |
| ONAIR 웹 | Node.js 웹 서버 작성됨 | `onair/web/server.js` |
| `/onair`, `/watch` | 라우트 구현됨 | 토큰 검사 후 시청 화면 제공 |
| `/api/onair/status` | 상태 API 구현됨 | playlist 접근과 내용 변경 기준 상태 반환 |
| `/admin/onair` | 관리자 페이지 구현됨 | 관리자 토큰 필요 |
| 접근제어 | 환경변수 기반 구현됨 | `ONAIR_ENABLE_AUTH`, `ONAIR_ACCESS_TOKEN`, `ONAIR_ADMIN_TOKEN` |
| 모바일 플레이어 | native HLS + hls.js fallback 구현됨 | `onair/web/public/onair.js` |
| 운영 문서 | 초보자용 문서 작성됨 | `README`, `START_HERE`, `docs/` |
| CDN 확장 문서 | 문서만 작성됨 | `docs/CDN_EXPANSION.md` |
| 테스트 체크리스트 | 현장 검증표 작성됨 | `docs/TEST_CHECKLIST.md` |

## 이 환경에서 검증한 항목

| 검증 | 결과 |
| --- | --- |
| JavaScript 문법 검사 | 통과 |
| OME `Server.xml` XML 형식 검사 | 통과 |
| ONAIR 웹 smoke test | 통과 |
| `/onair` 토큰 보호 | 통과 |
| `/watch` 토큰 보호 | 통과 |
| `/admin/onair` 관리자 토큰 보호 | 통과 |
| `/api/onair/status` 기본 JSON 응답 | 통과 |
| `/api/onair/status` live/offline 판정 | 통과 |

실행한 대표 명령:

```powershell
npm run smoke
```

성공 메시지:

```text
ONAIR smoke test passed
```

## Windows 웹 서버 PC에서 아직 확인해야 하는 항목

아래 항목은 현재 작업 환경에 Docker Desktop, OBS, 실제 모바일 기기, 운영 네트워크가 없어 아직 완료로 말할 수 없습니다.

| 항목 | 확인 방법 |
| --- | --- |
| 기존 Return monitoring 정상 동작 | 기존 운영 주소와 기존 OBS 송출 확인 |
| ONAIR Docker Compose 실행 | `.\scripts\Start-ONAIR.ps1` 또는 `docker compose up -d` |
| OME 컨테이너 실제 기동 | `docker compose ps`, `docker compose logs onair-ome` |
| OBS RTMP 송출 | OBS 서버 `rtmp://서버IP:11935/onair`, 스트림 키 `onair` |
| LL-HLS playlist 생성 | `http://서버IP:13333/onair/onair/master.m3u8` |
| iPhone Safari 재생 | Safari에서 ONAIR 시청 주소 접속 |
| Android Chrome 재생 | Chrome에서 ONAIR 시청 주소 접속 |
| LTE/5G 외부 접속 | 휴대폰 Wi-Fi 끄고 접속 |
| OBS 송출 중단 표시 | 송출 중단 후 `ONAIR 수신 불가` 또는 `방송 신호 준비 중` 확인 |

현장 검증은 [TEST_CHECKLIST.md](TEST_CHECKLIST.md)를 기준으로 진행합니다.

## 상태 API 참고

`/api/onair/status`는 LL-HLS playlist 파일이 열리는지만 보는 것이 아니라, playlist 내용이 계속 새로 바뀌는지도 확인합니다.

기본값은 20초입니다.

```text
ONAIR_STATUS_STALE_SECONDS=20
```

즉, playlist가 20초 넘게 바뀌지 않으면 OBS 입력이 멈춘 것으로 보고 `offline`으로 추정합니다. 모바일망이 불안정한 현장에서는 이 값을 조금 크게 조정할 수 있습니다.

## 현재 확실하지 않음

- 실제 Windows 웹 서버 PC의 Docker Desktop 설치 상태
- 실제 운영 PC의 방화벽 규칙
- 공유기 포트 포워딩 상태
- 실제 외부 IP 또는 도메인
- HTTPS 인증서 적용 여부
- 실제 모바일망에서 HTTP LL-HLS가 제한 없이 재생되는지 여부

## 변경 범위

현재 ONAIR 작업은 `onair/` 내부에만 추가되어 있습니다.

기존 MBCCB Return monitoring 관련 파일은 수정하지 않았습니다.
