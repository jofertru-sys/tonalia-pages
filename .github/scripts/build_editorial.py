#!/usr/bin/env python3
"""Render public static HTML from Obsidian. No network or deployment."""
from pathlib import Path
import argparse,json,re
p=argparse.ArgumentParser()
p.add_argument("note",type=Path)
p.add_argument("--check",action="store_true")
a=p.parse_args()
root=Path(__file__).resolve().parents[2]
segment=a.note.read_text().split("<!-- EDITORIAL_START -->",1)[1].split("<!-- EDITORIAL_END -->",1)[0]
values={}
for line in segment.splitlines():
    if line.startswith("- txt."):
        key,raw=line[2:].split(": ",1)
        if key in values:raise SystemExit("Duplicate ID: "+key)
        val=json.loads(raw)
        if not isinstance(val,str) or "<" in val or ">" in val:raise SystemExit("Only text is permitted: "+key)
        values[key]=val
outputs={}
for path in sorted((root/".github/editorial-templates").rglob("*.html")):
    dest=root/path.relative_to(root/".github/editorial-templates")
    def interp(m):
        val=values[m[2]]
        # Escape the surrounding attribute's delimiter only; preserve source HTML entities.
        if m[1]=="A":
            delim=template[m.start()-1]
            val=val.replace(delim,'&quot;' if delim=='"' else '&#x27;')
        return val
    template=path.read_text()
    outputs[dest]=re.sub(r"\{\{([TA]):([^}]+)\}\}",interp,template)
changed=[p for p,v in outputs.items() if not p.exists() or p.read_text()!=v]
if a.check:
    print(f"{len(outputs)} generated pages/components; {len(changed)} different")
    if changed:
        print("\n".join(str(p.relative_to(root)) for p in changed));raise SystemExit(1)
else:
    for p,v in outputs.items():
        if p in changed:p.write_text(v)
    print(f"{len(outputs)} generated pages/components; {len(changed)} updated. No publication performed.")
