# Installation Guide (`v1.0.0-rc.1`)

## Target Environment
- Windows 11 64-bit
- Adobe Premiere Pro 2023 (23.6.0) and/or Adobe After Effects 2023 (23.x)
- Per-user CEP 11 install path: `%APPDATA%\Adobe\CEP\extensions\com.textmotionnative.panel`

## Option 1 — Workspace PowerShell Deployment (Recommended Until `ISCC.exe` Builds `.exe`)
1. Close Premiere Pro 2023 and After Effects 2023.
2. Open a normal Windows PowerShell window and run:

```powershell
cd D:\coding\TextMotionNative
powershell -ExecutionPolicy Bypass -File .\scripts\install-cep.ps1
powershell -ExecutionPolicy Bypass -File .\scripts\verify-cep-install.ps1
powershell -ExecutionPolicy Bypass -File .\scripts\test-host-path-resolution.ps1
```

What `install-cep.ps1` does safely:
- Backs up your existing installation to `%LOCALAPPDATA%\TextMotionNative\cep-backups\`.
- Preserves custom `js\presets.user.js` and `Documents\TextMotion\user-presets.json`.
- Enables `PlayerDebugMode=1` under `HKCU\Software\Adobe\CSXS.9..12` for local development testing.
- Clears `%TEMP%\cep_cache` so Premiere/AE do not load stale cached panel HTML/JS.
- Does **not** touch unrelated extensions (such as `C:\Program Files\Common Files\Adobe\CEP\extensions\com.hi.textmotion`).

## Option 2 — Compiling Windows Installer (`TextMotionNative-Setup-v1.0.0-rc.1.exe`)
Requires **Inno Setup 6** installed at `C:\Program Files (x86)\Inno Setup 6\ISCC.exe` or `C:\Program Files\Inno Setup 6\ISCC.exe`:

```powershell
cd D:\coding\TextMotionNative
powershell -ExecutionPolicy Bypass -File .\scripts\build-installer.ps1 -Compile
```

This compiles `installer\output\TextMotionNative-Setup-v1.0.0-rc.1.exe` and writes `TextMotionNative-Setup-v1.0.0-rc.1.exe.sha256`.

## Uninstalling
Run [scripts/uninstall-cep.ps1](../scripts/uninstall-cep.ps1) (moves extension to a timestamped backup under `%LOCALAPPDATA%\TextMotionNative\cep-uninstall-backups\`) or Windows **Add/Remove Programs** if installed via Inno Setup.
