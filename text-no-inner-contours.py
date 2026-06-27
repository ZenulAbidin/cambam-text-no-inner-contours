from CamBam.CAD import *
from CamBam.CAM import *
from CamBam.UI import CamBamUI


def _wait_for_idle(view):
    """Wait for asynchronous CAD operations started by utils/commands to finish."""
    try:
        while view.CurrentEditMode is not None:
            app.Sleep(1)
    except Exception:
        # best effort on older hosts where app or CurrentEditMode may differ
        pass


def _safe_perimeter(poly):
    try:
        return float(poly.GetPerimeter())
    except Exception:
        return 0.0


def _is_text(entity):
    ptype = str(entity.PrimitiveType) if hasattr(entity, "PrimitiveType") else ""
    return ptype in ("Text", "MText", "TextObject", "SimpleText")


def _is_closed_polyline(entity):
    return (
        str(entity.PrimitiveType) == "Polyline" and
        bool(entity.Closed) and
        hasattr(entity, "NumSegments") and
        entity.NumSegments >= 3
    )


def remove_inside_contours_for_selected_text():
    """
    Convert selected text to polylines (if needed), then remove any selected
    closed polyline that is fully contained by another selected closed polyline.
    """
    view = CamBamUI.MainUI.ActiveView
    if view is None:
        return

    doc = view.CADFile
    if doc is None:
        return

    selected = list(view.SelectedEntities) if view.SelectedEntities is not None else []
    if not selected:
        print "No entities selected."
        return

    # Convert selected text objects into actual geometry first so they can be analyzed.
    if any(_is_text(ent) for ent in selected):
        PolylineUtils.PolyLinesConvert(view)
        _wait_for_idle(view)
        selected = list(view.SelectedEntities) if view.SelectedEntities is not None else []

    polylines = [ent for ent in selected if _is_closed_polyline(ent)]
    if len(polylines) < 2:
        print "Need at least two closed polylines."
        return

    # Process largest-to-smallest so inner loops are tested against possible parents.
    polylines.sort(key=_safe_perimeter, reverse=True)
    remove = []
    tolerance = 0.001

    for i, inner in enumerate(polylines):
        if inner in remove:
            continue

        for outer in polylines[:i]:
            if outer in remove:
                continue

            # Shared edges or touching vertices are ignored for safety.
            try:
                if outer.Intersects(inner):
                    continue
            except Exception:
                # Older builds may not expose Intersects in all conditions.
                pass

            # If we have a robust fallback: a polyline inside another one.
            inside = False
            try:
                inside = bool(outer.PolylineInsidePolyline(inner, tolerance))
            except TypeError:
                try:
                    inside = bool(outer.PolylineInsidePolyline(inner))
                except Exception:
                    inside = False
            except Exception:
                inside = False

            if inside:
                remove.append(inner)
                break

    # Deduplicate in case any duplicates slip through.
    removed = []
    for p in remove:
        if p not in removed:
            removed.append(p)

    for ent in removed:
        try:
            doc.RemovePrimitive(ent)
        except Exception:
            print "Could not remove entity id:", getattr(ent, "ID", "?")

    print "Removed {0} inside contour(s).".format(len(removed))


remove_inside_contours_for_selected_text()
