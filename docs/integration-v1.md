# 夢境茶會：全量整合 v1（2026-12-20）

這份文件是 7 個模組包的總整合結果：哪些已經做進專案、檔案放哪、彼此怎麼接、怎麼驗收，以及還沒定案的事項。
所有項目都以 `main` 上的實際程式碼為準，並由 CI（`.github/workflows/equipment-v2.yml`）自動檢查。

## 1. 衝突與缺口（已處理）

| 問題 | 處理 |
| --- | --- |
| 裝備「強化」：V2 規格寫「不可強化」，genshin-core 卻有 `enhanceItem` | 依負責人決定**不強化**。刪除 `enhanceItem`，`level` 必須為 0；預覽按鈕改標「鎖定」。 |
| 爆擊率等比率屬性的 % 被乘上基礎值（5% + 20% 算成 6%） | 比率屬性（critRate／critDmg／dmgBonus／resPen）改為直接相加。 |
| 戰鬥結束後蝴蝶 4 件套加速沒有清掉（LIFE-02） | 戰鬥結束時清除所有單位身上的暫時性 `set_*` 效果。 |
| CI 沒裝 Node 套件就跑 `tsc`；TS import 少 `.ts`；Python 測試寫成 JS 語法 | 已修正，三條 workflow 全部通過。 |
| 圖鑑整張卡片灰霧 | `.dex-meta` 被拉成整張卡片高，而後來加上的背景蓋在圖和名字上面。改成透明，並把名字底部的漸層加深。 |
| 抽卡規則只存在 index.html 裡，沒有型別也沒有測試 | 新增純 TS 版 `src/systems/gacha`，並用 `tests/gacha_parity.py` 逐抽比對正式遊戲（6000 單抽 + 80 次十連完全相同）。 |
| 存檔損毀時沒有備份 | `src/systems/save` 讀到壞檔時先備份到 `dreamcards_save_v1.bak`（不覆蓋舊備份）；`v` 比程式新的存檔會拒絕讀取，不會被降版。 |
| 第 6 包指定 Howler | 現有功能用原生 Audio 就夠，不加套件。`AudioBus` 提供聲道、淡入淡出與 duck。 |

## 2. 目錄樹與依賴方向

```
index.html                 正式遊戲（經典 script，全域 DC.*）← 目前唯一的正式入口
*.css                      樣式。載入順序：dream-tea-party → royal-ui → pages-polish → global-refinement（最後載入的優先）
equipment-v2-*.js 等       從 index.html 抽出的外部模組（仍掛在 DC.*）
sw.js / manifest           PWA；改了 CSS／JS 就要同步更新 ?v= 與 CACHE（release_smoke 會檢查）
img/ audio/ assets/        素材（scripts/check_assets.py 會檢查）
src/
  contracts/               [契約層] 型別、EventBus、StatSnapshot、AnimTrigger
  systems/                 [純邏輯層] 不碰 DOM／Pixi／localStorage 全域物件，全部可以在 Node 測試
    equipment/             裝備核心（六部位、套裝、數值計算、版本化存檔）
    gacha/                 抽卡（保底、大保底、十連保底、重複轉星／金幣）
    save/                  SaveData v1 驗證、備份、同步介面（LocalSyncAdapter）
    audio/                 AudioBus（BGM／SFX／語音聲道）
  core/ renderer/          [畫面層] Pixi（ResolutionManager、PixiApp、裝備 UI 素材）
  engine-lab/              Pixi 實驗頁（不影響正式遊戲）
tests/                     *.test.ts（Node）、*.js（Node）、*.py（瀏覽器 E2E）
scripts/                   素材建置與檢查
```

依賴只能往下走：**UI 覆蓋層／畫面層 → contracts ← systems ← data**。systems 不准 import UI 或 renderer；renderer 只讀資料與事件，不直接改遊戲狀態。

## 3. 核心契約（`src/contracts/index.ts`）

- `EventBus<GameEvents>`：`summon:result`、`save:written`、`save:error`、`sync:decision`、`battle:start`、`battle:end`、`equip:changed`、`screen:enter`、`audio:bgm`、`anim:trigger`。某個監聽者拋錯時，不會影響其他監聽者。
- `SaveDataV1`：localStorage 的 `dreamcards_save_v1`，必要欄位為 `v / gems / gold / owned / team / prog / pity`，其他欄位原樣保留。
- `StatSnapshot`：角色面板資料（已含裝備與套裝），並附上各模式「4 件套無效」的說明。
- `AnimTrigger`：Rive／Spine 狀態機要提供的輸入名稱（`onHover`、`onUnlock`、`onSummonReveal`、`onRarityUR`、`onComplete`…）。之後交美術檔時，依這份清單命名。
- `Channel`：`bgm`／`sfx`／`voice`。

## 4. 接線順序

正式遊戲仍是 `index.html` 的經典 script。TS 模組目前是**有測試的規格與替換件**，接線方式是逐步換掉：

1. 先替換抽卡：之後要接時，由 bridge 把 `DC.Game.summon` 換成呼叫 `systems/gacha.summon`。parity 測試保證結果一致。
2. 接著是存檔：用 `loadSave` 取代 `G.load` 的 JSON.parse；讀到壞檔時顯示「已備份，可匯出」。
3. 最後是音效：`D.BGM` 的 `fade`／`duck` 改由 `AudioBus` 處理，曲目表不變。

每一步都要符合：CI 全綠、`release_smoke` 通過、Service Worker 版本號已更新。

### 最小可跑驗收（每次推送都會自動跑）

```
npm install --no-audit --no-fund --no-package-lock
npm run typecheck
npm run test:equipment && npm run test:gacha && npm run test:audio
python scripts/check_assets.py
node tests/release_smoke.js
python -m http.server 8765 --bind 127.0.0.1 &   # 再執行：
python tests/equipment_v2_e2e.py && python tests/gacha_parity.py
npm run build:engine
```

## 5. 部署檢查（GitHub Pages：`/dream-tea-party/`）

- [ ] 所有資源都是相對路徑（`./`、`img/…`），不能以 `/` 開頭，否則在子路徑下會 404。Vite 的 `base: './'` 已經設定。
- [ ] 改了 CSS／JS：同步更新 `index.html` 的 `?v=`、`sw.js` 的 `CORE` 與 `CACHE`，三者版本號要一致。
- [ ] `sw.js` 的 `CORE` 列出的檔案都存在（check_assets 會檢查）；少一個，離線安裝就會失敗。
- [ ] `deploy-pages` workflow 成功後，用手機開兩次（第一次是舊的 SW，第二次才會換新）。
- [ ] 新增角色：`img/chars/<id>.webp`（正方形、≤1024px、≤400KB）與 `img/cut/<id>.webp`。

## 6. 跨裝置驗收表

| 項目 | 手機直向（390×844） | 小手機（360×740） | 平板 | 桌機 |
| --- | --- | --- | --- | --- |
| 首頁、底部導覽列不擋內容（捲到底） | ☐ | ☐ | ☐ | ☐ |
| 圖鑑卡片清楚、名字和星星看得到 | ☐ | ☐ | ☐ | ☐ |
| 召喚十連動畫流暢 | ☐ | ☐ | ☐ | ☐ |
| 四種戰鬥模式各打一關（轉珠／自動／連線／點消） | ☐ | ☐ | ☐ | ☐ |
| BGM：第一次點擊後開始播放、切畫面淡入淡出、背景分頁暫停 | ☐ | ☐ | ☐ | ☐ |
| 高 DPI 字體清楚（2x／3x） | ☐ | ☐ | ☐ | ☐ |
| 重新整理後存檔還在；匯出後再匯入備份碼成功 | ☐ | ☐ | ☐ | ☐ |
| 開啟飛航模式後重開（PWA 離線） | ☐ | ☐ | ☐ | ☐ |

## 7. 常見破版與卡死排查

1. **改了但手機上沒變**：Service Worker 還在用舊快取。確認 `?v=` 與 `CACHE` 有更新，然後重開兩次。
2. **某一層蓋住畫面（灰霧、點不到）**：用 DevTools 的 `document.elementsFromPoint(x, y)` 找出最上層的元素。多半是後載入的 CSS 幫某個絕對定位元素加了背景。修正一律寫在最後載入的 `global-refinement.css`，並註明原因。
3. **CSS 改了沒生效**：`dream-tea-party.css` 裡有 `html body #app …!important` 這類很高權重的規則。用相同或更高權重的選擇器覆寫。
4. **沒有聲音**：手機要等使用者點擊後才能播放。確認有 `pointerup` 的重試監聽；靜音模式也會讓 BGM 停住。
5. **戰鬥卡住不結束**：確認 `checkEnd()` 有被呼叫、最後一波結束有觸發 `end` 事件；暫時性效果在結束時會清掉（LIFE-02）。
6. **存檔壞掉**：先看 `dreamcards_save_v1.bak` 有沒有內容；用 `loadSave` 回傳的錯誤碼（`invalid-json`／`invalid-shape`／`version-too-new`）判斷原因。

## 8. 待補（只列還沒定案的）

- 雲端存檔：目前只有本機存檔（負責人決定）。之後接 Supabase 時，實作 `SyncAdapter.pull/push`，並決定衝突時要問玩家還是自動處理。
- Rive／Spine 動畫：只有事件名稱清單，還沒有美術檔。
- 新裝備核心（六部位：weapon／flower…）和正式 V2（head／necklace…）的部位名稱不同。合併前需要另外審核遷移與回滾方案，目前兩者分開存放。
- 素材權利：見 `asset-rights-inventory.md`。PurenistaM 指定的日文聲明尚未放上網站。
- 第 4 隻吉祥物（轉珠）、露娜的正式名稱、Christmas Dream Pop 的 mp3。
