"""Ground truth for tests/nail-pool-scale.mjs: the desktop 3.11's own words
for MANY names of one nail -- the case the web made fast in v37 (round R3).

Two sources, none re-typed:

  * framing.py, IMPORTED from beside pdf_fast_viewer.py (a pure module):
    pool_plan, pool_boxes;
  * pdf_fast_viewer.py, lifted BY TEXT: _job_pool_plan, _job_box_money,
    _apart_words, _apart_sentences, _job_box_said and everything they read
    (an ast walk finds the closure; a name it cannot find stops the run and
    is named, BEFORE anything executes).

The jobs: n differently priced names of one nail (price), every other one
labor (ctype), box prices that are not whole cents (cents), and a mix of
unpriced, labor, part-cent, no-nail and twice-priced names (mixed), at
n = 12 and n = 60 -- each over the whole job, and a part of it pooled with
the whole job's plan. The desktop's own _apart_sentences is n^4 in the
names: 60 is as far as it answers in a few milliseconds.

Usage: python -B tests/nail-pool-scale-python-truth.py <pdf_fast_viewer.py>
Prints one JSON document: {"cases": [{"mode", "n", "part", "ents", "plan_of",
"sentences", "words", "said"}]} or {"error": ...}.
"""
import ast
import builtins
import json
import math
import os
import sys

sys.dont_write_bytecode = True
ARGS = [a for a in sys.argv[1:] if not a.startswith("--")]
SRC = ARGS[0] if ARGS else os.environ.get("PTT_DESKTOP_SRC", "")
if not SRC or not os.path.exists(SRC):
    raise SystemExit("Give pdf_fast_viewer.py (argument or PTT_DESKTOP_SRC).")
ROOT = os.path.dirname(os.path.abspath(SRC))
sys.path.insert(0, ROOT)
import framing as F  # noqa: E402

problems = []


def fail(msg):
    print(json.dumps({"error": msg}))
    sys.exit(0)


def loads(node):
    """The names a definition reads that it does not bind itself."""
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
        elif isinstance(x, ast.Name) and isinstance(x.ctx, (ast.Store, ast.Del)):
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


def lift(src, seed, given, where):
    """Execute the module-level definitions `seed` of `src`, and every
    module-level function or assignment they reach, into a namespace holding
    `given` -- after checking the reach is a closure (every name read is
    lifted, given or a builtin)."""
    tree = ast.parse(src)
    lines = src.splitlines(True)
    top = {}
    for n in tree.body:
        if isinstance(n, (ast.FunctionDef, ast.ClassDef)):
            top[n.name] = n
        elif isinstance(n, ast.Assign):
            for t in n.targets:
                if isinstance(t, ast.Name):
                    top.setdefault(t.id, n)
    want, seen, queue = [], set(), list(seed)
    while queue:
        nm = queue.pop(0)
        if nm in seen:
            continue
        seen.add(nm)
        if nm in given or hasattr(builtins, nm):
            continue
        node = top.get(nm)
        if node is None:
            problems.append(f"{where}: a lifted body reads {nm!r}, which is neither lifted nor given")
            continue
        if isinstance(node, ast.ClassDef):
            problems.append(f"{where}: a lifted body reaches class {nm}, which is not lifted")
            continue
        want.append(nm)
        queue += sorted(loads(node))
    for nm in seed:
        if nm not in top:
            problems.append(f"{where}: {nm} is gone")
    if problems:
        return None
    ns = dict(given, __name__="lifted")
    for node in sorted({id(top[n]): top[n] for n in want}.values(), key=lambda n: n.lineno):
        text = "".join(lines[node.lineno - 1:node.end_lineno])
        exec(compile(text, f"<lifted from {where}>", "exec"), ns)
    return ns


with open(SRC, encoding="utf-8") as fh:
    VSRC = fh.read()
V = lift(VSRC, ["_job_pool_plan", "_job_box_money", "_apart_words", "_apart_sentences", "_job_box_said"],
         {"math": math, "_framing": F}, "pdf_fast_viewer.py")
if problems or V is None:
    fail("The lifted set is not a closure -- the desktop source has moved:\n  " + "\n  ".join(sorted(set(problems))))


def ents(n, mode):
    """n names of one nail (the scout's jobs, scout/perf-p1p2)."""
    out = []
    for i in range(n):
        bp, ct, nail, name = 45 + i, "material", "code:GN16D", f"16d gun nail {i}"
        if mode == "cents":
            bp += 0.0001
        if mode == "ctype" and i % 2:
            ct = "labor"
        if mode == "mixed":
            if i % 5 == 0:
                bp = 0
            if i % 7 == 0:
                ct = "labor"
            if i % 11 == 0:
                bp += 0.0003
            if i % 13 == 0:
                nail = ""
            if i % 3 == 0:
                bp = 45
        out.append([name, 2500, 300 + i, bp, (300 + i) * bp / 2500, nail, ct])
        if mode == "mixed" and i % 17 == 0:
            out.append([name, 2500, 5, bp + 3, 0.1, nail, ct])
    return out


cases = []
for mode in ("price", "ctype", "cents", "mixed"):
    for n in (12, 60):
        full = ents(n, mode)
        plan = V["_job_pool_plan"](full)
        for part in (False, True):
            lines = [e for i, e in enumerate(full) if i % 3 != 1] if part else full
            recs = V["_job_box_money"](lines, plan)
            cases.append({
                "mode": mode, "n": n, "part": part, "ents": lines, "plan_of": full,
                "sentences": V["_apart_sentences"](recs),
                "words": [V["_apart_words"](r) for r in recs],
                "said": V["_job_box_said"](recs),
            })
print(json.dumps({"cases": cases}))
