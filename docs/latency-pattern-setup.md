# Latency Pattern Setup

픽셀 패턴 방식은 OBS 영상 안에 작은 시간 패턴을 넣고, 외부 시청자 브라우저가 그 패턴을 읽어 지연시간을 계산하는 방식입니다.

## 파일

- `site/latency_pattern.html`
  - OBS 브라우저 소스로 추가할 패턴 생성 파일입니다.
- `site/MBCCB_Return.html`
  - 외부 시청자가 보는 페이지입니다. 영상 좌측 상단의 패턴을 읽어 오버레이의 `지연` 값을 갱신합니다.

## OBS 설정

1. GitHub 최신본을 운영 PC로 받습니다.
2. `site/latency_pattern.html`을 운영 PC의 `D:\Return_server\latency_pattern.html`로 복사합니다.
3. OBS에서 소스 추가 버튼을 누르고 `브라우저` 소스를 추가합니다.
4. 이름은 `Latency Pattern`으로 지정합니다.
5. 가능하면 `로컬 파일`을 선택하고 아래 파일을 지정합니다.

```text
D:\Return_server\latency_pattern.html
```

6. 브라우저 소스 크기를 아래처럼 설정합니다.

```text
너비: 440
높이: 24
```

7. 이 소스를 OBS 화면의 좌측 상단, `X=0`, `Y=0` 위치에 둡니다.
8. 크기를 줄이거나 늘리지 말고 원본 크기 그대로 둡니다.

## 운영 페이지 반영

`site/MBCCB_Return.html`을 기존 운영 파일 위치로 복사합니다.

```powershell
Copy-Item -LiteralPath '저장소경로\site\MBCCB_Return.html' -Destination 'D:\Return_server\MBCCB_Return.html' -Force
```

## 확인

OBS 송출 후 외부 웹에서 방송을 재생합니다.

- 성공: `지연 1.23초`처럼 초 단위 값이 표시됩니다.
- 패턴 위치가 틀림: `프레임 정보 없음` 또는 `패턴 없음` 상태가 됩니다.
- 브라우저가 영상 캡처를 막음: `캡처 불가`가 표시됩니다.
- 패턴이 압축/스케일링으로 깨짐: `인식 실패`가 표시됩니다.

## 주의

- OBS 운영 PC와 시청자 기기의 시간이 자동 동기화되어 있어야 값이 정확합니다.
- 이 방식은 패턴이 반드시 영상과 함께 송출되어야 합니다.
- 패턴 위치는 현재 좌측 상단 기준으로 고정되어 있습니다.
