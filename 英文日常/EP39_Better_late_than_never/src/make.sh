#!/usr/bin/env bash
# 英文日常 EP39《晚到總比不到好，要說 Better late than never!》一鍵產生：配音 → 畫面層 → 字幕字卡層 → 音效 → 混音 → 輸出
# 用法：bash make.sh            （在 src 資料夾執行）
# 需要：node + playwright、ffmpeg、python3 + numpy、pip install edge-tts
set -euo pipefail
cd "$(dirname "$0")"
B=../_build; OUT=..; mkdir -p "$B" "$OUT/切片" "$OUT/分層"
echo "== 1/6 配音（小幕＝Brian，朋友＝Ava，老同事＝Andrew）"
python3 build_vo.py --lines lines_mu.json --voice en-US-BrianNeural --out vo --len vo_mu_len.json --env vo_mu_env.json
python3 build_vo.py --lines lines_friend.json --voice en-US-AvaNeural --out vo --len vo_friend_len.json --env vo_friend_env.json
python3 build_vo.py --lines lines_third.json --voice en-US-AndrewNeural --out vo --len vo_third_len.json --env vo_third_env.json
cp vo/c01.wav vo/r01.wav   # 9.15 秒重播小幕那句 Better late than never!
echo "== 2/6 畫面層（無字）與字幕字卡層（透明）"
rm -rf "$B/clean" "$B/overlay"
node ep39_late.js clean "$B/clean"
node ep39_late.js overlay "$B/overlay"
echo "== 3/6 音效"; python3 sfx_late.py events.json "$B/sfx.wav"
echo "== 4/6 混音（配音出現時音效自動壓低，-14 LUFS）"
python3 mix.py events.json vo "$B/sfx.wav" "$B/mix.wav"
# 配音單軌（不壓縮、不正規化，方便重混）
python3 - <<'PY'
import json, subprocess
ev = json.load(open('events.json')); ins, fl = [], []
for i, (k, t) in enumerate(ev['vo'].items()):
    ins += ['-i', f'vo/{k}.wav']; ms = int(t * 1000); fl.append(f'[{i}]adelay={ms}|{ms},aformat=channel_layouts=stereo[v{i}]')
n = len(ev['vo']); fl.append(''.join(f'[v{i}]' for i in range(n)) + f"amix=inputs={n}:normalize=0,apad=whole_dur={ev['dur']},atrim=0:{ev['dur']}[a]")
subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', *ins, '-filter_complex', ';'.join(fl), '-map', '[a]', '-ar', '48000', '../分層/音軌_配音.wav'], check=True)
PY
cp "$B/sfx.wav" "$OUT/分層/音軌_音效.wav"; cp "$B/mix.wav" "$OUT/分層/音軌_混音.wav"
echo "== 5/6 輸出影片"
V="-c:v libx264 -pix_fmt yuv420p -crf 18 -preset medium -r 30"; A="-c:a aac -b:a 192k -ar 48000"
ffmpeg -y -loglevel error -framerate 30 -i "$B/clean/f%04d.jpg" -i "$B/mix.wav" $V $A -shortest -movflags +faststart "$OUT/分層/畫面層_無字幕.mp4"
ffmpeg -y -loglevel error -framerate 30 -i "$B/overlay/f%04d.png" -c:v qtrle -pix_fmt argb "$OUT/分層/字幕字卡層_透明.mov"
ffmpeg -y -loglevel error -framerate 30 -i "$B/clean/f%04d.jpg" -framerate 30 -i "$B/overlay/f%04d.png" -i "$B/mix.wav" \
  -filter_complex "[0][1]overlay=format=auto[v]" -map "[v]" -map 2 $V $A -shortest -movflags +faststart "$OUT/EP39_Better_late_than_never_完整版.mp4"
echo "== 6/6 六段切片（以格號切，畫面與聲音同一時間點）"
CUTS=(0 26 90 210 330 390 450)
NAMES=("01_A過了十二點" "02_B老同事衝進來" "03_C來了就好" "04_D單字教學" "05_C重播提問" "06_D揭曉")
for i in 0 1 2 3 4 5; do
  a=${CUTS[$i]}; b=${CUTS[$((i+1))]}; ta=$(python3 -c "print($a/30)"); tb=$(python3 -c "print($b/30)")
  ffmpeg -y -loglevel error -i "$OUT/EP39_Better_late_than_never_完整版.mp4" \
    -filter_complex "[0:v]trim=start_frame=$a:end_frame=$b,setpts=PTS-STARTPTS[v];[0:a]atrim=$ta:$tb,asetpts=PTS-STARTPTS[a]" \
    -map "[v]" -map "[a]" $V $A -movflags +faststart "$OUT/切片/${NAMES[$i]}.mp4"
done
ffprobe -v error -show_entries stream=codec_name,width,height,r_frame_rate,duration -of compact "$OUT/EP39_Better_late_than_never_完整版.mp4"
echo "完成"
