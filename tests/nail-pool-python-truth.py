"""Ground truth for the job's nail and screw boxes (js/core/framing-lines.js
poolBoxes / jobBoxMoney and their words), taken from the desktop 3.10
program itself, over the SAME random jobs its own test makes.

Three sources, none re-typed:

  * framing.py, IMPORTED from beside pdf_fast_viewer.py (a pure module):
    nail_identity, box_price_cents, pool_plan, pool_boxes;
  * pdf_fast_viewer.py, lifted BY TEXT: _job_box_money, _job_pool_plan,
    _pool_rows, _counted_box_of, _counted_box_price, _apart_words,
    _apart_sentences, _pooled_names_words, _box_price_said, _job_box_said,
    _pool_key, and everything they read (an ast walk finds the closure:
    _box_money_said, _alone_reasons, _why_phrases, _pair_reason,
    _count_words...). A name the walk cannot find stops the run and is
    named, BEFORE anything executes;
  * the desktop's own random-job generator (random_job, line, NAILS,
    PRICES) lifted by text out of its tests/test_framing_nails_310_
    price_match.py, run with its own seeds (310: 6,000 jobs; 3101: 3,000
    jobs over floors and cost types), consuming the random stream exactly
    as that test does -- the same jobs, line for line.

And 3.09's pooling, lifted by text out of the desktop's git history
(969d84f, the 3.09 release; or PTT_DESKTOP_309, a folder holding its
framing.py and pdf_fast_viewer.py), for the never-up promise.

Usage: python -B tests/nail-pool-python-truth.py <pdf_fast_viewer.py>
Prints one JSON document.
"""
import ast
import builtins
import json
import math
import os
import random
import subprocess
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


class _Mod:
    def __init__(self, d):
        self.__dict__.update(d)


def fail(msg):
    print(json.dumps({"error": msg}))
    sys.exit(0)


# ── 3.10: the viewer's functions over the real engine ──────────────────
with open(SRC, encoding="utf-8") as fh:
    VSRC = fh.read()
V = lift(VSRC, ["_job_box_money", "_job_pool_plan", "_pool_rows", "_counted_box_of",
                "_counted_box_price", "_apart_words", "_apart_sentences", "_pooled_names_words",
                "_box_price_said", "_job_box_said", "_pool_key", "_box_money_said"],
         {"math": math, "_framing": F}, "pdf_fast_viewer.py")

# ── the desktop's own random jobs ──────────────────────────────────────
GEN = os.path.join(ROOT, "tests", "test_framing_nails_310_price_match.py")
if not os.path.exists(GEN):
    fail(f"the desktop's random-job test is not beside its source: {GEN}")
with open(GEN, encoding="utf-8") as fh:
    G = lift(fh.read(), ["random_job", "line", "NAILS", "PRICES"], {}, "test_framing_nails_310_price_match.py")


# ── 3.09, from its own source ──────────────────────────────────────────
def source_309(name):
    env = os.environ.get("PTT_DESKTOP_309")
    if env and os.path.isfile(os.path.join(env, name)):
        with open(os.path.join(env, name), encoding="utf-8") as fh:
            return fh.read()
    r = subprocess.run(["git", "-C", ROOT, "show", f"969d84f:{name}"], capture_output=True)
    return r.stdout.decode("utf-8") if r.returncode == 0 else None


f309, v309 = source_309("framing.py"), source_309("pdf_fast_viewer.py")
if f309 is None or v309 is None:
    fail("the 3.09 source was not found (git 969d84f beside the desktop source, or PTT_DESKTOP_309)")
if 'VERSION    = "3.09"' not in v309:
    fail("the 3.09 base is not 3.09")
FR309 = lift(f309, ["ceil_int", "pool_boxes"], {"math": math}, "3.09 framing.py")
O = lift(v309, ["_job_box_money"], {"math": math, "_framing": _Mod({"pool_boxes": (FR309 or {}).get("pool_boxes")})},
         "3.09 pdf_fast_viewer.py") if FR309 else None
if problems or V is None or G is None or O is None:
    fail("The lifted set is not a closure -- the desktop source has moved:\n  " + "\n  ".join(sorted(set(problems))))
old_money = O["_job_box_money"]


def entry(ai):
    """What every reader hands the pool for one counted line (the desktop
    test's entry(), from the lifted functions)."""
    per = V["_counted_box_of"](ai)
    q = float(ai["qty"])
    return ((ai.get("name") or "").strip() or "(material)", per, q,
            V["_counted_box_price"](ai), q * float(ai.get("unit_cost") or 0.0), F.nail_identity(ai))


def plan_list(plan):
    return [[low, per, {"key": list(r["key"]) if r["key"] is not None else None,
                        "why": [list(w) for w in r["why"]], "prices": r["prices"], "ctypes": r["ctypes"]}]
            for (low, per), r in (plan or {}).items()]


def old_of(ents):
    """3.09's products: (name, box size, boxes, money, count), per job."""
    return [[r["name"], r["per_box"], r["boxes"], r["money"], r["count"]]
            for r in old_money([e[:5] for e in ents])]


def words(recs, kw=None):
    return {"apart": [V["_apart_words"](r) for r in recs],
            "pooled": [V["_pooled_names_words"](r) for r in recs],
            "price": [V["_box_price_said"](r) for r in recs],
            "sentences": V["_apart_sentences"](recs),
            "said": V["_job_box_said"](recs, **(kw or {}))}


# ── A. 6,000 jobs, seed 310, as the desktop's test ─────────────────────
rng = random.Random(310)
A = []
for job in range(6000):
    lines = G["random_job"](rng)
    ents = [entry(x) for x in lines]
    recs = V["_job_box_money"](ents)
    kw = None
    if job % 7 == 0 and recs:
        kw = {"away": 1.5, "away_name": "LABOR", "older": {recs[0]["older_key"]: 2}}
    A.append({"lines": lines, "ents": ents, "recs": recs, "words": words(recs, kw), "kw": kw,
              "old": old_of(ents)})

# ── B. 3,000 jobs, seed 3101: floors and cost types, one decision ──────
rng = random.Random(3101)
B = []
for job in range(3000):
    base = G["random_job"](rng)
    lines = []
    for x in base:
        ct = "labor" if rng.random() < 0.2 else "material"
        fl = rng.choice(["Level 1", "Level 2"])
        lines.append([x, ct, fl])
    ents = [entry(x) + (ct,) for x, ct, _fl in lines]
    plan = V["_job_pool_plan"](ents)
    parts = {"every": list(range(len(ents))),
             "material": [i for i, e in enumerate(ents) if e[6] == "material"],
             "labor": [i for i, e in enumerate(ents) if e[6] == "labor"]}
    for fl in ("Level 1", "Level 2"):
        parts[fl] = [i for i, (_x, _c, f) in enumerate(lines) if f == fl]
        parts[fl + "|material"] = [i for i, (_x, c, f) in enumerate(lines) if f == fl and c == "material"]
    out = {}
    for nm, ix in parts.items():
        if not ix:
            continue
        part = [ents[i] for i in ix]
        recs = V["_job_box_money"](part, plan=plan)
        alone = V["_job_box_money"](part)
        out[nm] = {"ix": ix, "recs": recs, "words": words(recs), "old": old_of(part),
                   "alone": [[sorted(" ".join(a["name"].split()).lower() for a in r["atoms"]), r["boxes"]]
                             for r in alone]}
    B.append({"lines": lines, "ents": ents, "plan": plan_list(plan), "parts": out})

# ── C. the desktop test's own hand-checked jobs ────────────────────────
line = G["line"]
K16 = "16d gun nail 3-1/2x.131 2500ct|GN16D|EA|nails"
K8 = "8d gun nail 2-3/8x.113 5000ct|GN8D|EA|nails"
H = "16d hdg common nails 25lb box|None|EA|nails"
n16 = "16d gun nail 3-1/2x.131 2500ct"
C = [
    [[line(n16, K16, 2500, 855, 45.0 / 2500), "material"], [line("16d YARD SKU 4471", K16, 2500, 660, 60.0 / 2500), "material"]],
    [[line(n16, K16, 2500, 855, 45.0 / 2500), "material"], [line("16d YARD SKU 4471", K16, 2500, 660, 45.0 / 2500), "material"]],
    [[line(n16, K16, 2500, 855, 45.0 / 2500), "material"], [line(n16, K16, 2500, 1500, 60.0 / 2500), "material"],
     [line("16d YARD SKU 4471", K16, 2500, 660, 45.0 / 2500), "material"]],
    [[line(n16, K16, 2500, 855, 45.0 / 2500), "material"], [line(n16, K16, 2500, 2000, 0.0), "material"],
     [line("16d YARD SKU 4471", K16, 2500, 660, 45.0 / 2500), "material"], [line("16d NO PRICE", K16, 2500, 2400, 0.0), "material"]],
    [[line("YARD 8D GUN NAIL 2-3/8X.1", K8, 5000, 600, 49.99 / 5000), "labor"],
     [line("8d gun nail 2-3/8x.113 ring 5000ct", K8, 5000, 615, 49.99 / 5000), "material"]],
    [[line(n16, K16, 2500, 855, 52.5 / 2500), "labor"], [line(n16, K16, 2500, 660, 45.0 / 2500), "material"],
     [line(n16, K16, 2500, 436, 45.0 / 2500), "material"],
     [line("YARD 16D GUN NAIL 3-1/2X.", K16, 2500, 714, 45.0 / 2500), "material"]],
    [[line("16d HDG common nails 25lb box", H, 1125, 300, 12.0 / 1125), "material"],
     [line("YARD 16D HDG COMMON NAILS", H, 1125, 300, 45.0 / 1125), "material"],
     [line("16d HDG common nails 25lb box", H, 1125, 378, 45.0 / 1125), "material"],
     [line("YARD 16D HDG COMMON NAILS", H, 1125, 500, 45.0 / 1125), "material"]],
]
HAND = []
for job in C:
    ents = [entry(x) + (ct,) for x, ct in job]
    plan = V["_job_pool_plan"](ents)
    recs = V["_job_box_money"](ents, plan=plan)
    mats = [e for e in ents if e[6] == "material"]
    HAND.append({"lines": job, "ents": ents, "recs": recs, "words": words(recs),
                 "mat": V["_job_box_money"](mats, plan=plan) if mats else [],
                 "alone": V["_job_box_money"](ents), "old": old_of(ents)})
# cents that are not whole: the desktop test's own entries
CENTS = [("16d YARD A", 1125, 600, 14.9625, 7.98, "code:S16DG"), ("16d YARD B", 1125, 600, 14.9625, 7.98, "code:S16DG")]
HAND.append({"lines": None, "ents": CENTS, "recs": V["_job_box_money"](CENTS), "words": words(V["_job_box_money"](CENTS)),
             "mat": [], "alone": [], "old": old_of(CENTS)})

# ── D. single values ───────────────────────────────────────────────────
CENT_IN = [0, 45, 45.0, 45.004, 45.001, 14.9625, 0.01, 49.99, 1e12, 1e11, -3, None, "45", "abc", 0.1 + 0.2,
           52.5, 33.333, 1e-9]
cents_truth = [F.box_price_cents(x) for x in CENT_IN]
MONEY_IN = [45, 14.9625, 0.1 + 0.2, 1234.5, 33.333, 0.01, 1e-7, 2.675, 1000000.123456789]
said_money = [V["_box_money_said"](x) for x in MONEY_IN]
NAIL_IN = [{"name": "Nails", "framing_key": K16}, {"name": "x", "framing_key": H},
           {"name": "16D  Common", "catalog_code": "gn16d", "unit": "EA"}, {"name": " Yard  Nail ", "unit": "EA"},
           {"name": "x", "catalog_code": "None"}, {"framing_key": "a|b"}, {}, "not a line", None,
           {"name": "x", "framing_key": "Nails| gn8d |EA|nails"}]
nail_truth = [F.nail_identity(x) for x in NAIL_IN]

print(json.dumps({"A": A, "B": B, "hand": HAND, "centsIn": CENT_IN, "cents": cents_truth,
                  "moneyIn": MONEY_IN, "moneySaid": said_money, "nailIn": NAIL_IN, "nails": nail_truth},
                 allow_nan=False, separators=(",", ":")))
