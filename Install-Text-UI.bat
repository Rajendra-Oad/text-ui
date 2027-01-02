@echo off
setlocal
title Tyvani - One-Click Installer (Adobe 2020 - 2027+)

echo.
echo ===================================================
echo   Tyvani - One-Click Installer (Adobe 2020-2027+)
echo ===================================================
echo.

set "TM_DIR=%~dp0"

if exist "%TM_DIR%scripts\install-cep.ps1" goto :from_repo
if exist "%TM_DIR%index.html" if exist "%TM_DIR%CSXS\manifest.xml" goto :from_zip
goto :missing

:from_repo
echo Running full repository installer...
echo.
powershell -NoProfile -ExecutionPolicy Bypass -File "%TM_DIR%scripts\install-cep.ps1" -UserScope
set "TM_EXIT=%ERRORLEVEL%"
goto :done

:from_zip
echo Installing standalone Tyvani package...
echo.
powershell -NoProfile -ExecutionPolicy Bypass -Command "$ErrorActionPreference='Stop'; $src=$env:TM_DIR.TrimEnd('\'); $id='com.rajendraoad.textui'; $legacyId='com.textmotionnative.panel'; $extRoot=Join-Path $env:APPDATA 'Adobe\CEP\extensions'; $target=Join-Path $extRoot $id; $backupRoot=Join-Path $env:LOCALAPPDATA 'TextMotionNative\cep-backups'; $stamp=Get-Date -Format 'yyyyMMdd-HHmmss'; $adobeDir='C:\Program Files\Adobe'; if (Test-Path -LiteralPath $adobeDir) { $apps=@(Get-ChildItem -LiteralPath $adobeDir -Directory -ErrorAction SilentlyContinue | Where-Object { $_.Name -match 'Adobe Premiere Pro|Adobe After Effects' } | Select-Object -ExpandProperty Name); if ($apps.Count -gt 0) { Write-Output ('Detected Adobe apps: ' + ($apps -join ', ')) } }; $running=@(Get-Process -ErrorAction SilentlyContinue | Where-Object { $_.ProcessName -like 'Adobe Premiere Pro*' -or $_.ProcessName -like 'AfterFX*' }); if ($running.Count -gt 0) { Write-Warning 'Premiere Pro or After Effects is currently running. Restart it after install to load Tyvani.' }; foreach ($v in 9..15) { $k='HKCU:\Software\Adobe\CSXS.' + $v; if (-not (Test-Path $k)) { New-Item -Path $k -Force | Out-Null }; New-ItemProperty -Path $k -Name 'PlayerDebugMode' -Value '1' -PropertyType String -Force | Out-Null }; Write-Output 'PlayerDebugMode=1 set for CSXS.9 - CSXS.15 (Adobe 2020 - 2027+).'; $sysRoots=@(); if (${env:ProgramFiles(x86)}) { $sysRoots += (Join-Path ${env:ProgramFiles(x86)} 'Common Files\Adobe\CEP\extensions') }; if ($env:CommonProgramFiles) { $sysRoots += (Join-Path $env:CommonProgramFiles 'Adobe\CEP\extensions') }; foreach ($r in ($sysRoots | Select-Object -Unique)) { foreach ($chk in @($id,$legacyId)) { $c=Join-Path $r $chk; if (Test-Path -LiteralPath $c) { Write-Warning ('System-wide copy exists and may shadow this install: ' + $c) } } }; New-Item -ItemType Directory -Force -Path $extRoot | Out-Null; New-Item -ItemType Directory -Force -Path $backupRoot | Out-Null; if ($src.ToLowerInvariant() -eq $target.ToLowerInvariant()) { Write-Output 'Package is already inside target folder; skipping copy.' } else { $prevPreset=$null; $legacyDir=Join-Path $extRoot $legacyId; if ((Test-Path -LiteralPath $legacyDir) -and ($legacyDir.ToLowerInvariant() -ne $src.ToLowerInvariant())) { $legDest=Join-Path $backupRoot ($legacyId + '-' + $stamp); Move-Item -LiteralPath $legacyDir -Destination $legDest; Write-Output ('Moved legacy install to ' + $legDest); $legCand=Join-Path $legDest 'js\presets.user.js'; if (Test-Path -LiteralPath $legCand) { $prevPreset=$legCand } }; if (Test-Path -LiteralPath $target) { $dest=Join-Path $backupRoot ($id + '-' + $stamp); Move-Item -LiteralPath $target -Destination $dest; Write-Output ('Backed up previous install to ' + $dest); $cand=Join-Path $dest 'js\presets.user.js'; if (Test-Path -LiteralPath $cand) { $prevPreset=$cand } }; New-Item -ItemType Directory -Force -Path $target | Out-Null; Get-ChildItem -LiteralPath $src -Force | Where-Object { $_.Name -notin @('Install-Text-UI.bat','Install-Text-UI.command') } | ForEach-Object { Copy-Item -LiteralPath $_.FullName -Destination $target -Recurse -Force }; if ($prevPreset) { Copy-Item -LiteralPath $prevPreset -Destination (Join-Path $target 'js\presets.user.js') -Force; Write-Output 'Preserved existing js\presets.user.js.' } }; $cache=Join-Path $env:TEMP 'cep_cache'; if (Test-Path -LiteralPath $cache) { Get-ChildItem -LiteralPath $cache -Force -ErrorAction SilentlyContinue | Where-Object { $_.Name -like ('*' + $id + '*') -or $_.Name -like ('*' + $legacyId + '*') } | ForEach-Object { try { Remove-Item -LiteralPath $_.FullName -Recurse -Force -ErrorAction Stop; Write-Output ('Cleared scoped CEP cache: ' + $_.Name) } catch {} } }; foreach ($req in 'index.html','CSXS\manifest.xml','js\presets.user.js') { if (-not (Test-Path -LiteralPath (Join-Path $target $req))) { throw ('Verification failed: ' + $req + ' missing.') } }; Write-Output ''; Write-Output ('Installed to: ' + $target); Write-Output 'Open Premiere Pro or After Effects -> Window -> Extensions -> Tyvani.'"
set "TM_EXIT=%ERRORLEVEL%"
goto :done

:missing
echo ERROR: Could not find Tyvani files in this folder.
echo Extract the full ZIP archive first, then double-click Install-Text-UI.bat.
set "TM_EXIT=1"
goto :done

:done
echo.
if "%TM_EXIT%"=="0" (
    echo [OK] Tyvani installation finished.
) else (
    echo [ERROR] Installation failed with exit code %TM_EXIT%.
)
echo.
pause
exit /b %TM_EXIT%
