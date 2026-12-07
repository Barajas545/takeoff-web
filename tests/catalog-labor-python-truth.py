"""Ground truth for the Labor rule in tests/catalog-search.mjs (Part 3):
framing.is_labor_cost, lifted BY TEXT (ast) out of framing.py beside the
desktop's pdf_fast_viewer.py, and checked to read nothing but builtins (an
AST closure). It is the one answer every desktop reader of a catalog row's
kind gives (_is_labor: the catalog's Kind column, its Labor Only / Material
Only filter, a catalog pick in the line form).

Usage: python -B tests/catalog-labor-python-truth.py <pdf_fast_viewer.py>
reads a JSON list of values on stdin, prints [true/false, ...].
"""
import ast
import builtins
import json
import os
import sys

sys.dont_write_bytecode = True
ARGS = [a for a in sys.argv[1:] if not a.startswith("--")]
SRC = ARGS[0] if ARGS else os.environ.get("PTT_DESKTOP_SRC", "")
FW = os.path.join(os.path.dirname(os.path.abspath(SRC)), "framing.py") if SRC else ""
if not FW or not os.path.exists(FW):
    print(json.dumps({"skip": f"no framing.py beside {SRC!r}"}))
    sys.exit(0)
with open(FW, encoding="utf-8") as fh:
    text = fh.read()
tree = ast.parse(text)
fns = [n for n in tree.body if isinstance(n, ast.FunctionDef) and n.name == "is_labor_cost"]
if len(fns) != 1:
    print(json.dumps({"error": f"framing.py has {len(fns)} is_labor_cost"}))
    sys.exit(0)
fn = fns[0]
args = {a.arg for a in fn.args.args}
reads = {x.id for x in ast.walk(fn) if isinstance(x, ast.Name) and isinstance(x.ctx, ast.Load)}
stray = sorted(r for r in reads - args if not hasattr(builtins, r))
if stray:
    print(json.dumps({"error": f"is_labor_cost reads {stray}, which is neither lifted nor given"}))
    sys.exit(0)
ns = {}
exec(compile(ast.Module([fn], []), "framing.py", "exec"), ns)
vals = json.loads(sys.stdin.buffer.read().decode("utf-8"))
print(json.dumps([bool(ns["is_labor_cost"](v)) for v in vals]))
