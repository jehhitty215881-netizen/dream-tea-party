/* 英文版補充字典(2026-12-23)。index.html 裡的 D.EN 是舊的自動字典,之後新增的文字都寫在這裡。
 * 一行一句:中文|English。{} 代表會變的數字或名稱,英文用 {1} {2} 對應第幾個;{#} 只接受數字。
 * TERMS 另外會用在句子中間(裝備名、怪物名、屬性名這類詞)。檢查有沒有漏翻:python3 tests/i18n_en.py */
(function () {
  'use strict';
  const D = (globalThis.DC = globalThis.DC || {});
  const TERMS = `
機制|Special Play
荊棘茶盾|Thorned Teashield
布偶劇場|Puppet Theatre
星塵回聲|Stardust Echo
茶會布偶|Tea Party Puppet
流派|Playstyle
開場應援・合唱|Opening Cheer: Chorus
戰鬥開始時,全隊怒氣 +12,並獲得 40% 攻擊的護盾(3 回合)。「合唱」:同一回合出手的隊友元素越多種,追加的合唱越重。|At battle start, the team gains 12 energy and a shield worth 40% ATK (3 turns). Chorus: the more elements that act in one turn, the harder the extra chorus hits.
前方女孩舉手散播光效:全隊行動加速 12%(3 回合)、怒氣 +8;後方女孩用光芒吸引敵人:全體敵人命中降低(3 回合),隨機一名敵人有 35% 機率目眩(動彈不得 1 回合)。|The front girl raises her hand in a spray of light: team speed +12% (3 turns) and +8 energy. The back girl draws the enemies in with her glow: all enemies lose accuracy (3 turns), and one random enemy has a 35% chance to be dazzled (cannot act for 1 turn).
開啟偶像舞台 5 回合(開大招時會放她們的歌):「合唱」威力加倍,每 1 回合全隊怒氣 +7,全體敵人命中降低。「安可」:其他隊友立刻再行動一次。全隊行動加速 15%(5 回合),回復 70% 攻擊的生命,獲得 80% 攻擊的護盾(3 回合);全體敵人有 50% 機率被光芒吸引(動彈不得 1 回合)。|Opens the idol stage for 5 turns (their song plays): Chorus is doubled, the team gains 7 energy every turn and all enemies lose accuracy. Encore: every other teammate acts again at once. Team speed +15% (5 turns), heals 70% ATK and grants a shield worth 80% ATK (3 turns). All enemies have a 50% chance to be dazzled (cannot act for 1 turn).
星之約定|Promise of Stars
戰鬥開始時,隊伍最前面兩位元素不同的隊友「結伴」3 回合:出手後,再用搭檔的元素補一擊(45%),自己就能觸發元素反應。|At battle start, the first two teammates with different elements pair up for 3 turns: after each hit they strike again with their partner's element (45%), setting off element reactions on their own.
結伴延續 3 回合;展開「星鹿領域」5 回合:全隊技能冷卻加快 20%,每回合回復 35% 攻擊。|The pair lasts 3 more turns. Opens the Starfawn Field for 5 turns: team skill cooldowns run 20% faster and everyone heals 35% ATK every turn.
結伴延續 5 回合;花散播星光、琳醬延長祝福,展開強化版「星鹿之約」6 回合:全隊技能冷卻加快 30%,每回合回復 45% 攻擊;全隊行動加速 20%(4 回合)。|The pair lasts 5 more turns. Hua scatters starlight and Lin holds the blessing: a stronger Starfawn Promise for 6 turns, with team skill cooldowns 30% faster and 45% ATK healing every turn. Team speed +20% (4 turns).
聖誕倒數|Christmas Countdown
戰鬥開始時倒數 4 回合,數到 0 時,隊友的怒氣全滿(她自己不算)。|Counts down 4 turns from the start of battle. At zero, every teammate's energy is full (her own is not).
金色星光灑落:全體敵人受到 420% 光屬傷害,並開始「聖誕倒數」3 回合:數到 0 時,隊友的怒氣全滿。|Golden starlight falls: all enemies take 420% light damage, and a 3-turn Christmas Countdown begins. At zero, every teammate's energy is full.
星月同調|Moonlight Attunement
戰鬥開始時,全隊獲得 50% 攻擊的護盾(3 回合)。她在場時,每回合輪到一位隊友的元素當「月光」(照編隊順序),全隊攻擊都算那個元素,元素反應效果 +30%,輪到的那位攻擊 +50%;我方每行動一次,就對全體敵人追加一次該角色 20% 攻擊的「星月追擊」,並把月光留在敵人身上。|At battle start, the team gains a shield worth 50% ATK (3 turns). While she is present, each turn one teammate's element becomes the moonlight (in team order): every attack counts as that element, reactions are 30% stronger, and that teammate gains 50% ATK. Every ally action also hits all enemies for 20% of that ally's ATK (Star-Moon Chase) and leaves moonlight on them.
展開星月領域 5 回合:「星月追擊」威力 ×1.6;全隊怒氣 +6;對全體敵人造成 80% 傷害。|Opens the Star-Moon Field for 5 turns: Star-Moon Chase power ×1.6. The team gains 6 energy and all enemies take 80% damage.
月光共鳴 5 回合:全隊元素反應效果再 +60%,「星月追擊」威力 ×1.8;全體敵人受到 340% 傷害(算當下的月光元素)。|Moonlight resonance for 5 turns: team reactions another +60% and Star-Moon Chase power ×1.8. All enemies take 340% damage of the current moonlight element.
合唱追擊/舞台控場|Chorus strikes / Stage control
結伴共用元素/星鹿領域|Shared elements / Starfawn field
光屬爆發/聖誕倒數|Light burst / Christmas countdown
月光換元素/全體追擊|Moonlight elements / Team-wide chase
免死・月光庇佑|Undying Moon
戰鬥開始時,每位隊友都有一次「免死」:受到致命傷不會倒下,回到 30% 生命。|At battle start, every ally can survive one fatal blow: instead of falling, they return to 30% HP.
全隊的「免死」重新準備好。展開月下淨土 5 回合:每回合全隊回復 100% 攻擊,且受到的治療 +50%;全隊獲得 80% 攻擊的護盾。|Undying Moon is ready again for the whole team. Opens the Moonlit Sanctuary for 5 turns: heals the team for 100% ATK every turn and healing received is +50%. The team gains a shield worth 80% ATK.
改寫命運|Rewritten Fate
戰鬥開始時,每位隊友都有一次「改寫」:敵人打過來的下一擊不會受傷,打多少就回復多少生命。|At battle start, every ally can rewrite one hit: the next enemy attack deals no damage and heals them for the same amount.
改寫生命最多的敵人的命運:造成 180% 傷害,沉默 2 回合、行動延遲(減速 40%,2 回合)。|Rewrites the fate of the enemy with the most HP: deals 180% damage, silences it for 2 turns and slows it by 40% for 2 turns.
全隊的「改寫」重新準備好。展開故事書領域 5 回合:敵方技能冷卻速度 -40%,每 1 回合飛出撲克牌,對全體敵人造成 55% 傷害,並讓隨機一名敵人沉默 1 回合;全體敵人行動延遲(減速 40%)3 回合。|Rewrite is ready again for the whole team. Opens the Storybook Realm for 5 turns: enemy skill cooldowns run 40% slower, and every turn flying cards deal 55% damage to all enemies and silence a random one for 1 turn. All enemies are slowed by 40% for 3 turns.
重現・雙生光環|Encore Bloom: Twin Halo
隊友放的大招會再放一次(30% 效果)。戰鬥開始時,全隊獲得 60% 攻擊的護盾(4 回合),並持續回血 3 回合(每回合 60% 攻擊)。|Every teammate's ultimate goes off a second time at 30% power. At battle start, the team gains a shield worth 60% ATK (4 turns) and heals 60% ATK every turn for 3 turns.
前方女孩淨化全隊並回復 120% 攻擊,後方角色替全隊加 12 點怒氣,讓下一個大招更快到。|The girl in front cleanses the team and heals 120% ATK; the one behind gives everyone 12 energy, so the next ultimate comes sooner.
兩人共同展開聖域 5 回合:「重現」的效果 ×1.5,每 1 回合全隊回復 55% 攻擊並淨化負面狀態,友方受到的治療 +40%;全隊獲得 100% 攻擊的護盾(3 回合)。|The two open a sanctuary for 5 turns: Encore Bloom is ×1.5, and every turn the team heals 55% ATK and is cleansed. Healing received is +40%, and the team gains a shield worth 100% ATK (3 turns).
「審判」:把全體敵人身上的控制(沉睡、定身、混亂、沉默、減速)剩下的回合全部換成傷害,80% + 每回合 60%,最多算 8 回合,之後控制留 1 回合。接著展開仙境茶會 5 回合:敵方技能冷卻速度 -40%,每 1 回合對全體敵人造成 70% 傷害,並有 50% 機率讓隨機一名敵人混亂 1 回合。|Verdict: turns every remaining turn of control on all enemies (Sleep, Stun, Confuse, Silence, Slow) into damage: 80% plus 60% per turn, up to 8 turns; 1 turn of control stays. Then opens the Wonderland Tea Party for 5 turns: enemy skill cooldowns run 40% slower, and every turn all enemies take 70% damage with a 50% chance to Confuse a random one for 1 turn.
收夢|Dream Harvest
打倒的敵人會變成「夢影」幫忙攻擊(每回合 50% 攻擊),最多 3 隻;戰鬥開始時就有 1 隻。開場讓隨機一名敵人「入夢」(沉睡 1 回合)。|Defeated enemies become dream shades that fight for you (50% ATK every turn), up to 3. One is there from the start. At battle start, a random enemy falls asleep for 1 turn.
前方深紫裙的女孩施放「夢魘」:目標沉睡 1 回合並受到的傷害 +12%(3 回合),再對其造成 160% 傷害(沉睡時 +30%);後方白裙的女孩為全隊回復 70% 攻擊。|The girl in dark violet casts a nightmare: the target sleeps for 1 turn, takes +12% damage for 3 turns and suffers 160% damage (+30% while asleep). The girl in white heals the team for 70% ATK.
多 1 隻夢影,而且全部夢影立刻出手。把敵人拉進星空夢境 5 回合:敵方技能冷卻速度 -40%,每 1 回合對全體敵人造成 70% 傷害,並使隨機一名敵人沉睡 1 回合;立即使全體敵人沉睡(1 回合,70% 機率)。全隊獲得 80% 攻擊的護盾(3 回合)。|Adds 1 dream shade and all shades strike at once. Pulls the enemies into a starry dream for 5 turns: enemy skill cooldowns run 40% slower, and every turn all enemies take 70% damage and a random one sleeps for 1 turn. All enemies have a 70% chance to fall asleep for 1 turn. The team gains a shield worth 80% ATK (3 turns).
免死/強力治療|Survive a fatal blow / Strong healing
改寫攻擊/控場|Rewrites attacks / Control
大招重現/治療|Repeats ultimates / Healing
審判爆發/茶會控場|Verdict burst / Tea party control
收夢/夢境控場|Dream harvest / Dream control
謝拂衣＆謝長安|Xie Fuyi & Xie Chang'an
浮生酒店・掌櫃與帳房|Fusheng Inn · Keeper and Bookkeeper
霜・虎|Frost · Tiger
增益/削弱/白虎|Buff / Weaken / White Tiger
抗壓應對|Cool Under Pressure
長安什麼場面都見過:戰鬥開始時,全隊獲得 50% 異常抗性(4 回合)和 35% 攻擊的護盾(3 回合)。|Chang'an has seen it all: at battle start, the team gains 50% status resistance (4 turns) and a shield worth 35% ATK (3 turns).
茶酒微醺|Tea and Wine
對單體造成 92% 傷害,20% 機率讓目標微醺(混亂 1 回合)。|Deals 92% damage to one enemy, with a 20% chance to leave it tipsy (Confused for 1 turn).
微醺|Tipsy
掌櫃話術・冷面洞察|Smooth Talk, Cold Eye
拂衣談笑間讓對手放下敵意,長安看穿偽裝:驅散目標的增益,並看出弱點(受到傷害 +12%,3 回合);全體敵人攻擊 -12%,全隊攻擊 +16%(3 回合)。|Fuyi talks foes out of a fight while Chang'an sees through every disguise: removes the target's buffs and exposes its weak spot (+12% damage taken, 3 turns). All enemies have ATK -12% and the team gains ATK +16% (3 turns).
看穿弱點|Seen Through
放下敵意|Disarmed
掌櫃話術|Smooth Talk
白虎契・浮生夜宴|White Tiger Pact: Night Banquet
浮生夜宴|Night Banquet
白虎|White Tiger
解開白虎契:白虎現身 5 回合,持續攻擊敵人;對全體敵人造成 160% 傷害。帳房暗線同時發動:全隊怒氣 +12、獲得 90% 攻擊的護盾(3 回合)、攻擊 +24%(5 回合)。|The pact is released: the White Tiger appears for 5 turns and keeps attacking. Deals 160% damage to all enemies. The bookkeeper pulls his strings too: the team gains 12 energy, a shield worth 90% ATK (3 turns) and ATK +24% (5 turns).
浮生酒店|Fusheng Inn
雲棲|Yunqi
浮雲名冊・獨角獸少年|Book of Clouds · Unicorn Boy
光・雲|Light · Cloud
治療/淨化/命運牌|Heal / Cleanse / Fate Cards
浮雲名冊|Book of Clouds
戰鬥開始時翻開名冊,替每位隊友各抽三張命運牌,每張有 60% 機率生效:「風」加速 12%、「月」持續回血(每回合 40% 攻擊)、「星」攻擊 +12%(都是 3 回合)。|At battle start he opens the book and draws three fate cards for each ally, each with a 60% chance to work: Wind (speed +12%), Moon (heals 40% ATK every turn) and Star (ATK +12%), all for 3 turns.
命運牌・風|Fate Card: Wind
命運牌・月|Fate Card: Moon
命運牌・星|Fate Card: Star
飛牌|Flying Card
獨角獸淨化|Unicorn's Blessing
獨角獸低頭一碰,雜念都散了:淨化全體友方的負面狀態,全隊回復 125% 攻擊;夢境幻象讓隨機一名敵人有 40% 機率混亂(1 回合)。|One touch from the unicorn clears every worry: cleanses all allies and heals the team for 125% ATK. Its dream vision has a 40% chance to Confuse a random enemy (1 turn).
夢境幻象|Dream Vision
浮雲入夢|Into the Clouds
雲海漫進戰場,領域展開 5 回合:每 1 回合全隊回復 45% 攻擊,並有 30% 機率讓隨機一名敵人陷入幻象(混亂 1 回合)。卡牌操控:全體敵人 45% 機率沉默(1 回合)、減速 20%(3 回合);全隊攻擊 +22%(5 回合)。|A sea of clouds rolls in for 5 turns: every turn the team heals 45% ATK, with a 30% chance to Confuse a random enemy (1 turn). Card Control: all enemies have a 45% chance to be Silenced (1 turn) and are slowed by 20% (3 turns). The team gains ATK +22% (5 turns).
卡牌操控|Card Control
淼淼＆焱焱|Miao Miao & Yan Yan
人魚與赤翼・水火相生|Mermaid & Crimson Wings · Water and Fire
水・火|Water · Fire
護盾/增益/沸騰|Shield / Buff / Boil
水火相遇|When Water Meets Fire
戰鬥開始時,全隊獲得 40% 攻擊的護盾(3 回合),全體敵人陷入「沸騰」:每回合受到 15% 攻擊的持續傷害(3 回合)。|At battle start, the team gains a shield worth 40% ATK (3 turns) and all enemies start to Boil, taking damage worth 15% ATK every turn (3 turns).
沸騰|Boil
水花與火星|Splash & Spark
潮水為盾・火焰為刃|Shield of Tides, Blade of Flame
淼淼用潮水護住隊友,焱焱替大家點燃武器:全隊獲得 75% 攻擊的護盾、攻擊 +15%(3 回合)。|Miao Miao guards the team with the tide while Yan Yan sets their weapons alight: the team gains a shield worth 75% ATK and ATK +15% (3 turns).
水火共生領域|Realm of Water and Fire
水火共生|Water and Fire
水火相生|Water Feeds Fire
潮水與火焰一起湧現,領域展開 5 回合:每 1 回合替全隊補上 25% 攻擊的護盾;全體敵人「沸騰」,每回合受到 35% 攻擊的持續傷害(4 回合);全隊獲得 110% 攻擊的護盾(3 回合)、攻擊 +26%(5 回合)。|Tide and flame rise together, opening a realm for 5 turns: the team gains a shield worth 25% ATK every turn. All enemies Boil, taking damage worth 35% ATK every turn (4 turns). The team gains a shield worth 110% ATK (3 turns) and ATK +26% (5 turns).
安緹＆莉莉斯|An Ti & Lilith
艾萊利斯＆艾萊尼斯|Elerys & Elenis
塔巴思科＆塔塔醬|Ta Ba Si Ke & Ta Ta Jiang
藍寶＆海藍|Sapphire & Aquamarine
雪芙＆莓洛|Xue Fu & Mei Luo
糖零＆糖壹|Tang Ling & Tang Yi
無＆零|Wu & Ling
露娜公主|Princess Luna
魚仔公主|Princess Yu Zai
科爾溫|Corwin
烏米|Umi
莫薇|Mo Wei
霓槐|Ni Huai
LL・雙翼|LL (Wings)
奧涅菈|Oneira
瑟琳娜|Selina
提南|Tynan
蒂爾席娜|Tilsina
羅卡|Roka
熙奈|Xi Nai
黑狗|Hei Gou
愛麗絲|Alice
棉＆提塔子|Mian & Ti Ta Zi
普通池|Standard
QQ軟糖（聖誕）|QQ Ruan Tang (Xmas)
QQ軟糖(聖誕)|QQ Ruan Tang (Xmas)
花&琳醬|Hua & Lin
聖誕星光|Christmas Starlight
隊長技能|Leader Skill
暴擊率|Crit Rate
暴擊傷害|Crit DMG
效果命中|Effect Hit
效果抵抗|Effect RES
能量回復|Energy Regen
治療加成|Healing Bonus
反應傷害|Reaction DMG
持續傷害|DoT
套裝秘境|Set Dungeons
月影花冠|Moonshade Garland
赤焰茶晶|Crimson Tea Crystal
星月秘銀|Star-Moon Mithril
皇家薔薇|Royal Rose
幻蝶夢境|Butterfly Dream
聖潔白茶|Sacred White Tea
連擊花環|Combo Wreath
時之沙漏|Hourglass of Time
心之守護|Heart's Guard
珠色共鳴|Orb Resonance
破盾之刃|Shieldbreaker Blade
首領獵手|Boss Hunter
連鎖延時|Chain Extender
長鏈之心|Long-Chain Heart
連打節奏|Chain Rhythm
心鏈|Heart Chain
先發制人|First Strike
夢獵者|Dream Hunter
疾點手套|Swift-Tap Gloves
狂熱節拍|Fever Beat
連點迴旋|Tap Spiral
甜心點點|Sweetheart Tap
逆境之刃|Adversity Blade
星墜獵手|Starfall Hunter
熾焰紅茶|Blazing Black Tea
潮汐花瓷|Tidal Porcelain
月雷銀鈴|Moonthunder Bells
夢風羽扇|Dreamwind Fan
冰糖霜晶|Rock-Sugar Frost
花語香囊|Floral Sachet
頭飾|Head
項鍊|Necklace
服飾|Outfit
戒指|Ring
耳飾|Earrings
聖物|Relic
蝴蝶結髮夾|Ribbon Hairpin
珍珠髮冠|Pearl Tiara
星月王冠|Star-Moon Crown
玫瑰耳墜|Rose Earrings
星海耳墜|Star-Sea Earrings
月蝕耳墜|Eclipse Earrings
玫焰禮帽|Rosefire Hat
紅玉墜鍊|Ruby Pendant
熾焰禮服|Blazing Gown
焰心戒指|Flameheart Ring
赤晶耳墜|Red Crystal Earrings
紅茶壺組|Black Tea Set
青花禮帽|Blue Porcelain Hat
藍淚項鍊|Blue Tear Necklace
青花長袍|Blue Porcelain Robe
瓷花戒指|Porcelain Flower Ring
青瓷耳墜|Celadon Earrings
珍珠貝殼|Pearl Shell
新月銀冠|Silver Crescent Crown
月星項鍊|Moon-Star Necklace
雷紋披風|Thunder-Mark Cape
雷光戒指|Lightning Ring
銀鈴耳飾|Silver Bell Earrings
雷鳴星儀|Thunder Orrery
羽翼禮帽|Winged Hat
旋風項鍊|Whirlwind Necklace
風羽披風|Wind-Feather Cape
羽飾戒指|Feather Ring
白羽耳墜|White Feather Earrings
冰晶頭冠|Ice Crystal Crown
雪花項鍊|Snowflake Necklace
霜絨斗篷|Frost-Down Cloak
雪花戒指|Snowflake Ring
雪晶耳墜|Snow Crystal Earrings
冰糖水晶|Rock-Sugar Crystal
玫瑰花冠|Rose Garland
花露香瓶|Flower Dew Vial
花瓣禮裙|Petal Dress
玫瑰戒指|Rose Ring
櫻花耳墜|Cherry Blossom Earrings
新月冠冕|Crescent Diadem
月痕項鍊|Moon-Trace Necklace
月影禮服|Moonshade Gown
月輝戒指|Moonglow Ring
新月耳墜|Crescent Earrings
月影天球儀|Moonshade Globe
赤焰王冠|Crimson Flame Crown
焰晶項鍊|Flame Crystal Necklace
緋焰大衣|Scarlet Flame Coat
赤晶戒指|Red Crystal Ring
焰滴耳墜|Flame Drop Earrings
熔焰沙漏|Molten Hourglass
星輝冠冕|Starglow Diadem
星芒項鍊|Starburst Necklace
星月禮袍|Star-Moon Robe
星環雙戒|Twin Star Rings
星芒耳墜|Starburst Earrings
星環天球|Star-Ring Sphere
薔薇冠冕|Royal Rose Diadem
薔薇項鍊|Royal Rose Necklace
薔薇禮服|Royal Rose Gown
薔薇戒指|Royal Rose Ring
薔薇耳墜|Royal Rose Earrings
永恆薔薇罩|Eternal Rose Dome
幻蝶冠冕|Butterfly Diadem
幻蝶項鍊|Butterfly Necklace
幻蝶禮服|Butterfly Gown
幻蝶戒指|Butterfly Ring
幻蝶耳墜|Butterfly Earrings
蝶夢香水瓶|Butterfly Dream Perfume
白茶花冠|White Tea Garland
白茶項鍊|White Tea Necklace
白茶禮服|White Tea Gown
白茶戒指|White Tea Ring
珍珠耳墜|Pearl Earrings
白茶茶壺|White Tea Pot
花環髮冠|Wreath Tiara
花語項鍊|Flower Whisper Necklace
花舞禮服|Flower Dance Gown
花冠戒指|Garland Ring
花瓣耳墜|Petal Earrings
花環天球|Wreath Sphere
時針髮冠|Clock-Hand Tiara
沙漏項鍊|Hourglass Necklace
齒輪禮袍|Gearwork Robe
沙漏戒指|Hourglass Ring
沙漏耳墜|Hourglass Earrings
守心冠冕|Heartguard Diadem
天使心項鍊|Angel Heart Necklace
守心禮服|Heartguard Gown
守心戒指|Heartguard Ring
心形耳墜|Heart Earrings
天使心聖盃|Angel Heart Chalice
三色珠冠|Tricolor Orb Crown
共鳴珠項鍊|Resonant Orb Necklace
彩珠禮袍|Rainbow Orb Robe
虹彩戒指|Iridescent Ring
雙晶耳墜|Twin Crystal Earrings
共鳴天球|Resonance Sphere
破盾冠冕|Shieldbreaker Diadem
劍翼項鍊|Sword-Wing Necklace
破盾戰袍|Shieldbreaker Garb
赤刃戒指|Red Blade Ring
赤刃耳墜|Red Blade Earrings
破盾徽章|Shieldbreaker Badge
獵手冠冕|Hunter's Diadem
獵星項鍊|Star Hunter Necklace
獵手大衣|Hunter's Coat
紫晶獵戒|Amethyst Hunt Ring
紫晶耳墜|Amethyst Earrings
獵星羅盤|Star Hunter Compass
時鐘髮冠|Clock Tiara
沙漏墜鍊|Hourglass Pendant
延時禮袍|Timeweave Robe
時鐘戒指|Clock Ring
延時耳墜|Timeweave Earrings
延時天球|Timeweave Sphere
鏈心冠冕|Chainheart Diadem
鏈心項鍊|Chainheart Necklace
長鏈禮服|Long-Chain Gown
鏈心戒指|Chainheart Ring
翼心耳墜|Winged Heart Earrings
鏈心聖盃|Chainheart Chalice
節奏耳機|Rhythm Headphones
高音譜項鍊|Treble Clef Necklace
節奏禮服|Rhythm Gown
琴鍵戒指|Piano Key Ring
譜號耳墜|Clef Earrings
留聲機|Gramophone
心鏈冠冕|Heart Chain Diadem
心鏈項鍊|Heart Chain Necklace
心鏈禮服|Heart Chain Gown
翼心戒指|Winged Heart Ring
心鏈耳墜|Heart Chain Earrings
心鏈聖盃|Heart Chain Chalice
先鋒冠冕|Vanguard Diadem
先鋒星墜|Vanguard Star Pendant
先鋒軍裝|Vanguard Uniform
先鋒星戒|Vanguard Star Ring
先鋒耳墜|Vanguard Earrings
先鋒星盤|Vanguard Astrolabe
狼月冠冕|Wolf Moon Diadem
狼月項鍊|Wolf Moon Necklace
狼月大衣|Wolf Moon Coat
狼首戒指|Wolf Head Ring
月牙耳墜|Moon Fang Earrings
嘯月之月|Howling Moon
疾點護目鏡|Swift-Tap Goggles
齒輪懷錶|Gear Pocket Watch
疾點外套|Swift-Tap Jacket
疾點指環|Swift-Tap Ring
齒輪耳墜|Gearwork Earrings
疾點晶燈|Swift-Tap Crystal Lamp
貓耳耳機|Cat-Ear Headphones
唱片項鍊|Vinyl Necklace
節拍外套|Beat Jacket
雙碟戒指|Twin Disc Ring
音頻耳墜|Soundwave Earrings
狂熱唱盤|Fever Turntable
迴旋環冠|Spiral Crown
漩渦項鍊|Vortex Necklace
迴旋禮服|Spiral Gown
漩渦戒指|Vortex Ring
螺旋耳墜|Helix Earrings
迴旋天球|Spiral Sphere
甜心蝴蝶結|Sweetheart Bow
甜心項鍊|Sweetheart Necklace
甜心洋裝|Sweetheart Dress
甜心戒指|Sweetheart Ring
蝴蝶結耳墜|Ribbon Earrings
甜心糖瓶|Sweetheart Candy Jar
逆境冠冕|Adversity Diadem
血晶項鍊|Blood Crystal Necklace
逆境戰袍|Adversity Garb
碎心戒指|Broken Heart Ring
血晶耳墜|Blood Crystal Earrings
血之沙漏|Blood Hourglass
星墜冠冕|Starfall Diadem
星墜項鍊|Starfall Necklace
星墜大衣|Starfall Coat
星墜戒指|Starfall Ring
星墜耳墜|Starfall Earrings
星墜天球|Starfall Sphere
魔獸系|Beasts
植物系|Plants
幽靈系|Ghosts
魔像系|Golems
龍族系|Dragons
精靈系|Fairies
火屬型|Fire
冰屬型|Ice
暗／異界型|Dark
紫霧小狼|Violet Mist Pup
月紋戰狼|Moonmark War Wolf
夢魘狼王|Nightmare Wolf King
焰鬃狼|Flamemane Wolf
霜晶狼|Frost Crystal Wolf
虛影狼|Phantom Wolf
迷夢菇菇|Dreamy Shroom
玫瑰菇長|Rose Shroom Elder
貪食玫瑰后|Ravenous Rose Queen
熾焰蓮|Blazing Lotus
冰晶蓮|Ice Crystal Lotus
幽暗噬花|Gloom Devourer
茶會幽靈|Tea Party Ghost
紳士幽靈|Gentleman Ghost
月鐮死神|Moonscythe Reaper
焰魂幽靈|Flame Soul Ghost
霜語幽靈|Frost Whisper Ghost
鎖鏈沙漏|Chained Hourglass
紫晶魔像|Amethyst Golem
金紋魔像|Gilded Golem
晶冠巨像|Crystal Crown Colossus
熔岩魔像|Lava Golem
冰晶魔像|Ice Crystal Golem
虛空魔像|Void Golem
紫翼幼龍|Violet-Wing Whelp
月紋飛龍|Moonmark Wyvern
月冠龍王|Moon Crown Dragon King
赤焰龍|Crimson Flame Dragon
霜晶龍|Frost Crystal Dragon
暗影龍|Shadow Dragon
夢光蝶|Dreamlight Butterfly
紫翼精靈|Violet-Wing Fairy
夢境精靈女王|Dream Fairy Queen
焰翼精靈|Flame-Wing Fairy
霜翼精靈|Frost-Wing Fairy
暗翼精靈|Dark-Wing Fairy`;
  const TEXT = `
換模式自動配裝|Auto-equip on mode change
復原|Undo
配這位|This one
配整隊|Whole team
依「{}」模式・套裝也算進去|For {1} mode · set effects included
會看目前的模式、角色的定位和元素，自動湊 4＋2 或 2＋2＋2 套裝。上鎖的裝備不會被移動，也不會分解任何裝備。|Looks at your current mode and each character's role and element, then builds 4+2 or 2+2+2 sets. Locked gear is never moved and nothing is salvaged.
每一波可以多點 1 次|1 extra tap per wave
每一波前 2 回合，隊伍受到的攻擊傷害 -{}%|First 2 turns of each wave: team takes {1}% less attack damage
每一波前 2 回合，隊伍受到的攻擊傷害改成 -{}%|First 2 turns of each wave: reduction raised to {1}%
FEVER 多 1 回合，而且少 1 連擊就能進入|FEVER lasts 1 more turn and needs 1 less combo
隊伍沒有滿血時，自身傷害 +{}%|While the team is not at full HP: own damage +{1}%
隊伍沒有滿血時，自身傷害再 +{}%|While the team is not at full HP: own damage +{1}% more
一半算攻擊|Half counts as ATK
一半算生命|Half counts as HP
縮短技能冷卻|Shortens cooldowns
⚗ 裝備合成|⚗ Gear Fusion
⚗ 裝備合成：用不到的換成想要的套裝|⚗ Gear Fusion: turn spares into the set you want
只會用掉沒上鎖、沒人穿的裝備，先用副屬性最差的。想留的請先上鎖。|Only uses unlocked gear nobody is wearing, worst substats first. Lock anything you want to keep.
① 拿什麼換|① Trade in
② 想要的套裝|② Set you want
③ 部位|③ Slot
有 {} 件|{1} spare
閒置的 {} 不夠（{} / {}）|Not enough spare {1} ({2} / {3})
合成 {}　🪙 {}|Fuse {1}　🪙 {2}
金幣不夠，需要 🪙 {}|Not enough gold, need 🪙 {1}
閒置的裝備不夠|Not enough spare gear
集中打最快能打倒的敵人,控制技能挑攻擊最高的;避開盾、反擊、吸收,優先處理倒數炸彈|Focuses the enemy that falls fastest, uses control on the hardest hitter; avoids shields, counters and absorbs, and handles countdown bombs first
♛ 隊長・{}|♛ Leader · {1}
先花 20 秒認識三件事。想跳過可以按「略過」,之後在 ⚙ 設定裡能重看。|Three quick things, 20 seconds. Press Skip if you like; you can see this again from ⚙ Settings.
先召喚,再出戰|Summon first, then battle
用一開始的 💎 十連召喚,至少 1 張 SR 以上。抽完按「出戰」,有轉珠、自動、連線、點消四種玩法,挑喜歡的打就好。|Use your starting 💎 on a ten-pull; it has at least one SR or better. Then press Battle. There are four modes, Puzzle, Auto, Chain and Tap: play whichever you like.
點一下角色加入或移出,長按看技能。第 1 位是隊長,隊長技能在轉珠類玩法生效。|Tap a character to add or remove them, hold to see skills. The first slot is the leader; leader skills work in the puzzle modes.
接下來跟著新手任務走|Follow the starter tasks
裝備、元素反應、流派、每週首領,不用一次記住。「任務 → 新手」會一步一步帶你,做到就能領 💎。|Gear, element reactions, playstyles, the weekly boss: no need to learn them all at once. Quests → Starter walks you through step by step, with 💎 for each.
新手|Starter
輔助・治療|Support · Healing
輔助・護盾|Support · Shield
輔助・增益|Support · Buff
輔助・功能|Support · Utility
輔助・控場|Support · Control
輔助・機制|Support · Special Play
特殊・治療|Special · Healing
特殊・護盾|Special · Shield
特殊・增益|Special · Buff
特殊・功能|Special · Utility
特殊・控場|Special · Control
特殊・機制|Special · Special Play
治療・回血、淨化|Healing · heal & cleanse
護盾・護盾、減傷|Shield · shields & damage cut
增益・加攻擊、加暴擊|Buff · ATK & CRIT up
功能・加速、冷卻、怒氣|Utility · speed, cooldown, rage
控場・控制、削弱敵人|Control · disable & weaken
機制・召喚、引爆、追擊|Special Play · summon, detonate, follow-up
⚔️ 攻擊|⚔️ Attack
🌟 增益|🌟 Buff
🛡 防守|🛡 Defense
💫 控制|💫 Control
🎯 削弱|🎯 Weaken
🔮 轉珠|🔮 Orbs
單體爆發|Single-target Burst
全體攻擊|AoE
持續傷害|DoT
召喚・追擊|Summon / Follow-up
加攻擊|ATK Up
暴擊・技能威力|CRIT / Skill Power
冷卻・怒氣|Cooldown / Rage
護盾・減傷|Shield / Damage Cut
淨化・抵抗|Cleanse / Resist
睡眠・定身|Sleep / Stop
混亂・魅惑|Confuse / Charm
減速・延遲|Slow / Delay
破防・易傷|DEF Down / Vulnerable
降攻擊・命中|ATK / Accuracy Down
解盾|Shield Break
驅散增益|Dispel
變珠・強化珠|Convert / Enhance
加轉珠時間|More Orb Time
隊伍沒有治療或護盾,長期戰會很吃力。|No healing or shields in the team: long fights will be hard.
讓全隊更快行動、更快放技能。|Lets the team act and use skills faster.
讓敵人睡著、沉默、減速或變弱:敵人攻擊高時很好用。|Puts enemies to sleep, silences, slows or weakens them: great against hard hitters.
靠召喚、引爆、追擊這類特別的玩法。|Built around summons, detonation or follow-up attacks.
白翼與緋翼・花間姊妹|White & Scarlet Wings · Sisters
花・翼|Flower · Wing
背靠背的翅膀|Wings Back to Back
戰鬥開始時,全隊獲得 45% 攻擊的護盾、防禦 +10%(3 回合)。|At battle start, the team gains a shield worth 45% ATK and DEF +10% (3 turns).
花翼|Flower Wings
白翼守護・緋翼環繞|White Wings Guard, Scarlet Wings Embrace
一對白翼、一對緋翼把隊友圍在中間:全隊獲得 85% 攻擊的護盾(3 回合),防禦 +20%(3 回合)。|A pair of white wings and a pair of scarlet wings surround the team: the team gains a shield worth 85% ATK (3 turns) and DEF +20% (3 turns).
藍白紅花領域|Tricolor Flower Realm
花影|Flower Shade
盛開|Full Bloom
花間姊妹|Sisters Among Flowers
藍、白、紅的花一起盛開,領域展開 5 回合:每 1 回合全體敵人攻擊 -10%、防禦 -12%;全隊獲得 140% 攻擊的護盾(3 回合)、攻擊 +28%(5 回合)。|Blue, white and red flowers bloom together, opening a realm for 5 turns: all enemies lose 10% ATK and 12% DEF every turn. The team gains a shield worth 140% ATK (3 turns) and ATK +28% (5 turns).
紅心燭火・黑白雙子|Red Heart Candlelight · Black & White Pair
護盾/增益|Shield / Buff
火・暗|Fire · Dark
互相點亮|Lighting Each Other
戰鬥開始時,全隊獲得 40% 攻擊的護盾、攻擊 +8%(3 回合)。|At battle start, the team gains a shield worth 40% ATK and ATK +8% (3 turns).
彈指火星|Finger-Snap Spark
雙燭相映|Twin Candles
黑白兩人各舉起一盞燭火:全隊攻擊 +15%(3 回合),並獲得 75% 攻擊的護盾(3 回合)。|The black and white pair each raise a candle: team ATK +15% (3 turns) and a shield worth 75% ATK (3 turns).
燭光|Candlelight
紅心燭火領域|Red Heart Candle Realm
紅心燭火|Red Heart Candlelight
紅心蘋果上的燭火一起點燃,領域展開 5 回合:每 1 回合對全體敵人造成 40% 攻擊的燃燒傷害;全隊獲得 130% 攻擊的護盾(3 回合)、攻擊 +30%(5 回合)。|The candles on the red heart apples ignite together, opening a realm for 5 turns: all enemies take 40% ATK burning damage every turn. The team gains a shield worth 130% ATK (3 turns) and ATK +30% (5 turns).
永恆的沉星使者・妖精|Eternal Envoys of the Sinking Star · Fae
夢境控場/增益|Dream Control / Buff
星・翼|Star · Wing
迷途的領路人|Guides of the Lost
戰鬥開始時,全隊獲得 45% 攻擊的護盾(3 回合)。|At battle start, the team gains a shield worth 45% ATK (3 turns).
星羽|Star Feather
寧靜繁星|Silent Stars
一人收起敵人的聲音、一人點亮隊友的星光:全體敵人攻擊 -12%、減速 15%(3 回合);全隊攻擊 +16%(3 回合),並獲得 40% 攻擊的護盾(3 回合)。|One hushes the enemies, one lights the team's stars: all enemies lose 12% ATK and are slowed 15% (3 turns); the team gains ATK +16% and a shield worth 40% ATK (3 turns).
寂靜|Hush
沉星|Sinking Star
星光|Starlight
沉星領域|Sinking Star Realm
展開沉星領域 5 回合:每 1 回合全體敵人減速 25%,並有 30% 機率讓隨機一名敵人沉睡(1 回合);全隊立即獲得 120% 攻擊的護盾(3 回合)、攻擊 +28%(5 回合)。|Opens the Sinking Star Realm for 5 turns: every turn all enemies are slowed 25% and a random enemy has a 30% chance to fall asleep (1 turn). The team instantly gains a shield worth 120% ATK (3 turns) and ATK +28% (5 turns).
沉星使者|Envoys of the Sinking Star
甜點雙子・野餐時光|Dessert Twins · Picnic Time
治療/增益|Heal / Buff
花・甜|Flower · Sweet
一人一半|Half Each
戰鬥開始時,全隊防禦 +12%(4 回合),並持續回血 2 回合(每回合 50% 攻擊)。|At battle start, team DEF +12% (4 turns) and the team heals over 2 turns (50% ATK per turn).
叉子輕敲|Fork Tap
草莓分你吃|Share a Strawberry
一人切蛋糕、一人擠奶油:全隊回復 135% 攻擊,防禦 +20%(3 回合)。|One cuts the cake, one pipes the cream: heals the team for 135% ATK; DEF +20% (3 turns).
奶油護甲|Cream Armor
甜點野餐領域|Dessert Picnic Realm
鋪開野餐墊 5 回合:每 1 回合全隊回復 70% 攻擊;立即回復 100% 攻擊,全隊攻擊 +22%、防禦 +25%(5 回合),並獲得 60% 攻擊的護盾(3 回合)。|Spreads a picnic blanket for 5 turns: the team heals 70% ATK every turn. Instantly heals 100% ATK; team ATK +22% and DEF +25% (5 turns), plus a shield worth 60% ATK (3 turns).
甜甜的力量|Sweet Power
野餐邀請|Picnic Invitation
水之精靈・花鏡姊妹|Water Spirits · Flower Mirror Sisters
水屬護盾/增益|Water Shield / Buff
水・寶石|Water · Gem
水鏡|Water Mirror
戰鬥開始時,全隊獲得 60% 攻擊的護盾(4 回合)。|At battle start, the team gains a shield worth 60% ATK (4 turns).
水滴|Droplet
精靈的水幕|Spirits' Water Veil
兩道水幕疊在一起:全隊獲得 90% 攻擊的護盾(3 回合),生命最低的友方再多 70%;全隊攻擊 +10%(3 回合)。|Two veils of water overlap: the team gains a shield worth 90% ATK (3 turns), the lowest-HP ally gains 70% more; team ATK +10% (3 turns).
水之祝福|Water Blessing
水之花鏡領域|Water Flower Mirror
展開水之花鏡 5 回合:友方技能威力 +15%,每 1 回合替全隊補上 30% 攻擊的護盾;立即獲得 130% 攻擊的護盾(3 回合),全隊攻擊 +24%、行動加速 12%(5 回合)。|Opens the Water Flower Mirror for 5 turns: ally skill power +15% and the team gains a shield worth 30% ATK every turn. Instantly grants a shield worth 130% ATK (3 turns); team ATK +24% and action speed +12% (5 turns).
水流|Current
花鏡之水|Mirror Waters
沉月之地・黑白天秤|Land of the Sunken Moon · Black & White Scales
暗系控場/增益|Dark Control / Buff
暗・月|Dark · Moon
天秤兩端|Two Sides of the Scale
戰鬥開始時,全體敵人防禦 -10%、全隊攻擊 +8%(3 回合)。|At battle start, all enemies lose 10% DEF and the team gains ATK +8% (3 turns).
天秤|Scales
黑羽輕拂|Black Feather Brush
黑白玫瑰|Black & White Roses
黑玫瑰刺向敵人、白玫瑰落在隊友身上:對單體造成 230% 傷害,目標防禦 -15%(3 回合);全隊攻擊 +15%(3 回合)。|The black rose pierces an enemy, the white rose falls on allies: deals 230% damage to one enemy and lowers its DEF by 15% (3 turns); team ATK +15% (3 turns).
黑玫瑰|Black Rose
白玫瑰|White Rose
沉月領域|Sunken Moon Realm
月亮沉入黑水 5 回合:每 1 回合對全體敵人造成 35% 攻擊的傷害;全體敵人防禦 -20%、攻擊 -15%(4 回合),各有 35% 機率沉默(2 回合);全隊獲得 100% 攻擊的護盾(3 回合)、攻擊 +26%(5 回合)。|The moon sinks into black water for 5 turns: all enemies take 35% ATK damage every turn. All enemies lose 20% DEF and 15% ATK (4 turns), each with a 35% chance to be silenced (2 turns). The team gains a shield worth 100% ATK (3 turns) and ATK +26% (5 turns).
黑水|Black Water
沉月|Sunken Moon
禱告之聲|Voice of Prayer
沉月之地|Land of the Sunken Moon
霓虹螢幕・來玩吧|Neon Screen · Come Play
加速/功能|Haste / Utility
電・霓虹|Electric · Neon
連線成功|Connected
戰鬥開始時,全隊行動加速 12%(4 回合),怒氣 +8。|At battle start, team action speed +12% (4 turns) and rage +8.
點一下|Tap
來玩吧|Come Play
從螢幕裡伸手把大家拉進來:全隊行動加速 25%、攻擊 +16%(3 回合),技能冷卻縮短 1 回合。|Reaches out of the screen to pull everyone in: team action speed +25% and ATK +16% (3 turns); skill cooldowns shortened by 1 turn.
霓虹電流|Neon Current
霓虹領域|Neon Realm
螢幕亮起,霓虹領域展開 5 回合:友方技能威力 +12%,每 1 回合全體敵人減速 15%;全隊行動加速 28%、攻擊 +26%(5 回合),怒氣 +12;對全體敵人造成 110% 傷害。|The screen lights up and the Neon Realm opens for 5 turns: ally skill power +12% and all enemies are slowed 15% every turn. Team action speed +28% and ATK +26% (5 turns), rage +12; deals 110% damage to all enemies.
延遲|Lag
全員上線|Everyone Online
祈|Qi
湘|Xiang
捧月少年・月相之環|Moon Bearer · Ring of Phases
月之控場|Moon Control
月・水|Moon · Water
月相輪替|Turning Phases
戰鬥開始時,全體敵人被月光籠罩:攻擊 -12%(3 回合)。|At battle start, moonlight covers all enemies: ATK -12% (3 turns).
月光輕觸|Moonlight Touch
月相|Moon Phase
對單體造成 140% 傷害;全體敵人陷入「月相」:攻擊 -20%(3 回合),目標另外減速 25%(2 回合)。|Deals 140% damage to one enemy. All enemies fall under Moon Phase: ATK -20% (3 turns); the target is also slowed 25% (2 turns).
潮汐牽引|Tidal Pull
滿月領域|Full Moon Realm
展開滿月領域 5 回合:每 1 回合對全體敵人造成 40% 攻擊的傷害;立即造成 140% 傷害與「月蝕」(持續傷害 3 回合,每回合 50% 攻擊),全體敵人行動延遲(減速 35%,3 回合)、攻擊 -20%(4 回合),各有 40% 機率定身 1 回合。|Opens the Full Moon Realm for 5 turns: all enemies take 40% ATK damage every turn. Instantly deals 140% damage plus Eclipse (50% ATK per turn for 3 turns); all enemies are slowed 35% (3 turns), lose 20% ATK (4 turns), and each has a 40% chance to be stunned for 1 turn.
月蝕|Eclipse
月光凝結|Frozen Moonlight
捧月之人|Moon Bearer
霓幻淵洋的夜行貓|Night Cat of the Neon Abyss
速度輸出|Speed Damage
海・霓虹|Sea · Neon
夜行|Night Prowl
戰鬥開始時,自身行動加速 20%、25% 機率迴避攻擊(3 回合)。|At battle start, own action speed +20% and a 25% chance to dodge attacks (3 turns).
貓爪|Cat Claw
急速衝刺|Rapid Dash
瞬間衝到面前:對單體造成 2 段傷害(各 150%),自身行動加速 15%(3 回合)。|Dashes in at once: hits one enemy twice (150% each); own action speed +15% (3 turns).
加速|Haste
霓虹疾馳|Neon Rush
騎上霓虹機車衝過全場:對全體造成 280% 傷害,全體敵人受到的傷害 +15%(4 回合);兩隻寵物小魚一起追擊 5 回合(每 1 回合攻擊 60%);自身行動加速 30%、攻擊 +20%(4 回合)。|Rides the neon bike across the field: deals 280% damage to all enemies, which take +15% damage (4 turns). Two pet fish follow up for 5 turns (60% attack every turn). Own action speed +30% and ATK +20% (4 turns).
霓虹殘影|Neon Afterimage
寵物小魚|Pet Fish
引擎全開|Full Throttle
夜行貓的速度|Night Cat's Speed
銀河迷途公主・星月毛線球|Lost Galaxy Princess · Star-Moon Yarn
星・月|Star · Moon
古老的星月魔法|Ancient Star-Moon Magic
戰鬥開始時,全隊防禦 +15%,並持續回血 3 回合(每回合 40% 攻擊)。|At battle start, team DEF +15% and the team heals over 3 turns (40% ATK per turn).
星月魔法|Star-Moon Magic
毛線球滾滾|Rolling Yarn
編織星光|Weave Starlight
用星光織成毯子:全隊回復 140% 攻擊,並持續回血 2 回合(每回合 50% 攻擊)。|Weaves a blanket of starlight: heals the team for 140% ATK, then 50% ATK per turn for 2 turns.
星光毯|Starlight Blanket
星月毛線領域|Star-Moon Yarn Realm
展開星月毛線領域 5 回合:每 1 回合全隊回復 75% 攻擊,友方受到的治療 +25%;立即回復 110% 攻擊,全隊防禦 +30%、攻擊 +15%(5 回合)。|Opens the Star-Moon Yarn Realm for 5 turns: the team heals 75% ATK every turn and receives +25% healing. Instantly heals 110% ATK; team DEF +30% and ATK +15% (5 turns).
毛線護甲|Yarn Armor
星月祝福|Star-Moon Blessing
銀河王國的祝福|Blessing of the Galaxy Kingdom
疲憊的將軍・鎖鏈與劍|Weary General · Chains & Swords
暗・鎖|Dark · Chain
身經百戰|Battle-Worn
對處於減速、定身或防禦下降的敵人,所有攻擊傷害 +25%。|All attack damage +25% against enemies that are slowed, stunned or have lowered DEF.
軍刀斬|Saber Slash
枷鎖處決|Shackled Execution
鎖鏈纏住目標:防禦 -20%、減速 20%(3 回合),再造成 290% 傷害。|Chains bind the target: DEF -20% and slowed 20% (3 turns), then deals 290% damage.
枷鎖|Shackles
千鎖劍陣|Thousand-Chain Sword Array
鎖鏈與劍光同時展開:全體敵人防禦 -20%(4 回合)並受到 340% 傷害,再對目標落下一劍,追加 180% 傷害;各有 35% 機率被鎖住(定身 1 回合)。|Chains and sword light spread at once: all enemies lose 20% DEF (4 turns) and take 340% damage, then one more sword falls on the target for 180% damage. Each enemy has a 35% chance to be locked down (stunned for 1 turn).
鎖鏈束縛|Chain Bind
將軍的號令|General's Command
魚仔公主殿下・花海人魚|Her Highness Princess Fish · Mermaid of the Flower Sea
水屬治療/護盾|Water Healing / Shield
水・花|Water · Flower
泡泡見面禮|Bubble Greeting
戰鬥開始時,全隊獲得 50% 攻擊的護盾(3 回合)。|At battle start, the team gains a shield worth 50% ATK (3 turns).
水花|Splash
人魚的歌聲|Mermaid's Song
全隊回復 130% 攻擊,生命最低的友方再獲得 120% 攻擊的護盾(3 回合)。|Heals the team for 130% ATK; the lowest-HP ally also gains a shield worth 120% ATK (3 turns).
花海潮汐|Flower Sea Tide
花海與潮水湧上舞台 5 回合:每 1 回合全隊回復 70% 攻擊,40% 機率淨化各友方的負面狀態;全隊立即獲得 130% 攻擊的護盾(3 回合),行動加速 12%(5 回合)。|Flowers and tide flood the stage for 5 turns: every turn the team heals 70% ATK, with a 40% chance to cleanse each ally. The team instantly gains a shield worth 130% ATK (3 turns) and action speed +12% (5 turns).
順流|With the Current
人魚公主的歌|Song of the Mermaid Princess
粉貓耳・花裙與氣球|Pink Cat Ears · Flower Dress & Balloons
魅惑/增益|Charm / Buff
花・貓|Flower · Cat
煙花邀請|Fireworks Invitation
戰鬥開始時,全隊攻擊 +12%(4 回合)。|At battle start, team ATK +12% (4 turns).
氣球輕拍|Balloon Tap
回眸|Backward Glance
輕輕回頭看一眼:對單體造成 190% 傷害,50% 機率魅惑目標(混亂 1 回合);全隊攻擊 +15%(3 回合)。|A light glance back: deals 190% damage to one enemy with a 50% chance to charm it (confused for 1 turn). Team ATK +15% (3 turns).
粉色心情|Pink Mood
粉色花宴|Pink Flower Party
花朵與氣球布滿全場 5 回合:每 1 回合全體敵人防禦 -12%,並有 30% 機率魅惑隨機一名敵人(混亂 1 回合);全隊攻擊 +28%、暴擊率 +15%(5 回合),並獲得 80% 攻擊的護盾(3 回合);全體敵人攻擊 -15%(4 回合)。|Flowers and balloons fill the field for 5 turns: every turn all enemies lose 12% DEF and a random enemy has a 30% chance to be charmed (confused for 1 turn). Team ATK +28% and crit rate +15% (5 turns), plus a shield worth 80% ATK (3 turns). All enemies' ATK -15% (4 turns).
花香|Floral Scent
氣球驚喜|Balloon Surprise
看呆了|Starstruck
花宴主人|Party Host
獨角花冠・蝶舞花環|Unicorn Flower Crown · Butterfly Wreath
花系增益|Floral Buff
花・蝶|Flower · Butterfly
花環庇佑|Wreath's Protection
在場時,我方全隊攻擊 +8%(與其他光環取最高)。|While on the field, team ATK +8% (only the highest aura counts).
蝶翼輕點|Wing Tap
蝴蝶之舞|Butterfly Dance
蝴蝶停在每個人肩上:全隊攻擊 +25%、技能更快(行動加速 12%,3 回合),並回復 50% 攻擊。|A butterfly lands on every shoulder: team ATK +25% and action speed +12% (3 turns), and the team heals 50% ATK.
蝶舞|Butterfly Dance
蝶舞加速|Butterfly Haste
蝴蝶花環領域|Butterfly Wreath Realm
展開蝴蝶花環領域 5 回合:友方技能威力 +20%,每 1 回合全隊回復 45% 攻擊;全隊攻擊 +32%、暴擊率 +15%、行動加速 15%(5 回合)。|Opens the Butterfly Wreath Realm for 5 turns: ally skill power +20% and the team heals 45% ATK every turn. Team ATK +32%, crit rate +15% and action speed +15% (5 turns).
花環祝福|Wreath Blessing
獨角花冠|Unicorn Flower Crown
星月權杖・藍色星海|Star-Moon Staff · Blue Sea of Stars
星月爆發|Star-Moon Burst
光・星月|Light · Star-Moon
星辰共鳴|Star Resonance
戰鬥開始時,自身攻擊 +20%、暴擊率 +15%(4 回合)。|At battle start, own ATK +20% and crit rate +15% (4 turns).
星光點|Star Spark
星墜|Falling Star
召喚流星:對單體造成 240% 傷害,再對全體造成 60% 傷害。|Calls down a meteor: deals 240% damage to one enemy, then 60% damage to all enemies.
星月權杖|Star-Moon Staff
舉起星月權杖:自身攻擊 +30%(4 回合),對全體造成 320% 傷害,全體敵人受到的傷害 +15%(4 回合);再落下 4 顆流星(各 60%,隨機目標)。|Raises the Star-Moon Staff: own ATK +30% (4 turns), deals 320% damage to all enemies, which take +15% damage (4 turns), then 4 meteors fall on random enemies (60% each).
權杖之力|Power of the Staff
星痕|Star Mark
星海權杖|Staff of the Star Sea
沉睡主宰・永眠的博學者|Lord of Slumber · Ever-Sleeping Scholar
夢境控場|Dream Control
夢・月|Dream · Moon
月牙抱枕|Moon Pillow
沉入夢境|Sink into Dreams
對單體造成 130% 傷害並拖入「夢境」:行動延遲(減速 40%,2 回合);有 35% 機率直接睡著(1 回合)。|Deals 130% damage to one enemy and pulls it into a dream: slowed 40% (2 turns), with a 35% chance to fall asleep (1 turn).
月之領域|Moon Realm
展開月之領域 5 回合:每 1 回合全體敵人受到 25% 攻擊的傷害,並有 30% 機率讓隨機一名敵人混亂(1 回合);立即對全體造成 120% 傷害,各有 45% 機率睡著(1 回合),並減速 25%(3 回合)。|Opens the Moon Realm for 5 turns: every turn all enemies take 25% ATK damage and a random enemy has a 30% chance to be confused (1 turn). Instantly deals 120% damage to all enemies, each with a 45% chance to fall asleep (1 turn), and slows them 25% (3 turns).
夢境|Dream
入睡|Asleep
夢中迷路|Lost in a dream
永眠|Eternal Sleep
永眠的博學者|Ever-Sleeping Scholar
荊棘王冠・黑白雙翼|Thorn Crown · Black & White Wings
暗・翼|Dark · Wing
落羽|Falling Feather
中二詠唱|Dramatic Chant
唸出超中二的咒語:對單體造成 330% 傷害,目標受到的傷害 +18%(3 回合)。|Chants an embarrassingly dramatic spell: deals 330% damage to one enemy, which takes +18% damage (3 turns).
咒文刻印|Spell Mark
黑白雙翼展開|Black & White Wings
黑翼與白翼同時展開:自身攻擊 +30%(4 回合),全體敵人受到的傷害 +15%(4 回合);對全體造成 350% 傷害,再對目標追加 140% 傷害。|Both wings open at once: own ATK +30% (4 turns), all enemies take +15% damage (4 turns); deals 350% damage to all enemies and another 140% to the target.
雙翼展開|Wings Open
荊棘王冠|Crown of Thorns
霜雪中的血色精靈・布蘭琪|Blood-Red Fairy in the Snow · Blanche
魅惑/持續|Charm / DoT
暗・蘋果|Dark · Apple
遞出蘋果|Offer an Apple
甜美的蘋果|Sweet Apple
「這顆蘋果很甜喔」:對單體造成 200% 傷害與「蘋果毒」(持續傷害 3 回合,每回合 80% 攻擊),並有 45% 機率魅惑目標(混亂 1 回合)。|"This apple is very sweet": deals 200% damage to one enemy plus Apple Poison (80% ATK per turn for 3 turns), with a 45% chance to charm it (confused for 1 turn).
蘋果毒|Apple Poison
魅惑|Charm
血色蘋果之雨|Rain of Red Apples
紅色蘋果的光芒灑落:對全體造成 180% 傷害與「蘋果毒」(持續傷害 4 回合,每回合 100% 攻擊),全體敵人防禦 -25%、受到的傷害 +12%(4 回合),各有 35% 機率被魅惑(混亂 1 回合)。|Red apple light pours down: deals 180% damage to all enemies plus Apple Poison (100% ATK per turn for 4 turns), lowers their DEF by 25% and makes them take +12% damage (4 turns), each with a 35% chance to be charmed (confused for 1 turn).
蘋果香|Apple Scent
蘋果侵蝕|Apple Rot
甜美的誘惑|Sweet Temptation
黑山羊惡魔・大剪刀|Black Goat Demon · Great Scissors
近戰爆發|Melee Burst
暗・刃|Dark · Blade
剪刀輕揮|Light Snip
沉默剪裁|Silent Cut
一聲不吭地剪下去:對單體造成 2 段傷害(各 170%),目標防禦 -25%(3 回合)。|Cuts without a word: hits one enemy twice (170% each) and lowers its DEF by 25% (3 turns).
剪開防線|Cut Open
山羊的大剪刀|The Goat's Great Scissors
舉起大剪刀:自身攻擊 +30%(3 回合),對單體造成 560% 傷害;餘波再對全體造成 150% 傷害,全體防禦 -20%(3 回合)。|Raises the great scissors: own ATK +30% (3 turns), deals 560% damage to one enemy, then a shockwave deals 150% damage to all enemies and lowers their DEF by 20% (3 turns).
山羊之力|Goat's Might
黑山羊的刀刃|Black Goat's Blade
布偶編織者・黑兔|Doll Weaver · Black Rabbit
召喚/增益|Summon / Buff
暗・布偶|Dark · Doll
兔兔拍拍|Bunny Pat
黑兔出來玩|Come Out, Black Rabbit
召喚黑兔布偶(4 回合,每 1 回合攻擊 80%),並對單體造成 160% 傷害;全隊攻擊 +15%(3 回合)。|Summons a Black Rabbit Doll (4 turns, attacks for 80% every turn) and deals 160% damage to one enemy. Team ATK +15% (3 turns).
黑兔布偶|Black Rabbit Doll
縫線黑兔|Stitched Rabbit
抱抱黑兔|Cuddle Rabbit
黑兔大遊行|Black Rabbit Parade
三隻黑兔一起進場(5 回合):黑兔布偶每 1 回合攻擊(100%)、縫線黑兔每 1 回合攻擊(75%)、抱抱黑兔每 1 回合治療最虛弱的友方(60% 攻擊);全隊攻擊 +20%(4 回合),並獲得 70% 攻擊的護盾(3 回合)。|Three black rabbits join in (5 turns): the Black Rabbit Doll attacks every turn (100%), the Stitched Rabbit attacks every turn (75%), and the Cuddle Rabbit heals the weakest ally every turn (60% ATK). The team gains ATK +20% (4 turns) and a shield worth 70% ATK (3 turns).
布偶加油|Dolls' Cheer
布偶編織|Doll Weaving
黑禮帽・暗翼紳士|Black Top Hat · Dark-Winged Gentleman
暗系持續|Dark DoT
脫帽禮|Tip of the Hat
暗影薄紗|Shadow Veil
薄紗纏住單體:造成 200% 傷害與「暗蝕」(持續傷害 3 回合,每回合 70% 攻擊)。|A veil wraps one enemy: deals 200% damage plus Dark Erosion (70% ATK per turn for 3 turns).
暗蝕|Dark Erosion
黑色領域|Black Realm
展開黑色領域 5 回合:每 1 回合對全體敵人造成 45% 攻擊的傷害;立即對全體造成 210% 傷害與「暗蝕」(持續傷害 3 回合,每回合 50% 攻擊)。|Opens the Black Realm for 5 turns: all enemies take 45% ATK damage every turn. Instantly deals 210% damage to all enemies plus Dark Erosion (50% ATK per turn for 3 turns).
暗夜紳士|Gentleman of the Night
意料之外的幽靈・白和服|Unexpected Ghost · White Kimono
隱身/增益|Stealth / Buff
幽・貓|Ghost · Cat
輕輕碰一下|Gentle Touch
沒有人發現我|Nobody Noticed Me
悄悄隱身:自身 50% 機率迴避攻擊(3 回合),並放出體內的幽靈,對單體造成 170% 傷害。|Quietly vanishes: 50% chance to dodge attacks (3 turns), and lets out the ghost within to deal 170% damage to one enemy.
隱身|Stealth
幽靈的守護|Ghostly Protection
一口氣放出幽靈的力量:對全體造成 110% 傷害,全隊獲得 110% 攻擊的護盾(3 回合)、攻擊 +15%(4 回合),並有 20% 機率迴避攻擊(3 回合)。|Releases all of the ghost's power: deals 110% damage to all enemies; the team gains a shield worth 110% ATK (3 turns), ATK +15% (4 turns) and a 20% chance to dodge attacks (3 turns).
幽靈加護|Ghost's Blessing
幽靈掩護|Ghost Cover
不被察覺|Unnoticed
豹之仙子・治療師|Leopard Fairy · Healer
治療/防禦|Heal / DEF
光・蝶|Light · Butterfly
蝴蝶輕點|Butterfly Tap
小小的安慰|Little Comfort
全隊回復 130% 攻擊,生命最低的友方再回復 120% 攻擊。|Heals the team for 130% ATK, and the lowest-HP ally for another 120% ATK.
花之領域|Flower Realm
展開花之領域 5 回合:每 1 回合全隊回復 70% 攻擊,友方受到的治療 +20%;立即回復 100% 攻擊,全隊防禦 +25%(5 回合)。|Opens the Flower Realm for 5 turns: the team heals 70% ATK every turn and receives +20% healing. Instantly heals 100% ATK, and team DEF +25% (5 turns).
花之守護|Flower Guard
花園的安慰|Garden's Comfort
小狗勾・紅黑制服|Good Boy · Red & Black Uniform
混亂輸出|Chaos Damage
暗・犬|Dark · Dog
咬一口|Bite
踩到底線|Crossing the Line
撲上去亂咬:對單體造成 190% 傷害,並有 50% 機率使目標混亂(1 回合)。|Pounces and bites at random: deals 190% damage to one enemy, with a 50% chance to confuse it (1 turn).
被煩到混亂|Annoyed into Confusion
拆家時間|Time to Wreck the House
把場地拆得亂七八糟:對全體造成 210% 傷害,每個敵人各自隨機中招:50% 機率防禦 -20%(3 回合)、50% 機率減速 30%(3 回合)、35% 機率沉默(2 回合)、30% 機率混亂(1 回合)。|Tears the place apart: deals 210% damage to all enemies. Each enemy rolls separately: 50% chance of DEF -20% (3 turns), 50% chance of a 30% slow (3 turns), 35% chance of silence (2 turns) and 30% chance of confusion (1 turn).
被咬破|Bitten Through
被絆住|Tripped
傻眼|Speechless
小狗勾出動|Good Boy, Go
緋紅夜巡・暗影病房的守夜人|Crimson Night Patrol · Keeper of the Shadow Ward
控場/淨化|Control / Cleanse
暗・花|Dark · Flower
打針時間|Time for Your Shot
夜間巡房|Night Rounds
溫柔地檢查傷患:清除全隊的負面狀態,全隊回復 70% 攻擊,並對單體造成 90% 傷害。|Gently checks the wounded: cleanses the team's debuffs, heals the team for 70% ATK and deals 90% damage to one enemy.
暗影病房|Shadow Ward
展開紫色陰影 5 回合:每 1 回合全體敵人減速 25%,並清除全隊的負面狀態;立即對全體造成 130% 傷害,各有 45% 機率被影手抓住(定身 1 回合)。|Spreads a violet shadow for 5 turns: every turn slows all enemies by 25% and cleanses the team. Instantly deals 130% damage to all enemies, each with a 45% chance to be seized by shadow hands (stunned for 1 turn).
影手|Shadow Hand
影手束縛|Shadow Grip
守夜人|Night Keeper
黑白花叢・齒輪引信雙人組|Black & White Blossoms · Gear-Fuse Duo
引爆/持續傷害|Detonate / DoT
暗・齒輪|Dark · Gears
連鎖引信|Chain Fuse
對處於持續傷害(持續傷害、詛咒)的敵人,所有攻擊傷害 +{}%。|All attack damage +{1}% against enemies suffering damage over time (DoT or Curse).
齒輪輕敲|Gear Tap
單點引爆|Pinpoint Blast
對目標造成 {}% 攻擊的傷害,再引爆牠身上剩餘的持續傷害(持續傷害、詛咒):結算剩餘傷害的 {}% 並移除,把造成傷害的 {}% 回復給生命最低的隊友。|Deals {1}% ATK damage to the target, then detonates its remaining DoT and Curse for {2}% of the damage left and removes them. Heals the lowest-HP ally for {3}% of the damage dealt.
全場連爆|Chain Detonation
對全體敵人造成 {}% 攻擊的傷害,再引爆全體敵人身上剩餘的持續傷害:結算剩餘傷害的 {}% 並移除;全隊回復 {}% 攻擊的生命。|Deals {1}% ATK damage to all enemies, then detonates their remaining DoT for {2}% of the damage left and removes it. Heals the team for {3}% ATK.
聖誕星光・金框貝雷帽|Christmas Starlight · Gold-Trim Beret
光屬爆發/全隊增傷/回怒|Light burst / Team damage / Rage
光・星|Light · Star
星糖敲擊|Star Candy Tap
聖誕星糖|Christmas Star Candy
對單體造成 {}% 傷害,{}% 機率額外回復自己 {} 點怒氣。|Deals {1}% damage to one enemy, with a {2}% chance to regain {3} extra rage.
聖誕星光祭|Christmas Starlight Gala
金色星光灑落:全體敵人受到 {}% 光屬傷害;全隊傷害 +{}%({} 回合);全隊回復 {} 點怒氣,讓大家更快再放大招。|Golden starlight pours down: all enemies take {1}% Light damage; team damage +{2}% ({3} turns); the team regains {4} rage, so ultimates come back sooner.
{}(怒氣滿 100 後,輪到該角色時可施放)|{1} (cast it on their turn once rage reaches 100)
★ {}|★ {1}
聖誕增傷|Christmas Boost
沒有可引爆的持續傷害|No DoT to detonate
💥 引爆|💥 Detonate
引爆|Detonate
💥 引爆持續傷害|💥 DoT detonated
未命中|Miss
必殺技|Ultimate
波|Wave
角|Char
戰鬥|Battle
主視覺與快捷入口|Main view and shortcuts
上一關|Previous stage
目前關卡|Current stage
掃蕩|Sweep
{}・建議 Lv.{}|{1} · Rec. Lv.{2}
建議先提升角色|Level up first
普通池|Standard
限定池・{}|Limited · {1}
{}普通池|{1}Standard
✨ 限定池|✨ Limited
這是剛才的召喚結果|Here are the results of your last summon
:累計 {} 抽沒出 UR,第 {} 抽必定是 UR,出 UR 後重新計算。限定池與普通池|: after {1} pulls without a UR, pull {2} is a guaranteed UR, then the count restarts. The Limited and Standard banners are
各自計算|counted separately
。這個池目前已 {} 抽沒出(再|. On this banner: {1} pulls without a UR (guaranteed in
選擇|Select
選擇第 {} 位角色|Choose character {1}
選擇第 {} 位隊員|Choose team member {1}
已在隊伍|In team
目前沒有可選角色|No characters available
這位角色已在隊伍中|This character is already in the team
自動戰鬥模組尚未載入|Auto Battle hasn't loaded yet
轉珠戰鬥模組尚未載入|Puzzle Battle hasn't loaded yet
未知戰鬥模式：{}|Unknown battle mode: {1}
戰鬥啟動失敗：{}|Couldn't start the battle: {1}
隊伍已滿 {} 人,先移出一名角色|The team is full ({1}). Remove someone first
下一關尚未解鎖，請確認目前模式的通關進度|The next stage is still locked in this mode
每日|Daily
登入|Login
成就|Goals
商店|Shop
今日剩 {} / {}|{1} / {2} left today
本週剩 {} / {}|{1} / {2} left this week
({} 名)・十連至少 {} 張 SR 以上|({1} chars) · 10-Pull has at least {2} SR or above
＋ 裝備|+ Gear
產生中…(量一下流暢度)|Generating… (measuring smoothness)
🗝 秘境|🗝 Dungeon
依「強隊裡出現的比例」分級({} 戰鬥更新後重新統計,星級 0、建議等級、隨機組隊)。養成、星級、裝備和搭配都會改變強弱,僅供參考。點角色看攻略。⭐ = 這個模式是他的專長。|Ranked by how often each character shows up in strong teams (recounted {1} with elemental reactions; 0★, recommended level, random teams). Levels, stars, gear and team-mates all change the picture, so treat this as a guide. Tap a character for tips. ⭐ = this mode is their specialty.
♦ 紅珠|♦ Red orb
✦ 藍珠|✦ Blue orb
☾ 金珠|☾ Gold orb
♣ 紫珠|♣ Purple orb
♠ 暗珠|♠ Dark orb
👾 怪物圖鑑|👾 Monster Book
已遇到 {}／{}・已擊敗 {}／{}。打贏過才會點亮，遇到過會顯示名字。|Met {1}/{2} · Defeated {3}/{4}. Meeting a monster shows its name; beating it lights it up.
已擊敗 {}／{}|Defeated {1}/{2}
出現：{}|Appears: {1}
第 {} 關等首領關（每 60 關輪一次）|boss stages such as {1} (every 60 stages)
第 {}～{} 關的最後一波|last wave of stages {1}–{2}
第 {}～{} 關起（每 240 關輪一次）|from stages {1}–{2} (every 240 stages)
遇到 {} 場・擊敗 {} 場|Met {1} times · Defeated {2} times
尚未遇到|Not met yet
一般|Normal
精英|Elite
通用|General
元素|Elemental
裝備|Gear
裝備庫|Gear Bag
🎒 裝備庫 · V2|🎒 Gear Bag
裝備資料暫時無法讀取|Gear data can't be read right now
這個分類還沒有裝備|No gear in this category yet
裝備可從活動與挑戰獎勵取得。|Get gear from events, dungeons and stage rewards.
請先檢查 V2 存檔完整性。|Please check your save data first.
{}（待校準）|{1} (not set)
穿戴中|Worn
屬性待確認|Stats not set
六部位裝備欄位|Six gear slots
六部位裝備|Six-slot gear
裝備生效|Active gear
依目前穿戴計算|From what's worn now
等待裝備|Nothing worn
尚未有裝備屬性加成，穿戴後會在這裡顯示。|No gear bonuses yet. Put gear on and they'll show here.
舊版裝備已穿戴；套裝效果摘要會在裝備資料完成 V2 對應後顯示。|Older gear is worn; set effects will show once your gear data is converted.
此模式不生效(僅自動戰鬥)|Not active in this mode (Auto only)
暴擊時|On crit
持續傷害觸發時|When DoT ticks
持續傷害結算時|When DoT ticks
施放大招時|On ultimate
施放必殺時|On ultimate
受到攻擊時|When hit
控制成功時|On successful control
治療隊友時|When healing an ally
攻擊提升|ATK up
追加持續傷害|Extra DoT hit
速度提升|SPD up
全隊速度提升|Team SPD up
目標受到傷害降低|Target takes less damage
獲得護盾|Gain a shield
條件觸發|Triggered
套裝效果|Set effect
特殊效果|Special effect
效果資料待確認|Effect not set
{}件 {}・生效|{1}-pc {2} · Active
{}件 {}・此模式不生效|{1}-pc {2} · Not active in this mode
{} +{}%生命上限|{1} +{2}% max HP
{#}回合|{1} turns
機率 {}%|{1}% chance
{#} / 6 件|{1} / 6 pcs
已裝備 {} 件|{1} pieces worn
裝備資料錯誤，暫時無法穿戴。|Gear data error; can't equip right now.
目前穿戴|Worn now
目前沒有這個部位的裝備|No gear for this slot
目前穿在其他角色身上，穿戴時會移轉|Worn by someone else; it will move over
背包持有|In your bag
已鎖定|Locked
主屬性待確認|Main stat not set
{}：待校準|{1}: not set
待校準|Not set
無副屬性|No sub stats
主屬性|Main stat
副屬性|Sub stats
主屬性：{}|Main stat: {1}
副屬性：{}|Sub stats: {1}
裝備不可強化、不可洗練;副屬性取得時就決定、之後固定。|Gear can't be enhanced or rerolled; sub stats are fixed when you get it.
♻ 裝備分解|♻ Salvage
回收：{} ・僅限未穿戴、未鎖定裝備|Returns {1} · unworn, unlocked gear only
此稀有度暫不支援分解 ・僅限未穿戴、未鎖定裝備|This rarity can't be salvaged · unworn, unlocked gear only
分解此裝備|Salvage this
🔒 裝備保護|🔒 Protect
鎖定可避免強化材料或分解時誤操作；不會改變戰鬥屬性。|Locking prevents salvaging by mistake; it doesn't change stats.
未設定套裝|No set
穿戴角色：{}|Worn by {1}
目前在背包中|In your bag
此稀有度暫不支援分解|This rarity can't be salvaged
解除鎖定|Unlock
解鎖|Unlock
鎖定|Lock
鎖定裝備|Lock gear
裝備鎖定操作失敗|Couldn't change the lock
找不到這件裝備|Gear not found
找不到裝備|Gear not found
穿戴中的裝備不能分解|Worn gear can't be salvaged
請先解除裝備鎖定|Unlock it first
分解失敗：{}|Salvage failed: {1}
已分解裝備，回收 {}|Salvaged. Got {1}
已分解裝備|Salvaged
確認分解裝備？|Salvage this gear?
{} 將永久消失，回收 {}。|{1} will be gone for good. You get {2}.
{} 將永久消失。已鎖定或穿戴中的裝備不可分解。|{1} will be gone for good. Locked or worn gear can't be salvaged.
確認分解|Salvage
裝備資料異常，已阻止穿戴|Gear data problem; nothing was changed
穿戴失敗，請確認角色與裝備|Couldn't equip. Check the character and gear
卸下失敗，請檢查裝備欄位|Couldn't take it off. Check the slot
裝備資料異常，暫時無法穿戴|Gear data problem; can't equip right now
通關第 {} 關開放|Unlocks after stage {1}
觸發元素反應時也會觸發(自身攻擊 +{}%,{} 回合)|also triggers on elemental reactions (own ATK +{1}%, {2} turns)
玫焰、月漣的持續傷害 +{}%|Rosefire and Ripple DoT +{1}%
自身觸發的元素反應效果 +{}%|reactions you trigger are {1}% stronger
受到怪物的元素反應傷害 -{}%|reaction damage from monsters -{1}%
糖封的易傷加倍(下一次受傷 +{}%)|Sugarlock's vulnerability doubles (next hit +{1}%)
花香的回復 ×{}|Blossom healing ×{1}
每多 1 連擊，自身傷害 +{}%|Own damage +{1}% per extra combo
一手 {} 連擊以上，自身傷害再 +{}%|{1}+ combos in a move: own damage +{2}% more
{} 連擊以上，自身傷害再 +{}%|{1}+ combos: own damage +{2}% more
轉珠時間 +{} 秒|Orb time +{1}s
轉珠時間再 +{} 秒|Orb time +{1}s more
連線時間 +{} 秒|Chain time +{1}s
連線時間再 +{} 秒|Chain time +{1}s more
自身回復力 +{}%|Own recovery +{1}%
一手消 {} 顆以上愛心：本回合受到傷害 -{}%|Clear {1}+ hearts in a move: take {2}% less damage this turn
一回合消 {} 顆以上愛心：本回合受到傷害 -{}%|Clear {1}+ hearts in a turn: take {2}% less damage this turn
一次點掉 {} 顆以上愛心：本回合受到傷害 -{}%|Tap away {1}+ hearts at once: take {2}% less damage this turn
自身攻擊 +{}%|Own ATK +{1}%
自身顏色一組消 {} 顆以上：自身傷害再 +{}%|Clear a group of {1}+ of your color: own damage +{2}% more
對有盾的敵人傷害 +{}%|Damage to shielded enemies +{1}%
盾沒滿足時被擋掉的傷害少一半|Unmet shields block only half as much of your damage
對首領傷害 +{}%|Boss damage +{1}%
對首領傷害再 +{}%|Boss damage +{1}% more
這回合最長一條 ≥ {} 顆：自身傷害 +{}%|Longest chain this turn ≥ {1}: own damage +{2}%
最長一條 ≥ {} 顆：自身傷害再 +{}%|Longest chain ≥ {1}: own damage +{2}% more
這回合每連 1 次，自身傷害 +{}%（最多 +{}%）|Own damage +{1}% per chain this turn (max +{2}%)
改成每次 +{}%（最多 +{}%）|Raised to +{1}% per chain (max +{2}%)
每一波第一回合，自身傷害 +{}%|First turn of each wave: own damage +{1}%
每一波第一回合，自身傷害再 +{}%|First turn of each wave: own damage +{1}% more
點到 {} 顆以上的一組，自身傷害 +{}%|Tap a group of {1}+: own damage +{2}%
每回合可以多點 1 次|1 extra tap per turn
FEVER 時自身傷害 +{}%|Own damage +{1}% during FEVER
FEVER 多 1 回合|FEVER lasts 1 more turn
隊伍生命低於 {}%：自身傷害 +{}%|Team HP below {1}%: own damage +{2}%
隊伍生命低於 {}%：自身傷害再 +{}%|Team HP below {1}%: own damage +{2}% more
自身回復力 +{}%；穿的人是花元素時，自身傷害再 +{}%|Own recovery +{1}%; if the wearer is Bloom, own damage +{2}% too
穿的人是炎元素時，自身傷害 +{}%|If the wearer is Flame: own damage +{1}%
穿的人是潮元素時，自身傷害 +{}%|If the wearer is Tide: own damage +{1}%
穿的人是雷元素時，自身傷害 +{}%|If the wearer is Thunder: own damage +{1}%
穿的人是風元素時，自身傷害 +{}%|If the wearer is Wind: own damage +{1}%
穿的人是霜元素時，自身傷害 +{}%|If the wearer is Frost: own damage +{1}%
自身觸發、有炎參與的元素反應效果 +{}%，觸發時全隊下回合攻擊 +{}%|Flame reactions you trigger are {1}% stronger and give the team ATK +{2}% next turn
自身觸發、有潮參與的元素反應效果 +{}%，觸發時全隊下回合攻擊 +{}%|Tide reactions you trigger are {1}% stronger and give the team ATK +{2}% next turn
自身觸發、有雷參與的元素反應效果 +{}%，觸發時全隊下回合攻擊 +{}%|Thunder reactions you trigger are {1}% stronger and give the team ATK +{2}% next turn
自身觸發、有風參與的元素反應效果 +{}%，觸發時全隊下回合攻擊 +{}%|Wind reactions you trigger are {1}% stronger and give the team ATK +{2}% next turn
自身觸發、有霜參與的元素反應效果 +{}%，觸發時全隊下回合攻擊 +{}%|Frost reactions you trigger are {1}% stronger and give the team ATK +{2}% next turn
自身觸發、有花參與的元素反應效果 +{}%，觸發時全隊下回合攻擊 +{}%|Bloom reactions you trigger are {1}% stronger and give the team ATK +{2}% next turn
暴擊時自身攻擊 +{}%，{} 回合|On crit, own ATK +{1}% for {2} turns
持續傷害結算時 {}% 機率再追加一次|When DoT ticks, {1}% chance to hit again
持續傷害結算時：{}% 機率再追加一次|When DoT ticks: {1}% chance to hit again
放大招後速度 +{}%（技能冷卻加快），{} 回合|After an ultimate, SPD +{1}% (faster cooldowns) for {2} turns
受到攻擊時獲得 {}% 最大生命的護盾|When hit, gain a shield worth {1}% max HP
控制成功時全隊速度 +{}%，{} 回合|On successful control, team SPD +{1}% for {2} turns
治療隊友時受到傷害 -{}%，{} 回合|Healed allies take {1}% less damage for {2} turns
治療隊友時：目標受到傷害降低 +{}%，持續 {} 回合|When healing an ally: they take {1}% less damage for {2} turns
{}：{} +{}%，持續 {} 回合|{1}: {2} +{3}% for {4} turns
{}：{} +{}% 最大生命|{1}: {2} worth {3}% max HP
{}秘境|{1} Dungeon
・2 件：{}|· 2-pc: {1}
2 件：{} ✓|2-pc: {1} ✓
4 件：{} ✓|4-pc: {1} ✓
2 件：{}|2-pc: {1}
4 件：{}|4-pc: {1}
未命名裝備|Unnamed gear
尚未設定數值|No value set
數值待校準|Value not set
尚未設定副屬性|No sub stats
未知屬性|Unknown stat
預覽暫時無法產生|Preview unavailable
目前|Now
🗝 套裝秘境：六套各一座，可無限重刷，每次勝利必掉 1 件「該套」裝備；層數越高越容易出 UR／SR。|🗝 Set Dungeons: one for each set, unlimited replays. Every win drops 1 piece of that set; higher tiers give better UR/SR odds.
📖 主線關卡：每一關第一次通過掉 1 件，套裝依關卡固定（第 1、7、13… 關月影，第 2、8… 關赤焰，依序輪替）；首領關至少 SR。|📖 Main stages: 1 piece on each first clear. The set depends on the stage (1, 7, 13… Moonshade; 2, 8… Crimson, and so on). Boss stages give SR or better.
🫖 茶會活動：第 5 關首通固定 SR；第 10 關首通為 UR 25%／SR 75%；全通獎勵固定 UR；重打約 50% 掉 1 件（套裝隨機）。|🫖 Tea Party events: stage 5 first clear gives an SR; stage 10 gives UR 25% / SR 75%; clearing all gives a UR; replays drop 1 piece about half the time (random set).
🗼 無盡挑戰塔：每 10 層首通給 SR；每 50 層首通給 UR（套裝隨機）。|🗼 Endless Tower: an SR every 10 floors and a UR every 50 floors on first clear (random set).
所有掉落都可能是六個部位中的任何一個，包含頭飾。|Any drop can be any of the six slots, head included.
🗝 前往套裝秘境|🗝 Go to Set Dungeons
⚠ 套裝掉落尚未對目前存檔生效|⚠ Set drops aren't active for this save yet
目前這份存檔尚未完成 V2 裝備資料轉換。活動與挑戰塔的裝備獎勵仍會進入舊裝備庫，不會累積到這六套。|This save hasn't been converted to the new gear system yet. Event and tower gear still goes to the old bag.
為保護既有裝備與存檔，V2 轉換目前保持關閉；完成備份、舊存檔驗證與安全轉換後，才會啟用套裝收集掉落。|To protect your gear, conversion stays off until your save has been backed up and checked.
生命加成|HP bonus
攻擊加成|ATK bonus
防禦加成|DEF bonus
✧ 裝備效果總覽|✧ Gear bonuses
{} / 6 部位|{1} / 6 slots
目前穿戴屬性合計|Total from worn gear
安全轉換預覽・尚未寫入存檔|Preview only · nothing saved yet
尚無可顯示的裝備加成。穿戴裝備後，計算結果會列在這裡。|No gear bonuses yet. Put gear on and the totals show up here.
數值依目前六個部位的有效裝備資料加總，四種模式都有效：爆擊／爆傷、速度與能量回復（技能冷卻加快）、效果命中／抵抗、治療加成。|Totals of all six slots. They work in all four modes: crit, SPD and Energy Regen (faster cooldowns), Effect Hit/RES and Healing Bonus.
這些數值僅供轉換前檢視，不會改動目前存檔或直接套用到戰鬥。|Shown for review before converting; they don't change your save or your battles.
目前角色穿戴|Worn by this character
背包 {}|Bag {1}
背包|Bag
背包裡這套的件數|Pieces of this set in your bag
背包裡有 {} 件|{1} in your bag
套裝|Sets
{#} 種生效中|{1} active
點套裝看 2 件／4 件效果。標著轉珠／連線／點消的只在那個模式有效。|Tap a set to see its 2-pc and 4-pc effects. Sets tagged Puzzle, Chain or Tap only work in that mode.
目前沒有生效的套裝。同一套穿 2 件以上才會生效，穿上後會列在這裡。|No active sets. Wear 2 or more pieces of the same set and it shows up here.
✦ 套裝取得方式|✦ Where to get sets
排序|Sort
稀有度|Rarity
最新取得|Newest
總屬性|Total stats
無套裝|No set
🔒 只看上鎖|🔒 Locked only
只看閒置|Unworn only
依套裝分組|Group by set
清除篩選|Clear filters
✦ 智慧配裝|✦ Auto-equip
依角色定位與偏好估分|Scored by role and preference
評分偏好|Focus
輸出|Damage
生存|Survival
允許從其他角色取裝|May take gear from others
最佳化目前角色|Best for this character
最佳化整隊|Best for the team
復原上次最佳化|Undo auto-equip
評分是配裝推薦估值，不是實際戰鬥傷害或官方戰力；最佳化不會分解裝備。上鎖裝備不會被移動。|Scores are only a guide, not real damage or Power. Nothing is salvaged and locked gear stays put.
批次分解|Bulk salvage
分解閒置 {}|Salvage unworn {1}
分解|Salvage
⚠ 裝備庫已達 {} / {} 件，請整理閒置裝備；鎖定與穿戴中的裝備不會列入批次分解。|⚠ Your bag is at {1} / {2}. Please clear out spare gear; locked and worn pieces are never bulk-salvaged.
⚠ 上鎖與穿戴中的裝備數量已超過容量上限（{} / {}），系統沒有刪除任何受保護裝備。請先手動整理。|⚠ Locked and worn gear is over the limit ({1} / {2}). Nothing protected was deleted. Please tidy up by hand.
⚠ 讀取存檔時已依保護優先順序整理超量裝備，保留穿戴中、上鎖及高稀有度裝備；移除 {} 件。|⚠ Your bag was over the limit, so {1} spare pieces were removed. Worn, locked and rarer gear was kept.
已裝備：{}|Worn by {1}
裝備給目前角色|Equip
套裝：{}|Set: {1}
更換|Swap
卸下|Take off
穿上|Equip
目前角色穿 {} 件|{1} worn by this character
{} ・ {} 穿戴中 ・ 🔒|{1} · Worn by {2} · 🔒
{} ・ {} 穿戴中|{1} · Worn by {2}
{} 穿戴中|Worn by {1}
沒有符合條件的裝備|No matching gear
可清除篩選，或取得更多裝備。|Clear the filters or collect more gear.
點一下：穿給目前角色 ・ 常按：看屬性、鎖定、分解|Tap: equip · Hold: stats, lock, salvage
裝備收藏|Your gear
{#} / {#} 件|{1} / {2} pcs
{#} 件|{1} pcs
篩選／排序|Filter / Sort
篩選／排序（使用中）|Filter / Sort (on)
✧ 首次啟用裝備穿戴|✧ Turn on gear
目前舊版裝備資料仍在安全預覽模式，因此穿戴按鈕尚未開放。先檢查轉換內容，確認後系統會備份舊背包、穿戴紀錄與強化等級，再啟用正式穿戴。|Your older gear is still in preview, so equipping is off. Check the conversion first; the game backs up your old bag before switching it on.
檢查並啟用|Check and turn on
先檢查並啟用穿戴|Check and turn on first
裝備工坊|Gear
選擇角色|Choose a character
{#} 位出戰角色|{1} in team
尚無可選角色|No characters available
角色|Character
{}・裝備配置|{1} · Gear
點一下：更換裝備 ・ 常按：看屬性|Tap: change gear · Hold: see stats
裝備資料狀態|Gear data
安全預覽|Safe preview
此存檔已經有 V2 裝備資料。|This save already uses the new gear system.
目前先以安全預覽呈現裝備資料；正式穿戴功能需待 V2 存檔遷移驗證完成後啟用。|Gear is shown as a preview until your save has been converted.
查看轉換預覽|See conversion preview
舊版裝備庫|Old gear bag
目前無法讀取裝備清單|Can't read your gear right now
穿戴中・{}|Worn by {1}
背包可用|Available
查看詳情 ›|Details ›
目前沒有符合此部位的裝備|No gear for this slot
取得裝備後會顯示在這裡。|Gear you get will show up here.
選擇{}|Choose: {1}
目前角色：{}。選擇裝備查看詳細能力。|For {1}. Pick a piece to see its stats.
尚未選擇裝備|Nothing selected
點擊上方裝備卡片查看主屬性與穿戴狀態。|Tap a piece above to see its stats.
返回|Back
確認穿戴|Equip
部位：{} ・ 目前穿戴：{}|Slot: {1} · Worn by {2}
部位：{} ・ 尚未穿戴|Slot: {1} · Not worn
尚未穿戴|Not worn
此裝備已鎖定，無法穿戴。|This gear is locked and can't be equipped.
目前是安全預覽。請先按「檢查並啟用穿戴」，確認備份與轉換內容後即可穿戴。|This is a preview. Tap "Check and turn on first" to start equipping gear.
目前無法產生裝備預覽|Can't build a preview right now
目前不能安全轉換：|Can't convert safely yet:
正式轉換會先在存檔內保存舊背包、舊穿戴與強化紀錄備份，再一次寫入 V2。若資料檢查有警告，系統會阻止轉換。|Converting first backs up your old bag, worn gear and upgrades inside the save, then writes the new data. Any warning stops it.
裝備轉換預覽|Conversion preview
這是目前存檔的試算結果；尚未寫入任何資料。|A trial run on your save; nothing has been written.
預計建立裝備|Gear created
預計保留穿戴|Still worn
需解除異常欄位|Slots to clear
預計補償金幣|Gold refund
先不要|Not now
確認轉換並備份|Back up and convert
編隊分頁|Team tabs
👥 角色編隊|👥 Team
✦ 裝備管理|✦ Gear
這份存檔已經是 V2，無需重複轉換|This save is already converted
確認轉換裝備存檔？|Convert your gear data?
系統會先檢查資料，並在同一份存檔內備份舊背包、穿戴紀錄與強化等級。轉換後裝備將改由 V2 管理；若檢查失敗，原存檔不會被修改。|Your data is checked and backed up first. If the check fails, your save isn't touched.
確認轉換|Convert
金幣資料異常，已阻止轉換。|Gold data looks wrong, so nothing was converted.
補償金幣超過存檔上限，已阻止轉換。|The gold refund is over the limit, so nothing was converted.
存檔轉換標記不一致，需要先檢查存檔。|The save's conversion marks don't match. Please check it first.
存檔結構不完整，已阻止轉換。|The save is incomplete, so nothing was converted.
裝備數量超過安全上限，請先整理舊裝備再轉換。|Too much gear. Clear out some old pieces before converting.
轉換失敗：{}|Conversion failed: {1}
裝備資料已安全轉換，舊資料備份已保留|Gear converted. A backup of the old data was kept
目前僅供安全預覽，尚未啟用正式遷移|Preview only; conversion isn't on yet
目前僅供安全預覽|Preview only
裝備失敗：{}|Couldn't equip: {1}
已為目前角色穿戴裝備|Equipped
這件已鎖定，常按可以看屬性或解鎖|This piece is locked. Hold it to see stats or unlock
目前角色已經穿著這件|Already worn by this character
已更新裝備|Gear updated
卸下失敗：{}|Couldn't take it off: {1}
已卸下裝備|Taken off
操作失敗：{}|Failed: {1}
已鎖定裝備|Locked
已解除鎖定|Unlocked
最佳化失敗：{}|Auto-equip failed: {1}
目前配置已是最佳化結果，沒有需要調整的部位|This is already the best setup
{}完成，已調整 {} 個部位；可按「復原上次最佳化」|{1} done: {2} slots changed. Tap "Undo auto-equip" to go back
目前角色配裝|Character gear
整隊配裝|Team gear
沒有可復原的最佳化紀錄|Nothing to undo
無法復原：最佳化後裝備已再次變更|Can't undo: gear has changed since then
已復原最佳化前的整套穿戴紀錄|Gear restored
沒有可分解的閒置 {} 裝備|No spare {1} gear to salvage
批次分解 {} 裝備？|Salvage {1} gear?
將分解 {} 件未上鎖、未穿戴裝備；穿戴中或鎖定的裝備會保留。|{1} unlocked, unworn pieces will be salvaged. Worn and locked gear is kept.
已分解 {} 件，回收 {}|Salvaged {1}. Got {2}
限時 10 關・首通拿 💎 🍃 和裝備|10 limited stages · first clears give 💎 🍃 and gear
{}的茶會|{1}'s Tea Party
角色雙人立繪招募競賽|Duo character art contest
在 Purenista 投稿雙人立繪,前三名保證收錄到夢境茶會,成為可以抽到的新角色!|Post a duo character picture on Purenista. The top three will join Dream Tea Party as new characters you can pull!
投稿|Enter
在 Purenista 標註 #夢境茶會雙人|Tag it #夢境茶會雙人 on Purenista
畫面|Picture
雙角色為主,背景純白或純灰,四周留白|Two characters, plain white or grey background, space around them
註記|Notes
一定要寫角色名稱,稱號選填|A character name is required; a title is optional
第一名|1st
自己的角色滿星 + 💎{}|Your own character at max ★ + 💎{1}
二、三名|2nd, 3rd
其他入選|Other picks
參加獎|Everyone else
作品須為本人創作。獎勵用兌換碼發送,請先到「設定」複製玩家 ID。|It must be your own work. Rewards are sent as redeem codes, so copy your player ID in Settings first.
期間限定:QQ軟糖(聖誕)|Limited: QQ Ruan Tang (Xmas)
聖誕限定池開放中!抽到 UR 時,50% 是 QQ軟糖(聖誕)。|The Christmas banner is open! When you pull a UR, there's a 50% chance it's QQ Ruan Tang (Xmas).
期間|Dates
花&琳醬的限定池到 12/26 為止,兩個池的保底分開計算。|The Hua & Lin banner runs until 12/26. Each banner has its own pity count.
選擇關卡與玩法|Choose Stage & Mode
自身給的護盾、減傷 +20%|Shields and damage reduction you give +20%
有護盾或減傷時，自身傷害 +30%|While shielded or under damage reduction, own damage +30%
召喚物威力 +40%；連線、點消：會召喚的角色每回合多打一次（自身攻擊 25%，轉珠 5%）|Summon power +40%. Chain and Tap: summoners make one extra hit each turn (25% of own ATK, 5% in Puzzle)
帶一隻茶會布偶，每回合攻擊一次（自身攻擊 50%，轉珠 10%），誰穿都有|Brings a puppet that attacks once a turn (50% of own ATK, 10% in Puzzle). Works for any wearer
星月追擊、應援追擊的威力 +30%|Star-Moon Chase and Encore power +30%
每次出手後多追一下（威力 25%）|Every action adds a follow-up hit (25% power)
確認挑戰關卡與戰鬥方式後，才會進入戰鬥|Pick a stage and a battle mode to begin
✦ 挑戰關卡|✦ Stage
✦ 選擇玩法|✦ Battle mode
{#} 波|{1} waves
{#} 波・首領關|{1} waves · Boss
建議 Lv.{#}|Recommended Lv.{1}
🪙 {#}　・　💎 {#}（首通）|🪙 {1} · 💎 {2} (first clear)
拖曳珠子消除連擊，依角色屬性攻擊。|Drag orbs to make combos; characters attack by element.
角色依速度輪流行動，可手動施放大招。|Characters act in speed order; cast ultimates yourself.
限時連起同色珠子，時間到後全隊攻擊。|Link same-colour orbs before time runs out, then attack.
點擊相連同色珠子消除，每回合可點三次。|Tap groups of same-colour orbs, three taps a turn.
確認出戰|Start battle
前往召喚|Go to Summon`;
  const rows = s => s.trim().split('\n').map(l => { const i = l.indexOf('|'); return [l.slice(0, i), l.slice(i + 1)]; });
  const esc = s => s.replace(/[.*+?^$()|[\]\\]/g, '\\$&');
  const X = D.EN_EXTRA = { exact: Object.create(null), lit: rows(TERMS), pat: [] };
  for (const [z, e] of X.lit) X.exact[z] = e;
  for (const [z, e] of rows(TEXT)) {
    if (/\{#?\}/.test(z)) X.pat.push([new RegExp('^' + z.split(/(\{#?\})/).map(p => p === '{}' ? '([\\s\\S]+?)' : p === '{#}' ? '([\\d.,]+)' : esc(p)).join('') + '$'), e, z.replace(/\{#?\}/g, '').length]);
    else X.exact[z] = e;
  }
  X.pat.sort((a, b) => b[2] - a[2]);   // 字多的(比較明確的)先比
})();
