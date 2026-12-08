"""The desktop's REAL Excel export over one job, offscreen -- and any
workbook read back the same way.

    python workbook-python-truth.py <pdf_fast_viewer.py>   (job + cases on stdin)
    python workbook-python-truth.py --read <file.xlsx> ...

The first form: stdin is JSON {"job": {page: [items]}, "cases": [{id,
floor, trade, ctype ('all' | 'labor' | 'material'), dims}], "work": a
folder to write the workbooks in}. For each case it opens the desktop's
own TakeoffReportDialog (the Data Tables window the Report Center's Excel
button opens) on the job -- sheet labels "X<n>.0", the standalone bucket
"—" as _page_final_label says it -- sets its Floor, Trade / Category and
Type combos, and presses Export Excel: _export_excel runs as it is, with
only the save box (answered with a path in `work`), its message boxes and
reveal_in_explorer stood in for. Its workbook is read back with openpyxl.
And, with ctype 'all', the desktop's REAL Report Center's Estimate Summary
of the same job on the same floor and trade (its Include dimensions tick
as `dims`): the money of its LABOR and MATERIAL TOTAL lines, as printed.
First, as the desktop holds it, each multi-sheet item's total is in step
with the book: the desktop's own GLPageWidget._sync_group runs over every
master (its runs on a drawing its sheet is not counted from left out, by
the desktop's run_counts_towards and working_version_of: a job with no
revisions and no sheet_version counts every sheet's own drawing), the
measurement dicts and the main window stood in for by plain objects.
Prints JSON {"cases": {id: {"book": <read>, "said": [the message boxes'
titles], "sections": [[LABOR|MATERIAL, "$x"]] or null}}, "synced": {group
id: the master's total after _sync_group}}.

The second form prints {path: <read>} for workbooks made elsewhere (the
web's), read by the same openpyxl the same way.

<read> is {"sheets": [{"name", "rows": [[value, ...]], "formats": [[the
cell's number format, ...]], "styles": [[[fill, font colour, bold, font
size, horizontal alignment] or None under a merge, ...]], "merged":
["A2:I2", ...], "freeze",
"widths": {letter: width}, "header": the printed header's centre}],
"title": the workbook's own title}. Nothing is lifted or copied.
"""
import io
import json
import os
import re
import sys

os.environ["QT_QPA_PLATFORM"] = "offscreen"
sys.dont_write_bytecode = True


def style_of(c):
    """[fill, font colour, bold, font size, horizontal alignment] of one
    cell, as Excel paints it: a solid fill's colour and a font's colour as
    their last six hex digits (openpyxl reads "FFFFFF" back as "00FFFFFF",
    and a web "FFFFFFFF" means the same colour), '' for none. None for a
    cell a merge covers: the merge shows its first cell's."""
    from openpyxl.cell.cell import MergedCell
    if isinstance(c, MergedCell):
        return None

    def rgb(col):
        v = getattr(col, "rgb", None) if col is not None and getattr(col, "type", None) == "rgb" else None
        return v[-6:].upper() if isinstance(v, str) else ""
    f = c.fill
    fill = rgb(f.fgColor) if f is not None and f.fill_type == "solid" else ""
    return [fill, rgb(c.font.color), bool(c.font.b), c.font.sz, c.alignment.horizontal or ""]


def read_book(path):
    import openpyxl
    wb = openpyxl.load_workbook(path)
    out = {"sheets": [], "title": wb.properties.title}
    for ws in wb.worksheets:
        rows, fmts, styles = [], [], []
        for row in ws.iter_rows(min_row=1, max_row=ws.max_row):
            rows.append([c.value for c in row])
            fmts.append([c.number_format for c in row])
            styles.append([style_of(c) for c in row])
        out["sheets"].append({
            "name": ws.title, "rows": rows, "formats": fmts, "styles": styles,
            "merged": sorted(str(r) for r in ws.merged_cells.ranges),
            "freeze": ws.freeze_panes,
            "widths": {k: d.width for k, d in ws.column_dimensions.items() if d.customWidth},
            "header": ws.oddHeader.center.text,
        })
    return out


def desktop_sync(V, meas):
    """Run the desktop's own _sync_group over every multi-sheet master of
    `meas` (in place); {group id: the master's total}. Only the objects the
    desktop's methods are called on are stood in for: the GL widget (its
    _measurements) and the main window (its metadata and revisions)."""
    import types
    win = types.SimpleNamespace(metadata={}, _revisions=[])
    for name in ("working_version_of", "run_counts_towards"):
        setattr(win, name, types.MethodType(getattr(V.PDFCacheViewer, name), win))
    gl = types.SimpleNamespace(_measurements=meas, _current_page=0, _main_window=lambda: win)
    for name in ("_measurement_group", "_shape_counts", "_page_of_item", "_group_master",
                 "recompute_framing", "_sync_group"):
        if hasattr(V.GLPageWidget, name):
            setattr(gl, name, types.MethodType(getattr(V.GLPageWidget, name), gl))
    out = {}
    for pg in list(meas):
        for m in meas[pg]:
            if m.get("group_id") and not m.get("group_child"):
                gl._sync_group(m)
                out[m["group_id"]] = m.get("value")
    return out


def main():
    if sys.argv[1] == "--read":
        print(json.dumps({p: read_book(p) for p in sys.argv[2:]}))
        return
    src = sys.argv[1]
    sys.path.insert(0, os.path.dirname(os.path.abspath(src)))
    try:
        import pdf_fast_viewer as V
        from PyQt5.QtWidgets import QApplication
    except Exception as e:  # noqa: BLE001 -- said, not swallowed
        print(json.dumps({"error": f"{type(e).__name__}: {e}"}))
        return
    app = QApplication.instance() or QApplication([])  # noqa: F841
    req = json.load(io.TextIOWrapper(sys.stdin.buffer, encoding="utf-8"))
    meas = {int(k): v for k, v in req["job"].items()}
    work = req["work"]
    # no logo on the Report Center's letterhead (this machine's picture is
    # not the job's)
    from pathlib import Path
    V.REPORT_LOGO_PATH = V.LOGO_PATH = Path(os.devnull) / "no-logo.png"
    V.report_logo_path = lambda settings=None: None

    said = []
    answer = {"path": ""}
    V.QFileDialog.getSaveFileName = staticmethod(lambda *a, **k: (answer["path"], ""))
    V.QMessageBox.information = staticmethod(lambda *a, **k: said.append(a[1]))
    V.QMessageBox.critical = staticmethod(lambda *a, **k: said.append(f"{a[1]}: {a[2]}"))
    V.reveal_in_explorer = lambda path: None
    label = lambda pg: "—" if pg < 0 else f"X{pg + 1}.0"

    out = {"cases": {}, "synced": desktop_sync(V, meas)}
    for case in req["cases"]:
        d = V.TakeoffReportDialog(meas, label, include_dimensions=bool(case["dims"]))
        fl, tr = case.get("floor"), case.get("trade")
        i = d._floor_combo.findText(fl) if fl is not None else 0
        j = d._cat_combo.findText(tr) if tr is not None else 0
        if i < 0 or j < 0:
            out["cases"][case["id"]] = None
            continue
        d._floor_combo.setCurrentIndex(i)
        d._cat_combo.setCurrentIndex(j)
        d._ctype_combo.setCurrentIndex({"all": 0, "labor": 1, "material": 2}[case.get("ctype", "all")])
        said.clear()
        answer["path"] = os.path.join(work, f"desk-{case['id']}.xlsx")
        d._export_excel()
        got = {"said": list(said), "book": read_book(answer["path"]) if os.path.exists(answer["path"]) else None,
               "sections": None}
        d.deleteLater()
        if case.get("ctype", "all") == "all":
            # the Estimate Summary of the same job, floor and trade
            rc = V.ReportCenterDialog(meas, label, {"project_name": "Job"})
            rc._applying = True
            fi = rc._floor_combo.findData(fl) if fl is not None else 0
            ti = rc._trade_combo.findData(tr) if tr is not None else 0
            if fi >= 0 and ti >= 0:
                rc._floor_combo.setCurrentIndex(fi)
                rc._trade_combo.setCurrentIndex(ti)
                rc._groupby_combo.setCurrentIndex(0)
                rc._cb_mats.setChecked(True)
                rc._cb_costs.setChecked(True)
                rc._cb_subs.setChecked(True)
                rc._cb_dims.setChecked(bool(case["dims"]))
                rc._list.setCurrentRow([k for k, _l, _t in rc.REPORTS].index("estimate"))
                rc._applying = False
                html = rc._build_html()
                got["sections"] = [[m.group(1), re.sub(r"<[^>]+>", "", m.group(2)).strip()]
                                   for m in re.finditer(r"(LABOR|MATERIAL) TOTAL: &nbsp;(.*?)</font>", html)]
            rc.deleteLater()
        out["cases"][case["id"]] = got
    sys.stdout.write(json.dumps(out))
    sys.stdout.flush()


main()
