"""Ground truth for the ORDER of the Items list's Floor and Group boxes, from
the desktop app itself (3.11).

TakeoffItemsPanel.refresh() gathers the floors and groups of what the list
may show and sorts them before _repopulate_tree_filters fills the two boxes:

    floors_all.sort(key=lambda s: (s == "", s))
    cats_all.sort(key=lambda s: (s == "", s))

-- the blank one last, the rest as Python compares text: by code point, so
'Main' comes before 'basement' and a floor that begins with an invisible
U+FEFF comes after 'L2'. The web's boxes (js/ui/items-panel.js refresh) are
held to THESE two statements, lifted out of pdf_fast_viewer.py BY TEXT
(through `ast`, so each is exactly its own source), never to a transcription.

THE LIFTED STATEMENTS MUST BE A CLOSURE, checked before anything runs: every
name they read is floors_all, cats_all or a name the lambda binds itself, and
they run with no builtins at all.

Usage: python -B items-filter-order-python-truth.py <pdf_fast_viewer.py> <json>
  <json> = {"floors": [...], "cats": [...]} (ASCII, \\u escapes)
Prints {"floors": [...], "cats": [...], "lifted": [source, source]}.
"""
import ast
import json
import sys


def lift(src_path):
    with open(src_path, encoding="utf-8") as fh:
        src = fh.read()
    tree = ast.parse(src)
    panels = [n for n in tree.body if isinstance(n, ast.ClassDef) and n.name == "TakeoffItemsPanel"]
    if len(panels) != 1:
        raise SystemExit(f"TakeoffItemsPanel: found {len(panels)} classes")
    refresh = [n for n in panels[0].body if isinstance(n, ast.FunctionDef) and n.name == "refresh"]
    if len(refresh) != 1:
        raise SystemExit(f"TakeoffItemsPanel.refresh: found {len(refresh)}")
    found = {}
    for node in ast.walk(refresh[0]):
        if not (isinstance(node, ast.Expr) and isinstance(node.value, ast.Call)):
            continue
        f = node.value.func
        if (isinstance(f, ast.Attribute) and f.attr == "sort" and isinstance(f.value, ast.Name)
                and f.value.id in ("floors_all", "cats_all")):
            if f.value.id in found:
                raise SystemExit(f"{f.value.id}.sort(...) is in refresh() twice")
            found[f.value.id] = node
    if set(found) != {"floors_all", "cats_all"}:
        raise SystemExit(f"refresh() sorts {sorted(found)}, not floors_all and cats_all")
    # the closure: every name read is one of the two lists or bound by the
    # statement's own lambda
    for name, node in found.items():
        bound = set()
        for sub in ast.walk(node):
            if isinstance(sub, ast.Lambda):
                bound |= {a.arg for a in sub.args.args}
        for sub in ast.walk(node):
            if isinstance(sub, ast.Name) and isinstance(sub.ctx, ast.Load):
                if sub.id not in ("floors_all", "cats_all") and sub.id not in bound:
                    raise SystemExit(f"{name}.sort(...) reads {sub.id!r}: not a closure")
    return [(n, ast.get_source_segment(src, found[n])) for n in ("floors_all", "cats_all")]


def main():
    if len(sys.argv) != 3:
        raise SystemExit(__doc__)
    lifted = lift(sys.argv[1])
    data = json.loads(sys.argv[2])
    env = {"__builtins__": {}, "floors_all": list(data["floors"]), "cats_all": list(data["cats"])}
    for _name, text in lifted:
        exec(compile(text, "<desktop TakeoffItemsPanel.refresh>", "exec"), env)
    print(json.dumps({"floors": env["floors_all"], "cats": env["cats_all"],
                      "lifted": [t for _n, t in lifted]}))


if __name__ == "__main__":
    main()
