#!/usr/bin/env python3
"""Ten-pull and the Back key: the summon flow must stay on the summon page, Back closes one thing at a time,
and a reload in the middle of a pull shows the result again."""
import os, sys
from playwright.sync_api import sync_playwright
URL = os.environ.get('DTP_URL', 'http://127.0.0.1:8765/index.html')
fails = 0
def ok(c, m):
    global fails
    print('PASS' if c else 'FAIL', m); fails += (not c)
ST = "[DC.UI.cur,DC.UI.stack.length,!!document.querySelector('.overlay .rs')]"
with sync_playwright() as p:
    b = p.chromium.launch()
    for delay in (0, 200):
        pg = b.new_context(viewport={'width': 360, 'height': 645}, locale='zh-TW').new_page(); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
        if delay: pg.add_init_script("(()=>{const H=History.prototype,b=H.back;H.back=function(){setTimeout(()=>b.call(this),%d)}})()" % delay)
        def pull():
            pg.evaluate("DC.UI.ACT.pull({n:'10'})")
            for _ in range(60):
                pg.wait_for_timeout(100)
                if pg.evaluate(ST)[2]: return
                pg.evaluate("(()=>{const o=document.querySelector('.showcase');o&&o._skip&&o._skip()})()")
        pg.goto(URL); pg.wait_for_timeout(1300)
        pg.evaluate("DC.UI.stack.slice().forEach(o=>DC.UI.close(o));DC.Game.s.gems=99999;DC.UI.go('summon')"); pg.wait_for_timeout(500)
        good = True
        for _ in range(5):
            pull(); pg.wait_for_timeout(500); good &= pg.evaluate(ST) == ['summon', 1, True]
            pg.click('.overlay .rs [data-act=closeov]'); pg.wait_for_timeout(400); good &= pg.evaluate(ST) == ['summon', 0, False]
        ok(good, f'five ten-pulls stay on the summon page (delay {delay})')
        pull(); pg.evaluate('history.back()'); pg.wait_for_timeout(500); ok(pg.evaluate(ST) == ['summon', 0, False], 'Back closes the result only')
        pg.evaluate('history.back()'); pg.wait_for_timeout(500); ok(pg.evaluate(ST)[0] == 'home', 'second Back goes home')
        pg.evaluate("DC.UI.go('team');DC.UI.ACT.settings()"); pg.wait_for_timeout(300)
        pg.evaluate('history.back()'); pg.wait_for_timeout(400); a = pg.evaluate(ST); pg.evaluate('history.back()'); pg.wait_for_timeout(400)
        ok(a[:2] == ['team', 0] and pg.evaluate(ST)[0] == 'home', 'Back: settings closes, then team -> home')
        pg.evaluate("DC.UI.go('summon')"); gems = pg.evaluate('DC.Game.s.gems'); pg.evaluate("DC.UI.ACT.pull({n:'10'})"); pg.wait_for_timeout(300)
        pg.reload(); pg.wait_for_timeout(1500)
        ok(pg.evaluate(ST)[0] == 'summon' and pg.evaluate(ST)[2] and pg.locator('.overlay .rt').count() == 10, 'reload during a ten-pull shows the ten results')
        ok(pg.evaluate('DC.Game.s.gems') == gems - pg.evaluate('DC.CFG.summon10Cost'), 'gems were charged once')
        ok(pg.evaluate("DC.Report.errs.some(e=>/reloaded during summon/.test(e.m))"), 'the reload is written to the problem report')
        pg.reload(); pg.wait_for_timeout(1300); ok(not pg.evaluate(ST)[2], 'and is shown only once'); ok(not errs, f'no page errors {errs}')
        pg.close()
    b.close()
print(fails, 'failed'); sys.exit(1 if fails else 0)
