/* 立繪作者名單。加一行 角色id: '作者名稱' 就會標出來;沒寫的角色不顯示。
 * 出現在:角色詳情(名字下面)、抽到新角色的畫面、設定 → 立繪作者。
 * 名稱照作者給的寫法,英文模式也不翻譯(translate="no")。 */
(function () {
  'use strict';
  const D = globalThis.DC, UI = D.UI, L = D.L;
  const C = D.CREDITS = {
    /* 2026-12-23 投稿 SR 卡 */
    corwin: 'AliceRedsand',
    xiang: '瀾玖♪Lanjo',
    qi: '阿奇',
    lunap: '咿蓁Libi:)',
    umi: 'Kirana',
    nihuai: '夜弦 xian',
    mowei: '金魚',
    yuzaip: '魚仔王子殿下',
    /* 2026-12-23 投稿雙人 SR 卡 */
    candleduo: '敕勒',
    xieduo: '彌谷', yunqi: 'yun',
    miaoyan: '草莓波波',
    anlilith: 'Han',
    wuling: 'Kirana',
    dessert: '金魚',
    waterduo: 'Rose E',
    sinkmoon: '提塔Titta',
    sugarduo: 'QQ軟糖',
    /* 2026-12-23 競賽 R 卡(名稱 = Purenista 顯示名稱) */
    oneira: '∀ꓘ∀',
    llwings: 'LL-海島探險家',
    selina: '馬薇薇',
    tynan: 'Kitzune',
    tilsina: '迷鹿Milu',
    roka: 'YAMIII',
    xinai: '莉熙雅',
    lumi: 'Rose E',
    blackdog: '( ´;⌂;` )',
    nightalice: '❥Miin✰',
  };
  const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
  const of = id => Object.prototype.hasOwnProperty.call(C, id) && C[id] || '';
  const list = () => D.CHARS.filter(c => of(c.id));
  D.creditHTML = id => of(id) ? `<small class="art-by"><i>${L('立繪', 'Art')}</i><span translate="no">${esc(of(id))}</span></small>` : '';
  UI.ACT.artcredits = () => UI.sheet(`<div class="mb-box art-list"><h3>${L('立繪作者', 'Artists')}</h3>
    <p class="sub">${L('感謝大家讓自己的角色加入夢境茶會。', 'Thank you for letting your characters join the tea party.')}</p>
    ${list().map(c => `<div class="set-row"><span>${esc(c.name)}</span><b translate="no">${esc(of(c.id))}</b></div>`).join('')}</div>`);
  const extra0 = UI.settingsExtra;
  UI.settingsExtra = () => (list().length ? `<div class="set-row"><span>🎨 ${L('立繪作者', 'Artists')}</span><button class="pill on" data-act="artcredits">${L('查看', 'View')}</button></div>` : '') + (extra0 ? extra0() : '');
  const st = document.createElement('style');
  st.textContent = '.art-list{padding-bottom:64px}.art-by{display:block;font-size:12px;line-height:1.5;letter-spacing:.04em;color:#e9defc;text-shadow:0 1px 4px #120921;overflow-wrap:anywhere}.art-by i{font-style:normal;opacity:.8;margin-right:.5em}.sc-band .art-by span{display:inline;font-size:inherit;letter-spacing:inherit}';
  document.head.appendChild(st);
})();
