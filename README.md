# 夢境茶會 Dream Tea Party

**夢境茶會**是一款以日系奇幻風格呈現的網頁 RPG，包含角色編隊、角色養成、轉珠關卡、自動戰鬥、召喚與活動挑戰。

- **遊戲網址：** https://jehhitty215881-netizen.github.io/dream-tea-party/
- **性質：** 非官方・個人非營利二創・AI使用（企劃、美術方向、角色邀稿與試玩由作者負責；程式與文字由 AI 協助、音樂用 Suno 生成、介面／裝備／怪物圖用 AI 生圖；角色立繪為 Purenista 造型創作，非 AI 生成）
- **發行形式：** 靜態網站 / Progressive Web App（PWA）
- **語言：** 繁體中文、英文
- **目前狀態：** 網頁公開測試；正式發行版本與商店上架尚未宣告。

## 開始遊玩

使用最新版 Safari、Chrome 或其他現代瀏覽器開啟遊戲網址。支援的瀏覽器可透過「加入主畫面」或「安裝應用程式」將遊戲放到裝置桌面。

首次開啟請保持網路連線。Service Worker 會快取應用程式主畫面與已載入的同源資源；大型音訊與影片不會被自動快取，未載入過的素材仍可能需要網路。

## 存檔與備份

遊戲進度保存在目前瀏覽器與網址的本機儲存空間，不會自動同步到其他裝置。清除網站資料、換瀏覽器或換裝置前，請先在遊戲的「設定 → 存檔備份碼／備份／還原」產生備份碼，並自行保存。還原備份會覆蓋該裝置目前的進度。

## 隱私與使用條款

目前文件仍是發布前草稿，尚未取得營運者核准，不應視為正式法律文件：

- [隱私權政策草稿](docs/privacy-policy-draft.md)
- [使用條款草稿](docs/terms-of-use-draft.md)
- [正式發行檢查表](docs/release-readiness.md)

正式公開前會補上營運者資訊、聯絡方式、生效日期，並完成素材授權與法律審核。

## 問題回報

遊戲內「設定 → 回報問題」可在本機產生診斷文字，供玩家自行複製與傳送。內容可能包含遊戲版本、裝置與瀏覽器資訊、螢幕尺寸、語言、近期錯誤、簡要進度與流暢度估算；不會自動送出，也不包含存檔備份碼。傳送前請先自行檢查內容。

也可透過 [GitHub Issues](https://github.com/jehhitty215881-netizen/dream-tea-party/issues) 回報問題。

## 專案結構

- `index.html`：遊戲頁面與互動邏輯。
- `dream-tea-party.css`：遊戲視覺樣式。
- `fight-stage-picker.js`：戰鬥關卡選擇器。
- `feedback-effects.js`：戰鬥命中特效、升級／突破畫面回饋（從內嵌腳本抽出的 UI 模組）。
- `renderer-stage.js`：混合渲染基礎層，提供透明 Canvas、固定 480×800 邏輯座標及響應式 contain 適配；現有 HTML 仍在上層。
- `equipment-v2-draft.js`、`equipment-v2-ui.js`：裝備系統 V2 模組。
- `manifest.webmanifest`、`sw.js`：PWA 安裝資訊與離線快取。
- `img/`、`assets/`、`audio/`：角色、介面素材與音訊。
- `src/systems/`：純 TypeScript 邏輯（裝備、抽卡、存檔、音效聲道），可在 Node 測試；`src/contracts/`：跨模組契約與 EventBus。
- `scripts/check_assets.py`：檢查頁面引用的素材是否都存在。
- `tests/`：自動化測試。

整體架構、接線順序、部署與跨裝置驗收：見 [全量整合 v1](docs/integration-v1.md)。

這是純靜態網頁專案，不需要建置伺服器即可直接以靜態主機發布；目前儲存庫沒有原生 Android／iOS App 專案。

## 開發與測試

PWA 上架前置檢查：

```sh
node tests/release_smoke.js
```

裝備 V2 測試（需要 Node.js、Python 3.12、Playwright 與 Chromium）：

```sh
node tests/equipment_v2_atomic.js
node tests/equipment_v2_inventory.js
node tests/equipment_v2_inventory_grants.js
node tests/equipment_v2_drop_bridge.js
node tests/equipment_v2_sets.js
python -m http.server 8765
python tests/equipment_v2_e2e.py
```

TS 模組與素材檢查：

```sh
npm install
npm run typecheck
npm run test:equipment && npm run test:gacha && npm run test:audio
python scripts/check_assets.py
python tests/gacha_parity.py   # 需要上面的 http.server
```

## 發行狀態

目前仍在網頁／PWA 預發布驗收階段。正式版本標籤、Release 說明、公開隱私權政策、使用條款、素材授權清單與 iOS／Android 真機驗收尚待完成。詳細狀態請見 [正式發行檢查表](docs/release-readiness.md)。


## Zero-budget production toolchain

The project targets a zero-software-subscription workflow. Recommended tools are optional authoring tools; exported assets are committed locally and the deployed game must not depend on paid SaaS at runtime.

- Artwork and raster editing: Krita / GIMP.
- Vector ornaments and icons: Inkscape.
- UI layout and handoff: Penpot (self-hostable/open source) or local SVG/HTML prototypes.
- Audio editing: Audacity.
- Image optimization: Squoosh; prefer WebP where browser support and transparency quality are acceptable, otherwise optimized PNG.
- Sprite atlases: FreeTexPacker or a reproducible local atlas script.
- Runtime: locally hosted, version-pinned PixiJS and Howler.js only after license and asset-size checks.
- 3D authoring (optional): Blender.
- Font subset generation (optional): Fontmin, using fonts whose licenses explicitly permit web embedding and subsetting.

No paid account, subscription, external runtime CDN, or unlicensed art/audio/font asset is required.
