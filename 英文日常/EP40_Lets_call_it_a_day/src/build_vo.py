#!/usr/bin/env python3
"""產生一集的配音，並輸出時間軸要用的長度表和嘴型表。

用法：
  python3 build_vo.py --lines lines_en.json --voice en-US-BrianNeural --out vo_en \
      --len vo_en_len.json --env vo_en_env.json

lines.json 格式：{"n01": {"text": "...", "rate": "-4%", "pitch": "+0Hz", "vol": "+0%"}, ...}
  - 鍵名 c 開頭 = 角色台詞（會算嘴型），n 開頭 = 旁白。
輸出：
  <out>/<key>.wav     去掉頭尾靜音的單聲道 48kHz 音檔
  <len>               {key: 秒數}，shorts01_v2.js 用來排字幕
  <env>               {key: [每格 0..1]}，角色嘴型開合

配音來源：
  - 有設定 AZURE_SPEECH_KEY 和 AZURE_SPEECH_REGION 環境變數 → 用 Azure Speech（正式上架用這個，S0 可商用）
  - 否則用 edge-tts（只適合內部試聽，不在商用授權範圍內）
  （Azure 這段還沒有實際跑過，第一次用時請先試一句確認。）
"""
import argparse, asyncio, json, os, ssl, subprocess, sys, time, wave
import numpy as np

ap = argparse.ArgumentParser()
ap.add_argument('--lines', required=True)
ap.add_argument('--voice', required=True)
ap.add_argument('--out', required=True)
ap.add_argument('--len', required=True)
ap.add_argument('--env', required=True)
ap.add_argument('--force', action='store_true', help='重新產生已經存在的音檔')
a = ap.parse_args()
LINES = json.load(open(a.lines))
os.makedirs(a.out, exist_ok=True)
CA = os.environ.get('SSL_CERT_FILE') or ('/root/.ccr/ca-bundle.crt' if os.path.exists('/root/.ccr/ca-bundle.crt') else None)


def azure(key, l, path):
    import urllib.request
    from xml.sax.saxutils import escape
    lang = '-'.join(a.voice.split('-')[:2])
    ssml = (f"<speak version='1.0' xml:lang='{lang}'><voice name='{a.voice}'>"
            f"<prosody rate='{l.get('rate', '+0%')}' pitch='{l.get('pitch', '+0Hz')}' volume='{l.get('vol', '+0%')}'>"
            f"{escape(l['text'])}</prosody></voice></speak>")
    req = urllib.request.Request(
        f"https://{os.environ['AZURE_SPEECH_REGION']}.tts.speech.microsoft.com/cognitiveservices/v1",
        data=ssml.encode('utf-8'), method='POST',
        headers={'Ocp-Apim-Subscription-Key': os.environ['AZURE_SPEECH_KEY'], 'Content-Type': 'application/ssml+xml',
                 'X-Microsoft-OutputFormat': 'audio-48khz-192kbitrate-mono-mp3', 'User-Agent': 'tts-build'})
    ctx = ssl.create_default_context(cafile=CA) if CA else None
    with urllib.request.urlopen(req, context=ctx) as r, open(path, 'wb') as f:
        f.write(r.read())


async def edge(key, l, path):
    import edge_tts, edge_tts.network as net, edge_tts.communicate as com
    if CA:
        ctx = ssl.create_default_context(cafile=CA); net.SSL_CTX = ctx; com.SSL_CTX = ctx
    px = os.environ.get('HTTPS_PROXY') or os.environ.get('https_proxy')  # 雲端環境要走代理
    await edge_tts.Communicate(l['text'], a.voice, rate=l.get('rate', '+0%'), pitch=l.get('pitch', '+0Hz'),
                               volume=l.get('vol', '+0%'), proxy=px).save(path)


use_azure = bool(os.environ.get('AZURE_SPEECH_KEY') and os.environ.get('AZURE_SPEECH_REGION'))
print('voice source:', 'Azure Speech' if use_azure else 'edge-tts (test only)')
for k, l in LINES.items():
    mp3, wav = os.path.join(a.out, k + '.mp3'), os.path.join(a.out, k + '.wav')
    have = os.path.exists(mp3) and os.path.getsize(mp3) > 1000 and not a.force
    for attempt in range(0 if have else 6):
        try:
            azure(k, l, mp3) if use_azure else asyncio.run(edge(k, l, mp3))
            if os.path.getsize(mp3) > 1000: break
        except Exception as e:
            print(k, 'retry', attempt, type(e).__name__, e)
        time.sleep(3 + attempt * 3)
    else:
        if not have: sys.exit(f'failed: {k}')
    if have and os.path.exists(wav): continue
    # 去掉頭尾靜音，轉成 48kHz 單聲道 wav
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', mp3, '-af',
                    'silenceremove=start_periods=1:start_threshold=-45dB,areverse,silenceremove=start_periods=1:start_threshold=-45dB,areverse',
                    '-ar', '48000', '-ac', '1', wav], check=True)

lens, env = {}, {}
for k in LINES:
    w = wave.open(os.path.join(a.out, k + '.wav'))
    x = np.frombuffer(w.readframes(w.getnframes()), np.int16) / 32768; sr = w.getframerate()
    lens[k] = round(len(x) / sr, 3)
    if k[0] == 'c':  # 嘴型：每格音量包絡，平滑後小聲就閉嘴
        hop = sr // 30
        r = np.array([np.sqrt(np.mean(x[i:i + hop] ** 2)) for i in range(0, len(x), hop)])
        r = r / r.max(); r = np.convolve(r, [.25, .5, .25], 'same')
        env[k] = [round(float(v), 3) for v in np.where(r < 0.15, 0, np.clip((r - 0.15) / 0.6, 0, 1))]
json.dump(lens, open(a.len, 'w'), indent=1)
json.dump(env, open(a.env, 'w'))
for k, d in lens.items(): print(f'{k}\t{d:.2f}s')
