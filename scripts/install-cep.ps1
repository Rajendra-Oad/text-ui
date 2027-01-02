<#
  DEV ONLY: Installs the unpacked Tyvani CEP panel for the current user and enables PlayerDebugMode.
  DO NOT use for production end-user distribution (use signed Tyvani-Windows.zxp via scripts\install-zxp-prod.ps1).
  Close Premiere Pro first, then run:
      powershell -ExecutionPolicy Bypass -File .\scripts\install-cep.ps1 -UserScope
  Add -Force to skip the "Premiere is running" check.
#>
param(
    [switch]$Force,
    [switch]$UserScope
)
$ErrorActionPreference = 'Stop'

$id         = 'com.rajendraoad.textui'
$legacyId   = 'com.textmotionnative.panel'
$workspace  = Split-Path -Parent $PSScriptRoot
$source     = Join-Path $workspace 'extension'
# Per-user CEP folder (%APPDATA%) is the default (and explicit with -UserScope) so 1-click live updates need no Admin/UAC.
if ($UserScope -or $true) {
    $extRoot = Join-Path $env:APPDATA 'Adobe\CEP\extensions'
}
$target     = Join-Path $extRoot $id
$backupRoot = Join-Path $env:LOCALAPPDATA 'TextMotionNative\cep-backups'
$stamp      = Get-Date -Format 'yyyyMMdd-HHmmss'
$required   = @(
    'index.html', 'css\studio.css', 'js\panel.js', 'js\presets.js', 'js\fonts-data.js', 'js\inventory-data.js',
    'js\core\easing.js', 'js\core\preset-schema.js', 'js\core\effect-registry.js', 'js\core\text-segmentation.js', 'js\core\caption-timing.js', 'js\core\plugin-discovery.js', 'js\core\plugin-adapters.js', 'js\core\phase5-library.js', 'js\core\animation-registry.js', 'js\core\animation-families.js', 'js\core\catalog-validator.js', 'js\core\evaluator.js', 'js\core\keyframe-generator.js',
    'js\core\capabilities.js', 'js\core\preferences.js', 'js\core\host-bridge.js', 'js\core\selection.js', 'js\core\navigation.js',
    'js\services\preview-renderer.js', 'js\services\application-controller.js', 'js\services\parameter-inspector.js', 'js\services\effect-stack.js',
    'js\services\preset-manager.js', 'js\services\diagnostics.js', 'js\services\updater.js', 'js\services\local-scanner.js',
    'js\ui\tab-animations.js', 'js\ui\tab-captions.js', 'js\ui\tab-effects.js', 'js\ui\tab-plugins.js', 'js\ui\tab-presets.js',
    'lib\CSInterface.js', 'jsx\bootstrap.jsx', 'host\ppro\index.jsx', 'host\ae\index.jsx', 'CSXS\manifest.xml'
)
$userPreset = Join-Path $source 'js\presets.user.js'

# 1. Sanity checks on the source ------------------------------------------------------------
foreach ($rel in $required) {
    if (-not (Test-Path -LiteralPath (Join-Path $source $rel))) { throw "Source file missing: $source\$rel" }
}
if (-not (Test-Path -LiteralPath $userPreset)) { throw "Source file missing: $userPreset" }
if (-not $Force) {
    $running = @(Get-Process -ErrorAction SilentlyContinue | Where-Object { $_.ProcessName -like 'Adobe Premiere Pro*' -or $_.ProcessName -like 'AfterFX*' })
    if ($running.Count -gt 0) { throw 'Premiere Pro or After Effects is running. Close it first (or re-run with -Force).' }
}

# 2. Allow unsigned CEP panels (PlayerDebugMode) for CSXS.9 - CSXS.15 (Adobe 2020 - 2027+)
foreach ($v in 9..15) {
    $key = "HKCU:\Software\Adobe\CSXS.$v"
    if (-not (Test-Path $key)) { New-Item -Path $key -Force | Out-Null }
    New-ItemProperty -Path $key -Name 'PlayerDebugMode' -Value '1' -PropertyType String -Force | Out-Null
}
Write-Output 'PlayerDebugMode=1 set for CSXS.9 - CSXS.15 (current user, Adobe 2020 - 2027+).'

# 3. Warn about system-wide copies of the same extension (they can shadow / conflict with this install)
$systemRoots = @()
if (${env:ProgramFiles(x86)}) { $systemRoots += (Join-Path ${env:ProgramFiles(x86)} 'Common Files\Adobe\CEP\extensions') }
if ($env:CommonProgramFiles)  { $systemRoots += (Join-Path $env:CommonProgramFiles 'Adobe\CEP\extensions') }
foreach ($root in ($systemRoots | Select-Object -Unique)) {
    $copy = Join-Path $root $id
    if (Test-Path -LiteralPath $copy) {
        Write-Warning "A SYSTEM-WIDE copy exists: $copy"
        Write-Warning 'Premiere may load that old copy instead of this one. Delete that folder (needs Administrator) and re-run.'
    }
}

# 4. Move any competing copies in the user extensions folder out of the way (backups, renamed folders...)
New-Item -ItemType Directory -Force -Path $extRoot | Out-Null
New-Item -ItemType Directory -Force -Path $backupRoot | Out-Null
foreach ($dir in @(Get-ChildItem -LiteralPath $extRoot -Directory -ErrorAction SilentlyContinue)) {
    if ($dir.FullName -eq $target) { continue }
    $manifest = Join-Path $dir.FullName 'CSXS\manifest.xml'
    if (-not (Test-Path -LiteralPath $manifest)) { continue }
    $text = Get-Content -Raw -LiteralPath $manifest
    if ($text -match ('Id="' + [regex]::Escape($id) + '"') -or $text -match ('Id="' + [regex]::Escape($legacyId) + '"')) {
        $dest = Join-Path $backupRoot ($dir.Name + '-' + $stamp)
        Move-Item -LiteralPath $dir.FullName -Destination $dest
        Write-Output "Moved competing/legacy copy $($dir.FullName) -> $dest"
        $legPreset = Join-Path $dest 'js\presets.user.js'
        if (-not $previousUserPreset -and (Test-Path -LiteralPath $legPreset)) {
            $previousUserPreset = $legPreset
        }
    }
}

# 5. Back up the current install, then do a CLEAN copy (contents, so the folder can never nest)
if (Test-Path -LiteralPath $target) {
    $dest = Join-Path $backupRoot ($id + '-' + $stamp)
    Move-Item -LiteralPath $target -Destination $dest
    Write-Output "Backed up previous install to $dest"
    $previousUserPreset = Join-Path $dest 'js\presets.user.js'
}
New-Item -ItemType Directory -Force -Path $target | Out-Null
Copy-Item -Path (Join-Path $source '*') -Destination $target -Recurse -Force
if ($previousUserPreset -and (Test-Path -LiteralPath $previousUserPreset)) {
    Copy-Item -LiteralPath $previousUserPreset -Destination (Join-Path $target 'js\presets.user.js') -Force
    Write-Output 'Preserved existing js\presets.user.js during update.'
}
if ((Test-Path -LiteralPath (Join-Path $source '.debug')) -and -not (Test-Path -LiteralPath (Join-Path $target '.debug'))) {
    Copy-Item -LiteralPath (Join-Path $source '.debug') -Destination (Join-Path $target '.debug') -Force
}

# 6. Clear only Tyvani entries in CEP's web cache (leave unrelated extensions & %APPDATA%\Tyvani preferences untouched)
$cache = Join-Path $env:TEMP 'cep_cache'
if (Test-Path -LiteralPath $cache) {
    $cacheHits = @(Get-ChildItem -LiteralPath $cache -Force -ErrorAction SilentlyContinue | Where-Object { $_.Name -like ('*' + $id + '*') -or $_.Name -like ('*' + $legacyId + '*') })
    foreach ($entry in $cacheHits) {
        try { Remove-Item -LiteralPath $entry.FullName -Recurse -Force -ErrorAction Stop; Write-Output "Cleared scoped CEP cache: $($entry.Name)" }
        catch { Write-Warning "Could not clear $($entry.FullName) : $($_.Exception.Message)" }
    }
}

# 7. Verify every file landed byte-for-byte, and that the manifest paths resolve
$bad = 0
foreach ($rel in ($required + @('.debug'))) {
    $src = Join-Path $source $rel; $dst = Join-Path $target $rel
    if (-not (Test-Path -LiteralPath $src)) { continue }
    if (-not (Test-Path -LiteralPath $dst)) { Write-Error "NOT INSTALLED: $rel" -ErrorAction Continue; $bad++; continue }
    $same = ((Get-FileHash -LiteralPath $src -Algorithm SHA256).Hash -eq (Get-FileHash -LiteralPath $dst -Algorithm SHA256).Hash)
    Write-Output ('{0,-22} {1}' -f $rel, $(if ($same) { 'OK' } else { 'MISMATCH' }))
    if (-not $same) { $bad++ }
}
[xml]$xml = Get-Content -Raw -LiteralPath (Join-Path $target 'CSXS\manifest.xml')
$main = [string]$xml.ExtensionManifest.DispatchInfoList.Extension.DispatchInfo.Resources.MainPath
if (-not (Test-Path -LiteralPath (Join-Path $target $main.TrimStart('.', '/')))) { Write-Error "MainPath does not resolve: $main" -ErrorAction Continue; $bad++ }
if (-not (Test-Path -LiteralPath (Join-Path $target 'js\presets.user.js'))) { Write-Error 'Protected user preset file is missing.' -ErrorAction Continue; $bad++ }
if ($bad -gt 0) { throw "Install verification failed ($bad problem(s))." }

Write-Output ''
Write-Output "Installed to: $target"
Write-Output 'Next: start Premiere Pro, then Window > Extensions > Tyvani.'
Write-Output 'If the panel is still wrong, run scripts\diagnose-cep.ps1 (Premiere open, panel open) and send me the output.'
