param([switch]$Compile)
$ErrorActionPreference = 'Stop'

$workspace = Split-Path -Parent $PSScriptRoot
$iss = Join-Path $workspace 'installer\TextMotionNative.iss'
$output = Join-Path $workspace 'installer\output\TextMotionNative-Setup-v1.0.0-rc.1.exe'
$candidates = @()
if (${env:ProgramFiles(x86)}) { $candidates += (Join-Path ${env:ProgramFiles(x86)} 'Inno Setup 6\ISCC.exe') }
if ($env:ProgramFiles) { $candidates += (Join-Path $env:ProgramFiles 'Inno Setup 6\ISCC.exe') }
$iscc = $candidates | Where-Object { Test-Path -LiteralPath $_ } | Select-Object -First 1

if (-not (Test-Path -LiteralPath $iss)) { throw "Installer source missing: $iss" }
if (-not $iscc) {
    Write-Output 'Inno Setup compiler (ISCC.exe) was not found in Program Files.'
    Write-Output 'Install Inno Setup 6, then rerun: powershell -ExecutionPolicy Bypass -File .\scripts\build-installer.ps1 -Compile'
    exit 2
}
if (-not $Compile) {
    Write-Output "Installer definition is ready: $iss"
    Write-Output "Use -Compile to create $output"
    exit 0
}

New-Item -ItemType Directory -Force -Path (Split-Path -Parent $output) | Out-Null
& $iscc $iss
if ($LASTEXITCODE -ne 0) { throw "ISCC failed with exit code $LASTEXITCODE" }
if (-not (Test-Path -LiteralPath $output)) { throw "Expected installer was not produced: $output" }
$hashObj = Get-FileHash -LiteralPath $output -Algorithm SHA256
$shaFile = $output + '.sha256'
"$($hashObj.Hash.ToLowerInvariant()) *$(Split-Path -Leaf $output)" | Set-Content -LiteralPath $shaFile -Encoding ASCII
Write-Output "Built: $output"
Write-Output "SHA256 ($shaFile): $($hashObj.Hash)"
