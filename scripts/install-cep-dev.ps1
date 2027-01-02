<#
  DEV ONLY installer wrapper for unpacked Tyvani testing.
  Enables PlayerDebugMode=1 and copies .debug into %APPDATA%\Adobe\CEP\extensions\com.rajendraoad.textui.
  DO NOT use this script for production end-user distribution.
  For signed production installs, use scripts\install-zxp-prod.ps1.
#>
param(
    [switch]$Force
)
$ErrorActionPreference = 'Stop'
Write-Output '[DEV] Running unpacked developer installer (enables PlayerDebugMode and includes .debug).'
& (Join-Path $PSScriptRoot 'install-cep.ps1') -UserScope -Force:$Force
