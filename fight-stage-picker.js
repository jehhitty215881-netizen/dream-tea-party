/* Dream Tea Party: dedicated stage + battle-mode picker, and centered character-card art.
   Keeps existing battle engines and save format intact. */
(function () {
  'use strict';
  function install() {
    const D = window.DC, UI = D && D.UI;
    if (!D || !UI || !UI.ACT || !D.Game) return false;

    // Crop overrides are scoped to the two full card portraits in CSS below;
    // do not mutate shared art metadata used by hero art or face thumbnails.

    if (!document.getElementById('fight-picker-style')) {
      const style = document.createElement('style');
      style.id = 'fight-picker-style';
      style.textContent = `
        /* Use the isolated full-body portrait assets, not the square source
           artwork. "cover" cropped the wings, red eye-side hair and lower body. */
        .card[data-id="nightwing"] > .card-art{
          background-image:url("./img/cut/nightwing.016faf12.webp")!important;
          background-size:contain!important;
          background-position:center bottom!important;
          background-repeat:no-repeat!important;
          background-color:#463d50!important;
        }
        .card[data-id="heartgoth"] > .card-art{
          background-image:url("./img/cut/heartgoth.f3381c84.webp")!important;
          background-size:contain!important;
          background-position:center bottom!important;
          background-repeat:no-repeat!important;
          background-color:#453c4f!important;
        }
        .card[data-id="petalboy"] > .card-art{
          background-image:url("./img/cut/petalboy.0d8339ec.webp")!important;
          background-size:contain!important;
          background-position:50% bottom!important;
          background-repeat:no-repeat!important;
          background-color:#453c4f!important;
        }
        /* Home hero: wide illustrated panel with a dedicated right-side shortcut rail. */
        #s-home .hero-wrap{
          position:relative;isolation:isolate;overflow:hidden;
          width:min(92vw,900px);aspect-ratio:1.82;margin:18px auto 0;
          border:4px solid #efd394;border-radius:34px;
          background:radial-gradient(ellipse at 42% 35%,#76517e 0%,#3a244d 56%,#21142f 100%);
          box-shadow:0 12px 30px #08041199,inset 0 0 0 3px #fff2,inset 0 0 28px #f4d49a22;
        }
        #s-home .hero-wrap::before{
          content:"";position:absolute;inset:8px;border:1.5px solid #f4dfb5aa;
          border-radius:25px;background:linear-gradient(115deg,#fff1 0%,transparent 36%,#160c2822 100%);
          filter:none;pointer-events:none;z-index:3;
        }
        #s-home .hero-art{
          position:absolute;inset:0 23% 0 0!important;
          display:block;border:0!important;border-radius:0!important;
          box-shadow:none!important;opacity:0;z-index:1;
          background-repeat:no-repeat!important;
          background-size:cover!important;
          background-position:center center!important;
        }
        #s-home .hero-art.on{opacity:1!important;z-index:2}
        #s-home .hero-art.ph{display:grid;place-items:center}
        #s-home .hero-art .hero-name{display:none}
        #s-home .side-btns{
          top:0;right:0;bottom:0;width:23%;padding:8px;
          display:flex;flex-direction:column;justify-content:stretch;gap:8px;
          border-left:2px solid #e8c98d;background:linear-gradient(180deg,#38234deF,#21132fee);
          z-index:5;
        }
        #s-home .sbtn{
          width:100%;height:auto;min-height:0;flex:1;
          border:1.5px solid #efd394;border-radius:24px;
          background:linear-gradient(145deg,#563967,#2a193e 78%);
          box-shadow:inset 0 1px 0 #fff4,0 4px 12px #08041166;
          gap:4px;color:#fff0df;
        }
        #s-home .sbtn .si{font-size:clamp(22px,5vw,38px);line-height:1.1;filter:drop-shadow(0 3px 4px #0008)}
        #s-home .sbtn small{font-size:clamp(10px,2.4vw,15px);font-weight:800;line-height:1.2;opacity:1}
        #s-home .sbtn:active{transform:scale(.97);filter:brightness(1.15)}
        @media(max-width:420px){
          #s-home .hero-wrap{width:92vw;aspect-ratio:1.55;border-width:3px;border-radius:26px}
          #s-home .hero-wrap::before{inset:6px;border-radius:19px}
          #s-home .hero-art{inset:0 25% 0 0!important;background-size:cover!important;background-position:center center!important}
          #s-home .side-btns{width:25%;padding:6px;gap:6px}
          #s-home .sbtn{border-radius:17px}
          #s-home .sbtn .si{font-size:25px}
          #s-home .sbtn small{font-size:11px}
        }
        .fight-picker{width:min(92vw,430px);max-height:min(88dvh,760px);overflow:auto;
          padding:22px 18px calc(20px + env(safe-area-inset-bottom,0px));
          border:1px solid rgba(240,211,154,.8);border-radius:24px;
          background:radial-gradient(ellipse at 50% 0%,#68477c 0%,transparent 58%),linear-gradient(180deg,#38234d,#1b1028);
          box-shadow:0 18px 55px #080411cc,inset 0 1px 0 #fff5;color:#fff0df}
        .fight-picker h2{margin:0;text-align:center;font-size:22px;letter-spacing:.14em}
        .fight-picker .fp-sub{margin:5px 0 18px;text-align:center;color:#ebe0ff;font-size:12px}
        .fight-picker .fp-section{margin:15px 0 8px;color:#f2edfa;font-size:13px;font-weight:800;letter-spacing:.12em}
        .fight-picker .fp-stage{display:grid;grid-template-columns:42px 1fr 42px;gap:10px;align-items:center}
        .fight-picker .fp-arrow{height:42px;border:1px solid #e9e4f1;border-radius:50%;background:#ffffff18;font-size:22px}
        .fight-picker .fp-stage-info{padding:13px 10px;border:1px solid #e9e4f188;border-radius:16px;background:#1b102d99;text-align:center}
        .fight-picker .fp-stage-info b{display:block;font-size:21px}
        .fight-picker .fp-stage-info span{display:block;margin-top:4px;color:#ebe0ff;font-size:12px;line-height:1.5}
        .fight-picker .fp-modes{display:grid;grid-template-columns:1fr 1fr;gap:9px}
        .fight-picker .fp-mode{min-height:76px;padding:11px 8px;border:1px solid #e9e4f166;border-radius:15px;background:#ffffff12;text-align:left}
        .fight-picker .fp-mode b{display:block;font-size:14px}
        .fight-picker .fp-mode small{display:block;margin-top:4px;color:#ede3ff;font-size:11px;line-height:1.4}
        .fight-picker .fp-mode.on{border:2px solid #f3c6df;background:linear-gradient(145deg,#6b578d,#4c3870);box-shadow:0 0 0 2px #e9a9cc33,inset 0 1px 0 #fff5}
        .fight-picker .fp-actions{display:flex;gap:10px;margin-top:20px}
        .fight-picker .fp-actions .btn{flex:1;min-height:48px}
        .fight-picker .fp-actions .primary{font-weight:900}
        @media(max-width:360px){.fight-picker{padding:18px 13px}.fight-picker .fp-modes{gap:7px}.fight-picker .fp-mode{padding:9px 7px}}
      `;
      document.head.appendChild(style);
    }

    const labels = {
      puzzle: ['🔮 轉珠戰鬥', '拖曳珠子消除連擊，依角色屬性攻擊。'],
      auto: ['⚔ 自動戰鬥', '角色依速度輪流行動，可手動施放大招。'],
      chain: ['🔗 連線玩法', '限時連起同色珠子，時間到後全隊攻擊。'],
      tap: ['👆 點消玩法', '點擊相連同色珠子消除，每回合可點三次。']
    };
    const modes = ['puzzle','auto','chain','tap'];
    let picker = null, pickedStage = 1, pickedMode = 'puzzle';

    function pickerHTML() {
      const g = D.Game, n = pickedStage, st = D.makeStage(n), rw = g.reward(st);
      const rec = D.recShow ? D.recShow(n) : D.recLv(n);
      const boss = st.boss ? '・首領關' : '';
      return `<div class="fight-picker">
        <h2>選擇關卡與玩法</h2>
        <div class="fp-sub">確認挑戰關卡與戰鬥方式後，才會進入戰鬥</div>
        <div class="fp-section">✦ 挑戰關卡</div>
        <div class="fp-stage">
          <button class="fp-arrow" data-act="fightpick-stage" data-d="-1" aria-label="上一關">‹</button>
          <div class="fp-stage-info" data-act="fightpick-map" role="button" tabindex="0" aria-label="${D.L('選擇關卡', 'Choose a stage')}"><b>第 ${n} 關</b><em class="stg-more">${D.L('選關', 'Stages')} ▾</em><span>${st.waves.length} 波${boss}<br>建議 Lv.${rec}<br>🪙 ${rw.gold}　・　💎 ${rw.gems}${rw.first ? '（首通）' : ''}</span></div>
          <button class="fp-arrow" data-act="fightpick-stage" data-d="1" aria-label="下一關">›</button>
        </div>
        ${D.Teams && D.Teams.barHTML ? D.Teams.barHTML(true) : ''}
        <div class="fp-section">✦ 選擇玩法</div>
        <div class="fp-modes">${modes.map(m => { const lk = D.First && D.First.locked(m); return `<button class="fp-mode${pickedMode === m ? ' on' : ''}${lk ? ' lock' : ''}" data-act="fightpick-mode" data-m="${m}"><b>${lk ? labels[m][0].replace(/^\S+/, '🔒') : labels[m][0]}</b><small>${lk ? D.L(`通過第 ${D.First.MODES_AT} 關開放`, `Opens after stage ${D.First.MODES_AT}`) : labels[m][1]}</small></button>`; }).join('')}</div>
        <div class="fp-two">${D.Rhythm && !(D.First && D.First.locked('auto')) ? `<button class="fp-mode fp-rh" data-act="rhythm"><b>♪ ${D.L('節奏舞台', 'Rhythm Stage')}</b></button>` : ''}${D.WB && D.WB.title && !(D.First && D.First.hide()) ? `<button class="fp-mode fp-rh" data-act="weekly"><b>${D.WB.title()}</b></button>` : ''}</div>
        <div class="fp-actions">
          <button class="btn" data-act="fightpick-cancel">返回</button>
          <button class="btn primary" data-act="fightpick-confirm">確認出戰</button>
        </div>
      </div>`;
    }
    function redraw() { if (picker && picker.isConnected) picker.innerHTML = pickerHTML(); }
    function openPicker() {
      if (D.First && D.First.fight()) return;   // 新手第一場:直接帶進點消第 1 關
      const g = D.Game;
      pickedStage = g.prog().sel;
      pickedMode = modes.includes(g.s.mode) ? g.s.mode : 'puzzle';
      if (D.First && D.First.locked(pickedMode)) { pickedMode = 'tap'; pickedStage = g.prog('tap').sel; }
      picker = UI.overlay(pickerHTML(), 'center', () => { picker = null; });
    }

    UI.fightRedraw = redraw;   // 隊伍存檔切換後重畫
    // Replace the old direct-start handler: the first tap now only opens this picker.
    UI.ACT.fight = openPicker;
    UI.ACT.fightpick = function () {};
    UI.ACT['fightpick-stage'] = function (d) {
      // 關卡上限必須依目前選中的玩法計算，不能沿用上一個玩法的上限。
      pickedStage = Math.max(1, Math.min(D.Game.maxStage(pickedMode), pickedStage + (+d.d || 0)));
      redraw();
    };
    UI.ACT['fightpick-map'] = function () { UI.stageMap(pickedMode, pickedStage, n => { pickedStage = n; redraw(); }); };
    UI.ACT['fightpick-mode'] = function (d) {
      if (D.First && D.First.locked(d.m)) return UI.toast(D.L(`先過第 ${D.First.MODES_AT} 關就會開放`, `Clear stage ${D.First.MODES_AT} to open this mode`));
      if (modes.includes(d.m) && d.m !== pickedMode) {
        pickedMode = d.m;
        // 切換玩法時載入該玩法自己的選擇關卡，不沿用其他玩法的關卡。
        pickedStage = D.Game.prog(pickedMode).sel;
      }
      redraw();
    };
    UI.ACT['fightpick-cancel'] = function () {
      if (picker) UI.close(picker);
    };
    UI.ACT['fightpick-confirm'] = function () {
      const g = D.Game, n = pickedStage, m = pickedMode;
      // 切換玩法後才取得該玩法的進度物件，避免把關卡寫入上一個玩法。
      g.s.mode = m;
      const modeProgress = g.prog();
      modeProgress.sel = n;
      g.save();
      if (picker) UI.close(picker);
      picker = null;
      if (m === 'auto') D.BattleUI.start(n);
      else D.PuzzleUI.start(n, null, m === 'puzzle' ? 'drag' : m);
    };
    return true;
  }

  function boot() {
    if (install()) return;
    let tries = 0;
    const wait = setInterval(() => {
      if (install() || ++tries > 40) clearInterval(wait);
    }, 50);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot, { once: true });
  else boot();
})();
