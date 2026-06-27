# CamBam: remove nested (inner) text contours

`text-no-inner-contours.py` and `text-no-inner-contours.vbs` are CamBam scripts to clean text outlines by:
1. Converting selected text to polylines.
2. Removing any selected closed contour that is fully inside another selected closed contour.

This is useful for text-based artwork where letters create nested loops and you only want outer perimeters for contour cutting.

## Which file should I use?

For CamBam `0.9.x` on Windows 7, use:

`text-no-inner-contours.vbs`

You do not need `python.exe` for the VBScript version. Use `text-no-inner-contours.py` only if your CamBam install explicitly has Python/IronPython scripting enabled.

## Download

1. Open the GitHub repository page.
2. Click the file you want, usually `text-no-inner-contours.vbs`.
3. Click `Raw`.
4. Right-click the page and choose `Save As...`.
5. Save it as `text-no-inner-contours.vbs`.

Make sure Windows does not save it as `text-no-inner-contours.vbs.txt`.

## Install In CamBam 0.9.x

1. Copy either script into your CamBam script folder:
   - `C:\Program Files\CamBam plus 0.9.8\scripts\`
   - or `C:\Program Files (x86)\CamBam plus 0.9.8\scripts\` on 64-bit Windows
2. Restart CamBam if it was already open.
3. Open or create your drawing with text.
4. Select the text objects you want to clean.
5. Run the script from CamBam's `Script` menu, or open the script file from the script editor and press `F5`.

Use `text-no-inner-contours.py` if your CamBam install has Python scripting enabled. Use `text-no-inner-contours.vbs` if you are using the built-in VBScript host.

## If Automatic Text Conversion Fails

Some CamBam 0.9 installs expose text conversion differently to scripts. If the script says text conversion failed:

1. Select the text in CamBam.
2. Use `Edit > Convert To > Polylines`.
3. Keep the new polylines selected.
4. Run `text-no-inner-contours.vbs` again.

## Basic Workflow

1. Type or import text in CamBam.
2. Select the text.
3. Run `text-no-inner-contours.vbs`.
4. Confirm the inner closed contours are gone.
5. Create your CAM operation from the remaining geometry.

## Behavior

- If selected items include text entities, script attempts to convert those text items first (`PolylineUtils.PolyLinesConvert`).
- Only closed polylines with at least 3 segments are considered.
- Nested closed shapes are removed from the drawing.
- Letters such as `A`, `O`, `P`, `R`, `D`, and `B` usually lose their internal closed loops.
- Letters such as `C`, `E`, `F`, `G`, `H`, `I`, and `J` are usually unchanged because they do not contain a nested closed contour.

## Notes

- This version is conservative: contours that intersect an outer contour are skipped.
- If you need a different policy (for example keeping only exact child contours of letters), edit the containment test in the script.
- There is no undo generated for all hosts; save before running on production files.
