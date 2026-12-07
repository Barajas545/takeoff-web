"""Ground truth for tests/dialogs-price.mjs: what the desktop's price boxes
hold, from a REAL PyQt5 QDoubleSpinBox set up as the desktop sets each one.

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
reads {"typed": [...], "random": [...]} on stdin, prints JSON. Exit 2 (a
skip) when PyQt5 is not here.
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
    """The setRange(lo, hi) and setDecimals(n) of `var` in `text`."""
    rng = re.findall(re.escape(var) + r"\.setRange\(([^\n]*)\)\n", text)
    dec = re.findall(re.escape(var) + r"\.setDecimals\((\d+)\)", text)
    return rng, dec


SETUPS = {}
problems = []
for label, owner, kind, var in [
        ("item", "ItemPropertiesDialog", ast.ClassDef, "self._cost_spin"),
        ("slope", "SlopeRoofDialog", ast.ClassDef, "self._cost_spin"),
        ("distance", "DistancePropertiesDialog", ast.ClassDef, "self._cost_spin"),
        ("catalog", "catalog_item_form", ast.FunctionDef, "e_price")]:
    t = node_text(find(owner, kind))
    rng, dec = box_setup(t, var)
    if len(rng) != 1 or len(dec) != 1:
        problems.append(f"{owner}: {var} has {len(rng)} setRange and {len(dec)} setDecimals")
        continue
    lo, hi = [float(x) for x in rng[0].split(",")]
    SETUPS[label] = {"lo": lo, "hi": hi, "dec": int(dec[0]), "text": rng[0]}
# the catalog form saves round(e_price.value(), 2)
cat_text = node_text(find("catalog_item_form", ast.FunctionDef))
if '"price": round(e_price.value(), 2)' not in cat_text:
    problems.append('catalog_item_form no longer saves "price": round(e_price.value(), 2)')
# the line form: 0 on a counted line's box, else -999999 (a credit)
aid = node_text(find("AssociatedItemDialog", ast.ClassDef))
if "self._cost_spin.setRange(0.0 if self._box_of else -999999.0, 999999.0)" not in aid:
    problems.append("AssociatedItemDialog's price box range moved")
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


data = json.loads(sys.stdin.buffer.read().decode("utf-8"))
out = {"setups": SETUPS, "typed": {}, "random": []}
boxes = {k: box(s["lo"], s["hi"], s["dec"]) for k, s in SETUPS.items()}
for t in data["typed"]:
    try:
        v = float(t) if str(t).strip() else 0.0
    except ValueError:
        v = 0.0
    row = {k: held(b, v) for k, b in boxes.items()}
    row["catalog"] = round(row["catalog"], 2)
    out["typed"][t] = row
wide = box(-1e12, 1e12)
out["random"] = [held(wide, v) for v in data["random"]]
print(json.dumps(out))
