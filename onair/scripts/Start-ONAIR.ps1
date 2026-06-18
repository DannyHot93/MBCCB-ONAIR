$ErrorActionPreference = "Stop"

$scriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$onairDir = Resolve-Path -LiteralPath (Join-Path $scriptDir "..")

Set-Location -LiteralPath $onairDir

Write-Host ""
Write-Host "ONAIR 시작 준비" -ForegroundColor Cyan
Write-Host "현재 폴더: $onairDir"

if (-not (Get-Command docker -ErrorAction SilentlyContinue)) {
    Write-Host ""
    Write-Host "Docker 명령을 찾을 수 없습니다." -ForegroundColor Red
    Write-Host "먼저 Windows에서 Docker Desktop을 실행하고, Docker가 완전히 켜졌는지 확인하세요."
    exit 1
}

if (-not (Test-Path -LiteralPath ".env")) {
    Write-Host ""
    Write-Host ".env 파일이 없어 .env.example을 복사합니다." -ForegroundColor Yellow
    Copy-Item -LiteralPath ".env.example" -Destination ".env"
    Write-Host ""
    Write-Host "중요: 메모장으로 onair\.env 파일을 열고 아래 값을 실제 토큰으로 바꾼 뒤 다시 실행하세요." -ForegroundColor Yellow
    Write-Host "  ONAIR_ACCESS_TOKEN=시청자용긴토큰"
    Write-Host "  ONAIR_ADMIN_TOKEN=관리자용긴토큰"
    Write-Host ""
    Write-Host "예시 토큰(change-this...) 그대로 운영하면 안 됩니다."
    exit 1
}

Write-Host ""
Write-Host "Docker Compose로 ONAIR를 시작합니다." -ForegroundColor Cyan
docker compose up -d

Write-Host ""
Write-Host "현재 컨테이너 상태:" -ForegroundColor Cyan
docker compose ps

Write-Host ""
Write-Host "다음 확인 주소:" -ForegroundColor Green
Write-Host "  시청 페이지: http://localhost:18080/onair?token=시청자용긴토큰"
Write-Host "  관리자 페이지: http://localhost:18080/admin/onair?adminToken=관리자용긴토큰"
Write-Host "  상태 API: http://localhost:18080/api/onair/status"
Write-Host ""
Write-Host "실제 토큰은 onair\.env에 적은 값으로 바꿔서 접속하세요."

