# 英文日常 EP03 音效：沿用「日常讀一幕」sfx_full.py 的合成器，加上水窪、滑行、跌坐、衣料聲
# 用法：python3 sfx_mybad.py events.json sfx.wav
import numpy as np, wave, sys, json
ev = json.load(open(sys.argv[1])); SR = 48000; DUR = ev['dur']; N = int(SR * DUR)
L = np.zeros(N); R = np.zeros(N); rng = np.random.default_rng(3)
def env(n, a, d):
    t = np.arange(n) / SR; return np.minimum(1, t / max(a, 1e-4)) * np.exp(-t / d)
def lp(x, k):
    y = np.zeros_like(x); s = 0.0
    for i, v in enumerate(x): s += k * (v - s); y[i] = s
    return y
def put(t, sig, gain=1.0, pan=0.0):
    i = int(t * SR); sig = sig[: max(0, N - i)]
    L[i:i + len(sig)] += sig * gain * (1 - pan); R[i:i + len(sig)] += sig * gain * (1 + pan)
def thump(f0=80, d=0.12, noise=0.3):
    n = int(SR * d * 4); t = np.arange(n) / SR; f = f0 * (1 + 1.5 * np.exp(-t / 0.02))
    return (np.sin(2 * np.pi * np.cumsum(f) / SR) + noise * lp(rng.standard_normal(n), 0.08)) * env(n, 0.002, d)
def click(f=2400, d=0.015):
    n = int(SR * 0.08); t = np.arange(n) / SR
    return (np.sin(2 * np.pi * f * t) * 0.6 + rng.standard_normal(n) * 0.4) * env(n, 0.0005, d)
def jingle():
    s = np.zeros(int(SR * 0.5))
    for k in range(6):
        o = int(SR * (k * 0.045 + rng.uniform(0, 0.02))); n = int(SR * 0.25); t = np.arange(n) / SR
        p = sum(np.sin(2 * np.pi * f * t) for f in rng.uniform(3500, 6500, 3)) / 3 * env(n, 0.001, 0.05); s[o:o + n] += p[: len(s) - o]
    return s
def creak(d=0.45):
    n = int(SR * d); t = np.arange(n) / SR
    f = 180 + 60 * np.sin(2 * np.pi * 1.3 * t) + 20 * rng.standard_normal(n).cumsum() / np.sqrt(np.arange(1, n + 1))
    saw = 2 * ((np.cumsum(f) / SR) % 1) - 1
    return lp(saw * (0.5 + 0.5 * np.sin(2 * np.pi * 23 * t)), 0.15) * np.sin(np.pi * t / d) ** 0.7
def noise_burst(d, k, a, dec):
    n = int(SR * d); return lp(rng.standard_normal(n), k) * env(n, a, dec)
def poof(d=0.6):
    n = int(SR * d); th = np.zeros(n); tp = thump(60, 0.14, 0.6)[:n]; th[:len(tp)] = tp
    return th * 0.9 + noise_burst(d, 0.05, 0.01, 0.15) * 1.5
def sigh(d=1.2):
    n = int(SR * d); t = np.arange(n) / SR; nz = rng.standard_normal(n)
    return (lp(nz, 0.12) - lp(nz, 0.02)) * np.sin(np.pi * np.minimum(1, t / d)) ** 1.5 * (1 - 0.5 * t / d) * 1.6
def whoosh(d=0.3, up=True):
    n = int(SR * d); t = np.arange(n) / SR; nz = rng.standard_normal(n); k = np.linspace(0.03, 0.25, n) if up else np.linspace(0.25, 0.03, n)
    y = np.zeros(n); s = 0.0
    for i in range(n): s += k[i] * (nz[i] - s); y[i] = s
    return y * np.sin(np.pi * t / d) ** 2 * 2
def tone(fs, d, dec, a=0.005):
    n = int(SR * d); t = np.arange(n) / SR
    return sum(np.sin(2 * np.pi * f * t) * w for f, w in fs) * env(n, a, dec)
def unroll(d=0.5):  # 軟墊滾動：低頻顆粒摩擦
    n = int(SR * d); t = np.arange(n) / SR
    g = lp(rng.standard_normal(n), 0.04) * (0.6 + 0.4 * np.sin(2 * np.pi * 18 * t * (1 - t / d / 2))) * np.exp(-t / 0.35)
    return g * 2.5
def slap():
    n = int(SR * 0.4); t = np.arange(n) / SR
    s = rng.standard_normal(n) * env(n, 0.0005, 0.03) * 0.9 + lp(rng.standard_normal(n), 0.2) * env(n, 0.001, 0.06)
    th = np.zeros(n); tp = thump(90, 0.06, 0.5)[:n]; th[:len(tp)] = tp
    return s + th * 0.8

P = {  # 事件 -> (聲音, 音量, 聲像)
 'keys': lambda: (jingle(), .35, .6), 'latch': lambda: (click(1800, .01), .6, .6), 'creak': lambda: (creak(.45), .25, .6),
 'doorclose': lambda: (thump(110, .06, .5), .55, .6), 'latch2': lambda: (click(2200, .01), .4, .6),
 'step': lambda: (thump(140 + rng.uniform(-15, 15), .03, .8), .3, 0), 'bagthud': lambda: (thump(95, .07, .9), .6, -.3),
 'bagbounce': lambda: (thump(120, .04, .9), .25, -.3), 'hopair': lambda: (noise_burst(.15, .2, .03, .05), .18, 0),
 'poof': lambda: (poof(), .75, -.35), 'settle': lambda: (thump(70, .08, .4), .25, -.35), 'sigh': lambda: (sigh(1.25), .4, -.3),
 'tick': lambda: (click(3200, .006) * .8, .1, .3), 'phonetap': lambda: (click(4200, .004), .12, -.2),
 'cardpop': lambda: (tone([(880, .5), (1320, .3)], .3, .06) + noise_burst(.3, .3, .001, .02) * .3, .25, 0),
 'ding': lambda: (tone([(1568, .6), (2349, .3), (3136, .15)], 1.2, .35), .22, 0),
 'phonedown': lambda: (thump(200, .03, .6), .25, -.3), 'land': lambda: (thump(110, .05, .7), .45, 0),
 'tap': lambda: (thump(260, .02, .5), .3, .2), 'whoosh': lambda: (whoosh(.25), .35, 0), 'unroll': lambda: (unroll(.5), .5, -.1),
 'slap': lambda: (slap(), .8, -.2), 'flop': lambda: (poof(.5), .7, 0), 'stretch': lambda: (creak(.35), .08, 0),
 'endchime': lambda: (tone([(784, .5), (988, .35), (1175, .25)], 1.8, .6, .01), .25, 0),
}

def hp_noise(d, a, dec):
    n = int(SR * d); x = rng.standard_normal(n); return (x - lp(x, 0.3)) * env(n, a, dec)
def snore(d=0.9):  # 低沉的打呼：鋸齒波加氣音，慢慢起伏
    n = int(SR * d); t = np.arange(n) / SR; f = 70 + 15 * np.sin(np.pi * t / d)
    saw = 2 * ((np.cumsum(f) / SR) % 1) - 1
    return (lp(saw, 0.05) * 0.8 + (lp(rng.standard_normal(n), 0.1) - lp(rng.standard_normal(n), 0.02)) * 0.6) * np.sin(np.pi * t / d) ** 2
def mixs(a, b):
    n = max(len(a), len(b)); o = np.zeros(n); o[:len(a)] += a; o[:len(b)] += b; return o
P.update({
 'snore': lambda: (snore(), .35, -.35), 'page': lambda: (mixs(whoosh(.45, False), hp_noise(.45, .02, .08) * .3), .45, 0),
 'tagpop': lambda: (tone([(660, .5), (990, .3)], .25, .05), .2, -.3), 'zoom': lambda: (whoosh(.3), .25, 0),
 'peel': lambda: (hp_noise(.35, .005, .12) * 1.2, .35, .3), 'notepop': lambda: (tone([(1046, .5), (1568, .3)], .3, .06), .25, .3),
 'yawn': lambda: (sigh(1.1), .35, 0), 'stamp': lambda: (mixs(thump(160, .05, .9), tone([(1318, .4), (1975, .25)], .9, .3) * .5), .5, .2),
})

def bloop(f0, d=0.05):   # 水滴「啵」：頻率快速上揚的短正弦
    n = int(SR * d); t = np.arange(n) / SR; f = f0 * (1 + 1.4 * t / d)
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * env(n, 0.001, d / 3)
def splash(d=0.45, k=1.0):   # 腳踩進水窪：帶通噪音爆開＋幾個水滴聲
    n = int(SR * d); nz = rng.standard_normal(n)
    s = (lp(nz, 0.35) - lp(nz, 0.04)) * env(n, 0.002, 0.07 * k) * 2.2
    for i in range(int(5 * k)):
        o = int(SR * rng.uniform(0.01, 0.22)); b = bloop(rng.uniform(500, 1300), rng.uniform(0.03, 0.06)) * 0.35
        s[o:o + len(b)] += b[: n - o]
    return s
def slide(d):   # 濕地滑行：中頻摩擦噪音，前段起、尾段收，夾一點吱聲
    n = int(SR * d); t = np.arange(n) / SR; nz = rng.standard_normal(n)
    body = (lp(nz, 0.18) - lp(nz, 0.03)) * 1.6
    sq = np.sin(2 * np.pi * np.cumsum(1100 - 400 * t / d) / SR) * 0.12 * (0.5 + 0.5 * np.sin(2 * np.pi * 9 * t))
    shape = np.minimum(1, t / 0.05) * np.minimum(1, (d - t) / 0.18) * (0.7 + 0.3 * np.sin(np.pi * t / d))
    return (body + sq) * shape
def rustle(d):   # 衣料聲：高頻噪音，隨機起伏
    n = int(SR * d); t = np.arange(n) / SR; x = rng.standard_normal(n); hp = x - lp(x, 0.25)
    am = lp(np.abs(rng.standard_normal(n)), 0.002); am = am / (am.max() + 1e-9)
    return hp * am * np.sin(np.pi * t / d) * 1.4
P.update({
 'splash': lambda: (splash(), .7, 0), 'splat': lambda: (splash(.3, .5), .35, .1),
 'thud': lambda: (mixs(thump(62, .14, .7), poof(.5) * .6), .95, .1), 'flail': lambda: (whoosh(.28), .3, 0),
 'fstep': lambda: (thump(150 + rng.uniform(-12, 12), .03, .8), .22, -.5),
 'subpop': lambda: (tone([(1175, .5), (1760, .3)], .25, .05), .2, 0),
 'tick': lambda: (click(2600, .008), .35, 0),
 'reveal': lambda: (tone([(1046, .5), (1318, .35), (1568, .3)], 1.0, .35), .3, 0),
})
DUR_EVENTS = {'slide': slide, 'rustle': rustle}
def scuff(d=0.28):   # 拖著腳走：低頻摩擦，慢起慢收
    n = int(SR * d); t = np.arange(n) / SR; nz = rng.standard_normal(n)
    return (lp(nz, 0.08) - lp(nz, 0.01)) * np.sin(np.pi * t / d) ** 1.5 * 2.2
def growl(d=0.7):   # 肚子咕嚕：低頻正弦往下滑，加顫動和一點氣泡聲
    n = int(SR * d); t = np.arange(n) / SR
    f = 150 - 70 * t / d + 18 * np.sin(2 * np.pi * 7 * t)
    ph = 2 * np.pi * np.cumsum(f) / SR
    am = (0.6 + 0.4 * np.sin(2 * np.pi * 11 * t)) * np.sin(np.pi * t / d) ** 0.7
    sig = (np.sin(ph) + 0.35 * np.sin(2 * ph)) * am
    sig += lp(rng.standard_normal(n), 0.05) * 0.6 * am
    for k in range(4):
        at = int(n * (0.2 + 0.18 * k)); b = bloop(260 + 60 * k, 0.05); sig[at:at + len(b)] += b[:max(0, n - at)] * 0.25
    return sig
P['growl'] = lambda: (growl(), .8, .15)
P['tap'] = lambda: (thump(240, .035, .5), .16, .2)   # 拍肚子：比原本的 tap 輕、短促感降低，避免壓縮後破音
P['gulp'] = lambda: (bloop(150, 0.14) + np.pad(bloop(110, 0.12), (0, int(SR * 0.14) - int(SR * 0.12))) * 0.6, .7, .15)
P['scuff'] = lambda: (scuff(), .4, .1)
def drip():   # 水滴落地
    return bloop(rng.uniform(700, 1100), 0.04)
P.update({
 'clink': lambda: (tone([(2637, .5), (3951, .3), (5274, .15)], .5, .08, .001), .35, -.2),   # 翅膀碰到陶瓷杯
 'mugthunk': lambda: (mixs(thump(320, .03, .6), tone([(1760, .4), (2637, .2)], .3, .05, .001)), .5, -.2),
 'spillpour': lambda: (splash(.9, .6) * np.linspace(1, .3, int(SR * .9)), .3, -.1),
 'drip': lambda: (drip(), .3, -.1),
 'sweat': lambda: (tone([(1318, .4), (988, .3)], .25, .05), .15, .2),
})
P['splat'] = lambda: (mixs(thump(180, .03, .8), poof(.3) * .8), .8, .3)   # 雪球打中：短促的噗＋悶響
P['clink'] = lambda: (tone([(2093, .5), (3136, .35), (4186, .2)], .5, .09), .4, 0)   # 杯子碰杯：清脆的叮
P['clink2'] = lambda: (mixs(tone([(1760, .5), (2637, .4)], .45, .07), splash(.3, .5) * .6), .5, 0)   # 太用力：叮＋可可潑出來
P['sparkle'] = lambda: (mixs(tone([(2637, .4), (3520, .3)], .5, .12), np.pad(tone([(3136, .4), (4186, .25)], .4, .1), (int(SR * .08), 0))), .22, 0)   # 擦乾淨：亮晶晶
P['flap'] = lambda: (mixs(whoosh(.2), hp_noise(.25, .002, .05) * .8), .45, -.1)   # 布甩開：啪
P['coin'] = lambda: (tone([(2794, .5), (4186, .3), (5588, .2)], .6, .14, .001), .3, -.1)   # 硬幣落下：叮
P['flutter'] = lambda: (hp_noise(.9, .02, .5) * (0.5 + 0.5 * np.sin(2 * np.pi * 22 * np.arange(int(SR * .9)) / SR)), .25, .2)   # 飛蛾拍翅
def cough():
    s = np.zeros(int(SR * .5))
    for o in (0, .2):
        b = mixs(noise_burst(.16, .15, .004, .05) * 1.6, thump(150, .03, .4) * .4); i = int(SR * o); s[i:i + len(b)] += b
    return s
P['cough'] = lambda: (cough(), .45, -.2)   # 咳兩聲
P['rain'] = lambda: (hp_noise(1.6, .2, 3) * np.sin(np.pi * np.arange(int(SR * 1.6)) / (SR * 1.6)) * .8, .3, 0)   # 小雨雲下雨
P['umbrella'] = lambda: (mixs(whoosh(.25), click(1500, .02)), .5, .2)   # 撐開雨傘
P['snap'] = lambda: (mixs(click(1800, .006) * 1.4, noise_burst(.12, .4, .001, .02)), .3, 0)   # 巧克力折斷：喀
P['yuck'] = lambda: (tone([(330, .5), (247, .4)], .5, .2), .25, -.2)   # 苦藥：噁的低音
P['poke'] = lambda: (tone([(880, .5), (1320, .3)], .12, .03, .001), .3, -.2)   # 戳臉頰：啵
P['snip'] = lambda: (mixs(click(3800, .004), np.pad(click(3000, .004), (int(SR * .05), 0))), .5, .2)   # 剪刀喀嚓
P['jingle'] = lambda: (jingle(), .3, .1)   # 燈串叮叮噹噹
for e in ev['events']:
    name, t = e[0], e[1]
    if name == 'ffticks':
        tt = t
        while tt < e[2]: put(tt, click(3200, .006) * .8, .28, .3); tt += max(.035, .25 * (1 - (tt - t) / (e[2] - t + .05)) ** 2)
        continue
    if name in DUR_EVENTS:
        d = e[2] - t if name == 'slide' else e[2]
        put(t, DUR_EVENTS[name](d), .5 if name == 'slide' else .3, 0); continue
    sig, g, pan = P[name](); put(t, sig, g, pan)
room = lp(rng.standard_normal(N), 0.01) * 0.02; L += room; R += room
fade = np.ones(N); fo = int(SR * 0.6); fade[-fo:] = np.linspace(1, 0, fo); L *= fade; R *= fade
pk = max(np.abs(L).max(), np.abs(R).max()); L, R = L / pk * 0.89, R / pk * 0.89
with wave.open(sys.argv[2], 'wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((np.stack([L, R], 1) * 32767).astype(np.int16).tobytes())
print('ok', DUR)
