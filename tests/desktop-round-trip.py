"""The DESKTOP half of the round trip: the real program, offscreen.

    python desktop-round-trip.py make  <out.takeoff>
    python desktop-round-trip.py check <file.takeoff>
    python desktop-round-trip.py delete-rev <file.takeoff> <revision name>
    python desktop-round-trip.py make-two <out.takeoff>
    python desktop-round-trip.py check-two <file.takeoff>

`make` builds a job the way he builds one -- an original set, a revision
that reissues sheets and ADDS one in the middle, a second that reissues and
adds two at the end -- and takes it off through the real canvas (mouse
presses and Enter on the Area tool, the real import, the arrows landing on
the newest drawing, Yes to "count the drawing you just took off"), places
callout pins and a note on a revision, adds a multi-sheet item, lays a
picture over A6.0 as the overlay to compare (3.06, in a look of its own),
and saves.

`check` opens a file -- the one the WEB saved -- and reports everything a
price or a pin depends on: the sheets in order, which drawing each counts
from, every quantity in the totals and the Report Center's own estimate rows,
which sheets a revision ADDED (sheet_origin, after the desktop's own pixel
proof at open), where every pin points, what every tile says, what
Delete Revision would remove, and every saved overlay -- its record, its
picture's flag, and the look it comes up in on arriving at its sheet.

`delete-rev` runs Delete Revision on that file and reports what it removed.

`make-two` builds a job of TWO TAKEOFFS (desktop 3.08) with the desktop's own
takeoff tools: work drawn in Main, a takeoff made with New Takeoff (its name
asked, as the + asks it), Main renamed "House", items drawn in Deck --
multi-sheet items in both, one of Deck's with its main shape on X4.0, a Deck
Group, same-name counts, window pins, standalones -- an item drawn in House
moved to Deck with Move to Takeoff, a revision of X2.0, and the job left in
Deck. Saved.

`check-two` opens such a file -- the one the WEB edited and saved -- and
reports, BEFORE anything else reads it, whether opening it changed anything
(the open-time heal marks the job unsaved and says what it put right) and
what the status line says; then the takeoffs as the file holds them and as
the desktop reads them, every item's takeoff tag, and the summary below.

`make-floor` builds three framed floors with every key the desktop's floor
rounds (1-6) write: a floor of three rooms with pieces and picture notes
placed with and without a room, an extra on a line, a line left out, its
nails and screws counted, an applied floor, on a calibrated sheet.
`check-floor` opens such a file (the one the WEB saved) and reports what the
open said, every item whole, and what the desktop's own readers make of each
framed item; `edit-floor <file> <edits.json> <out>` does the web's edits
with the desktop's own doors (its Materials manager, Delete on the canvas).

`make-parts` builds two-room floors with a crawl hatch and a typed opening,
whose one hanger line serves both (desktop round 9: framing_parts), with
nothing decided, the tails left out alone, an extra on the tails alone, and
the combined row left out; `check-parts` is check-floor plus the job's
estimate rows and the items whose framed list the open worked out again.
`decide-parts <file> <plan.json>` opens such a file and makes framing-window
decisions on its floors through the desktop's own path, and reports their
hanger lines before, in the window, and after.

`make-310` builds floors whose nail lines desktop 3.10 pools by the nail:
one nail renamed at one price and at two prices, a counted line made Labor,
lines of his own (labor and material), and a box line that remembers the
count he typed before he unticked Count (box_qty_from_count); `check-310`
is check-floor plus the job's nail stamp and fingerprint, the pooling note
it would say, its counted lines and their boxes, the remembered counts and
the estimate.

`check-keep-scale` opens a floor job the WEB gave a new sheet scale (his
rule of 2026-11-30: every item keeps the scale it was drawn at) and reports
what `check-floor` does, the scale each scaled shape is read at by the
desktop's own reader (_framing_ppf), and then re-measures every scaled shape
through its own _recalc_measurement -- the vertex grab -- and says how many
moved, and by how much.

`classes` opens a file the web RENAMED floors and trades in (Round 7) and
reports what the desktop reads off it: the job's own names, where each kind
of new pin is filed, a door and a window placed with its own pin tools, and
every framed item's lines after the framing engine's own merge rule runs on
a copy (a recompute must leave the renamed lines where the web filed them).

Every command prints one line `JSON: {...}` at the end, by labels and
revision NAMES (the ids are random): the browser side compares them with its
own reading of the same file. PTT_DESKTOP_SRC points at pdf_fast_viewer.py.
One PDFCacheViewer per process -- two segfault at exit.
"""
import json
import os
import sys
import tempfile
import time

os.environ.setdefault("QT_QPA_PLATFORM", "offscreen")
sys.stdout.reconfigure(line_buffering=True, errors="replace")
SRC = os.environ.get("PTT_DESKTOP_SRC", "")
if not SRC:
    raise SystemExit("Set PTT_DESKTOP_SRC to pdf_fast_viewer.py")
sys.path.insert(0, os.path.dirname(os.path.abspath(SRC)))

from pathlib import Path                                    # noqa: E402
from PyQt5.QtCore import QEvent, QPoint, Qt                 # noqa: E402
from PyQt5.QtGui import QMouseEvent                         # noqa: E402
from PyQt5.QtWidgets import QApplication                    # noqa: E402
from PIL import Image                                       # noqa: E402

import pdf_fast_viewer as V                                 # noqa: E402

TMP = Path(tempfile.mkdtemp())
V.SETTINGS_PATH = TMP / "settings.json"
V.DEFAULT_LIBRARY_DIR = TMP / "lib"
app = QApplication.instance() or QApplication(sys.argv[:1])

import OpenGL.GL as _GL                                     # noqa: E402
_GL.glDeleteTextures = lambda ids: None

ASKED = []
ANSWER = {"default": V.QMessageBox.Yes}


def _q(*a, **k):
    ASKED.append([str(a[1]) if len(a) > 1 else "",
                  str(a[2]) if len(a) > 2 else ""])
    return ANSWER["default"]


V.QMessageBox.question = staticmethod(_q)
V.QMessageBox.information = staticmethod(
    lambda *a, **k: ASKED.append(["INFO " + (str(a[1]) if len(a) > 1 else ""),
                                  str(a[2]) if len(a) > 2 else ""]))
V.QMessageBox.warning = staticmethod(lambda *a, **k: None)

W, H = 640, 480


def drawing(i):
    return Image.new("RGB", (W, H), (i % 251, (i // 251) % 251 + 1, 97))


win = V.PDFCacheViewer()
gl = win.gl_widget
for _a in ("makeCurrent", "doneCurrent", "update"):
    setattr(gl, _a, lambda *x, **k: None)
gl._upload_temp_texture = lambda img: 77
gl._create_overlay_texture_from_image = lambda img: 7
win._apply_default_zoom = lambda: None
win._refresh_all_thumb_overlays = lambda: None
win._update_autosave_timer = lambda: None


def _fake_set_images(imgs):
    gl.clear_page_preview(update=False)
    gl._images = list(imgs)
    gl._page_sizes = {i: im.size for i, im in enumerate(imgs)}
    gl._current_page = 0 if imgs else -1


gl.set_images = _fake_set_images
# In the order he takes them off below.
NAMES = iter(["Wall A3 old", "Slab A2", "Garage A2.5", "Wall A3 new",
              "Shed A7"] + ["Item %d" % i for i in range(1, 50)])
gl._show_item_dialog = lambda *a, **k: (next(NAMES), "", (1, 0, 0), "", "",
                                        "", "material", 0.0)
gl.resize(1000, 800)
win.settings.set("newest_version_view", True)


def settle():
    for _ in range(4):
        app.processEvents()


def labels():
    return [win._page_final_label(i) for i in range(len(win.images))]


def at(lbl):
    return labels().index(lbl)


def click(page_pt):
    sp = gl._page_to_screen(*page_pt)
    pt = QPoint(int(round(sp[0])), int(round(sp[1])))
    gl.mousePressEvent(QMouseEvent(QEvent.MouseButtonPress, pt, Qt.LeftButton,
                                   Qt.LeftButton, Qt.NoModifier))
    gl.mouseReleaseEvent(QMouseEvent(QEvent.MouseButtonRelease, pt,
                                     Qt.LeftButton, Qt.NoButton,
                                     Qt.NoModifier))


def take_off_area(x, y, s):
    gl._zoom, gl._pan_x, gl._pan_y = 1.0, 0.0, 0.0
    gl.set_mode("area")
    for p in ((x, y), (x + s, y), (x + s, y + s), (x, y + s)):
        click(p)
    gl.finish_measurement()
    gl.set_mode("pan")
    settle()


def import_revision(pages, date, desc, source):
    imgs = [drawing(c) for _l, c in pages]
    win._on_revision_rendered(
        (imgs, [lbl for lbl, _c in pages], [1.0] * len(pages)),
        {"date": date, "description": desc, "notes": "", "source": source})
    settle()
    return win._revisions[-1]


def rev_by_name(name):
    return next(r for r in win._revisions if win.rev_name(r.get("id")) == name)


def summary():
    """Everything a price or a pin depends on, by label and name."""
    labs = labels()
    meas = gl._measurements or {}

    def lab(p):
        return labs[p] if isinstance(p, int) and 0 <= p < len(labs) else (
            "standalone" if p == V.STANDALONE_PAGE else "page %s" % p)

    counted = []
    for _k, (m, (q, u)) in win._counted_quantities().items():
        pg = next(p for p, lst in meas.items() if any(x is m for x in lst))
        counted.append([lab(pg), m.get("name") or m.get("label") or "",
                        round(float(q), 4), u, win.rev_name(m.get("rev_id"))])
    counted.sort()
    sums = {}
    for _l, _n, q, u, _r in counted:
        sums[u] = round(sums.get(u, 0.0) + q, 4)
    rc = V.ReportCenterDialog(gl.get_measurements(), win._page_final_label,
                              win.metadata, parent=win, settings=win.settings,
                              rev_label_fn=win.revision_label,
                              counted=win.counted_filter())
    rows, _w, _d = rc._collect()
    rc.deleteLater()
    estimate = sorted([r.get("name") or "", round(float(r.get("qty") or 0), 4)]
                      for r in rows)
    origin = {}
    for k, v in (win.metadata.get("sheet_origin") or {}).items():
        origin[lab(int(k))] = [win.rev_name(v[0]), int(v[1]),
                               (v[2] if len(v) > 2 else None)]
    book = {lab(int(k)): win.rev_name(v)
            for k, v in (win.metadata.get("sheet_version") or {}).items()}
    marks = []
    for p, lst in meas.items():
        for m in lst or []:
            if m.get("type") == "page_ref":
                rp = m.get("ref_page", -1)
                marks.append(["pin", lab(p), win.rev_name(m.get("rev_id")),
                              lab(rp) if isinstance(rp, int) and rp >= 0
                              else None])
            elif m.get("type") == "textnote":
                marks.append(["note", lab(p), win.rev_name(m.get("rev_id")),
                              m.get("text")])
    marks.sort(key=lambda r: [str(x) for x in r])
    tiles = {lab(p): s["text"] for p, s in win._sheet_tile_states().items()}
    plans = {}
    for r in win._revisions:
        pl = win._rev_delete_plan(str(r.get("id")))
        plans[win.rev_name(r.get("id"))] = {
            "added": [lab(p) for p in pl["added"]],
            "drop": [lab(p) for p in pl["drop"]],
            "keep": [lab(p) for p in pl["keep"]]}
    newest = {lab(i): win.rev_name(win.newest_version_of(i))
              for i in range(len(win.images))}
    groups = sorted([lab(p), m.get("name"), round(float(m.get("value") or 0), 4)]
                    for p, lst in meas.items() for m in lst or []
                    if m.get("group_id") and not m.get("group_child"))
    # every pitch line: its value as json.dumps writes it, its label, angle
    pitch = sorted([json.dumps(m.get("value")), m.get("label"),
                    round(float(m.get("angle_deg") or 0), 4)]
                   for lst in meas.values() for m in lst or []
                   if m.get("type") == "pitch")
    # ...and what the desktop itself says of each: its canvas words come
    # from _pitch_label(m.get("value", 0.0)) (_gl_draw_measurement_label),
    # its hover from _scale_hover_qty -- 'vertical' and nothing for a
    # vertical line holding inf, '0:12' for one holding 0
    pitch_says = sorted([V._pitch_label(m.get("value", 0.0)),
                         gl._scale_hover_qty(m)]
                        for lst in meas.values() for m in lst or []
                        if m.get("type") == "pitch")
    return {"labels": labs, "origin": origin, "book": book,
            "counted": counted, "sums": sums, "estimate": estimate,
            "marks": marks, "tiles": tiles, "plans": plans,
            "newest": newest, "groups": groups, "overlays": overlays(),
            "pitch": pitch, "pitchSays": pitch_says,
            "revisions": [win.rev_name(r.get("id")) for r in win._revisions]}


def load(path):
    imgs, meta, ann, meas = V.load_cache_to_ram(str(path))
    win._cache_load_start = time.perf_counter()
    win._current_path = str(path)
    win._on_cache_loaded((imgs, meta, ann, meas))
    settle()
    for _ in range(10):
        app.processEvents()


def save(path):
    win._current_path = str(path)
    win._do_save_to_path(str(path))
    assert win._wait_for_worker(timeout_ms=60000), "the save never finished"
    settle()


def make(out):
    # 1. the original set, and one wall on A3.0's own drawing
    SET = ["A1.0", "A2.0", "A3.0", "A4.0", "A5.0", "A6.0"]
    win.images = [drawing(i) for i in range(len(SET))]
    gl._images = list(win.images)
    gl._page_sizes = {i: (W, H) for i in range(len(SET))}
    win.metadata = {"page_labels": list(SET), "page_labels_custom": {},
                    "page_names": {}, "dpi": 150, "pixels_per_foot": 50.0,
                    "project_name": "Round Trip", "project_id": "RT-1"}
    gl._pixels_per_foot = 50.0
    win._revisions = []
    win._vision_callouts = {}
    gl.set_measurements({})
    gl.set_annotations({})
    win.thumb_panel.populate(win.images, list(SET), {}, {})
    win.go_to_page(at("A3.0"))
    take_off_area(50, 50, 150)                       # Wall A3 old, 9 sq ft

    # 2. ASI 1 reissues A2.0 and A3.0 and ADDS A2.5 between them
    r1 = import_revision([("A2.0", 502), ("A2.5", 503), ("A3.0", 504)],
                         "02/10/2026", "ASI 1", "asi1.pdf")
    # 3. a second revision reissues A3.0 and A5.0 and adds A7.0 and A8.0
    r2 = import_revision([("A3.0", 601), ("A5.0", 602), ("A7.0", 603),
                          ("A8.0", 604)], "03/01/2026", "", "rev2.pdf")

    # 4. he walks the set: every sheet lands on its newest drawing
    win.go_to_page(at("A2.0"))
    take_off_area(60, 60, 100)                       # Slab A2, on ASI 1
    win.go_to_page(at("A2.5"))
    take_off_area(60, 60, 120)                       # Garage A2.5, its own
    win.go_to_page(at("A3.0"))
    take_off_area(60, 60, 170)                       # Wall A3 new, on REV 2 -> Yes
    win.go_to_page(at("A7.0"))
    take_off_area(60, 60, 130)                       # Shed A7, its own

    # 5. marks on a revision, and a multi-sheet wall
    a2, a3, a25, a6 = at("A2.0"), at("A3.0"), at("A2.5"), at("A6.0")
    rp2 = r1["match"][str(a2)]
    gl._measurements.setdefault(a2, []).append(
        {"type": "page_ref", "points": [[30.0, 30.0]], "ref_page": a6,
         "ref_zone": [0.1, 0.1, 0.2, 0.2], "ref_page_label": "A6.0",
         "label": "1/A6.0", "detail": "1", "visible": True,
         "rev_id": r1["id"], "rev_page": rp2})
    gl._measurements[a2].append(
        {"type": "textnote", "points": [[40.0, 40.0], [80.0, 40.0]],
         "text": "check the beam", "visible": True,
         "rev_id": r1["id"], "rev_page": rp2})
    gl._measurements.setdefault(a3, []).append(
        {"type": "page_ref", "points": [[30.0, 30.0]], "ref_page": a25,
         "ref_zone": [0.2, 0.2, 0.3, 0.3], "ref_page_label": "A2.5",
         "label": "2/A2.5", "detail": "2", "visible": True})
    wall = {"type": "polyline", "name": "Footing", "label": "Footing",
            "points": [[0.0, 0.0], [2000.0, 0.0]], "visible": True,
            "category": "Concrete", "group_id": "g-foot"}
    gl._measurements.setdefault(at("A1.0"), []).append(
        dict(wall, value=100.0, own_value=40.0, group_count=3))
    gl._measurements.setdefault(at("A4.0"), []).append(
        dict(wall, value=25.0, group_child=True,
             points=[[0.0, 0.0], [1250.0, 0.0]]))
    gl._measurements.setdefault(a6, []).append(
        dict(wall, value=35.0, group_child=True,
             points=[[0.0, 0.0], [1750.0, 0.0]]))

    # 5b. a VERTICAL pitch line, through the real Pitch tool: two clicks one
    #     above the other. Its rise is float("inf") (_pitch_from_points), and
    #     the save writes it as the bare word Infinity -- a file the browser's
    #     JSON.parse refused whole.
    win.go_to_page(a3)
    settle()
    gl._zoom, gl._pan_x, gl._pan_y = 1.0, 0.0, 0.0
    gl.set_mode("pitch")
    click((300.0, 100.0))
    click((300.0, 260.0))
    gl.set_mode("pan")
    settle()

    # 6. a picture laid over A6.0 as the overlay to compare (3.06), by the
    #    desktop's own "Overlay to compare", in a look of his own: Original
    #    colours, inverted, a hand-set paper cut-off. A sheet after the one
    #    the browser deletes, so its record has to move up a row with it.
    win.go_to_page(a6)
    settle()
    import base64
    import io
    buf = io.BytesIO()
    Image.new("RGB", (64, 48), (200, 40, 40)).save(buf, "PNG")
    ent = win._place_image_overlay(
        base64.b64encode(buf.getvalue()).decode("ascii"), 64, 48)
    assert ent and ent.get("as_overlay"), "the picture was not laid as the overlay"
    gl.set_overlay_look("original", True, 180)
    win._save_overlay_state()

    win._resync_group_totals()
    save(out)
    return summary()


def overlays():
    """Each sheet's saved overlay record, by sheet LABEL: what it compares
    (a picture of the sheet, another sheet, a revision), its tint, fade and
    look -- and for a picture, whether the picture is on that sheet and
    flagged, the flag that keeps it out of the drawing and every click."""
    labs = labels()
    out = {}
    for k, st in (win.metadata.get("page_overlays") or {}).items():
        p = int(k)
        lab = labs[p] if 0 <= p < len(labs) else "page %s" % k
        rec = {"color": [round(float(c), 4) for c in st.get("color") or []],
               "alpha": st.get("alpha"), "mode": st.get("mode"),
               "invert": st.get("invert"), "cutoff": st.get("cutoff")}
        if st.get("image_id"):
            pics = [a for a in (gl._annotations or {}).get(p) or []
                    if a.get("subtype") == "cad" and a.get("etype") == "image"
                    and str(a.get("id")) == str(st.get("image_id"))]
            rec.update({"kind": "picture", "matched": bool(st.get("matched")),
                        "flagged": [bool(a.get("as_overlay")) for a in pics]})
        elif st.get("rev_id") is not None:
            rec.update({"kind": "revision", "of": win.rev_name(st.get("rev_id"))})
        else:
            op = st.get("overlay_page")
            rec.update({"kind": "sheet",
                        "of": labs[op] if isinstance(op, int) and 0 <= op < len(labs)
                        else None})
        out[lab] = rec
    return dict(sorted(out.items()))


def classes():
    """What a rename the WEB made reads as on the desktop (Round 7): this
    job's own names (project_values -- what every form offers first and the
    Report Center lists), where each kind of new pin is filed (_pin_filing,
    off the metadata the web wrote), a door and a window placed now through
    the desktop's own pin tools, and the framing engine's own merge rule
    (framing.refresh_materials) run on a copy of every framed item, its
    hand-added lines re-attached from its answers as a recompute does: the
    lines must come back where the web filed them."""
    F = V._framing
    vals = {f: gl.project_values(f) for f in ("floor_level", "category", "sub_category")}
    files = {k: list(gl._pin_filing(k)) for k in ("window", "door", "partition", "header")}
    framed = {}
    for _pg, lst in (gl._measurements or {}).items():
        for m in lst or []:
            fr = m.get("framing")
            params = fr.get("params") if isinstance(fr, dict) else None
            if not isinstance(params, dict) or not F.extras_of(params):
                continue
            cp = json.loads(json.dumps(m))
            F.refresh_materials(cp, F.extra_lines(F.extras_of(cp["framing"]["params"]))
                                + [F.material("2x6 stud", 10, "each")])
            framed[m.get("name") or ""] = {
                "saved": {a.get("name"): [a.get("category"), a.get("floor_level")]
                          for a in m.get("associated_items") or []},
                "recomputed": {a.get("name"): [a.get("category"), a.get("floor_level")]
                               for a in cp["associated_items"]},
                "extras": [[s.get("id"), s.get("category"), s.get("floor_level")]
                           for s in F.extras_of(m["framing"]["params"])],
            }
    win.go_to_page(0)
    settle()
    gl._last_floor, gl._last_sub = "Level 9", ""
    gl._add_door_pin((40.0, 40.0))
    gl._add_window_pin((60.0, 40.0))
    settle()
    placed = [[m.get("type"), m.get("category"), m.get("floor_level")]
              for m in (gl._measurements.get(0) or [])[-2:]]
    return {"values": vals, "pinFiling": files, "framed": framed, "placed": placed,
            "metaPinFiling": win.metadata.get("pin_filing")}


def make_two(out):
    """A job of two takeoffs, made with the desktop's own tools (synthetic:
    sheet labels X1.0-X4.0, no client, no job number)."""
    W2, H2, PPF = 800, 600, 10.0
    labs = ("X1.0", "X2.0", "X3.0", "X4.0")
    win.images = [Image.new("RGB", (W2, H2), (255, 255, 255)) for _ in labs]
    gl._images = list(win.images)
    gl._page_sizes = {i: (W2, H2) for i in range(len(labs))}
    win.metadata = {"page_labels": list(labs), "page_labels_custom": {},
                    "page_names": {}, "dpi": 150, "pixels_per_foot": PPF,
                    "project_name": "Two Takeoffs", "project_id": 4343}
    win._revisions = []
    win._vision_callouts = {}
    win._page_moves_waiting = []
    win._sheet_made = {}
    win._file_pages = None
    win._file_stamp = None
    gl._pixels_per_foot = PPF
    gl._zoom = 1.0
    gl._page_origin = lambda: (0.0, 0.0)
    gl.set_measurements({})
    gl.set_annotations({})
    gl.clear_undo_history()
    gl.clear_page_preview(update=False)
    gl._current_page = 0
    gl.set_active_takeoff_list("")
    gl._append_target = None
    gl.forget_armed_count()
    gl._pending_item_name = ""
    win.thumb_panel.populate(win.images, list(labs), {}, {})
    win._unsaved = False
    # name, notes, color, floor, category, sub, cost type, unit cost
    dlg = ["Item", "", (1, 0, 0), "", "", "", "material", 0.0]
    gl._show_item_dialog = lambda *a, **k: tuple(dlg)

    def on(page, rev=None):
        gl._current_page = page
        gl._preview_key = rev

    def rect(x, y, w=40, h=30):
        return [(x, y), (x + w, y), (x + w, y + h), (x, y + h)]

    def area(name, x, y, floor="Level 1", cat="Framing"):
        dlg[0], dlg[3], dlg[4] = name, floor, cat
        gl._finalize_area(rect(x, y))
        return gl._measurements[gl._current_page][-1]

    def run(item, page, x, y):
        gl._append_target = item
        on(page)
        gl._finalize_area(rect(x, y))
        gl._append_target = None

    def line(name, pts_ft, floor="Level 1", cat="Framing"):
        dlg[0], dlg[3], dlg[4] = name, floor, cat
        gl._finalize_polyline([(a * PPF, b * PPF) for a, b in pts_ft])
        return gl._measurements[gl._current_page][-1]

    def count(name, pts):
        for q in pts:
            gl._pending_item_name = name
            gl._add_count_point(list(q))
        gl._pending_item_name = ""
        gl.forget_armed_count()

    # ---- Main ----
    on(0)
    area("Slab", 10, 10, cat="Concrete")
    wall = area("Wall M", 60, 10)
    run(wall, 1, 10, 200)                       # a House run on X2.0
    on(0)
    count("Outlets", [(400, 50), (420, 50)])
    gl._add_window_pin([150.0, 300.0])
    gl._finalize_distance([(10.0, 500.0), (110.0, 500.0)])
    gl._add_measurement({"type": "textnote", "points": [[1, 1], [5, 5]],
                         "text": "check"})
    gl._add_measurement({"type": "page_ref", "points": [[400, 400]],
                         "ref_page": 1, "label": "X2.0"})
    on(1)
    line("Joists", [(0, 5), (20, 5)])
    count("Posts", [(500, 500), (520, 500)])    # House's Posts on X2.0
    fence = area("Fence", 600, 100)
    run(fence, 2, 600, 100)                     # its run on X3.0
    on(3)
    area("Porch", 10, 10, cat="Concrete")
    rail = area("Rail", 300, 300, cat="Railing")   # drawn in House: moved below
    gl.add_standalone({"name": "Nails", "qty": 2, "unit": "box"})
    # ---- Deck: named as the + names it (the form answered "Deck") ----
    win._ask_takeoff_name = lambda *a, **k: "Deck"
    deck = win.new_takeoff()
    assert deck and gl.active_takeoff_list() == deck, deck
    assert win.rename_takeoff("", "House")
    on(0)
    boards = area("Deck boards", 200, 200)
    run(boards, 1, 300, 300)
    run(boards, 2, 300, 300)
    on(0)
    count("Posts", [(300, 300), (320, 300)])    # Deck's Posts on X1.0
    gl._add_window_pin([600.0, 50.0])
    on(2)
    ledger = line("Ledger", [(0, 20), (30, 20)], floor="", cat="")
    gl.add_standalone({"name": "Screws", "qty": 3, "unit": "box"})
    stairs = gl.add_group_item({"name": "Stairs"})
    assert gl.set_item_group(ledger, stairs["group_item_id"]) is True
    on(3)
    beam = area("Beam", 500, 400)               # Deck's main shape on X4.0
    run(beam, 2, 500, 400)                      # ...its run on X3.0
    assert win.move_to_takeoff([rail], deck) == 1
    # ---- Rev B reissues X2.0 (nothing traced on it: the web takes off there) ----
    win._revisions = [{
        "id": "r2", "date": "08/01/2026", "description": "Rev B",
        "visible": True, "archived": False,
        "page_labels": ["X2.0"], "match": {"1": 0}, "extra": {},
        "images": [Image.new("RGB", (W2, H2), (250, 250, 250))]}]
    on(0)
    settle()
    assert gl.active_takeoff_list() == deck     # the job is left in Deck
    save(out)
    return {"deck": deck, "lists": win.metadata.get("takeoff_lists"),
            "active": win.metadata.get("takeoff_list_active"),
            "main": win.metadata.get("takeoff_main_label")}


# What opening a job SAYS it put right, recorded as it is said (the status
# line alone cannot be read for it: the library note replaces it on open).
HEARD = []


def listen_for_heals():
    """Record what each open-time check returns and every price sentence
    announced -- the words the user would be shown -- without changing any
    of them."""
    def rec(name, fn):
        def wrapped(*a, **k):
            r = fn(*a, **k)
            HEARD.append([name, r if isinstance(r, str) else repr(r)[:400]])
            return r
        return wrapped
    win._heal_takeoff_lists = rec("_heal_takeoff_lists", win._heal_takeoff_lists)
    win._heal_item_groups = rec("_heal_item_groups", win._heal_item_groups)
    _ann = win._announce_price

    def announce(text, *a, **k):
        if callable(text):
            # words worded when they are said: recorded then, as said
            fn = text

            def text():
                got = fn()
                HEARD.append(["_announce_price", str(got or "")])
                return got
        else:
            HEARD.append(["_announce_price", str(text)])
        return _ann(text, *a, **k)
    win._announce_price = announce


HEAL_WORDS = ("Recovered takeoff", "no record of", "apart from the rest",
              "the whole item is in", "carried a takeoff of", "re-added from",
              "more than one main shape", "which was deleted")


def item_rows():
    """Every item as [sheet, type, name, tag, child, the Group it is filed
    in] -- the tag and the Group exactly as the store holds them (None when
    the key is absent)."""
    labs = labels()
    meas = gl._measurements or {}

    def lab(pg):
        return labs[pg] if isinstance(pg, int) and 0 <= pg < len(labs) else (
            "standalone" if pg == V.STANDALONE_PAGE else "page %s" % pg)

    items = []
    for pg in sorted(meas, key=V.page_sort_key):
        for m in meas.get(pg) or []:
            items.append([lab(pg), m.get("type"),
                          m.get("name") or m.get("text") or m.get("label") or "",
                          m.get("takeoff_list"), bool(m.get("group_child")),
                          m.get("in_group")])
    return items


def delete_pages(path, labs):
    """The desktop's OWN Delete Page (_on_page_delete: the question answered
    Yes, its promotion, its re-add) of each sheet in turn, on the job at
    `path` -- what the web's Delete Sheet must leave."""
    ANSWER["default"] = V.QMessageBox.No          # opening must ask nothing
    load(path)
    opened = list(ASKED)
    ANSWER["default"] = V.QMessageBox.Yes
    for lb in labs:
        win._on_page_delete(at(lb))
        settle()
    out = summary()
    out["items"] = item_rows()
    out["openAsked"] = opened
    return out


def check_two():
    """What opening a job of two takeoffs did (read FIRST, before any other
    reader), and what the desktop finds in it."""
    unsaved = bool(win._unsaved)
    status = win.status_label.text()
    items = item_rows()
    md = win.metadata
    heard = list(HEARD)
    two = {"unsaved": unsaved, "status": status, "heard": heard,
           "healWords": sorted({w for w in HEAL_WORDS
                                for t in [status] + [h[1] for h in heard] if w in t}),
           "lists": md.get("takeoff_lists"), "active": md.get("takeoff_list_active"),
           "main": md.get("takeoff_main_label"),
           "registry": win.takeoff_lists(), "in": gl.active_takeoff_list(),
           "mainName": win.takeoff_list_label(""), "items": items}
    out = summary()
    # ...and nothing is left for the heal to put right: asked again, it says nothing
    two["healAgain"] = win._heal_takeoff_lists()
    out["two"] = two
    return out


# ── the floor rounds (desktop rounds 1-6): a job with every new key ─────

FLOOR_PPF = 10.37        # a CALIBRATED sheet: its label ('10.4 px/ft') is a shade off


def _framing_window_calculates():
    """The framing window opened by a door answers by pressing its own
    'Calculate materials' (a real click), as he does."""
    from PyQt5.QtTest import QTest
    from PyQt5.QtWidgets import QPushButton

    def run_(self):
        self.resize(1400, 900)
        self.show()
        for _ in range(4):
            app.processEvents()
        if self.isVisible():
            b = [x for x in self.findChildren(QPushButton)
                 if x.text() == "Calculate materials" and x.isVisible()]
            assert len(b) == 1, [x.text() for x in self.findChildren(QPushButton)]
            QTest.mouseClick(b[0], Qt.LeftButton)
            app.processEvents()
        self.hide()
        return self.result()
    V.FramingDialog.exec_ = run_


def make_floor(out):
    """Three framed floors with the floor rounds' keys, made by the desktop:
    'Floor R' drawn as THREE rooms (X1.0, X2.0, X2.0) with pieces and notes
    placed with and without a room, an extra on its rim ('Add extra...'),
    its blocking left out ('Do not include'), its nails and screws COUNTED
    (round 4: every new framed item); 'Floor A' framed and APPLIED (R8);
    'Floor S' framed on one sheet. On a calibrated sheet, so every shape's
    own ppf stamp matters."""
    import framing as F
    _framing_window_calculates()
    W2, H2 = 900, 700
    labs = ("X1.0", "X2.0")
    win.images = [Image.new("RGB", (W2, H2), (255, 255, 255)) for _ in labs]
    gl._images = list(win.images)
    gl._page_sizes = {i: (W2, H2) for i in range(len(labs))}
    win.metadata = {"page_labels": list(labs), "page_labels_custom": {},
                    "page_names": {}, "dpi": 150, "pixels_per_foot": FLOOR_PPF,
                    "project_name": "Floors", "project_id": 5151}
    win._revisions = []
    win._vision_callouts = {}
    win._page_moves_waiting = []
    win._sheet_made = {}
    win._file_pages = None
    win._file_stamp = None
    gl._pixels_per_foot = FLOOR_PPF
    gl._zoom = 1.0
    gl._page_origin = lambda: (0.0, 0.0)
    gl.set_measurements({})
    gl.set_annotations({})
    gl.clear_undo_history()
    gl.clear_page_preview(update=False)
    gl._current_page = 0
    gl._append_target = None
    win.thumb_panel.populate(win.images, list(labs), {}, {})
    st = win.settings
    st.set("framing_defaults", {})
    st.set("framing_answers_v", 280)
    win._unsaved = False
    dlg = ["Floor", "", (1, 0, 0), "Level 1", "Framing", "", "material", 0.0]
    gl._show_item_dialog = lambda *a, **k: tuple(dlg)

    def rect(x0, y0, w, d):
        p = FLOOR_PPF
        return [(x0, y0), (x0 + w * p, y0), (x0 + w * p, y0 + d * p), (x0, y0 + d * p)]

    def framed(name, page, pts):
        dlg[0] = name
        gl._current_page = page
        gl._pending_framing = "floor"
        gl._finalize_area(pts)
        return gl._measurements[page][-1]

    def add_room(m, page, pts):
        gl._current_page = page
        gl._append_target = m
        gl._finalize_area(pts)
        gl._append_target = None

    fr = framed("Floor R", 0, rect(100, 100, 24, 16))
    assert fr.get("framing"), "Floor R is framed"
    add_room(fr, 1, rect(100, 100, 16, 12))
    add_room(fr, 1, rect(400, 300, 12, 10))
    shapes = [s for _pg, s in gl._framing_shapes(fr)]
    assert len(shapes) == 3, len(shapes)
    shapes[1]["floor_room"] = "rroom002"
    P = dict(fr["framing"]["params"])
    P[F.FLOOR_EDITS_KEY] = list(P.get(F.FLOOR_EDITS_KEY) or []) + [
        {"id": "run1", "op": "add", "kind": "joist_run", "at_ft": [0.0, 5.0], "to_ft": [12.0, 5.0]},
        {"id": "run2", "op": "add", "kind": "joist_run", "at_ft": [0.0, 4.0], "to_ft": [10.0, 4.0],
         F.FLOOR_ROOM_KEY: "rroom002"}]
    P[F.PICTURE_NOTES_KEY] = [
        {"id": "n1", "kind": "text", "pts": [[4.0, 4.0]], "text": "check bearing"},
        {"id": "n2", "kind": "arrow", "pts": [[1.0, 1.0], [3.0, 2.0]], F.FLOOR_ROOM_KEY: "rroom002"}]
    fr["framing"] = dict(fr["framing"], params=P)
    gl.recompute_framing(fr)
    lines = fr.get("associated_items") or []
    rim = next(ai for ai in lines if ai.get("framing_gen") and "rim" in str(ai.get("purpose")).lower())
    blk = next((ai for ai in lines if ai.get("framing_gen")
                and str(ai.get("purpose", "")).lower().startswith("blocking")), None)
    fr["framing_line_adds"] = {F.line_role(rim): {"n": 2, "mode": "units"}}
    if blk is not None:
        fr["framing_excluded"] = [F.line_role(blk)]
    gl.recompute_framing(fr)

    fa = framed("Floor A", 0, rect(500, 100, 20, 14))
    assert gl.apply_framing(fa, push=False), "Floor A applied"
    framed("Floor S", 1, rect(500, 400, 14, 12))
    gl._current_page = 0
    settle()
    save(out)
    return {"made": True}


def floor_rows():
    """Every item, whole, with where it is: the store as the desktop holds it."""
    labs = labels()
    meas = gl._measurements or {}
    out = []
    for pg in sorted(meas, key=V.page_sort_key):
        for m in meas.get(pg) or []:
            out.append([labs[pg] if isinstance(pg, int) and 0 <= pg < len(labs) else str(pg),
                        json.loads(json.dumps(m, default=str))])
    return out


def floor_reads():
    """What the desktop's own readers make of each framed item."""
    import framing as F
    out = {}
    for _lab, m in floor_rows():
        if m.get("group_child") or not m.get("framing"):
            continue
        live = next(x for pg in gl._measurements for x in gl._measurements[pg]
                    if x.get("name") == m.get("name") and not x.get("group_child"))
        marks = [ai.get(F.APPLIED_KEY) for ai in live.get("associated_items") or []
                 if F.APPLIED_KEY in ai]
        out[m["name"]] = {
            "adds": sorted(F.line_adds_of(live)),
            "excluded": F.roles_of(live.get("framing_excluded")),
            "applied": F.is_applied(live),
            "changes": list(F.applied_changes(live)) if F.is_applied(live) else None,
            "marksInt": all(type(v) is int for v in marks), "marks": len(marks),
            "counted": sum(1 for ai in live.get("associated_items") or [] if F.is_counted_line(ai)),
            "shapePpf": [s.get("ppf") for _pg, s in gl._framing_shapes(live)],
            "framingPpf": [gl._framing_ppf(pg, s) for pg, s in gl._framing_shapes(live)],
        }
    return out


def check_floor():
    """What opening a floor job did (FIRST), then the store and the readers."""
    unsaved = bool(win._unsaved)
    heard = list(HEARD)
    return {"unsaved": unsaved, "heard": heard, "rows": floor_rows(), "reads": floor_reads()}


def edit_floor(path, edits_path, out):
    """The web's edits, done by the DESKTOP's own doors on the same file:
    the Materials manager (its real dialog), then Delete on the canvas.

    A line edit carries either `form` -- the line form stands in, answering
    what the web's form closed with -- or `typed` -- the desktop's REAL line
    form (AssociatedItemDialog), filled from the line as it opens, with only
    what he typed set on it ({box_price} in the cost box, {qty}) and its own
    get_result() read, so the price it stores is the desktop's own
    _unit_cost_out, not an answer this app worked out."""
    with open(edits_path, "r", encoding="utf-8") as fh:
        edits = json.load(fh)
    ANSWER["default"] = V.QMessageBox.No
    load(path)
    ANSWER["default"] = V.QMessageBox.Yes
    import framing as F
    FORM = {}

    class _Form:
        def __init__(self, *a, **k):
            pass

        def exec_(self):
            return V.QDialog.Accepted

        def get_result(self):
            return dict(FORM["r"])

    _Real = V.AssociatedItemDialog

    class _Typed(_Real):
        def exec_(self):
            t = FORM["typed"]
            if "box_price" in t:
                self._cost_spin.setValue(float(t["box_price"]))
            if "qty" in t:
                self._qty.setValue(float(t["qty"]))
            return V.QDialog.Accepted

    def master(name):
        return next(x for pg in gl._measurements for x in gl._measurements[pg]
                    if x.get("name") == name and not x.get("group_child"))
    for batch in edits:
        if batch["op"] == "materials":
            m = master(batch["item"])
            d = V.AssociatedItemsManagerDialog(m)
            for e in batch["lines"]:
                idx = next(i for i, ai in enumerate(d._items) if F.line_key(ai) == e["key"]
                           or (e.get("mark") is not None and ai.get(F.APPLIED_KEY) == e["mark"]))
                if e["do"] == "edit":
                    if "typed" in e:
                        V.AssociatedItemDialog = _Typed
                        FORM["typed"] = e["typed"]
                    else:
                        V.AssociatedItemDialog = _Form
                        FORM["r"] = e["form"]
                    d._edit_item(idx)
                else:
                    d._delete_item(idx)
            d.accept()
        elif batch["op"] == "delete-shape":
            m = master(batch["item"])
            pg = at(batch["sheet"])
            gl._current_page = pg
            gl._sel_meas = m
            gl.delete_selected_measurement()
        settle()
    save(out)
    return {"edited": True}


def make_parts(out):
    """Floors whose ONE hanger line serves the crawl hatch and the tail
    joists at the typed opening (desktop round 9: the line carries
    framing_parts, the hangers of each purpose). Each is drawn as TWO rooms
    (X1.0 and X2.0) with the hatch and one typed opening:

      'Floor H', 'Floor Q'  nothing decided: one line for both
      'Floor T'             the tails left out alone ('Do not include' of
                            the tails' own row): the hatch's line alone
      'Floor X'             an extra on the tails alone: two lines
      'Floor E'             the combined row left out: both purposes stored
    """
    import framing as F
    _framing_window_calculates()
    W2, H2 = 900, 700
    labs = ("X1.0", "X2.0")
    win.images = [Image.new("RGB", (W2, H2), (255, 255, 255)) for _ in labs]
    gl._images = list(win.images)
    gl._page_sizes = {i: (W2, H2) for i in range(len(labs))}
    win.metadata = {"page_labels": list(labs), "page_labels_custom": {},
                    "page_names": {}, "dpi": 150, "pixels_per_foot": FLOOR_PPF,
                    "project_name": "Parts", "project_id": 5252}
    win._revisions = []
    win._vision_callouts = {}
    win._page_moves_waiting = []
    win._sheet_made = {}
    win._file_pages = None
    win._file_stamp = None
    gl._pixels_per_foot = FLOOR_PPF
    gl._zoom = 1.0
    gl._page_origin = lambda: (0.0, 0.0)
    gl.set_measurements({})
    gl.set_annotations({})
    gl.clear_undo_history()
    gl.clear_page_preview(update=False)
    gl._current_page = 0
    gl._append_target = None
    win.thumb_panel.populate(win.images, list(labs), {}, {})
    st = win.settings
    st.set("framing_defaults", {})
    st.set("framing_answers_v", 280)
    win._unsaved = False
    dlg = ["Floor", "", (1, 0, 0), "Level 1", "Framing", "", "material", 0.0]
    gl._show_item_dialog = lambda *a, **k: tuple(dlg)

    def rect(x0, y0, w, d):
        p = FLOOR_PPF
        return [(x0, y0), (x0 + w * p, y0), (x0 + w * p, y0 + d * p), (x0, y0 + d * p)]

    roles = {}
    made = {}
    for n, (name, x0) in enumerate((("Floor H", 20), ("Floor Q", 240), ("Floor T", 460),
                                     ("Floor X", 20), ("Floor E", 240))):
        y0 = 20 if n < 3 else 400
        dlg[0] = name
        gl._current_page = 0
        gl._pending_framing = "floor"
        gl._finalize_area(rect(x0, y0, 20, 14))
        m = gl._measurements[0][-1]
        assert m.get("framing"), name
        gl._current_page = 1
        gl._append_target = m
        gl._finalize_area(rect(x0, y0, 20, 14))
        gl._append_target = None
        P = dict(m["framing"]["params"])
        P.update({"opening_count": 1, "opening_w_across_ft": 4, "opening_l_along_ft": 6,
                  "access_hatch": "22x30 framed"})
        m["framing"] = dict(m["framing"], params=P)
        gl.recompute_framing(m)
        both = [ai for ai in m.get("associated_items") or [] if ai.get("framing_parts")]
        assert len(both) == 1, (name, [ai.get("purpose") for ai in m["associated_items"]])
        roles = F.line_part_roles(both[0])
        assert len(roles) == 2, roles
        made[name] = m
    tails = next(r for r in roles if "tail" in r)
    made["Floor T"]["framing_excluded"] = [tails]
    made["Floor X"]["framing_line_adds"] = {tails: {"n": 2, "mode": "units"}}
    made["Floor E"]["framing_excluded"] = list(roles)
    for name in ("Floor T", "Floor X", "Floor E"):
        gl.recompute_framing(made[name])
    gl._current_page = 0
    settle()
    save(out)
    return {"made": True, "roles": roles}


def make_r10(out):
    """Floors with what the desktop's round 10 and 3.09 write (desktop
    3.09, published 2026-12-01), made by its own engine and saved:

      'Floor O'  three openings he placed, the count of openings typed to 2,
                 one marked 'Buy it' (buy_at): one drawn red, NOT BOUGHT
      'Floor B'  started blank (the outline only), a joist run, 2x6
                 strongbacks: bought only across the joists that are bought
      'Floor G'  a girder the program placed that he took over on its form
                 (the beam record's 'taken')
      'Floor H'  two rooms with the crawl hatch, the first too small for it
                 (the hatch is bought with the room it fits in)

    Every one counts its nails and screws (a new framed item); Floor O's
    16d line is given a box price on the desktop's own Edit form path, and
    Floor B's counted line one whose price per nail has more places than
    the form shows ($55 a box), so an untouched OK has a price to keep."""
    import framing as F
    _framing_window_calculates()
    W2, H2 = 900, 700
    labs = ("X1.0", "X2.0")
    win.images = [Image.new("RGB", (W2, H2), (255, 255, 255)) for _ in labs]
    gl._images = list(win.images)
    gl._page_sizes = {i: (W2, H2) for i in range(len(labs))}
    win.metadata = {"page_labels": list(labs), "page_labels_custom": {},
                    "page_names": {}, "dpi": 150, "pixels_per_foot": FLOOR_PPF,
                    "project_name": "Round ten", "project_id": 5353}
    win._revisions = []
    win._vision_callouts = {}
    win._page_moves_waiting = []
    win._sheet_made = {}
    win._file_pages = None
    win._file_stamp = None
    gl._pixels_per_foot = FLOOR_PPF
    gl._zoom = 1.0
    gl._page_origin = lambda: (0.0, 0.0)
    gl.set_measurements({})
    gl.set_annotations({})
    gl.clear_undo_history()
    gl.clear_page_preview(update=False)
    gl._current_page = 0
    gl._append_target = None
    win.thumb_panel.populate(win.images, list(labs), {}, {})
    st = win.settings
    st.set("framing_defaults", {})
    st.set("framing_answers_v", 280)
    win._unsaved = False
    dlg = ["Floor", "", (1, 0, 0), "Level 1", "Framing", "", "material", 0.0]
    gl._show_item_dialog = lambda *a, **k: tuple(dlg)

    def rect(x0, y0, w, d):
        p_ = FLOOR_PPF
        return [(x0, y0), (x0 + w * p_, y0), (x0 + w * p_, y0 + d * p_), (x0, y0 + d * p_)]

    def framed(name, page, pts, params, more_rooms=()):
        dlg[0] = name
        gl._current_page = page
        gl._pending_framing = "floor"
        gl._finalize_area(pts)
        m = gl._measurements[page][-1]
        assert m.get("framing"), name
        for pg, pts2 in more_rooms:
            gl._current_page = pg
            gl._append_target = m
            gl._finalize_area(pts2)
            gl._append_target = None
        P = dict(m["framing"]["params"])
        P.update(params)
        m["framing"] = dict(m["framing"], params=P)
        gl.recompute_framing(m)
        return m

    fo = framed("Floor O", 0, rect(20, 20, 24, 16), {
        "opening_count": 2, "opening_w_across_ft": 4, "opening_l_along_ft": 6,
        F.FLOOR_EDITS_KEY: [
            {"id": "o1", "op": "add", "kind": "opening", "at_ft": [6.0, 7.0], "answered": True},
            {"id": "o2", "op": "add", "kind": "opening", "at_ft": [16.0, 7.0], "answered": True},
            {"id": "o3", "op": "add", "kind": "opening", "at_ft": [11.0, 3.0], "answered": True,
             F.FLOOR_OPEN_BUY_KEY: 1}]})
    framed("Floor B", 1, rect(20, 20, 32, 24), {
        F.FLOOR_BLANK_KEY: "r4", "strongbacks": "2x6",
        F.FLOOR_EDITS_KEY: [{"id": "r", "op": "add", "kind": "joist_run",
                             "at_ft": [0.0, 9.0], "to_ft": [32.0, 9.0]}]})
    framed("Floor G", 0, rect(300, 20, 24, 20), {
        F.FLOOR_EDITS_KEY: [{"id": "g1", "op": "add", "kind": "beam", "at_ft": [0.0, 10.0],
                             "to_ft": [24.0, 10.0], F.FLOOR_GIRDER_TAKEN: True, "tag": "G1"}]})
    framed("Floor H", 0, rect(20, 300, 3, 2),
           {"access_hatch": "22x30 framed"},
           more_rooms=[(1, rect(400, 20, 20, 14))])
    # a box price on Floor O's counted 16d line, as the Edit form keeps it
    # (the price of one box / the box size)
    nail = next(ai for ai in fo.get("associated_items") or [] if F.is_counted_line(ai))
    nail["unit_cost"] = 45.0 / float(nail["box_of"])
    fb = next(x for x in gl._measurements[1] if x.get("name") == "Floor B")
    nb = next(ai for ai in fb.get("associated_items") or [] if F.is_counted_line(ai))
    nb["unit_cost"] = 55.0 / float(nb["box_of"])
    gl._current_page = 0
    settle()
    save(out)
    return {"made": True}


YARD16 = "16D YARD SKU 4471"


def make_310(out):
    """Floors whose nail lines desktop 3.10 pools by the NAIL (framing
    pool_boxes, his answers 2026-12-01 and 2026-12-03), made by its own
    engine and saved:

      'Floor A' (X1.0) and 'Floor B' (X2.0) count their nails. The 16d gun
          nail is renamed to the yard's SKU on Floor A, at $45 a box on both
          (one nail, two names, one price: one set of boxes); the 8d is
          renamed on Floor B and priced $50 / $60 (two prices: apart); the
          16d HDG common is renamed and made Labor on Floor B, Material on
          Floor A, at $90 (apart). A labor line and a material line of his
          own ride along.
      'Floor C' (X2.0): he typed 6,000 over its 16d count, then unticked
          'Count nails and screws': its box line comes back with 3 boxes
          typed and remembers his count (box_qty_from_count)."""
    import framing as F
    _framing_window_calculates()
    W2, H2 = 900, 700
    labs = ("X1.0", "X2.0")
    win.images = [Image.new("RGB", (W2, H2), (255, 255, 255)) for _ in labs]
    gl._images = list(win.images)
    gl._page_sizes = {i: (W2, H2) for i in range(len(labs))}
    win.metadata = {"page_labels": list(labs), "page_labels_custom": {},
                    "page_names": {}, "dpi": 150, "pixels_per_foot": FLOOR_PPF,
                    "project_name": "Nail names", "project_id": 3100}
    win._revisions = []
    win._vision_callouts = {}
    win._page_moves_waiting = []
    win._sheet_made = {}
    win._file_pages = None
    win._file_stamp = None
    gl._pixels_per_foot = FLOOR_PPF
    gl._zoom = 1.0
    gl._page_origin = lambda: (0.0, 0.0)
    gl.set_measurements({})
    gl.set_annotations({})
    gl.clear_undo_history()
    gl.clear_page_preview(update=False)
    gl._current_page = 0
    gl._append_target = None
    win.thumb_panel.populate(win.images, list(labs), {}, {})
    st = win.settings
    st.set("framing_defaults", {})
    st.set("framing_answers_v", 280)
    win._unsaved = False
    dlg = ["Floor", "", (1, 0, 0), "Level 1", "Framing", "", "material", 0.0]
    gl._show_item_dialog = lambda *a, **k: tuple(dlg)

    def rect(x0, y0, w, d):
        p_ = FLOOR_PPF
        return [(x0, y0), (x0 + w * p_, y0), (x0 + w * p_, y0 + d * p_), (x0, y0 + d * p_)]

    def framed(name, page, pts, floor):
        dlg[0] = name
        dlg[3] = floor
        gl._current_page = page
        gl._pending_framing = "floor"
        gl._finalize_area(pts)
        m = gl._measurements[page][-1]
        assert m.get("framing"), name
        assert m["framing"]["params"].get(F.NAIL_COUNT_KEY), name + " counts no nails"
        return m

    def nail(m, code):
        return next(ai for ai in m.get("associated_items") or []
                    if F.is_counted_line(ai) and F.nail_identity(ai) == code)

    def price(ai, box):
        ai["unit_cost"] = box / float(ai["box_of"])

    fa = framed("Floor A", 0, rect(20, 20, 24, 16), "Level 1")
    fb = framed("Floor B", 1, rect(20, 20, 32, 24), "Level 2")
    fc = framed("Floor C", 1, rect(400, 300, 20, 14), "Level 2")
    a16, b16 = nail(fa, "code:GN16D"), nail(fb, "code:GN16D")
    a16["name"] = YARD16
    price(a16, 45.0)
    price(b16, 45.0)
    a8, b8 = nail(fa, "code:GN8D"), nail(fb, "code:GN8D")
    price(a8, 50.0)
    b8["name"] = "8D YARD"
    price(b8, 60.0)
    ah, bh = nail(fa, "code:S16DG"), nail(fb, "code:S16DG")
    price(ah, 90.0)
    bh["name"] = "16D HDG YARD"
    bh["cost_type"] = "labor"
    price(bh, 90.0)
    fa["associated_items"].append({"name": "Framing labor", "qty": 1.25, "qty_mode": "per_unit",
                                   "unit": "sq ft", "unit_cost": 1.5, "cost_type": "labor"})
    fb["associated_items"].append({"name": "Glue", "qty": 3, "qty_mode": "total",
                                   "unit": "each", "unit_cost": 6.5, "cost_type": "material"})
    # Floor C: 6,000 typed over its 16d count, then Count unticked
    c16 = nail(fc, "code:GN16D")
    c16["qty_override"] = 6000.0
    c16["qty"] = 6000.0
    P = dict(fc["framing"]["params"])
    P.pop(F.NAIL_COUNT_KEY, None)
    fc["framing"] = dict(fc["framing"], params=P)
    gl.recompute_framing(fc)
    recs = [F.box_qty_from_count_rec(ai) for ai in fc.get("associated_items") or []]
    assert any(r is not None for r in recs), "no box line remembers his count"
    gl._current_page = 0
    settle()
    save(out)
    return {"made": True}


def check_310():
    """check-floor, and what the desktop 3.10 reads of the job's nails: the
    metadata stamp and fingerprint, the pooling note it would say, the
    counted lines (_job_lines) and their boxes (_job_box_money with the
    job's plan), each box line's remembered count, and the estimate."""
    import framing as F
    out = check_floor()
    md = win.metadata or {}
    out["stamp"] = md.get(win.NAIL_POOL_STAMP)
    out["seen"] = md.get(win.NAIL_POOL_SEEN)
    changes = win._nail_pool_changes()
    out["poolWords"] = win._nail_pool_change_words(changes)
    out["poolPrint"] = win._nail_pool_fingerprint(changes)
    lines = V._job_lines(gl._measurements or {}, win.counted_filter())
    entries = [x[0] for x in lines]
    out["entries"] = [list(e) for e in entries]
    plan = V._job_pool_plan(entries)
    out["pool"] = [{"name": r["name"], "names": list(r["names"]), "ctype": r["ctype"],
                    "boxes": r["boxes"], "money": round(r["money"], 6), "why": r.get("why"),
                    "lines": r["lines"]}
                   for r in V._job_box_money(entries, plan=plan)]
    out["fromCount"] = {m["name"]: [[ai.get("name"), F.box_qty_from_count_rec(ai)]
                                    for ai in m.get("associated_items") or []
                                    if F.QTY_FROM_COUNT_KEY in ai]
                        for _l, m in floor_rows() if m.get("framing") and not m.get("group_child")}
    out["estimate"] = summary()["estimate"]
    return out


def check_parts():
    """check-floor, and what the job's report and the open's re-listing say."""
    out = check_floor()
    out["estimate"] = summary()["estimate"]
    out["relisted"] = list(getattr(win, "_resync_relisted", None) or [])
    # each engine line's identity as framing.py reads it
    import framing as F
    out["ids"] = {m["name"]: [[F.line_key(ai), F.line_role(ai)] for ai in m.get("associated_items") or []
                              if ai.get("framing_gen")]
                  for _l, m in floor_rows() if m.get("framing") and not m.get("group_child")}
    return out


def decide_parts(plan_path):
    """His framing-window decisions on an open job, one per floor, through
    the desktop's own path (framing_preview_for for the window's rows, then
    _framing_line_choice + _take_framing_line_choice + recompute_framing, as
    Calculate takes them). plan: [{item, set: {excluded|suppressed|adds}}].
    Reports each floor's hanger lines as opened, the window's hanger rows
    and the hanger lines after."""
    import framing as F
    with open(plan_path, "r", encoding="utf-8") as fh:
        plan = json.load(fh)

    def master(name):
        return next(x for pg in gl._measurements for x in gl._measurements[pg] or []
                    if x.get("name") == name and not x.get("group_child"))

    def hang(m):
        return [[ai.get("purpose"), ai.get("qty"), ai.get("qty_override"),
                 ai.get("framing_parts"), F.line_key(ai)]
                for ai in m.get("associated_items") or [] if "LUS210 hanger" in str(ai.get("name"))]

    out = {"open": {}, "window": {}, "after": {}, "excluded": {}}
    for step in plan:
        m = master(step["item"])
        out["open"][step["item"]] = hang(m)
        dec = {"excluded": F.roles_of(m.get("framing_excluded")),
               "suppressed": list(m.get("framing_suppressed") or []),
               "adds": F.line_adds_of(m)}
        dec.update(step["set"])
        fr = m["framing"]
        _lines, _err, info = gl.framing_preview_for(m, fr["assembly"], fr["params"], decisions=dec)
        out["window"][step["item"]] = [[r.get("purpose"), r.get("qty"), r.get("_out"), r.get("qty_override")]
                                       for r in info["rows"] if "LUS210 hanger" in str(r.get("name"))]
        gl._push_undo()
        gl._framing_line_choice = (id(m), dec)
        gl._take_framing_line_choice(m)
        gl.recompute_framing(m)
        settle()
        out["after"][step["item"]] = hang(m)
        out["excluded"][step["item"]] = list(m.get("framing_excluded") or [])
    return out


def shape_ppfs():
    """[sheet, name, the scale the desktop reads the shape at] for every
    scaled shape: its own stamp, else what _restamp_scaled_shapes recovered
    from its points and value at load (_framing_ppf)."""
    labs = labels()
    out = []
    for pg in sorted(gl._measurements or {}, key=V.page_sort_key):
        for m in gl._measurements[pg] or []:
            if m.get("type") in gl._SCALED_SHAPE_TYPES:
                out.append([labs[pg] if isinstance(pg, int) and 0 <= pg < len(labs) else str(pg),
                            m.get("name"), round(gl._framing_ppf(pg, m), 6)])
    return out


def remeasure_all():
    """Every scaled shape re-measured through the desktop's own vertex-grab
    path (_recalc_measurement): how many of their stored numbers moved, and
    by how much in all. A file whose stamps agree with its values moves
    none."""
    keys = ("value", "perimeter", "flat_area", "total_ft", "own_value",
            "own_perimeter", "own_flat", "own_total_ft")
    shapes = [m for pg in gl._measurements for m in gl._measurements[pg] or []
              if m.get("type") in gl._SCALED_SHAPE_TYPES]
    before = [{k: m.get(k) for k in keys} for m in shapes]
    for m in shapes:
        gl._recalc_measurement(m)
    moved, units, which = 0, 0.0, []
    for m, b in zip(shapes, before):
        d = sum(abs(float(m.get(k) or 0) - float(b[k] or 0)) for k in keys
                if isinstance(b[k], (int, float)) or isinstance(m.get(k), (int, float)))
        if d > 1e-6:
            moved += 1
            units += d
            which.append([m.get("name"), m.get("type"), b["value"], m.get("value")])
    return {"shapes": len(shapes), "moved": moved, "units": round(units, 6), "which": which}


def main():
    cmd, path = sys.argv[1], sys.argv[2]
    if cmd == "make":
        out = make(path)
    elif cmd == "check":
        ANSWER["default"] = V.QMessageBox.No      # opening must ask nothing
        load(path)
        out = summary()
        # ...and arriving on each sheet with a saved overlay puts it up, in
        # its own look (_restore_overlay_for_page): what the record says is
        # what he sees, not only what the file holds.
        up = {}
        for lab in sorted(out["overlays"]):
            win.go_to_page(at(lab))
            settle()
            up[lab] = [gl._overlay_page is not None, gl._overlay_is_picture(),
                       gl._overlay_mode, bool(gl._overlay_invert),
                       gl._overlay_cutoff]
        out["overlayUp"] = up
    elif cmd == "make-two":
        out = make_two(path)
    elif cmd == "check-two":
        ANSWER["default"] = V.QMessageBox.No      # opening must ask nothing
        listen_for_heals()
        load(path)
        out = check_two()
    elif cmd == "delete-pages":
        out = delete_pages(path, sys.argv[3:])
    elif cmd == "classes":
        ANSWER["default"] = V.QMessageBox.No      # opening must ask nothing
        load(path)
        out = summary()
        out["classes"] = classes()
    elif cmd == "make-floor":
        out = make_floor(path)
    elif cmd == "check-floor":
        ANSWER["default"] = V.QMessageBox.No      # opening must ask nothing
        listen_for_heals()
        load(path)
        out = check_floor()
    elif cmd == "make-parts":
        out = make_parts(path)
    elif cmd == "check-parts":
        ANSWER["default"] = V.QMessageBox.No      # opening must ask nothing
        listen_for_heals()
        load(path)
        out = check_parts()
    elif cmd == "make-r10":
        out = make_r10(path)
    elif cmd == "make-310":
        out = make_310(path)
    elif cmd == "check-310":
        ANSWER["default"] = V.QMessageBox.No      # opening must ask nothing
        listen_for_heals()
        load(path)
        out = check_310()
    elif cmd == "check-keep-scale":
        ANSWER["default"] = V.QMessageBox.No      # opening must ask nothing
        listen_for_heals()
        load(path)
        out = check_floor()
        out["ppfs"] = shape_ppfs()
        out["remeasure"] = remeasure_all()
    elif cmd == "edit-floor":
        out = edit_floor(path, sys.argv[3], sys.argv[4])
    elif cmd == "decide-parts":
        ANSWER["default"] = V.QMessageBox.No      # opening must ask nothing
        listen_for_heals()
        load(path)
        out = decide_parts(sys.argv[3])
    elif cmd == "delete-rev":
        load(path)
        rev = rev_by_name(sys.argv[3])
        before = labels()
        ASKED[:] = []
        done = win._rev_delete(rev)
        settle()
        out = summary()
        out["deleted"] = bool(done)
        out["before"] = before
    else:
        raise SystemExit("unknown command %s" % cmd)
    out["asked"] = ASKED
    out["status"] = win.status_label.text()
    print("JSON: " + json.dumps(out))
    sys.stdout.flush()
    os._exit(0)


main()
