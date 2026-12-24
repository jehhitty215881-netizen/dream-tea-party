#!/usr/bin/env python3
"""Rhythm Stage: charts are playable, opens from the game, back button, rewards, best scores, music hand-over, English."""
import json, os, re, sys
from playwright.sync_api import sync_playwright
URL = os.environ.get('DTP_URL', 'http://127.0.0.1:8765/index.html'); ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'); fails = 0; SHOT = os.environ.get('SHOT')
def ok(c, m):
    global fails
    print('PASS' if c else 'FAIL', m, flush=True); fails += (not c)
songs = json.load(open(ROOT + '/rhythm/songs.json', encoding='utf-8')); nps = []
for s in songs:
    ok(all(os.path.exists(f'{ROOT}/{s[k]}') for k in ('src', 'art')), f'{s["id"]}: files exist'); C = json.load(open(f'{ROOT}/rhythm/charts/{s["id"]}.json')); bad = []
    for d, hand in (('easy', .5), ('normal', .25), ('hard', .25), ('hell', .1)):
        N = C[d]; H = [[], []]
        for n in N:
            if not (n[1] in (0, 1, 2, 3) and n[2] in 'thf' and .5 < n[0] < C['dur'] and (n[2] != 'h' or n[0] + .2 < n[3] < C['dur'])): bad.append(n)
            H[n[1] // 2].append((n[0], n[3] if n[2] == 'h' else n[0]))
        for h in H: bad += [(d, a, b) for a, b in zip(h, h[1:]) if b[0] - a[1] < hand]   # two thumbs are always enough
        nps.append((s['id'], d, round(len(N) / (N[-1][0] - N[0][0]), 1)))
    ok(not bad and 55 < C['short'] < 65, f'{s["id"]}: charts playable with two thumbs {bad[:2]}'); x = [v for i, _, v in nps if i == s['id']]; ok(x[0] < x[1] < x[2] < x[3] - .9 and x == [s['nps'][k] for k in ('easy', 'normal', 'hard', 'hell')], f'{s["id"]}: difficulty rises {x}')
BOT = """()=>new Promise(res=>{const cv=document.getElementById('cv'),me=__rh.P,R=cv.getBoundingClientRect(),lw=Math.min(R.width*.96,560)/4,live=[];let id=50;const ev=(t,i,x,y)=>cv.dispatchEvent(new PointerEvent(t,{pointerId:i,clientX:x,clientY:y,bubbles:true,cancelable:true}));
 const iv=setInterval(()=>{if(__rh.P!==me){clearInterval(iv);return res(1)}const t=__rh.T(performance.now());for(const n of me.notes)if(!n.z&&t>=n.t){n.z=++id;const x=R.width/2+(n.l-1.5)*lw,y=R.height*.82;ev('pointerdown',id,x,y);if(n.k==='h')live.push(n);else{if(n.k==='f')ev('pointermove',id,x,y-30);ev('pointerup',id,x,y)}}for(const n of live)if(!n.y&&t>=n.e-.05){n.y=1;ev('pointerup',n.z,0,0)}},4)})"""
with sync_playwright() as p:
    b = p.chromium.launch(args=['--autoplay-policy=no-user-gesture-required']); c = b.new_context(viewport={'width': 360, 'height': 645}, locale='zh-TW', timezone_id='Asia/Taipei', has_touch=True, is_mobile=True); pg = c.new_page(); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('requestfailed', lambda r: errs.append('failed ' + r.url) if '/rhythm/' in r.url else None); pg.on('response', lambda r: errs.append(f'{r.status} {r.url}') if r.status >= 400 else None)
    pg.goto(URL); pg.wait_for_timeout(1300); pg.evaluate("DC.UI.stack.slice().forEach(o=>DC.UI.close(o))"); shot = lambda n: SHOT and pg.screenshot(path=f'{SHOT}/{n}.png')
    pg.wait_for_timeout(300); shot('home'); pg.mouse.click(150, 610); pg.evaluate("DC.UI.go('home');DC.BGM.play()"); pg.wait_for_timeout(500); playing = "DC.BGM.all().filter(a=>!a.paused).length"; ok(pg.evaluate(playing) == 1, 'game music is playing first')
    pg.evaluate("DC.UI.ACT.fight({})"); pg.wait_for_timeout(300); shot('fight'); pg.click('.fp-rh'); pg.wait_for_selector('.rh-frame'); f = pg.frame_locator('.rh-frame'); fr = lambda: next(x for x in pg.frames if '/rhythm/' in x.url)
    f.locator('#go:not([disabled])').wait_for(timeout=30000); pg.wait_for_timeout(700); ok(pg.evaluate(playing) == 0 and pg.locator('.fight-picker').count() == 0, 'opens from the battle menu and stops the game music'); shot('menu')
    pg.mouse.click(5, 640); pg.wait_for_timeout(200); ok(pg.evaluate(playing) == 0, 'game music stays off while it is open')
    box = pg.evaluate("(()=>{const r=document.querySelector('.rh-frame').getBoundingClientRect();return [r.x,r.y,r.width,r.height]})()"); ok(box == [0, 0, 360, 645], f'covers the whole screen {box}')
    over = fr().evaluate("[...document.querySelectorAll('#menu button')].filter(e=>{const r=e.getBoundingClientRect();return r.width&&(r.left<0||r.right>innerWidth||r.bottom>innerHeight||r.height<43||e.scrollWidth>e.clientWidth+1)}).map(e=>e.textContent)"); ok(not over, f'menu buttons fit a 360x645 phone {over}')
    f.locator('#who').click(); pg.wait_for_timeout(500); ok(fr().evaluate("document.getElementById('art').src.endsWith(parent.DC.Rhythm.leader().art)&&document.getElementById('art').naturalWidth>0"), 'team leader can stand on stage'); shot('leader')
    f.locator('#diff [data-v=hell]').click(); f.locator('#go').click(); pg.wait_for_timeout(200); fr().evaluate('()=>{(' + BOT + ')();return 1}'); pg.wait_for_timeout(16000); shot('hell'); j = fr().evaluate('[__rh.P.j,__rh.P.combo]'); ok(j[0][3] == 0 and sum(j[0]) > 45, f'hell chart can be full-comboed {j}'); pg.evaluate('DC.UI.handleBack();DC.UI.handleBack()'); f.locator('#diff [data-v=easy]').click()
    B = "DC.UI.handleBack()"; f.locator('#go').click(); pg.wait_for_timeout(1500); shot('play'); pg.evaluate(B); ok(fr().evaluate("__rh.P.paused&&document.getElementById('pause').classList.contains('on')"), 'back pauses a song'); pg.evaluate(B); ok(f.locator('#menu.on').count() == 1, 'back again returns to the song list')
    f.locator('#ls').click(); pg.wait_for_timeout(200); shot('list'); ok(f.locator('.sr').count() == len(songs), f'song list shows all {len(songs)}'); pg.evaluate(B); ok(f.locator('#menu.on').count() == 1, 'back closes the list'); f.locator('#ls').click(); f.locator('.sr', has_text='Relentless Drive').click(); f.locator('#go:not([disabled])').wait_for(timeout=30000); ok(abs(fr().evaluate('__rh.buf.duration') - fr().evaluate('__rh.C.dur')) < .1, 'the short loop is repeated to match its chart')
    f.locator('#ls').click(); f.locator('.sr', has_text='Waltz of the Moonlit Hall II').click(); f.locator('#go:not([disabled])').wait_for(timeout=30000); over = fr().evaluate("[...document.querySelectorAll('#menu button')].filter(e=>{const r=e.getBoundingClientRect();return r.width&&(r.left<0||r.right>innerWidth||r.bottom>innerHeight)}).length+(document.getElementById('nx').getBoundingClientRect().bottom>document.getElementById('ti').getBoundingClientRect().top)"); ok(over == 0, 'longest title fits'); shot('long')
    f.locator('#ls').click(); f.locator('.sr', has_text='Gothic Elegance').first.click()
    f.locator('#go:not([disabled])').wait_for(timeout=30000); ok(f.locator('#ti').inner_text() == 'Gothic Elegance', 'change song from the list'); f.locator('#diff [data-v=normal]').click(); f.locator('#go').click(); pg.wait_for_timeout(200); g0 = pg.evaluate("[DC.Game.s.gold,DC.Game.s.gems]"); fr().evaluate(BOT); f.locator('#result.on').wait_for(timeout=20000); pg.wait_for_timeout(200); shot('result')
    rh = pg.evaluate("DC.Game.s.rh"); g1 = pg.evaluate("[DC.Game.s.gold,DC.Game.s.gems]"); print('  ', f.locator('#rt').inner_text(), f.locator('#rw').inner_text(), rh); gr, full = f.locator('#gr').inner_text(), bool(f.locator('#fc').inner_text()); ok(rh['n'] == 1 and rh['best'].get('elegance-normal-short', 0) > 700000 and g1 == [g0[0] + 500, g0[1] + 10 + 5 * (gr == 'S') + 5 * full], f'a real play ({gr}, full combo {full}) pays once and saves the best score')
    f.locator('#back').click(); pg.evaluate(B); pg.wait_for_timeout(900); ok(pg.locator('.rh-frame').count() == 0 and pg.evaluate(playing) == 1 and pg.evaluate("DC.UI.cur==='home'&&getComputedStyle(document.querySelector('#s-home')).visibility==='visible'"), 'back leaves, home and its music return')
    S = lambda **k: pg.evaluate("x=>{const s=DC.Game.s,a=[s.gold,s.gems];DC.Rhythm.settle(x);return [s.gold-a[0],s.gems-a[1],s.rh.n]}", dict(dict(key='idol-easy-short', score=800000, grade='B', full=False, hit=.9), **k))
    ok(S(hit=.3) == [0, 0, 1], 'an idle run earns nothing and uses no play'); ok(S() == [500, 10, 2] and S(grade='S', score=990000) == [500, 15, 3], 'normal and S rewards'); ok(S(grade='S', full=True) == [0, 0, 3], 'only 3 rewarded plays a day'); ok(S(key='x"y', score=9e9) == [0, 0, 3] and 'x"y' not in pg.evaluate("Object.keys(DC.Game.s.rh.best)"), 'odd keys are not saved')
    ok(pg.locator('.rh-btn .dot').count() == 1 and pg.evaluate("DC.UI.refresh()||document.querySelectorAll('.rh-btn .dot').length") == 0, 'red dot goes away when rewards are claimed'); pg.evaluate("DC.Game.s.rh.d='2020-1-1'"); ok(pg.evaluate("DC.Rhythm.left()") == 3 and pg.evaluate("DC.Rhythm.best('idol-easy-short')") == 990000, 'new day resets plays, not best scores')
    code = pg.evaluate("DC.Game.save()||DC.Game.exportCode()"); pg.evaluate("s=>DC.Game.importCode(s)", code); ok(pg.evaluate("DC.Rhythm.best('idol-easy-short')") == 990000, 'backup code keeps best scores')
    pg.evaluate("DC.I18N.set('en');DC.UI.ACT.rhythm()"); f.locator('#go:not([disabled])').wait_for(timeout=30000); T = "[...document.querySelectorAll('.scr')].map(e=>e.innerText||e.textContent).join(' ')"; pg.wait_for_timeout(300); shot('en'); f.locator('#cal').click(); t = fr().evaluate("document.body.textContent.replace(/\\/\\*[^]*?\\*\\//g,'')"); left = re.findall('[\u3400-\u9fff]+', re.sub(r'\{[^}]*\}', '', t)); ok(not left, f'English has no Chinese left {left[:5]}'); shot('en2')
    ok(not errs, f'no page errors {errs[:3]}'); b.close()
print(fails, 'failed'); sys.exit(1 if fails else 0)
