<#
  Builds a clean production staging directory, signs Tyvani-Windows.zxp with a timestamp server,
  verifies signature + timestamp via ZXPSignCmd -verify -certInfo, and generates SHA-256 + report.
  - Prompts PRIVATELY for the .p12 password via Read-Host -AsSecureString (never printed or logged).
  - Fails closed if signature verification OR timestamp verification fails.

  Usage:
    powershell -ExecutionPolicy Bypass -File .\scripts\sign-zxp.ps1
#>
param(
    [string]$CertPath = '',
    [string]$OutputZxp = '',
    [string]$ZXPSignCmdPath = '',
    [string[]]$TimestampServers = @(
        'http://rfc3161timestamp.globalsign.com/advanced',
        'http://timestamp.apple.com/ts01',
        'http://ts.ssl.com',
        'http://timestamp.entrust.net/TSS/RFC3161sha2TS',
        'http://time.certum.pl',
        'http://tsa.starfieldtech.com',
        'http://timestamp.digicert.com',
        'http://timestamp.sectigo.com'
    ),
    [switch]$AllowUntimestamped
)
$ErrorActionPreference = 'Stop'

$workspace = (Resolve-Path (Split-Path -Parent $PSScriptRoot)).Path
if (-not $CertPath) {
    $CertPath = Join-Path $env:USERPROFILE '.tyvani-signing\tyvani-codesign.p12'
}
$certFull = [System.IO.Path]::GetFullPath($CertPath)
if ($certFull.StartsWith($workspace, [System.StringComparison]::OrdinalIgnoreCase)) {
    throw "SECURITY REFUSAL: Certificate must live OUTSIDE the repository ($workspace)."
}
if (-not (Test-Path -LiteralPath $certFull)) {
    throw "Certificate not found: $certFull. Run scripts\create-cert.ps1 first."
}

if (-not $ZXPSignCmdPath) {
    $cand = Join-Path $env:LOCALAPPDATA 'Tyvani\tools\ZXPSignCmd.exe'
    if (Test-Path -LiteralPath $cand) { $ZXPSignCmdPath = $cand }
}
if (-not $ZXPSignCmdPath -or -not (Test-Path -LiteralPath $ZXPSignCmdPath)) {
    throw 'ZXPSignCmd.exe not found at %LOCALAPPDATA%\Tyvani\tools\ZXPSignCmd.exe.'
}

$stageDir   = Join-Path $workspace 'dist\zxp-stage'
$releaseDir = Join-Path $workspace 'dist\release'
if (-not $OutputZxp) {
    $OutputZxp = Join-Path $releaseDir 'Tyvani-Windows.zxp'
}
New-Item -ItemType Directory -Force -Path $releaseDir | Out-Null

# 1. Stage clean production runtime files only
& (Join-Path $PSScriptRoot 'build-zxp-stage.ps1') -OutputDir $stageDir
if (Test-Path -LiteralPath $OutputZxp) {
    Remove-Item -LiteralPath $OutputZxp -Force
}

# 2. Prompt privately for password in memory only
$sec = Read-Host -Prompt 'Enter certificate password for signing (input hidden)' -AsSecureString
$bstr = [IntPtr]::Zero
$plain = $null
$signedWithTsa = ''

try {
    $bstr = [System.Runtime.InteropServices.Marshal]::SecureStringToBSTR($sec)
    $plain = [System.Runtime.InteropServices.Marshal]::PtrToStringBSTR($bstr)
    if (-not $plain) { throw 'Password cannot be empty.' }

    # Support comma-separated strings passed via `powershell -File ... -TimestampServers "a,b,c"`
    $expandedTsas = @($TimestampServers | ForEach-Object { $_ -split ',' } | ForEach-Object { $_.Trim() } | Where-Object { $_ })
    foreach ($tsa in $expandedTsas) {
        Write-Output "Attempting sign with timestamp server: $tsa ..."
        if (Test-Path -LiteralPath $OutputZxp) { Remove-Item -LiteralPath $OutputZxp -Force }
        $prevEap = $ErrorActionPreference
        $ErrorActionPreference = 'Continue'
        try {
            & $ZXPSignCmdPath -sign $stageDir $OutputZxp $certFull $plain -tsa $tsa 2>&1 | ForEach-Object { "$_" } | Out-Host
            $signExit = $LASTEXITCODE
        } finally {
            $ErrorActionPreference = $prevEap
        }
        if ($signExit -eq 0 -and (Test-Path -LiteralPath $OutputZxp)) {
            $signedWithTsa = $tsa
            break
        }
        Write-Warning "Timestamp server $tsa did not succeed (exit $signExit); trying next..."
    }
    if (-not $signedWithTsa) {
        if (-not $AllowUntimestamped) {
            throw 'Signing failed against all configured timestamp servers. Try a different RFC 3161 TSA via -TimestampServers or a newer ZXPSignCmd build, or re-run with -AllowUntimestamped for local testing.'
        }
        Write-Warning 'Signing WITHOUT timestamp (-AllowUntimestamped). Not suitable for final public release.'
        if (Test-Path -LiteralPath $OutputZxp) { Remove-Item -LiteralPath $OutputZxp -Force }
        $prevEap = $ErrorActionPreference
        $ErrorActionPreference = 'Continue'
        try {
            & $ZXPSignCmdPath -sign $stageDir $OutputZxp $certFull $plain 2>&1 | ForEach-Object { "$_" } | Out-Host
            $signExit = $LASTEXITCODE
        } finally {
            $ErrorActionPreference = $prevEap
        }
        if ($signExit -ne 0 -or -not (Test-Path -LiteralPath $OutputZxp)) {
            throw "Untimestamped signing failed (exit $signExit)."
        }
        $signedWithTsa = 'NONE (-AllowUntimestamped)'
    }
} finally {
    if ($bstr -ne [IntPtr]::Zero) { [System.Runtime.InteropServices.Marshal]::ZeroFreeBSTR($bstr) }
    $plain = $null
    $sec = $null
}

# 3. Verify signature AND timestamp (fail closed!)
Write-Output 'Verifying signature and timestamp with ZXPSignCmd -verify -certInfo ...'
$prevEap = $ErrorActionPreference
$ErrorActionPreference = 'Continue'
try {
    $verifyOut = & $ZXPSignCmdPath -verify $OutputZxp -certInfo 2>&1 | ForEach-Object { "$_" }
    $verifyExit = $LASTEXITCODE
} finally {
    $ErrorActionPreference = $prevEap
}
$verifyText = ($verifyOut | Out-String)

$hasSigOk = ($verifyText -match 'Signature verified successfully')
$hasTsaOk = $AllowUntimestamped -or ($verifyText -match '(?i)timestamp' -and $verifyText -notmatch '(?i)(no timestamp|timestamp.*fail|timestamp.*invalid|error.*timestamp)')

if ($verifyExit -ne 0 -or -not $hasSigOk -or -not $hasTsaOk) {
    Write-Output $verifyText
    throw "Verification FAILED (exit=$verifyExit, sigOk=$hasSigOk, tsaOk=$hasTsaOk)."
}

# 4. Compute SHA-256 checksum & write report
$hash = (Get-FileHash -LiteralPath $OutputZxp -Algorithm SHA256).Hash.ToLowerInvariant()
$zxpName = [System.IO.Path]::GetFileName($OutputZxp)
$shaPath = "$OutputZxp.sha256"
"$hash  $zxpName" | Set-Content -LiteralPath $shaPath -Encoding ASCII

$reportPath = Join-Path $releaseDir 'Tyvani-Windows-verification.txt'
$zxpBytes = (Get-Item -LiteralPath $OutputZxp).Length
@(
    "Tyvani Signed ZXP Verification Report"
    "Generated: $(Get-Date -Format 'o')"
    "Package:   $zxpName ($zxpBytes bytes)"
    "SHA-256:   $hash"
    "TSA Used:  $signedWithTsa"
    "Tool:      ZXPSignCmd.exe (verify exit=$verifyExit)"
    "--- ZXPSignCmd -verify -certInfo ---"
    $verifyText.Trim()
) | Set-Content -LiteralPath $reportPath -Encoding UTF8

Write-Output ''
Write-Output "[OK] Signed & verified: $OutputZxp"
Write-Output "[OK] SHA-256 checksum:  $shaPath ($hash)"
Write-Output "[OK] Verify report:     $reportPath"
