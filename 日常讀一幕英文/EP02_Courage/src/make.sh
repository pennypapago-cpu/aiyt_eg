#!/usr/bin/env bash
# 日常讀一幕（英文）EP02《The Courage to Be Disliked》一鍵產生：配音 → 算圖 → 音效 → 混音 → MP4
# 用法：bash make.sh （約 6 分鐘，建議放背景跑）
set -euo pipefail
cd "$(dirname "$0")"
B=../_build; mkdir -p "$B"
echo "== 1/5 配音"; python3 build_vo.py --lines lines_ep02.json --voice en-US-BrianNeural --out vo --len vo_len.json --env vo_env.json
echo "== 2/5 算圖"; rm -rf "$B/frames"; node ep02.js "$B/frames"
echo "== 3/5 音效"; python3 sfx_ep02.py events.json "$B/sfx.wav"
echo "== 4/5 混音"; python3 mix.py events.json vo "$B/sfx.wav" "$B/mix.wav"
echo "== 5/5 輸出"; ffmpeg -y -loglevel error -framerate 30 -i "$B/frames/f%04d.jpg" -i "$B/mix.wav" \
  -c:v libx264 -pix_fmt yuv420p -crf 18 -preset medium -c:a aac -b:a 192k -shortest -movflags +faststart "../EP02_Courage_to_Be_Disliked_EN.mp4"
ffprobe -v error -show_entries stream=codec_name,width,height,duration -of compact "../EP02_Courage_to_Be_Disliked_EN.mp4"
echo 完成
