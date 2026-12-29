/* 夢境茶會 — 元素反應(DC.Elem)
 *
 * 六種元素 = 六種屬性珠:♦紅炎 ✦藍潮 ☾金雷 ♣紫風 ♠暗霜 ♥愛心花。2026-12-21 起角色的屬性珠照元素重配(index.html ORB_OF),
 * 花系角色的屬性珠是愛心:消愛心時回血,花系角色也出手。每人另有一句元素天賦(TRAIT)。愛心本身不再掛花(D.Elem.heartGrass 可打開舊規則)。
 * 打中敵人會掛上「附著」(風不會附著);下一種會起反應的元素打上去,就消耗附著、觸發反應:
 *   沸茶(炎+潮)、糖融(炎+霜):這一下 ×1.5
 *   煙花(炎+雷):全體敵人追加 35% 傷害
 *   糖封(潮+霜):敵人行動延後 1 回合(同一隻 2 回合內只會被封一次),下一次受到的傷害 +20%
 *   月漣(潮+雷):2 回合持續傷害,每回合 = 這一下的 25%
 *   夢旋(風+炎/潮/雷/霜):把那種元素擴散到其他敵人身上,全體追加 25% 傷害
 *   玫焰(花+炎):3 回合持續傷害,每回合 = 這一下的 20%
 *   花香(花+潮):這一下 ×1.3,隊伍回復 3% 最大生命,下一回合攻擊 +10%
 * 首領 / 精英帶「元素護盾」:盾沒破之前打不到生命;能跟盾起反應的元素打盾 ×2、風 ×1.5、同元素 ×0.25、其他 ×0.6。
 * 怪物攻擊也帶元素:掛在我方身上,下一個能反應的元素打過來就觸發(傷害 ×1.3 / 凍結 = 下回合時間 -1.5 秒 / 感電・燃花 = 隊伍持續傷害)。
 * 消愛心(回血)會洗掉我方身上的附著。
 * 轉珠 / 連線 / 點消共用 Puzzle 引擎,自動戰鬥是 Battle 引擎;兩邊都在這裡掛上去,核心檔案只加了顯示用的幾行。
 * D.ELEM_OFF = true 可以整個關掉(測試用)。 */
(function () {
  'use strict';
  const D = window.DC = window.DC || {};

  const EL = {
    fire: { name: '炎', en: 'Flame', icon: '🔥', color: '#ff6a4d' },
    water: { name: '潮', en: 'Tide', icon: '💧', color: '#4ea8ff' },
    thunder: { name: '雷', en: 'Thunder', icon: '⚡', color: '#ffc94a' },
    wind: { name: '風', en: 'Wind', icon: '🌀', color: '#7fe0c8' },
    ice: { name: '霜', en: 'Frost', icon: '❄', color: '#a8d8ff' },
    grass: { name: '花', en: 'Bloom', icon: '🌸', color: '#ff8fc0' }
  };
  const ORB_EL = ['fire', 'water', 'thunder', 'wind', 'ice', 'grass'];   // 珠子編號 0~5 → 元素(毒珠 6 沒有元素)
  const R = {
    steam: { name: '沸茶', en: 'Brew', mult: 1.5 },
    melt: { name: '糖融', en: 'Glaze', mult: 1.5 },
    blast: { name: '煙花', en: 'Fireworks', mult: 1, aoe: 0.35 },
    freeze: { name: '糖封', en: 'Sugarlock', mult: 1, freeze: true, vuln: 0.2 },
    shock: { name: '月漣', en: 'Ripple', mult: 1, dot: 0.15, turns: 2 },
    swirl: { name: '夢旋', en: 'Whirl', mult: 1, aoe: 0.25, spread: true },
    blaze: { name: '玫焰', en: 'Rosefire', mult: 1, dot: 0.12, turns: 3 },
    bloom: { name: '花香', en: 'Blossom', mult: 1.0, heal: 0.03, atkUp: 0.10 }
  };
  const PAIR = { 'fire+water': 'steam', 'fire+ice': 'melt', 'fire+thunder': 'blast', 'ice+water': 'freeze', 'thunder+water': 'shock', 'fire+grass': 'blaze', 'grass+water': 'bloom' };
  const SWIRLABLE = new Set(['fire', 'water', 'thunder', 'ice']);

  /** 附著元素 aura 被元素 hit 打到:回傳反應 id,沒反應回傳 null */
  function react(aura, hit) {
    if (!aura || !hit || aura === hit) return null;
    if (hit === 'wind' || aura === 'wind') { const o = hit === 'wind' ? aura : hit; return SWIRLABLE.has(o) ? 'swirl' : null; }
    return PAIR[[aura, hit].sort().join('+')] || null;
  }
  /** 元素打元素護盾的倍率 */
  function shieldMul(shEl, hit) {
    if (!hit) return 0.6;
    if (hit === shEl) return 0.25;
    if (hit === 'wind') return SWIRLABLE.has(shEl) ? 1.5 : 0.6;
    return react(shEl, hit) ? 2 : 0.6;
  }
  /** 怪物外觀 → 元素:屬性型(火 / 冰 / 暗)優先,其他看種族 */
  const FAM_EL = { beast: 'wind', plant: 'grass', ghost: 'thunder', golem: 'ice', dragon: 'fire', fairy: 'water' };
  function skinEl(skin) {
    if (!skin) return null;
    const [fam, kind] = String(skin).split('-');
    if (kind === 'fire') return 'fire';
    if (kind === 'ice') return 'ice';
    if (kind === 'dark') return 'thunder';
    return FAM_EL[fam] || null;
  }
  /* ---------------- 角色元素 + 元素天賦(2026-12-21) ----------------
   * 元素看角色本身(外型、技能、原本的屬性描述),不再直接照珠子顏色。轉珠仍然是「消哪種珠子、哪個角色出手」,
   * 出手打下去帶的是角色自己的元素。每個角色另外有一句「元素天賦」。 */
  const CHAR_EL = {
    crimson: 'fire', heartgoth: 'fire', imp: 'fire', lovesick: 'fire', hanatati: 'fire', tatiduo: 'fire', xingyu: 'fire',
    mermaid: 'water', bluerose: 'water', mushroom: 'water', witch: 'water', tita: 'water',
    moon: 'thunder', qiqi: 'thunder', qqxmas: 'thunder', stardeer: 'thunder', idolduo: 'thunder', steam: 'thunder',
    dreameater: 'wind', magician: 'wind', yanran: 'wind', bookstore: 'wind', butterfly: 'wind', nightwing: 'wind',
    clockgoth: 'ice', blackcat: 'ice', candy: 'ice', alice: 'ice', bluebox: 'ice', tang: 'ice',
    petalboy: 'grass', rosegoth: 'grass', bouquet: 'grass', violetring: 'grass', glassbox: 'grass',
    selina: 'fire', oneira: 'water', xinai: 'water', tynan: 'thunder', lumi: 'thunder', llwings: 'wind', roka: 'ice', blackdog: 'ice', tilsina: 'grass', nightalice: 'grass',
    mowei: 'fire', qi: 'water', yuzaip: 'water', xiang: 'thunder', umi: 'wind', lunap: 'wind', corwin: 'ice', nihuai: 'grass',
    waterduo: 'water', sugarduo: 'thunder', wuling: 'wind', candleduo: 'fire', xieduo: 'ice', yunqi: 'wind', miaoyan: 'water', anlilith: 'grass', sinkmoon: 'ice', dessert: 'grass'   // 2026-12-23 競賽 R 卡
  };
  /* rx = 自己觸發這些反應時效果 +v;any = 自己觸發的所有反應 +v;sh = 打元素護盾 +sh;heal = 自己觸發反應時全隊回復 heal(每回合一次) */
  const TRAIT = {
    xieduo: { any: 0.2, t: ['華服千變:換一套衣裳,每種反應都合適', 'A gown for every occasion, and for every reaction'] },
    yunqi: { heal: 0.02, t: ['雲朵帶起風時替隊伍回血', 'Clouds on the wind heal the team'] },
    miaoyan: { rx: ['steam'], v: 0.5, t: ['水與火碰在一起,茶就沸騰了', 'Water meets fire and the tea boils over'] },
    anlilith: { rx: ['bloom', 'blaze'], v: 0.3, t: ['藍玫瑰泡成茶,紅玫瑰燃成焰', 'Blue roses steep into tea, red roses burst into flame'] },
    candleduo: { rx: ['melt', 'blaze'], v: 0.3, t: ['兩盞燭火一起燒得更旺', 'Two candles burn brighter together'] },
    wuling: { rx: ['swirl'], v: 0.5, t: ['沉星的羽翼帶起夢旋', 'Sinking-star wings stir a whirl'] },
    dessert: { rx: ['bloom'], v: 0.5, t: ['野餐要配一壺花茶', 'A picnic needs a pot of flower tea'] },
    waterduo: { rx: ['freeze', 'bloom'], v: 0.3, t: ['水鏡映出冰與花', 'The water mirror reflects frost and flowers'] },
    sinkmoon: { any: 0.2, t: ['天秤兩端,反應更強', 'Both sides of the scale strengthen reactions'] },
    sugarduo: { rx: ['shock', 'blast'], v: 0.3, t: ['霓虹電流一碰就亮', 'Neon current lights up at a touch'] },
    qi: { rx: ['shock'], v: 0.5, t: ['月亮牽動每一圈漣漪', 'The moon pulls every ripple'] },
    umi: { rx: ['swirl'], v: 0.5, t: ['機車尾流捲起夢旋', 'The bike\'s slipstream whips up a whirl'] },
    lunap: { heal: 0.02, t: ['星月魔法起風時替隊伍回血', 'Star-moon winds heal the team'] },
    corwin: { rx: ['freeze'], v: 0.5, t: ['鎖鏈把對手封得更牢', 'The chains seal foes tighter'] },
    yuzaip: { heal: 0.02, t: ['潮水漲起時替隊伍回血', 'The rising tide heals the team'] },
    mowei: { rx: ['blast'], v: 0.5, t: ['花宴一定要有煙花', 'No flower party without fireworks'] },
    nihuai: { any: 0.2, t: ['蝴蝶把每種反應都帶得更遠', 'Butterflies carry every reaction further'] },
    xiang: { rx: ['blast', 'shock'], v: 0.3, t: ['星光落下,煙花與漣漪一起亮', 'Falling stars light fireworks and ripples'] },
    oneira: { rx: ['freeze'], v: 0.4, t: ['夢裡的時間會結冰', 'Time freezes over in her dreams'] },
    llwings: { rx: ['swirl'], v: 0.4, t: ['黑白雙翼颳起夢旋', 'Black and white wings stir up a whirl'] },
    selina: { rx: ['blaze'], v: 0.5, t: ['紅蘋果燃成玫焰', 'Red apples burn into Rosefire'] },
    tynan: { rx: ['blast'], v: 0.4, t: ['剪刀擦出的火花', 'Sparks off the scissors'] },
    tilsina: { rx: ['blaze', 'bloom'], v: 0.3, t: ['黑兔把花和火都縫進布偶', 'The rabbit is stitched with flower and flame'] },
    roka: { rx: ['melt'], v: 0.4, t: ['黑紗蓋住的糖霜會融得更快', 'Frost melts faster under the black veil'] },
    xinai: { heal: 0.02, t: ['幽靈悄悄替隊伍回血', 'A quiet ghost heals the team'] },
    lumi: { heal: 0.02, t: ['蝴蝶落下時替隊伍回血', 'Her butterflies heal the team'] },
    blackdog: { sh: 0.5, t: ['什麼盾都想咬一口', 'No shield is safe from a curious bite'] },
    nightalice: { rx: ['bloom'], v: 0.5, t: ['巡房時順手泡一壺花茶', 'She brews flower tea on her rounds'] },
    crimson: { rx: ['melt', 'steam'], v: 0.4, t: ['玫瑰之刺遇上冰與水會更痛', 'The rose thorn bites harder on frost and tide'] },
    heartgoth: { rx: ['blaze'], v: 0.5, t: ['詛咒的心燃成玫焰', 'Cursed hearts burn into Rosefire'] },
    imp: { rx: ['blast'], v: 0.5, t: ['惡作劇最愛放煙花', 'Pranks are best with fireworks'] },
    lovesick: { rx: ['steam'], v: 0.5, t: ['辣到讓茶沸騰', 'Hot enough to boil the tea'] },
    hanatati: { rx: ['blast'], v: 0.4, t: ['單點引爆,連煙花一起炸', 'Detonations set off fireworks too'] },
    tatiduo: { any: 0.2, t: ['紅藍聯動,什麼反應都接得上', 'Red and blue in sync: any reaction lands'] },
    xingyu: { heal: 0.02, t: ['彼岸花綻放時替隊伍回血', 'Spider lilies bloom and heal the team'] },
    mermaid: { heal: 0.02, t: ['潮汐反應時替隊伍回血', 'The tide heals the team as it reacts'] },
    bluerose: { rx: ['bloom'], v: 0.5, t: ['藍玫瑰泡進花茶', 'Blue roses steep into the tea'] },
    mushroom: { rx: ['steam'], v: 0.4, t: ['午後茶會的熱茶', 'Hot tea for the afternoon party'] },
    witch: { rx: ['freeze'], v: 0.4, t: ['月光魔藥把對手封住', 'Moon potion seals the foe'] },
    tita: { rx: ['shock'], v: 0.5, t: ['茶會審判掀起漣漪', 'The tea-party verdict sends ripples'] },
    moon: { heal: 0.02, t: ['月光雷電落下時替隊伍回血', 'Moonlit thunder heals the team'] },
    qiqi: { rx: ['blast', 'shock'], v: 0.3, t: ['星月照亮煙花和漣漪', 'Star and moon light up fireworks and ripples'] },
    qqxmas: { rx: ['blast'], v: 0.4, t: ['聖誕星光煙火秀', 'A Christmas starlight show'] },
    stardeer: { any: 0.2, t: ['星鹿的祝福讓每種反應都更強', 'The star deer blesses every reaction'] },
    idolduo: { rx: ['blast'], v: 0.4, t: ['舞台煙火', 'Stage fireworks'] },
    steam: { sh: 0.5, t: ['機械齒輪專拆元素護盾', 'Gears pry element shields apart'] },
    dreameater: { rx: ['swirl'], v: 0.4, t: ['吞下的夢捲成夢旋', 'Eaten dreams whirl out again'] },
    magician: { rx: ['swirl'], v: 0.4, t: ['撲克牌風暴捲起元素', 'The card storm whips up elements'] },
    yanran: { any: 0.2, t: ['一暗一亮,反應更強', 'Dark and light make every reaction stronger'] },
    bookstore: { rx: ['swirl'], v: 0.4, t: ['書頁把元素吹向全體', 'Flying pages carry elements to all'] },
    butterfly: { heal: 0.02, t: ['蝶舞起風時替隊伍回血', 'Butterfly wind heals the team'] },
    nightwing: { sh: 0.5, t: ['黑翼撕開元素護盾', 'Black wings tear element shields'] },
    clockgoth: { rx: ['freeze'], v: 0.5, t: ['把時間凍成糖封', 'Freezes time into a Sugarlock'] },
    blackcat: { rx: ['melt'], v: 0.4, t: ['黑影融化糖霜', 'Shadows melt the frost'] },
    candy: { heal: 0.02, t: ['冰糖祝福替隊伍回血', 'Sugar blessing heals the team'] },
    alice: { rx: ['freeze'], v: 0.4, t: ['被寫好的命運:封住', 'A written fate: sealed'] },
    bluebox: { rx: ['melt'], v: 0.4, t: ['收藏箱裡的冰糖', 'Sugar crystals from the collection box'] },
    tang: { sh: 0.5, t: ['墨水滲透元素護盾', 'Ink seeps through element shields'] },
    petalboy: { rx: ['bloom'], v: 0.5, t: ['白花泡成花香', 'White petals steep into Blossom'] },
    rosegoth: { rx: ['blaze'], v: 0.5, t: ['荊棘燃成玫焰', 'Thorns burn into Rosefire'] },
    bouquet: { any: 0.2, t: ['花粉讓每種反應都更香', 'Pollen sweetens every reaction'] },
    violetring: { rx: ['bloom'], v: 0.4, t: ['紫花香氣', 'Violet scent'] },
    glassbox: { heal: 0.02, t: ['肉桂花茶替隊伍回血', 'Cinnamon tea heals the team'] }
  };
  /* 元素特性(2026-12-21):同元素的角色共用,「自己觸發反應時」發動。讓每個元素玩起來不一樣。 */
  const EL_PASSIVE = {
    fire: { name: ['餘燼', 'Embers'], text: ['觸發反應後,目標下一次受到的傷害 +15%', 'after a reaction the target takes +15% from the next hit'] },
    water: { name: ['回潮', 'Undertow'], text: ['觸發反應後,目標身上重新留下潮,可以馬上再起一次反應', 'after a reaction Tide stays on the target, ready for another'] },
    thunder: { name: ['連鎖', 'Chain'], text: ['觸發反應後,電流跳到另一個敵人,造成 30% 傷害', 'after a reaction lightning jumps to another enemy for 30%'] },
    wind: { name: ['回旋', 'Backdraft'], text: ['觸發夢旋時,捲起的元素再打目標一下(30%)', 'Whirl hits the target once more for 30%'] },
    ice: { name: ['寒心', 'Frostheart'], text: ['觸發反應後,自己攻擊 +20%,持續 2 回合', 'after a reaction your attack +20% for 2 turns'] },
    grass: { name: ['花蔭', 'Bower'], text: ['觸發反應後,全隊受到的傷害 -15%,持續 1 回合', 'after a reaction the team takes -15% damage for 1 turn'] }
  };
  const idOf = u => u && (u.cid || u.id || (u.spec && (u.spec.cid || u.spec.id)));
  const charEl = id => (D.PZ && D.PZ.orbOf && D.charById && D.charById[id] ? ORB_EL[D.PZ.orbOf(id)] : CHAR_EL[id]) || null;   // 屬性珠就是元素(index.html ORB_OF);沒有遊戲本體時(測試)看 CHAR_EL
  const traitOf = u => TRAIT[idOf(u)] || null;
  const L = (zh, en) => (D.L ? D.L(zh, en) : zh);
  const elName = el => (EL[el] ? L(EL[el].name, EL[el].en) : '');
  const rName = r => (R[r] ? L(R[r].name, R[r].en) : '');
  function traitText(id) {
    const t = TRAIT[id]; if (!t) return '';
    const pct = x => Math.round(x * 100) + '%';
    const eff = t.rx ? L(`自己觸發${t.rx.map(r => rName(r)).join('、')}時,反應效果 +${pct(t.v)}`, `${t.rx.map(r => rName(r)).join(' / ')} you trigger: +${pct(t.v)} effect`)
      : t.any ? L(`自己觸發的所有反應效果 +${pct(t.any)}`, `+${pct(t.any)} to every reaction you trigger`)
      : t.sh ? L(`打元素護盾的傷害 +${pct(t.sh)}`, `+${pct(t.sh)} damage to element shields`)
      : L(`自己觸發反應時,全隊回復 ${pct(t.heal)} 生命(每回合一次)`, `When you trigger a reaction the team heals ${pct(t.heal)} (once a turn)`);
    return { flavor: L(t.t[0], t.t[1]), eff };
  }
  /** 隊伍能打出的反應(看隊伍裡的元素兩兩配對) */
  function teamReactions(ids) {
    const els = [...new Set((ids || []).map(charEl).filter(Boolean))], out = new Set();
    for (const a of els) for (const b of els) { const r = react(a, b); if (r) out.add(r); }
    return { els, rx: Object.keys(R).filter(r => out.has(r)) };
  }

  /* ---------------- 怪物:元素 + 首領 / 精英的元素護盾 ---------------- */
  function dressStage(stage) {
    if (!stage || !Array.isArray(stage.waves) || stage._elem) return stage;
    const force = D.Elem && D.Elem._force;
    if (force) stage.waves.forEach(w => (w || []).forEach(e => { if (e) e.el = force; }));
    const last = stage.waves.length - 1;
    stage.waves.forEach((w, wi) => (w || []).forEach(e => {
      if (!e) return;
      e.el = e.el || skinEl(e.skin);
      const elite = wi === last && !e.boss;
      if (e.el && (e.boss || elite) && !e.shield && !e.barrier && !e.eshield) e.eshield = { el: e.el, pct: e.boss ? 0.25 : 0.15 };
      // 元素秘境的首領 = 「元素首領」:名字帶元素、元素護盾 35%,而且一定有盾(就算原本有別種盾也換成元素護盾)
      if (force && e.boss) { e.eshield = { el: force, pct: 0.35 }; e.shield = null; e.barrier = null; if (!e._elBoss) { e._elBoss = true; e.name = elName(force) + L('之主・', ' Lord · ') + e.name; } }
    }));
    stage._elem = true; return stage;
  }
  const wrapMaker = (obj, key) => {
    const f = obj && obj[key]; if (typeof f !== 'function' || f._elem) return;
    const g = function () { return dressStage(f.apply(this, arguments)); }; g._elem = true;
    for (const k of Object.keys(f)) g[k] = f[k];
    obj[key] = g;
  };


  /* ---------------- 裝備:元素套裝、反應傷害副屬性、通用套裝的反應效果(2026-12-21) ----------------
   * 元素套裝 2 件:穿的人是這個元素 → 自身傷害 +15%(花套:回復力 +20%);4 件:自身觸發、有這個元素參與的反應效果 +40%
   *   (花套 4 件:隊伍裡有人穿就算,因為花是消愛心掛上的)。
   * 反應效果 +X%:倍率的「多出來的部分」、追加傷害、持續傷害、回復、糖封易傷、花香攻擊都 ×(1 + X)。
   * 通用套裝 4 件順便加一條反應效果:月影=觸發反應也加攻、赤焰=玫焰/月漣持續傷害 +30%、星月=反應效果 +20%、
   *   薔薇=受到怪物元素反應傷害 -30%、幻蝶=糖封多延後 1 回合、白茶=花香回復 ×2。 */
  const SET_OF_EL = { fire: 'elFire', water: 'elWater', thunder: 'elThunder', wind: 'elWind', ice: 'elIce', grass: 'elGrass' };
  const sbOf = u => (u && (u.setBonuses || (u.spec && u.spec.setBonuses))) || {};
  const rdOf = u => (u && (u.reactDmg != null ? u.reactDmg : u.spec && u.spec.reactDmg)) || 0;
  function ownElBoost(u, el) { const k = SET_OF_EL[el]; return k && sbOf(u)[k + '2'] ? 1.2 : 1; }
  /** 反應效果加成:u = 觸發的角色(花 = null),team = 我方全部,a / b = 參與的兩個元素 */
  function hasEl4(u, a, b, team) {
    return [a, b].some(el => { const k = SET_OF_EL[el]; return k && sbOf(u)[k + '4']; });
  }
  function reactPower(u, team, a, b, r, bt) {
    let p = 1 + rdOf(u) + (D.UrMech ? D.UrMech.power(bt) : 0);
    const sb = sbOf(u);
    for (const el of [a, b]) { const k = SET_OF_EL[el]; if (!k) continue; if (sb[k + '4']) { p += 0.8; break; } }
    if (sb.starmetal4) p += 0.2;
    const t = traitOf(u); if (t && r) { if (t.any) p += t.any; else if (t.rx && t.rx.includes(r)) p += t.v; }   // 角色元素天賦
    return p;
  }
  function scaled(rx, p, u, team) {
    const o = Object.assign({}, rx);
    if (o.mult > 1) o.mult = 1 + (o.mult - 1) * p;
    if (o.aoe) o.aoe *= p; if (o.dot) o.dot *= p * (sbOf(u).ember4 ? 1.15 : 1); if (o.heal) o.heal *= p * ((team || []).some(x => sbOf(x).whiteTea4) ? 2 : 1);
    if (o.vuln) o.vuln *= p; if (o.atkUp) o.atkUp *= p;
    o.delay = 1; if (o.vuln && sbOf(u).butterfly4) o.vuln *= 2;   // 幻蝶 4 件:糖封的易傷加倍(原本是多延後 1 回合,點消太強)
    return o;
  }
  /* 元素平衡修正(2026-12-21):加入元素反應後重新模擬,偏離太多的角色調整攻擊 / 生命(技能傷害、回復跟著攻擊走)。
   * 潮元素能配炎(沸茶)、霜(糖封)、雷(月漣)、愛心的花(花香)四種反應,最吃香;純靠特定隊友的角色(引爆、治療)變弱。 */
  /* 2026-12-21 全角色平衡:各模式模擬,UR 低於前 10 名 / ×1.2 的拉到 T1 以上;其他角色倍率 < 0.65 的攻擊上修、> 1.75 的小砍;
   * 點消的 UR 主要靠生命(活下來才有效);自動戰鬥倍率是相對值,主C 在自動裡天生比較低。 */
  const TUNE0 = { xieduo: { auto: { atk: 2.10, hp: 1.38 }, puzzle: { atk: 3.67, hp: 1.94 }, chain: { atk: 5.01, hp: 2.62 }, tap: { atk: 6.05, hp: 2.82 } }, yunqi: { auto: { atk: 1.10, hp: 1.15 }, puzzle: { atk: 2.07, hp: 1.30 }, chain: { atk: 2.81, hp: 1.54 }, tap: { atk: 4.44, hp: 1.93 } }, miaoyan: { auto: { atk: 1.55, hp: 1.19 }, puzzle: { atk: 2.50, hp: 1.52 }, chain: { atk: 4.20, hp: 2.44 }, tap: { atk: 5.04, hp: 2.52 } }, violetring: { atk: 0.9, puzzle: { atk: 1.50, hp: 0.97 }, auto: { atk: 3.62, hp: 1.39 }, chain: { atk: 0.58, hp: 0.8 }, tap: { atk: 2.49, hp: 1.74 } }, bouquet: { atk: 0.85, puzzle: { atk: 3.28, hp: 1.01 }, auto: { atk: 2.26, hp: 1.31 }, tap: { atk: 3.16, hp: 1.20 }, chain: { atk: 0.66, hp: 0.84 } }, rosegoth: { atk: 1.1, puzzle: { atk: 2.5, hp: 1.1 }, chain: { atk: 3.2, hp: 1.38 }, tap: { atk: 3.10, hp: 1.49 }, auto: { atk: 2.34, hp: 1.40 } }, petalboy: { atk: 1.1, puzzle: { atk: 0.64, hp: 0.8 }, auto: { atk: 1.69, hp: 1.11 }, chain: { atk: 0.26, hp: 0.80 }, tap: { atk: 0.84, hp: 1.05 } }, hanatati: { atk: 2.2, hp: 1.4, auto: { atk: 6.43, hp: 1.31 }, puzzle: { atk: 3.19, hp: 1.15 }, chain: { atk: 4.34, hp: 1.35 }, tap: { atk: 8.04, hp: 2.73 } }, butterfly: { atk: 1.3, hp: 1.2, chain: { atk: 1.71, hp: 1.66 }, tap: { atk: 1.67, hp: 1.81 }, auto: { atk: 1.25, hp: 1.02 }, puzzle: { atk: 0.85, hp: 0.93 } }, mushroom: { atk: 1.2, chain: { atk: 2.15, hp: 1.33 }, tap: { atk: 2.64, hp: 2.3 }, auto: { atk: 1.07, hp: 1.03 }, puzzle: { atk: 0.98, hp: 0.99 } }, crimson: { atk: 1.2, tap: { atk: 3.02, hp: 1.80 }, auto: { atk: 3.71, hp: 1.76 }, puzzle: { atk: 2.53, hp: 1.51 }, chain: { atk: 2.92, hp: 1.49 } }, moon: { atk: 1.2, hp: 1.3, puzzle: { atk: 0.35, hp: 0.47 }, chain: { atk: 2.21, hp: 2.11 }, tap: { atk: 6.10, hp: 1.76 }, auto: { atk: 0.48, hp: 0.59 } }, dreameater: { atk: 1.3, auto: { atk: 5.65, hp: 2.99 }, tap: { atk: 3.54, hp: 1.96 }, puzzle: { atk: 2.03, hp: 1.38 }, chain: { atk: 1.97, hp: 1.36 } }, glassbox: { atk: 1.2, auto: { atk: 1.18, hp: 1.07 }, chain: { atk: 0.45, hp: 0.8 }, tap: { atk: 3, hp: 1.72 }, puzzle: { atk: 0.68, hp: 0.85 } }, witch: { atk: 1.1, puzzle: { atk: 0.68, hp: 0.97 }, chain: { atk: 0.27, hp: 0.80 }, tap: { atk: 0.45, hp: 0.8 }, auto: { atk: 0.95, hp: 0.97 } }, xingyu: { atk: 1.1, auto: { atk: 1.52, hp: 1.1 }, chain: { atk: 0.45, hp: 0.8 }, puzzle: { atk: 0.95, hp: 1.03 }, tap: { atk: 2.55, hp: 1.44 } }, bookstore: { atk: 1.1, auto: { atk: 6.54, hp: 2.97 }, puzzle: { atk: 2.34, hp: 1.47 }, chain: { atk: 3.6, hp: 1.75 }, tap: { atk: 4.18, hp: 2.6 } }, lovesick: { atk: 1.1, auto: { atk: 6.44, hp: 3.04 }, puzzle: { atk: 1.94, hp: 1.35 }, tap: { atk: 3.05, hp: 1.66 }, chain: { atk: 2.6, hp: 1.53 } }, qiqi: { auto: { atk: 14.29, hp: 2.73 }, tap: { atk: 7.46, hp: 2.86 }, chain: { atk: 7.54, hp: 2.26 }, puzzle: { atk: 1.48, hp: 1.14 } }, qqxmas: { atk: 1.25, auto: { atk: 12.46, hp: 2.27 }, tap: { atk: 3.99, hp: 2.37 }, chain: { atk: 3.57, hp: 1.63 }, puzzle: { atk: 0.97, hp: 1.05 } }, yanran: { puzzle: { atk: 3.56, hp: 1.04 }, chain: { atk: 7.51, hp: 1.98 }, tap: { atk: 12.03, hp: 2.97 }, auto: { atk: 1.29, hp: 1.09 } }, stardeer: { auto: { atk: 2.84, hp: 0.95 }, puzzle: { atk: 2.99, hp: 1.09 }, tap: { atk: 9.45, hp: 2.60 }, chain: { atk: 3.77, hp: 2.18 } }, bluerose: { puzzle: { atk: 1.62, hp: 0.69 }, chain: { atk: 5.52, hp: 1.67 }, tap: { atk: 6.25, hp: 2.13 }, auto: { atk: 0.79, hp: 0.86 } }, tita: { atk: 1.2, puzzle: { atk: 5.34, hp: 1.42 }, chain: { atk: 4.82, hp: 1.73 }, tap: { atk: 5.03, hp: 2.14 }, auto: { atk: 2.82, hp: 1.37 } }, alice: { puzzle: { atk: 1.56, hp: 0.59 }, chain: { atk: 4.54, hp: 1.19 }, tap: { atk: 4.91, hp: 1.92 }, auto: { atk: 0.50, hp: 0.58 } }, clockgoth: { atk: 1.15, auto: { atk: 4, hp: 1.69 }, puzzle: { atk: 3.5, hp: 1.51 }, tap: { atk: 4, hp: 2.6 }, chain: { atk: 2.11, hp: 1.39 } }, candy: { auto: { atk: 1.57, hp: 1.11 }, chain: { atk: 3.65, hp: 1.29 }, tap: { atk: 7.66, hp: 2.57 }, puzzle: { atk: 1.03, hp: 1.02 } }, magician: { auto: { atk: 9.54, hp: 2.75 }, chain: { atk: 1.2, hp: 1.26 }, tap: { atk: 3.72, hp: 1.58 }, puzzle: { atk: 0.96, hp: 0.98 } }, imp: { auto: { atk: 4.93, hp: 2.30 }, tap: { atk: 3.50, hp: 1.76 }, puzzle: { atk: 2.12, hp: 1.21 }, chain: { atk: 1.83, hp: 1.25 } }, nightwing: { auto: { atk: 7.68, hp: 1.91 }, tap: { atk: 3.91, hp: 1.68 }, puzzle: { atk: 2.30, hp: 1.37 }, chain: { atk: 2.17, hp: 1.41 } }, heartgoth: { auto: { atk: 15.69, hp: 3.48 }, tap: { atk: 4.87, hp: 1.74 }, puzzle: { atk: 1.46, hp: 1.18 }, chain: { atk: 3.82, hp: 1.83 } }, idolduo: { puzzle: { atk: 3.88, hp: 1.82 }, auto: { atk: 0.94, hp: 0.97 }, chain: { atk: 6.33, hp: 2.13 }, tap: { atk: 6.89, hp: 2.28 } }, tatiduo: { chain: { atk: 3, hp: 1.5 }, auto: { atk: 2.68, hp: 1.58 }, puzzle: { atk: 1.75, hp: 1.28 }, tap: { atk: 3.91, hp: 1.86 } }, tang: { chain: { atk: 2.85, hp: 1.46 }, auto: { atk: 2.84, hp: 1.6 }, puzzle: { atk: 2.01, hp: 1.36 }, tap: { atk: 4.6, hp: 2.27 } }, bluebox: { chain: { atk: 3.5, hp: 1.32 }, puzzle: { atk: 1.53, hp: 1.14 }, auto: { atk: 0.92, hp: 1.00 }, tap: { atk: 3.58, hp: 1.66 } }, mermaid: { chain: { atk: 1.75, hp: 1.63 }, auto: { atk: 0.60, hp: 0.82 }, puzzle: { atk: 1.54, hp: 1.22 }, tap: { atk: 3.6, hp: 2.49 } }, oneira: { auto: { atk: 3.14, hp: 1.66 }, puzzle: { atk: 4.16, hp: 2.00 }, chain: { atk: 3.89, hp: 1.69 }, tap: { atk: 4.91, hp: 1.77 } }, llwings: { auto: { atk: 24.60, hp: 3.64 }, puzzle: { atk: 4.22, hp: 1.83 }, chain: { atk: 5.1, hp: 1.7 }, tap: { atk: 5.96, hp: 2.85 } }, selina: { auto: { atk: 16.15, hp: 2.89 }, puzzle: { atk: 2.76, hp: 1.49 }, chain: { atk: 3.73, hp: 1.77 }, tap: { atk: 4, hp: 2.18 } }, tynan: { auto: { atk: 19.76, hp: 3.30 }, puzzle: { atk: 4.59, hp: 1.77 }, chain: { atk: 4.6, hp: 2.6 }, tap: { atk: 7.8, hp: 2.6 } }, tilsina: { auto: { atk: 3.12, hp: 1.45 }, puzzle: { atk: 3.54, hp: 1.55 }, chain: { atk: 4.62, hp: 1.77 }, tap: { atk: 6.85, hp: 2.83 } }, roka: { auto: { atk: 8.51, hp: 2.62 }, puzzle: { atk: 3.70, hp: 1.62 }, chain: { atk: 4.73, hp: 1.71 }, tap: { atk: 6.76, hp: 2.67 } }, xinai: { auto: { atk: 2.70, hp: 1.50 }, puzzle: { atk: 4.88, hp: 1.62 }, chain: { atk: 4.48, hp: 1.87 }, tap: { atk: 5.48, hp: 1.74 } }, lumi: { auto: { atk: 1.37, hp: 1.12 }, puzzle: { atk: 0.7, hp: 0.85 }, chain: { atk: 2.01, hp: 2.03 }, tap: { atk: 5.78, hp: 2.6 } }, blackdog: { auto: { atk: 4.50, hp: 2.74 }, puzzle: { atk: 2.92, hp: 1.57 }, chain: { atk: 2.84, hp: 1.55 }, tap: { atk: 3.84, hp: 1.82 } }, nightalice: { auto: { atk: 2.5, hp: 1.37 }, puzzle: { atk: 3, hp: 1.85 }, chain: { atk: 4.68, hp: 3.00 }, tap: { atk: 7.97, hp: 2.75 } }, blackcat: { auto: { atk: 2.18, hp: 1.44 }, puzzle: { atk: 1.16, hp: 1.07 }, chain: { atk: 1.98, hp: 1.38 }, tap: { atk: 2.73, hp: 1.59 } }, steam: { auto: { atk: 1.49, hp: 1.2 }, puzzle: { atk: 1.08, hp: 1.03 }, chain: { atk: 0.47, hp: 0.8 }, tap: { atk: 3.47, hp: 1.91 } }, qi: { auto: { atk: 1.24, hp: 1.07 }, puzzle: { atk: 3.19, hp: 1.69 }, chain: { atk: 3.23, hp: 1.69 }, tap: { atk: 3.6, hp: 2.6 } }, umi: { auto: { atk: 12.55, hp: 3.48 }, puzzle: { atk: 2.59, hp: 1.54 }, chain: { atk: 3.32, hp: 1.71 }, tap: { atk: 4.42, hp: 1.93 } }, corwin: { auto: { atk: 7.51, hp: 3.21 }, puzzle: { atk: 2.71, hp: 1.57 }, chain: { atk: 3.14, hp: 1.66 }, tap: { atk: 3.63, hp: 1.79 } }, mowei: { auto: { atk: 3.35, hp: 1.72 }, puzzle: { atk: 3.27, hp: 1.69 }, chain: { atk: 3.6, hp: 2.28 }, tap: { atk: 3.96, hp: 2.6 } }, nihuai: { auto: { atk: 1.66, hp: 1.25 }, puzzle: { atk: 2.37, hp: 1.43 }, chain: { atk: 3.6, hp: 1.91 }, tap: { atk: 4.93, hp: 2.11 } }, xiang: { auto: { atk: 10.83, hp: 2.97 }, puzzle: { atk: 2.6, hp: 1.54 }, chain: { atk: 4.81, hp: 2.01 }, tap: { atk: 5.18, hp: 2.58 } }, yuzaip: { auto: { atk: 1.13, hp: 1.02 }, chain: { atk: 2.01, hp: 1.41 }, tap: { atk: 3.6, hp: 2.6 }, puzzle: { atk: 1.03, hp: 1.01 } }, lunap: { chain: { atk: 2.19, hp: 1.44 }, auto: { atk: 0.84, hp: 0.93 }, tap: { atk: 4.41, hp: 2.24 }, puzzle: { atk: 0.78, hp: 0.97 } }, wuling: { auto: { atk: 1.53, hp: 1.21 }, puzzle: { atk: 3.56, hp: 1.77 }, chain: { atk: 4.33, hp: 2.31 }, tap: { atk: 4.93, hp: 2.6 } }, sugarduo: { auto: { atk: 5.56, hp: 2.11 }, puzzle: { atk: 3.90, hp: 1.84 }, chain: { atk: 5.89, hp: 2.03 }, tap: { atk: 4.7, hp: 1.95 } }, sinkmoon: { auto: { atk: 2.12, hp: 1.29 }, puzzle: { atk: 3.37, hp: 1.65 }, chain: { atk: 4.01, hp: 2.38 }, tap: { atk: 5.61, hp: 1.81 } }, waterduo: { puzzle: { atk: 1.91, hp: 1.34 }, tap: { atk: 1.95, hp: 1.35 }, chain: { atk: 1.91, hp: 1.33 }, auto: { atk: 1.03, hp: 1.01 } }, dessert: { puzzle: { atk: 0.86, hp: 0.95 }, chain: { atk: 2.48, hp: 1.47 }, auto: { atk: 0.99, hp: 1 }, tap: { atk: 4.45, hp: 2.49 } }, candleduo: { auto: { atk: 2.14, hp: 1.36 }, puzzle: { atk: 2.94, hp: 1.61 }, chain: { atk: 4.74, hp: 2.93 }, tap: { atk: 4.99, hp: 2.46 } }, anlilith: { auto: { atk: 1.44, hp: 1.19 }, puzzle: { atk: 1.58, hp: 1.23 }, chain: { atk: 3.47, hp: 1.66 }, tap: { atk: 2.91, hp: 1.7 } } };   // 2026-12-21 UR 上修到 T0/T1(各模式分開調);延遲改成 2 回合一次後再調一次   // 2026-12-21 UR 上修到 T0/T1(各模式分開調)   // 2026-12-21 UR 上修到 T0/T1(各模式分開調)
  const tuneOf = id => (D.ELEM_TUNE || TUNE0)[id];
  /** 各模式的係數 = 共通 × 該模式(例如 { atk: 1.2, chain: { atk: 1.5 } } 在連線是 ×1.8) */
  function tuneMode(id, mode) {
    const t = tuneOf(id); if (!t) return null;
    const m = t[mode] || {};
    return { atk: (t.atk || 1) * (m.atk || 1), hp: (t.hp || 1) * (m.hp || 1) };
  }
  function patchUnits() {
    if (D.PZ && D.PZ.pzUnit && !D.PZ.pzUnit._elem) {
      const f = D.PZ.pzUnit;
      const g = function (c, lv, star, sk, bt, eq) { const u = f.apply(this, arguments); const tn = tuneMode(c && c.id, arguments[6] || 'puzzle'); if (tn && !D.ELEM_OFF) { if (tn.atk !== 1) { u.atk = Math.round(u.atk * tn.atk); if (u.rec) u.rec = Math.round(u.rec * tn.atk); } if (tn.hp !== 1) u.maxHp = Math.round(u.maxHp * tn.hp); } u.reactDmg = (eq && eq.reactDmg) || 0; if (u.setBonuses && u.setBonuses.elGrass2) u.rec = Math.round(u.rec * 1.2); return u; };
      g._elem = true; D.PZ.pzUnit = g;
    }
    if (D.unitSpec && !D.unitSpec._elem) {
      const f = D.unitSpec;
      const g = function (c, lv, star, sk, bt, eq) { const s = f.apply(this, arguments); const tn = tuneMode(c && c.id, 'auto'); if (tn && !D.ELEM_OFF) { if (tn.atk !== 1) s.atk = Math.round(s.atk * tn.atk); if (tn.hp !== 1) s.maxHp = Math.round(s.maxHp * tn.hp); } s.reactDmg = (eq && eq.reactDmg) || 0; if (s.setBonuses && s.setBonuses.elGrass2) s.healingBonus = (s.healingBonus || 0) + 0.2; return s; };
      g._elem = true; D.unitSpec = g;
    }
  }

  /* ---------------- Puzzle 引擎(轉珠 / 連線 / 點消) ---------------- */
  function patchPuzzle() {
    const P = D.PZ && D.PZ.Puzzle; if (!P || P.prototype._elemPatched) return;
    const proto = P.prototype; proto._elemPatched = true;
    const off = () => !!D.ELEM_OFF;
    const unitEl = (pz, src) => { const u = src != null && src >= 0 && pz.units[src]; return u ? (D.UrMech && D.UrMech.el(pz, u)) || charEl(idOf(u)) || ORB_EL[u.orb] || null : pz._umFree || null; };   // UrMech:結伴 / 月光會換掉元素

    const spawn = proto._spawn;
    proto._spawn = function (i) {
      spawn.call(this, i);
      if (off()) return;
      for (const e of this.enemies) {
        e.aura = null; e.frozeT = -9;
        e.esh = e.eshield && e.el ? { el: e.eshield.el, left: Math.round(e.maxHp * e.eshield.pct), max: Math.round(e.maxHp * e.eshield.pct) } : null;
      }
    };

    const hit = proto._hit;
    proto._hit = function (ev, e, amount, src, tick) {
      if (off() || !e || !e.alive || amount <= 0 || this._elemInner) return hit.call(this, ev, e, amount, src, tick);
      const el = tick ? null : (src === 'grass' ? 'grass' : unitEl(this, src));
      const realSrc = src === 'grass' ? null : src;
      // 元素護盾:盾沒破之前,傷害只削盾
      if (e.esh && e.esh.left > 0) {
        const tr = realSrc != null && realSrc >= 0 ? traitOf(this.units[realSrc]) : null;
        const cut = Math.max(1, Math.round(amount * shieldMul(e.esh.el, el) * (tick ? 0.5 : 1) * (tr && tr.sh ? 1 + tr.sh : 1)));
        e.esh.left = Math.max(0, e.esh.left - cut);
        ev.push({ t: 'esh', e: e.idx, el: e.esh.el, left: e.esh.left, max: e.esh.max, cut, hitEl: el, broke: e.esh.left <= 0 });
        if (e.esh.left <= 0) e.esh = null;
        return 0;
      }
      if (e.vuln && !tick) { amount *= 1 + e.vuln; e.vuln = 0; }
      const su = realSrc != null && realSrc >= 0 ? this.units[realSrc] : null;
      if (su && el) amount *= ownElBoost(su, el);
      if (!el) return hit.call(this, ev, e, amount, realSrc, tick);
      const r = react(e.aura && e.aura.el, el);
      if (!r) {
        if (el !== 'wind') { e.aura = { el, turns: 2 }; ev.push({ t: 'aura', e: e.idx, el }); }
        return hit.call(this, ev, e, amount, realSrc, tick);
      }
      const auraEl = e.aura.el, rx = scaled(R[r], reactPower(su, this.units, auraEl, el, r, this), su, this.units); e.aura = null;
      const trH = traitOf(su); if (trH && trH.heal && this.hp > 0) { this._trH = this._trH || {}; if (this._trH[su.idx] !== this.turn) { this._trH[su.idx] = this.turn; this._heal(ev, this.maxHp * trH.heal, null, true); } }
      ev.push({ t: 'react', e: e.idx, r, a: auraEl, b: el });
      if (su && sbOf(su).moonflower4 && !this.buffs.some(b => b.tag === 'mf4' && b.who === su.idx)) this.buffs.push({ k: 'atk', who: su.idx, val: 0.15, turns: 2, tag: 'mf4' });
      if (su && hasEl4(su, auraEl, el, this.units) && !this.buffs.some(b => b.tag === 'el4team')) this.buffs.push({ k: 'atk', who: 'team', val: 0.10, turns: 2, tag: 'el4team' });   // 元素套裝 4 件:觸發反應時全隊下一回合攻擊 +10%
      const dealt = hit.call(this, ev, e, amount * rx.mult, realSrc, tick);
      this._elemInner = true;
      try {
        if (su && !tick) {   // 元素特性
          if (el === 'thunder') { const o = this.alive.find(x => x !== e && !(x.esh && x.esh.left > 0)); if (o) hit.call(this, ev, o, amount * 0.3, realSrc, true); }
          else if (el === 'wind' && r === 'swirl' && e.alive) hit.call(this, ev, e, amount * 0.3, realSrc, true);
          else if (el === 'ice' && !this.buffs.some(b => b.tag === 'ice_' + su.idx)) this.buffs.push({ k: 'atk', who: su.idx, val: 0.2, turns: 2, tag: 'ice_' + su.idx });
          else if (el === 'grass' && !this.buffs.some(b => b.tag === 'el_bower')) this.buffs.push({ k: 'guard', pct: 0.15, turns: 1, tag: 'el_bower' });
        }
        if (rx.aoe) for (const o of this.alive.slice()) if (!(o.esh && o.esh.left > 0)) hit.call(this, ev, o, amount * rx.aoe, realSrc, true);
        if (rx.spread) {
          const sp = el === 'wind' ? auraEl : el;
          for (const o of this.alive) if (o !== e && !(o.esh && o.esh.left > 0)) { o.aura = { el: sp, turns: 2 }; ev.push({ t: 'aura', e: o.idx, el: sp }); }
        }
        if (rx.dot && e.alive) { e.dots = e.dots.filter(d => !d.el); e.dots.push({ dmg: Math.max(1, Math.round(amount * rx.dot)), turns: rx.turns, src: realSrc, el: r }); }   // 反應的持續傷害只留一層(新的蓋掉舊的)
        if (rx.freeze && e.alive && this.turn - (e.frozeT | 0) >= 2) { e.frozeT = this.turn; if (e.cd <= 2 && this.turn - (e.dlyT == null ? -9 : e.dlyT) >= 2) { e.cd += rx.delay; e.dlyT = this.turn; }   /* 已經被延後很久的敵人不再疊加(避免控場角色 + 糖封把敵人鎖死) */ e.vuln = rx.vuln; ev.push({ t: 'efreeze', e: e.idx, cd: e.cd }); }
        if (rx.heal && this.hp > 0) this._heal(ev, this.maxHp * rx.heal, null, true);
        if (rx.atkUp && !this.buffs.some(b => b.tag === 'el_bloom')) this.buffs.push({ k: 'atk', who: 'team', val: rx.atkUp, turns: 2, tag: 'el_bloom' });
      } finally { this._elemInner = false; }
      if (su && !tick && e.alive && el === 'fire') e.vuln = Math.max(e.vuln || 0, 0.15);   // 餘燼
      if (su && !tick && e.alive && el === 'water' && !e.aura) { e.aura = { el: 'water', turns: 2 }; ev.push({ t: 'aura', e: e.idx, el: 'water' }); }   // 回潮
      else if (e.alive) ev.push({ t: 'aura', e: e.idx, el: null });
      return dealt;
    };

    // 消愛心 = 對目標掛上花元素(在這一手的攻擊之前),所以炎 / 潮角色接著打就會燃花 / 綻放
    const settle = proto._settle;
    proto._settle = function (ev, res, endTurn) {
      if (!off() && D.Elem.heartGrass && res && res.rounds) {   // 2026-12-21:花改由角色帶,愛心不再掛花(留著開關給測試)
        const hearts = res.rounds.reduce((a, r) => a + r.groups.reduce((s, g) => s + (g.t === D.PZ.HEART ? g.n : 0), 0), 0);
        const tg = hearts > 0 && this._tgt();
        if (tg && !(tg.esh && tg.esh.left > 0)) {
          const r = react(tg.aura && tg.aura.el, 'grass');
          if (!r) { tg.aura = { el: 'grass', turns: 2 }; ev.push({ t: 'aura', e: tg.idx, el: 'grass' }); }
          else this._hit(ev, tg, this.units.reduce((a, u) => a + u.rec, 0) * 0.5, 'grass');
        }
      }
      return settle.call(this, ev, res, endTurn);
    };

    // 回血(愛心)洗掉我方附著;綻放的回血不洗
    const heal = proto._heal;
    proto._heal = function (ev, amount, src, keepAura) {
      const out = heal.call(this, ev, amount, src);
      if (!off() && !keepAura && this.taura && amount > 0) { this.taura = null; ev.push({ t: 'taura', el: null, washed: true }); }
      return out;
    };

    // 怪物攻擊帶元素
    const act = proto._enemyAct;
    proto._enemyAct = function (ev, e) { this._actor = e; try { return act.call(this, ev, e); } finally { this._actor = null; } };
    const teamHit = proto._teamHit;
    proto._teamHit = function (ev, dmg) {
      const e = this._actor, el = !off() && e && e.el;
      if (!el || dmg <= 0) return teamHit.call(this, ev, dmg);
      const r = react(this.taura && this.taura.el, el);
      if (!r) {
        if (el !== 'wind') { this.taura = { el, turns: 2 }; ev.push({ t: 'taura', el }); }
        return teamHit.call(this, ev, dmg);
      }
      const rx = R[r]; this.taura = null;
      ev.push({ t: 'treact', r, e: e.idx });
      ev.push({ t: 'taura', el: null });
      if (rx.freeze) { this.buffs.push({ k: 'time', sec: -1.5, turns: 2, tag: 'el_freeze' }); return teamHit.call(this, ev, dmg); }
      if (rx.dot) { this.edot = { pct: 0.03, turns: rx.turns }; return teamHit.call(this, ev, dmg); }
      return teamHit.call(this, ev, Math.round(dmg * 1.3 * (this.units.some(u => sbOf(u).rose4) ? 0.7 : 1)));
    };

    const endTurn = proto._endTurn;
    proto._endTurn = function (ev, skipEnemies) {
      const out = endTurn.call(this, ev, skipEnemies);
      if (off() || this.result) return out;
      for (const e of this.enemies) if (e.aura && --e.aura.turns <= 0) { e.aura = null; if (e.alive) ev.push({ t: 'aura', e: e.idx, el: null }); }
      if (this.taura && --this.taura.turns <= 0) { this.taura = null; ev.push({ t: 'taura', el: null }); }
      if (this.edot && !skipEnemies) {
        const d = Math.max(1, Math.round(this.maxHp * this.edot.pct)); this.hp = Math.max(0, this.hp - d);
        ev.push({ t: 'edot', dmg: d, hp: this.hp });
        if (--this.edot.turns <= 0) this.edot = null;
        if (this.hp <= 0) { this.result = 'lose'; ev.push({ t: 'end', result: 'lose' }); }
      }
      return out;
    };
  }

  /* ---------------- Battle 引擎(自動戰鬥) ---------------- */
  function patchBattle() {
    const B = D.Battle; if (!B || B.prototype._elemPatched) return;
    const proto = B.prototype; proto._elemPatched = true;
    const AURA_SEC = 5;
    const elOf = (u, bt) => (!u ? null : u.side === 'A' ? (bt && D.UrMech && D.UrMech.el(bt, u)) || charEl(idOf(u)) || ORB_EL[u.orb] || null : (u.spec && u.spec.el) || null);
    const auraOf = (bt, t) => t.statuses.find(s => s.t === 'el');
    const setAura = (bt, t, el) => {
      t.statuses = t.statuses.filter(s => s.t !== 'el');
      if (el && el !== 'wind') t.statuses.push({ t: 'el', key: 'el_aura', el, dur: AURA_SEC, val: 0, stacks: 1 });
    };
    const dd = proto.dealDamage;
    proto.dealDamage = function (src, t, e, ctx) {
      if (D.ELEM_OFF || !src || !t || !t.alive || !e || e.noElem || e.fam || e.flat != null || src.isSnap) return dd.call(this, src, t, e, ctx);
      const el = elOf(src, this);
      if (t.spec && t.spec.eshield && !t._eshInit) { t._eshInit = true; t.esh = { el: t.spec.eshield.el, left: Math.round(t.maxHp * t.spec.eshield.pct), max: Math.round(t.maxHp * t.spec.eshield.pct) }; }
      if (t.esh && t.esh.left > 0) {
        const tr = src.side === 'A' ? traitOf(src) : null;
        const cut = Math.max(1, Math.round(this.atkOf(src) * (e.mult || 1) * shieldMul(t.esh.el, el) * (tr && tr.sh ? 1 + tr.sh : 1)));
        t.esh.left = Math.max(0, t.esh.left - cut);
        if (t.esh.left <= 0) { t.esh = null; this.emit({ type: 'text', tgt: t.uid, text: '💥 ' + L('元素護盾破了!', 'Element shield broken!') }); }
        else this.emit({ type: 'dmg', tgt: t.uid, src: src.uid, amount: 0, blocked: true });
        return 0;
      }
      if (t._vuln) { e = Object.assign({}, e, { mult: (e.mult || 1) * (1 + t._vuln) }); t._vuln = 0; }
      if (el && src.side === 'A' && ownElBoost(src, el) > 1) e = Object.assign({}, e, { mult: (e.mult || 1) * ownElBoost(src, el) });
      if (!el) return dd.call(this, src, t, e, ctx);
      const au = auraOf(this, t), r = react(au && au.el, el);
      if (!r) { setAura(this, t, el); return dd.call(this, src, t, e, ctx); }
      const auraEl = au.el, team = src.side === 'A' ? this.friends(src) : [], rx = src.side === 'A' ? scaled(R[r], reactPower(src, team, auraEl, el, r, this), src, team) : Object.assign({ delay: 1 }, R[r]); setAura(this, t, null);
      const trH = src.side === 'A' ? traitOf(src) : null;
      if (trH && trH.heal && src._trR !== this.round) { src._trR = this.round; for (const a of this.friends(src)) if (a.alive) this.heal(src, a, a.maxHp * trH.heal, { kind: 'bloom' }); }
      if (src.side === 'A' && hasEl4(src, auraEl, el, team)) for (const a of team) if (a.alive) this.applyStatus(src, a, { t: 'atkup', key: 'el4team', val: 0.10, dur: 2, name: L('元素共鳴', 'Resonance') });
      if (src.side === 'A' && sbOf(src).moonflower4) this.applyStatus(src, src, { t: 'atkup', key: 'mf4_react', val: 0.15, dur: 4, name: '月影花冠' });
      this.emit({ type: 'text', tgt: t.uid, text: '✦ ' + rName(r) }); if (src.side === 'A') markSeen(r);
      const dealt = dd.call(this, src, t, Object.assign({}, e, { mult: (e.mult || 1) * rx.mult }), ctx);
      const sub = { mult: (e.mult || 1), noCrit: true, noElem: true };
      if (rx.aoe) for (const o of this.friends(t).slice()) if (o.alive && !(o.esh && o.esh.left > 0)) dd.call(this, src, o, Object.assign({}, sub, { mult: sub.mult * rx.aoe }), ctx);
      if (rx.spread) { const sp = el === 'wind' ? auraEl : el; for (const o of this.friends(t)) if (o !== t && o.alive && !(o.esh && o.esh.left > 0)) setAura(this, o, sp); }
      if (rx.dot && t.alive) this.applyStatus(src, t, { t: 'dot', key: 'el_' + r, mult: rx.dot * 0.6, dur: rx.turns * 2 });
      if (rx.freeze && t.alive) { this.applyStatus(src, t, { t: 'stop', key: 'el_freeze', dur: 2 * rx.delay }); t._vuln = rx.vuln; }
      if (src.side === 'A') {   // 元素特性
        if (el === 'fire' && t.alive) t._vuln = Math.max(t._vuln || 0, 0.15);
        else if (el === 'water' && t.alive) setAura(this, t, 'water');
        else if (el === 'thunder') { const o = this.friends(t).find(x => x !== t && x.alive && !(x.esh && x.esh.left > 0)); if (o) dd.call(this, src, o, Object.assign({}, sub, { mult: sub.mult * 0.3 }), ctx); }
        else if (el === 'wind' && r === 'swirl' && t.alive) dd.call(this, src, t, Object.assign({}, sub, { mult: sub.mult * 0.3 }), ctx);
        else if (el === 'ice') this.applyStatus(src, src, { t: 'atkup', key: 'el_frostheart', val: 0.20, dur: 4, name: L('寒心', 'Frostheart') });
        else if (el === 'grass') for (const a of this.friends(src)) if (a.alive) this.applyStatus(src, a, { t: 'dmgdown', key: 'el_bower', val: 0.15, dur: 2, name: L('花蔭', 'Bower') });
      }
      if (rx.heal) { const fr = this.friends(src).filter(x => x.alive).sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0]; if (fr) this.heal(src, fr, fr.maxHp * 0.05 * (rx.heal / R.bloom.heal), { kind: 'bloom' }); if (rx.atkUp) for (const a of this.friends(src)) if (a.alive) this.applyStatus(src, a, { t: 'atkup', key: 'el_bloom', val: rx.atkUp, dur: 2, name: rName('bloom') }); }
      return dealt;
    };
  }

  /* ---------------- 顯示(轉珠 UI 叫這些;自動戰鬥 UI 用 badge) ---------------- */
  const ui = {
    badge(el) { return EL[el] ? `<i class="el-aura el-${el}" title="${elName(el)}">${EL[el].icon}</i>` : ''; },
    shBadge(sh) { return sh && sh.left > 0 ? `<i class="el-sh el-${sh.el}">${EL[sh.el].icon}${Math.ceil(sh.left / Math.max(1, sh.max) * 100)}%</i>` : ''; },
    /** 敵人卡上的附著 / 元素護盾(轉珠) */
    setEnemy(card, aura, esh) {
      if (!card) return;
      let a = card.querySelector(':scope > .el-aura'), s = card.querySelector(':scope > .el-sh');
      if (aura && EL[aura]) { if (!a) { a = document.createElement('i'); card.appendChild(a); } a.className = 'el-aura el-' + aura; a.textContent = EL[aura].icon; }
      else if (a) a.remove();
      if (esh && esh.left > 0) {
        if (!s) { s = document.createElement('i'); card.appendChild(s); }
        s.className = 'el-sh el-' + esh.el; s.style.setProperty('--p', Math.max(0, esh.left / Math.max(1, esh.max)));
        s.innerHTML = `<b>${EL[esh.el].icon} ${elName(esh.el)}${L('盾', ' shield')}</b>`;
      } else if (s) s.remove();
    },
    setTeam(hpEl, aura) {
      if (!hpEl) return;
      let a = hpEl.querySelector(':scope > .el-aura');
      if (aura && EL[aura]) { if (!a) { a = document.createElement('i'); hpEl.appendChild(a); } a.className = 'el-aura el-' + aura; a.textContent = EL[aura].icon; }
      else if (a) a.remove();
    },
    syncAll(P, eCard) { if (!P) return; for (const e of P.enemies) ui.setEnemy(eCard(e.idx), e.alive && e.aura && e.aura.el, e.alive && e.esh); },
    helpHTML() {
      const e = k => `${EL[k].icon}${elName(k)}`;
      const rows = [['steam', 'fire', 'water', L('這一下 ×1.5', 'this hit ×1.5')], ['melt', 'fire', 'ice', L('這一下 ×1.5', 'this hit ×1.5')],
        ['blast', 'fire', 'thunder', L('全體敵人追加 35%', '+35% to every enemy')], ['freeze', 'water', 'ice', L('敵人行動延後 1 回合,下一次受傷 +20%', 'enemy acts 1 turn later and takes +20% next')],
        ['shock', 'water', 'thunder', L('2 回合持續傷害', 'damage over 2 turns')], ['swirl', 'wind', 'fire', L('風 + 炎/潮/雷/霜:元素擴散到其他敵人、全體追加 25%', 'Wind + Flame/Tide/Thunder/Frost: spreads to the others, +25% to all')],
        ['blaze', 'grass', 'fire', L('3 回合持續傷害', 'damage over 3 turns')], ['bloom', 'grass', 'water', L('這一下 ×1.3、隊伍回復 3%、下回合攻擊 +10%', 'this hit ×1.3, team heals 3%, +10% attack next turn')]];
      return `<div class="skill"><h4>✦ ${L('元素反應', 'Element reactions')}</h4>
        <p>${L('屬性珠就是元素:♦炎 ✦潮 ☾雷 ♣風 ♠霜 ♥花(花系角色消愛心時出手)。打中敵人會留下元素(頭上的小圖示),換另一種元素的角色打上去就起反應。', 'Orb colour is the element: ♦Flame ✦Tide ☾Thunder ♣Wind ♠Frost ♥Bloom (Bloom characters attack on hearts). A hit leaves it on the enemy (the small icon); another element sets off a reaction.')}</p>
        ${rows.map(([r, a, b, t]) => `<p><b>${rName(r)}</b> ${e(a)} + ${e(b)}:${t}</p>`).join('')}
        <p>${L('首領 / 精英帶元素護盾:盾破前打不到生命。能跟盾起反應的元素打盾 ×2,同元素只有 ×0.25。怪物的攻擊也帶元素,消愛心回血可以洗掉。', 'Bosses and elites carry an element shield: no HP damage until it breaks. Reacting elements hit it ×2, the same element only ×0.25. Monster attacks carry elements too; healing with hearts washes them off.')}</p></div>`;
    },
    reactText(r) { return '✦ ' + rName(r); },
    teamReactText(r) { const x = R[r]; return '⚠ ' + rName(r) + (x && x.freeze ? L(' 時間 -1.5 秒', ' time -1.5s') : x && x.dot ? L(' 持續傷害', ' damage over time') : ' ×1.3'); }
  };

  const CSS = `
  .el-aura{position:absolute;z-index:6;top:4px;left:50%;transform:translateX(-50%);width:22px;height:22px;border-radius:50%;display:grid;place-items:center;
    font-style:normal;font-size:13px;line-height:1;background:radial-gradient(circle at 40% 35%,#fff8,transparent 60%),var(--elc,#4ea8ff);
    box-shadow:0 0 0 1.5px #ffe6b0,0 0 10px var(--elc,#4ea8ff);pointer-events:none;animation:elPulse 1.6s ease-in-out infinite}
  .el-fire{--elc:#ff6a4d}.el-water{--elc:#4ea8ff}.el-thunder{--elc:#e9b53a}.el-wind{--elc:#55c9ad}.el-ice{--elc:#8cc8f5}.el-grass{--elc:#ff8fc0}
  @keyframes elPulse{50%{box-shadow:0 0 0 1.5px #ffe6b0,0 0 16px var(--elc)}}
  .el-sh{position:absolute;z-index:6;left:6px;right:6px;bottom:30px;height:16px;border-radius:9px;overflow:hidden;font-style:normal;pointer-events:none;
    background:#08142fcc;box-shadow:0 0 0 1px #ffe6b0,0 0 8px var(--elc)}
  .el-sh::before{content:"";position:absolute;inset:0;width:calc(var(--p,1)*100%);background:linear-gradient(90deg,var(--elc),#fff8);opacity:.85;transition:width .25s}
  .el-sh b{position:relative;display:block;text-align:center;font-size:10px;line-height:16px;color:#fff;text-shadow:0 1px 2px #000;font-weight:900;white-space:nowrap}
  #pz-hp{position:relative}
  #pz-hp > .el-aura{top:50%;left:auto;right:6px;transform:translateY(-50%)}
  .tags .el-aura,.tags .el-sh{position:static;transform:none;display:inline-grid;width:auto;min-width:18px;height:18px;padding:0 4px;border-radius:9px;font-size:11px;animation:none}
  .el-ic{display:inline-grid;place-items:center;vertical-align:middle;border-radius:50%;font-style:normal;line-height:1;color:#fff;
    background:radial-gradient(circle at 38% 32%,#fff9,transparent 58%),var(--elc);box-shadow:0 0 0 1.5px #ffe6b0,0 1px 3px #000a;text-shadow:0 1px 1px #0006}
  .eg-b.el-ic{width:34px;height:34px;font-size:18px}.eg-b.el-ic.sm{width:22px;height:22px;font-size:12px}.eg-el .eg-b.el-ic{width:40px;height:40px;font-size:21px}
  .el-chip{width:18px;height:18px;object-fit:contain;vertical-align:middle;pointer-events:none;filter:drop-shadow(0 1px 1px #0008)}
  .card>.el-chip{position:absolute;z-index:4;left:5px;top:27px}
  .rt-art>.el-chip{position:absolute;z-index:4;left:4px;top:27px;width:19px;height:19px;font-size:10.5px}
  .tag.el-tag{display:inline-flex;align-items:center;gap:4px}.tag.el-tag .el-chip{width:18px;height:18px}
  .el-trait h4 .el-em{display:inline-flex;align-items:center;gap:3px}
  .el-trait .el-fl{color:#a9c4ef;font-size:12px}
  .el-tune table{width:100%;border-collapse:collapse;font-size:12.5px;margin:2px 0 4px}.el-tune th,.el-tune td{padding:3px 6px;text-align:center}
  .el-tune tr+tr{border-top:1px solid rgba(255,255,255,.07)}.el-tune th{color:#a9bbdc;font-weight:600}.el-tune td{color:#e9f1ff}.el-tune td.up{color:#9be8a8}.el-tune td.dn{color:#ffab9b}
  .el-tut h3{margin:0 0 8px;text-align:center;color:#ffe3a3}
  .el-tut-shield{display:flex;align-items:center;justify-content:center;gap:8px;margin-bottom:10px;font-size:14px}.el-tut-shield b{color:#ffe3a3}
  .el-tut-step{display:flex;gap:10px;align-items:flex-start;margin:8px 0;padding:8px 10px;border-radius:10px;background:rgba(120,165,255,.08)}
  .el-tut-step em{flex:none;width:24px;height:24px;border-radius:50%;display:grid;place-items:center;font-style:normal;font-weight:800;background:#f0c86a;color:#3a2508}
  .el-tut-step b{color:#fff3cf;font-size:14px}.el-tut-step p{margin:3px 0 0;font-size:12px;color:#c9d6ef;display:flex;flex-wrap:wrap;align-items:center;gap:3px}
  .eg-pass{margin-top:4px!important;font-size:12px;color:#d8e2f6}.eg-pass b{color:#ffe3a3;margin-right:5px}
  .el-trait .el-pass{margin-bottom:4px!important}.el-trait .el-pass b{color:#ffe3a3}
  .el-can{margin-top:5px!important;display:flex;flex-wrap:wrap;gap:4px;align-items:center;font-size:12px}
  .el-rx{display:inline-block;padding:1px 7px;border-radius:9px;font-size:11px;background:rgba(255,255,255,.07);color:#8ea3c8}
  .el-can .el-rx,.el-rx.on{background:rgba(232,194,122,.18);color:#ffe7a8;font-weight:700}
  .el-team{margin:6px 14px;padding:8px 10px;border-radius:12px;background:rgba(120,165,255,.08);box-shadow:inset 0 0 0 1px rgba(232,199,143,.25)}
  .el-team-els{display:flex;align-items:center;gap:3px;margin-bottom:5px}.el-team-els b{margin-left:6px;color:#ffe3a3;font-size:13px}
  .el-team-rx{display:flex;flex-wrap:wrap;gap:4px}.el-team-rx small{color:#a9c4ef;font-size:11px}
  .tags .el-sh{display:inline-block;color:#fff;line-height:18px;bottom:auto}
  `;
  function addCss() { if (document.getElementById('el-css')) return; const s = document.createElement('style'); s.id = 'el-css'; s.textContent = CSS + GUIDE_CSS; document.head.appendChild(s); }


  /* ---------------- 元素反應指南(科普頁):圖鑑入口 + 戰鬥「敵情」裡的按鈕 ---------------- */
  const BADGE_IMG = { fire: 'orb-red', water: 'orb-blue', thunder: 'orb-gold', wind: 'orb-purple', ice: 'orb-dark', grass: 'orb-heart' };   // 2026-12-21 換成月光寶石珠
  const ORB_TXT = { fire: '♦ 紅珠', water: '✦ 藍珠', thunder: '☾ 金珠', wind: '♣ 紫珠', ice: '♠ 暗珠', grass: '♥ 愛心' };
  const EL_TXT = {
    fire: ['熱情的火焰,跟潮、霜、雷、花都能起反應,是最好搭的元素。', 'Passionate flame; reacts with Tide, Frost, Thunder and Bloom.'],
    water: ['溫柔的茶水,配炎沸騰、配霜封住、配雷起漣漪。', 'Gentle tea; boils with Flame, seals with Frost, ripples with Thunder.'],
    thunder: ['月光下的雷電,配炎炸煙花、配潮泛漣漪。', 'Moonlit thunder; fireworks with Flame, ripples with Tide.'],
    wind: ['夢之風不會留下元素,但能把別的元素捲起來吹向全體。', 'Dream wind leaves nothing behind but whirls other elements onto everyone.'],
    ice: ['冰糖般的霜,配炎融化、配潮封住敵人。', 'Sugar frost; glazes with Flame, seals with Tide.'],
    grass: ['花系角色的花香(他們的屬性珠是愛心,消愛心時出手),配炎燒成玫焰、配潮泡成花茶。', 'Bloom from flower characters (their orb is the heart; they attack when hearts clear). Rosefire with Flame, Blossom with Tide.']
  };
  const RX_TXT = {
    steam: ['這一下 ×1.5', '熱茶遇上茶水,咕嘟一聲沸騰。', 'this hit ×1.5', 'Hot tea meets tea: it boils over.'],
    melt: ['這一下 ×1.5', '火焰把糖霜融成甜漿。', 'this hit ×1.5', 'Flame melts the sugar frost into syrup.'],
    blast: ['全體敵人追加 35% 傷害', '雷光點燃火藥,茶會上空炸開煙花。', '+35% damage to every enemy', 'Thunder lights the powder: fireworks over the party.'],
    freeze: ['敵人行動延後 1 回合,下一次受傷 +20%', '冰糖把對手封在甜甜的殼裡。', 'enemy acts 1 turn later, takes +20% next', 'Sugar seals the foe in a sweet shell.'],
    shock: ['2 回合持續傷害(每回合 25%)', '月光雷電在水面泛起漣漪。', 'damage over 2 turns (25% each)', 'Moon thunder ripples across the water.'],
    swirl: ['元素擴散到其他敵人,全體追加 25%', '夢之風捲起元素,吹向所有敵人。', 'spreads the element to the others, +25% to all', 'The dream wind carries the element to everyone.'],
    blaze: ['3 回合持續傷害(每回合 20%)', '玫瑰花瓣著火,慢慢燃燒。', 'damage over 3 turns (20% each)', 'Rose petals catch fire and smoulder.'],
    bloom: ['這一下 ×1.3、隊伍回復 3%、下回合攻擊 +10%', '花茶泡開,香氣讓隊伍打起精神。', 'this hit ×1.3, team heals 3%, +10% attack next turn', 'Flower tea steeps; the scent lifts the team.']
  };
  const RX_PAIR = { steam: ['fire', 'water'], melt: ['fire', 'ice'], blast: ['fire', 'thunder'], freeze: ['water', 'ice'], shock: ['water', 'thunder'], swirl: ['wind', 'fire'], blaze: ['grass', 'fire'], bloom: ['grass', 'water'] };
  // 屬性珠 = 元素,徽章就用珠子的寶石圖
  const badgeImg = (el, cls) => EL[el] ? `<img class="eg-b ${cls || ''}" src="assets/ui/moon/${BADGE_IMG[el]}.webp?v=11" alt="${elName(el)}" draggable="false">` : '';
  function seen() { try { return (D.Game && D.Game.s && D.Game.s.elemSeen) || {}; } catch (e) { return {}; } }
  function markSeen(r) { try { const s = D.Game && D.Game.s; if (!s) return; s.elemSeen = s.elemSeen || {}; s.elemSeen[r] = (s.elemSeen[r] || 0) + 1; } catch (e) { /* ignore */ } }
  function guideHTML() {
    const sn = seen(), found = Object.keys(R).filter(r => sn[r] > 0).length;
    const els = ORB_EL.map(el => `<div class="eg-el">${badgeImg(el)}<b>${elName(el)}</b><small>${ORB_TXT[el]}</small><p>${L(EL_TXT[el][0], EL_TXT[el][1])}</p><p class="eg-pass"><b>${L(EL_PASSIVE[el].name[0], EL_PASSIVE[el].name[1])}</b>${L(EL_PASSIVE[el].text[0], EL_PASSIVE[el].text[1])}</p></div>`).join('');
    const rxs = Object.keys(R).map(r => {
      const [a, b] = RX_PAIR[r], t = RX_TXT[r], n = sn[r] || 0;
      const pair = r === 'swirl' ? `${badgeImg('wind')}<i>+</i><span class="eg-any">${['fire', 'water', 'thunder', 'ice'].map(x => badgeImg(x, 'sm')).join('')}</span>` : `${badgeImg(a)}<i>+</i>${badgeImg(b)}`;
      return `<div class="eg-rx${n ? '' : ' new'}"><div class="eg-pair">${pair}</div><div class="eg-txt"><h5>${rName(r)}${n ? `<em>${L('觸發過', 'seen')} ${n}</em>` : `<em class="no">${L('還沒觸發', 'not yet')}</em>`}</h5><b>${L(t[0], t[2])}</b><small>${L(t[1], t[3])}</small></div></div>`;
    }).join('');
    const order = ORB_EL;
    const grid = `<table class="eg-grid"><tr><th></th>${order.map(x => `<th>${badgeImg(x, 'sm')}</th>`).join('')}</tr>${order.map(a => `<tr><th>${badgeImg(a, 'sm')}</th>${order.map(b => { const r = react(a, b); return `<td class="${r ? 'y' : ''}">${r ? rName(r) : a === b ? '·' : ''}</td>`; }).join('')}</tr>`).join('')}</table>`;
    return `<div class="eg">
      <h3 class="pick-title">✦ ${L('元素反應指南', 'Element reactions')}</h3>
      <p class="eg-lead">${L(`屬性珠就是元素:♦紅 炎、✦藍 潮、☾金 雷、♣紫 風、♠暗 霜、♥愛心 花(花系角色在消愛心時出手)。打中敵人會在牠頭上留下元素,<b>換另一種元素的角色再打</b>就會起反應。已發現 ${found} / 8 種反應。`, `Orb colour is the element: ♦Flame ✦Tide ☾Thunder ♣Wind ♠Frost ♥Bloom (Bloom characters attack when hearts are cleared). A hit leaves its element on the enemy; <b>hit it with a character of another element</b> to set off a reaction. Found ${found} / 8.`)}</p>
      <h4>${L('六種元素', 'Six elements')}</h4><div class="eg-els">${els}</div>
      <h4>${L('八種反應', 'Eight reactions')}</h4><div class="eg-rxs">${rxs}</div>
      <h4>${L('反應表', 'Reaction chart')}</h4>${grid}<p class="eg-note">${L('左邊 = 已經在敵人身上的元素,上面 = 打過去的元素。', 'Left: the element already on the enemy · top: the element you hit with.')}</p>
      <h4>${L('戰鬥小技巧', 'Tips')}</h4>
      <ul class="eg-tips">
        <li>${L('隊伍放兩種會反應的元素(例如炎 + 潮的角色),同一手一起出手,就會一直觸發沸茶。編隊頁會列出這一隊能打出的反應。', 'Put two reacting elements in the team (e.g. a Flame and a Tide character) and attack together to keep brewing. The Team page lists the reactions your team can make.')}</li>
        <li>${L('每個角色有一句「元素天賦」(角色詳情頁):有的讓某種反應更強,有的專拆元素護盾,有的觸發反應時替隊伍回血。', 'Every character has an Element talent (see their details): some boost a reaction, some break shields, some heal the team on a reaction.')}</li>
        <li>${L('首領和精英有元素護盾:盾破前打不到血。用能跟盾起反應的元素打 ×2,同元素只有 ×0.25。', 'Bosses and elites carry an element shield: no HP damage until it breaks. Reacting elements hit it ×2, the same element only ×0.25.')}</li>
        <li>${L('怪物的攻擊也帶元素,會留在隊伍血條上;再被能反應的元素打到會更痛。消愛心回血可以洗掉。', 'Monster attacks leave their element on your HP bar; a reacting hit hurts more. Healing with hearts washes it off.')}</li>
        <li>${L('戰鬥中點「敵情」可以看每隻怪的元素和護盾。', 'Tap “Enemy info” in battle to see each enemy’s element and shield.')}</li>
      </ul></div>`;
  }
  const GUIDE_CSS = `
  .eg h4{margin:14px 2px 6px;color:#ffe3a3;font-size:15px;letter-spacing:.1em}
  .eg-lead{margin:4px 2px 2px;color:#e6efff;line-height:1.6}
  .eg-b{width:34px;height:34px;object-fit:contain;filter:drop-shadow(0 1px 2px #0009);vertical-align:middle}
  .eg-b.sm{width:22px;height:22px}
  .eg-els{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}
  .eg-el{background:rgba(120,165,255,.08);border-radius:12px;padding:8px 10px;display:grid;grid-template-columns:auto 1fr;column-gap:8px;align-items:center}
  .eg-el .eg-b{grid-row:span 2;width:40px;height:40px}
  .eg-el b{font-size:16px;color:#fff3da}.eg-el small{color:#a9c4ef}
  .eg-el p{grid-column:1/-1;margin:6px 0 0;font-size:12px;line-height:1.5;color:#d6e4ff}
  .eg-rxs{display:grid;gap:8px}
  .eg-rx{display:flex;gap:10px;align-items:center;background:rgba(120,165,255,.08);border-radius:12px;padding:8px 10px}
  .eg-rx.new{opacity:.85}
  .eg-pair{display:flex;align-items:center;gap:2px;flex:0 0 auto}
  .eg-pair i{font-style:normal;color:#ffe3a3;font-weight:900;margin:0 1px}
  .eg-any{display:grid;grid-template-columns:repeat(2,22px);gap:1px}
  .eg-txt{flex:1;min-width:0}
  .eg-txt h5{margin:0;font-size:17px;color:#ffe7a8;letter-spacing:.15em;display:flex;align-items:center;gap:8px}
  .eg-txt h5 em{font-style:normal;font-size:10px;letter-spacing:0;color:#bfe9c9;background:rgba(80,200,120,.15);border-radius:8px;padding:1px 6px}
  .eg-txt h5 em.no{color:#c9d5ee;background:rgba(255,255,255,.08)}
  .eg-txt b{display:block;font-size:13px;color:#fff;margin-top:2px}
  .eg-txt small{display:block;color:#a9c4ef;font-size:11.5px;margin-top:2px}
  .eg-grid{width:100%;border-collapse:separate;border-spacing:2px;font-size:11px;text-align:center}
  .eg-grid th{padding:2px}
  .eg-grid td{background:rgba(255,255,255,.04);border-radius:6px;height:26px;color:#7f93b8}
  .eg-grid td.y{background:rgba(232,194,122,.16);color:#ffe7a8;font-weight:900}
  .eg-note{font-size:11px;color:#a9c4ef;margin:4px 2px}
  .eg-tips{margin:0;padding-left:18px;color:#e2ecff;font-size:13px;line-height:1.6}
  .eg-tips li{margin:3px 0}
  .el-guide-entry{display:flex;align-items:center;gap:10px;width:100%;margin:8px 0}
  `;
  function hookGuide() {
    const UI = D.UI; if (!UI || UI._elemGuide) return;
    UI._elemGuide = true;
    UI.elemGuideHTML = guideHTML;
    if (UI.ACT) UI.ACT.elemguide = () => UI.sheet(guideHTML());
    const prev = UI.RENDER && UI.RENDER.dex;
    if (typeof prev === 'function') {
      UI.RENDER.dex = function () {
        const r = prev.apply(this, arguments);
        const scr = document.querySelector('#s-dex .scroll');
        if (scr && !scr.querySelector('.el-guide-entry')) {
          const n = Object.keys(R).filter(k => seen()[k] > 0).length;
          const html = `<button type="button" class="btn el-guide-entry" data-act="elemguide">${badgeImg('fire', 'sm')}${badgeImg('water', 'sm')}<span style="flex:1;text-align:left"><b>✦ ${L('元素反應指南', 'Element reactions')}</b><br><small>${L('已發現', 'Found')} ${n} / 8</small></span><span>›</span></button>`;
          const mon = scr.querySelector('.mon-entry');
          if (mon) mon.insertAdjacentHTML('afterend', html); else scr.insertAdjacentHTML('afterbegin', html);
        }
        return r;
      };
    }
  }

  /** 角色元素小徽章(卡片 / 圖鑑 / 抽卡結果用) */
  function chip(id, cls) { const el = charEl(id); return el ? `<img class="el-chip ${cls || ''}" src="assets/ui/moon/${BADGE_IMG[el]}.webp?v=11" alt="${elName(el)}" draggable="false">` : ''; }
  /** 一個標籤講完:寶石 + 元素 + 屬性珠(例如「炎・玫瑰紅珠」) */
  function tagHTML(id) {
    const el = charEl(id); if (!el) return '';
    const o = D.PZ && D.PZ.ORBS[D.PZ.orbOf(id)];
    return `<span class="tag el-tag">${chip(id)}${elName(el)}${o ? '・' + o.name + L('珠', ' orb') : ''}</span>`;
  }
  /** 角色詳情:元素 + 元素天賦 */
  function charHTML(id) {
    const el = charEl(id), t = traitText(id); if (!el) return '';
    const pairs = Object.keys(R).filter(r => { const p = RX_PAIR[r]; return r === 'swirl' ? (el === 'wind' || SWIRLABLE.has(el)) : p.includes(el); });
    return `<div class="skill el-trait"><h4><em class="el-em el-${el}">${badgeImg(el, 'sm')}${elName(el)}</em>${L('元素天賦', 'Element talent')}</h4>
      <p class="el-pass"><b>${L('元素特性・', 'Element trait: ')}${L(EL_PASSIVE[el].name[0], EL_PASSIVE[el].name[1])}</b>${L(':', ': ')}${L(EL_PASSIVE[el].text[0], EL_PASSIVE[el].text[1])}</p>
      <p>${t ? `<b>${L('個人天賦:', 'Talent: ')}${t.eff}</b>${L('。', '. ')}<span class="el-fl">${t.flavor}</span>` : ''}</p>
      <p class="el-can">${L('能參與的反應:', 'Reactions: ')}${pairs.map(r => `<span class="el-rx">${rName(r)}</span>`).join('')}</p></div>${tuneHTML(id)}`;
  }
  /** 角色詳情:各模式的平衡調整(玩家看得到角色在每個模式被調了多少) */
  function tuneHTML(id) {
    const M = [['auto', L('自動', 'Auto')], ['puzzle', L('轉珠', 'Puzzle')], ['chain', L('連線', 'Chain')], ['tap', L('點消', 'Tap')]];
    // 2026-12-21:不顯示倍率數字(×3.67 這種看起來很嚇人),改成「加強 / 大幅加強 / 削弱」
    const f = x => x >= 1.5 ? ['up', L('▲▲ 大幅加強', '▲▲ Much stronger')] : x > 1.04 ? ['up', L('▲ 加強', '▲ Stronger')] : x < 0.96 ? ['dn', L('▼ 削弱', '▼ Weaker')] : ['', '—'];
    const td = x => { const [c, t] = f(x); return `<td class="${c}">${t}</td>`; };
    const rows = M.map(([m, n]) => { const t = tuneMode(id, m) || { atk: 1, hp: 1 }; return `<tr><th>${n}</th>${td(t.atk)}${td(t.hp)}</tr>`; }).join('');
    return `<div class="skill el-tune"><h4>${L('各模式平衡調整', 'Balance per mode')}</h4><table><tr><th></th><th>${L('攻擊', 'ATK')}</th><th>${L('生命', 'HP')}</th></tr>${rows}</table><p class="el-fl">${L('為了讓每個角色在各模式都有用武之地做的調整,已經算進戰鬥數值裡。「—」是沒有調整。', 'Tuning so every character is useful in each mode; already in battle stats. "—" means unchanged.')}</p></div>`;
  }
  /** 編隊頁:這一隊能打出的反應 */
  function teamHTML(ids) {
    const t = teamReactions(ids); if (!t.els.length) return '';
    const miss = Object.keys(R).filter(r => !t.rx.includes(r));
    return `<div class="el-team"><div class="el-team-els">${t.els.map(el => badgeImg(el, 'sm')).join('')}<b>${L('這隊的反應', 'Team reactions')}</b></div>
      <div class="el-team-rx">${t.rx.length ? t.rx.map(r => `<span class="el-rx on">${rName(r)}</span>`).join('') : `<small>${L('目前沒有能互相反應的元素,換一個不同元素的角色試試。', 'No reacting elements yet; try a character of another element.')}</small>`}${miss.map(r => `<span class="el-rx">${rName(r)}</span>`).join('')}</div></div>`;
  }
  /* 新手教學:第一次遇到元素護盾時跳 3 步驟說明(只跳一次,存在 S.elemTut) */
  function tutorialHTML(el) {
    const ok = Object.keys(EL).filter(x => x !== el && shieldMul(el, x) > 1);
    const step = (n, t, d) => `<div class="el-tut-step"><em>${n}</em><div><b>${t}</b><p>${d}</p></div></div>`;
    return `<div class="el-tut"><h3>${L('元素護盾', 'Element shield')}</h3><div class="el-tut-shield">${badgeImg(el)}<span>${L('這隻怪身上有', 'This foe has a ')}<b>${elName(el)}${L('盾', ' shield')}</b></span></div>
      ${step(1, L('盾沒破,只會削盾', 'Until it breaks, you only chip the shield'), L('打在盾上的傷害不會扣血。用同一種元素打,削得很慢。', 'Hits do not reach HP. The same element barely scratches it.'))}
      ${step(2, L('換會起反應的元素', 'Use an element that reacts'), L('這些元素削盾比較快:', 'These cut it faster: ') + ok.map(x => badgeImg(x, 'sm')).join(''))}
      ${step(3, L('破盾後打出反應', 'Break it, then react'), L('打中會留下元素,再換另一種元素打就起反應(沸茶、煙花…)。', 'A hit leaves its element; another element sets off a reaction.'))}
      <div class="row mt"><button class="btn grow" data-act="elemguide">${L('看元素反應指南', 'Reaction guide')}</button><button class="btn gold grow" data-act="eltutclose">${L('知道了', 'Got it')}</button></div></div>`;
  }
  function maybeTutorial(m) {
    try {
      const S = D.Game && D.Game.s, UI = D.UI;
      if (!S || S.elemTut || !UI || !UI.sheet || typeof navigator === 'undefined' || navigator.webdriver) return;
      const st = m && m.stage, e = st && st.waves && st.waves.flat().find(x => x && x.eshield);
      if (!e) return;
      S.elemTut = 1; D.Game.save && D.Game.save();
      setTimeout(() => { const ov = UI.sheet(tutorialHTML(e.eshield.el)); if (UI.ACT) UI.ACT.eltutclose = () => UI.close(ov); }, 900);
    } catch (_) {}
  }
  /* 首頁:這關是哪種元素的茶會、隊伍裡有幾位吃得到 */
  if (D.UI) D.UI.blessHTML = (n, team) => {
    const el = D.blessOf && D.blessOf(n); if (!el) return '';
    const k = (team || []).filter(c => c && charEl(c.id) === el).length;
    return `<span class="home-bless${k ? ' on' : ''}">${badgeImg(el)} ${L(`${elName(el)}之茶會・${elName(el)}元素攻擊 +20%`, `${elName(el)} tea party · ${elName(el)} ATK +20%`)}<b>${L(`隊伍 ${k} 位`, `${k} in team`)}</b></span>`;
  };
  D.Elem = { EL, R, ORB_EL, CHAR_EL, EL_PASSIVE, tutorialHTML, chip, tagHTML, charHTML, teamHTML, TRAIT, charEl, traitText, teamReactions, react, shieldMul, skinEl, dressStage, ui, elName, rName, guideHTML, markSeen, reactPower, SET_OF_EL };
  function init() {
    wrapMaker(D, 'makeStage'); if (D.PZ) wrapMaker(D.PZ, 'makePuzzleStage');
    if (D.Tower && D.Tower.make && !D.Tower.make._elem) { const mk = D.Tower.make; const g = function () { return dressStage(mk.apply(this, arguments)); }; g._elem = true; D.Tower.make = g; }
    patchUnits(); patchPuzzle(); patchBattle(); hookGuide();
    const Gm = D.Game;
    if (Gm) for (const k of ['makePuzzle', 'makeBattle']) if (typeof Gm[k] === 'function' && !Gm[k]._elem) {
      const f = Gm[k]; const g = function (n, ev) { D.Elem._force = ev && ev.dgEl ? ev.dgEl : null; let out; try { out = f.apply(this, arguments); } finally { D.Elem._force = null; } maybeTutorial(out); return out; }; g._elem = true; Gm[k] = g;
    }
    if (typeof document !== 'undefined') addCss();
  }
  init();
  if (typeof document !== 'undefined' && document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
})();
