#!/bin/sh
# Transforme une vidéo en « film au défilement » pour le site.
#
#   sh scripts/film.sh ~/Desktop/arrivee.mov arrivee
#
# Crée public/film/<nom>/ avec environ 120 images WebP (grand écran) + autant de plus petites (téléphone)
# et un fichier film.json. Le passage du site les lit tout seul : rien d'autre à modifier.
set -e
export PATH="$HOME/.local/bin:$PATH"

SRC="$1"
NOM="${2:-arrivee}"
NB="${NB:-120}"

if [ -z "$SRC" ] || [ ! -f "$SRC" ]; then
    echo "Usage : sh scripts/film.sh <vidéo> [nom]"; exit 1
fi
command -v ffmpeg >/dev/null || { echo "ffmpeg introuvable"; exit 1; }

# Durée de la vidéo (lue dans les infos d'ffmpeg, sans ffprobe)
DUREE=$(ffmpeg -hide_banner -i "$SRC" 2>&1 | awk -F'[ ,:]+' '/Duration/ { print $3*3600 + $4*60 + $5; exit }')
[ -n "$DUREE" ] || { echo "Durée illisible"; exit 1; }
FPS=$(awk -v n="$NB" -v d="$DUREE" 'BEGIN { printf "%.4f", n / d }')
echo "Vidéo de ${DUREE} s → ${NB} images (${FPS} par seconde)"

DEST="public/film/$NOM"
rm -rf "$DEST"
mkdir -p "$DEST/l" "$DEST/s"

# Grand écran : 1440 px de large ; téléphone : 720 px. Qualité réglée pour rester léger.
ffmpeg -hide_banner -loglevel error -i "$SRC" -an -vf "fps=$FPS,scale=1440:-2:flags=lanczos" -c:v libwebp -quality 48 -compression_level 6 "$DEST/l/%03d.webp"
ffmpeg -hide_banner -loglevel error -i "$SRC" -an -vf "fps=$FPS,scale=720:-2:flags=lanczos" -c:v libwebp -quality 48 -compression_level 6 "$DEST/s/%03d.webp"

COUNT=$(ls "$DEST/l" | wc -l | tr -d ' ')
# Format de l'image (largeur / hauteur) d'après la première image
DIM=$(ffmpeg -hide_banner -i "$DEST/l/001.webp" 2>&1 | grep -oE '[0-9]{2,5}x[0-9]{2,5}' | head -1)
W=${DIM%x*}; H=${DIM#*x}
printf '{ "count": %s, "width": %s, "height": %s }\n' "$COUNT" "$W" "$H" > "$DEST/film.json"

echo "OK : $COUNT images dans $DEST ($(du -sh "$DEST/l" | cut -f1) grand écran, $(du -sh "$DEST/s" | cut -f1) téléphone)"
