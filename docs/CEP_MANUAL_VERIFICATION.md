# CEP panel and Fade Up manual verification

1. Close Premiere Pro.
2. Run `scripts/install-cep.ps1` in PowerShell. It creates a timestamped backup
   of only an existing `com.textmotionnative.panel` directory.
3. Start Premiere Pro 2023 and open Window > Extensions > Text Motion Native.
4. Create a text graphic with the Type Tool, leave its styling visible, and
   select the graphic TrackItem in the timeline.
5. Confirm the panel reports one selected graphic and inspect that the graphic
   is enumerated as a video TrackItem with Position and Opacity capabilities.
6. Select Fade Up, keep the default 0.85 seconds / 80 px / 0% start opacity,
   and click Apply to Clip.
7. Confirm the panel reports an `ok` result and the selected graphic remains
   editable and visible.
8. Open Effect Controls for the graphic. Confirm Position and Opacity are
   time-varying and contain two new keyframes at the clip's sequence start and
   start + 0.85 seconds (or clip end if shorter).
9. Read the two key values: Position Y must start 80 units below the original
   and end at the original; Opacity must start at 0 and end at the original.
10. Scrub and play. Manually move one generated keyframe and confirm Premiere
    retains the edit. Re-run Apply and confirm the existing-key safety gate
    refuses to duplicate the animation.
11. Test a graphic with pre-existing Position/Opacity keys; Apply must refuse
    without changing those keys.
12. Close Premiere and run `scripts/uninstall-cep.ps1` when finished.

This procedure is required before claiming the acceptance criteria. Browser
preview and static source checks cannot prove Premiere keyframe creation.

For CEP remote debugging, copy [`debug/cep.debug.xml`](../debug/cep.debug.xml)
to `%APPDATA%\Adobe\CEP\extensions\.debug`, restart Premiere, then open
`http://localhost:8088` in a Chromium browser. Restore any existing `.debug`
entries when finished.

