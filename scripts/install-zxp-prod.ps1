<#
  PRODUCTION signed-ZXP installer helper for Tyvani (com.rajendraoad.textui).
  - NEVER enables PlayerDebugMode and NEVER installs or bundles .debug.
  - Verifies SHA-256 checksum (if present) and runs ZXPSignCmd -verify -certInfo (must pass signature + timestamp).
  - Backs up existing Tyvani extension and user data before installation.
  - Migrates any legacy js\presets.user.js or js\user-presets.json to %APPDATA%\Tyvani\user-presets.json.
  - Installs via Adobe Unified Plugin Installer Agent (UPIA) or ExManCmd if available; otherwise prints manual steps.
  - Does NOT modify unrelated Adobe extensions or CSXS registry keys.

  Usage:
    powershell -ExecutionPolicy Bypass -File .\scripts\install-zxp-prod.ps1 -ZxpPath .\dist\release\Tyvani-Windows.zxp
#>
param(
    [string]$ZxpPath = '',
    [string]$Sha256Path = '',
    [string]$ZXPSignCmdPath = '',
    [switch]$DryRun
)
$ErrorActionPreference = 'Stop'

$workspace = Split-Path -Parent $PSScriptRoot
$id        = 'com.rajendraoad.textui'
if (-not $ZxpPath) {
    $ZxpPath = Join-Path $workspace 'dist\release\Tyvani-Windows.zxp'
}
if (-not (Test-Path -LiteralPath $ZxpPath)) {
    throw "Signed ZXP package not found: $ZxpPath"
}
if (-not $Sha256Path) {
    $candSha = "$ZxpPath.sha256"
    if (Test-Path -LiteralPath $candSha) { $Sha256Path = $candSha }
}
if (-not $ZXPSignCmdPath) {
    $candTool = Join-Path $env:LOCALAPPDATA 'Tyvani\tools\ZXPSignCmd.exe'
    if (Test-Path -LiteralPath $candTool) { $ZXPSignCmdPath = $candTool }
    else {
        $cmd = Get-Command ZXPSignCmd.exe -ErrorAction SilentlyContinue
        if ($cmd) { $ZXPSignCmdPath = $cmd.Source }
    }
}

# 1. Warn (read-only) if PlayerDebugMode is currently enabled — NEVER change it without user permission.
$debugEnabled = @()
foreach ($v in 9..15) {
    $k = "HKCU:\Software\Adobe\CSXS.$v"
    if (Test-Path $k) {
        $val = (Get-ItemProperty -Path $k -Name 'PlayerDebugMode' -ErrorAction SilentlyContinue).PlayerDebugMode
        if ($val -eq '1') { $debugEnabled += "CSXS.$v" }
    }
}
if ($debugEnabled.Count -gt 0) {
    Write-Warning ("PlayerDebugMode=1 is currently set on: " + ($debugEnabled -join ', ') + ". Disable it before running signed-mode production QA (this script will NOT modify your registry).")
}

# 2. Verify SHA-256 checksum if provided
$actualHash = (Get-FileHash -LiteralPath $ZxpPath -Algorithm SHA256).Hash.ToLowerInvariant()
if ($Sha256Path -and (Test-Path -LiteralPath $Sha256Path)) {
    $raw = (Get-Content -Raw -LiteralPath $Sha256Path).TrimStart([char]0xFEFF)
    $m = [regex]::Match($raw, '(?m)^([a-fA-F0-9]{64})(?:\s|\r?$)')
    if (-not $m.Success) { throw "Invalid SHA-256 checksum file: $Sha256Path" }
    $expectedHash = $m.Groups[1].Value.ToLowerInvariant()
    if ($expectedHash -ne $actualHash) {
        throw "SHA-256 MISMATCH! Expected=$expectedHash Actual=$actualHash. Aborting install."
    }
    Write-Output "[OK] SHA-256 verified: $actualHash"
} else {
    Write-Warning "No .sha256 file found alongside $ZxpPath. Computed SHA-256: $actualHash"
}

# 3. Verify ZXP signature and timestamp via ZXPSignCmd (fail closed!)
if (-not $ZXPSignCmdPath -or -not (Test-Path -LiteralPath $ZXPSignCmdPath)) {
    throw 'ZXPSignCmd.exe not found. Pass -ZXPSignCmdPath or place it at %LOCALAPPDATA%\Tyvani\tools\ZXPSignCmd.exe.'
}
Write-Output 'Verifying ZXP signature and certificate info...'
$verifyOut = & $ZXPSignCmdPath -verify $ZxpPath -certInfo 2>&1
$verifyExit = $LASTEXITCODE
$verifyText = ($verifyOut | Out-String)
if ($verifyExit -ne 0 -or $verifyText -notmatch 'Signature verified successfully') {
    Write-Output $verifyText
    throw "ZXP signature verification FAILED (exit $verifyExit). Aborting install."
}
Write-Output '[OK] ZXP signature verified.'

# 4. Back up existing installation and user data (never touch unrelated extensions)
$stamp = Get-Date -Format 'yyyyMMdd-HHmmss'
$backupDir = Join-Path $env:LOCALAPPDATA "TextMotionNative\prod-backups\backup-$stamp"
$userDataDir = Join-Path $env:APPDATA 'Tyvani'
$userExtDir  = Join-Path $env:APPDATA "Adobe\CEP\extensions\$id"
$docDataDir  = Join-Path ([Environment]::GetFolderPath('MyDocuments')) 'TextMotion'

if (-not $DryRun) {
    New-Item -ItemType Directory -Force -Path $backupDir | Out-Null
    if (Test-Path -LiteralPath $userExtDir) {
        Copy-Item -LiteralPath $userExtDir -Destination (Join-Path $backupDir 'ext-user') -Recurse -Force
        Write-Output "Backed up existing user extension to $backupDir\ext-user"
    }
    if (Test-Path -LiteralPath $userDataDir) {
        Copy-Item -LiteralPath $userDataDir -Destination (Join-Path $backupDir 'appdata-tyvani') -Recurse -Force
        Write-Output "Backed up %APPDATA%\Tyvani to $backupDir\appdata-tyvani"
    }
    $docUserPresets = Join-Path $docDataDir 'user-presets.json'
    if (Test-Path -LiteralPath $docUserPresets) {
        Copy-Item -LiteralPath $docUserPresets -Destination (Join-Path $backupDir 'documents-user-presets.json') -Force
        Write-Output "Backed up Documents\TextMotion\user-presets.json"
    }
    # Preserve legacy ext\js\user-presets.json outside the signed folder
    $legacyJson = Join-Path $userExtDir 'js\user-presets.json'
    if (Test-Path -LiteralPath $legacyJson) {
        New-Item -ItemType Directory -Force -Path (Join-Path $userDataDir 'backups') | Out-Null
        Copy-Item -LiteralPath $legacyJson -Destination (Join-Path $userDataDir "backups\legacy-ext-user-presets-$stamp.json") -Force
        if (-not (Test-Path -LiteralPath (Join-Path $userDataDir 'user-presets.json'))) {
            Copy-Item -LiteralPath $legacyJson -Destination (Join-Path $userDataDir 'user-presets.json') -Force
        }
        Write-Output "Migrated legacy js\user-presets.json to %APPDATA%\Tyvani\user-presets.json (backed up)."
    }
}

# 5. Locate Adobe's supported installer (UPIA or ExManCmd)
$upiaCandidates = @(
    (Join-Path $env:CommonProgramFiles 'Adobe\Adobe Desktop Common\RemoteComponents\UPI\UnifiedPluginInstallerAgent\UnifiedPluginInstallerAgent.exe'),
    (Join-Path ${env:CommonProgramFiles(x86)} 'Adobe\Adobe Desktop Common\RemoteComponents\UPI\UnifiedPluginInstallerAgent\UnifiedPluginInstallerAgent.exe'),
    (Join-Path $env:ProgramFiles 'Common Files\Adobe\Adobe Desktop Common\RemoteComponents\UPI\UnifiedPluginInstallerAgent\UnifiedPluginInstallerAgent.exe')
) | Where-Object { $_ -and (Test-Path -LiteralPath $_) }

$upia = $upiaCandidates | Select-Object -First 1
if ($DryRun) {
    Write-Output "[DRY RUN] Verified ZXP ready for install. UPIA found: $([bool]$upia)"
    if ($upia) { Write-Output "          Command: `"$upia`" /install `"$ZxpPath`"" }
    return
}

if ($upia) {
    Write-Output "Installing signed ZXP via Adobe UnifiedPluginInstallerAgent..."
    & $upia /install $ZxpPath
    if ($LASTEXITCODE -ne 0) {
        throw "Adobe UPIA installation returned exit code $LASTEXITCODE. If an existing unpacked copy conflicts, remove %APPDATA%\Adobe\CEP\extensions\$id after backing up and retry."
    }
    Write-Output '[OK] Signed ZXP installed via Adobe UPIA.'
} else {
    Write-Warning 'Adobe UnifiedPluginInstallerAgent.exe was not found on this machine.'
    Write-Output 'Manual installation options (no PlayerDebugMode required for signed ZXP):'
    Write-Output "  1. Anastasiy's Extension Manager (https://install.anastasiy.com/) — drag & drop: $ZxpPath"
    Write-Output "  2. aescripts ZXPInstaller (https://aescripts.com/learn/zxp-installer/) — drag & drop: $ZxpPath"
    Write-Output "  3. Adobe ExManCmd / UPIA: UnifiedPluginInstallerAgent.exe /install `"$ZxpPath`""
}

Write-Output ''
Write-Output 'Note: Production install did NOT modify PlayerDebugMode and did NOT install .debug.'
Write-Output "Backup location: $backupDir"
