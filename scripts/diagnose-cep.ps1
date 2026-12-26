<#
  Read-only diagnostics for the Text Motion Native panel. Run it WITH Premiere open and the panel opened once:
      powershell -ExecutionPolicy Bypass -File .\scripts\diagnose-cep.ps1
#>
$ErrorActionPreference = 'Continue'
$id = 'com.textmotionnative.panel'
function Section($t) { Write-Output ''; Write-Output "=== $t ===" }

Section 'Premiere'
foreach ($p in @(Get-Process -ErrorAction SilentlyContinue | Where-Object { $_.ProcessName -like 'Adobe Premiere Pro*' })) {
    $v = ''; try { $v = $p.MainModule.FileVersionInfo.ProductVersion } catch {}
    Write-Output "Running: $($p.ProcessName)  version=$v  path=$($p.Path)"
}
foreach ($d in @(Get-ChildItem -Directory -Path "$env:ProgramFiles\Adobe" -Filter 'Adobe Premiere Pro*' -ErrorAction SilentlyContinue)) { Write-Output "Installed: $($d.FullName)" }

Section 'Unsigned-panel switch (must be 1 for the CSXS version your Premiere uses)'
foreach ($v in 9..15) {
    $val = $null; try { $val = (Get-ItemProperty -Path "HKCU:\Software\Adobe\CSXS.$v" -ErrorAction Stop).PlayerDebugMode } catch {}
    Write-Output ("CSXS.{0}: PlayerDebugMode = {1}" -f $v, $(if ($null -eq $val) { '(not set)' } else { $val }))
}

Section 'Every copy of this extension CEP can see'
$roots = @((Join-Path $env:APPDATA 'Adobe\CEP\extensions'))
if (${env:ProgramFiles(x86)}) { $roots += (Join-Path ${env:ProgramFiles(x86)} 'Common Files\Adobe\CEP\extensions') }
if ($env:CommonProgramFiles)  { $roots += (Join-Path $env:CommonProgramFiles 'Adobe\CEP\extensions') }
$found = 0
foreach ($root in ($roots | Select-Object -Unique)) {
    foreach ($dir in @(Get-ChildItem -LiteralPath $root -Directory -ErrorAction SilentlyContinue)) {
        $m = Join-Path $dir.FullName 'CSXS\manifest.xml'
        if (-not (Test-Path -LiteralPath $m)) { continue }
        $text = Get-Content -Raw -LiteralPath $m
        if ($text -notmatch [regex]::Escape($id)) { continue }
        $found++
        Write-Output "COPY: $($dir.FullName)"
        $hv = [regex]::Match($text, '<Host[^>]*Version="([^"]+)"').Groups[1].Value
        $sp = [regex]::Match($text, '<ScriptPath>([^<]*)</ScriptPath>').Groups[1].Value
        Write-Output "   host version range: $hv   ScriptPath: $(if ($sp) { $sp } else { '(none)' })"
        foreach ($f in @('index.html', 'js\panel.js', 'lib\CSInterface.js', 'jsx\bootstrap.jsx', 'css\studio.css', '.debug')) {
            $fp = Join-Path $dir.FullName $f
            Write-Output ('   {0,-20} {1}' -f $f, $(if (Test-Path -LiteralPath $fp) { "$((Get-Item -LiteralPath $fp -Force).Length) bytes" } else { 'missing' }))
        }
    }
}
if ($found -eq 0) { Write-Output 'No copy found - run scripts\install-cep.ps1' }
if ($found -gt 1) { Write-Warning 'More than one copy found. Keep exactly one (the per-user one) and remove/move the rest.' }

Section 'Remote DevTools port 18742 (answers only while the panel is open in Premiere)'
try {
    $r = Invoke-WebRequest -UseBasicParsing -Uri 'http://localhost:18742/json' -TimeoutSec 4
    Write-Output $r.Content
    Write-Output 'Open http://localhost:18742 in Chrome to see the panel console / Elements tab.'
} catch { Write-Output "No answer: $($_.Exception.Message)" }

Section 'Graphics adapters (hybrid GPU laptops are a common cause of black CEP panels)'
Get-CimInstance Win32_VideoController | ForEach-Object { Write-Output "$($_.Name)  driver=$($_.DriverVersion)  date=$($_.DriverDate)" }

Section 'Newest CEP log lines (Premiere writes these to %TEMP%)'
$logs = @(Get-ChildItem -Path $env:TEMP -Filter 'CEP*' -File -ErrorAction SilentlyContinue | Sort-Object LastWriteTime -Descending | Select-Object -First 4)
if ($logs.Count -eq 0) { Write-Output "No CEP*.log files in $env:TEMP" }
foreach ($l in $logs) { Write-Output "--- $($l.FullName)  ($($l.Length) bytes)"; Get-Content -LiteralPath $l.FullName -Tail 20 -ErrorAction SilentlyContinue }
