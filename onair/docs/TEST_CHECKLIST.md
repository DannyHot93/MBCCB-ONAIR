# ONAIR 테스트 체크리스트

이 문서는 Windows 웹 서버 PC에서 실제로 ONAIR를 켠 뒤 하나씩 확인하는 표입니다.

현재 구현/검증 상태를 먼저 보려면 [IMPLEMENTATION_STATUS.md](IMPLEMENTATION_STATUS.md)를 확인합니다.

체크 방법은 간단합니다.

1. 왼쪽부터 차례대로 진행합니다.
2. 성공하면 `결과` 칸에 `성공`이라고 적습니다.
3. 실패하면 `결과` 칸에 `실패`라고 적고, `메모` 칸에 보이는 오류를 적습니다.
4. 실패한 항목이 있으면 다음 단계로 넘어가기 전에 [TROUBLESHOOTING.md](TROUBLESHOOTING.md)를 확인합니다.

## 1. 기존 Return monitoring 영향 확인

ONAIR를 켜기 전과 켠 후 모두 확인합니다. 기존 서비스가 깨지면 ONAIR를 먼저 중지하고 원인을 확인해야 합니다.

| 확인 항목 | 확인 방법 | 기대 결과 | 결과 | 메모 |
| --- | --- | --- | --- | --- |
| 기존 Return monitoring 페이지 | `http://221.160.132.103:8000/` 접속 | 기존 화면이 그대로 열림 |  |  |
| 기존 Return monitoring OBS 송출 | 기존 OBS 설정 그대로 송출 | 기존 모니터링 영상/오디오 정상 |  |  |
| 기존 OME 포트 | 기존 WebRTC `3333` 재생 확인 | 기존 서비스 영향 없음 |  |  |

확실하지 않음: 실제 운영 주소와 포트는 현장 Windows PC 설정이 다를 수 있습니다. 현장 값이 다르면 현장 값을 기준으로 확인합니다.

## 2. ONAIR Docker Compose 실행 확인

PowerShell에서 `onair` 폴더로 이동합니다.

```powershell
cd "저장소경로\onair"
```

선택 사항: Node.js가 설치되어 있으면 웹 라우트와 토큰 보호를 먼저 검사합니다.

```powershell
cd web
npm run smoke
cd ..
```

| 확인 항목 | 확인 방법 | 기대 결과 | 결과 | 메모 |
| --- | --- | --- | --- | --- |
| 웹 smoke test | `npm run smoke` | `ONAIR smoke test passed` |  |  |

실행:

```powershell
.\scripts\Start-ONAIR.ps1
```

수동 실행:

```powershell
docker compose up -d
```

상태 확인:

```powershell
.\scripts\Status-ONAIR.ps1
```

수동 확인:

```powershell
docker compose ps
```

| 확인 항목 | 확인 방법 | 기대 결과 | 결과 | 메모 |
| --- | --- | --- | --- | --- |
| `onair-ome` 컨테이너 | `docker compose ps` | `running` 또는 `Up` |  |  |
| `onair-web` 컨테이너 | `docker compose ps` | `running` 또는 `Up` |  |  |
| ONAIR 웹 포트 | `http://localhost:18080/onair?token=시청토큰` | ONAIR 페이지 열림 |  |  |
| 관리자 페이지 보호 | `http://localhost:18080/admin/onair` | 토큰 없으면 거부됨 |  |  |
| 관리자 페이지 접속 | `http://localhost:18080/admin/onair?adminToken=관리자토큰` | 관리자 화면 열림 |  |  |

## 3. OBS 송출 확인

OBS 방송 설정:

```text
서버: rtmp://서버IP:11935/onair
스트림 키: onair
```

내부 테스트라면:

```text
서버: rtmp://127.0.0.1:11935/onair
스트림 키: onair
```

| 확인 항목 | 확인 방법 | 기대 결과 | 결과 | 메모 |
| --- | --- | --- | --- | --- |
| OBS 방송 시작 | OBS에서 `방송 시작` 클릭 | 오류 없이 송출 시작 |  |  |
| OME 입력 추정 | `/api/onair/status` 확인 | `status`가 `live` 또는 준비 상태에서 live로 변경 |  |  |
| LL-HLS playlist | `http://서버IP:13333/onair/onair/master.m3u8` 접속 | 여러 줄의 playlist 텍스트 표시 |  |  |

## 4. ONAIR 웹 재생 확인

시청 주소:

```text
http://서버IP:18080/onair?token=시청토큰
```

| 확인 항목 | 확인 방법 | 기대 결과 | 결과 | 메모 |
| --- | --- | --- | --- | --- |
| `/onair` 라우트 | `/onair?token=...` 접속 | `/watch` 화면으로 이동 또는 시청 화면 표시 |  |  |
| `/watch` 라우트 | `/watch?token=...` 접속 | ONAIR 시청 화면 표시 |  |  |
| LIVE 표시 | 화면 상단 확인 | `LIVE` 표시 |  |  |
| 준비 상태 | OBS 송출 전 확인 | `방송 신호 준비 중` 표시 |  |  |
| 수신 상태 | OBS 송출 중 확인 | `ONAIR 수신 중` 표시 |  |  |
| 오류 상태 | OBS 송출 중단 후 확인 | `ONAIR 수신 불가` 또는 `방송 신호 준비 중` 표시 |  |  |
| 다시 연결 | `다시 연결` 버튼 클릭 | 재연결 시도 |  |  |
| 전체화면 | `전체화면` 버튼 클릭 | 전체화면 전환 |  |  |
| 음소거 | `음소거` 버튼 클릭 | 음소거/해제 전환 |  |  |

## 5. 모바일 브라우저 확인

| 확인 항목 | 확인 방법 | 기대 결과 | 결과 | 메모 |
| --- | --- | --- | --- | --- |
| iPhone Safari | Safari에서 시청 주소 접속 | native HLS 재생 |  |  |
| Android Chrome | Chrome에서 시청 주소 접속 | hls.js fallback 재생 |  |  |
| 세로 화면 | 휴대폰 세로로 보기 | 버튼과 글자가 겹치지 않음 |  |  |
| 가로 화면 | 휴대폰 가로로 보기 | 영상이 잘 보임 |  |  |
| LTE/5G 외부 접속 | Wi-Fi 끄고 접속 | 외부망에서도 재생 |  |  |
| Windows 방화벽 | `18080`, `11935`, `13333` 인바운드 확인 | 필요한 포트 허용 |  |  |
| HTTPS 필요 여부 | 운영 환경 확인 | 1차는 HTTP, 필요 시 proxy/인증서 별도 검토 |  |  |

## 6. 상태 API 확인

상태 API:

```text
http://서버IP:18080/api/onair/status
```

| 확인 항목 | 확인 방법 | 기대 결과 | 결과 | 메모 |
| --- | --- | --- | --- | --- |
| service | JSON 확인 | `ONAIR` |  |  |
| status | JSON 확인 | `live`, `ready`, `offline`, `error` 중 하나 |  |  |
| OME 접근 여부 | `omeReachable` 확인 | true 또는 false 표시 |  |  |
| playlist 접근 여부 | `playlistReachable` 확인 | true 또는 false 표시 |  |  |
| 최근 세그먼트 시간 | `lastSegmentUpdatedAt` 확인 | live일 때 시간 표시 |  |  |
| 세그먼트 갱신 기준 | `.env`의 `ONAIR_STATUS_STALE_SECONDS` 확인 | 기본 20초 또는 현장 기준값 |  |  |
| OBS 입력 추정 | `obsInput` 확인 | 추정 상태와 이유 표시 |  |  |
| 마지막 오류 | `lastError` 확인 | 오류가 없으면 null |  |  |
| 서버 시간 | `serverTime` 확인 | 현재 서버 시간 표시 |  |  |

참고: 상태 API는 LL-HLS playlist 내용이 바뀌는지를 보고 입력 상태를 추정합니다. OBS가 멈춰 playlist가 더 이상 바뀌지 않으면 시간이 지나며 `offline`으로 추정될 수 있습니다.

## 7. 보안 확인

| 확인 항목 | 확인 방법 | 기대 결과 | 결과 | 메모 |
| --- | --- | --- | --- | --- |
| 시청 토큰 없음 | `/watch` 접속 | `401` 또는 접근 거부 |  |  |
| 시청 토큰 있음 | `/watch?token=시청토큰` 접속 | 시청 화면 표시 |  |  |
| 관리자 토큰 없음 | `/admin/onair` 접속 | `401` 또는 접근 거부 |  |  |
| 관리자 토큰 있음 | `/admin/onair?adminToken=관리자토큰` 접속 | 관리자 화면 표시 |  |  |
| 실제 토큰 관리 | `.env` 확인 | 실제 토큰은 `.env`에만 있음 |  |  |
| 토큰 링크 공유 주의 | 시청/관리자 URL 확인 | 필요한 사람에게만 공유 |  |  |
| 권리 확인 | 방송 공개 전 확인 | 송출권/저작권/지역 제한 확인 완료 |  |  |

## 8. 테스트 결과 요약

아래는 최종 보고할 때 그대로 쓰기 위한 요약 칸입니다.

```text
테스트한 항목:
- 

테스트하지 못한 항목:
- 

확실하지 않음:
- 

발견한 문제:
- 

다음 조치:
- 
```
