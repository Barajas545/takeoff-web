"""Ground truth for WORKING IN the desktop's work areas on the iPad (v37
round R6, Work Areas T1), from desktop 3.11's own code.

What is painted, tapped, listed and filed in a work area, which area a
double-tap goes into ("the smaller thing wins"), what an undo follows, an
area's store for its report, and the sentences of going in and out: each is
a desktop member, and this script runs THE DESKTOP'S OWN lines on the cases
tests/work-areas-view.mjs hands it:

  * module: work_area_shows, work_area_mark_shows (and what they reach:
    work_area_of, takeoff_list_scoped, is_takeoff_item, ...),
    polygon_area_px, _point_in_polygon, _dist_to_segment, work_area_points;
  * GLPageWidget: in_view, mark_in_view, in_listing, in_active_list,
    outlines_here, work_area_at, work_area_record, _work_area_painted,
    _work_area_paper_ok, _covers_area, _FILL_TYPES, AREA_TAG_GAP,
    _area_screen_pts, _area_tag_box, _area_line_or_tag_at, _items_under,
    pan_click_target, _faded_rest_items, _areas_touched, and (v37,
    the Item box going in) forget_armed_count and _pending_name;
  * PDFCacheViewer: work_areas, work_area, work_area_label,
    _work_area_items, work_area_store, _work_area_keep, enter_work_area,
    leave_work_area, _undo_followed_area, and (round R6b) the Items list's
    AREA row and its words: work_areas_of_takeoff, _work_area_rows_for_panel,
    _filter_fallback_words;
  * TakeoffItemsPanel (R6b): _sync_work_area_row, _work_area_rows,
    _active_work_area (the AREA chooser), _repopulate_tree_filters and
    take_filter_fallbacks (a floor or group filter that falls back);
  * _WorkAreaBanner (R6b): set_area (the bar's name and colour).

They are lifted out of pdf_fast_viewer.py BY TEXT, through `ast`, and run as
members of small stand-ins. THE LIFTED SET MUST BE A CLOSURE, checked BEFORE
anything runs: every `self.<name>` a lifted member touches is another lifted
member or a DECLARED stand-in, every name it reads is a builtin, a lifted
module name, one of its own locals or a DECLARED global, and no lifted body
imports anything. Declared stand-ins (none of them decides what is checked):

  GLPageWidget
    _work_area_active, _takeoff_list_active, _work_area_recs, _current_page,
    _zoom, _ui_scale, _measurements, _annotations, width, height
                          the canvas's state, from the case
    browsing_other_version, can_take_off_here
                          the drawing on screen (the case's paper flag)
    _page_origin, _screen_to_page
                          where the sheet's (0, 0) is on screen, and its
                          inverse: origin + zoom, as the case gives them
    _area_tag_size        a name tag's size: the case's [w, h] (the web
                          measures its own text; the RULE is what is checked)
    _hit_test_measurements
                          the hit test: the case's ordered list of what lies
                          under the pointer, minus `skip` (the web's own hit
                          test is the same list: the decision is checked)
    on_this_version, on_visible_layer
                          every item is on this drawing and a shown layer
    _main_window, measurements_with_baseline_visibility, _unpickle_state
                          the window (has_work_areas from the case), the
                          store now, and an undo picture read back
    _wa_menu_items        the menu's held items (not read here)
    _count_target, _count_spec, _count_answers, _count_category,
    _count_named, _count_left, _pending_item_name
                          the armed count and the Item box's name, from the
                          case (kind "box": what forget_armed_count clears
                          and _pending_name reads)
  PDFCacheViewer
    metadata, gl_widget, images, takeoff_lists, takeoff_store,
    has_takeoff_lists, takeoff_list_label, _sheet_words, status_label,
    items_panel, switch_takeoff_list, go_to_page, go_to_page_own_version,
    _end_work_area_redraw, tool_name_box, _frame_work_area,
    _refresh_work_area_views, _filter_fallback_words, _takeoff_fell,
    _work_area_view, _wa_entering, _wa_enter_fell_words, _wa_enter_put_down,
    _wa_dropped, active_takeoff_list
                          the window around them: the job, the sheet's words
                          ("sheet A2"), a status line that keeps its text,
                          and every view refresh doing nothing

Usage:
  python -B tests/work-areas-view-python-truth.py <pdf_fast_viewer.py> <in.json>
      -> JSON to stdout, one answer per case (kinds below).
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


GROUPS = [
    ("GLPageWidget",
     ["in_view", "mark_in_view", "in_listing", "in_active_list", "outlines_here",
      "work_area_at", "work_area_record", "_work_area_painted", "_work_area_paper_ok",
      "_covers_area", "_FILL_TYPES", "AREA_TAG_GAP", "_area_screen_pts", "_area_tag_box",
      "_area_line_or_tag_at", "_items_under", "pan_click_target", "_faded_rest_items",
      "_areas_touched", "forget_armed_count", "_pending_name"],
     {"_work_area_active", "_takeoff_list_active", "_work_area_recs", "_current_page",
      "_zoom", "_ui_scale", "_measurements", "_annotations", "width", "height",
      "browsing_other_version", "can_take_off_here", "_page_origin", "_screen_to_page",
      "_area_tag_size", "_hit_test_measurements", "on_this_version", "on_visible_layer",
      "_main_window", "measurements_with_baseline_visibility", "_unpickle_state",
      "_wa_menu_items", "_count_target", "_count_spec", "_count_answers",
      "_count_category", "_count_named", "_count_left", "_pending_item_name"}),
    ("PDFCacheViewer",
     ["work_areas", "work_area", "work_area_label", "_work_area_items", "work_area_store",
      "_work_area_keep", "enter_work_area", "leave_work_area", "_undo_followed_area",
      "work_areas_of_takeoff", "_work_area_rows_for_panel", "_filter_fallback_words"],
     {"metadata", "gl_widget", "images", "takeoff_lists", "takeoff_store",
      "has_takeoff_lists", "takeoff_list_label", "_sheet_words", "status_label",
      "items_panel", "switch_takeoff_list", "go_to_page", "go_to_page_own_version",
      "_end_work_area_redraw", "tool_name_box", "_frame_work_area",
      "_refresh_work_area_views", "_filter_fallback_words", "_takeoff_fell",
      "_work_area_view", "_wa_entering", "_wa_enter_fell_words", "_wa_enter_put_down",
      "_wa_dropped", "active_takeoff_list"}),
    ("TakeoffItemsPanel",
     ["_sync_work_area_row", "_work_area_rows", "_active_work_area", "_repopulate_tree_filters",
      "take_filter_fallbacks"],
     {"_wa_combo", "_wa_more", "_wa_fn", "_gl_widget", "_wa_info", "_wa_repop",
      "_flt_floor_combo", "_flt_group_combo", "_floor_filter", "_group_filter", "_repop",
      "_filters_fell"}),
    ("_WorkAreaBanner", ["set_area"], {"_full", "name_label", "rest_box"}),
]
CMEMS = {c: _members_of(c) for c, _m, _s in GROUPS}
# the Qt names the AREA row and the bar paint with: stand-ins below that
# keep what is painted (a QColor's three numbers, a pixmap filled with one)
DECLARED_GLOBALS = {"json", "math", "copy", "_log_exception", "QPixmap", "QColor", "QIcon", "Qt"}
BUILTINS = set(dir(builtins))


def _bound(node):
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


# Two lifted bodies import inside themselves, and both are declared here:
# _areas_touched imports collections.Counter (the standard library, kept),
# and _area_tag_box's _area_tag_size (Qt fonts) is a declared stand-in.
DECLARED_IMPORTS = {"from collections import Counter"}


def closure():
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
                if imp not in DECLARED_IMPORTS:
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


def _logged(*a):
    raise RuntimeError("desktop logged: %r" % (a,))


class _QColor:
    def __init__(self, r, g, b):
        self.rgb = [r, g, b]


class _QPixmap:
    def __init__(self, w, h):
        self.fill_with = None

    def fill(self, c):
        self.fill_with = c


class _QIcon:
    def __init__(self, pm):
        self.pm = pm


class _Qt:
    ToolTipRole = "tooltip"


NS = {"json": json, "math": math, "copy": copy, "_log_exception": _logged,
      "QPixmap": _QPixmap, "QColor": _QColor, "QIcon": _QIcon, "Qt": _Qt}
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
Canvas = STANDS["GLPageWidget"]
Win = STANDS["PDFCacheViewer"]
Panel = STANDS["TakeoffItemsPanel"]
Banner = STANDS["_WorkAreaBanner"]


class Combo:
    """A QComboBox stand-in: what is added, the current row, enabled."""

    def __init__(self):
        self.rows, self.tips, self.at, self.enabled = [], {}, -1, True

    def clear(self):
        self.rows, self.tips, self.at = [], {}, -1

    def addItem(self, *a):
        if len(a) == 3:
            icon, text, data = a
            rgb = icon.pm.fill_with.rgb
        else:
            text, data = a
            rgb = None
        self.rows.append([rgb, text, data])
        if self.at < 0:
            self.at = 0

    def setItemData(self, i, v, role):
        self.tips[i] = v

    def setCurrentIndex(self, i):
        self.at = i

    def currentIndex(self):
        return self.at

    def findData(self, v):
        for i, r in enumerate(self.rows):
            if r[2] == v:
                return i
        return -1

    def currentData(self):
        return self.rows[self.at][2] if 0 <= self.at < len(self.rows) else None

    def setEnabled(self, on):
        self.enabled = bool(on)


class Btn:
    def __init__(self):
        self.enabled = True

    def setEnabled(self, on):
        self.enabled = bool(on)


class Pt:
    def __init__(self, x, y):
        self._x, self._y = float(x), float(y)

    def x(self):
        return self._x

    def y(self):
        return self._y


def intk(store):
    return {int(k): v for k, v in (store or {}).items()}


def canvas(c):
    """A GLPageWidget stand-in for case `c`."""
    g = Canvas.__new__(Canvas)
    g._work_area_active = str(c.get("active") or "")
    g._takeoff_list_active = str(c.get("list") or "")
    g._work_area_recs = [dict(r) for r in c.get("recs") or []]
    g._current_page = int(c.get("page", 0))
    g._zoom = float(c.get("zoom", 1.0))
    g._ui_scale = float(c.get("ui", 1.0))
    g._measurements = intk(c.get("measurements"))
    g._annotations = intk(c.get("annotations"))
    paper = bool(c.get("paper", True))
    other = bool(c.get("other", False))
    g.browsing_other_version = lambda: other
    g.can_take_off_here = lambda: paper
    cw, ch = c.get("canvas") or [1024, 768]
    g.width = lambda: cw
    g.height = lambda: ch
    ox, oy = c.get("origin") or [0.0, 0.0]
    g._page_origin = lambda: (float(ox), float(oy))
    g._screen_to_page = lambda p: ((p.x() - ox) / g._zoom, (p.y() - oy) / g._zoom)
    sizes = c.get("tagSizes") or {}
    g._area_tag_size = lambda name: tuple(sizes.get(name) or (60.0, 30.0))
    hits = c.get("hits") or []
    items = {}
    for pg, lst in g._measurements.items():
        for i, m in enumerate(lst):
            items["%d:%d" % (pg, i)] = m

    def hit(pos, skip=None):
        sk = skip or set()
        for key, v in hits:
            m = items[key]
            if id(m) not in sk:
                return m, v
        return None, -1
    g._hit_test_measurements = hit
    g.on_this_version = lambda m, pg=None: True
    g.on_visible_layer = lambda m: True
    g._wa_menu_items = []
    return g, items


def key_of(items, m):
    for k, v in items.items():
        if v is m:
            return k
    return None


class Label:
    def __init__(self, text=""):
        self._t = text

    def text(self):
        return self._t

    def setText(self, t):
        self._t = t


class GLW:
    """The canvas the window talks to, for enter / leave / the undo follow."""

    def __init__(self, c, store):
        self._act = str(c.get("active") or "")
        self._page = int(c.get("page", 0))
        self._measurements = store
        self._mode = c.get("mode") or "pan"
        self._current_measurement = c.get("tracing") or []
        self._had = bool(c.get("had", False))
        self._list = str(c.get("list") or "")
        self.drops = 0

    def active_work_area(self):
        return self._act

    def set_active_work_area(self, a):
        self._act = str(a or "").strip()

    def current_page(self):
        return self._page

    def is_isolated(self):
        return False

    def exit_isolation(self):
        pass

    def view_state(self):
        return ()

    def set_view_state(self, *a):
        pass

    def preview_key(self):
        return None

    def active_takeoff_list(self):
        return self._list

    def _set_list(self, lid):
        self._list = str(lid or "")

    def can_take_off_here(self):
        return True

    def drop_transient_for_work_area(self):
        self.drops += 1
        return self._had

    def _pending_name(self):
        return ""


class GLBox(GLW):
    """GLW with the desktop's own armed count and Item box name (kind "box"):
    its drop_transient_for_work_area forgets the armed count by the desktop's
    own forget_armed_count, as drop_transient_for_takeoff_list (which it
    runs) does, and _pending_name is the desktop's own."""
    forget_armed_count = Canvas.forget_armed_count
    _pending_name = Canvas._pending_name

    def drop_transient_for_work_area(self):
        self.drops += 1
        self.forget_armed_count()
        return self._had


class NameBox:
    """ToolNameBox.clear_name, as it reaches the canvas: the edit emptied and
    pushed (_pending_item_name ""), and Count's own copy of the last name
    (_count_category) emptied."""

    def __init__(self, gl):
        self.gl = gl
        self.cleared = 0

    def clear_name(self):
        self.cleared += 1
        self.gl._pending_item_name = ""
        self.gl._count_category = ""


def window(c, gl_cls=None):
    w = Win.__new__(Win)
    w.metadata = {"work_areas": copy.deepcopy(c.get("records") or [])}
    store = intk(c.get("measurements"))
    gl = (gl_cls or GLW)(c, store)
    w.gl_widget = gl
    w.images = [None] * int(c.get("pages", 4))
    w.takeoff_lists = lambda: []
    w.takeoff_store = lambda lid=None: store
    w.has_takeoff_lists = lambda: False
    w.takeoff_list_label = lambda lid: "Main"
    labels = c.get("labels") or []
    w._sheet_words = lambda p: (labels[p] if 0 <= p < len(labels) and labels[p] else "this sheet")
    w.status_label = Label(c.get("line") or "")
    w.items_panel = None
    w.switch_takeoff_list = lambda lid, say=True: True

    def go(p):
        gl._page = p
    w.go_to_page = go
    w.go_to_page_own_version = go
    w._end_work_area_redraw = lambda: None
    w.tool_name_box = None
    w._frame_work_area = lambda rec: None
    w._refresh_work_area_views = lambda: None
    w._filter_fallback_words = lambda *a, **k: ""
    w._takeoff_fell = []
    w._work_area_view = None
    w._wa_entering = False
    w._wa_enter_fell_words = ""
    w._wa_enter_put_down = False
    w._wa_dropped = {k: tuple(v) for k, v in (c.get("dropped") or {}).items()}
    return w


def run(c):
    kind = c["kind"]
    if kind == "shows":
        f = NS["work_area_shows"]
        return [[f(x, a, p) for a in c["actives"] for p in (True, False)] for x in c["xs"]]
    if kind == "mark_shows":
        f = NS["work_area_mark_shows"]
        return [[f(x, a) for a in c["actives"]] for x in c["xs"]]
    if kind == "canvas_tests":
        out = []
        for a in c["actives"]:
            g, _ = canvas(dict(c, active=a))
            out.append([[g.in_view(x), g.mark_in_view(x), g.in_listing(x)] for x in c["xs"]])
        return out
    if kind == "outlines":
        g, _ = canvas(c)
        here = [str(r.get("area_id")) for r in g.outlines_here()]
        painted = g._work_area_painted()
        at = [g.work_area_at(px, py) for px, py in c.get("pts") or []]
        return {"here": here, "painted": painted and str(painted.get("area_id")), "at": at}
    if kind == "covers":
        g, items = canvas(c)
        out = []
        for key, v, sx, sy, own in c["probes"]:
            out.append(g._covers_area(items[key], v, Pt(sx, sy), own))
        return out
    if kind == "tag_box":
        g, _ = canvas(c)
        ox, oy = g._page_origin()
        return [g._area_tag_box(r, ox, oy) and list(g._area_tag_box(r, ox, oy))
                for r in g._work_area_recs]
    if kind == "pan_target":
        g, items = canvas(c)
        aid, m, v, passed, how = g.pan_click_target(Pt(*c["screen"]))
        return {"area": aid, "how": how, "item": key_of(items, m) if m is not None else None,
                "vertex": v, "passed": [[key_of(items, pm), pv] for pm, pv in passed]}
    if kind == "faded":
        g, items = canvas(c)
        return [key_of(items, m) for m in g._faded_rest_items(c["page"])]
    if kind == "touched":
        g, _ = canvas(c)
        has = bool(c.get("has", True))
        g._main_window = lambda: type("W", (), {"has_work_areas": lambda self: has})()
        now_m, now_a = intk(c["now"][0]), intk(c["now"][1])
        g.measurements_with_baseline_visibility = lambda: now_m
        g._annotations = now_a
        g._unpickle_state = lambda blob: (intk(blob[0]), intk(blob[1]))
        got = g._areas_touched(c["then"])
        return None if got is None else sorted(got)
    if kind == "store":
        w = window(c)
        st = w.work_area_store(c["area"])
        out = {str(k): [i for i, m in enumerate(w.gl_widget._measurements.get(k) or [])
                        if any(m is x for x in v)] for k, v in st.items()}

        def keep(pg, m):
            return bool(m.get("counted", True))
        keep.book, keep.run = "B", "R"
        kept = Win._work_area_keep(keep, c["area"])
        flags = [[kept(int(k), m) for m in lst] for k, lst in sorted(
            w.gl_widget._measurements.items())]
        items = [[pg, i] for pg, lst in sorted(w.gl_widget._measurements.items())
                 for i, m in enumerate(lst)
                 if any(m is x for _p, x in w._work_area_items(c["area"]))]
        return {"store": out, "keep": flags, "attrs": [getattr(kept, "book", None),
                getattr(kept, "run", None), hasattr(kept, "waiting")], "items": items}
    if kind == "leave":
        w = window(c)
        name = c.get("leaveName")
        ok = w.leave_work_area(why=c.get("why"), name=name)
        return {"ok": ok, "text": w.status_label.text(), "active": w.gl_widget.active_work_area()}
    if kind == "enter":
        w = window(c)
        ok = w.enter_work_area(c["area"])
        return {"ok": ok, "text": w.status_label.text(), "active": w.gl_widget.active_work_area(),
                "page": w.gl_widget.current_page()}
    if kind == "box":
        # (v37, decision b) the Item box across going in or out with Count
        # up: the desktop's own enter_work_area / leave_work_area, on a canvas
        # holding the case's armed count (named: what the tool put in the
        # box) and the box's name (box: what the box shows)
        w = window(c, GLBox)
        gl = w.gl_widget
        armed = bool(c.get("armed"))
        gl._count_target = None
        gl._count_spec = {"name": c.get("named") or ""} if armed else None
        gl._count_answers = gl._count_spec
        gl._count_category = ""
        gl._count_named = c.get("named") or ""
        gl._count_left = []
        gl._pending_item_name = c.get("box") or ""
        box = NameBox(gl)
        w.tool_name_box = box
        if c.get("op") == "leave":
            okk = w.leave_work_area()
        else:
            okk = w.enter_work_area(c["area"])
        return {"ok": okk, "active": gl.active_work_area(), "box": gl._pending_name(),
                "armed": gl._count_spec is not None or gl._count_target is not None,
                "named": gl._count_named}
    if kind == "undo_follow":
        w = window(c)
        entered = []

        def enter(aid, say=True):
            entered.append(aid)
            w.gl_widget.set_active_work_area(aid)
            return True
        w.enter_work_area = enter
        touched = None if c.get("touched") is None else set(c["touched"])
        made = c.get("made", None)
        moved = w._undo_followed_area(c["direction"], touched, made)
        return {"moved": moved, "text": w.status_label.text(),
                "active": w.gl_widget.active_work_area(), "entered": entered}
    if kind == "panel_rows":
        w = window(c)
        rows = w._work_area_rows_for_panel()
        return [[i, lbl, sh, n, list(rgb)] for i, lbl, sh, n, rgb in rows]
    if kind == "area_row":
        # the AREA chooser as the desktop's panel fills it, from the
        # window's own rows (the two chained, as the window wires them)
        w = window(c)
        rows = w._work_area_rows_for_panel()
        pnl = Panel.__new__(Panel)
        pnl._wa_fn = lambda: rows
        pnl._gl_widget = type("G", (), {"active_work_area": lambda self: str(c.get("active") or "")})()
        pnl._wa_combo, pnl._wa_more = Combo(), Btn()
        pnl._wa_repop = False
        pnl._sync_work_area_row()
        return {"rows": pnl._wa_combo.rows, "tips": {str(k): v for k, v in pnl._wa_combo.tips.items()},
                "at": pnl._wa_combo.at, "enabled": pnl._wa_combo.enabled, "more": pnl._wa_more.enabled,
                "info": sorted(pnl._wa_info)}
    if kind == "fallback":
        # the floor and group filters through one rebuild of the list
        pnl = Panel.__new__(Panel)
        pnl._flt_floor_combo, pnl._flt_group_combo = Combo(), Combo()
        pnl._floor_filter, pnl._group_filter = c.get("floor"), c.get("group")
        pnl._filters_fell = [tuple(x) for x in c.get("earlier") or []]
        pnl._repop = False
        pnl._repopulate_tree_filters(c["floors"], c["cats"])
        fell = pnl.take_filter_fallbacks()
        again = pnl.take_filter_fallbacks()
        w = window(c)
        return {"floor": pnl._floor_filter, "group": pnl._group_filter,
                "fell": [list(x) for x in fell], "again": [list(x) for x in again],
                "words": Win._filter_fallback_words(w, fell, "", name=c.get("who")),
                "floors": [r[1] for r in pnl._flt_floor_combo.rows],
                "groups": [r[1] for r in pnl._flt_group_combo.rows]}
    if kind == "banner":
        b = Banner.__new__(Banner)
        b.name_label, b.rest_box = Label2(), Box()
        b.set_area(c["label"], c["rgb"], False)
        return {"text": b.name_label.text(), "tip": b.name_label.tip, "style": b.name_label.style}
    if kind == "banner_raw":
        b = Banner.__new__(Banner)
        b.name_label, b.rest_box = Label2(), Box()
        b.set_area(c["label"], NS["work_area_colour"](c["rgb"]), False)
        return {"text": b.name_label.text(), "tip": b.name_label.tip, "style": b.name_label.style}
    if kind == "banner_rec":
        # _sync_work_area_banner: the record of the area he is in (work_area,
        # the repaired list), its label and work_area_colour, to set_area
        w = window(c)
        rec = w.work_area(c["active"])
        b = Banner.__new__(Banner)
        b.name_label, b.rest_box = Label2(), Box()
        b.set_area(rec["label"], NS["work_area_colour"](rec.get("color")), False)
        return {"text": b.name_label.text(), "tip": b.name_label.tip, "style": b.name_label.style,
                "shown": True}
    raise ValueError("unknown kind %r" % kind)


class Label2(Label):
    def __init__(self):
        super().__init__("")
        self.tip = self.style = None

    def setToolTip(self, t):
        self.tip = t

    def setStyleSheet(self, s):
        self.style = s


class Box:
    def blockSignals(self, on):
        pass

    def setChecked(self, on):
        pass


def main():
    cases = json.load(open(ARGS[0], encoding="utf-8"))
    out = {}
    for c in cases:
        try:
            out[c["name"]] = {"ok": True, "v": run(c)}
        except Exception as e:  # said, never swallowed: the node side fails it
            import traceback
            out[c["name"]] = {"ok": False, "err": "%s: %s\n%s" % (
                type(e).__name__, e, traceback.format_exc()[-1500:])}
    json.dump(out, sys.stdout)


main()
