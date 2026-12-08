"""Ground truth for WORK AREAS kept safe on the iPad (v37 round R1), from
desktop 3.11's own code.

The desktop proves every work-area record on open (_work_area_sheet_proof:
"is each area still on the sheet it was drawn on?") and heals the tags on its
work (_heal_work_areas, rules 1-7). Whatever the iPad does to a job -- a sheet
deleted, added or renumbered, an edit undone -- must leave a job those two
say NOTHING about and change no tag of. This script runs THE DESKTOP'S OWN
members on the states tests/work-areas-keep.mjs hands it:

  * PDFCacheViewer: _work_area_sheet_proof, _heal_work_areas, work_areas,
    work_area, work_area_label, _sheet_label_raw, _sheet_px_size,
    _remap_revision_matches (the page funnel every desktop insert/delete
    goes through: the records it moves and drops, key for key),
    work_areas_on_page, _work_area_items, _work_area_page_words (Delete
    Page's words);
  * GLPageWidget: _promote_child and _PROMOTE_KEYS (a run taking an item
    over from its deleted main shape);
  * the module names they reach, found by a walk over the module's own
    definitions (work_area_of, _set_work_area, takeoff_list_scoped, ...).

They are lifted out of pdf_fast_viewer.py BY TEXT, through `ast`, so each is
exactly its own lines, and run as members of a small stand-in. THE LIFTED SET
MUST BE A CLOSURE, checked BEFORE anything runs: every `self.<name>` a lifted
member touches is another lifted member or a DECLARED stub, every name it
reads is a builtin, a lifted module name, one of its own locals or a DECLARED
stand-in, and no lifted body imports anything. Declared stubs (the window's
other parts, none of them deciding anything checked here):

  _flush_overlay_save   no overlay adjustment is waiting (the web has none)
  _kept_sheet_records   no sheet kept aside in these jobs: []
  _remap_anchor         reached only for a kept-aside sheet (none)
  _hide_overlay, revisions_panel, _refresh_revisions_panel
                        the overlay on screen / the revisions panel: none
  _revisions            the job's revision sets: [] (no revision here)
  takeoff_lists         the job's takeoffs other than Main: [] (the web's)
  _sheet_words          a sheet named in a sentence (_page_final_label):
                        only ever in words this harness requires to be absent
  _sync_work_area_canvas the canvas's copy of the records: nothing to paint
  metadata, gl_widget (_measurements, _annotations, _page_sizes), images
                        (.size), _unsaved, _wa_dropped -- the job itself

Usage:
  python -B tests/work-areas-python-truth.py <pdf_fast_viewer.py> cases <in.json>
      -> JSON to stdout: one answer per case. Kinds: state (proof + heal on
         a saved job), funnel (the page funnel), proofdelete (the desktop
         deleting a sheet of a job it has just opened: proof, then Delete
         Page's words and funnel), words, records, promote
  python -B tests/work-areas-python-truth.py <pdf_fast_viewer.py> pngs <dir>
      -> writes sheets of made-up sizes into <dir> as PNG (PIL) and prints the
         size the desktop reads of each (_sheet_px_size on PIL's image)
(PTT_DESKTOP_SRC when no path is given.)
"""
import ast
import builtins
import copy
import json
import math
import os
import sys
import textwrap

ARGS = sys.argv[1:]
SRC = ARGS[0] if ARGS and ARGS[0].endswith(".py") else os.environ.get("PTT_DESKTOP_SRC", "")
if ARGS and ARGS[0].endswith(".py"):
    ARGS = ARGS[1:]
if not SRC or not os.path.exists(SRC):
    raise SystemExit("Give pdf_fast_viewer.py (argument or PTT_DESKTOP_SRC).")
MODE = ARGS[0] if ARGS else ""

TEXT = open(SRC, encoding="utf-8").read()
TREE = ast.parse(TEXT)

TOP = {}
for _n in TREE.body:
    if isinstance(_n, (ast.FunctionDef, ast.ClassDef)):
        TOP[_n.name] = _n
    elif isinstance(_n, ast.Assign):
        for _t in _n.targets:
            if isinstance(_t, ast.Name):
                TOP[_t.id] = _n


def _members_of(cls_name):
    cls = next(n for n in TREE.body if isinstance(n, ast.ClassDef) and n.name == cls_name)
    out = {}
    for n in cls.body:
        if isinstance(n, ast.FunctionDef):
            out[n.name] = n
        elif isinstance(n, ast.Assign):
            for t in n.targets:
                if isinstance(t, ast.Name):
                    out[t.id] = n
    return out


# (class, its members lifted, the self.<name>s declared as stand-ins)
GROUPS = [
    ("PDFCacheViewer",
     ["_work_area_sheet_proof", "_heal_work_areas", "work_areas", "work_area",
      "work_area_label", "_sheet_label_raw", "_sheet_px_size",
      "_remap_revision_matches", "work_areas_on_page", "_work_area_items",
      "_work_area_page_words"],
     {"_flush_overlay_save", "_kept_sheet_records", "_remap_anchor",
      "_hide_overlay", "revisions_panel", "_refresh_revisions_panel",
      "_revisions", "takeoff_lists", "_sheet_words", "_sync_work_area_canvas",
      "metadata", "gl_widget", "images", "_unsaved", "_wa_dropped"}),
    ("GLPageWidget", ["_promote_child", "_PROMOTE_KEYS"], set()),
]
CMEMS = {c: _members_of(c) for c, _m, _s in GROUPS}
MEMBERS = [m for _c, ms, _s in GROUPS for m in ms]
DECLARED_GLOBALS = {"json", "math", "copy", "_log_exception"}
BUILTINS = set(dir(builtins))


def _bound(node):
    """Every name a definition binds itself: arguments (its own and its
    lambdas' and inner defs'), assignment / loop / comprehension targets,
    `except ... as`, inner def names, import aliases."""
    out = set()
    for x in ast.walk(node):
        if isinstance(x, ast.Name) and isinstance(x.ctx, (ast.Store, ast.Del)):
            out.add(x.id)
        elif isinstance(x, ast.arg):
            out.add(x.arg)
        elif isinstance(x, (ast.FunctionDef, ast.ClassDef)) and x is not node:
            out.add(x.name)
        elif isinstance(x, ast.ExceptHandler) and x.name:
            out.add(x.name)
        elif isinstance(x, (ast.Import, ast.ImportFrom)):
            for a in x.names:
                out.add((a.asname or a.name).split(".")[0])
    return out


def _loads(node):
    return {x.id for x in ast.walk(node) if isinstance(x, ast.Name) and isinstance(x.ctx, ast.Load)}


def _imports(node):
    return [ast.unparse(x) for x in ast.walk(node) if isinstance(x, (ast.Import, ast.ImportFrom))]


def closure():
    """(module names to lift in source order, problems)."""
    problems = []
    for c, ms, _s in GROUPS:
        for m in ms:
            if m not in CMEMS[c]:
                problems.append("%s.%s is not in this source" % (c, m))
    if problems:
        return [], problems
    want, todo = set(), []
    for c, ms, stubs in GROUPS:
        for m in ms:
            node = CMEMS[c][m]
            for x in ast.walk(node):
                if isinstance(x, ast.Attribute) and isinstance(x.value, ast.Name) \
                        and x.value.id == "self" and x.attr not in ms \
                        and x.attr not in stubs:
                    problems.append("%s.%s reads self.%s: neither lifted nor declared"
                                    % (c, m, x.attr))
            for imp in _imports(node):
                problems.append("%s.%s imports (%s): not declared" % (c, m, imp))
            free = _loads(node) - _bound(node) - BUILTINS - DECLARED_GLOBALS - {"self"}
            for n in free:
                if n in TOP:
                    todo.append(n)
                else:
                    problems.append("%s.%s reads %s: not a module name, builtin or "
                                    "declared stand-in" % (c, m, n))
    while todo:
        n = todo.pop()
        if n in want:
            continue
        want.add(n)
        node = TOP[n]
        for imp in _imports(node):
            problems.append("module %s imports (%s): not declared" % (n, imp))
        free = _loads(node) - _bound(node) - BUILTINS - DECLARED_GLOBALS
        for d in free:
            if d in TOP:
                if d not in want:
                    todo.append(d)
            else:
                problems.append("module %s reads %s: not lifted, builtin or declared" % (n, d))
    return sorted(want, key=lambda n: TOP[n].lineno), problems


LIFT, PROBLEMS = closure()
if PROBLEMS:
    print(json.dumps({"closure_problems": sorted(set(PROBLEMS))}))
    sys.exit(3)

NS = {"json": json, "math": math, "copy": copy,
      "_log_exception": lambda *a: (_ for _ in ()).throw(RuntimeError("desktop logged: %r" % (a,)))}
for _n in LIFT:
    exec(compile(ast.Module(body=[TOP[_n]], type_ignores=[]), SRC, "exec"), NS)
STANDS = {}
for _c, _ms, _s in GROUPS:
    _body = ""
    for _m in _ms:
        _seg = ast.get_source_segment(TEXT, CMEMS[_c][_m], padded=True)
        _body += textwrap.indent(textwrap.dedent(_seg), "    ") + "\n"
    exec("class Stand_%s:\n" % _c + _body, NS)
    STANDS[_c] = NS["Stand_%s" % _c]
Win = STANDS["PDFCacheViewer"]
Canvas = STANDS["GLPageWidget"]


class GL:
    pass


class Img:
    def __init__(self, sz):
        self.size = tuple(sz)


def intk(store):
    return {int(k): copy.deepcopy(v) for k, v in (store or {}).items()}


def window(state):
    w = Win.__new__(Win)
    w.metadata = {k: v for k, v in copy.deepcopy(state.get("metadata") or {}).items()
                  if k not in ("measurements", "annotations")}
    gl = GL()
    gl._measurements = intk(state.get("measurements"))
    gl._annotations = intk(state.get("annotations"))
    gl._page_sizes = {i: tuple(s) for i, s in enumerate(state.get("sizes") or [])}
    w.gl_widget = gl
    w.images = [Img(s) for s in state.get("sizes") or []]
    w._revisions = []
    w.takeoff_lists = lambda: []
    w._sheet_words = lambda p: "sheet #%d" % (p + 1)
    w._sync_work_area_canvas = lambda: None
    w._flush_overlay_save = lambda: None
    w._kept_sheet_records = lambda: []
    w._unsaved = False
    return w


def tags(w):
    out = []
    gl = w.gl_widget
    for st, k in ((gl._measurements, "M"), (gl._annotations, "A")):
        for pg, lst in sorted(st.items()):
            for i, x in enumerate(lst):
                if isinstance(x, dict) and "work_area" in x:
                    out.append("%s %d #%d %s" % (k, pg, i, x["work_area"]))
    return out


def run_state(c):
    w = window(c)
    raw = copy.deepcopy(w.metadata.get("work_areas"))
    t0 = tags(w)
    said = w._work_area_sheet_proof()
    heal = w._heal_work_areas()
    after = w.metadata.get("work_areas")
    return {
        "said": said, "heal": heal,
        # the heal compares json text, so a web 100 for a desktop 100.0
        # reads as a change (accepted, PLAN default 3); by VALUE nothing may
        "value_changed": after != raw,
        "tags_before": t0, "tags_after": tags(w),
        "records": [[r.get("area_id"), r.get("page"), r.get("sheet_label")]
                    for r in (after or [])],
    }


def run_funnel(c):
    w = window({"metadata": {"work_areas": copy.deepcopy(c["records"])}})
    op = c["op"]
    if "delete" in op:
        idx = op["delete"]
        # Delete Page's own mapper (PDFCacheViewer._on_page_delete)
        mapper = lambda k, i=idx: None if k == i else (k - 1 if k > i else k)
    else:
        idx = op["insert_after"]
        # Add Page's own mapper (a sheet added after `idx`)
        mapper = lambda k, i=idx: k if k <= i else k + 1
    w._remap_revision_matches(mapper, None)
    return {"work_areas": w.metadata.get("work_areas", "<absent>")}


def run_proofdelete(c):
    """The desktop deleting sheet c["page"] of a job it has just opened:
    the open-time proof first (every record placed, or said), then Delete
    Page's words on the proven job, then its funnel. What the iPad's delete
    judge must agree with: which areas go, where each kept one is."""
    w = window(c)
    said = w._work_area_sheet_proof()
    idx = c["page"]
    words = w._work_area_page_words(idx)
    proven = copy.deepcopy(w.metadata.get("work_areas"))
    f = window({"metadata": {"work_areas": proven}})
    f._remap_revision_matches(lambda k, i=idx: None if k == i else (k - 1 if k > i else k), None)
    return {"said": said, "words": words,
            "proven": [[r.get("area_id"), r.get("page")] for r in (proven or [])],
            "records": [[r.get("area_id"), r.get("page")]
                        for r in (f.metadata.get("work_areas") or [])]}


def run_proof(c):
    """The desktop opening the job: its _work_area_sheet_proof alone --
    where each record is put, and what it says."""
    w = window(c)
    said = w._work_area_sheet_proof()
    return {"said": said,
            "proven": [[r.get("area_id"), r.get("page")]
                       for r in (w.metadata.get("work_areas") or [])]}


def run_words(c):
    w = window(c)
    return {"words": w._work_area_page_words(c["page"])}


def run_records(c):
    w = window(c)
    return {"records": w.work_areas()}


def run_promote(c):
    w = Canvas.__new__(Canvas)
    doomed = copy.deepcopy(c["doomed"])
    heir = copy.deepcopy(c["heir"])
    w._promote_child(doomed, heir)
    return {"heir": heir}


RUN = {"state": run_state, "funnel": run_funnel, "words": run_words,
       "proofdelete": run_proofdelete, "proof": run_proof,
       "records": run_records, "promote": run_promote}

if MODE == "cases":
    cases = json.load(open(ARGS[1], encoding="utf-8"))
    out = {"lifted": LIFT, "members": MEMBERS, "answers": {}}
    for c in cases:
        out["answers"][c["name"]] = RUN[c["kind"]](c)
    print(json.dumps(out, sort_keys=True))
elif MODE == "pngs":
    from PIL import Image
    d = ARGS[1]
    sizes = [(2592, 1728), (5400, 3600), (1728, 2592)]
    res = []
    for i, (wd, ht) in enumerate(sizes):
        p = os.path.join(d, "sheet%d.png" % i)
        Image.new("RGB", (wd, ht), "white").save(p)
        res.append(p)
    w = window({})
    w.gl_widget._page_sizes = {}         # no texture yet: the image's own size
    w.images = [Image.open(p) for p in res]
    print(json.dumps({"files": res, "desktop": [list(w._sheet_px_size(i)) for i in range(len(res))]}))
else:
    raise SystemExit("mode: cases <in.json> | pngs <dir>")
