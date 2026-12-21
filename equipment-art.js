/* 裝備圖(2026-12-20)
 * 每件裝備顯示一張圖:有那一套那個部位的正式美術(assets/equipment/sets/<set>/<set>-<slot>.webp)就用它,
 * 還沒有的就用部位圖示(assets/equipment/slots/<slot>.webp)。
 * READY 由 scripts/slice_equipment_sheet.py 切好 6×6 裝備聯絡表後自動改寫;不要手動編輯這兩行標記之間的內容。 */
(function () {
  'use strict';
  const D = (globalThis.DC = globalThis.DC || {});
  // READY-BEGIN
  const READY = {"moonflower": ["head", "necklace", "clothing", "ring", "earrings", "relic"], "ember": ["head", "necklace", "clothing", "ring", "earrings", "relic"], "starmetal": ["head", "necklace", "clothing", "ring", "earrings", "relic"], "rose": ["head", "necklace", "clothing", "ring", "earrings", "relic"], "butterfly": ["head", "necklace", "clothing", "ring", "earrings", "relic"], "whiteTea": ["head", "necklace", "clothing", "ring", "earrings", "relic"], "pzCombo": ["head", "necklace", "clothing", "ring", "earrings", "relic"], "pzTime": ["head", "necklace", "clothing", "ring", "earrings", "relic"], "pzHeart": ["head", "necklace", "clothing", "ring", "earrings", "relic"], "pzColor": ["head", "necklace", "clothing", "ring", "earrings", "relic"], "pzShield": ["head", "necklace", "clothing", "ring", "earrings", "relic"], "pzBoss": ["head", "necklace", "clothing", "ring", "earrings", "relic"], "tpBig": ["head", "necklace", "clothing", "ring", "earrings", "relic"], "tpFever": ["head", "necklace", "clothing", "ring", "earrings", "relic"], "tpCombo": ["head", "necklace", "clothing", "ring", "earrings", "relic"], "tpHeart": ["head", "necklace", "clothing", "ring", "earrings", "relic"], "tpRage": ["head", "necklace", "clothing", "ring", "earrings", "relic"], "tpBoss": ["head", "necklace", "clothing", "ring", "earrings", "relic"], "chTime": ["head", "necklace", "clothing", "ring", "earrings", "relic"], "chLong": ["head", "necklace", "clothing", "ring", "earrings", "relic"], "chRhythm": ["head", "necklace", "clothing", "ring", "earrings", "relic"], "chHeart": ["head", "necklace", "clothing", "ring", "earrings", "relic"], "chFirst": ["head", "necklace", "clothing", "ring", "earrings", "relic"], "chBoss": ["head", "necklace", "clothing", "ring", "earrings", "relic"], "elFire": ["head", "necklace", "clothing", "ring", "earrings", "relic"], "elWater": ["head", "necklace", "clothing", "ring", "earrings", "relic"], "elThunder": ["head", "necklace", "clothing", "ring", "earrings", "relic"], "elWind": ["head", "necklace", "clothing", "ring", "earrings", "relic"], "elIce": ["head", "necklace", "clothing", "ring", "earrings", "relic"], "elGrass": ["head", "necklace", "clothing", "ring", "earrings", "relic"]};
  // READY-END
  const SLOTS = ['head', 'necklace', 'clothing', 'ring', 'earrings', 'relic'];
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const A = D.GearArt = {
    READY, SLOTS,
    slotSrc: slot => SLOTS.includes(slot) ? 'assets/equipment/slots/' + slot + '.webp' : '',
    setSrc: (setId, slot) => (READY[setId] && READY[setId].includes(slot)) ? 'assets/equipment/sets/' + setId + '/' + setId + '-' + slot + '.webp' : '',
    /* item = V2 裝備({ slot, setId, rarity, name }),或只有 { slot } */
    src: item => (item && (A.setSrc(item.setId, item.slot) || A.slotSrc(item.slot))) || '',
    hasSetArt: item => !!(item && A.setSrc(item.setId, item.slot)),
    /* <img>;cls 額外 class,size 像素 */
    img(item, cls, size) {
      const s = A.src(item); if (!s) return '';
      const z = size || 44, real = A.hasSetArt(item);
      return '<img class="gear-art' + (real ? ' set' : ' slot') + (item && item.rarity ? ' r-' + esc(item.rarity) : '') + (cls ? ' ' + esc(cls) : '') + '" src="' + esc(s) + '" alt="' + esc((item && item.name) || '') + '" width="' + z + '" height="' + z + '" loading="lazy" decoding="async">';
    }
  };
  if (typeof document !== 'undefined' && !document.getElementById('gear-art-css')) {
    const st = document.createElement('style'); st.id = 'gear-art-css';
    st.textContent = '.gear-art{display:inline-block;object-fit:contain;border-radius:10px;vertical-align:middle;flex:none;background:radial-gradient(circle at 50% 40%,rgba(255,240,214,.12),rgba(27,14,48,.0) 70%)}' +
      '.gear-art.slot{opacity:.92}.gear-art.set{box-shadow:0 0 0 1px rgba(233,228,241,.45),0 3px 8px rgba(10,4,20,.5)}' +
      '.gear-art.r-UR{box-shadow:0 0 0 1.5px #f0c46a,0 0 10px rgba(240,196,106,.45)}.gear-art.r-SR{box-shadow:0 0 0 1.5px #84a9ff}' +
      '.eqv2-item .gear-art{float:left;margin:2px 10px 4px 0}.eqv2-pick-card .gear-art{display:block;margin:0 auto 4px}' +
      '.eqv2-slot-icon .gear-art{width:100%;height:100%;border-radius:50%}.ev-drop .gear-art{margin-right:6px}' +
      '.eqv2-item-detail .gear-art{display:block;margin:0 auto 6px}';
    (document.head || document.documentElement).appendChild(st);
  }
})();
