"""Ground truth for js/core/framing-lines.js and the web's Materials manager,
taken from the desktop program itself (its floor rounds 1-6).

Two sources, neither re-typed:

  * framing.py, IMPORTED from beside pdf_fast_viewer.py (a pure module: no
    Qt, no files). Its line_key / normalize_key / _purpose_stem /
    line_role / migrate_role / roles_of / role_words / line_adds_of /
    _num_words / extra_words / is_applied / ceil_int / pool_boxes /
    is_counted_line run on the engine's OWN lines -- every assembly, every
    choice of every answer, counted and boxed nails -- plus edge cases;
  * pdf_fast_viewer.py, lifted BY TEXT (ast, a definition is exactly its own
    lines): _counted_box_of, _job_boxes, _count_words,
    ReportCenterDialog._unit_totals / _fmt_qty, GLPageWidget.
    _pin_floor_room_edits, and AssociatedItemsManagerDialog's _edit_item /
    _delete_item / accept / _suppressed, run as the methods of a stand-in
    dialog whose AssociatedItemDialog answers what the web's form answers.

THE LIFTED SET MUST BE A CLOSURE: every module name a lifted body reads is
lifted, a builtin, or given (math, _framing, QDialog...), and every
`self.<x>` a lifted method reads is a lifted method or a declared stub.
Otherwise it stops and says which name moved.

Usage: python -B tests/framing-lines-python-truth.py <pdf_fast_viewer.py>
(PTT_DESKTOP_SRC when no path is given). Prints one JSON document.
"""
import ast
import builtins
import copy
import json
import math
import os
import sys
import textwrap

sys.dont_write_bytecode = True
ARGS = [a for a in sys.argv[1:] if not a.startswith("--")]
SRC = ARGS[0] if ARGS else os.environ.get("PTT_DESKTOP_SRC", "")
if not SRC or not os.path.exists(SRC):
    raise SystemExit("Give pdf_fast_viewer.py (argument or PTT_DESKTOP_SRC).")
sys.path.insert(0, os.path.dirname(os.path.abspath(SRC)))
import framing as F  # noqa: E402

if "--judge" in sys.argv[1:]:
    # The web's items after its Materials manager, judged by the desktop's
    # own readers: the extras it would put on, what Un-apply would say.
    out = []
    for m in json.loads(sys.stdin.read()):
        marks = [ai.get(F.APPLIED_KEY) for ai in m.get("associated_items") or []
                 if isinstance(ai, dict) and F.APPLIED_KEY in ai]
        out.append({"adds": sorted(F.line_adds_of(m)),
                    "changes": list(F.applied_changes(m)) if F.is_applied(m) else None,
                    "marksInt": all(type(v) is int for v in marks)})
    print(json.dumps(out))
    sys.exit(0)

with open(SRC, "r", encoding="utf-8") as fh:
    DESK = fh.read()
TREE = ast.parse(DESK)
LINES = DESK.splitlines(True)
TOP = {n.name: n for n in TREE.body if isinstance(n, (ast.FunctionDef, ast.ClassDef))}


def text_of(node):
    start = node.lineno - 1
    if getattr(node, "decorator_list", None):
        start = min(d.lineno for d in node.decorator_list) - 1
    return textwrap.dedent("".join(LINES[start:node.end_lineno]))


def method(cls, name):
    c = TOP.get(cls)
    if c is None:
        raise SystemExit(f"the desktop source has no class {cls}")
    for n in c.body:
        if isinstance(n, ast.FunctionDef) and n.name == name:
            return n
    raise SystemExit(f"the desktop source has moved: {cls}.{name} is gone")


GIVEN = {"math", "_framing", "QDialog", "AssociatedItemDialog", "super", "__class__"}


def loads(node):
    out = set()
    for x in ast.walk(node):
        if isinstance(x, ast.Name) and isinstance(x.ctx, ast.Load):
            out.add(x.id)
    bound = set()
    for x in ast.walk(node):
        if isinstance(x, (ast.FunctionDef, ast.Lambda)):
            if isinstance(x, ast.FunctionDef) and x is not node:
                bound.add(x.name)
            a = x.args
            for arg in a.args + a.kwonlyargs + a.posonlyargs:
                bound.add(arg.arg)
            if a.vararg:
                bound.add(a.vararg.arg)
            if a.kwarg:
                bound.add(a.kwarg.arg)
        elif isinstance(x, ast.Name) and isinstance(x.ctx, ast.Store):
            bound.add(x.id)
        elif isinstance(x, (ast.Import, ast.ImportFrom)):
            for al in x.names:
                bound.add((al.asname or al.name).split(".")[0])
        elif isinstance(x, ast.comprehension):
            for y in ast.walk(x.target):
                if isinstance(y, ast.Name):
                    bound.add(y.id)
        elif isinstance(x, ast.ExceptHandler) and x.name:
            bound.add(x.name)
    return out - bound


def self_reads(node):
    return {x.attr for x in ast.walk(node)
            if isinstance(x, ast.Attribute) and isinstance(x.value, ast.Name)
            and x.value.id == "self"}


# Module-level names the lifted members reach are lifted too, found by a
# walk (functions AND assignments: _CAT_BOX_SIZE_RES, PIN_TYPES...), so a
# helper the desktop adds is carried by the next run instead of failing it.
for _n in TREE.body:
    if isinstance(_n, ast.Assign):
        for _t in _n.targets:
            if isinstance(_t, ast.Name):
                TOP.setdefault(_t.id, _n)
MODULE_SEED = ["_counted_box_of", "_count_words",
               # desktop 3.09: a counted line is priced by the BOX
               "_counted_box_price", "_box_price_words", "_job_box_money",
               "_job_box_said", "_catalog_box_size",
               # desktop 3.10: the job's boxes shared by one nail at one box
               # price, decided once over the job, and the words saying so
               "_pool_rows", "_job_pool_plan", "_job_lines", "_nail_of", "_pool_key",
               "_pooled_names_words", "_apart_words", "_apart_sentences"]
RC = ["_unit_totals", "_fmt_qty", "_rollup_html", "_matlist_html", "_matlist_band", "_esc",
      # 3.09: the Rate cell, the counted lines a total holds, and the
      # Estimate / Material Takeoff engine that charges the whole boxes
      "_rate_text", "_counted_in", "_grouped_html"]
RC_STUBS = {"_cb_costs", "_cb_mats", "_metadata", "_takeoff_name", "_matlist_header",
            "C_MUTED", "C_LABOR", "C_MATL", "C_DARK", "C_ROW", "ML_BLACK", "ML_FLOOR",
            "ML_ROOM", "ML_RULE", "ML_QTY",
            # the report's own ticks and boxes, answered by a scenario
            "_floor_combo", "_trade_combo", "_groupby_combo", "_cb_notes", "_cb_sheets",
            "_cb_subs", "_cb_totals", "C_ACCENT",
            # 3.11: the job's work areas, {area id: name} (a report may be
            # grouped by them); the web has none -- {} (3.10 never reads it)
            "_wa_names"}
# the CSV / workbook rows (3.09: a counted line's price per nail to 6
# places, and the words saying so)
TRD = ["_collect_items"]
TRD_STUBS = {"_iter_measurements", "_sheet_disp"}
MGR = ["_edit_item", "_delete_item", "accept", "_suppressed"]
MGR_STUBS = {"_m", "_items", "_mtype", "_suppressed_keys", "_push_local_undo", "_rebuild"}
GL = ["_pin_floor_room_edits"]
GL_STUBS = set()
# the line's form: what its price box keeps on OK (3.09: a counted line's box
# takes the price of one box, and an untouched OK keeps the stored price)
AID = ["_by_box", "_unit_cost_out"]
AID_STUBS = {"_box_of", "_unit", "_cost_spin", "_cost_shown", "_uc_in"}
CLASSES = (("ReportCenterDialog", RC, RC_STUBS),
           ("AssociatedItemDialog", AID, AID_STUBS),
           ("TakeoffReportDialog", TRD, TRD_STUBS),
           ("AssociatedItemsManagerDialog", MGR, MGR_STUBS),
           ("GLPageWidget", GL, GL_STUBS))
GIVEN |= {"re", "json"}
SELF_CLASSES = {"ReportCenterDialog", "TakeoffReportDialog", "self"}

problems = []
want = list(MODULE_SEED)
for cls, names, stubs in CLASSES:
    for nm in names:
        n = method(cls, nm)
        want += sorted(loads(n))
        for a in self_reads(n):
            if a not in names and a not in stubs:
                problems.append(f"{cls}.{nm} reads self.{a}, which is neither lifted nor a declared stub")
MODULE_FUNCS, _seen, _queue = [], set(), list(want)
while _queue:
    nm = _queue.pop(0)
    if nm in _seen:
        continue
    _seen.add(nm)
    if nm in GIVEN or nm in SELF_CLASSES or hasattr(builtins, nm):
        continue
    node = TOP.get(nm)
    if node is None:
        problems.append(f"a lifted body reads {nm!r}, which is neither lifted nor given")
        continue
    if isinstance(node, ast.ClassDef):
        problems.append(f"a lifted body reaches class {nm}, which is not lifted")
        continue
    MODULE_FUNCS.append(nm)
    _queue += sorted(loads(node))
for name in MODULE_SEED:
    if name not in MODULE_FUNCS:
        problems.append(f"the desktop source has moved: {name} is gone")
if problems:
    print(json.dumps({"error": "The lifted set is not a closure -- the desktop source has moved:\n  "
                      + "\n  ".join(sorted(set(problems)))}))
    sys.exit(0)
# in source order, so an assignment that reads another runs after it
nodes = sorted({id(TOP[n]): TOP[n] for n in MODULE_FUNCS}.values(), key=lambda n: n.lineno)


class _QDialog:
    Accepted = 1
    Rejected = 0

    def accept(self):
        self.accepted_ = True


FORM = {"result": None}


class _AssociatedItemDialog:
    def __init__(self, *a, **k):
        pass

    def exec_(self):
        return _QDialog.Accepted

    def get_result(self):
        return dict(FORM["result"])


import re  # noqa: E402
NS = {"math": math, "re": re, "json": json, "_framing": F, "QDialog": _QDialog,
      "AssociatedItemDialog": _AssociatedItemDialog, "__name__": "lifted"}
for n in nodes:
    exec(compile(text_of(n), "<lifted>", "exec"), NS)


def build_class(cls, names, base=object, extra=None):
    body = "".join(textwrap.indent(text_of(method(cls, nm)), "    ") + "\n" for nm in names)
    src = f"class {cls}(_Base):\n" + (body or "    pass\n")
    ns = dict(NS, _Base=base)
    exec(compile(src, "<lifted>", "exec"), ns)
    return ns[cls]


RCD = build_class("ReportCenterDialog", RC)
NS["ReportCenterDialog"] = RCD


class _MgrBase(_QDialog):
    def _push_local_undo(self):
        pass

    def _rebuild(self):
        pass


MGRD = build_class("AssociatedItemsManagerDialog", MGR, _MgrBase)
GLW = build_class("GLPageWidget", GL)

# ══════════════════════════════════════════════════════════════════════
# 1. the engine's own lines
# ══════════════════════════════════════════════════════════════════════
GEOMS = {
    "polyline": {"length_ft": 24.0, "corners": 2, "openings": [
        {"kind": "window", "width_ft": 3.0, "height_ft": 4.0, "number": "W1", "size": "auto"}]},
    "area": {"area_sf": 768, "perimeter_ft": 112, "rect_long_ft": 32, "rect_short_ft": 24,
             "corners": 4},
    "slope_area": {"area_sf": 900, "flat_area_sf": 768, "perimeter_ft": 112, "pitch": 6,
                   "rect_long_ft": 32, "rect_short_ft": 24, "corners": 4},
    "count": {"count": 6},
}
lines = []
seen = set()
for a in F.ASSEMBLY_ORDER:
    spec = F.ASSEMBLIES[a]
    g = GEOMS.get(spec["draw"], {})
    variants = [{}]
    for prm in spec.get("params", []):
        if prm.get("type") == "choice" and prm.get("options"):
            for o in prm["options"][:6]:
                variants.append({prm["key"]: o})
    for v in variants:
        for stamp in ({}, {F.NAIL_COUNT_KEY: "r4"}):
            try:
                got = F.compute(a, dict(v, **stamp), dict(g))
            except Exception:
                continue
            for m in got:
                k = json.dumps(m, sort_keys=True, default=str)
                if k not in seen:
                    seen.add(k)
                    lines.append(m)

EDGE = [
    {"name": "2x10 x 16' DF", "unit": "EA", "purpose": "Floor joists — 24 @ 16 in (+10%)"},
    {"name": None, "unit": None, "purpose": None},
    {"name": "Simpson LUS210", "unit": "EA", "purpose": "Hangers you placed", "framing_kind": "Simpson|LUS210"},
    {"name": "2x8 beam", "unit": "EA", "purpose": "Beam you placed"},
    {"name": "4x12 DF header", "unit": "EA", "purpose": "Header plies"},
    {"name": "Nails", "unit": "BOX", "purpose": "135 nails", "framing_key": "16d gun nail|GN16D|BOX|211 nails"},
    {"name": "x", "framing_key": "extra|abc|EA|x"},
    {"name": "Ünïcödé ２x４ stud", "unit": "ea", "purpose": "Studs — ２４ field"},
    {"name": "AdvanTech 3/4\" sheet", "unit": "SHEET", "purpose": "Subfloor"},
    {"name": "4x4 PT post x 16 ft", "unit": "EA", "purpose": "Girder posts"},
    {"name": "Glue", "unit": "TUBE", "purpose": "Subfloor (glue)"},
    {"name": "bad key", "framing_key": "a|b|c"},
    {"name": "Blocking panels", "unit": "EA", "purpose": "Blocking panels — 3 rows"},
    {"name": "spaces in name", "unit": " ea　", "purpose": "Pieces x"},
    {"name": "Ridge board 2x12", "unit": "LF", "purpose": "Ridge boards"},
]
for e in EDGE:
    lines.append(e)

# a floor of two rooms with a crawl hatch and a typed opening: ONE hanger
# line for both purposes (round 9: framing_parts), and the lines it comes
# apart into where he decided about one purpose only
PARTS_P = {"opening_count": 1, "opening_w_across_ft": 4, "opening_l_along_ft": 6,
           "access_hatch": "22x30 framed"}


def _room(w, dp, rid=None):
    g = {"area_sf": w * dp, "perimeter_ft": 2 * (w + dp), "rect_long_ft": max(w, dp),
         "rect_short_ft": min(w, dp), "corners": 4, "poly_ft": [(0, 0), (w, 0), (w, dp), (0, dp)]}
    if rid:
        g["floor_room"] = rid
    return g


PARTS_GEN = F.merge_lines([F.compute("floor", PARTS_P, s)
                           for s in F.floor_group_geoms(PARTS_P, [_room(20, 14), _room(20, 14, "r2")])])
COMBINED = next(m for m in PARTS_GEN if m.get("framing_parts"))
PART_ROLES = F.line_part_roles(COMBINED)
TAILS = next(r for r in PART_ROLES if "tail" in r)
for m in [COMBINED] + [x for x in F.split_line_parts(PARTS_GEN, [TAILS]) if x not in PARTS_GEN]:
    lines.append(m)

line_truth = [{"key": F.line_key(m), "role": F.line_role(m),
               "stem": F._purpose_stem(m.get("purpose")),
               "norm": F.normalize_key(m.get("framing_key")),
               "counted": F.is_counted_line(m), "box": NS["_counted_box_of"](m)}
              for m in lines]

ROLES = sorted({r for r in (F.line_role(m) for m in lines) if r})
ROLES += ["for:df|EA|floor joist", "for:df|EA|header ply", "for:df|EA|header",
          "use:header|df", "use:header ply", "use:ridge board", "use:blocking panel",
          "use:built up girder|board", "for:simpson hanger|EA|hanger you placed",
          "for:board|SHEET|subfloor", "", "plain", "for:a|b", "use:header|lvl",
          "use:beam you placed|df", "use:nail|gun nail ring", "use:header|sawn"]
role_truth = [{"migrated": F.migrate_role(r), "words": F.role_words(r)} for r in ROLES]
lists = [ROLES[i:i + 5] for i in range(0, len(ROLES), 5)] + [["use:header|df", "", None, "use:header|df"]]
# desktop round 10 (3.09): the list's mark and a whole-line identity
lists += [[F.EXCLUDED_MARK, "use:crawl access hatch", F.LINE_OUT_PREFIX + "use:crawl access hatch"],
          ["use:tail joist", F.LINE_OUT_PREFIX + "for:simpson hanger|EA|crawl access hatch",
           F.EXCLUDED_MARK, F.EXCLUDED_MARK],
          F.excluded_to_save(["use:crawl access hatch", "for:df|EA|floor joist"]),
          [F.LINE_OUT_PREFIX + "", F.LINE_OUT_PREFIX]]
plain_truth = [[F.is_plain_role(r) for r in lst] for lst in lists]
lists_truth = [F.roles_of(lst) for lst in lists]

# extras as stored -> the roles line_adds_of reads (an item with no answers)
ADDS = [
    {"use:floor joist": {"n": 2, "mode": "units"}},
    {"for:df|EA|floor joist": {"n": 10, "mode": "pct"}, "use:floor joist": {"n": 1}},
    {"use:rim joist": {"n": 0}, "use:blocking": {"n": "x"}, "": {"n": 3}, "use:sill plate|board": "no"},
    {"use:header|df": {"n": 1, "mode": "units"}},
    {"use:header ply": {"n": 1}, "use:ridge board": {"n": 2, "mode": "pct", "on": "a|b|c|Ridge boards"}},
]
adds_truth = [sorted(F.line_adds_of({"framing_line_adds": a})) for a in ADDS]

NUMS = [0, 1, 2.5, 1234.5, 1234567, 0.004, 10.0000000001, 2.675, -3, 1e-7, 99.995, 7.125, 1841, 6412.5]
num_truth = [{"num": F._num_words(x), "count": NS["_count_words"](x),
              "ceil": F.ceil_int(x) if x >= 0 else None,
              "extra_u": F.extra_words({"n": x}), "extra_p": F.extra_words({"n": x, "mode": "pct"})}
             for x in NUMS]

# ══════════════════════════════════════════════════════════════════════
# 2. boxes and unit totals
# ══════════════════════════════════════════════════════════════════════
counted = [m for m in lines if F.is_counted_line(m)]
POOLS = [
    [(m["name"], m["box_of"], m["qty"]) for m in counted[:12]],
    [("16d gun nail", 2500, 1841), (" 16d  Gun nail ", 2500.0, 700), ("16d gun nail", 5000, 10),
     ("SDS 2-1/2", 100, 0), ("x", 0, 5), ("y", -1, 4), ("z", 50, 100.0000001), ("z", 50, 49.9999999)],
    [],
]
pool_truth = [F.pool_boxes(p) for p in POOLS]
jobbox_truth = [NS["_job_box_money"](p) for p in POOLS]

ENTRIES = []
for i, m in enumerate(counted[:10]):
    ENTRIES.append({"name": m["name"], "unit": m["unit"], "qty": m["qty"],
                    "box_of": NS["_counted_box_of"](m)})
ENTRIES += [{"name": "2x10 x 16' DF", "unit": "EA", "qty": 24, "box_of": 0},
            {"name": "Rim", "unit": "LF", "qty": 112.5, "box_of": 0},
            {"name": "Old nails", "unit": "BOX", "qty": 3, "box_of": 0},
            {"name": "AdvanTech", "unit": "SHEET", "qty": 26, "box_of": 0}]
TOT_SETS = [ENTRIES, ENTRIES[:3], ENTRIES[-4:], [e for e in ENTRIES if e["box_of"]][:2], []]
totals_truth = [{"open": RCD._unit_totals([dict(e) for e in s]),
                 "boxed": RCD._unit_totals([dict(e) for e in s], boxed=True)} for s in TOT_SETS]

# ══════════════════════════════════════════════════════════════════════
# 3. the Materials manager: an edit, a removal, OK
# ══════════════════════════════════════════════════════════════════════


def form_of(ex, changes):
    """What the web's editLine closes with, for a line opened and changed."""
    mode = ex.get("qty_mode") or ("per_unit" if "qty_per" in ex else "total")
    out = {"name": str(ex.get("name") or "").strip(), "purpose": str(ex.get("purpose") or "").strip(),
           "qty": float(ex.get("qty", ex.get("qty_per", 1)) or 0), "qty_mode": mode,
           "unit": str(ex.get("unit") or "each").strip() or "each",
           "unit_cost": float(ex.get("unit_cost") or 0), "cost_type": ex.get("cost_type") or "material",
           "floor_level": str(ex.get("floor_level") or "").strip(),
           "category": str(ex.get("category") or "").strip(),
           "sub_category": str(ex.get("sub_category") or "").strip(),
           "notes": ex.get("notes") or ""}
    out.update(changes)
    return out


def framed_floor(stamp=True, adds=None, excluded=None, suppressed=None):
    p = {F.NAIL_COUNT_KEY: "r4"} if stamp else {}
    item = {"type": "area", "value": 768, "name": "Floor",
            "framing": {"assembly": "floor", "params": dict(p)}}
    if adds:
        item["framing_line_adds"] = adds
    if excluded:
        item["framing_excluded"] = excluded
    if suppressed:
        item["framing_suppressed"] = suppressed
    item["associated_items"] = [
        {"name": "Strap", "qty": 2, "unit": "EA", "purpose": "his own"}]
    F.refresh_materials(item, F.compute("floor", item["framing"]["params"], dict(GEOMS["area"])))
    return item


def find(item, pred):
    for i, ai in enumerate(item["associated_items"]):
        if pred(ai):
            return i
    return -1


joist = lambda ai: ai.get("framing_gen") and ai.get("purpose", "").startswith("Floor joist")
nails = lambda ai: F.is_counted_line(ai)
rim = lambda ai: ai.get("framing_gen") and "rim" in str(ai.get("purpose", "")).lower()
mine = lambda ai: not ai.get("framing_gen")

SCEN = []


def scen(name, item, ops):
    SCEN.append({"name": name, "item": copy.deepcopy(item), "ops": ops})


base = framed_floor()
jrole = F.line_role(base["associated_items"][find(base, joist)])
scen("a price on a counted nail line", base,
     [["edit", "nails", {"unit_cost": 0.01}]])
scen("a quantity typed over an engine line", base, [["edit", "joist", {"qty": 30}]])
scen("the same quantity typed again is no override", base, [["edit", "joist", {}]])
scen("an engine line removed, and a line of his own removed", base,
     [["delete", "rim"], ["delete", "mine"]])
scen("removed, then a line with that key comes back (not suppressed)", framed_floor(suppressed=["zz|None|EA|gone"]),
     [["delete", "rim"]])
withx = framed_floor(adds={jrole: {"n": 2, "mode": "units"}, "for:df|EA|rim joist": {"n": 5, "mode": "pct"}})
scen("a quantity typed on the line carrying an extra drops the extra", withx,
     [["edit", "joist", {"qty": 99}]])
scen("a price on the line carrying an extra keeps it", withx,
     [["edit", "joist", {"unit_cost": 3.5}]])
scen("OK alone keeps everything", withx, [])
scen("rename the joist line", withx, [["edit", "joist", {"name": "2x10 x 16' DF (yard)"}]])
applied = framed_floor()
F.apply_lines(applied, at="2026-11-29 10:00")
frozen = lambda ai: F._applied_mark(ai) is not None
scen("an applied list: a frozen line edited and one removed", applied,
     [["edit", "frozen", {"qty": 7, "name": "Joists (edited)"}], ["delete", "frozen"]])
scen("excluded lines stay excluded", framed_floor(excluded=[jrole, "for:df|EA|blocking"]),
     [["edit", "rim", {"qty": 1}]])



def parts_floor(adds=None, excluded=None):
    item = {"type": "area", "value": 560, "name": "Floor",
            "framing": {"assembly": "floor", "params": dict(PARTS_P)}, "associated_items": []}
    if adds:
        item["framing_line_adds"] = adds
    if excluded:
        item["framing_excluded"] = excluded
    F.refresh_materials(item, [dict(m) for m in PARTS_GEN])
    return item


both = lambda ai: bool(ai.get("framing_parts"))
tails = lambda ai: isinstance(ai.get("framing_add"), dict) and "tail" in str(ai.get("purpose", "")).lower()
scen("one hanger line for two purposes, removed", parts_floor(), [["delete", "both"]])
scen("one hanger line for two purposes, a quantity typed over it", parts_floor(),
     [["edit", "both", {"qty": 13}]])
scen("the tails' own line carrying an extra, a quantity typed over it",
     parts_floor(adds={TAILS: {"n": 2, "mode": "units"}}), [["edit", "tails", {"qty": 9}]])
hatch = lambda ai: ai.get("framing_gen") and str(ai.get("purpose", "")).startswith("Crawl access hatch")
scen("the tails left out alone, the hatch's line removed", parts_floor(excluded=[TAILS]),
     [["delete", "hatch"]])



def from_count_floor(per_unit=False):
    """desktop 3.10: he typed a count over the counted nail line (6,000, or
    30 a square foot) and unticked 'Count nails and screws': the box line
    comes back with that count in whole boxes, typed, and remembers it
    (box_qty_from_count)."""
    item = framed_floor()
    i = find(item, nails)
    ai = item["associated_items"][i]
    if per_unit:
        ai.update({"qty_override": 30.0, "qty": 30.0, "qty_mode": "per_unit"})
    else:
        ai.update({"qty_override": 6000.0, "qty": 6000.0})
    item["framing"]["params"].pop(F.NAIL_COUNT_KEY, None)
    F.refresh_materials(item, F.compute("floor", item["framing"]["params"], dict(GEOMS["area"])))
    assert any(F.box_qty_from_count_rec(x) is not None for x in item["associated_items"]), "no record made"
    return item


boxq = lambda ai: F.box_qty_from_count_rec(ai) is not None
fc = from_count_floor()
fcp = from_count_floor(per_unit=True)
scen("his count's boxes: a box quantity typed drops the record", fc, [["edit", "boxq", {"qty": 5.0}]])
scen("his count's boxes: Per chosen drops the record", fc, [["edit", "boxq", {"qty_mode": "per_unit"}]])
scen("his count's boxes: a price typed keeps the record", fc, [["edit", "boxq", {"unit_cost": 40.0}]])
scen("his count's boxes: a name typed keeps the record", fcp, [["edit", "boxq", {"name": "16D YARD SKU 4471"}]])
scen("his count's boxes: OK untouched keeps the record", fcp, [["edit", "boxq", {}]])
scen("his count's boxes: the same quantity typed again keeps the record", fc, [["edit", "boxq", {"qty": 3.0}]])

PRED = {"joist": joist, "nails": nails, "rim": rim, "mine": mine, "frozen": frozen,
        "both": both, "tails": tails, "hatch": hatch, "boxq": boxq}
scen_truth = []
for sc in SCEN:
    m = copy.deepcopy(sc["item"])
    dlg = MGRD.__new__(MGRD)
    dlg._m = m
    dlg._mtype = m.get("type")
    dlg._items = [dict(ai) for ai in (m.get("associated_items") or [])]
    resolved = []
    for op in sc["ops"]:
        idx = find({"associated_items": dlg._items}, PRED[op[1]])
        resolved.append([op[0], idx] + op[2:])
        if op[0] == "edit":
            FORM["result"] = form_of(dlg._items[idx], op[2])
            resolved[-1].append(FORM["result"])
            dlg._edit_item(idx)
        else:
            dlg._delete_item(idx)
    dlg.accept()
    scen_truth.append({"ops": resolved,
                       "after": {k: m.get(k) for k in ("associated_items", "framing_suppressed")},
                       "adds": sorted(F.line_adds_of(m)), "hasAdds": "framing_line_adds" in m,
                       "changes": list(F.applied_changes(m)) if F.is_applied(m) else None,
                       "fromCount": [F.box_qty_from_count_rec(ai) for ai in m.get("associated_items") or []]})

# ══════════════════════════════════════════════════════════════════════
# 4. a floor drawn as several rooms: the main shape's pieces pinned
# ══════════════════════════════════════════════════════════════════════
import uuid  # noqa: E402
PINS = [
    {"framing": {"assembly": "floor", "params": {
        F.FLOOR_EDITS_KEY: [{"id": "a", "op": "add", "kind": "joist_run"},
                            {"id": "b", "op": "add", "kind": "girder", F.FLOOR_ROOM_KEY: "rx"}],
        F.PICTURE_NOTES_KEY: [{"id": "n1", "kind": "text", "text": "check"}],
        "Joist size": "2x10"}}},
    {"framing": {"assembly": "floor", "params": {
        F.FLOOR_EDITS_KEY: [{"id": "a", F.FLOOR_ROOM_KEY: "r1"}],
        F.PICTURE_NOTES_KEY: [{"id": "n", F.FLOOR_ROOM_KEY: ""}, "junk", 5]}}, "floor_room": "rold"},
    {"framing": {"assembly": "wall", "params": {F.FLOOR_EDITS_KEY: [{"id": "a"}]}}},
    {"framing": {"assembly": "floor", "params": {F.FLOOR_EDITS_KEY: [{"id": "a", "room": "r"}]}}},
    {"framing": {"assembly": "floor"}},
    {"framing": "floor"},
    {},
]
pin_truth = []
_real = uuid.uuid4


class _U:
    hex = "0123456789abcdef0123456789abcdef"


for p in PINS:
    m = copy.deepcopy(p)
    uuid.uuid4 = lambda: _U()
    try:
        did = GLW._pin_floor_room_edits(GLW.__new__(GLW), m, m)
    finally:
        uuid.uuid4 = _real
    pin_truth.append({"did": bool(did), "after": m})

# ══════════════════════════════════════════════════════════════════════
# 3b. the Quantity Summary and the Material List of a job with counted nails
# ══════════════════════════════════════════════════════════════════════


class _Tick:
    def __init__(self, v):
        self.v = v

    def isChecked(self):
        return self.v


class _Combo:
    """A filter box: its data (None = all) and its text."""
    def __init__(self, data=None, text=""):
        self.d, self.t = data, text

    def currentData(self):
        return self.d

    def currentText(self):
        return self.t

    def currentIndex(self):
        return 0


def dialog_of(costs, floor=None):
    d = RCD.__new__(RCD)
    d._cb_costs, d._cb_mats = _Tick(costs), _Tick(True)
    d._cb_notes, d._cb_sheets, d._cb_subs, d._cb_totals = (_Tick(False), _Tick(False),
                                                           _Tick(True), _Tick(False))
    d._groupby_combo = _Combo()
    d._floor_combo = _Combo(floor, floor or "All Floors")
    d._trade_combo = _Combo(None, "All Trades")
    d._metadata, d._takeoff_name = {"project_name": "Job"}, ""
    d._matlist_header = lambda: ""
    # no work areas (3.11's Report Center of a job with none)
    d._wa_names = {}
    for c in ("C_MUTED", "C_LABOR", "C_MATL", "C_DARK", "C_ROW", "ML_BLACK", "ML_FLOOR",
              "ML_ROOM", "ML_RULE", "ML_QTY", "C_ACCENT"):
        setattr(d, c, "#000000")
    return d


def plan_of(job):
    """The job's decision which names share boxes, as the Report Center's
    _collect makes it (_job_pool_plan over _job_lines of the whole store)."""
    return NS["_job_pool_plan"]([x[0] for x in NS["_job_lines"]({0: store_of(job)}, None)])


def store_of(job):
    items = []
    for k, ent in enumerate(job):
        nm, fl, it = ent[:3]
        m = copy.deepcopy(it)
        m.update({"type": "area", "name": nm, "label": nm, "floor_level": fl,
                  "category": "Framing " + fl, "cost_type": ent[3] if len(ent) > 3 else "material",
                  "value": 768})
        items.append(m)
    return items


def report_of(rows, costs, plan=None):
    d = dialog_of(costs)
    d._pool_plan = plan
    return {"rollup": d._rollup_html(copy.deepcopy(rows)), "matlist": d._matlist_html(copy.deepcopy(rows))}


def mat(ai, fl="", cat=""):
    q = float(ai.get("qty") or 0)
    r = float(ai.get("unit_cost") or 0)
    return {"floor": ai.get("floor_level") or fl, "cat": ai.get("category") or cat,
            "sub": ai.get("sub_category") or "", "ctype": ai.get("cost_type", "material"),
            "name": (ai.get("name") or "").strip() or "(material)", "qty": q,
            "unit": ai.get("unit", "each"), "rate": r, "cost": q * r,
            "purpose": (ai.get("purpose") or "").strip(), "notes": "", "sheet": "X1.0",
            "box_of": NS["_counted_box_of"](ai), "box_price": NS["_counted_box_price"](ai),
            # what nail it is (3.10), as _collect reads it
            "nail": (NS["_nail_of"](ai) if (NS["_counted_box_of"](ai) or str(
                ai.get("unit") or "").strip().upper() == "BOX") else "")}


def price_nails(item, box_price):
    for ai in item["associated_items"]:
        if F.is_counted_line(ai):
            if box_price is None:
                ai.pop("unit_cost", None)
            else:
                ai["unit_cost"] = box_price / float(ai["box_of"])
    return item


JOBS = []
f1 = framed_floor()
f2 = framed_floor()
old = framed_floor(stamp=False)
for ai in f1["associated_items"] + f2["associated_items"]:
    if F.is_counted_line(ai):
        ai["unit_cost"] = 0.01
JOBS.append([("Floor 1", "Level 1", f1), ("Floor 2", "Level 2", f2), ("Old floor", "Level 1", old)])
JOBS.append([("Old floor", "Level 1", old)])
JOBS.append([("Floor 1", "Level 1", f1)])
# desktop 3.09: box prices -- two floors at two prices (charged at their
# average by count), a floor with none (its nails take the others' price),
# an older item buying its own boxes; one floor alone (the rest of the last
# box); a LABOR item carrying counted nails beside a material one (the
# boxes charged in MATERIAL, said in both)
p45 = price_nails(framed_floor(), 45.0)
p50 = price_nails(framed_floor(), 50.0)
p0 = price_nails(framed_floor(), None)
JOBS.append([("Floor 1", "Level 1", p45), ("Floor 2", "Level 2", p50),
             ("Floor 3", "Level 1", p0), ("Old floor", "Level 1", old)])
JOBS.append([("Floor 1", "Level 1", p45)])
JOBS.append([("Labor floor", "Level 1", p45, "labor"), ("Floor 2", "Level 2", p50)])
JOBS.append([("Labor floor", "Level 1", p45, "labor")])


def rename_16d(item, name, box_price=None, ctype=None):
    """His yard's name on the item's 16d line (counted or boxed), the price
    of one box typed on it, the line set to Labor: what the desktop 3.10
    boxes by the nail, not the name."""
    for ai in item["associated_items"]:
        if str(ai.get("name") or "").lower().startswith("16d") and (
                F.is_counted_line(ai) or str(ai.get("unit") or "").upper() == "BOX"):
            ai["name"] = name
            if box_price is not None and F.is_counted_line(ai):
                ai["unit_cost"] = box_price / float(ai["box_of"])
            if ctype:
                ai["cost_type"] = ctype
    return item


# desktop 3.10: the 16d under his yard's name at the same box price (one
# set of boxes), at another price (apart, said why), set to Labor (apart:
# labor and material), and an older floor's boxed 16d under the yard name
y45 = rename_16d(price_nails(framed_floor(), 45.0), "16D YARD SKU 4471")
y60 = rename_16d(price_nails(framed_floor(), 45.0), "16D YARD SKU 4471", box_price=60.0)
yl = rename_16d(price_nails(framed_floor(), 45.0), "16D YARD SKU 4471", ctype="labor")
oy = rename_16d(framed_floor(stamp=False), "16D YARD SKU 4471")
JOBS.append([("Floor 1", "Level 1", p45), ("Yard floor", "Level 2", y45)])
JOBS.append([("Floor 1", "Level 1", p45), ("Yard floor", "Level 2", y60), ("Old floor", "Level 1", old)])
JOBS.append([("Floor 1", "Level 1", p45), ("Yard labor", "Level 2", yl)])
JOBS.append([("Floor 1", "Level 1", p45), ("Yard floor", "Level 1", y45), ("Old yard", "Level 2", oy),
             ("Old floor", "Level 1", old)])
# one floor's lines priced two ways on the job, the other's alike
JOBS.append([("Floor 1", "Level 1", rename_16d(price_nails(framed_floor(), 12.0), "16D YARD SKU 4471")),
             ("Floor 2", "Level 2", y45), ("Floor 3", "Level 2", p45)])


def rows_of(job, floor=None):
    out = []
    for ent in job:
        nm, fl, it = ent[:3]
        ct = ent[3] if len(ent) > 3 else "material"
        if floor is not None and fl != floor:
            continue
        # a trade per floor (see tests/framing-lines.mjs)
        out.append({"floor": fl, "cat": "Framing " + fl, "sub": "", "ctype": ct, "name": nm,
                    "qty": 768.0, "unit": "sq ft", "rate": 0.0, "cost": 0.0, "purpose": "",
                    "notes": "", "sheet": "X1.0",
                    "mats": [mat(ai, fl, "Framing " + fl) for ai in it["associated_items"]]})
    return out


def mto_rows(rows, want_ct):
    out = []
    for r in rows:
        if r["ctype"] == want_ct:
            rr = dict(r)
            rr["mats"] = []
            out.append(rr)
        for a in r["mats"]:
            if a["ctype"] == want_ct:
                out.append({**a, "mats": [], "standalone_mat": True})
    return out


TRDD = build_class("TakeoffReportDialog", TRD)


def csv_of(job):
    d = TRDD.__new__(TRDD)
    items = []
    for k, ent in enumerate(job):
        nm, fl, it = ent[:3]
        m = copy.deepcopy(it)
        m.update({"type": "area", "name": nm, "label": nm, "floor_level": fl,
                  "category": "Framing " + fl, "cost_type": ent[3] if len(ent) > 3 else "material",
                  "value": 768})
        items.append(m)
    d._iter_measurements = lambda: [(0, items)]
    d._sheet_disp = lambda pg, m: "X1.0"
    return d._collect_items()


report_truth = []
for job in JOBS:
    rows = rows_of(job)
    t = {}
    plan = plan_of(job)
    for c in ("yes", ""):
        t[c] = report_of(rows, c, plan)
        d = dialog_of(c)
        d._pool_plan = plan
        t[c]["estimate"] = d._grouped_html(copy.deepcopy(rows), "Estimate Summary")
        t[c]["mto"] = d._grouped_html(mto_rows(copy.deepcopy(rows), "material"),
                                      "Material Takeoff", want=("material",))
        t[c]["labor"] = d._grouped_html(mto_rows(copy.deepcopy(rows), "labor"),
                                        "Labor Estimate", want=("labor",))
        fd = dialog_of(c, "Level 1")
        fd._pool_plan = plan
        t[c]["matlistL1"] = fd._matlist_html(rows_of(job, "Level 1"))
    t["csv"] = csv_of(job)
    report_truth.append(t)

# ══════════════════════════════════════════════════════════════════════
# 3c. the price of one box: the desktop's own helpers
# ══════════════════════════════════════════════════════════════════════
UCS = [0, 0.018, 0.02, "0.02", None, -1, 45 / 2500, "abc", 1e-7, 2.675 / 3000, True]
box_price_cases = []
for m in [x for x in lines if F.is_counted_line(x)][:8] + [
        {"unit": "EA", "box_of": 2500}, {"unit": "BOX", "box_of": 2500}, {"unit": "ea", "box_of": "50"},
        {"unit": "EA", "box_of": 0}, {"unit": "EA"}]:
    for uc in UCS:
        ai = dict(m, unit_cost=uc)
        box_price_cases.append({"ai": ai, "bp": NS["_counted_box_price"](ai)})
WORDS = [[45, 2500], [0, 50], [1234.567, 5000], [45.005, 1], [2.675, 2500.5], [None, 100],
         [0.125, 1125], [1e6, 7200]]
words_truth = [NS["_box_price_words"](a, b) for a, b in WORDS]
with open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "data",
                       "materials_catalog.json"), encoding="utf-8") as fh:
    CAT = json.load(fh)["items"]
CAT_EDGE = [{"name": "16d gun nail 2500ct", "code": "X"}, {"name": "Screws box/250"},
            {"name": "Screws box / 1,000"}, {"name": "Nails (1,000)"}, {"name": "Clip 50-pack"},
            {"name": "Nails box of 5,000"}, {"name": "plain"}, {"name": None, "code": "GN8D"},
            {"name": "0ct"}, {"code": " GN16D "}, {"name": "CT 12"}, 5, None, {"name": "12CT"}]
cat_truth = [NS["_catalog_box_size"](r) for r in CAT + CAT_EDGE]
MONEY_CASES = [
    [("16d gun nail", 2500, 1841, 45.0, 1841 * 0.018), ("16d gun nail", 2500, 900, 50.0, 18.0),
     ("16d gun nail", 2500, 300, 0, 0), ("8d ring", 5000, 120, 60.0, 1.44)],
    [("16d gun nail", 2500, 855, 45.0, 15.39)],
    [(" 16D  gun nail", 2500, 2500, 45.0, 45.0), ("16d gun nail", 2500.0, 1, 45.004, 0.018)],
    [("x", 0, 5, 10, 1), ("y", 100, 0, 10, 0), ("z", 50, 49, 0, 0)],
    [("a", 100, 150, 9.99, 14.985), ("a", 100, 50, 12.5, 6.25), ("a", 100, 25, 7.0, 1.75)],
    [],
]
money_truth = [NS["_job_box_money"](c) for c in MONEY_CASES]
said_truth = []
for c in MONEY_CASES:
    for kw in ({}, {"away": 3.5, "away_name": "LABOR"}, {"away": 0.001, "away_name": "MATERIAL"},
               {"older": {"name:16d gun nail": 2, "name:a": 1}}, {"older": {"name:8d ring": 1.5}}):
        said_truth.append({"case": MONEY_CASES.index(c), "kw": kw,
                           "said": NS["_job_box_said"](NS["_job_box_money"](c), **kw)})
# the shelf itself
shelf_truth = dict(F.BOX)

# the line's form: shown, typed, OK (AssociatedItemDialog._unit_cost_out)
AIDD = build_class("AssociatedItemDialog", AID)


# The line form's price box is a QDoubleSpinBox of 2 places: 0..999,999 on a
# counted line's box price, -999,999..999,999 on any other line (a credit;
# AssociatedItemDialog.__init__ setRange). A REAL one when PyQt5 is here: it
# rounds a half cent away from zero (0.125 -> 0.13), not as Python's round().
try:
    os.environ.setdefault("QT_QPA_PLATFORM", "offscreen")
    from PyQt5.QtWidgets import QApplication as _QApp, QDoubleSpinBox as _QDSB
    from PyQt5.QtTest import QTest as _QTest
    from PyQt5.QtCore import Qt as _Qt
    _QAPP = _QApp.instance() or _QApp([])
    SPIN_KIND = "qt"
except Exception:  # noqa: BLE001 -- no Qt here: Qt's own rule, by Decimal
    _QDSB = None
    SPIN_KIND = "model"


class _Spin:
    """The line form's price box: a QDoubleSpinBox of 2 places, lo..hi,
    prefix "$ ", opened on `v` (setValue, as AssociatedItemDialog opens it).
    `typed` is the text he typed into it, emptied, by real keys (None: left
    as it opened): a key its validator refuses is not taken (1.239 is 1.23,
    5000000 is 500000), and OK reads it (interpretText -- keys that make no
    number leave the value it opened on)."""
    def __init__(self, v, lo=0.0, hi=999999.0, typed=None):
        if _QDSB is not None:
            sb = _QDSB()
            sb.setRange(lo, hi)
            sb.setDecimals(2)
            sb.setPrefix("$ ")
            sb.setValue(float(v))
            if typed is not None:
                sb.show()
                sb.setFocus()
                le = sb.lineEdit()
                le.selectAll()
                _QTest.keyClick(le, _Qt.Key_Backspace)
                if typed:
                    _QTest.keyClicks(le, typed)
                sb.interpretText()
                sb.hide()
            self.v = sb.value()
            sb.deleteLater()
        else:
            from decimal import Decimal, ROUND_HALF_UP
            c = float(Decimal(float(v)).quantize(Decimal("0.01"), rounding=ROUND_HALF_UP))
            self.v = min(max(c, lo), hi)
            if typed is not None:
                k = _keys_model(typed, lo, hi)
                if k is not None:
                    self.v = k

    def value(self):
        return self.v


def _read_model(s, lo, hi):
    """No PyQt5 here: Qt 5's QDoubleSpinBox validator (2 places), by hand."""
    s = s.strip()
    if s == "":
        return "inter", None
    if s == "." or (hi >= 0 and s == "+") or (lo <= 0 and s == "-"):
        return "inter", None
    if len(s) == 2 and s[1] == "." and ((hi >= 0 and s[0] == "+") or (lo <= 0 and s[0] == "-")):
        return "inter", None
    dot = s.find(".")
    if dot != -1 and len(s) - dot > 3:
        return "bad", None
    import re as _re
    if not _re.fullmatch(r"[+-]?(\d+\.?\d*|\.\d+)", s):
        return "bad", None
    n = float(s)
    if lo <= n <= hi:
        return "ok", n
    if (n >= 0 and n > hi) or (n < 0 and n < lo):
        return "bad", None
    return "inter", None


def _keys_model(typed, lo, hi):
    t = ""
    for ch in typed:
        if ch in "0123456789.+-" and _read_model(t + ch, lo, hi)[0] != "bad":
            t += ch
    st, n = _read_model(t, lo, hi)
    return n if st == "ok" else None


class _Text:
    def __init__(self, t):
        self.t = t

    def currentText(self):
        return self.t


form_cases = []
COUNTED = next(m for m in lines if F.is_counted_line(m))
# (v37 R2b: 500 and 450 a nail in boxes of 2,500 show $999,999.00 -- left
# alone they keep their price; 45.125 / 2500 is a half cent on the box)
for uc in [45 / 2500, 55 / 3000, 0.0, None, 1 / 3, 2.675 / 2500, 0.01, 500, 450, 45.125 / 2500]:
    ex = dict(COUNTED, unit_cost=uc)
    per = NS["_counted_box_of"](ex)
    shown = _Spin(NS["_counted_box_price"](ex)).value()
    for typed in [None, "45", "45.555", "0", "-3", "10000000", "50.10", "0.004", "999999", "45.125"]:
        form_cases.append({"ex": ex, "typed": typed, "unit": "EA"})
for typed in ["2.5", "0", "12.75"]:
    form_cases.append({"ex": {"name": "Strap", "unit": "EA", "unit_cost": 1.25}, "typed": typed, "unit": "EA"})
    form_cases.append({"ex": {"name": "Strap", "unit": "each"}, "typed": typed, "unit": "each"})
# any other line: a credit kept to its own places when left alone, a typed
# price held to the cent within -999,999..999,999 (v37 R2b)
for uc, typeds in [(-250.005, [None, "-250", "-250.00", "-250.01", "5000000", "-5000000", "1.239", "0.125",
                               "-0.125", "", "0"]),
                   (1.254, [None, "1.25", "1.26", "1.254"]),
                   (12.5, [None, "12.50", "12.505", "-3"]),
                   (0.0, [None, "0.625", "-0.625", "999999.995"]),
                   (2000000, [None, "999999", "1999999"]),
                   (5.0, [None, "1.239", "0.125", "-0.125", "12.345", "5000000", "-", "1e3", "+5", "+-6", "abc"])]:
    for typed in typeds:
        form_cases.append({"ex": {"name": "Credit", "unit": "each", "unit_cost": uc}, "typed": typed,
                           "unit": "each"})
for c in form_cases:
    ex = c["ex"]
    d = AIDD.__new__(AIDD)
    d._box_of = NS["_counted_box_of"](ex)
    d._uc_in = float(ex.get("unit_cost", 0.0) or 0.0)
    rng = (0.0, 999999.0) if d._box_of else (-999999.0, 999999.0)
    d._cost_shown = _Spin(NS["_counted_box_price"](ex) if d._box_of else d._uc_in, *rng).value()
    d._cost_spin = _Spin(d._cost_shown, *rng, typed=c["typed"])
    d._unit = _Text(c["unit"])
    c["shown"] = d._cost_shown
    c["out"] = d._unit_cost_out()

print(json.dumps({
    "jobs": JOBS, "reportTruth": report_truth,
    "framingPy": os.path.join(os.path.dirname(os.path.abspath(SRC)), "framing.py"),
    "lines": lines, "lineTruth": line_truth,
    "roles": ROLES, "roleTruth": role_truth, "lists": lists, "listsTruth": lists_truth, "plainTruth": plain_truth,
    "adds": ADDS, "addsTruth": adds_truth,
    "nums": NUMS, "numTruth": num_truth,
    "pools": POOLS, "poolTruth": pool_truth, "jobBoxTruth": jobbox_truth,
    "totSets": TOT_SETS, "totalsTruth": totals_truth,
    "scen": SCEN, "scenTruth": scen_truth,
    "pins": PINS, "pinTruth": pin_truth,
    "jrole": jrole,
    "boxPriceCases": box_price_cases, "words": WORDS, "wordsTruth": words_truth,
    "catEdge": CAT_EDGE, "catTruth": cat_truth, "moneyCases": MONEY_CASES,
    "moneyTruth": money_truth, "saidTruth": said_truth, "shelf": shelf_truth,
    "formCases": form_cases, "spinKind": SPIN_KIND,
}, default=str))
