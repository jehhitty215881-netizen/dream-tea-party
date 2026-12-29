/* 2026-12-22 公告 + 兌換碼。
 * 公告:改 NEWS 這個陣列就好(start / end 是玩家手機當地日期,含頭含尾;draft: true = 還沒公開)。
 * 兌換碼:
 *   ① 專屬碼 / 期限碼:作者的產碼頁用私鑰簽章,這裡只有公鑰 → 看原始碼也做不出碼。
 *      內容 = 玩家ID(或 *)|流水號|到期日 YYYYMMDD(0 = 不限)|獎勵;碼 = 'DTP-' + base64url(內容 + 64 位元組簽章)
 *   ② 通用短碼:SHORT 放短碼的 SHA-256(不放明碼),每個存檔領一次。
 *   獎勵:g鑽石 o金幣 l葉子 c角色id*星數 e稀有度*件數,逗號分隔,例:g3000,calice*5,eUR*1
 * 存檔:S.pid 玩家ID、S.redeemed 已兌換、S.newsSeen 看過的公告。說明見 docs/mailbox.md */
(function () {
  'use strict';
  const D = globalThis.DC, UI = D && D.UI; if (!UI || !D.Game) return;
  const Gm = () => D.Game, esc = UI.esc, ACT = UI.ACT, L = (zh, en) => (D.L ? D.L(zh, en) : zh);
  const PUB = {"kty": "EC", "crv": "P-256", "x": "NLJm6ioOpPb-Xm479l11-k6qUvy_dXXUk27FxHqvi6g", "y": "E9TkYe3iqgxPPMig4kWKkqTorGqqaoAo96RnBgPsbFw"};
  const SHORT = {
    // 'sha256(大寫短碼) 的 hex': { id: 'tp2027', exp: 20270131, rw: 'g300' }
  };
  const NEWS = [
    { id: 'ur-mechanics2-20261229', start: '2026-12-29', end: '2027-01-20', icon: '📖', title: '10 位 UR 都有專屬機制了', en: 'All ten URs now have a unique mechanic',
      body: ['花（男）、提塔、妍＆冉、棉（雙人）、花（女）也換成新的機制,自動、轉珠、連線、點消都能用。', ['花（男）・改寫', '敵人打過來的那一擊不會痛,打多少就補多少血'], ['提塔・審判', '敵人被控制越久、左上角的倒數越大,大招越痛'], ['妍＆冉・收夢', '打倒的敵人變成夢影幫你打,最多 3 隻'], ['棉（雙人）・重現', '隊友放的大招會再放一次'], ['花（女）・免死', '受到致命傷不會倒,回到 30% 生命'], '這幾位原本的全隊加攻擊、無敵拿掉了,打法會跟以前不一樣。詳細說明在角色頁的「專屬機制」。'],
      enBody: ['Hua (M), Ti Ta, Yan & Ran, Mian (Duo) and Hua (F) have new mechanics too, in all four modes.', ['Hua (M): Rewrite', 'The next enemy hit deals no damage and heals you for the same amount'], ['Ti Ta: Verdict', 'The longer an enemy is held back, the harder her ultimate lands'], ['Yan & Ran: Dream Harvest', 'Defeated enemies become shades that fight for you, up to 3'], ['Mian (Duo): Encore Bloom', "Every teammate's ultimate goes off a second time"], ['Hua (F): Undying Moon', 'A fatal blow leaves you at 30% HP instead'], 'Their old team-wide ATK boosts and invincibility are gone, so they play differently now. See Unique mechanic on the character page.'], act: { t: '去看角色', en: 'See characters', go: 'team' } },
    { id: 'ur-mechanics-20261229', start: '2026-12-29', end: '2027-01-20', icon: '🌙', title: '四位 UR 有專屬機制了', en: 'Four URs gain their own mechanics',
      body: ['UR 不比數字大小,比的是打法。這四位的「全隊加攻擊」拿掉了,換成會改變整隊玩法的機制,自動、轉珠、連線、點消都能用。', ['花＆琳醬・結伴', '隊伍最前面兩位元素不同的隊友共用元素,顏色湊不起來的角色也能放在一起'], ['QQ軟糖（聖誕）・聖誕倒數', '數到 0 時隊友的大招同時準備好,趁歸零前先放完'], ['珜＆甯・合唱', '同一回合出手的元素越多種,追加的攻擊越重,適合四種顏色的隊伍'], ['柒七・星月同調', '每回合輪到一位隊友的元素當月光,全隊攻擊都算那個元素,輪到的那位攻擊更高'], '戰鬥中,卡片上的小標籤會顯示現在的狀態。詳細說明在角色頁的「專屬機制」。'],
      enBody: ['URs are about how you play, not bigger numbers. These four lose their team-wide ATK boosts and gain mechanics that change the whole team, in all four modes.', ['Hua & Lin: Paired Up', 'The first two teammates with different elements share them, so any colors can team up'], ['QQ Ruan Tang (Xmas): Countdown', "At zero, every teammate's ultimate is ready at once. Spend them first!"], ['Yang & Ning: Chorus', 'The more elements that act in one turn, the harder the extra hit. Best with four colors'], ['Qi Qi: Moonlight Attunement', "Each turn one teammate's element becomes the moonlight: every attack counts as it and that teammate hits harder"], 'A small tag on their card shows the current state in battle. Details are under Unique mechanic on the character page.'], act: { t: '去看角色', en: 'See characters', go: 'team' } },
    { id: 'feedback-20261229', start: '2026-12-28', end: '2027-01-15', icon: '💌', title: '玩家建議更新:自動鎖定、音量', en: 'Player requests: auto-target and volume',
      body: ['謝謝大家玩過之後告訴我們想法!這次先做這兩項:', ['自動鎖定', '轉珠、連線、點消會自動打最快要攻擊的敵人。自己點敵人時,以你點的為主。不需要的話可以在設定關掉'], ['音量滑桿', '音樂和音效改成 0～100% 自己拉。節奏舞台的歌曲和打擊音也能分開調(選歌畫面的「聲音」)'], ['關於 UR', '12/28 晚上曾經把 UR 的生命和攻擊加了 25%,現在改回原本的數值。UR 的特色是特殊機制和不同的打法,不是數字比較大']],
      enBody: ['Thank you for telling us what you think! Here are the first two:', ['Auto-target', 'Puzzle, Chain and Tap aim at the enemy who attacks next. Tapping an enemy yourself always wins, and you can turn this off in Settings'], ['Volume sliders', 'Music and sound effects now go from 0 to 100%. In the Rhythm Stage, song and hit sounds have their own sliders under Sound'], ['About URs', 'On the evening of Dec 28, URs briefly had 25% more HP and ATK. That is back to normal: URs stand out through special mechanics, not bigger numbers']], act: { t: '去編隊', en: 'Go to Team', go: 'team' } },
    { id: 'firstbattle-20261228', start: '2026-12-28', end: '2027-01-15', icon: '🔰', title: '輸了會告訴你怎麼打得過', en: 'Lost a battle? Now it tells you what to do',
      body: [['打輸的時候', '結算會寫出差在哪:等級差幾級、隊伍沒有人補血、裝備還沒穿,旁邊按一下就能處理'], ['戰鬥提示', '停 5 秒沒動,可以消的珠子會發亮。設定頁可以打開「戰鬥提示」'], ['新玩家', '第一場改成手把手帶,其他玩法和流派會一步一步開放。介紹朋友來玩更簡單了'], '已經在玩的人,進度和開放的內容都不變。'],
      enBody: [['After a defeat', 'The result says what is missing (levels, a healer, gear) and one tap fixes it'], ['Battle hints', 'Orbs you can clear glow after 5 idle seconds. Turn on Battle hints in Settings'], ['New players', 'The first battle is guided step by step, and other modes and playstyles open along the way'], 'Nothing changes for progress you already have.'], act: { t: '去出戰', en: 'Battle', go: 'home' } },
    { id: 'xieduo-yunqi-20261228', start: '2026-12-28', end: '2027-01-15', icon: '🐅', title: '新角色:謝拂衣＆謝長安、雲棲', en: "New characters: Xie Fuyi & Xie Chang'an, Yunqi",
      body: ['兩張新的 SR 卡加入普通池。立繪作者:彌谷、yun。', ['謝拂衣＆謝長安', '浮生酒店的姊弟檔:驅散增益、看穿弱點、提升全隊攻擊,奧義召喚白虎。流派:雙人合擊、偷取逆轉、加速連動'], ['雲棲', '獨角獸少年:淨化、治療、讓敵人混亂或沉默,開場替隊友抽命運牌。流派:溢補、控場處刑、賭運茶牌、日夜切換(光)']],
      enBody: ['Two new SR cards join the regular pool. The artists are credited on the cards.', ["Xie Fuyi & Xie Chang'an", 'The siblings of Fusheng Inn: remove buffs, expose weak spots, raise team ATK and summon a White Tiger. Playstyles: Duo Strike, Turnabout, Tempo Rush'], ['Yunqi', 'A unicorn boy who cleanses, heals, Confuses and Silences, and draws fate cards for the team at the start. Playstyles: Overheal, Lockdown, Tea Card Gamble, Day & Night (light)']], act: { t: '去召喚', en: 'Go to Summon', go: 'summon' } },
    { id: 'luckpop-20261224', start: '2026-12-24', end: '2027-01-10', icon: '🃏', title: '賭運茶牌:每回合自動翻牌', en: 'Tea cards now flip by themselves',
      body: ['隊伍有「賭運茶牌」流派時,每回合開始會自動跳出茶牌,選「收手」或「再賭一次」就好,不會再忘記。', ['不想每回合跳出來', '視窗最下面可以關掉,之後點左上角的牌一樣能賭'], ['自動戰鬥', '每回合會閃一下翻到的牌,不用按']],
      enBody: ['With the Tea Card Gamble playstyle, a card now pops up at the start of every turn. Just press Hold or Gamble.', ['Too often?', 'Turn it off at the bottom of the card. You can still tap the card at the top left'], ['Auto battle', 'The card you drew flashes each round, nothing to press']], act: { t: '去編隊', en: 'Go to Team', go: 'team' } },
    { id: 'weekly-20261224', start: '2026-12-24', end: '2027-01-10', icon: '👑', title: '每週首領、新手任務,還有角色補強', en: 'Weekly boss, starter tasks and character buffs',
      body: [['每週首領', '每週一換一隻,在限定回合內打出最多傷害。每隻怕兩種流派,打中弱點傷害 +50%。首頁「活動」或出戰視窗都能進去,通關第 10 關開放'], ['獎勵', '分數越高,獎勵越多,每週最多 💎220 和 🍃9。不限次數,倒下也算分'], ['戰績圖', '打完可以做成一張圖,分享給朋友比分數'],
        ['新手任務', '任務頁多了「新手」分頁,12 個步驟帶你認識所有玩法。老玩家做過的可以直接領'], ['角色補強', '四種玩法裡最弱的角色都變強了,例如烏米、LL・雙翼、羅卡、奧涅菈']],
      enBody: [['Weekly boss', 'A new one every Monday: deal as much damage as you can within the turn limit. Each boss is weak to two playstyles (+50% damage). Open it from Events or the battle window after stage 10'], ['Rewards', 'Higher scores earn more, up to 💎220 and 🍃9 a week. Unlimited tries, and falling early still counts'], ['Score card', 'Turn your result into a picture to share with friends'],
        ['Starter tasks', 'A new Starter tab under Quests: 12 steps through everything in the game. Anything you have already done can be claimed right away'], ['Buffs', 'The weakest characters in each mode got stronger, such as Umi, LL (Wings), Roka and Oneira']], act: { t: '去編隊', en: 'Go to Team', go: 'team' } },
    { id: 'miaoyan-20261224', start: '2026-12-24', end: '2027-01-10', icon: '🌊', title: '新角色:淼淼＆焱焱', en: 'New character: Miao Miao & Yan Yan',
      body: ['人魚與赤翼少年的水火雙人組(SR),加入普通池。立繪作者:草莓波波。', ['技能', '全隊護盾、攻擊提升;水火相遇會讓敵人「沸騰」,每回合受到持續傷害'], ['流派', '雙人合擊、護盾反擊、持續傷害'], ['元素天賦', '「沸茶」反應效果 +50%']],
      enBody: ['A water-and-fire duo, a mermaid and a crimson-winged boy (SR), joins the regular pool. The artist is credited on the card.', ['Skills', 'Shields and ATK for the whole team; when water meets fire, enemies Boil and take damage every turn'], ['Playstyles', 'Duo Strike, Shield Counter, Damage over Time'], ['Element talent', 'Brew reactions +50%']], act: { t: '去召喚', en: 'Go to Summon', go: 'summon' } },
    { id: 'teams-20261224', start: '2026-12-24', end: '2027-01-10', icon: '💾', title: '隊伍存檔:可以存 8 組', en: 'Saved teams: 8 slots',
      body: ['編隊頁的隊伍下面多了一排 1～8,點一下就換隊。', ['存隊伍', '點空格或「管理」,按「存入目前隊伍」。角色和順序都會記住,也可以自己取名'], ['出戰前換隊', '出戰視窗也能直接點數字換隊'], '裝備跟著角色走,換隊時不用重穿。'],
      enBody: ['The Team page now has a row of slots 1–8. Tap one to switch teams.', ['Save a team', 'Tap an empty slot or Manage, then Save current team. Members and order are kept, and you can name it'], ['Before a battle', 'The battle window has the same numbers, so you can switch there too'], 'Gear stays with each character, so nothing needs re-equipping.'], act: { t: '去編隊', en: 'Go to Team', go: 'team' } },
    { id: 'stage600-20261224', start: '2026-12-24', end: '2027-01-10', icon: '🗺', title: '主線加到 600 關,再加 3 個新流派', en: 'Main stages up to 600, plus 3 new playstyles',
      body: ['第 301～600 關開放了,四種模式都有,越後面越難,第 600 關適合練滿的隊伍挑戰。', ['選關表', '首頁和出戰視窗的「選關」可以直接跳到任何打過的關卡,也看得到每關幾顆星'], ['新成就', '通關 400、500、600 關,還有更多累計星星的獎勵'],
        ['加速連動', '放技能累積節拍,集滿 4 拍全隊再打一輪'], ['雙人合擊', '雙人角色出手時搭檔補一刀;4 位都是雙人角色,每 4 回合放合體大招'], ['偷取逆轉', '偷走敵人的增益;沒有增益就偷攻擊力'], '現在每一位角色都有自己的流派了。'],
      enBody: ['Stages 301–600 are open in all four modes. They keep getting harder, and stage 600 is a challenge for finished teams.', ['Stage list', 'Tap Stages on Home or in the battle window to jump to any stage you have reached and see its stars'], ['New achievements', 'Rewards for clearing stages 400, 500 and 600, and for more total stars'],
        ['Tempo Rush', 'Skills build beats; at 4 beats the whole team attacks again'], ['Duo Strike', 'The partner of a duo character strikes too; four duos unleash a Union Strike every 4 turns'], ['Turnabout', 'Steal enemy buffs, or their ATK when there is none'], 'Every character now has a playstyle.'], act: { t: '去編隊', en: 'Go to Team', go: 'team' } },
    { id: 'luck-20261224', start: '2026-12-24', end: '2027-01-10', icon: '🃏', title: '新流派:賭運茶牌、持續傷害、直傷集火', en: 'New playstyles: Tea Cards, DoT, Focus Fire',
      body: ['三個新流派,同流派的角色上場 3 位就會啟動,四種模式都有。', ['賭運茶牌', '每回合翻一張牌,出手前可以收手或再賭一次。賭贏效果加倍,最多 4 倍;賭輸這回合攻擊 -10%。連輸兩次後,下一次必中'], ['怎麼賭', '轉珠、連線、點消:點左上角的牌。自動戰鬥:點牌的標籤換賭法(穩健、看情況、梭哈)'],
        ['持續傷害', '持續傷害提高 25%,敵人倒下時會把剩下的傷害傳給其他敵人'], ['直傷集火', '一直打同一個敵人,傷害會越疊越高']],
      enBody: ['Three new playstyles. Bring three members of one to switch it on, in all four modes.', ['Tea Card Gamble', 'Flip a card every turn, then hold or gamble before you act. A win doubles it, up to ×4; a loss means -10% ATK this turn. After two losses in a row the next one always wins'], ['How to gamble', 'Puzzle, Chain, Tap: tap the card at the top left. Auto: tap the card tag to change style (Safe, Smart, All-in)'],
        ['Damage over Time', 'Damage over time +25%, and a fallen enemy passes on what is left'], ['Focus Fire', 'Keep hitting the same enemy and the damage keeps stacking']], act: { t: '去編隊', en: 'Go to Team', go: 'team' } },
    { id: 'dusk-20261224', start: '2026-12-24', end: '2027-01-10', icon: '🌗', title: '新流派:日夜切換', en: 'New playstyle: Day & Night',
      body: ['全隊 4 位都是光系或暗系、而且兩邊都有,就會啟動。白天光系強,夜晚暗系強,切換的瞬間有爆發。', ['轉珠・連線・點消', '月光金珠消得多變白天,夜幕暗珠消得多變夜晚'], ['自動戰鬥', '光系放大招變白天,暗系放大招變夜晚'], ['什麼時候切', '待越久加成越弱,但下次切換的爆發越強'],
        '另外,轉珠類的狀態標籤移到右上角,不會再蓋住角色,點一下看說明。'],
      enBody: ['Active when all four members are light or dark, with both present. Light is stronger by day, dark by night, and every switch bursts.', ['Puzzle, Chain, Tap', 'Clear more Moonlight Gold orbs for day, more Night Dark orbs for night'], ['Auto', 'A light ultimate brings day, a dark one brings night'], ['When to switch', 'Staying weakens the bonus but charges the next burst'],
        'Status tags in puzzle modes moved to the top right so they no longer cover your characters. Tap one for details.'], act: { t: '去編隊', en: 'Go to Team', go: 'team' } },
    { id: 'styles-20261224', start: '2026-12-24', end: '2027-01-10', icon: '🛡', title: '新機制:流派', en: 'New: Playstyles',
      body: ['同流派的角色上場 3 位,就會啟動流派效果,四種模式都有。在編隊頁點「流派」看名單。', ['護盾反擊', '護盾越厚打得越痛,擋下的傷害會反擊敵人'], ['控場處刑', '打被控制的敵人更痛,血量很低時直接打倒'], ['溢補', '補滿後多出來的血變成大量傷害,全補師隊也能贏'],
        ['新套裝', '荊棘茶盾、布偶劇場、星塵回聲,在套裝秘境的「流派」分頁']],
      enBody: ['Bring three members of one playstyle to switch it on, in all four modes. Tap Playstyle on the Team page to see who belongs.', ['Shield Counter', 'Thicker shields hit harder, and blocked damage strikes back'], ['Lockdown', 'Hit controlled enemies harder and finish them off at low HP'], ['Overheal', 'Extra healing becomes heavy damage, so all-healer teams can win'],
        ['New sets', 'Thorned Teashield, Puppet Theatre and Stardust Echo, under Playstyle in Set Dungeons']], act: { t: '去編隊', en: 'Go to Team', go: 'team' } },
    { id: 'rhythm-20261224', start: '2026-12-24', end: '2027-01-10', icon: '🎵', title: '新玩法:節奏舞台', en: 'New mode: Rhythm Stage',
      body: ['跟著歌點珠子的音樂玩法開放了!首頁和「出戰」都能進去,跟關卡進度和角色強弱都沒有關係。', ['歌曲', '19 首,遊戲裡的配樂都能打,每首有簡單、普通、困難、地獄,可選短版或完整版'], ['獎勵', '每天前 3 場:🪙500 + 💎10,拿到 S 再 💎5,全接再 💎5'], ['第一次玩', '先按「校正聲音」,會比較好打']],
      enBody: ['Tap orbs along to the music! Open it from Home or the battle menu. Stage progress and character power do not matter.', ['Songs', '19 songs (all the game music) with Easy, Normal, Hard and Hell, in short or full length'], ['Rewards', 'First 3 plays each day: 🪙500 + 💎10, plus 💎5 for an S and 💎5 for a Full Combo'], ['First time', 'Press Sync first so taps line up with the sound']], act: { t: '去玩玩看', en: 'Play now', go: 'rhythm' } },
    { id: 'art-contest-2027', draft: true, start: '2026-12-23', end: '2027-01-18', icon: '🎨', title: '角色雙人立繪招募競賽', en: 'Duo character art contest',
      body: ['在 Purenista 投稿雙人立繪,前三名保證收錄到夢境茶會,成為可以抽到的新角色!',
        ['投稿', '在 Purenista 標註 #夢境茶會雙人'], ['畫面', '雙角色為主,背景純白或純灰,四周留白'], ['註記', '一定要寫角色名稱,稱號選填'],
        ['第一名', '自己的角色滿星 + 💎3000'], ['二、三名', '自己的角色滿星 + 💎1500'], ['其他入選', '💎1000'], ['參加獎', '💎300'],
        '作品須為本人創作。獎勵用兌換碼發送,請先到「設定」複製玩家 ID。'], link: null },
    { id: 'battle-gear-20261224b', start: '2026-12-24', end: '2027-01-10', icon: '⚔️', title: '技能・關卡・裝備大更新', en: 'Skills, stages & gear update',
      body: ['戰鬥、關卡和裝備一起整理過。', ['角色技能', '連線、點消的技能冷卻縮短,補血溢出一半變護盾,多位角色加強'], ['關卡難度', '300 關重新校準,不再突然變超難;點消的敵人更耐打'], ['元素茶會', '一般關卡輪流讓一種元素攻擊 +20%'],
        ['套裝秘境', '可以掃蕩,連續 30 次內必出 UR'], ['裝備', '智慧配裝會湊套裝,多的裝備可以合成'], '疾點手套 4 件太強,改成每一波多點 1 次。修正:連線第 100 關後有些「連擊盾」破不了。'],
      enBody: ['Battles, stages and gear were tuned together.', ['Skills', 'Shorter cooldowns in Chain and Tap, half of overhealing becomes a shield, many characters buffed'], ['Stages', 'All 300 stages recalibrated; no more sudden walls. Tap enemies are tougher'], ['Tea parties', 'Normal stages take turns giving one element ATK +20%'],
        ['Set dungeons', 'Sweeps added; a UR within every 30 runs'], ['Gear', 'Auto-equip builds sets; spare gear can be fused'], 'Quick-Tap 4-pc was too strong and now gives 1 extra tap per wave. Fixed: some combo shields past Chain stage 100 could not be broken.'], link: null },
    { id: 'qqxmas-2026', start: '2026-12-22', end: '2026-12-31', icon: '🎄', title: '期間限定:QQ軟糖(聖誕)', en: 'Limited: QQ Ruan Tang (Xmas)',
      body: ['聖誕限定池開放中!抽到 UR 時,50% 是 QQ軟糖(聖誕)。', ['期間', '12/22 ~ 12/31'], '花&琳醬的限定池到 12/26 為止,兩個池的保底分開計算。'],
      enBody: ['The Christmas banner is open! When you pull a UR, there\'s a 50% chance it\'s QQ Ruan Tang (Xmas).', ['Period', '12/22 - 12/31'], 'The Hua & Lin banner runs until 12/26. Each banner keeps its own pity.'], act: { t: '前往召喚', en: 'Go to Summon', go: 'summon' } }
  ];

  /* ---------- 玩家 ID ---------- */
  const AB = '23456789ABCDEFGHJKMNPQRSTUVWXYZ', PID = /^[2-9A-HJKMNP-Z]{8}$/;
  function pid() {
    const s = Gm().s; if (typeof s.pid === 'string' && PID.test(s.pid)) return s.pid;
    const u = new Uint8Array(8); (globalThis.crypto || {}).getRandomValues ? crypto.getRandomValues(u) : u.forEach((_, i) => { u[i] = Math.random() * 256; });
    s.pid = Array.from(u, v => AB[v % AB.length]).join(''); Gm().save(); return s.pid;
  }
  const obj = v => (v && typeof v === 'object' && !Array.isArray(v) ? v : {});
  const today = t => { const d = new Date(t == null ? Date.now() : t); return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate(); };

  /* ---------- 獎勵 ---------- */
  function parseRw(txt) {
    const r = { gems: 0, gold: 0, leaf: 0, chars: [], gear: [] };
    for (const p of String(txt).split(',')) {
      let m;
      if ((m = /^([gol])(\d{1,7})$/.exec(p))) r[{ g: 'gems', o: 'gold', l: 'leaf' }[m[1]]] += +m[2];
      else if ((m = /^c([a-z]+)\*(\d)$/.exec(p)) && Object.prototype.hasOwnProperty.call(D.charById, m[1])) r.chars.push([m[1], Math.min(+m[2], D.CFG.maxStar)]);
      else if ((m = /^e(R|SR|UR)\*(\d{1,2})$/.exec(p)) && +m[2] <= 20) r.gear.push([m[1], +m[2]]);
      else return null;
    }
    return r;
  }
  const rwText = r => [r.gems ? '💎 ' + r.gems : '', r.gold ? '🪙 ' + r.gold : '', r.leaf ? '🍃 ' + r.leaf : '',
    ...r.chars.map(([id, st]) => `${D.L ? (D.lang === 'en' && D.I18N ? D.I18N.translate(D.charById[id].name) : D.charById[id].name) : id}${st ? ' ' + '★'.repeat(st) : ''}`), ...r.gear.map(([q, n]) => L(`${q} 裝備 × ${n}`, `${q} gear × ${n}`))].filter(Boolean);
  function grant(r) {
    const s = Gm().s, V = D.EquipV2Draft; let gear = s.gear;
    for (const [q, n] of r.gear) for (let i = 0; i < n; i++) {   // 先試裝備,任何一件失敗就整組不發(不會只領到一半)
      const g = V && V.grantGear(Object.assign({}, s, { gear }), { rarity: q, source: 'code' }, Math.random); if (!g || !g.ok) return false; gear = g.save.gear;
    }
    s.gear = gear; s.gems = Math.min(1e9, s.gems + r.gems); s.gold = Math.min(1e9, s.gold + r.gold); s.leaf = Math.min(1e7, (s.leaf | 0) + r.leaf);
    for (const [id, st] of r.chars) { const o = s.owned[id]; if (o) o.star = Math.max(o.star | 0, st); else s.owned[id] = { lv: 1, star: st, sk: 1, bt: 0 }; }
    return true;
  }

  /* ---------- 兌換 ---------- */
  const b64 = t => { const b = atob(t.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - t.length % 4) % 4)); return Uint8Array.from(b, c => c.charCodeAt(0)); };
  async function decode(input) {
    const raw = String(input || '').trim(); if (!raw) return { err: 'empty' };
    if (!(globalThis.crypto && crypto.subtle)) return { err: 'unsupported' };
    const m = /DTP-([A-Za-z0-9_-]{90,600})/.exec(raw.replace(/\s+/g, ''));
    if (!m) {
      const h = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(raw.toUpperCase().replace(/\s+/g, ''))));
      const x = SHORT[Array.from(h, v => v.toString(16).padStart(2, '0')).join('')]; return x ? { to: '*', id: 's:' + x.id, exp: x.exp | 0, rw: x.rw } : { err: 'format' };
    }
    try {
      const u = b64(m[1]), body = u.slice(0, -64), sig = u.slice(-64);
      const k = await crypto.subtle.importKey('jwk', PUB, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['verify']);
      if (!await crypto.subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, k, sig, body)) return { err: 'format' };
      const p = new TextDecoder().decode(body).split('|'); if (p.length !== 4) return { err: 'format' };
      return { to: p[0], id: p[1], exp: +p[2] | 0, rw: p[3] };
    } catch (e) { return { err: 'format' }; }
  }
  let busy = false;
  async function redeem(input) {
    if (busy) return { ok: false, err: 'busy' }; busy = true;
    try {
      const c = await decode(input); if (c.err) return { ok: false, err: c.err };
      if (c.to !== '*' && c.to !== pid()) return { ok: false, err: 'owner' };
      const s = Gm().s; s.redeemed = obj(s.redeemed);
      if (Object.prototype.hasOwnProperty.call(s.redeemed, c.id)) return { ok: false, err: 'used' };
      if (c.exp && today() > c.exp) return { ok: false, err: 'expired' };
      const r = parseRw(c.rw); if (!r) return { ok: false, err: 'version' };
      if (!grant(r)) return { ok: false, err: 'gear' };
      s.redeemed[c.id] = today(); Gm().save(); return { ok: true, reward: r, text: rwText(r) };
    } finally { busy = false; }
  }
  const ERR = { empty: ['請先貼上兌換碼', 'Paste a code first'], format: ['兌換碼不正確,請完整貼上', 'This code is not valid; paste the whole code'], owner: ['這組碼是給別的玩家的,請確認玩家 ID', 'This code belongs to another player ID'],
    used: ['這組碼已經兌換過了', 'Already redeemed'], expired: ['這組碼已經過期', 'This code has expired'], version: ['遊戲版本太舊,請重新整理後再試', 'Please reload the game and try again'], gear: ['裝備發送失敗,請回報問題', 'Could not add the gear; please report this'],
    unsupported: ['這個瀏覽器不支援,請用 Chrome 或 Safari 開啟', 'Please open the game in Chrome or Safari'], busy: ['處理中…', 'Working…'] };

  /* Purenista 官方指南指定的聲明(文字不可改),放在設定和公告最下面 */
  const NOTICE = `<p class="pn-note pn-fan">${L('本遊戲是非官方的個人非營利二創。', 'This game is an unofficial, non-profit fan work by an individual.')} <button class="ai-link" data-act="aiinfo">${L('AI 使用說明', 'How AI is used')}</button></p><p class="pn-note" lang="ja">『ピュアニスタ』は、ENSAPIA Tokyo株式会社の商標です。『ピュアニスタ』に関わる著作権その他一切の知的財産権はENSAPIA Tokyo株式会社に属しており、このサイトはENSAPIA Tokyo株式会社とは、一切関係がありません。該当画像の転載、配布は禁止しています。</p>`;
  /* AI 使用說明(2026-12-24):首頁那行、設定、公告都能打開。換了工具或素材來源要一起改 */
  const AI = [
    ['👑', '作者做的', 'What the author does', '遊戲企劃和規則、美術方向、部分角色造型、投稿邀請與徵求同意，還有用手機試玩、抓問題。每個版本都由作者決定要不要用。', 'Game design and rules, art direction, some of the character looks, inviting artists and asking for their consent, and playtesting on a phone. The author decides what goes into every version.'],
    ['💻', '程式、數值、文字', 'Code, balance and text', '用 AI（Claude）協助製作，內容和方向由作者決定。', 'Made with help from AI (Claude), following the author’s decisions.'],
    ['🎵', '音樂', 'Music', '由作者下指令，用 AI 音樂工具 Suno 生成。', 'Generated with the AI music tool Suno from the author’s prompts.'],
    ['🖼', '介面、裝備、怪物圖', 'Interface, gear and monster art', '用 AI 生圖工具製作，再裁切整理。', 'Made with AI image tools, then cut and cleaned up.'],
    ['🎨', '角色立繪', 'Character art', '不是 AI 生成。是作者和玩家在 Purenista 搭配創作的造型，只用工具去背、裁切和放大。作者名字會標在角色名片上，部分還在補。', 'Not AI-generated. These are looks created in Purenista by the author and by players; tools were only used to remove backgrounds, crop and enlarge. Artists are credited on the character card (some names are still being added).']
  ];
  ACT.aiinfo = () => UI.sheet(`<h3 class="ai-h">${L('AI 使用說明', 'How AI is used')}</h3><p class="sub">${L('這款遊戲是非官方的個人非營利二創，製作時有使用 AI。', 'This is an unofficial, non-profit fan game, and AI was used to make it.')}</p>${AI.map(x => `<section class="ai-row"><b>${x[0]} ${L(x[1], x[2])}</b><p>${L(x[3], x[4])}</p></section>`).join('')}<button class="btn primary" style="width:100%;margin-top:12px" data-act="closeov">${L('知道了', 'Got it')}</button>`);
  const extra0 = UI.settingsExtra;
  UI.settingsExtra = () => (extra0 ? extra0() : '') +
    `<div class="set-row"><span>🎫 ${L('玩家 ID', 'Player ID')}<br><small class="sub pid-t">${pid()}</small></span><button class="pill on" data-act="pidcopy">${L('複製', 'Copy')}</button></div>
     <div class="set-row"><span>🎁 ${L('兌換碼', 'Redeem code')}</span><button class="pill on" data-act="redeem">${L('輸入', 'Enter')}</button></div>${NOTICE}`;
  ACT.pidcopy = () => {
    const ok = () => UI.toast(L('已複製玩家 ID', 'Player ID copied')), no = () => UI.toast(L('玩家 ID:', 'Player ID: ') + pid());
    try { navigator.clipboard.writeText(pid()).then(ok, no); } catch (e) { no(); }
  };
  ACT.redeem = () => UI.sheet(`<div class="mb-box"><h3>${L('兌換碼', 'Redeem code')}</h3>
      <p class="sub">${L('把收到的兌換碼完整貼上。專屬碼只有指定的玩家 ID 能用。', 'Paste the whole code. Personal codes only work for the player ID they were made for.')}</p>
      <textarea class="codebox" id="rd-in" rows="4" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="${L('貼上兌換碼', 'Paste your code')}"></textarea>
      <p class="mb-msg" id="rd-msg" role="status"></p>
      <div class="row" style="justify-content:center"><button class="btn primary" data-act="redeemgo">${L('兌換', 'Redeem')}</button></div>
      <p class="sub" style="text-align:center">${L('你的玩家 ID:', 'Your player ID: ')}<b class="pid-t">${pid()}</b></p></div>`);
  ACT.redeemgo = async (d, el) => {
    const box = el.closest('.mb-box'), t = box.querySelector('#rd-in'), msg = box.querySelector('#rd-msg'); el.disabled = true;
    const r = await redeem(t.value).catch(() => ({ ok: false, err: 'format' })); el.disabled = false;
    msg.className = 'mb-msg ' + (r.ok ? 'ok' : 'no'); msg.textContent = r.ok ? L('兌換成功!獲得 ', 'Redeemed! You got ') + r.text.join('、') : L(...ERR[r.err]);
    if (r.ok) { t.value = ''; UI.updateRes(); if (UI.cur !== 'puzzle' && UI.cur !== 'battle' && UI.RENDER[UI.cur]) UI.RENDER[UI.cur](); }
  };

  /* ---------- 公告 ---------- */
  const ymd = s => +s.replace(/-/g, '');
  const live = t => NEWS.filter(n => !n.draft && today(t) >= ymd(n.start) && today(t) <= ymd(n.end));
  const unseen = () => { const k = obj(Gm().s.newsSeen); return live().filter(n => !k[n.id]); };
  const card = n => {
    const en = D.lang === 'en', body = (en && n.enBody) || n.body;
    return `<article class="nw"><h4>${n.icon} ${esc(en ? n.en || n.title : n.title)}</h4>${body.map(b => Array.isArray(b) ? `<div class="nw-r"><span>${esc(b[0])}</span><b>${esc(b[1])}</b></div>` : `<p>${esc(b)}</p>`).join('')}
      ${n.link ? `<a class="btn sm nw-a" href="${esc(n.link)}" target="_blank" rel="noopener">${L('前往 Discord', 'Open Discord')}</a>` : ''}${n.act ? `<button class="btn sm nw-a" data-act="newsgo" data-go="${esc(n.act.go)}">${esc(en ? n.act.en : n.act.t)}</button>` : ''}</article>`;
  };
  let ov = null;
  function openNews(list) {
    const s = Gm().s; s.newsSeen = obj(s.newsSeen); live().forEach(n => { s.newsSeen[n.id] = 1; });
    for (const k of Object.keys(s.newsSeen)) if (!NEWS.some(n => n.id === k)) delete s.newsSeen[k];
    Gm().save();
    ov = UI.sheet(`<div class="mb-box"><h3>${L('公告', 'News')}</h3>${list.length ? list.map(card).join('') : `<p class="sub" style="text-align:center">${L('目前沒有公告', 'No news right now')}</p>`}
      <div class="row" style="justify-content:center;margin-top:10px"><button class="btn primary" data-act="newsclose">${L('知道了', 'Got it')}</button></div>${NOTICE}</div>`, () => { ov = null; });
    const d = document.querySelector('.news-btn .dot'); if (d) d.remove();
  }
  ACT.news = () => openNews(live());
  ACT.newsclose = () => { if (ov) UI.close(ov); };
  ACT.newsgo = d => { if (ov) UI.close(ov); if (d.go === 'rhythm') { if (D.Rhythm) D.Rhythm.open(); } else UI.go(d.go); };
  const chips0 = UI.homeChips;
  UI.homeChips = () => (chips0 ? chips0() : '') + `<button class="news-btn" data-act="news">📢 ${L('公告', 'News')}${unseen().length ? '<i class="dot"></i>' : ''}</button>`;
  /* 開遊戲自動跳一次:玩過的人才跳(新手先跑教學),而且等首頁沒有別的視窗 */
  let tries = 0;
  (function auto() {
    if (++tries > 40 || (navigator.webdriver && !globalThis.__newsTest)) return;
    const s = Gm().s, u = unseen(); if (!u.length) return;
    if (s.stats && (s.stats.battles || s.stats.pulls) && UI.cur === 'home' && !UI.stack.length) return openNews(u);
    setTimeout(auto, 900);
  })();

  const st = document.createElement('style');
  st.textContent = `
  .mb-box h3{margin:0 0 8px;text-align:center;letter-spacing:.15em}.mb-box .sub{font-size:12px;line-height:1.6}
  .pid-t{letter-spacing:.12em;font-family:ui-monospace,monospace;color:#f2eaff!important;user-select:all;-webkit-user-select:all}
  .mb-msg{min-height:1.5em;margin:8px 0;text-align:center;font-size:14px;line-height:1.5}.mb-msg.ok{color:#a5efb4}.mb-msg.no{color:#ffb3c4}
  .nw{margin:8px 0;padding:12px 14px;border-radius:12px;background:rgba(255,255,255,.07)}.nw h4{margin:0 0 6px;font-size:16px;color:#fff3d6;line-height:1.4}
  .nw p{margin:6px 0;font-size:13.5px;line-height:1.65;color:#e9e1f8}.nw-r{display:grid;grid-template-columns:5.2em 1fr;gap:8px;padding:4px 0;font-size:13.5px;line-height:1.5;border-top:1px solid rgba(255,255,255,.08)}.nw-r span{color:#bfb0dd}.nw-r b{color:#fff;font-weight:600}
  .pn-fan{font-size:12.5px!important;opacity:1!important;margin-bottom:-6px!important}
  #s-home .home-fan{position:relative;z-index:5;margin:0 0 10px;text-align:center;font-size:12px;line-height:1.5;letter-spacing:.08em;color:#e6dbff;text-shadow:0 1px 3px #1a0d33}
  .pn-note{margin:14px 4px 26px;padding-right:46px;font-size:11px;line-height:1.6;opacity:.8;text-align:left}
  .nw-a{display:table!important;margin:10px auto 0!important;text-decoration:none}
  .news-btn{position:absolute;left:10px;top:6px;z-index:6;min-height:36px;padding:0 13px;border-radius:18px;border:1px solid rgba(230,220,255,.75);background:linear-gradient(180deg,#5b3f92e6,#35225fe6);color:#fff;font-size:13px;font-weight:700;letter-spacing:.06em;box-shadow:0 2px 8px #0008}
  .news-btn .dot{position:absolute!important;right:-2px!important;top:-2px!important;left:auto!important;width:11px!important;height:11px!important;border-radius:50%!important;border:1.5px solid #fff!important;background:#e2356b!important;padding:0!important;box-sizing:border-box!important}`;
  document.head.appendChild(st);
  D.Mail = { pid, redeem, decode, parseRw, NEWS, live, today };
  if (UI.cur === 'home' && document.getElementById('s-home')) UI.RENDER.home();   // 首頁還沒建好就不用重畫
})();
