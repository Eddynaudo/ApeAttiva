#!/usr/bin/env bash
# Ape Attiva · trasforma il video di Google Flow nei fotogrammi dell'intro a scorrimento
# Uso: tools/video-in-fotogrammi.sh <video.mp4> [cartella_uscita=video/flow] [fotogrammi=180]
#      oppure con due clip:  tools/video-in-fotogrammi.sh "clip1.mp4|clip2.mp4"
set -euo pipefail
IN="$1"; OUT="${2:-video/flow}"; NUM="${3:-180}"
TMP="$(mktemp -d)"; trap 'rm -rf "$TMP"' EXIT

# 1. Se le clip sono due, le unisco (stessa risoluzione richiesta: le normalizzo a 1920x1080)
if [[ "$IN" == *"|"* ]]; then
  IFS='|' read -r A B <<< "$IN"
  ffmpeg -v error -y -i "$A" -i "$B" -filter_complex \
    "[0:v]scale=1920:1080:force_original_aspect_ratio=increase,crop=1920:1080,setsar=1,fps=24[a];[1:v]scale=1920:1080:force_original_aspect_ratio=increase,crop=1920:1080,setsar=1,fps=24[b];[a][b]concat=n=2:v=1:a=0[v]" \
    -map "[v]" -an -c:v libx264 -crf 12 "$TMP/full.mp4"
  IN="$TMP/full.mp4"
fi

DUR=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$IN")
FPS=$(python3 -c "print(round($NUM/$DUR,4))")
echo "Durata ${DUR}s → $NUM fotogrammi ($FPS al secondo)"

rm -rf "$OUT/d" "$OUT/m"; mkdir -p "$OUT/d" "$OUT/m"
# 2. Computer: 1600x900 · Telefono: ritaglio verticale centrale 720x1080
ffmpeg -v error -y -i "$IN" -vf "fps=$FPS,scale=1600:900:force_original_aspect_ratio=increase,crop=1600:900,unsharp=3:3:0.4" \
  -frames:v "$NUM" -c:v libwebp -quality 72 -compression_level 6 "$OUT/d/%03d.webp"
ffmpeg -v error -y -i "$IN" -vf "fps=$FPS,scale=-2:1080,crop=720:1080,unsharp=3:3:0.4" \
  -frames:v "$NUM" -c:v libwebp -quality 70 -compression_level 6 "$OUT/m/%03d.webp"

N=$(ls "$OUT/d" | wc -l)
# 3. Locandina (primo fotogramma) per anteprime e social
ffmpeg -v error -y -i "$OUT/d/001.webp" -q:v 3 "$OUT/poster.jpg"
cat > "$OUT/manifest.json" <<EOF
{"count":$N,"ext":"webp","pad":3,
 "desktop":{"dir":"d","w":1600,"h":900,"focusX":0.5,"focusY":0.5},
 "mobile":{"dir":"m","w":720,"h":1080,"focusX":0.5,"focusY":0.5}}
EOF
du -sh "$OUT/d" "$OUT/m" | sed 's/^/Peso: /'
echo "Fatto: $N fotogrammi in $OUT"
