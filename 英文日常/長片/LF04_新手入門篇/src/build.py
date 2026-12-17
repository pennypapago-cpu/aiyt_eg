#!/usr/bin/env python3
"""LF01 long-form builder: panels (SVG->PNG via playwright), segments (ffmpeg), audio (numpy)."""
import json, subprocess, os, base64, html, sys
import numpy as np

W = os.path.dirname(os.path.abspath(__file__))
REPO = '/home/user/aiyt_eg/英文日常'
OUT = os.path.join(W, 'out'); os.makedirs(OUT, exist_ok=True)
FPS, SR = 30, 48000
INK, PAPER, GOLD, RED, CREAM = '#3b2f2a', '#f1dcbc', '#E1AD01', '#c8553d', '#fff6e6'
FONT = "DejaVu Sans, WenQuanYi Zen Hei"
D = json.load(open(os.path.join(W, 'data.json')))
LEN = {**json.load(open(os.path.join(W, 'len_mu.json'))), **json.load(open(os.path.join(W, 'len_f.json')))}

def q(t): return round(t * FPS) / FPS
def esc(s): return html.escape(s, quote=True)

_audio_cache = {}
def load(path):
    if path not in _audio_cache:
        raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', path, '-f', 'f32le', '-ac', '1', '-ar', str(SR), '-'],
                             capture_output=True, check=True).stdout
        _audio_cache[path] = np.frombuffer(raw, dtype=np.float32)
    return _audio_cache[path]
def alen(path): return len(load(path)) / SR

# ---------- SVG helpers ----------
def text(x, y, s, size, fill=INK, weight='bold', anchor='start', extra=''):
    return f'<text x="{x}" y="{y}" font-family="{FONT}" font-size="{size}" font-weight="{weight}" fill="{fill}" text-anchor="{anchor}" {extra}>{esc(s)}</text>'
def fit(s, maxw, base):  # rough auto-shrink: latin ~0.58em, CJK ~1em
    w = sum(1.0 if ord(c) > 0x2E80 else 0.6 for c in s)
    return min(base, int(maxw / max(w, 1)))
def svg(body, bg=PAPER):
    return (f'<svg xmlns="http://www.w3.org/2000/svg" width="1920" height="1080" viewBox="0 0 1920 1080">'
            f'<rect width="1920" height="1080" fill="{bg}"/>'
            f'<g opacity=".07" fill="{INK}">' + ''.join(f'<circle cx="{(i*397)%1920}" cy="{(i*211)%1080}" r="{3+i%4}"/>' for i in range(60)) + '</g>'
            + body + text(1880, 1050, '英文日常', 26, fill=INK, anchor='end', extra='opacity=".45"') + '</svg>')

LX, LY, LW, LH = 80, 40, 562, 1000   # left 9:16 slot
def left_slot(img_b64=None):
    s = f'<rect x="{LX-10}" y="{LY-10}" width="{LW+20}" height="{LH+20}" rx="28" fill="{INK}"/>'
    if img_b64:
        s += (f'<clipPath id="lc"><rect x="{LX}" y="{LY}" width="{LW}" height="{LH}" rx="20"/></clipPath>'
              f'<image href="data:image/jpeg;base64,{img_b64}" x="{LX}" y="{LY}" width="{LW}" height="{LH}" clip-path="url(#lc)" preserveAspectRatio="xMidYMid slice"/>')
    return s
RX = 740; RW = 1120
def header(n, e):
    return (f'<rect x="{RX}" y="70" width="150" height="64" rx="32" fill="{RED}"/>' + text(RX+75, 115, f'第 {n} 句', 32, fill='#fff', anchor='middle')
            + text(RX+175, 117, e['en'], fit(e['en'], RW-200, 44)))
def bar(y, h, fill=INK):
    return f'<rect x="{RX}" y="{y}" width="{RW}" height="{h}" rx="24" fill="{fill}"/>'

STILL = {}
def still(i):
    if i not in STILL:
        e = D[i]; p = os.path.join(OUT, f'still{i:02d}.jpg')
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-ss', '13', '-i', f'{REPO}/{e["dir"]}/分層/畫面層_無字幕.mp4',
                        '-frames:v', '1', '-vf', 'scale=562:1000', '-q:v', '3', p], check=True)
        STILL[i] = base64.b64encode(open(p, 'rb').read()).decode()
    return STILL[i]

# ---------- timeline ----------
SEG = []    # dict(png_svg, dur, video=None)
AUD = []    # (t, path, gain)
T = [0.0]
CHAP = []
def add(body_svg, dur, video=None, sounds=()):
    dur = q(dur)
    for (dt, p, g) in sounds: AUD.append((T[0] + dt, p, g))
    SEG.append(dict(svg=body_svg, dur=dur, video=video))
    T[0] = q(T[0] + dur)

def vo_mu(k): return os.path.join(W, 'vo', f'{k}.wav')
def n01(i):
    o = os.path.join(W, 'vo', f'n{i:02d}.wav')
    return o if os.path.exists(o) else f'{REPO}/{D[i]["dir"]}/src/vo/n01.wav'
CHIME = None
for cand in [f'{REPO}/EP30_Give_me_a_break/src/vo/../sfx', ]: pass

# intro
lst = ''.join(text(400 + (i // 5) * 600, 470 + (i % 5) * 92, f'{i+1:>2}. {e["en"]}', 40, weight='bold') for i, e in enumerate(D))
intro = svg(text(960, 200, '英文日常｜10 句超實用生活口語', 76, anchor='middle')
            + text(960, 290, '新手入門篇（EP01–10）', 46, fill=RED, anchor='middle')
            + f'<rect x="320" y="370" width="1280" height="520" rx="36" fill="{CREAM}" stroke="{INK}" stroke-width="5"/>' + lst
            + text(960, 980, '看劇情 → 慢速跟讀 → 例句 → 比較 → 最後小測驗', 38, anchor='middle', weight='normal'))
CHAP.append((0, '開場'))
add(intro, 9.0, sounds=[(0.8, vo_mu('intro'), 1.0)])

for i, e in enumerate(D):
    n = i + 1; L = alen(n01(i))
    CHAP.append((T[0], f'{n}. {e["en"]} {e["zh"].split("／")[0]}'))
    add(svg(text(960, 430, f'第 {n} 句', 70, fill=RED, anchor='middle')
            + text(960, 590, e['en'], fit(e['en'], 1600, 130), anchor='middle')
            + text(960, 690, '先看劇情，猜猜是什麼意思？', 44, anchor='middle', weight='normal')), 2.5)
    # watch original 15 s
    add(svg(left_slot() + header(n, e)
            + text(RX, 420, '① 看劇情', 64, fill=RED)
            + text(RX, 520, '注意聽企鵝說的重點句', 50, weight='normal')
            + text(RX, 600, '看完我們一起拆解', 50, weight='normal')),
        15.0, video=f'{REPO}/{e["dir"]}/{e["dir"]}_完整版.mp4',
        sounds=[(0, f'{REPO}/{e["dir"]}/分層/音軌_混音.wav', 1.0)])
    img = still(i)
    def meaning_body(extra=''):
        return (left_slot(img) + header(n, e)
                + text(RX, 300, e['en'], fit(e['en'], RW, 110))
                + text(RX, 400, e['zh'], 64, fill=RED)
                + text(RX, 470, e['note'], 38, weight='normal') + extra)
    hz = (bar(540, 170, GOLD) + text(RX+40, 615, f'{e["key"]} ≈ {e["hz"]}', fit(f'{e["key"]} ≈ {e["hz"]}', RW-80, 64))
          + text(RX+40, 680, e['hzsub'], 36, weight='normal'))
    add(svg(meaning_body(hz)), 1.0 + L + 2.4, sounds=[(0.8, n01(i), 1.0)])
    for k in (1, 2):
        add(svg(meaning_body(hz + bar(780, 140) + text(RX+RW/2, 870, f'② 慢速跟讀 {k}/2：先聽', 52, fill='#fff', anchor='middle'))),
            L + 0.7, sounds=[(0.3, n01(i), 1.0)])
        add(svg(meaning_body(hz + bar(780, 140, RED) + text(RX+RW/2, 870, '換你念！', 64, fill='#fff', anchor='middle'))), L + 1.6)
    # examples
    for j, (lines, zh) in enumerate(e['ex']):
        body = left_slot(img) + header(n, e) + text(RX, 260, f'③ 例句 {j+1}/3', 52, fill=RED)
        y = 380; snd = []; t = 0.5
        for k, (v, s) in enumerate(lines):
            who = 'A' if len(lines) > 1 and k == 0 else ('B' if len(lines) > 1 else '')
            lab = (who + ': ') if who else ''
            ln = lab + s
            if len(ln) > 30:
                sp = [m for m, c in enumerate(ln) if c == ' ']; cut = min(sp, key=lambda m: abs(m - len(ln) / 2))
                parts = [ln[:cut], ln[cut+1:]]
            else: parts = [ln]
            fs = min(fit(x, RW, 60) for x in parts)
            for x in parts: body += text(RX, y, x, fs); y += int(fs * 1.35)
            y += 20
            key = f'x{i:02d}_{j}_{k}'; snd.append((t, vo_mu(key), 1.0)); t += LEN[key] + 0.4
        body += f'<rect x="{RX}" y="{y-30}" width="{RW}" height="4" fill="{INK}" opacity=".3"/>' + text(RX, y + 60, zh, fit(zh, RW, 50), fill=RED, weight='normal')
        add(svg(body), t + 1.8, sounds=snd)
    # compare
    (a, ad), (b, bd) = e['cmp']
    cmpb = (left_slot(img) + header(n, e) + text(RX, 260, '④ 比一比', 52, fill=RED)
            + f'<rect x="{RX}" y="320" width="{RW}" height="230" rx="28" fill="{CREAM}" stroke="{INK}" stroke-width="5"/>'
            + text(RX+40, 410, a, fit(a, RW-80, 64)) + text(RX+40, 500, ad, 44, fill=RED, weight='normal')
            + f'<rect x="{RX}" y="590" width="{RW}" height="230" rx="28" fill="{CREAM}" stroke="{INK}" stroke-width="5" stroke-dasharray="16 10"/>'
            + text(RX+40, 680, b, fit(b, RW-80, 64)) + text(RX+40, 770, bd, 44, fill=RED, weight='normal'))
    add(svg(cmpb), 6.0)

# quiz
CHAP.append((T[0], '小測驗：10 題'))
add(svg(text(960, 470, '小測驗', 120, fill=RED, anchor='middle') + text(960, 600, '看中文，3 秒內說出英文！', 56, anchor='middle')), 3.0)
order = [4, 8, 1, 6, 0, 9, 3, 7, 2, 5]
for qi, i in enumerate(order):
    e = D[i]; L = alen(n01(i))
    base = text(960, 200, f'第 {qi+1} 題', 56, fill=RED, anchor='middle') + text(960, 400, e['zh'], fit(e['zh'], 1500, 110), anchor='middle') + text(960, 480, e['note'], 40, anchor='middle', weight='normal')
    for c in (3, 2, 1):
        add(svg(base + f'<circle cx="960" cy="720" r="120" fill="{INK}"/>' + text(960, 765, str(c), 130, fill='#fff', anchor='middle')), 1.0)
    add(svg(base + bar(0, 0) + f'<rect x="260" y="620" width="1400" height="200" rx="36" fill="{GOLD}"/>' + text(960, 750, e['en'], fit(e['en'], 1300, 100), anchor='middle')),
        L + 1.6, sounds=[(0.3, n01(i), 1.0)])

CHAP.append((T[0], '結尾'))
add(svg(text(960, 400, '今天學了 10 句，你記住幾句？', 80, anchor='middle')
        + text(960, 520, '留言打出你最喜歡的一句！', 56, fill=RED, anchor='middle')
        + f'<rect x="660" y="640" width="600" height="130" rx="65" fill="{RED}"/>' + text(960, 725, '訂閱，每天一句', 56, fill='#fff', anchor='middle')
        + text(960, 880, '每週一支學習版合輯', 44, anchor='middle', weight='normal')), 8.0)

TOTAL = T[0]
print('segments', len(SEG), 'total', round(TOTAL, 2))

# ---------- render panels ----------
pj = os.path.join(OUT, 'panels.json')
json.dump([s['svg'] for s in SEG], open(pj, 'w'))
if '--no-png' not in sys.argv:
    subprocess.run(['node', os.path.join(W, 'shot.js'), pj, OUT], check=True)

# ---------- segments ----------
lst = open(os.path.join(OUT, 'concat.txt'), 'w')
for k, s in enumerate(SEG):
    png = os.path.join(OUT, f'p{k:03d}.png'); mp4 = os.path.join(OUT, f's{k:03d}.mp4')
    if s['video']:
        cmd = ['ffmpeg', '-v', 'error', '-y', '-loop', '1', '-framerate', str(FPS), '-i', png, '-i', s['video'],
               '-filter_complex', f'[1:v]scale={LW}:{LH},setsar=1[v];[0:v][v]overlay={LX}:{LY}:shortest=1,format=yuv420p[o]',
               '-map', '[o]', '-t', str(s['dur'])]
    else:
        cmd = ['ffmpeg', '-v', 'error', '-y', '-loop', '1', '-framerate', str(FPS), '-i', png, '-t', str(s['dur']), '-vf', 'format=yuv420p']
    cmd += ['-r', str(FPS), '-c:v', 'libx264', '-preset', 'medium', '-crf', '20', '-an', mp4]
    import hashlib; h = hashlib.md5((s['svg'] + str(s['dur']) + str(s['video'])).encode()).hexdigest(); hf = mp4 + '.h'
    if not (os.path.exists(mp4) and os.path.exists(hf) and open(hf).read() == h):
        subprocess.run(cmd, check=True); open(hf, 'w').write(h)
    lst.write(f"file '{mp4}'\n")
lst.close()
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', os.path.join(OUT, 'concat.txt'), '-c', 'copy', os.path.join(OUT, 'video.mp4')], check=True)

# ---------- audio ----------
mix = np.zeros(int(TOTAL * SR) + SR, dtype=np.float32)
for t, p, g in AUD:
    a = load(p) * g; s0 = int(t * SR); mix[s0:s0+len(a)] += a[:len(mix)-s0]
mix = mix[:int(TOTAL * SR)]
mix /= max(1.0, np.abs(mix).max() / 0.9)
(mix.astype(np.float32)).tofile(os.path.join(OUT, 'mix.f32'))
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', os.path.join(OUT, 'mix.f32'),
                '-af', 'loudnorm=I=-14:TP=-1.5:LRA=11', '-ar', str(SR), '-ac', '2', os.path.join(OUT, 'audio.wav')], check=True)
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', os.path.join(OUT, 'video.mp4'), '-i', os.path.join(OUT, 'audio.wav'),
                '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-shortest', '-movflags', '+faststart', os.path.join(OUT, 'final.mp4')], check=True)
def ts(t): t = int(t); return f'{t//60}:{t%60:02d}'
open(os.path.join(OUT, 'chapters.txt'), 'w').write('\n'.join(f'{ts(t)} {name}' for t, name in CHAP) + '\n')
print(open(os.path.join(OUT, 'chapters.txt')).read())
