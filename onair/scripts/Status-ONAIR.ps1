$ErrorActionPreference = "Stop"

$scriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$onairDir = Resolve-Path -LiteralPath (Join-Path $scriptDir "..")

Set-Location -LiteralPath $onairDir

Write-Host ""
Write-Host "ONAIR 컨테이너 상태" -ForegroundColor Cyan
docker compose ps

Write-Host ""
Write-Host "최근 onair-web 로그" -ForegroundColor Cyan
docker compose logs --tail 50 onair-web

Write-Host ""
Write-Host "최근 onair-ome 로그" -ForegroundColor Cyan
docker compose logs --tail 50 onair-ome

Write-Host ""
Write-Host "상태 API 확인 주소:" -ForegroundColor Green
Write-Host "  http://localhost:18080/api/onair/status"

