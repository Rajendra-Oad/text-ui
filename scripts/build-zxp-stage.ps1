<#
  Builds a clean, signing-ready production staging directory for Tyvani (com.rajendraoad.textui).
  Copies an explicit allowlist of runtime files only. Strictly excludes .debug, secrets, dev scripts,
  tests, markdown docs, OS junk, user data, and symlinks/reparse points.

  Usage:
    powershell -ExecutionPolicy Bypass -File .\scripts\build-zxp-stage.ps1
#>
param(
    [string]$OutputDir = ''
)
$ErrorActionPreference = 'Stop'

$workspace = Split-Path -Parent $PSScriptRoot
$source    = Join-Path $workspace 'extension'
if (-not $OutputDir) {
    $OutputDir = Join-Path $workspace 'dist\zxp-stage'
}

# 1. Verify ES3 host script safety before staging
if (Get-Command node -ErrorAction SilentlyContinue) {
    Write-Output 'Running ES3 compatibility check...'
    & node (Join-Path $workspace 'scripts\check-es3.js')
    if ($LASTEXITCODE -ne 0) { throw "ES3 check failed (exit $LASTEXITCODE)." }
}

# 2. Clean target staging directory
if (Test-Path -LiteralPath $OutputDir) {
    Remove-Item -LiteralPath $OutputDir -Recurse -Force
}
New-Item -ItemType Directory -Force -Path $OutputDir | Out-Null

# 3. Explicit production runtime allowlist
$exactFiles = @(
    'index.html',
    'CSXS\manifest.xml',
    'css\studio.css',
    'js\panel.js',
    'js\presets.js',
    'js\presets.user.js',
    'js\fonts-data.js',
    'js\inventory-data.js',
    'host\ae\index.jsx',
    'host\ppro\index.jsx',
    'jsx\bootstrap.jsx',
    'lib\CSInterface.js'
)

foreach ($rel in $exactFiles) {
    $srcFile = Join-Path $source $rel
    if (-not (Test-Path -LiteralPath $srcFile)) {
        throw "Required runtime file missing: $srcFile"
    }
    $dstFile = Join-Path $OutputDir $rel
    New-Item -ItemType Directory -Force -Path (Split-Path -Parent $dstFile) | Out-Null
    Copy-Item -LiteralPath $srcFile -Destination $dstFile -Force
}

$jsDirs = @('js\core', 'js\services', 'js\ui')
foreach ($relDir in $jsDirs) {
    $srcDir = Join-Path $source $relDir
    if (-not (Test-Path -LiteralPath $srcDir)) {
        throw "Required runtime directory missing: $srcDir"
    }
    $dstDir = Join-Path $OutputDir $relDir
    New-Item -ItemType Directory -Force -Path $dstDir | Out-Null
    Get-ChildItem -LiteralPath $srcDir -File -Filter '*.js' | ForEach-Object {
        Copy-Item -LiteralPath $_.FullName -Destination (Join-Path $dstDir $_.Name) -Force
    }
}

# 4. Strict safety audit (no forbidden files, no symlinks, no leaked local user paths)
$forbiddenPattern = '(?i)(\.debug$|\.p12$|\.pfx$|\.key$|\.pem$|\.env|\.md$|\.map$|\.log$|\.tmp$|\.bak$|\.DS_Store$|Thumbs\.db$|__MACOSX|user-presets\.json$|Install-Text-UI)'
$stagedItems = @(Get-ChildItem -LiteralPath $OutputDir -Recurse -Force)
$fileCount = 0
$totalBytes = 0
$errors = @()

foreach ($item in $stagedItems) {
    if ($item.Attributes -band [System.IO.FileAttributes]::ReparsePoint) {
        $errors += "Symlink/reparse point forbidden in ZXP (KnownIssue2024): $($item.FullName)"
    }
    if ($item.PSIsContainer) { continue }
    $fileCount++
    $totalBytes += $item.Length
    $rel = $item.FullName.Substring($OutputDir.Length).TrimStart('\', '/')
    if ($rel -match $forbiddenPattern) {
        $errors += "Forbidden file in staging directory: $rel"
    }
    if ($item.Extension -in @('.html', '.css', '.js', '.jsx', '.xml')) {
        $content = Get-Content -Raw -LiteralPath $item.FullName
        if ($content -match '(?i)([A-Za-z]:[/\\]+Users[/\\]+|/Users/[^/\s"''`]+/)') {
            $errors += "Possible hardcoded local user path in: $rel"
        }
        if ($content -match '(?i)(-----BEGIN [A-Z ]*PRIVATE KEY-----|ghp_[A-Za-z0-9]{20,}|github_pat_[A-Za-z0-9_]{20,})') {
            $errors += "Possible secret/private key in: $rel"
        }
    }
}

# 5. Validate manifest bundle ID, version, and entry paths
$manifestPath = Join-Path $OutputDir 'CSXS\manifest.xml'
[xml]$xml = Get-Content -Raw -LiteralPath $manifestPath
$bundleId  = [string]$xml.ExtensionManifest.ExtensionBundleId
$bundleVer = [string]$xml.ExtensionManifest.ExtensionBundleVersion
if ($bundleId -ne 'com.rajendraoad.textui') {
    $errors += "Unexpected ExtensionBundleId: $bundleId (expected com.rajendraoad.textui)"
}
if ($bundleVer -notmatch '^\d+\.\d+\.\d+$') {
    $errors += "ExtensionBundleVersion must be numeric SemVer (got: $bundleVer)"
}
$mainPath   = ([string]$xml.ExtensionManifest.DispatchInfoList.Extension.DispatchInfo.Resources.MainPath).TrimStart('.', '/', '\')
$scriptPath = ([string]$xml.ExtensionManifest.DispatchInfoList.Extension.DispatchInfo.Resources.ScriptPath).TrimStart('.', '/', '\')
if (-not (Test-Path -LiteralPath (Join-Path $OutputDir $mainPath)))   { $errors += "MainPath missing: $mainPath" }
if (-not (Test-Path -LiteralPath (Join-Path $OutputDir $scriptPath))) { $errors += "ScriptPath missing: $scriptPath" }

# Check presets.user.js is strictly a clean empty stub
$stub = Get-Content -Raw -LiteralPath (Join-Path $OutputDir 'js\presets.user.js')
if ($stub -notmatch 'TextMotionUserPresets\s*=\s*global\.TextMotionUserPresets\s*\|\|\s*\[\]') {
    $errors += 'js\presets.user.js is not a clean read-only compatibility stub.'
}

if ($errors.Count -gt 0) {
    throw ("Staging audit FAILED:`n - " + ($errors -join "`n - "))
}

$kb = [math]::Round($totalBytes / 1024, 1)
Write-Output "[OK] Clean ZXP staging ready: $OutputDir"
Write-Output "     BundleId=$bundleId  Version=$bundleVer  Files=$fileCount  Size=${kb} KB  DebugFiles=0  Symlinks=0"
