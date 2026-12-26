$ErrorActionPreference = 'Stop'
$targetRoot = 'C:\Program Files\Adobe\Common\Plug-ins\7.0\MediaCore\TextMotionNative'
$target = Join-Path $targetRoot 'TextMotionNative.aex'
if (Test-Path -LiteralPath $target) { Remove-Item -LiteralPath $target -Force }
if (Test-Path -LiteralPath $targetRoot) {
    $remaining = @(Get-ChildItem -LiteralPath $targetRoot -Force)
    if ($remaining.Count -eq 0) { Remove-Item -LiteralPath $targetRoot -Force }
}
Write-Output "Removed Text Motion Native only; Skeleton and other MediaCore plugins were not modified."
