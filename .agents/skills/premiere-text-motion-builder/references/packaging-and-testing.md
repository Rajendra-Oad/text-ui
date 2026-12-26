# Packaging and testing

## Installer options
| Option | Use when |
|---|---|
| Inno Setup .exe | Full control, no signing, easy for personal use. Recommended. |
| ZXP + ZXPInstaller | Signed distribution to others. Needs a certificate. |
| Manual folder copy + .reg | Quick dev machine setup. |

### Inno Setup must
- Copy the extension to `{userappdata}\Adobe\CEP\extensions\com.hi.textmotion\`
- Write registry `HKCU\Software\Adobe\CSXS.11`, `PlayerDebugMode` = `1` (string)
- Include an uninstaller that removes the folder
- Not ship `.debug` or source maps

## Test checklist
1. Panel opens from Window > Extensions with no blank screen.
2. `ping()` round trip returns the Premiere version.
3. No selection: the panel shows a clear message, not an error popup.
4. Apply each preset category (entrance, exit, emphasis, loop) to a text/graphic clip.
5. Undo (Ctrl+Z) fully reverts a preset.
6. Alignment buttons work on 1 clip and on several clips.
7. Different sequence sizes: 1080p, vertical 1080x1920, 4K.
8. Different clip lengths (shorter than preset duration).
9. Reopen the project: keyframes persist.
10. Fresh install on a clean user profile, then uninstall.
11. Panel stays responsive on the low-spec machine (no lag after 20 applies).
