param(
    [string]$RepoName = "mbccb-return-pgm-monitoring",
    [switch]$Public
)

$ErrorActionPreference = "Stop"

$gh = "C:\Program Files\GitHub CLI\gh.exe"
if (-not (Test-Path -LiteralPath $gh)) {
    throw "GitHub CLI not found: $gh"
}

& $gh auth status *> $null
if ($LASTEXITCODE -ne 0) {
    throw "GitHub CLI is not logged in. Run: gh auth login"
}

$owner = (& $gh api user --jq .login).Trim()
if (-not $owner) {
    throw "Could not resolve GitHub username."
}

$visibility = if ($Public) { "public" } else { "private" }
$repoFullName = "$owner/$RepoName"

$repoExists = $false
try {
    & $gh repo view $repoFullName *> $null
    if ($LASTEXITCODE -eq 0) {
        $repoExists = $true
    }
}
catch {
    $repoExists = $false
}

if (-not $repoExists) {
    $privateValue = if ($Public) { "false" } else { "true" }
    & $gh api user/repos `
        -f "name=$RepoName" `
        -f "private=$privateValue" `
        -f "description=MBC Chungbuk Return PGM and intercom monitoring system archive" *> $null

    if ($LASTEXITCODE -ne 0) {
        throw "Failed to create repository: $repoFullName"
    }
}

$root = (Resolve-Path -LiteralPath ".").Path
$files = Get-ChildItem -LiteralPath $root -Recurse -File |
    Where-Object {
        $_.FullName -notmatch "\\\.git\\" -and
        $_.Name -ne ".DS_Store"
    }

foreach ($file in $files) {
    $relative = $file.FullName.Substring($root.Length).TrimStart("\", "/").Replace("\", "/")
    $apiPath = (($relative -split "/") | ForEach-Object { [System.Uri]::EscapeDataString($_) }) -join "/"

    $bytes = [System.IO.File]::ReadAllBytes($file.FullName)
    $content = [Convert]::ToBase64String($bytes)

    $body = @{
        message = "Upload $relative"
        content = $content
    }

    try {
        $existingJson = & $gh api "repos/$repoFullName/contents/$apiPath" 2>$null
        if ($LASTEXITCODE -eq 0 -and $existingJson) {
            $existing = $existingJson | ConvertFrom-Json
            if ($existing.sha) {
                $body.sha = $existing.sha
                $body.message = "Update $relative"
            }
        }
    }
    catch {}

    $tmp = New-TemporaryFile
    try {
        $json = $body | ConvertTo-Json -Depth 5
        $utf8NoBom = New-Object System.Text.UTF8Encoding($false)
        [System.IO.File]::WriteAllText($tmp.FullName, $json, $utf8NoBom)
        & $gh api -X PUT "repos/$repoFullName/contents/$apiPath" --input $tmp.FullName *> $null
        if ($LASTEXITCODE -ne 0) {
            throw "Failed to upload $relative"
        }
        Write-Host "Uploaded: $relative"
    }
    finally {
        Remove-Item -LiteralPath $tmp.FullName -Force -ErrorAction SilentlyContinue
    }
}

Write-Host ""
Write-Host "Done: https://github.com/$repoFullName"
