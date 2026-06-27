' CamBam VBScript: remove nested closed contours from selected text/geometry.
' Select text or closed polylines, then run this script.

Const CONTAIN_TOLERANCE = 0.001

Sub Tell(message)
    On Error Resume Next
    app.LogMessage message
    If Err.Number <> 0 Then
        Err.Clear
        MsgBox message
    End If
    On Error GoTo 0
End Sub

Function EntityTypeName(entity)
    Dim primitiveName
    primitiveName = ""

    On Error Resume Next
    primitiveName = CStr(entity.PrimitiveType)
    If Err.Number <> 0 Then
        Err.Clear
    End If
    On Error GoTo 0

    EntityTypeName = LCase(primitiveName & " " & TypeName(entity))
End Function

Function IsTextEntity(entity)
    Dim name
    name = EntityTypeName(entity)
    IsTextEntity = (InStr(name, "text") > 0)
End Function

Function IsClosedPolyline(entity)
    Dim name, isClosed, segmentCount

    name = EntityTypeName(entity)
    If InStr(name, "polyline") = 0 Then
        IsClosedPolyline = False
        Exit Function
    End If

    On Error Resume Next
    isClosed = CBool(entity.Closed)
    segmentCount = CLng(entity.NumSegments)
    If Err.Number <> 0 Then
        Err.Clear
        IsClosedPolyline = False
    Else
        IsClosedPolyline = (isClosed And segmentCount >= 3)
    End If
    On Error GoTo 0
End Function

Function SafePerimeter(polyline)
    On Error Resume Next
    SafePerimeter = CDbl(polyline.GetPerimeter())
    If Err.Number <> 0 Then
        Err.Clear
        SafePerimeter = 0
    End If
    On Error GoTo 0
End Function

Sub WaitForIdle(view)
    Dim editMode

    On Error Resume Next
    Do
        Err.Clear
        Set editMode = view.CurrentEditMode
        If Err.Number <> 0 Then Exit Do
        If editMode Is Nothing Then Exit Do

        Err.Clear
        app.Sleep 1
        If Err.Number <> 0 Then Exit Do
    Loop
    On Error GoTo 0
End Sub

Function ConvertSelectedTextToPolylines(view)
    On Error Resume Next

    Err.Clear
    PolylineUtils.PolyLinesConvert view
    If Err.Number = 0 Then
        ConvertSelectedTextToPolylines = True
        On Error GoTo 0
        Exit Function
    End If

    Err.Clear
    CamBam.CAD.PolylineUtils.PolyLinesConvert view
    ConvertSelectedTextToPolylines = (Err.Number = 0)

    On Error GoTo 0
End Function

Sub SortPolylinesByPerimeterDescending(ByRef polylines, count)
    Dim i, j, temp

    If count < 2 Then Exit Sub

    For i = 0 To count - 2
        For j = i + 1 To count - 1
            If SafePerimeter(polylines(j)) > SafePerimeter(polylines(i)) Then
                Set temp = polylines(i)
                Set polylines(i) = polylines(j)
                Set polylines(j) = temp
            End If
        Next
    Next
End Sub

Function ContainsObject(objects, count, candidate)
    Dim i

    ContainsObject = False
    For i = 0 To count - 1
        If objects(i) Is candidate Then
            ContainsObject = True
            Exit Function
        End If
    Next
End Function

Function PolylinesIntersect(outer, inner)
    On Error Resume Next
    PolylinesIntersect = CBool(outer.Intersects(inner))
    If Err.Number <> 0 Then
        Err.Clear
        PolylinesIntersect = False
    End If
    On Error GoTo 0
End Function

Function PolylineContainsPolyline(outer, inner)
    On Error Resume Next

    Err.Clear
    PolylineContainsPolyline = CBool(outer.PolylineInsidePolyline(inner, CONTAIN_TOLERANCE))
    If Err.Number = 0 Then
        On Error GoTo 0
        Exit Function
    End If

    Err.Clear
    PolylineContainsPolyline = CBool(outer.PolylineInsidePolyline(inner))
    If Err.Number <> 0 Then
        Err.Clear
        PolylineContainsPolyline = False
    End If

    On Error GoTo 0
End Function

Sub Main()
    Dim view, doc, selected
    Dim entity, hasText
    Dim polylines(), polylineCount
    Dim remove(), removeCount
    Dim i, j, inner, outer

    On Error Resume Next
    Set view = CamBamUI.MainUI.ActiveView
    If Err.Number <> 0 Or view Is Nothing Then
        Err.Clear
        Set view = app.ActiveView
    End If
    On Error GoTo 0

    If view Is Nothing Then
        Tell "No active CamBam view."
        Exit Sub
    End If

    Set doc = view.CADFile
    Set selected = view.SelectedEntities

    If selected Is Nothing Then
        Tell "No entities selected."
        Exit Sub
    End If

    hasText = False
    For Each entity In selected
        If IsTextEntity(entity) Then
            hasText = True
            Exit For
        End If
    Next

    If hasText Then
        If ConvertSelectedTextToPolylines(view) Then
            WaitForIdle view
            Set selected = view.SelectedEntities
        Else
            Tell "Text conversion failed in this CamBam host. Convert selected text to polylines first, then run this script again."
            Exit Sub
        End If
    End If

    polylineCount = 0
    ReDim polylines(0)
    For Each entity In selected
        If IsClosedPolyline(entity) Then
            ReDim Preserve polylines(polylineCount)
            Set polylines(polylineCount) = entity
            polylineCount = polylineCount + 1
        End If
    Next

    If polylineCount < 2 Then
        Tell "Need at least two selected closed polylines."
        Exit Sub
    End If

    SortPolylinesByPerimeterDescending polylines, polylineCount

    removeCount = 0
    ReDim remove(0)

    For i = 0 To polylineCount - 1
        Set inner = polylines(i)
        If Not ContainsObject(remove, removeCount, inner) Then
            For j = 0 To i - 1
                Set outer = polylines(j)
                If Not ContainsObject(remove, removeCount, outer) Then
                    If Not PolylinesIntersect(outer, inner) Then
                        If PolylineContainsPolyline(outer, inner) Then
                            ReDim Preserve remove(removeCount)
                            Set remove(removeCount) = inner
                            removeCount = removeCount + 1
                            Exit For
                        End If
                    End If
                End If
            Next
        End If
    Next

    For i = 0 To removeCount - 1
        On Error Resume Next
        doc.RemovePrimitive remove(i)
        If Err.Number <> 0 Then
            Err.Clear
        End If
        On Error GoTo 0
    Next

    On Error Resume Next
    view.RefreshView
    On Error GoTo 0

    Tell "Removed " & CStr(removeCount) & " inside contour(s)."
End Sub

Main
