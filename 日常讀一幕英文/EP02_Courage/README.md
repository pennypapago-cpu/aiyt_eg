# 日常讀一幕（英文）EP02｜The Courage to Be Disliked

標題：Is it your job to make everyone like you? | The Courage to Be Disliked
成品：`EP02_Courage_to_Be_Disliked_EN.mp4`（92 秒，1080×1920，30fps，H.264／AAC）
腳本：repo 根目錄的 `EP02_英文腳本草稿.md`（已確認）。配音的開始秒數照腳本排，只微調字幕。

## 重做

```bash
bash 日常讀一幕英文/EP02_Courage/src/make.sh
```

做的事：配音 → 逐格算圖 → 音效 → 混音（-14 LUFS）→ 輸出。全部跑完約 6 分鐘，建議放背景跑。

## 這集新增的畫面元素

角色和客廳沿用原本的 `scene.js`，沒有改動。新增的東西都寫在 `src/ep02.js`：

| 元素 | 說明 |
|---|---|
| 手機群組面板 | 固定在畫面上方，不跟著鏡頭動。換日、鏡頭帶到茶几、手機翻面時會收起來 |
| 思考泡泡 | 左邊灰色是「擔心」，右邊芥末黃是「冷靜」。冷靜的泡泡出現後，擔心的泡泡會變淡、縮小；第三天的擔心泡泡也比較小 |
| 草稿計數 | 貼在面板右上角，第 3 稿起變成紅橘色 |
| 茶几便條 | MINE: say it kindly／THEIRS: how they feel，畫在場景裡，會跟著鏡頭動 |
| 印章 | NOT YOUR TASK |

## 配音

聲音是 en-US-BrianNeural，n＝旁白，c＝台詞，w＝擔心，k＝冷靜：

| 類別 | 語速 | 音調 |
|---|---|---|
| 旁白 n | -4% | — |
| 台詞 c | -10% | -3Hz |
| 擔心 w | +4% | +2Hz |
| 冷靜 k | -12% | -4Hz |

第三天的 w05 音量 -30%，表示擔心的聲音變小了。

腦中聲音的台詞只寫在泡泡裡，下方字幕只放旁白和台詞。

目前用 edge-tts 產生，**只能內部試聽**。上架前要設定 `AZURE_SPEECH_KEY`、`AZURE_SPEECH_REGION`，再重跑一次。
