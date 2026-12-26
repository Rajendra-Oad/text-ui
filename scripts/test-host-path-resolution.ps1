$ErrorActionPreference = 'Stop'

$workspace = Split-Path -Parent $PSScriptRoot
$bootstrap = Get-Content -Raw (Join-Path $workspace 'extension\jsx\bootstrap.jsx')
$bridge = Get-Content -Raw (Join-Path $workspace 'extension\js\core\host-bridge.js')
$pproHost = Get-Content -Raw (Join-Path $workspace 'extension\host\ppro\index.jsx')
$aeHost = Get-Content -Raw (Join-Path $workspace 'extension\host\ae\index.jsx')
$indexHtml = Get-Content -Raw (Join-Path $workspace 'extension\index.html')

if ($bootstrap -notmatch 'tmLoadTextMotionHostV2') {
    throw 'bootstrap.jsx must define tmLoadTextMotionHostV2'
}

foreach ($requiredBridge in @(
    'getSystemPath(global.SystemPath.EXTENSION)',
    '/host/ppro/index.jsx',
    '/host/ae/index.jsx',
    '$._TMN_.inspectSplitCapability',
    '$._TMN_.executeMultiClipSplit',
    '$._TMN_.loadUserPresets',
    '$._TMN_.saveUserPreset',
    '$._TMN_.deleteUserPreset',
    '$._TMN_.applyAnimationPlan',
    '$._TMN_.discoverEffects',
    '$._TMN_.discoverPlugins',
    '$._TMN_.inspectEffectParams',
    '$._TMN_.testPluginEffect',
    '$._TMN_.verifyPhase1',
    '$._TMN_.ae_discoverEffects',
    '$._TMN_.ae_discoverPlugins',
    '$._TMN_.ae_inspectEffectParams',
    '$._TMN_.ae_testPluginEffect',
    '$._TMN_.ae_verifyPhase1',
    '$._TMN_.ae_applyAnimationPlan'
)) {
    if ($bridge -notmatch [regex]::Escape($requiredBridge)) {
        throw "Expected host-bridge contract pattern missing: $requiredBridge"
    }
}

foreach ($requiredPpro in @(
    '$._TMN_',
    'discoverEffects: tmDiscoverEffects',
    'discoverPlugins: tmDiscoverPlugins',
    'inspectEffectParams: tmInspectEffectParams',
    'testPluginEffect: tmTestPluginEffect',
    'verifyPhase1: tmVerifyPhase1',
    'applyAnimationPlan: tmApplyAnimationPlan',
    'TM.ensureEffect',
    'TM.cleanupInsertedEffects'
)) {
    if ($pproHost -notmatch [regex]::Escape($requiredPpro)) {
        throw "Expected Premiere host adapter pattern missing: $requiredPpro"
    }
}

foreach ($requiredAe in @(
    '$._TMN_',
    'ae_discoverEffects: tmAEDiscoverEffects',
    'ae_discoverPlugins: tmAEDiscoverPlugins',
    'ae_inspectEffectParams: tmAEInspectEffectParams',
    'ae_testPluginEffect: tmAETestPluginEffect',
    'ae_verifyPhase1: tmAEVerifyPhase1',
    'ae_applyAnimationPlan: tmAEApplyAnimationPlan',
    'TMAE.ensureEffect',
    'TMAE.cleanupAddedProps'
)) {
    if ($aeHost -notmatch [regex]::Escape($requiredAe)) {
        throw "Expected AE host adapter pattern missing: $requiredAe"
    }
}

foreach ($requiredScript in @(
    'js/core/easing.js',
    'js/core/preset-schema.js',
    'js/core/effect-registry.js',
    'js/core/text-segmentation.js',
    'js/core/caption-timing.js',
    'js/core/plugin-discovery.js',
    'js/core/plugin-adapters.js',
    'js/core/phase5-library.js',
    'js/core/animation-registry.js',
    'js/core/catalog-validator.js',
    'js/core/evaluator.js',
    'js/core/keyframe-generator.js',
    'js/core/capabilities.js',
    'js/core/host-bridge.js',
    'js/services/application-controller.js',
    'js/services/preview-renderer.js'
)) {
    if ($indexHtml -notmatch [regex]::Escape($requiredScript)) {
        throw "index.html script reference missing: $requiredScript"
    }
}

Write-Output 'Active host-bridge, Premiere/AE host adapters, and index.html script resolution verified.'
