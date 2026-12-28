#!/usr/bin/env python3
"""Saved teams: 8 slots, save / switch / rename / replace / delete, survive a reload and a backup code, bad data is ignored."""
import os, sys
from playwright.sync_api import sync_playwright
URL = os.environ.get('DTP_URL', 'http://127.0.0.1:8765/index.html'); fails = 0
def ok(c, m):
    global fails
    print('PASS' if c else 'FAIL', m); fails += (not c)
with sync_playwright() as p:
    b = p.chromium.launch(); g = b.new_context(viewport={'width': 360, 'height': 645}, locale='zh-TW').new_page(); errs = []; g.on('pageerror', lambda e: errs.append(str(e))); g.goto(URL); g.wait_for_timeout(1500); g.evaluate("DC.Game.s.nb=0;DC.Game.s.mode='puzzle';DC.First.sync()")
    team = lambda: g.evaluate("DC.Game.s.team.join()"); shut = lambda: (g.evaluate("DC.UI.stack.slice().forEach(o=>DC.UI.close(o))"), g.wait_for_timeout(250)); A, B = 'bluebox,selina,steam,umi', 'tatiduo,anlilith,candleduo,sinkmoon'
    setT = lambda t: g.evaluate("t=>{DC.Game.s.team=t.split(',');DC.Game.save();DC.UI.go('team')}", t)
    g.evaluate("()=>{const s=DC.Game.s;for(const c of DC.CHARS)s.owned[c.id]=s.owned[c.id]||{lv:1,star:0,sk:1,bt:0}}"); shut(); setT(A); g.wait_for_timeout(200)
    ok(g.locator('#s-team .tp-c').count() == 8 and g.locator('#s-team .tp-c.empty').count() == 8, 'eight empty slots'); g.click('#s-team .tp-c[data-i="0"]'); g.wait_for_timeout(300); g.click('[data-act=teamsave][data-i="0"]'); g.wait_for_timeout(200); shut(); setT(B); g.evaluate("DC.UI.ACT.teams()"); g.wait_for_timeout(300)
    g.locator('[data-act=teamsave][data-i="7"]').click(); g.wait_for_timeout(200); shut(); ok(g.evaluate("DC.Teams.slots().map(x=>x?x.t.join():'').join('|')") == A + '|' * 7 + B, 'saved to slots 1 and 8'); ok(g.evaluate("DC.Teams.nameOf(DC.Teams.slots()[7],7)") == '雙人合擊', 'named after its playstyle')
    g.click('#s-team .tp-c[data-i="0"]'); g.wait_for_timeout(300); ok(team() == A and g.locator('#s-team .tp-c.on').get_attribute('data-i') == '0', 'one tap switches the team, order kept')
    g.evaluate("DC.UI.ACT.teams()"); g.wait_for_timeout(300); g.locator('[data-act=teamsave][data-i="7"]').click(); g.wait_for_timeout(150); ok(g.evaluate("DC.Teams.slots()[7].t.join()") == B, 'replacing asks first'); g.locator('[data-act=teamsave][data-i="7"]').click(); g.wait_for_timeout(150); ok(g.evaluate("DC.Teams.slots()[7].t.join()") == A, 'second tap replaces')
    g.click('[data-act=teamedit][data-i="0"]'); g.fill('.tp-in', '<b>我的隊</b>'); g.click('[data-act=teamname][data-i="0"]'); g.wait_for_timeout(150); ok(g.inner_text('.tp-item strong >> nth=0') == '<b>我的隊</b>', 'rename, shown as plain text'); shut()
    code = g.evaluate("async()=>{const c=await DC.Game.exportCode();DC.Game.s.teams=[];DC.Game.save();return c}"); r = g.evaluate("async c=>(await DC.Game.importCode(c)).ok", code); ok(r and g.evaluate("DC.Teams.slots().filter(Boolean).length") == 2, 'included in the backup code'); g.reload(); g.wait_for_timeout(1500); ok(g.evaluate("DC.Teams.slots().filter(Boolean).length") == 2 and g.evaluate("DC.Teams.slots()[0].n") == '<b>我的隊</b>', 'kept after a reload')
    shut(); setT(B); g.evaluate("DC.UI.ACT.fight()"); g.wait_for_timeout(400); ok(g.locator('.fight-picker .tp-c').count() == 2, 'battle window lists saved teams only'); q = g.locator('.fight-picker [data-act=fightpick-confirm]').bounding_box(); ok(q['y'] + q['height'] <= 645, f'battle button stays on screen {q}')
    g.click('.fight-picker .tp-c[data-i="0"]'); g.wait_for_timeout(250); ok(team() == A, 'switch team before a battle'); shut()
    g.evaluate("()=>{const s=DC.Game.s;s.teams=[{t:['nope','moon','moon',5],n:9},'x',{t:[]},{t:'moon'}];s.team=['moon'];delete s.owned.umi}"); ok(g.evaluate("JSON.stringify(DC.Teams.slots().slice(0,4))") == '[{"n":"","t":["moon"]},null,null,null]', 'bad data is ignored'); g.evaluate("DC.Teams.save(1);DC.Game.s.teams[1].t=['umi']"); ok(g.evaluate("DC.Teams.use(1)") is False and team() != '', 'never leaves an empty team')
    g.evaluate("DC.UI.go('team');DC.UI.ACT.teams()"); g.wait_for_timeout(300); g.click('[data-act=teamedit][data-i="0"]'); g.click('[data-act=teamdel][data-i="0"]'); ok(g.evaluate("DC.Teams.slots()[0]") is None, 'delete a slot'); ok(not errs, f'no page errors {errs}'); b.close()
print(fails, 'failed'); sys.exit(1 if fails else 0)
