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


MODULE_FUNCS = ["_counted_box_of", "_job_boxes", "_count_words"]
RC = ["_unit_totals", "_fmt_qty", "_rollup_html", "_matlist_html", "_matlist_band", "_esc"]
RC_STUBS = {"_cb_costs", "_cb_mats", "_metadata", "_takeoff_name", "_matlist_header",
            "C_MUTED", "C_LABOR", "C_MATL", "C_DARK", "C_ROW", "ML_BLACK", "ML_FLOOR",
            "ML_ROOM", "ML_RULE", "ML_QTY"}
MGR = ["_edit_item", "_delete_item", "accept", "_suppressed"]
MGR_STUBS = {"_m", "_items", "_mtype", "_suppressed_keys", "_push_local_undo", "_rebuild"}
GL = ["_pin_floor_room_edits"]
GL_STUBS = set()

problems = []
nodes = [TOP[n] if n in TOP else None for n in MODULE_FUNCS]
for name, n in zip(MODULE_FUNCS, nodes):
    if n is None:
        raise SystemExit(f"the desktop source has moved: {name} is gone")
lifted_names = set(MODULE_FUNCS) | {"ReportCenterDialog"}
for n in nodes:
    for nm in loads(n):
        if not (nm in lifted_names or nm in GIVEN or hasattr(builtins, nm)):
            problems.append(f"{n.name} reads {nm!r}, which is neither lifted nor given")
for cls, names, stubs in (("ReportCenterDialog", RC, RC_STUBS),
                          ("AssociatedItemsManagerDialog", MGR, MGR_STUBS),
                          ("GLPageWidget", GL, GL_STUBS)):
    for nm in names:
        n = method(cls, nm)
        for x in loads(n):
            if not (x in lifted_names or x in GIVEN or hasattr(builtins, x)
                    or x in ("ReportCenterDialog", "self")):
                problems.append(f"{cls}.{nm} reads {x!r}, which is neither lifted nor given")
        for a in self_reads(n):
            if a not in names and a not in stubs:
                problems.append(f"{cls}.{nm} reads self.{a}, which is neither lifted nor a declared stub")
if problems:
    print(json.dumps({"error": "The lifted set is not a closure -- the desktop source has moved:\n  "
                      + "\n  ".join(sorted(set(problems)))}))
    sys.exit(0)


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


NS = {"math": math, "_framing": F, "QDialog": _QDialog,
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
jobbox_truth = [NS["_job_boxes"](p) for p in POOLS]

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

PRED = {"joist": joist, "nails": nails, "rim": rim, "mine": mine, "frozen": frozen,
        "both": both, "tails": tails, "hatch": hatch}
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
                       "changes": list(F.applied_changes(m)) if F.is_applied(m) else None})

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


def report_of(rows, costs):
    d = RCD.__new__(RCD)
    d._cb_costs, d._cb_mats = _Tick(costs), _Tick(True)
    d._metadata, d._takeoff_name = {"project_name": "Job"}, ""
    d._matlist_header = lambda: ""
    for c in ("C_MUTED", "C_LABOR", "C_MATL", "C_DARK", "C_ROW", "ML_BLACK", "ML_FLOOR",
              "ML_ROOM", "ML_RULE", "ML_QTY"):
        setattr(d, c, "#000000")
    return {"rollup": d._rollup_html(copy.deepcopy(rows)), "matlist": d._matlist_html(copy.deepcopy(rows))}


def mat(ai, fl="", cat=""):
    q = float(ai.get("qty") or 0)
    r = float(ai.get("unit_cost") or 0)
    return {"floor": ai.get("floor_level") or fl, "cat": ai.get("category") or cat,
            "sub": ai.get("sub_category") or "", "ctype": ai.get("cost_type", "material"),
            "name": (ai.get("name") or "").strip() or "(material)", "qty": q,
            "unit": ai.get("unit", "each"), "rate": r, "cost": q * r,
            "purpose": (ai.get("purpose") or "").strip(), "notes": "",
            "box_of": NS["_counted_box_of"](ai)}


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
report_truth = []
for job in JOBS:
    rows = [{"floor": fl, "cat": "Framing", "sub": "", "ctype": "material", "name": nm,
             "qty": 768.0, "unit": "SF", "rate": 0.0, "cost": 0.0, "purpose": "", "notes": "",
             "mats": [mat(ai, fl, "Framing") for ai in it["associated_items"]]}
            for nm, fl, it in job]
    report_truth.append({c: report_of(rows, c) for c in ("yes", "")})

print(json.dumps({
    "jobs": JOBS, "reportTruth": report_truth,
    "framingPy": os.path.join(os.path.dirname(os.path.abspath(SRC)), "framing.py"),
    "lines": lines, "lineTruth": line_truth,
    "roles": ROLES, "roleTruth": role_truth, "lists": lists, "listsTruth": lists_truth,
    "adds": ADDS, "addsTruth": adds_truth,
    "nums": NUMS, "numTruth": num_truth,
    "pools": POOLS, "poolTruth": pool_truth, "jobBoxTruth": jobbox_truth,
    "totSets": TOT_SETS, "totalsTruth": totals_truth,
    "scen": SCEN, "scenTruth": scen_truth,
    "pins": PINS, "pinTruth": pin_truth,
    "jrole": jrole,
}, default=str))
