$ErrorActionPreference = "Stop"

$scriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$onairDir = Resolve-Path -LiteralPath (Join-Path $scriptDir "..")

Set-Location -LiteralPath $onairDir

Write-Host ""
Write-Host "ONAIR를 중지합니다." -ForegroundColor Yellow
docker compose down

Write-Host ""
Write-Host "ONAIR 컨테이너를 중지했습니다." -ForegroundColor Green
Write-Host "기존 MBCCB Return monitoring 컨테이너는 이 스크립트가 건드리지 않습니다."

