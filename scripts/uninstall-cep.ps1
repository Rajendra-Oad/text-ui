$ErrorActionPreference = 'Stop'
$target = Join-Path $env:APPDATA 'Adobe\CEP\extensions\com.rajendraoad.textui'
$backupRoot = Join-Path $env:LOCALAPPDATA 'TextMotionNative\cep-uninstall-backups'
if (Test-Path -LiteralPath $target) {
    New-Item -ItemType Directory -Force -Path $backupRoot | Out-Null
    $backup = Join-Path $backupRoot ('com.rajendraoad.textui-' + (Get-Date -Format 'yyyyMMdd-HHmmss'))
    Move-Item -LiteralPath $target -Destination $backup
    Write-Output "Uninstalled Glyphbeat and preserved the previous files at $backup"
} else { Write-Output 'Glyphbeat CEP panel was not installed.' }
