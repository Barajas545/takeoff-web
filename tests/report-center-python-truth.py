"""The desktop's REAL Report Center over one job, offscreen and read only.

    python report-center-python-truth.py <pdf_fast_viewer.py>   (job + cases on stdin)

stdin is JSON {"job": {page: [items]}, "cases": [{id, key, floor, trade,
materials, groupBy, costs, subtotals, notes (optional, off)}], "rows":
optional true}. Prints JSON
{"floors": [...], "trades": [...], "html": {id: the report's HTML, or null
when the combo has no such choice}, "rule": whether the source reads cost
types by the one rule, "credits": whether it shows a credit in a total,
"cells": whether a money cell that rounds to nothing reads "$0.00",
"rows": with "rows" asked, the CSV's rows} -- what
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
    d = V.ReportCenterDialog(meas, lambda pg: "X1.0", {"project_name": "Job"})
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
        d._cb_sheets.setChecked(False)
        d._cb_totals.setChecked(False)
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
