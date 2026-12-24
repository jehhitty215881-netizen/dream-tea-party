# 節奏舞台(2026-12-24)

音樂玩法。入口:首頁「♪ 節奏舞台」、出戰視窗、公告。遊玩畫面是獨立頁 `rhythm/index.html`,由 `rhythm-host.js` 用 iframe 開;關掉就移除。

| 檔案 | 內容 |
|---|---|
| `rhythm-host.js` | 入口、主遊戲音樂暫停(`BGM.hold`)、返回鍵、獎勵、最高分 |
| `rhythm/game.js` | 判定、畫面、音效(程式產生)、延遲校正、結算 |
| `rhythm/songs.json` | 歌單:音檔、背景角色、BPM、長度、每秒珠子數 |
| `rhythm/charts/*.json` | 譜面:`[時間, 軌道 0~3, t 點 / h 長按 / f 上滑, 長按結束]` |
| `scripts/rhythm/` | 譜面產生器:`prep.py` 抓拍子 → `chart.py` 產生四種難度 |
| `tests/rhythm.py` | 譜面可玩性、開關、返回鍵、獎勵、英文 |

- 獎勵:每天前 3 場,打到一半以上才算。🪙500 + 💎10,S +💎5,全接 +💎5。數值在 `rhythm-host.js` 的 `RW`。
- 存檔:`S.rh = { d, n, best }`,跟著備份碼走。延遲校正、珠子速度、音效設定存在這支手機的 `localStorage['dtp-rhythm']`。
- 判定(毫秒,完美 / 很棒 / 還行):簡單 55 / 110 / 160,普通 45 / 90 / 135,困難 35 / 75 / 115,地獄 30 / 60 / 95。
- 地獄:只用兩隻拇指,但有大量雙押,同一隻手會短連點(間隔 0.14 秒起、最多連 3 下;搖擺歌 0.11 秒、最多 2 下)。產生規則在 `scripts/rhythm/chart.py` 的 `hell()`。
- 歌單共 19 首。`song_idol_loop` 和 Mellow Bunny 是同一首歌,所以沒有另外列;Relentless Drive 只有 27 秒,`loop: 3` 接成三遍。
- 搖擺節奏的歌(Mellow Bunny、Gothic Sparkles I~III、Pastel Glitch Reveal)後半拍的小音符落在 2/3 的位置,產生譜面時最後一個參數要用 1。
- 音效預設「點到才響」。「自動跟拍」會提前把聲音排好,所以停手時會多響一兩聲。

## 加一首歌

1. 音檔放 `audio/`,在 `scripts/rhythm/` 執行 `python3 prep.py <檔名前段>:<BPM>`(3 拍子加 `:6`),看「誤差 ms」是否在 3 以內。
2. `python3 chart.py <檔名前段> 16 4 0`(3 拍子 `12 2 0`,搖擺最後改 1),「小音符落點強度」要明顯比前後 55ms 高。
3. 在 `rhythm/songs.json` 加一筆,跑 `python3 tests/rhythm.py`。
