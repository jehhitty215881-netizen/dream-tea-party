# 夢境茶會 Dream Tea Party

網頁卡牌遊戲(純靜態網頁,直接開 index.html 或用 GitHub Pages 發布)。

## 樣式與專案結構

- `index.html`：遊戲頁面與互動邏輯。
- `dream-tea-party.css`：唯一載入的樣式表，已按原本順序整合基礎樣式、紫金宮廷主題與手機版修正。
- `fight-stage-picker.js`：戰鬥關卡選擇器。
- `img/`、`assets/`、`audio/`：角色、介面素材與音訊。
- `sw.js`：Service Worker 快取設定。
- `archive/css-legacy.css`：舊版 CSS 補丁合併成單一檔案（每段標明原檔名），不會被遊戲載入；保留作為回溯資料。
