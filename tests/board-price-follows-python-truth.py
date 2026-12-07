"""Ground truth for tests/board-price-follows.mjs: a price, a floor or a name
the iPad puts on a framed item's board line, and what the desktop 3.11 does
with it when the item is re-framed to a new board length.

Desktop 3.11 (framing.refresh_materials): a price typed on a board follows
the board to its new length (per foot, to the cent), and the line's floor,
cost type and sub-category go with it; a name, a note or a typed quantity
does not, and the words say so. The iPad writes none of this itself -- it
only edits lines -- so the question is whether a line the iPad edited is
the line the desktop would have made by the same edit.

Two sources, neither re-typed:

  * framing.py, IMPORTED from beside pdf_fast_viewer.py (a pure module):
    compute() makes the engine's lines, refresh_materials() re-frames,
    price_moved_words() & co. say what moved;
  * pdf_fast_viewer.py, lifted BY TEXT (ast): AssociatedItemsManagerDialog.
    _edit_item / accept / _suppressed (the Materials manager's Edit and OK)
    and AssociatedItemDialog._by_box / _unit_cost_out (what the price box
    keeps), run on a stand-in form that answers what the iPad's form was
    given, with a REAL QDoubleSpinBox as its price box when PyQt5 is here.

THE LIFTED SET MUST BE A CLOSURE: every name a lifted body reads is lifted,
a builtin, or given (_framing, QDialog, AssociatedItemDialog); every
self.<x> is a lifted method or a declared stub. Otherwise it stops.

Usage:
  python -B tests/board-price-follows-python-truth.py <pdf_fast_viewer.py> --lines
      prints the engine's lines: L8, L16 (a floor of 2x6 joists, 8' then
      16'), W8, W9 (a 20' wall, 8' then 9' high)
  python -B tests/board-price-follows-python-truth.py <pdf_fast_viewer.py> --judge
      reads {"lines": ..., "cases": [{name, set, pick, over, web}]} on stdin;
      prints, for each case, the desktop's own edit of the same lines and
      the re-frame of both, judged.
"""
import ast
import builtins
import copy
import json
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


def G(w, d):
    return {"area_sf": float(w * d), "perimeter_ft": float(2 * (w + d)),
            "rect_long_ft": float(max(w, d)), "rect_short_ft": float(min(w, d)), "corners": 4}


def floor_params(**kw):
    p = dict(F.defaults_for("floor"))
    p["joist_type"] = "2x6"
    p.update(kw)
    return p


def engine_lines():
    jr = F.floor_joist_role()
    bk = F.FLOOR_BUY_AS_KEY
    gw = {"length_ft": 20.0, "openings": []}

    def wall(h):
        return F.compute("wall", dict(F.defaults_for("wall"), wall_height_ft=h), dict(gw))
    return {"L8": F.compute("floor", floor_params(), G(24, 14)),
            "L16": F.compute("floor", floor_params(**{bk: {jr: "16"}}), G(24, 14)),
            "W8": wall(8), "W9": wall(9)}


if "--lines" in sys.argv[1:]:
    print(json.dumps(engine_lines()))
    sys.exit(0)

# ── the desktop's Materials manager and line form, lifted by text ──────────
with open(SRC, "r", encoding="utf-8") as fh:
    DESK = fh.read()
TREE = ast.parse(DESK)
LINES = DESK.splitlines(True)
TOP = {n.name: n for n in TREE.body if isinstance(n, (ast.FunctionDef, ast.ClassDef))}


def text_of(node):
    start = node.lineno - 1
    if getattr(node, "decorator_list", None):
        start = min(d.lineno for d in node.decorator_list) - 1   # (_suppressed is a @property)
    return textwrap.dedent("".join(LINES[start:node.end_lineno]))


def method(cls, name):
    c = TOP.get(cls)
    if c is None:
        raise SystemExit(json.dumps({"error": f"the desktop source has no class {cls}"}))
    for n in c.body:
        if isinstance(n, ast.FunctionDef) and n.name == name:
            return n
    raise SystemExit(json.dumps({"error": f"the desktop source has moved: {cls}.{name} is gone"}))


def loads(node):
    out = {x.id for x in ast.walk(node) if isinstance(x, ast.Name) and isinstance(x.ctx, ast.Load)}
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
        elif isinstance(x, ast.comprehension):
            for y in ast.walk(x.target):
                if isinstance(y, ast.Name):
                    bound.add(y.id)
        elif isinstance(x, ast.ExceptHandler) and x.name:
            bound.add(x.name)
    return out - bound


def self_reads(node):
    return {x.attr for x in ast.walk(node)
            if isinstance(x, ast.Attribute) and isinstance(x.value, ast.Name) and x.value.id == "self"}


GIVEN = {"_framing", "QDialog", "AssociatedItemDialog", "super", "__class__"}
MGR = ["_edit_item", "accept", "_suppressed"]
MGR_STUBS = {"_m", "_items", "_mtype", "_suppressed_keys", "_push_local_undo", "_rebuild"}
AID = ["_by_box", "_unit_cost_out"]
AID_STUBS = {"_box_of", "_unit", "_cost_spin", "_cost_shown", "_uc_in"}
problems = []
for cls, names, stubs in (("AssociatedItemsManagerDialog", MGR, MGR_STUBS),
                          ("AssociatedItemDialog", AID, AID_STUBS)):
    for nm in names:
        n = method(cls, nm)
        for r in sorted(loads(n)):
            if r not in GIVEN and not hasattr(builtins, r):
                problems.append(f"{cls}.{nm} reads {r!r}, which is neither lifted nor given")
        for a in self_reads(n):
            if a not in names and a not in stubs:
                problems.append(f"{cls}.{nm} reads self.{a}, which is neither lifted nor a declared stub")
if problems:
    print(json.dumps({"error": "The lifted set is not a closure -- the desktop source has moved:\n  "
                      + "\n  ".join(sorted(set(problems)))}))
    sys.exit(0)


class _QDialog:
    Accepted = 1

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


NS = {"_framing": F, "QDialog": _QDialog, "AssociatedItemDialog": _AssociatedItemDialog,
      "__name__": "lifted"}


def build_class(cls, names, base=object):
    body = "".join(textwrap.indent(text_of(method(cls, nm)), "    ") + "\n" for nm in names)
    ns = dict(NS, _Base=base)
    exec(compile(f"class {cls}(_Base):\n{body}", "<lifted>", "exec"), ns)
    return ns[cls]


class _MgrBase(_QDialog):
    def _push_local_undo(self):
        pass

    def _rebuild(self):
        pass


MGRD = build_class("AssociatedItemsManagerDialog", MGR, _MgrBase)
AIDD = build_class("AssociatedItemDialog", AID)

# the price box: a real QDoubleSpinBox of 2 places when PyQt5 is here
try:
    os.environ.setdefault("QT_QPA_PLATFORM", "offscreen")
    from PyQt5.QtWidgets import QApplication as _QApp, QDoubleSpinBox as _QDSB
    from PyQt5.QtTest import QTest as _QTest
    from PyQt5.QtCore import Qt as _Qt
    _QAPP = _QApp.instance() or _QApp([])
    SPIN_KIND = "qt"
except Exception:  # noqa: BLE001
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


def price_kept(ex, typed, unit):
    """AssociatedItemDialog: the box as it opens, the typed price, OK."""
    d = AIDD.__new__(AIDD)
    d._box_of = NS_box_of(ex)
    d._uc_in = float(ex.get("unit_cost", 0.0) or 0.0)
    rng = (0.0, 999999.0) if d._box_of else (-999999.0, 999999.0)
    d._cost_shown = _Spin(F_box_price(ex) if d._box_of else d._uc_in, *rng).value()
    d._cost_spin = _Spin(d._cost_shown, *rng, typed=typed)
    d._unit = _Text(unit)
    return d._unit_cost_out()


# the desktop's own box helpers, lifted too (the form reads them in __init__)
for _nm in ("_counted_box_of", "_counted_box_price"):
    _n = TOP.get(_nm)
    if _n is None:
        print(json.dumps({"error": f"the desktop source has moved: {_nm} is gone"}))
        sys.exit(0)
    _stray = {r for r in loads(_n) if r not in GIVEN and not hasattr(builtins, r)
              and r not in ("_counted_box_of",)}
    if _stray:
        print(json.dumps({"error": f"{_nm} reads {sorted(_stray)}, which is neither lifted nor given"}))
        sys.exit(0)
    exec(compile(text_of(_n), "<lifted>", "exec"), NS)
NS_box_of = NS["_counted_box_of"]
F_box_price = NS["_counted_box_price"]


def form_result(ex, over):
    """What AssociatedItemDialog.get_result hands back for the line `ex`
    with `over` typed in its form (each field as the form shows it, then
    stripped, as get_result strips it)."""
    f = {
        "name": str(ex.get("name") or ""), "qty": ex.get("qty", ex.get("qty_per", 1)),
        "qty_mode": ex.get("qty_mode", "total"), "unit": str(ex.get("unit") or "each"),
        "cost_type": "labor" if F.is_labor_cost(ex.get("cost_type")) else "material",
        "floor_level": str(ex.get("floor_level") or ""), "category": str(ex.get("category") or ""),
        "sub_category": str(ex.get("sub_category") or ""), "purpose": str(ex.get("purpose") or ""),
        "notes": str(ex.get("notes") or ""),
    }
    typed = over.get("typed")
    for k, v in over.items():
        if k != "typed":
            f[k] = v
    out = {k: (v.strip() if isinstance(v, str) else v) for k, v in f.items()}
    out["qty"] = float(out["qty"])
    out["unit_cost"] = price_kept(ex, typed, out["unit"])
    return out


def desk_edit(lines, pick, over):
    """The desktop's Materials manager: Edit on every picked line, OK."""
    item = {"type": "area", "value": 336, "associated_items": copy.deepcopy(lines)}
    mgr = MGRD.__new__(MGRD)
    mgr._m = item
    mgr._items = copy.deepcopy(lines)
    mgr._mtype = "area"
    for i, ln in enumerate(mgr._items):
        if pick(ln):
            FORM["result"] = form_result(ln, over)
            mgr._edit_item(i)
    mgr.accept()
    return item


PICKS = {
    "joist": lambda ln: ln.get("purpose") == "Floor joists",
    "stud": lambda ln: str(ln.get("name") or "").endswith("DF Stud"),
}


def joists(ls):
    return [(x["name"], x["qty"], x.get("unit_cost"), x.get("floor_level"), x.get("cost_type"),
             x.get("sub_category"), x.get("qty_override")) for x in ls
            if x.get("framing_gen") and x.get("purpose") == "Floor joists"]


def studs(ls):
    return [(x["name"], x["qty"], x.get("unit_cost")) for x in ls
            if x.get("framing_gen") and F.line_role(x) == "use:stud"]


def reframe(it, lines):
    said = {}
    F.refresh_materials(it, copy.deepcopy(lines), said=said)
    words = ([F.price_moved_words(r) for r in said.get("moved", [])]
             + [F.price_lost_words(r) for r in said.get("lost", [])]
             + [F.settings_moved_words(r) for r in said.get("settings_moved", [])]
             + [F.settings_lost_words(r) for r in said.get("settings_lost", [])])
    return words


def diffs(a, b):
    out = []
    la, lb = a.get("associated_items") or [], b.get("associated_items") or []
    if len(la) != len(lb):
        out.append(("lines", len(la), len(lb)))
    for i, (x, y) in enumerate(zip(la, lb)):
        for k in sorted(set(x) | set(y)):
            if x.get(k) != y.get(k) or (k in x) != (k in y):
                out.append((i, k, x.get(k, "<none>"), y.get(k, "<none>")))
    for k in sorted((set(a) | set(b)) - {"associated_items"}):
        if a.get(k) != b.get(k) or (k in a) != (k in b):
            out.append(("item", k, a.get(k, "<none>"), b.get(k, "<none>")))
    return out[:16]


data = json.loads(sys.stdin.buffer.read().decode("utf-8"))
L = data["lines"]
rows = []
for c in data["cases"]:
    src, dst = L[c["from"]], L[c["to"]]
    desk = desk_edit(src, PICKS[c["pick"]], c["over"])
    web = copy.deepcopy(c["web"])
    row = {"case": c["name"], "spin": SPIN_KIND,
           "editSame": desk == web, "editDiff": diffs(web, desk)}
    view = studs if c["pick"] == "stud" else joists
    row["before"] = view(desk["associated_items"])
    row["deskWords"] = reframe(desk, dst)
    row["webWords"] = reframe(web, dst)
    row["after"] = view(desk["associated_items"])
    row["webAfter"] = view(web["associated_items"])
    row["reframeSame"] = desk == web
    row["reframeDiff"] = diffs(web, desk)
    rows.append(row)
print(json.dumps({"rows": rows}))
