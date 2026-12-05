"""Build index.html (the shoot-day page) from page.src.html + the film's smash.json / smash-timing.json."""
import json
from pathlib import Path
here = Path(__file__).resolve().parent
film = here.parents[1] / "film/src/data"
s = json.loads((film / "smash.json").read_text(encoding="utf-8"))
t = json.loads((film / "smash-timing.json").read_text(encoding="utf-8"))
beats = [{k: b[k] for k in ("id", "name", "shot", "where", "camera", "action", "super")} | {"start": tb["start"], "end": tb["end"], "lines": [{"who": l["who"], "text": l["text"]} for l in b["lines"]]} for b, tb in zip(s["beats"], t["beats"])]
data = json.dumps({"seconds": t["seconds"], "beats": beats}, ensure_ascii=False).replace("</", "<\\/")
(here / "index.html").write_text((here / "page.src.html").read_text(encoding="utf-8").replace("__DATA__", data), encoding="utf-8")
print("index.html", len(data), "bytes of data")
