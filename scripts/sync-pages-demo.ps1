<#
  Copies the real extension/ panel into docs/extension/ (excluding .debug)
  so the GitHub Pages demo website embeds the exact same code with zero drift.
#>
$ErrorActionPreference = 'Stop'

$workspace = Split-Path -Parent $PSScriptRoot
$source    = Join-Path $workspace 'extension'
$target    = Join-Path $workspace 'docs\extension'

if (-not (Test-Path -LiteralPath (Join-Path $source 'index.html'))) {
    throw "Source extension missing: $source\index.html"
}

if (Test-Path -LiteralPath $target) {
    Remove-Item -LiteralPath $target -Recurse -Force
}
New-Item -ItemType Directory -Force -Path $target | Out-Null

Get-ChildItem -LiteralPath $source -Force | Where-Object { $_.Name -ne '.debug' } | ForEach-Object {
    Copy-Item -LiteralPath $_.FullName -Destination $target -Recurse -Force
}

if (-not (Test-Path -LiteralPath (Join-Path $target 'index.html'))) {
    throw "Sync failed: $target\index.html missing"
}
Write-Output "Synced extension/ -> docs/extension/ (excluded .debug)."
