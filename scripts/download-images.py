"""Télécharge toutes les images du site Framer en WebP (512, 1024 et 2048 px de large max)."""
import json, os, re, sys, urllib.request, concurrent.futures as cf, shutil

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
EXPORT = os.path.join(ROOT, "framer-export")
OUT = os.path.join(ROOT, "public", "images")
os.makedirs(OUT, exist_ok=True)

ids = set()
for dp, _, fs in os.walk(EXPORT):
    for f in fs:
        if f.endswith(".json"):
            txt = open(os.path.join(dp, f)).read()
            ids.update(re.findall(r"asset-reference,([A-Za-z0-9_-]+\.(?:jpg|jpeg|png|webp))", txt))

def get(name, w):
    dest = os.path.join(OUT, name.rsplit(".", 1)[0] + "-" + str(w) + ".webp")
    if os.path.exists(dest) and os.path.getsize(dest) > 0:
        return dest, 0
    url = "https://framerusercontent.com/images/" + name + "?scale-down-to=" + str(w)
    req = urllib.request.Request(url, headers={"Accept": "image/webp,image/*;q=0.8", "User-Agent": "Mozilla/5.0"})
    with urllib.request.urlopen(req, timeout=60) as r:
        data = r.read()
    with open(dest, "wb") as g:
        g.write(data)
    return dest, len(data)

jobs = [(n, w) for n in sorted(ids) for w in (512, 1024, 2048)]
total, errors = 0, []
with cf.ThreadPoolExecutor(8) as ex:
    futs = {ex.submit(get, n, w): (n, w) for n, w in jobs}
    for fu in cf.as_completed(futs):
        try:
            total += fu.result()[1]
        except Exception as e:
            errors.append((futs[fu], str(e)))
for n in ids:
    base = os.path.join(OUT, n.rsplit(".", 1)[0])
    if os.path.exists(base + "-1024.webp"):
        shutil.copyfile(base + "-1024.webp", base + ".webp")
print(len(ids), "images,", len(jobs), "fichiers,", round(total / 1e6, 1), "Mo téléchargés,", len(errors), "erreurs")
for e in errors[:10]:
    print(e)
