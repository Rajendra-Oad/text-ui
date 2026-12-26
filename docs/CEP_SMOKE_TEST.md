# Isolated CEP smoke test

`isolated-cep-smoke/` contains only a CSXS manifest and a static HTML page.
It has a unique bundle ID, uses CSXS 11.0, targets Premiere 23.x, and has no
ScriptPath, ExtendScript, external CSS, external JavaScript, Node, Canvas,
framework, or animation code.

To deploy for a runtime comparison, close Premiere and copy the folder as:

`%APPDATA%\Adobe\CEP\extensions\com.textmotionnative.cepsmoke`

Or run `scripts/install-cep-smoke.ps1` after closing Premiere.

Then restart Premiere and open Window > Extensions > Text Motion CEP Smoke Test.
Use `isolated-cep-smoke/cep.debug.xml` as the `.debug` entry if remote
inspection is needed; port 8091 was free during the audit.

Interpretation:

- If `CEP RENDER PASS` appears, CEP can render a minimal local extension and
  the remaining difference is in the production extension's manifest/runtime
  integration or document resources.
- If it is also dark/blank, the failure is in the Premiere CEP runtime,
  process/renderer initialization, or GPU path rather than the production UI.

