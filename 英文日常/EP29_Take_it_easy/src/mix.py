#!/usr/bin/env python3
"""把配音疊到音效上：配音出現時音效自動壓低，最後統一響度到 -14 LUFS。

用法：python3 mix.py <events.json> <配音資料夾> <sfx.wav> <輸出.wav>
events.json 由 shorts01_v2.js 算圖時寫出，內含每句配音的開始秒數（vo）與總長（dur）。
"""
import json, subprocess, sys

events, vodir, sfx, out = sys.argv[1:5]
ev = json.load(open(events)); vo = ev['vo']; dur = ev['dur']
ins, fl = ['-i', sfx], []
for i, (k, t) in enumerate(vo.items(), 1):
    ins += ['-i', f'{vodir}/{k}.wav']; ms = int(t * 1000)
    fl.append(f'[{i}]aformat=channel_layouts=stereo,adelay={ms}|{ms}[v{i}]')
n = len(vo)
fl.append(''.join(f'[v{i}]' for i in range(1, n + 1)) + f'amix=inputs={n}:normalize=0:duration=longest,apad=whole_dur={dur}[vo]')
fl += ['[vo]asplit[vk][vm]',
       '[0]volume=0.6[s0]', '[s0][vk]sidechaincompress=threshold=0.05:ratio=4:attack=20:release=300[sd]',
       f'[sd][vm]amix=inputs=2:normalize=0:duration=longest,atrim=0:{dur},loudnorm=I=-14:TP=-1.5:LRA=11,alimiter=limit=0.8:level=disabled[a]']
subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', *ins, '-filter_complex', ';'.join(fl), '-map', '[a]', '-ar', '48000', out], check=True)
print('mixed ->', out)
