$ErrorActionPreference = 'Stop'
$workspace = Split-Path -Parent $PSScriptRoot
$source = Join-Path $workspace 'extension'
$target = Join-Path $env:APPDATA 'Adobe\CEP\extensions\com.textmotionnative.panel'
$backupRoot = Join-Path $env:LOCALAPPDATA 'TextMotionNative\cep-backups'
if (-not (Test-Path -LiteralPath (Join-Path $source 'CSXS\manifest.xml'))) { throw 'Production CEP source is missing.' }
if (-not (Test-Path -LiteralPath (Join-Path $source 'jsx\bootstrap.jsx'))) { throw 'Production CEP bootstrap script is missing.' }
if (-not (Test-Path -LiteralPath (Join-Path $source 'host\ppro\index.jsx'))) { throw 'Production Premiere host script is missing.' }
if (-not (Test-Path -LiteralPath (Join-Path $source 'host\ae\index.jsx'))) { throw 'Production AE host script is missing.' }
if (Test-Path -LiteralPath $target) {
  New-Item -ItemType Directory -Force -Path $backupRoot | Out-Null
  $backup = Join-Path $backupRoot ('com.textmotionnative.panel-' + (Get-Date -Format 'yyyyMMdd-HHmmss'))
  Copy-Item -LiteralPath $target -Destination $backup -Recurse -Force
  Write-Output "Backed up existing production extension to $backup"
  $previousUserPreset = Join-Path $backup 'js\presets.user.js'
}
if (Test-Path -LiteralPath $target) { Remove-Item -LiteralPath $target -Recurse -Force }
New-Item -ItemType Directory -Force -Path (Split-Path -Parent $target) | Out-Null
Copy-Item -LiteralPath $source -Destination $target -Recurse -Force
if ($previousUserPreset -and (Test-Path -LiteralPath $previousUserPreset)) {
  Copy-Item -LiteralPath $previousUserPreset -Destination (Join-Path $target 'js\presets.user.js') -Force
  Write-Output 'Preserved existing js\presets.user.js during recovery install.'
}
if (-not (Test-Path -LiteralPath (Join-Path $target 'host\ppro\index.jsx'))) { throw 'Installed Premiere host script is missing.' }
if (-not (Test-Path -LiteralPath (Join-Path $target 'host\ae\index.jsx'))) { throw 'Installed AE host script is missing.' }
Write-Output "Installed extension to $target"
Write-Output 'Restart Premiere Pro or After Effects, then open Window > Extensions > Text Motion Native.'
