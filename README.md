# CamBam: stencil bridges for nested text contours

`text-stencil-bridges.js` is a CamBam 0.9.x JScript script for stencil-style text cleanup.

It does not delete inner contours. Instead, it follows the manual workflow of drawing two vertical lines through a nested contour, breaking the contours at intersections, then removing the small pieces inside that vertical slot. The result is open stencil geometry rather than closed inner islands.

## Which file should I use?

For CamBam `0.9.x` on Windows 7, use:

`text-stencil-bridges.js`

This is old Windows JScript syntax, not modern browser JavaScript. It uses `var`, not `let` or `const`.

## Download

1. Open the GitHub repository page.
2. Click `text-stencil-bridges.js`.
3. Click `Raw`.
4. Right-click the page and choose `Save As...`.
5. Save it as `text-stencil-bridges.js`.

Make sure Windows does not save it as `text-stencil-bridges.js.txt`.

## Install In CamBam 0.9.x

1. Copy `text-stencil-bridges.js` into your CamBam script folder:
   - `C:\Program Files\CamBam plus 0.9.8\scripts\`
   - or `C:\Program Files (x86)\CamBam plus 0.9.8\scripts\` on 64-bit Windows
2. Restart CamBam if it was already open.
3. Open or create your drawing with text.
4. Convert the text to polylines first.
5. Select the converted text polylines.
6. Run `text-stencil-bridges.js` from CamBam's `Script` menu, or open it in the script editor and press `F5`.

## Basic Workflow

1. Type or import text in CamBam.
2. Select the text.
3. Use `Edit > Convert To > Polylines`.
4. Select the resulting closed polylines.
5. Run `text-stencil-bridges.js`.
6. Confirm letters with holes now have bridge slots and no fully closed nested islands.
7. Create your CAM operation from the modified geometry.

## Settings

At the top of the script:

- `BRIDGE_WIDTH = 0.125`
- `INTERSECTION_TOLERANCE = 0.01`
- `CUTTER_OVERHANG = 1.0`

Change `BRIDGE_WIDTH` to control the distance between the two vertical cutter lines.

## Behavior

- The script assumes text has already been converted to polylines.
- Only selected closed polylines with at least 3 segments are considered.
- A nested contour gets a vertical bridge slot through its center.
- Letters such as `A`, `O`, `P`, `R`, `D`, and `B` usually get bridge slots.
- Letters such as `C`, `E`, `F`, `G`, `H`, `I`, and `J` are usually unchanged because they do not contain a nested closed contour.

## Notes

- Save a copy of your drawing before running the script.
- Very decorative fonts can produce unusual contour nesting. Test on one word first.
- There is no undo generated for all hosts; save before running on production files.
