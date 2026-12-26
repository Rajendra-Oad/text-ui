# Manual Premiere Pro 2023 test

This test must be performed with Premiere closed during installation.

1. Run `scripts/build-native.ps1` and confirm `dist/native/TextMotionNative.aex`
   exists.
2. Run PowerShell as Administrator and execute `scripts/install-native.ps1`.
3. Start Premiere Pro 2023 and create a sequence at 1920x1080 and 29.97 fps.
4. Add a solid-color still or generated clip with visible alpha edges. Apply
   `Text Motion Native` from Effects > Video Effects > TextMotion Native.
5. Confirm Effect Controls shows all seven controls and the effect name is not
   Skeleton.
6. Set Duration to 20 frames, Start Delay to 0, Vertical Distance to 80,
   Direction to Up, Easing to Ease Out, and Opacity to 100.
7. Scrub frames 0, 1, 10, 19, and 20. Confirm the layer moves from below into
   its original position and opacity increases deterministically.
8. Repeat on a transparent clip, 3840x2160, and a 720x1280 sequence. Confirm
   pixels outside the translated bounds remain transparent and no edge pixels
   are filled with garbage.
9. Render a short work area and compare two renders from the same project;
   they should match frame-for-frame.
10. Close Premiere and run `scripts/uninstall-native.ps1`. Confirm Skeleton
    remains installed and Text Motion Native is absent after restarting Premiere.

Runtime loading and visual results are not considered verified until these
steps have actually been performed.

