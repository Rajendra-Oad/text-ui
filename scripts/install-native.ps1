$ErrorActionPreference = 'Stop'
$workspace = Split-Path -Parent $PSScriptRoot
$plugin = Join-Path $workspace 'dist\native\TextMotionNative.aex'
$targetRoot = 'C:\Program Files\Adobe\Common\Plug-ins\7.0\MediaCore\TextMotionNative'
$target = Join-Path $targetRoot 'TextMotionNative.aex'
if (-not (Test-Path -LiteralPath $plugin)) { throw "Build the plugin first: $plugin" }
New-Item -ItemType Directory -Force -Path $targetRoot | Out-Null
Copy-Item -LiteralPath $plugin -Destination $target -Force
Write-Output "Installed $target"
