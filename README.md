# Guilloche Studio for Adobe Illustrator

A CEP panel for Adobe Illustrator that generates security-print style guilloche patterns: rosettes, spirographs, wave borders, banknote-style backgrounds, portrait line screens and text rendered as guilloche. Everything is drawn from original geometry code. You control every number, preview live in the panel, then draw into Illustrator or export SVG in millimetres.

Built for a print shop workflow (certificates, vouchers, security backgrounds) by a working graphic designer, with the code written in plain JavaScript and ExtendScript.

**Status: early, experimental (v1.5).** The pattern math, preview and SVG export have been exercised in a modern browser and in Node. The "Draw in Illustrator" step (ExtendScript) has had only limited testing inside Illustrator, so expect rough edges. Bug reports are welcome.

## What it does

- Multi-harmonic rosettes (up to 3 waves on the radius)
- True spirograph curves (hypotrochoid and epitrochoid)
- Wave ring, straight border band, wavy page-size frame, wavy spiral, radial fan
- Woven background (crossing wave lines, banknote style)
- Image to guilloche: lines thicken and tighten with the image brightness (portraits, logos)
- Text as guilloche: type a word and it becomes wave lines, either readable directly or hidden in the wave phase ("latent" mode) so it shows at a slant
- Full numeric control: amplitude, frequency, phase, samples, offsets, rotation
- Nested copies (count, phase step, size step, rotation step), mirror, step and repeat grid
- Variable line width along the path (drawn as a real outline fill)
- Per-layer shadow, dash, opacity and white knock-out underlay
- Colours: RGB, CMYK, or named spot colour with ink percentage; two-colour gradient or rainbow across copies
- Ready-made templates (classic certificate, banknote, rainbow frame, sunburst, portrait from image, word guilloche)
- Output: draw directly into a new Illustrator layer, or save SVG in millimetres

## Requirements

- Adobe Illustrator CC 2015.2 or newer (manifest host range 16.0 and up)
- Windows for the bundled installer; on macOS copy the folder by hand (see below)

## Install

1. Close Illustrator.
2. Copy this repository folder to your CEP extensions folder:
   - Windows: `%APPDATA%\Adobe\CEP\extensions\GuillocheStudio`
   - macOS: `~/Library/Application Support/Adobe/CEP/extensions/GuillocheStudio`
3. Enable unsigned extensions (needed because the panel is not code-signed). On Windows, `install/Install-Windows.bat` does steps 2 and 3 for you. By hand, set the `PlayerDebugMode` value to `1` under `HKCU\Software\Adobe\CSXS.<n>` for n = 5 to 13. On macOS run `defaults write com.adobe.CSXS.<n> PlayerDebugMode 1`.
4. Start Illustrator and open Window > Extensions > FV Guilloche Studio.

## Use

1. Set the page size at the top. The frame and background are built to it.
2. Pick a template, or add a layer of any type. Each layer has a card with all its parameters.
3. For image layers, pick a picture. A clear portrait on a light background works best.
4. "Draw in Illustrator" puts all layers on a new layer named "FV Guilloche" plus the time, so one delete removes the result. "Save SVG" exports the same drawing in millimetres.

Guilloche lines are very thin. For print keep stroke width at 0.1 mm or more.

## Layout

```
CSXS/manifest.xml   CEP manifest
index.html          panel UI
js/panel.js         UI and layer logic
js/guilloche.js     curve generators
js/layers.js        layer composition and SVG export
jsx/main.jsx        ExtendScript that draws into Illustrator
js/CSInterface.js   Adobe CEP helper (third-party)
install/            Windows installer
```

## Licence

MIT for the project code. See `LICENSE`. `js/CSInterface.js` is Adobe's CEP helper library and keeps Adobe's own terms.
