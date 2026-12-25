"""Construit src/data/content.json à partir de l'export Framer (framer-export/)."""
import json, os, re
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
EX = os.path.join(ROOT, "framer-export")
load = lambda p: json.load(open(os.path.join(EX, p)))

def fix(v):
    if isinstance(v, str):
        m = re.match(r"data:framer/asset-reference,([A-Za-z0-9_-]+)\.\w+", v)
        return "/images/" + m.group(1) + ".webp" if m else v
    if isinstance(v, list):
        return [fix(x) for x in v]
    if isinstance(v, dict):
        if "href" in v and "collectionItem" in v and isinstance(v["collectionItem"], str):
            return "/gites/" + v["collectionItem"]
        return {k: fix(x) for k, x in v.items()}
    return v

def controls(node):
    return {k[len("$control__"):]: fix(v) for k, v in node.items() if k.startswith("$control__")}

def find(node, nid):
    if node.get("id") == nid:
        return node
    for c in node.get("children", []) or []:
        r = find(c, nid)
        if r:
            return r

home = load("tree/home-desktop.json")
gite = load("tree/gite-desktop.json")
tpl = load("tree/template-desktop.json")

def text_of(blocks):
    out = []
    for b in blocks:
        if b.get("type") == "TextBlock":
            out.append("".join(r.get("text", "") for r in b.get("children", [])))
        elif b.get("children"):
            out.extend(text_of(b["children"]))
    return out

V = {"name": "sXSwrHXFx", "slug": "N5u2YMw_R", "tagline": "nSIRi8hAM", "image": "aiAyr_MX5", "gallery": "YclRukiOt",
     "guests": "xxwVECht6", "bedrooms": "hM6mB9fDp", "bathrooms": "VWC3sblmZ", "surface": "rfc9pN3EG",
     "description": "UF4acLxpg", "equipments": "W9AqaEJT1", "video": "HwDJLCv50", "booking": "JNPOBVdx3", "order": "LRFXwD3jz"}
gites = []
for it in load("cms/gites.json")["children"]:
    g = {}
    for k, vid in V.items():
        val = it.get("$control__" + vid)
        if k in ("description", "equipments"):
            val = text_of(val or [])
        g[k] = fix(val)
    gites.append(g)
gites.sort(key=lambda g: g["order"] or 0)

carousel = controls(find(gite, "TQQRJKciF"))
carousel.pop("only", None)
content = {
    "menu": controls(find(tpl, "FDjTFpm5v")),
    "footer": controls(find(tpl, "VIRKjQqU5")),
    "intro": controls(find(home, "LgtvjUBuc")),
    "hero": controls(find(home, "BbUi66JRz")),
    "slider": controls(find(home, "Vd9UhJPek")),
    "map": controls(find(home, "JbIA8E3yQ")),
    "tablet": controls(find(home, "oLU0zyNMG")),
    "activities": controls(find(home, "Y4OoceMLG")),
    "carousel": carousel,
    "gites": gites,
    "photos": {
        "bienvenue": fix(find(home, "IcHHMkgw6")["fill"]),
        "bandeau": fix(find(home, "D4ATf7bu3")["fill"]),
        "toit": fix(find(home, "wpBmKwgDy")["fill"]),
    },
}
# Le lien Contact du pied de page pointait vers « / » dans Framer : on le fait pointer vers l'ancre contact.
for l in content["footer"].get("domaine", []):
    if l.get("label") == "Contact":
        l["href"] = "/#contact"
json.dump(content, open(os.path.join(ROOT, "src", "data", "content.json"), "w"), ensure_ascii=False, indent=1)
print({k: (len(v) if isinstance(v, (list, dict)) else v) for k, v in content.items()})
missing = [p for p in re.findall(r'"(/images/[^"]+)"', json.dumps(content)) if not os.path.exists(os.path.join(ROOT, "public", p.lstrip("/")))]
print("images manquantes :", missing)
