"""The desktop's REAL Report Center over one job, offscreen and read only.

    python report-center-python-truth.py <pdf_fast_viewer.py>   (job + cases on stdin)

stdin is JSON {"job": {page: [items]}, "cases": [{id, key, floor, trade,
materials, groupBy, costs, subtotals, notes, sheets, totals (the last
three optional, off)}], "rows": optional true, "metadata": optional (the
job's; {"project_name": "Job"} without), "settings": optional (the
letterhead's company_* keys), "takeoff_name": optional, "work_area_names":
optional ({area id: name}, handed to the dialog as _open_report hands a job
with work areas), "work_area": optional ({area_id, label, list_id}: the
dialog is handed that area's store and counted test as _open_report(area_id)
hands them -- the desktop's own work_area_store, takeoff_store,
_takeoff_keep and _work_area_keep, run on a stand-in holding the job, over
the window's own counted_filter), "counting": optional true (the whole
takeoff's dialog handed the window's own counted_filter and revision_label,
as _open_report hands them; without it, and without work_area, no counted
test: everything counts), "pages": optional (how many sheets the job has;
the highest page key + 1 without)}. The counted test is the desktop's own
counted_filter, item_counts_towards and every method they reach, run on a
stand-in window (_CountingWin) whose data is the job and its metadata
(revisions, bookings): what a sheet counts from is the WHOLE job's, also in
an area's report. No logo is
printed (the web has none): the module's logo paths point at nothing.
Prints JSON
{"floors": [...], "trades": [...], "html": {id: the report's HTML, or null
when the combo has no such choice}, "rule": whether the source reads cost
types by the one rule, "credits": whether it shows a credit in a total,
"cells": whether a money cell that rounds to nothing reads "$0.00",
"rows": with "rows" asked, the CSV's rows, "options": the dialog's ticks
in the order it lays them out, [their words, ticked], as it opens,
"dims_tip": the dimensions tick's hover words, "reports": its REPORTS
(key, name, hover), "groupby": the Group box's choices} -- what
ReportCenterDialog._build_html makes with its own combos and ticks set, and
what TakeoffReportDialog._collect_items gives the CSV, nothing lifted or
copied.
"""
import io
import json
import os
import sys

os.environ["QT_QPA_PLATFORM"] = "offscreen"
sys.dont_write_bytecode = True


def main():
    src = sys.argv[1]
    sys.path.insert(0, os.path.dirname(os.path.abspath(src)))
    try:
        import pdf_fast_viewer as V
        from PyQt5.QtWidgets import QApplication
    except Exception as e:  # noqa: BLE001 -- said, not swallowed
        print(json.dumps({"error": f"{type(e).__name__}: {e}"}))
        return
    app = QApplication.instance() or QApplication([])
    # node writes the job as UTF-8; read in the Windows code page, 'écrou'
    # reached the desktop as 'Ã©crou' and was compared under a name it never
    # had (the answer goes back as ASCII: json.dumps escapes the rest)
    req = json.load(io.TextIOWrapper(sys.stdin.buffer, encoding="utf-8"))
    meas = {int(k): v for k, v in req["job"].items()}
    # no logo on any letterhead: the web prints none, and a page compared
    # word for word must not carry this machine's picture
    from pathlib import Path
    V.REPORT_LOGO_PATH = V.LOGO_PATH = Path(os.devnull) / "no-logo.png"
    V.report_logo_path = lambda settings=None: None

    class _Settings(dict):
        """What the dialog asks of Settings: get, and a set it may call."""
        def set(self, k, v):
            self[k] = v
    md = req["metadata"] if req.get("metadata") is not None else {"project_name": "Job"}
    st = req.get("settings")
    counted = None
    rev_label = None
    wa = req.get("work_area")
    import inspect
    import types

    def _own(cls, obj, name):
        """`name` of the desktop class `cls`, bound to the stand-in `obj`
        as the real object would hold it (a static method unbound)."""
        f = inspect.getattr_static(cls, name, None)
        if f is None:
            raise AttributeError(name)
        if isinstance(f, staticmethod):
            return f.__func__
        if isinstance(f, classmethod):
            return types.MethodType(f.__func__, cls)
        if callable(f):
            return types.MethodType(f, obj)
        return f

    class _GL:
        """The canvas as the counting methods read it: the job's items, and
        GLPageWidget's own methods for the rest."""
        def __init__(self, store):
            self._measurements = store

        def active_takeoff_list(self):
            return ""

        def __getattr__(self, name):
            v = _own(V.GLPageWidget, self, name)
            object.__setattr__(self, name, v)
            return v

    n_pages = int(req.get("pages") or (max([k for k in meas if k >= 0], default=0) + 1))

    class _CountingWin:
        """The window as counted_filter, revision_label, takeoff_store and
        work_area_store read it: its data is the job (the whole store, the
        metadata, its revisions, one image per sheet), every method the
        desktop's own (PDFCacheViewer's, looked up as the window would)."""
        def __init__(self):
            self.metadata = md
            self._revisions = list(md.get("revisions") or [])
            self.images = [None] * n_pages
            self.gl_widget = _GL(meas)

        def active_takeoff_list(self):
            return ""

        def __getattr__(self, name):
            # (looked up once: the counted test asks thousands of times)
            v = _own(V.PDFCacheViewer, self, name)
            object.__setattr__(self, name, v)
            return v
    if wa:
        # _open_report(area_id): the area's store and the counted test with
        # its takeoff and the area composed in, by the desktop's own methods
        # -- over the window's own counted_filter (the WHOLE job's)
        _rec = {"area_id": wa["area_id"], "label": wa.get("label", ""),
                "list_id": wa.get("list_id", "")}

        class _AreaWin(_CountingWin):
            def work_area(self, aid):
                return _rec if aid == _rec["area_id"] else None
        win = _AreaWin()
        keep = V.PDFCacheViewer._takeoff_keep(win.counted_filter(), _rec["list_id"])
        counted = V.PDFCacheViewer._work_area_keep(keep, _rec["area_id"])
        rev_label = win.revision_label
        meas = win.work_area_store(_rec["area_id"])
    elif req.get("counting"):
        # _open_report() in a job with only Main: the store as it is, the
        # window's counted_filter and revision_label
        win = _CountingWin()
        counted = win.counted_filter()
        rev_label = win.revision_label
    extra = {}
    if req.get("work_area_names") is not None:
        extra["work_area_names"] = req["work_area_names"]
    d = V.ReportCenterDialog(meas, lambda pg: "X1.0", md,
                             settings=_Settings(st) if st is not None else None,
                             counted=counted,
                             takeoff_name=req.get("takeoff_name"),
                             **({"rev_label_fn": rev_label} if rev_label is not None else {}),
                             **extra)
    keys = [k for k, _l, _t in d.REPORTS]
    combo = lambda c: [c.itemData(i) for i in range(1, c.count())]
    out = {"floors": combo(d._floor_combo), "trades": combo(d._trade_combo), "html": {},
           # does this source read cost types by the one rule ('labor' in any
           # capitals is LABOR, anything else MATERIAL)? 3.11 has _is_labor;
           # 3.10 compares with 'labor' alone
           "rule": callable(getattr(V, "_is_labor", None)),
           # does it show a credit in a total ("$-250.00": the estimator's
           # decision 2026-12-05)? 3.11 has _money_shows; 3.10 printed no
           # money in a total of zero or less
           "credits": callable(getattr(V, "_money_shows", None)),
           # does a money cell that rounds to nothing read "$0.00", never
           # "$-0.00" (the 3.11 review: _money_cell)?
           "cells": callable(getattr(V, "_money_cell", None))}
    # the dialog's ticks as it opens, in the order its layout holds them
    from PyQt5.QtWidgets import QCheckBox

    def _walk(lay):
        for i in range(lay.count()):
            it = lay.itemAt(i)
            if it.widget() is not None:
                yield it.widget()
            elif it.layout() is not None:
                yield from _walk(it.layout())
    out["options"] = [[w.text(), w.isChecked()] for w in _walk(d.layout())
                      if isinstance(w, QCheckBox)]
    out["dims_tip"] = d._cb_dims.toolTip()
    out["reports"] = [list(r) for r in d.REPORTS]
    out["groupby"] = [d._groupby_combo.itemText(i) for i in range(d._groupby_combo.count())]
    if req.get("rows"):
        # the CSV's rows (and the workbook's All Items): the desktop's own
        # TakeoffReportDialog._collect_items and _iter_measurements, on a
        # bare object holding what they read -- every sheet, no filter,
        # rulers listed, nothing counted apart
        class _Rows:
            _iter_measurements = V.TakeoffReportDialog._iter_measurements
            _collect_items = V.TakeoffReportDialog._collect_items

            def _sheet_disp(self, page_idx, m):
                return "—" if page_idx < 0 else "X1.0"
        t = _Rows()
        t._measurements = meas
        t._filter_rev, t._counted, t._include_dims = "__counted__", None, True
        t._filter_floor, t._filter_cat, t._filter_ctype = "All Floors", "All Categories", "all"
        out["rows"] = t._collect_items()
        # ...and the lines csv.writer makes of them, as _export_csv writes
        # them (its columns: rounding-parity checks the list is the web's)
        import csv
        buf = io.StringIO()
        w = csv.writer(buf)
        for row in out["rows"]:
            w.writerow([row.get(k, "") for k in (
                "ItemName", "ItemDescription", "ItemFloorLevel", "ItemLocation",
                "ItemCategory", "ItemSubCategory", "ItemCostType", "ItemType",
                "ItemArea", "ItemDistance", "ItemCount", "ItemUnitCost", "ItemTotalCost")])
        out["csv"] = buf.getvalue().split("\r\n")[:-1]
    for case in req["cases"]:
        d._applying = True
        fl, tr = case["floor"], case["trade"]
        i = d._floor_combo.findData(fl) if fl is not None else 0
        j = d._trade_combo.findData(tr) if tr is not None else 0
        if i < 0 or j < 0:
            out["html"][case["id"]] = None
            continue
        d._floor_combo.setCurrentIndex(i)
        d._trade_combo.setCurrentIndex(j)
        d._groupby_combo.setCurrentIndex(case["groupBy"])
        d._cb_mats.setChecked(case["materials"])
        d._cb_costs.setChecked(case["costs"])
        d._cb_subs.setChecked(case["subtotals"])
        d._cb_notes.setChecked(bool(case.get("notes")))
        d._cb_sheets.setChecked(bool(case.get("sheets")))
        d._cb_totals.setChecked(bool(case.get("totals")))
        d._list.setCurrentRow(keys.index(case["key"]))
        d._applying = False
        out["html"][case["id"]] = d._build_html()
    sys.stdout.write(json.dumps(out))
    sys.stdout.flush()
    del app


if __name__ == "__main__":
    main()
    # (a Qt dialog torn down at interpreter exit can crash after the answer
    # is written; the answer is what counts)
    sys.stdout.flush()
    os._exit(0)
