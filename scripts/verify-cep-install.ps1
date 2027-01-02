$ErrorActionPreference = 'Stop'
$workspace = Split-Path -Parent $PSScriptRoot
$source = Join-Path $workspace 'extension'
$target = Join-Path $env:APPDATA 'Adobe\CEP\extensions\com.rajendraoad.textui'
$bundleId = 'com.rajendraoad.textui'

$relativeFiles = @(
  'index.html',
  'css\studio.css',
  'js\panel.js',
  'js\presets.js',
  'js\fonts-data.js',
  'js\inventory-data.js',
  'js\core\easing.js',
  'js\core\preset-schema.js',
  'js\core\effect-registry.js',
  'js\core\text-segmentation.js',
  'js\core\caption-timing.js',
  'js\core\plugin-discovery.js',
  'js\core\plugin-adapters.js',
  'js\core\phase5-library.js',
  'js\core\animation-registry.js',
  'js\core\animation-families.js',
  'js\core\catalog-validator.js',
  'js\core\evaluator.js',
  'js\core\keyframe-generator.js',
  'js\core\capabilities.js',
  'js\core\preferences.js',
  'js\core\host-bridge.js',
  'js\core\selection.js',
  'js\core\navigation.js',
  'js\services\preview-renderer.js',
  'js\services\application-controller.js',
  'js\services\parameter-inspector.js',
  'js\services\effect-stack.js',
  'js\services\preset-manager.js',
  'js\services\diagnostics.js',
  'js\services\updater.js',
  'js\services\local-scanner.js',
  'js\ui\tab-animations.js',
  'js\ui\tab-effects.js',
  'js\ui\tab-plugins.js',
  'js\ui\tab-presets.js',
  'jsx\bootstrap.jsx',
  'host\ppro\index.jsx',
  'host\ae\index.jsx',
  'lib\CSInterface.js',
  'CSXS\manifest.xml'
)

if (-not (Test-Path -LiteralPath $target)) { throw "Installed CEP extension not found: $target" }

# 1. Manifest version & entry-path checks
$srcManifest = Join-Path $source 'CSXS\manifest.xml'
$dstManifest = Join-Path $target 'CSXS\manifest.xml'
[xml]$srcXml = Get-Content -Raw -LiteralPath $srcManifest
[xml]$dstXml = Get-Content -Raw -LiteralPath $dstManifest
$srcVer = [string]$srcXml.ExtensionManifest.ExtensionBundleVersion
$dstVer = [string]$dstXml.ExtensionManifest.ExtensionBundleVersion
if ($srcVer -ne $dstVer) {
    throw "Manifest version mismatch! Workspace=$srcVer vs Installed=$dstVer"
}

$main = [string]$dstXml.ExtensionManifest.DispatchInfoList.Extension.DispatchInfo.Resources.MainPath
$hostScript = [string]$dstXml.ExtensionManifest.DispatchInfoList.Extension.DispatchInfo.Resources.ScriptPath
foreach ($relative in @($main.TrimStart('./'), $hostScript.TrimStart('./'))) {
    if (-not (Test-Path -LiteralPath (Join-Path $target $relative))) {
        throw "Manifest path missing from installed extension: $relative"
    }
}

# 2. Build version comparison (capabilities.js BUILD_VERSION)
$srcCap = Get-Content -Raw -LiteralPath (Join-Path $source 'js\core\capabilities.js')
$dstCap = Get-Content -Raw -LiteralPath (Join-Path $target 'js\core\capabilities.js')
$srcBuild = ([regex]::Match($srcCap, "BUILD_VERSION\s*=\s*'([^']+)'")).Groups[1].Value
$dstBuild = ([regex]::Match($dstCap, "BUILD_VERSION\s*=\s*'([^']+)'")).Groups[1].Value
if ($srcBuild -ne $dstBuild) {
    throw "Build version mismatch! Workspace=$srcBuild vs Installed=$dstBuild"
}

# 3. Duplicate extension detection (matches ONLY com.rajendraoad.textui; ignores unrelated extensions)
$scanRoots = @((Join-Path $env:APPDATA 'Adobe\CEP\extensions'))
if (${env:ProgramFiles(x86)}) { $scanRoots += (Join-Path ${env:ProgramFiles(x86)} 'Common Files\Adobe\CEP\extensions') }
if ($env:CommonProgramFiles)  { $scanRoots += (Join-Path $env:CommonProgramFiles 'Adobe\CEP\extensions') }
$dups = @()
foreach ($r in ($scanRoots | Select-Object -Unique)) {
    foreach ($d in @(Get-ChildItem -LiteralPath $r -Directory -ErrorAction SilentlyContinue)) {
        $mf = Join-Path $d.FullName 'CSXS\manifest.xml'
        if (-not (Test-Path -LiteralPath $mf)) { continue }
        $txt = Get-Content -Raw -LiteralPath $mf
        if ($txt -match ('ExtensionBundleId="' + [regex]::Escape($bundleId) + '"')) {
            $dups += $d.FullName
        }
    }
}
if ($dups.Count -gt 1) {
    Write-Warning ("Duplicate installations of $bundleId detected: " + ($dups -join '; '))
}

# 4. SHA-256 verification of all required HTML, CSS, JS, and ExtendScript host files
$mismatches = @()
foreach ($relative in $relativeFiles) {
    $src = Join-Path $source $relative
    $dst = Join-Path $target $relative
    if (-not (Test-Path -LiteralPath $dst)) { throw "Installed file missing: $relative" }
    $srcHash = (Get-FileHash -LiteralPath $src -Algorithm SHA256).Hash
    $dstHash = (Get-FileHash -LiteralPath $dst -Algorithm SHA256).Hash
    if ($srcHash -ne $dstHash) { $mismatches += $relative }
    [pscustomobject]@{ File = $relative; Match = ($srcHash -eq $dstHash); Source = $srcHash; Installed = $dstHash }
}
if ($mismatches.Count -gt 0) {
    throw ("Hash mismatch on " + $mismatches.Count + " file(s): " + ($mismatches -join ', '))
}

if (-not (Test-Path -LiteralPath (Join-Path $target 'js\presets.user.js'))) {
    throw 'Installed protected user preset file is missing: js\presets.user.js'
}
$userPresetHash = (Get-FileHash -LiteralPath (Join-Path $target 'js\presets.user.js') -Algorithm SHA256).Hash
$docUserPresets = Join-Path $env:USERPROFILE 'Documents\TextMotion\user-presets.json'
Write-Output "Verified Manifest=$dstVer; BuildVersion=$dstBuild; ActiveCopies=$($dups.Count)"
Write-Output "Protected user preset present: js\presets.user.js ($userPresetHash)"
if (Test-Path -LiteralPath $docUserPresets) {
    Write-Output "User preset store preserved: $docUserPresets"
}
Write-Output "Verified installed CEP root: $target"
Write-Output "MainPath=$main; ScriptPath=$hostScript"
