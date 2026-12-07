"""Ground truth for tests/rename-stamps.mjs: what the desktop does to an
item's catalog stamp (catalog_code, catalog_unit, rate_unit) when its
Properties form is OKed with a name typed in it.

The desktop's own statements, lifted BY TEXT (ast) out of
_edit_selected_properties (an area, polyline, count, array, grid, tile:
the ItemPropertiesDialog path) and _edit_standalone_item (an item not on a
sheet): the line that reads the old name

    prev_name = (m.get("name") or "").strip()

and the block that decides the stamp

    sel = dlg.get_catalog_selection()
    if sel: ...stamp the row's code, unit, rate unit...
    elif name.strip() != prev_name: ...pop catalog_code, catalog_unit...

run on a stand-in form that picked no catalog row (the iPad's forms pick
none) and hands back the typed name as ItemPropertiesDialog.get_result
does: self._name_edit.text().strip().

THE LIFTED SET MUST BE A CLOSURE: every name the lifted statements read is
one this harness gives (m, name, dlg) or one they bind themselves
(prev_name, sel). Otherwise it stops and says which name moved.

Usage: python -B tests/rename-stamps-python-truth.py <pdf_fast_viewer.py>
reads {"cases": [{"m": {...}, "typed": "..."}]} on stdin, prints JSON.
"""
import ast
import copy
import json
import os
import sys

sys.dont_write_bytecode = True
ARGS = [a for a in sys.argv[1:] if not a.startswith("--")]
SRC = ARGS[0] if ARGS else os.environ.get("PTT_DESKTOP_SRC", "")
if not SRC or not os.path.exists(SRC):
    raise SystemExit("Give pdf_fast_viewer.py (argument or PTT_DESKTOP_SRC).")
with open(SRC, encoding="utf-8") as fh:
    TEXT = fh.read()
TREE = ast.parse(TEXT)
LINES = TEXT.splitlines(keepends=True)


def text_of(node):
    import textwrap
    return textwrap.dedent("".join(LINES[node.lineno - 1:node.end_lineno]))


def method(name):
    found = [n for n in ast.walk(TREE) if isinstance(n, ast.FunctionDef) and n.name == name]
    if len(found) != 1:
        raise SystemExit(json.dumps({"error": f"{name}: {len(found)} definitions"}))
    return found[0]


def stamp_block(fn):
    """The prev_name line, the sel line and the if-sel block, in order."""
    prevs, sels, blocks = [], [], []
    for n in ast.walk(fn):
        if isinstance(n, ast.Assign) and len(n.targets) == 1 and isinstance(n.targets[0], ast.Name):
            if n.targets[0].id == "prev_name":
                prevs.append(n)
            elif n.targets[0].id == "sel":
                sels.append(n)
        if isinstance(n, ast.If) and isinstance(n.test, ast.Name) and n.test.id == "sel":
            blocks.append(n)
    # exactly one of each, or the lift would be a guess
    if not (len(prevs) == len(sels) == len(blocks) == 1):
        raise SystemExit(json.dumps({"error": f"{fn.name}: the stamp block moved "
                                              f"(prev_name {len(prevs)}, sel {len(sels)}, if sel {len(blocks)})"}))
    prev, sel, block = prevs[0], sels[0], blocks[0]
    if not (prev.lineno < sel.lineno < block.lineno):
        raise SystemExit(json.dumps({"error": f"{fn.name}: prev_name / sel / if sel out of order"}))
    # the closure: every name read is given or bound by the lifted lines
    given = {"m", "name", "dlg"}
    bound = {"prev_name", "sel"}
    reads = {x.id for st in (prev, sel, block) for x in ast.walk(st)
             if isinstance(x, ast.Name) and isinstance(x.ctx, ast.Load)}
    stray = reads - given - bound
    if stray:
        raise SystemExit(json.dumps({"error": f"{fn.name}: the stamp block reads {sorted(stray)}"}))
    # ...and the elif is the freehand rename the web follows
    if not (block.orelse and isinstance(block.orelse[0], ast.If)):
        raise SystemExit(json.dumps({"error": f"{fn.name}: no elif after if sel"}))
    return "".join(text_of(st) for st in (prev, sel, block)), sorted(reads)


class _Form:
    """ItemPropertiesDialog with no catalog row picked."""
    def get_catalog_selection(self):
        return None

    def get_rate_unit(self):
        raise AssertionError("no catalog row was picked")


BLOCKS = {}
READS = {}
for fname in ("_edit_selected_properties", "_edit_standalone_item"):
    BLOCKS[fname], READS[fname] = stamp_block(method(fname))

# (bytes: the console code page would read U+2003 as three other characters)
cases = json.loads(sys.stdin.buffer.read().decode("utf-8"))["cases"]
out = []
for c in cases:
    row = {}
    for fname, src in BLOCKS.items():
        m = copy.deepcopy(c["m"])
        ns = {"m": m, "name": c["typed"].strip(), "dlg": _Form()}
        exec(compile(src, f"<{fname}>", "exec"), ns)
        row[fname] = {k: m.get(k) for k in ("catalog_code", "catalog_unit", "rate_unit")
                      if k in m}
    out.append(row)
print(json.dumps({"blocks": BLOCKS, "reads": READS, "out": out}))
