# CamBam: remove nested (inner) text contours

`text-no-inner-contours.py` and `text-no-inner-contours.vbs` are CamBam scripts to clean text outlines by:
1. Converting selected text to polylines.
2. Removing any selected closed contour that is fully inside another selected closed contour.

This is useful for text-based artwork where letters create nested loops and you only want outer perimeters for contour cutting.

## Install

1. Copy either script into your CamBam script folder:
   - `...\CamBam\scripts\` (Windows default install layout)
2. In CamBam, select the text objects or converted contour objects.
3. Open `Script > New` (Python or VBScript). Paste and run the matching script, or open it from file depending on your CamBam version.
4. Press `F5`.

Use `text-no-inner-contours.py` if your CamBam install has Python scripting enabled. Use `text-no-inner-contours.vbs` if you are using the built-in VBScript host.

## Behavior

- If selected items include text entities, script attempts to convert those text items first (`PolylineUtils.PolyLinesConvert`).
- Only closed polylines with at least 3 segments are considered.
- Nested closed shapes are removed from the drawing.

## Notes

- This version is conservative: contours that intersect an outer contour are skipped.
- If you need a different policy (for example keeping only exact child contours of letters), edit the containment test in the script.
- There is no undo generated for all hosts; save before running on production files.
