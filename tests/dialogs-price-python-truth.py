"""Ground truth for tests/dialogs-price.mjs: what the desktop's price boxes
hold, from a REAL PyQt5 QDoubleSpinBox set up as the desktop sets each one,
with the text TYPED into it by real keys (QTest.keyClicks into the emptied
box, then OK's interpretText) -- the way he enters a price. A key the box's
validator refuses is not taken: a typed 1.239 is 1.23, 5000000 is 500000
on a box that stops at 999,999. setValue (a price the program puts in the
box: one it opens on, a catalog pick) is a different path and rounds
instead: 1.239 -> 1.24; it is kept for the "random" numbers only.

The set-up is read out of the desktop's own source (pdf_fast_viewer.py,
read-only): every price box the iPad's forms stand for --

  ItemPropertiesDialog._cost_spin      (area, polyline, count, array, grid,
                                        tile, item not on a sheet)
  SlopeRoofDialog._cost_spin           (slope roof)
  DistancePropertiesDialog._cost_spin  (measurement)
  catalog_item_form e_price            (the catalog's own item form, saved
                                        as round(e_price.value(), 2))
  AssociatedItemDialog._cost_spin      (a material line: 0.. on a counted
                                        line's box price, else -999999..)

-- must be a setRange / setDecimals(2) pair this harness can read; the
numbers it reads are the ranges it builds its boxes with, so a desktop that
widens a box moves the truth with it.

Usage: python -B tests/dialogs-price-python-truth.py <pdf_fast_viewer.py>
reads {"typed": [...], "keys": [...], "random": [...]} on stdin, prints
JSON: for each typed text the text each box shows and the value it holds
(the box opened on 17.50); for "random" the value setValue holds. Prints
{"skip": ...} when PyQt5 is not here.
"""
import ast
import json
import os
import re
import sys

sys.dont_write_bytecode = True
ARGS = [a for a in sys.argv[1:] if not a.startswith("--")]
SRC = ARGS[0] if ARGS else os.environ.get("PTT_DESKTOP_SRC", "")
if not SRC or not os.path.exists(SRC):
    raise SystemExit("Give pdf_fast_viewer.py (argument or PTT_DESKTOP_SRC).")
try:
    os.environ.setdefault("QT_QPA_PLATFORM", "offscreen")
    from PyQt5.QtWidgets import QApplication, QDoubleSpinBox
    from PyQt5.QtTest import QTest
    from PyQt5.QtCore import Qt
except Exception as e:  # noqa: BLE001
    print(json.dumps({"skip": f"no PyQt5 here ({e})"}))
    sys.exit(0)
APP = QApplication.instance() or QApplication([])

with open(SRC, encoding="utf-8") as fh:
    TEXT = fh.read()
TREE = ast.parse(TEXT)
LINES = TEXT.splitlines(keepends=True)


def node_text(n):
    return "".join(LINES[n.lineno - 1:n.end_lineno])


def find(name, kind):
    hits = [n for n in ast.walk(TREE) if isinstance(n, kind) and n.name == name]
    if len(hits) != 1:
        raise SystemExit(json.dumps({"error": f"{name}: {len(hits)} definitions"}))
    return hits[0]


def box_setup(text, var):
    """The setRange(lo, hi), setDecimals(n) and setPrefix of `var` in `text`."""
    rng = re.findall(re.escape(var) + r"\.setRange\(([^\n]*)\)\n", text)
    dec = re.findall(re.escape(var) + r"\.setDecimals\((\d+)\)", text)
    pre = re.findall(re.escape(var) + r'\.setPrefix\("([^"]*)"\)', text)
    return rng, dec, pre


SETUPS = {}
problems = []
for label, owner, kind, var in [
        ("item", "ItemPropertiesDialog", ast.ClassDef, "self._cost_spin"),
        ("slope", "SlopeRoofDialog", ast.ClassDef, "self._cost_spin"),
        ("distance", "DistancePropertiesDialog", ast.ClassDef, "self._cost_spin"),
        ("catalog", "catalog_item_form", ast.FunctionDef, "e_price")]:
    t = node_text(find(owner, kind))
    rng, dec, pre = box_setup(t, var)
    if len(rng) != 1 or len(dec) != 1 or len(pre) > 1:
        problems.append(f"{owner}: {var} has {len(rng)} setRange, {len(dec)} setDecimals and {len(pre)} setPrefix")
        continue
    lo, hi = [float(x) for x in rng[0].split(",")]
    SETUPS[label] = {"lo": lo, "hi": hi, "dec": int(dec[0]), "text": rng[0], "prefix": pre[0] if pre else ""}
# the catalog form saves round(e_price.value(), 2)
cat_text = node_text(find("catalog_item_form", ast.FunctionDef))
if '"price": round(e_price.value(), 2)' not in cat_text:
    problems.append('catalog_item_form no longer saves "price": round(e_price.value(), 2)')
# the line form: 0 on a counted line's box, else -999999 (a credit)
aid = node_text(find("AssociatedItemDialog", ast.ClassDef))
if "self._cost_spin.setRange(0.0 if self._box_of else -999999.0, 999999.0)" not in aid:
    problems.append("AssociatedItemDialog's price box range moved")
if "self._cost_spin.setDecimals(2)" not in aid or 'self._cost_spin.setPrefix("$ ")' not in aid:
    problems.append("AssociatedItemDialog's price box places or prefix moved")
# the line form's two boxes: a counted line's box price, any other line's
SETUPS["linebox"] = {"lo": 0.0, "hi": 999999.0, "dec": 2, "text": "0.0 if self._box_of", "prefix": "$ "}
SETUPS["credit"] = {"lo": -999999.0, "hi": 999999.0, "dec": 2, "text": "else -999999.0", "prefix": "$ "}
if problems:
    print(json.dumps({"error": "; ".join(problems)}))
    sys.exit(0)


def box(lo, hi, dec=2):
    sb = QDoubleSpinBox()
    sb.setRange(lo, hi)
    sb.setDecimals(dec)
    return sb


def held(sb, v):
    sb.setValue(float(v))
    return sb.value()


class Keyed:
    """A real box, shown, that he types into: opened on `start`, emptied
    (select all, Backspace), the text typed key by key, then OK reads it
    (interpretText: a text that makes no number leaves the value)."""
    def __init__(self, s):
        self.sb = box(s["lo"], s["hi"], s["dec"])
        self.prefix = s["prefix"]
        if self.prefix:
            self.sb.setPrefix(self.prefix)
        self.sb.show()
        self.sb.setFocus()

    def type(self, text, start=17.5):
        sb = self.sb
        sb.setValue(start)
        le = sb.lineEdit()
        le.selectAll()
        QTest.keyClick(le, Qt.Key_Backspace)
        if text:
            QTest.keyClicks(le, text)
        shown = le.text()
        if self.prefix and shown.startswith(self.prefix):
            shown = shown[len(self.prefix):]
        sb.interpretText()
        return [shown, sb.value()]


data = json.loads(sys.stdin.buffer.read().decode("utf-8"))
out = {"setups": SETUPS, "typed": {}, "keys": {}, "random": []}
keyed = {k: Keyed(s) for k, s in SETUPS.items()}
for t in data["typed"]:
    row = {k: kb.type(t) for k, kb in keyed.items()}
    row["catalog"][1] = round(row["catalog"][1], 2)   # saved as round(e_price.value(), 2)
    out["typed"][t] = row
for t in data.get("keys", []):
    row = {k: keyed[k].type(t) for k in ("item", "linebox", "credit", "catalog")}
    row["catalog"][1] = round(row["catalog"][1], 2)
    out["keys"][t] = row
wide = box(-1e12, 1e12)
out["random"] = [held(wide, v) for v in data["random"]]
print(json.dumps(out))
