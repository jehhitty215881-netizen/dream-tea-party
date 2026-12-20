# 怪物美術（6 系 × 6 種 = 36 隻）

- 原圖：`source/monsters-sheet.png`（6×6 聯絡表，版型和裝備圖相同）。
- 切圖：`python3 scripts/slice_equipment_framed.py 9 44 <輸出資料夾> assets/monsters/source/monsters-sheet.png`，只取金框內側並把四角做成圓角，不留白邊；接著改名成 `art/<系>-<種>.webp`。
  - 系：beast 魔獸、plant 植物、ghost 幽靈、golem 魔像、dragon 龍族、fairy 精靈。
  - 種：normal 一般、elite 精英、boss 首領、fire 火、ice 冰、dark 暗／異界。
- 遊戲裡由 `monsters.js`（`DC.Monsters`）處理，只換外觀和名字；敵人的數值、技能、盾都照舊。
- 分配規則：每 10 關換一個系；首領用該系的「首領」，最後一波的小怪用「精英」，其他小怪用「一般」。第 61～120 關換成火屬型、121～180 關冰屬型、181～240 關暗屬型，之後重新輪一次。
- 怪物圖鑑：入口在「圖鑑」頁最上面。紀錄存在 `S.mdex`：遇到過的怪物會顯示名字，打贏過才算收集。
