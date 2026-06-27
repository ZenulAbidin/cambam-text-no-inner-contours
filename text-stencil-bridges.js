// CamBam 0.9.x JScript
//
// Select converted text polylines, then run this script.
// It detects closed contours nested inside other closed contours and makes
// a vertical stencil bridge by splitting the contours at two vertical lines.
//
// Edit these two values to match your drawing units.
var BRIDGE_WIDTH = 0.125;
var INTERSECTION_TOLERANCE = 0.01;

// How far above/below the containing contour to extend the virtual cutter.
var CUTTER_OVERHANG = 1.0;

function tell(message) {
    var wrote = false;

    try {
        app.LogMessage(message);
        wrote = true;
    } catch (e1) {
    }

    if (!wrote) {
        try {
            MessageBox.Show(message);
            wrote = true;
        } catch (e2) {
        }
    }
}

function getView() {
    try {
        return CamBamUI.MainUI.ActiveView;
    } catch (e1) {
    }

    try {
        return app.ActiveView;
    } catch (e2) {
    }

    return null;
}

function toArray(items) {
    var out = [];
    var i;
    var n;

    if (items == null) {
        return out;
    }

    try {
        n = items.length;
        for (i = 0; i < n; i = i + 1) {
            out[out.length] = items[i];
        }
        return out;
    } catch (e1) {
    }

    try {
        n = items.Length;
        for (i = 0; i < n; i = i + 1) {
            out[out.length] = items[i];
        }
        return out;
    } catch (e2) {
    }

    try {
        n = items.Count;
        for (i = 0; i < n; i = i + 1) {
            out[out.length] = items.Item(i);
        }
        return out;
    } catch (e3) {
    }

    return out;
}

function arrayCount(items) {
    if (items == null) {
        return 0;
    }

    try {
        return items.length;
    } catch (e1) {
    }

    try {
        return items.Length;
    } catch (e2) {
    }

    try {
        return items.Count;
    } catch (e3) {
    }

    return 0;
}

function isPolyline(entity) {
    var primitiveType = "";

    try {
        primitiveType = String(entity.PrimitiveType).toLowerCase();
    } catch (e1) {
    }

    if (primitiveType == "polyline") {
        return true;
    }

    try {
        return String(entity.GetType().Name).toLowerCase() == "polyline";
    } catch (e2) {
    }

    return false;
}

function isClosedPolyline(entity) {
    if (!isPolyline(entity)) {
        return false;
    }

    try {
        return Boolean(entity.Closed) && Number(entity.NumSegments) >= 3;
    } catch (e1) {
    }

    return false;
}

function newPolyline() {
    try {
        return new Polyline();
    } catch (e1) {
    }

    try {
        return new CamBam.CAD.Polyline();
    } catch (e2) {
    }

    throw new Error("Could not create a CamBam Polyline object.");
}

function makeVerticalLine(x, y1, y2) {
    var line = newPolyline();

    line.Add(x, y1, 0);
    line.Add(x, y2, 0);
    line.Closed = false;

    return line;
}

function boundsFromDigitizedPoints(poly) {
    var points;
    var count;
    var i;
    var p;
    var b = null;

    try {
        points = poly.DigitizePolyline();
    } catch (e1) {
        points = null;
    }

    count = arrayCount(points);
    if (count == 0) {
        return null;
    }

    for (i = 0; i < count; i = i + 1) {
        try {
            p = points[i];
        } catch (e2) {
            try {
                p = points.Item(i);
            } catch (e3) {
                p = null;
            }
        }

        if (p != null) {
            if (b == null) {
                b = {
                    left: Number(p.X),
                    right: Number(p.X),
                    bottom: Number(p.Y),
                    top: Number(p.Y)
                };
            } else {
                if (Number(p.X) < b.left) {
                    b.left = Number(p.X);
                }
                if (Number(p.X) > b.right) {
                    b.right = Number(p.X);
                }
                if (Number(p.Y) < b.bottom) {
                    b.bottom = Number(p.Y);
                }
                if (Number(p.Y) > b.top) {
                    b.top = Number(p.Y);
                }
            }
        }
    }

    return b;
}

function getBounds(poly) {
    var region;
    var b;

    try {
        region = poly.GetRegion();
        b = {
            left: Number(region.Left),
            right: Number(region.Right),
            bottom: Number(region.Bottom),
            top: Number(region.Top)
        };
        if (!isNaN(b.left) && !isNaN(b.right) && !isNaN(b.bottom) && !isNaN(b.top)) {
            return b;
        }
    } catch (e1) {
    }

    try {
        region = poly.GetRegion();
        b = {
            left: Number(region.X),
            right: Number(region.X) + Number(region.Width),
            bottom: Number(region.Y),
            top: Number(region.Y) + Number(region.Height)
        };
        if (!isNaN(b.left) && !isNaN(b.right) && !isNaN(b.bottom) && !isNaN(b.top)) {
            return b;
        }
    } catch (e2) {
    }

    return boundsFromDigitizedPoints(poly);
}

function areaOfBounds(b) {
    return Math.abs((b.right - b.left) * (b.top - b.bottom));
}

function containsBounds(outer, inner, tolerance) {
    return inner.left >= outer.left - tolerance &&
        inner.right <= outer.right + tolerance &&
        inner.bottom >= outer.bottom - tolerance &&
        inner.top <= outer.top + tolerance;
}

function overlapsBounds(a, b, tolerance) {
    return !(a.right < b.left - tolerance ||
        a.left > b.right + tolerance ||
        a.top < b.bottom - tolerance ||
        a.bottom > b.top + tolerance);
}

function polylineContainsPolyline(outer, inner, tolerance) {
    var outerBounds = getBounds(outer);
    var innerBounds = getBounds(inner);

    if (outerBounds == null || innerBounds == null) {
        return false;
    }

    if (!containsBounds(outerBounds, innerBounds, tolerance)) {
        return false;
    }

    try {
        if (outer.Intersects(inner)) {
            return false;
        }
    } catch (e1) {
    }

    try {
        return Boolean(outer.PolylineInsidePolyline(inner, tolerance));
    } catch (e2) {
    }

    try {
        return Boolean(outer.PolylineInsidePolyline(inner));
    } catch (e3) {
    }

    // Fallback for older script hosts: bounding box containment is enough
    // for ordinary converted text loops.
    return true;
}

function polylineIntersections(poly, cutter, tolerance) {
    try {
        return Polyline.PolylineIntersections(poly, cutter, tolerance);
    } catch (e1) {
    }

    try {
        return CamBam.CAD.Polyline.PolylineIntersections(poly, cutter, tolerance);
    } catch (e2) {
    }

    try {
        return poly.PolylineIntersections(poly, cutter, tolerance);
    } catch (e3) {
    }

    return null;
}

function splitByCutter(poly, cutter, tolerance) {
    var intersections = polylineIntersections(poly, cutter, tolerance);
    var pieces;

    if (arrayCount(intersections) == 0) {
        return [poly];
    }

    try {
        pieces = poly.SplitAtPoints(intersections, tolerance);
        pieces = toArray(pieces);
        if (pieces.length > 0) {
            return pieces;
        }
    } catch (e1) {
    }

    return [poly];
}

function splitBySlot(poly, leftCutter, rightCutter, tolerance) {
    var firstPieces = splitByCutter(poly, leftCutter, tolerance);
    var result = [];
    var i;
    var secondPieces;
    var j;

    for (i = 0; i < firstPieces.length; i = i + 1) {
        secondPieces = splitByCutter(firstPieces[i], rightCutter, tolerance);
        for (j = 0; j < secondPieces.length; j = j + 1) {
            result[result.length] = secondPieces[j];
        }
    }

    return result;
}

function fragmentIsInBridgeSlot(poly, slot, tolerance) {
    var b = getBounds(poly);
    var width;

    if (b == null) {
        return false;
    }

    width = b.right - b.left;

    return b.left >= slot.left - tolerance &&
        b.right <= slot.right + tolerance &&
        width <= (slot.right - slot.left) + (2 * tolerance);
}

function addEntity(doc, entity) {
    doc.Add(entity);
    try {
        entity.Update();
    } catch (e1) {
    }
}

function removeEntity(doc, entity) {
    try {
        doc.RemovePrimitive(entity);
        return true;
    } catch (e1) {
    }

    return false;
}

function buildBridgeSpecs(polylines) {
    var specs = [];
    var bounds = [];
    var i;
    var j;
    var bestParent;
    var bestArea;
    var candidateArea;
    var centerX;
    var parentBounds;
    var innerBounds;

    for (i = 0; i < polylines.length; i = i + 1) {
        bounds[i] = getBounds(polylines[i]);
    }

    for (i = 0; i < polylines.length; i = i + 1) {
        if (bounds[i] == null) {
            continue;
        }

        bestParent = -1;
        bestArea = 0;

        for (j = 0; j < polylines.length; j = j + 1) {
            if (i == j || bounds[j] == null) {
                continue;
            }

            candidateArea = areaOfBounds(bounds[j]);
            if (candidateArea <= areaOfBounds(bounds[i])) {
                continue;
            }

            if (polylineContainsPolyline(polylines[j], polylines[i], INTERSECTION_TOLERANCE)) {
                if (bestParent < 0 || candidateArea < bestArea) {
                    bestParent = j;
                    bestArea = candidateArea;
                }
            }
        }

        if (bestParent >= 0) {
            parentBounds = bounds[bestParent];
            innerBounds = bounds[i];
            centerX = (innerBounds.left + innerBounds.right) / 2.0;

            specs[specs.length] = {
                left: centerX - (BRIDGE_WIDTH / 2.0),
                right: centerX + (BRIDGE_WIDTH / 2.0),
                bottom: parentBounds.bottom - CUTTER_OVERHANG,
                top: parentBounds.top + CUTTER_OVERHANG,
                parentBounds: parentBounds
            };
        }
    }

    return specs;
}

function processSlot(doc, currentPolylines, slot) {
    var leftCutter = makeVerticalLine(slot.left, slot.bottom, slot.top);
    var rightCutter = makeVerticalLine(slot.right, slot.bottom, slot.top);
    var next = [];
    var parentBox = {
        left: slot.parentBounds.left - INTERSECTION_TOLERANCE,
        right: slot.parentBounds.right + INTERSECTION_TOLERANCE,
        bottom: slot.parentBounds.bottom - INTERSECTION_TOLERANCE,
        top: slot.parentBounds.top + INTERSECTION_TOLERANCE
    };
    var i;
    var j;
    var poly;
    var b;
    var pieces;
    var changed;

    for (i = 0; i < currentPolylines.length; i = i + 1) {
        poly = currentPolylines[i];
        b = getBounds(poly);

        if (b == null || !overlapsBounds(b, parentBox, INTERSECTION_TOLERANCE)) {
            next[next.length] = poly;
            continue;
        }

        pieces = splitBySlot(poly, leftCutter, rightCutter, INTERSECTION_TOLERANCE);
        changed = !(pieces.length == 1 && pieces[0] == poly);

        if (!changed) {
            next[next.length] = poly;
            continue;
        }

        removeEntity(doc, poly);

        for (j = 0; j < pieces.length; j = j + 1) {
            if (!fragmentIsInBridgeSlot(pieces[j], slot, INTERSECTION_TOLERANCE)) {
                pieces[j].Closed = false;
                addEntity(doc, pieces[j]);
                next[next.length] = pieces[j];
            }
        }
    }

    return next;
}

function main() {
    var view = getView();
    var doc;
    var selected;
    var selectedArray;
    var polylines = [];
    var i;
    var specs;
    var current;

    if (view == null) {
        tell("No active CamBam view.");
        return;
    }

    doc = view.CADFile;
    selected = view.SelectedEntities;
    selectedArray = toArray(selected);

    if (selectedArray.length == 0) {
        tell("Select converted text polylines first.");
        return;
    }

    for (i = 0; i < selectedArray.length; i = i + 1) {
        if (isClosedPolyline(selectedArray[i])) {
            polylines[polylines.length] = selectedArray[i];
        }
    }

    if (polylines.length < 2) {
        tell("Need at least two selected closed polylines. Convert text to polylines first.");
        return;
    }

    specs = buildBridgeSpecs(polylines);
    if (specs.length == 0) {
        tell("No nested closed contours found. Nothing changed.");
        return;
    }

    current = polylines;
    for (i = 0; i < specs.length; i = i + 1) {
        current = processSlot(doc, current, specs[i]);
    }

    try {
        doc.OnModified();
    } catch (e1) {
    }

    try {
        view.RefreshView();
    } catch (e2) {
    }

    tell("Created " + String(specs.length) + " stencil bridge slot(s).");
}

main();
