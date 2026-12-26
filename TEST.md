# Text Motion Native — Manual Test & Probe Checklist

## Setup
1. Close Premiere Pro 2023 and After Effects 2023.
2. Run:
   ```powershell
   powershell -ExecutionPolicy Bypass -File .\scripts\install-cep.ps1
   powershell -ExecutionPolicy Bypass -File .\scripts\verify-cep-install.ps1
   ```
3. In **After Effects 2023**, enable:
   `Edit > Preferences > Scripting & Expressions > Allow Scripts to Write Files and Access Network`.

---

## Part A: After Effects 2023 (Probes P3–P6 + Builder)
1. Open After Effects 2023, create a Composition (`1080x1920` or `1920x1080`).
2. Open **Window > Extensions > Text Motion Native**.
   - **Expected:** Header badge reads `After Effects`, status dot turns green, and only the **AE Template Builder** + **Shared Library** UI is shown.
3. Click **`⋯`** (top-right) to open Diagnostics & Probes.
4. Run **Probe P6 (Write/PNG)**, **Probe P4 (Expose)**, **Probe P3 (Export)**:
   - **Expected:** JSON output appears in the drawer. Copy and paste any errors back if a probe fails.
5. *(Optional)* Create a text layer manually with an Animator, select it, and click **Probe P5 (Animators)** to verify exact `matchName` values on AE 23.x.
6. Choose **Letter Fade Up** (or **Word Fade Up**, **Typewriter**, **Letter Scale Pop**, **Box Highlight Pop**), set **Text**, **Font**, **Size**, **Text / Box Color**, and click **Build in Comp**.
   - **Expected:** A `TM_...` text layer (plus `TM_Box_BG` for Box Pop) is created in the active comp and animates when you scrub.
7. Click **Export MOGRT**.
   - **Expected:** A `.mogrt` file and `index.json` are created in `Documents\TextMotion\Templates\`, and the template appears under **Shared Library**.

---

## Part B: Premiere Pro 2023 (Keyframes, Alignment, Probes P1–P2, MOGRT)
1. Open Premiere Pro 2023 and open a sequence.
2. Open **Window > Extensions > Text Motion Native**.
   - **Expected:** Header badge reads `Premiere Pro` and the Asteria preset grid + preview stage are shown.
3. Select a text/graphic clip on the timeline:
   - Click any preset (e.g. **Slide Up**, **Apple Blur**, **Stomp Slam**), adjust **Curve / Animation Settings / Timing**, and click **Apply to Clip**.
   - Open **Customize > More Settings (Align Position)** and test **Center**, **Top Left**, **Bot Right**, and **Reset Position**.
4. Click the **`Templates (MOGRT)`** pill in the category bar:
   - **Expected:** Templates exported from AE appear in the grid.
5. Click **`⋯`** and run **Probe P1 (importMGT)**, then select the imported MOGRT clip and run **Probe P2 (MOGRT)**.
   - **Expected:** JSON output reports `importMGT` behavior and `getMGTComponent()` property names/types.
6. Edit **Text**, **Speed**, **Distance**, **Text Color** in **Selected MOGRT Controls** and verify the clip updates on the timeline.
