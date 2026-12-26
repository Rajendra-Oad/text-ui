$ErrorActionPreference = 'Stop'
$target = Join-Path $env:APPDATA 'Adobe\CEP\extensions\com.textmotionnative.panel'
$backupRoot = Join-Path $env:LOCALAPPDATA 'TextMotionNative\cep-uninstall-backups'
if (Test-Path -LiteralPath $target) {
    New-Item -ItemType Directory -Force -Path $backupRoot | Out-Null
    $backup = Join-Path $backupRoot ('com.textmotionnative.panel-' + (Get-Date -Format 'yyyyMMdd-HHmmss'))
    Move-Item -LiteralPath $target -Destination $backup
    Write-Output "Uninstalled Text Motion Native and preserved the previous files at $backup"
} else { Write-Output 'Text Motion Native CEP panel was not installed.' }
