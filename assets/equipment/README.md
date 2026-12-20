# 六套裝備美術素材

- 來源：使用者提供的 6×6 裝備聯絡表。
- 切圖：每格 256×256，保留格內金色裝飾框與深紫底。
- 列順序（由上到下）：moonflower、ember、starmetal、rose、butterfly、whiteTea。
- 欄順序（由左到右）：head、necklace、clothing、ring、earrings、relic。
- 格式：WebP，品質 90。
- 數量：36 張。

`equipment-sets.manifest.json` 對應現有 `DC.EquipV2Draft` 的六個 setId 與六個 slot id。此素材工作不改變裝備數值、掉落率、套裝效果、存檔或戰鬥規則。

2026-12-20：36 張已上架到 `assets/equipment/sets/`（manifest 狀態 `ready`）。原圖存放在 `assets/equipment/source/equipment-sets-sheet.png`，用 `scripts/slice_equipment_framed.py` 切圖：只取金框內側、補成正方形、四角圓角蓋掉角飾，不會留下白邊或框線。

## 遊戲內顯示（2026-12-20）

- `equipment-art.js`（`DC.GearArt`）負責每件裝備的圖。有正式美術就用 `assets/equipment/sets/<set>/<set>-<slot>.webp`，還沒有的部位先用 `assets/equipment/slots/<slot>.webp`（由 UI kit 的部位圖示轉成 128px WebP）。
- 會顯示裝備圖的地方：裝備工坊的六個部位格、背包的裝備卡、選裝備視窗與詳情、活動／秘境／主線的掉落結算。
- 匯入正式美術：`python3 scripts/slice_equipment_sheet.py <6×6 聯絡表>`。這會切出 36 張圖，把 manifest 的狀態改成 `ready`，並更新 `equipment-art.js` 的 READY 清單；之後記得更新 index.html／sw.js 的 `?v=` 版本號。

## 模式專屬 18 套（2026-12-20）

- 原圖：`source/mode-puzzle-sheet.png`（轉珠）、`source/mode-chain-sheet.png`（連線）、`source/mode-tap-sheet.png`（點消）。
- 切圖：`python3 scripts/slice_mode_sets.py`，三張圖的框線位置都量好寫在腳本裡。切完會輸出 108 張 `sets/<setId>/<setId>-<slot>.webp`，並更新 `equipment-art.js` 的 READY。
- 每件裝備的名字照圖取，寫在 `equipment-v2-draft.js` 的 `SET_PIECE_NAMES`。
