# Tyvani — Signed Windows ZXP Installation & Release Guide

> **Status:** Release Candidate (branch `release/tyvani-signed-rc`). Live Premiere Pro 2023 & After Effects 2023 QA on Windows with `PlayerDebugMode` disabled is **required** before publishing to GitHub Releases. macOS builds and untested host versions are **not** yet verified.

## Bundle & Storage Layout
- **CEP Bundle ID:** `com.rajendraoad.textui` (preserved for seamless upgrades)
- **Display Name:** `Tyvani` (`Window > Extensions > Tyvani`)
- **Signed Package:** `Tyvani-Windows.zxp` + `Tyvani-Windows.zxp.sha256`
- **Writable User Data (outside the signed extension bundle):**
  - Preferences & cache: `%APPDATA%\Tyvani\preferences.json`, `%APPDATA%\Tyvani\cache\inventory-cache.json`
  - User presets (Node/CEP): `%APPDATA%\Tyvani\user-presets.json`
  - Legacy host presets & SFX WAVs: `Documents\TextMotion\user-presets.json`, `Documents\TextMotion\SFX\`
  - Legacy migration backups: `%APPDATA%\Tyvani\backups\`
- **Included in signed ZXP:** `CSXS/manifest.xml`, `index.html`, `css/studio.css`, `js/**` runtime scripts (including read-only empty `js/presets.user.js` stub), `host/ppro/index.jsx`, `host/ae/index.jsx`, `jsx/bootstrap.jsx`, `lib/CSInterface.js`.
- **Excluded from signed ZXP:** `.debug`, `.p12`/keys, dev scripts, tests, docs, `node_modules`, symlinks, `Install-Text-UI.*`, OS metadata.

## 1. End-User Installation (No `PlayerDebugMode` Required)
1. Download `Tyvani-Windows.zxp` and `Tyvani-Windows.zxp.sha256` from the GitHub Release.
2. Close Premiere Pro and After Effects.
3. Verify the SHA-256 checksum in PowerShell:
   ```powershell
   Get-FileHash .\Tyvani-Windows.zxp -Algorithm SHA256
   ```
   Confirm the hash matches `Tyvani-Windows.zxp.sha256`.
4. Install using one of the supported installers:
   - **Recommended script (backs up existing data & verifies signature):**
     ```powershell
     powershell -ExecutionPolicy Bypass -File .\scripts\install-zxp-prod.ps1 -ZxpPath .\Tyvani-Windows.zxp
     ```
   - **Adobe Unified Plugin Installer Agent (UPIA):**
     ```powershell
     UnifiedPluginInstallerAgent.exe /install "Tyvani-Windows.zxp"
     ```
   - **GUI installers:** [Anastasiy's Extension Manager](https://install.anastasiy.com/) or [aescripts ZXPInstaller](https://aescripts.com/learn/zxp-installer/) — drag and drop `Tyvani-Windows.zxp`.
5. Launch Premiere Pro or After Effects and open **Window > Extensions > Tyvani**.

> **Important (Adobe November 2024 Known Issue):**
> Per Adobe's [KnownIssue2024.md](https://github.com/Adobe-CEP/CEP-Resources/blob/master/ZXPSignCMD/KnownIssue2024.md), Windows ZXPs must be signed on Windows with zero symlinks, and if a UPIA-installed panel appears blank on certain Creative Cloud 2025 setups, launch the host application once as Administrator to finish verification.

## 2. Maintainer Signing Workflow (Private Password Prompt)
- **Official Tooling:** `ZXPSignCmd.exe` v4.1.103 (`win64`) stored outside the repo at `%LOCALAPPDATA%\Tyvani\tools\ZXPSignCmd.exe`
  - SHA-256: `DC2E711A46504830062AC1AFEDE1F8EE08C1E21399B6C30D7D38CF907C35BCF5`
- **One-time certificate creation (stored outside repo at `%USERPROFILE%\.tyvani-signing\tyvani-codesign.p12`):**
  ```powershell
  powershell -ExecutionPolicy Bypass -File .\scripts\create-cert.ps1
  ```
  Prompts privately for a password via `Read-Host -AsSecureString`. Subject: `C=IN, ST=Telangana, O=Tyvani, CN=Rajendra Oad`. Keep an offline backup and reuse this `.p12` for future updates.
- **Stage clean build (no `.debug`, no symlinks, no secrets):**
  ```powershell
  powershell -ExecutionPolicy Bypass -File .\scripts\build-zxp-stage.ps1
  ```
- **Sign, timestamp, verify, and emit SHA-256 + report:**
  ```powershell
  powershell -ExecutionPolicy Bypass -File .\scripts\sign-zxp.ps1
  ```
  Outputs:
  - `dist\release\Tyvani-Windows.zxp`
  - `dist\release\Tyvani-Windows.zxp.sha256`
  - `dist\release\Tyvani-Windows-verification.txt`
- **Dev vs. Production separation:**
  - Dev (unpacked + `PlayerDebugMode=1` + `.debug`): `scripts\install-cep-dev.ps1` (calls `scripts\install-cep.ps1 -UserScope`).
  - Prod (signed ZXP, never sets `PlayerDebugMode`, never installs `.debug`): `scripts\install-zxp-prod.ps1`.

## 3. Updates & Rollback
- In-place unsigned ZIP auto-overwriting is **disabled** (`allowUnsignedZipAutoUpdate: false`) so signed bundles are never invalidated.
- The panel banner detects `Tyvani-Windows.zxp` + `.sha256` and directs users to **Download Signed ZXP** for safe manual installation.
- `scripts\install-zxp-prod.ps1` automatically backs up any prior `%APPDATA%\Adobe\CEP\extensions\com.rajendraoad.textui`, `%APPDATA%\Tyvani`, and `Documents\TextMotion\user-presets.json` under `%LOCALAPPDATA%\TextMotionNative\prod-backups\backup-<timestamp>\`.
- To roll back, uninstall the newer ZXP via UPIA / Extension Manager and restore the backup folder (or reinstall the previous signed ZXP).

## 4. Compatibility (Honest Support Matrix)
| Platform / Host | Status |
| --- | --- |
| Windows — Premiere Pro 2023 (v23.x) | Pending live signed-ZXP QA (no Premiere Pro 2023 installed on build machine) |
| Windows — After Effects 2023 (v23.x) | Pending live signed-ZXP QA (only AE CC–CC 2018 / CS5–CS6 present on build machine) |
| Windows — Premiere / AE 2024–2025 | Untested |
| macOS | Untested (must sign on macOS with a separate macOS-built ZXP per Adobe KnownIssue2024) |
