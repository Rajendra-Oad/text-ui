<#
  Creates a reusable self-signed Tyvani code-signing certificate (.p12) using Adobe ZXPSignCmd.
  - Subject: C=IN, ST=Telangana, O=Tyvani, CN="Rajendra Oad"
  - Stores OUTSIDE the repository by default: %USERPROFILE%\.tyvani-signing\tyvani-codesign.p12
  - Prompts PRIVATELY for the password via Read-Host -AsSecureString (never printed, logged, or stored).
  - Restricts file ACL to the current Windows user only.

  Usage:
    powershell -ExecutionPolicy Bypass -File .\scripts\create-cert.ps1
#>
param(
    [string]$CertPath = '',
    [string]$ZXPSignCmdPath = '',
    [int]$ValidityDays = 1825,
    [switch]$Force
)
$ErrorActionPreference = 'Stop'

$workspace = (Resolve-Path (Split-Path -Parent $PSScriptRoot)).Path
if (-not $CertPath) {
    $CertPath = Join-Path $env:USERPROFILE '.tyvani-signing\tyvani-codesign.p12'
}
$certFull = [System.IO.Path]::GetFullPath($CertPath)
if ($certFull.StartsWith($workspace, [System.StringComparison]::OrdinalIgnoreCase)) {
    throw "SECURITY REFUSAL: Certificate path must be OUTSIDE the repository ($workspace)."
}

if (-not $ZXPSignCmdPath) {
    $cand = Join-Path $env:LOCALAPPDATA 'Tyvani\tools\ZXPSignCmd.exe'
    if (Test-Path -LiteralPath $cand) { $ZXPSignCmdPath = $cand }
}
if (-not $ZXPSignCmdPath -or -not (Test-Path -LiteralPath $ZXPSignCmdPath)) {
    throw 'ZXPSignCmd.exe not found. Download Adobe ZXPSignCmd 4.1.103 win64 to %LOCALAPPDATA%\Tyvani\tools\ZXPSignCmd.exe.'
}

if ((Test-Path -LiteralPath $certFull) -and -not $Force) {
    Write-Output "Certificate already exists: $certFull"
    Write-Output 'Reusing the existing certificate is recommended for future releases. Pass -Force to replace it.'
    return
}

New-Item -ItemType Directory -Force -Path (Split-Path -Parent $certFull) | Out-Null

$sec1 = Read-Host -Prompt 'Enter NEW certificate password (input hidden)' -AsSecureString
$sec2 = Read-Host -Prompt 'Confirm certificate password (input hidden)' -AsSecureString

$bstr1 = [IntPtr]::Zero
$bstr2 = [IntPtr]::Zero
$plain1 = $null
$plain2 = $null
try {
    $bstr1 = [System.Runtime.InteropServices.Marshal]::SecureStringToBSTR($sec1)
    $bstr2 = [System.Runtime.InteropServices.Marshal]::SecureStringToBSTR($sec2)
    $plain1 = [System.Runtime.InteropServices.Marshal]::PtrToStringBSTR($bstr1)
    $plain2 = [System.Runtime.InteropServices.Marshal]::PtrToStringBSTR($bstr2)

    if (-not $plain1 -or $plain1.Length -lt 8) {
        throw 'Password must be at least 8 characters.'
    }
    if ($plain1 -ne $plain2) {
        throw 'Passwords did not match.'
    }

    & $ZXPSignCmdPath -selfSignedCert 'IN' 'Telangana' 'Tyvani' 'Rajendra Oad' $plain1 $certFull -validityDays $ValidityDays
    if ($LASTEXITCODE -ne 0 -or -not (Test-Path -LiteralPath $certFull)) {
        throw "ZXPSignCmd -selfSignedCert failed (exit $LASTEXITCODE)."
    }

    # Lock down ACL to current Windows user only
    $acl = New-Object System.Security.AccessControl.FileSecurity
    $acl.SetAccessRuleProtection($true, $false)
    $me = [System.Security.Principal.WindowsIdentity]::GetCurrent().Name
    $rule = New-Object System.Security.AccessControl.FileSystemAccessRule($me, 'FullControl', 'Allow')
    $acl.SetAccessRule($rule)
    Set-Acl -LiteralPath $certFull -AclObject $acl

    Write-Output ''
    Write-Output "[OK] Created reusable self-signed certificate: $certFull"
    Write-Output "     Subject: C=IN, ST=Telangana, O=Tyvani, CN=Rajendra Oad (validity: $ValidityDays days)"
    Write-Output '     ACL restricted to current Windows user. Keep a private offline backup!'
} finally {
    if ($bstr1 -ne [IntPtr]::Zero) { [System.Runtime.InteropServices.Marshal]::ZeroFreeBSTR($bstr1) }
    if ($bstr2 -ne [IntPtr]::Zero) { [System.Runtime.InteropServices.Marshal]::ZeroFreeBSTR($bstr2) }
    $plain1 = $null
    $plain2 = $null
    $sec1 = $null
    $sec2 = $null
}
