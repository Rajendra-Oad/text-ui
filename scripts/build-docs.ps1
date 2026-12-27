$ErrorActionPreference = 'Stop'
$repoRoot = Split-Path -Parent $PSScriptRoot
Push-Location (Join-Path $repoRoot 'docs')
try {
    node build.mjs
    if ($LASTEXITCODE -ne 0) { throw "build.mjs failed ($LASTEXITCODE)" }
    foreach ($pair in @(
        @('styles.css', 'styles.min.css'),
        @('studio.css', 'studio.min.css'),
        @('site.js', 'site.min.js'),
        @('studio.js', 'studio.min.js')
    )) {
        $src = (Get-Item $pair[0]).Length
        $min = (Get-Item $pair[1]).Length
        $pct = [math]::Round((1 - ($min / $src)) * 100, 1)
        Write-Output ("{0}: {1} B -> {2}: {3} B (-{4}%)" -f $pair[0], $src, $pair[1], $min, $pct)
    }
} finally {
    Pop-Location
}
