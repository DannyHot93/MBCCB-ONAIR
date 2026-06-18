# 처음 시작하기

이 문서는 ONAIR를 처음 켜는 사람이 가장 먼저 보면 되는 순서입니다.

기존 **MBCCB Return monitoring**은 건드리지 않습니다. ONAIR는 이 `onair/` 폴더 안에서 별도 컨테이너와 별도 포트로 실행합니다.

## 1. 지금 하는 일이 무엇인가요?

OBS 화면을 ONAIR용 OME로 보내고, OME가 모바일 브라우저용 LL-HLS 영상으로 바꿉니다.

```text
OBS -> OME -> LL-HLS -> ONAIR 웹
```

## 2. 먼저 Docker Desktop을 켭니다

Windows 웹 서버 PC에서 Docker Desktop을 실행합니다.

Docker Desktop이 완전히 켜질 때까지 기다립니다. 보통 화면 아래쪽에 Docker 아이콘이 안정적으로 표시됩니다.

## 3. PowerShell을 엽니다

Windows 시작 메뉴에서 `PowerShell`을 검색해서 실행합니다.

그 다음 `onair` 폴더로 이동합니다.

```powershell
cd "저장소경로\onair"
```

예시:

```powershell
cd "D:\MBCCB ONAIR\onair"
```

## 4. .env 파일을 만듭니다

처음 한 번만 실행합니다.

```powershell
Copy-Item .env.example .env
```

그 다음 `.env` 파일을 메모장으로 열고 아래 두 줄을 바꿉니다.

```text
ONAIR_ACCESS_TOKEN=시청자용긴토큰
ONAIR_ADMIN_TOKEN=관리자용긴토큰
```

예시 토큰을 그대로 쓰면 안 됩니다. 실제 운영 전에는 새 토큰으로 바꿉니다.

주의: `?token=...`이 들어간 시청 주소를 다른 사람에게 보내면 토큰도 같이 전달됩니다. 시청 링크는 필요한 사람에게만 공유합니다.
관리자 주소의 `?adminToken=...`은 더 민감하므로 공개 채팅방이나 단체 문자에 올리지 않습니다.

## 5. ONAIR를 실행합니다

초보자는 아래 스크립트 실행을 권장합니다.

```powershell
.\scripts\Start-ONAIR.ps1
```

직접 Docker Compose 명령을 입력해도 됩니다.

```powershell
docker compose up -d
```

성공했는지 확인합니다.

```powershell
docker compose ps
```

`onair-ome`, `onair-web`이 `running` 또는 `Up`으로 보이면 성공입니다.

상태를 다시 보고 싶을 때는 아래를 실행합니다.

```powershell
.\scripts\Status-ONAIR.ps1
```

ONAIR만 중지하고 싶을 때는 아래를 실행합니다. 기존 MBCCB Return monitoring은 건드리지 않습니다.

```powershell
.\scripts\Stop-ONAIR.ps1
```

선택 사항으로, Node.js가 설치되어 있다면 웹 기본 동작만 먼저 검사할 수 있습니다.

```powershell
cd web
npm run smoke
cd ..
```

성공하면 `ONAIR smoke test passed`가 표시됩니다.

## 6. ONAIR 페이지를 엽니다

Windows PC 안에서 먼저 확인합니다.

```text
http://localhost:18080/onair?token=시청자용긴토큰
```

외부 휴대폰에서 볼 때는 `localhost` 대신 서버 IP를 넣습니다.

```text
http://서버IP:18080/onair?token=시청자용긴토큰
```

## 7. OBS를 설정합니다

OBS에서 아래 메뉴로 이동합니다.

```text
설정 -> 방송
```

아래처럼 입력합니다.

```text
서비스: 사용자 지정
서버: rtmp://서버IP:11935/onair
스트림 키: onair
```

Windows 웹 서버 PC 안에서 내부 테스트만 할 때는 서버 주소를 이렇게 쓸 수 있습니다.

```text
rtmp://127.0.0.1:11935/onair
```

## 8. 성공하면 무엇이 보이나요?

OBS에서 `방송 시작`을 누르면 ONAIR 페이지에 아래 문구가 보입니다.

```text
ONAIR 수신 중
```

아직 OBS가 송출하지 않으면 아래 문구가 보일 수 있습니다.

```text
방송 신호 준비 중
```

네트워크나 송출 문제가 있으면 아래 문구가 보일 수 있습니다.

```text
ONAIR 수신 불가
```

## 9. 다음에 볼 문서

- 자세한 배포 방법: [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md)
- OBS 설정 자세히 보기: [docs/OBS_SETUP.md](docs/OBS_SETUP.md)
- 안 나올 때 확인 순서: [docs/TROUBLESHOOTING.md](docs/TROUBLESHOOTING.md)
- 실제 테스트 기록표: [docs/TEST_CHECKLIST.md](docs/TEST_CHECKLIST.md)
- 보안과 권리 확인: [docs/SECURITY.md](docs/SECURITY.md)
