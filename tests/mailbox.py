#!/usr/bin/env python3
"""Redeem codes and in-game news. Signs codes with a throw-away key (the real private key is never in the repo)."""
import os, sys, json, base64, hashlib
from cryptography.hazmat.primitives.asymmetric import ec, utils
from cryptography.hazmat.primitives import hashes
from playwright.sync_api import sync_playwright
URL = os.environ.get('DTP_URL', 'http://127.0.0.1:8765/index.html'); fails = 0
def ok(c, m):
    global fails
    print('PASS' if c else 'FAIL', m); fails += (not c)
b64 = lambda b: base64.urlsafe_b64encode(b).decode().rstrip('=')
key, other = ec.generate_private_key(ec.SECP256R1()), ec.generate_private_key(ec.SECP256R1())
def code(txt, k=key):
    r, s = utils.decode_dss_signature(k.sign(txt.encode(), ec.ECDSA(hashes.SHA256()))); return 'DTP-' + b64(txt.encode() + r.to_bytes(32, 'big') + s.to_bytes(32, 'big'))
n = key.public_key().public_numbers(); pub = dict(kty='EC', crv='P-256', x=b64(n.x.to_bytes(32, 'big')), y=b64(n.y.to_bytes(32, 'big')))
real = open(os.path.join(os.path.dirname(__file__), '..', 'mailbox.js'), encoding='utf-8').read()
ok('"d"' not in real and "'d'" not in real, 'no private key in the game file')
i = real.index('const PUB = '); src = real[:i] + 'const PUB = ' + json.dumps(pub) + real[real.index(';', i):]
src = src.replace('const SHORT = {', "const SHORT = { '%s': { id: 'short', exp: 0, rw: 'g300' }," % hashlib.sha256(b'TEAPARTY').hexdigest())
with sync_playwright() as p:
    b = p.chromium.launch(); c = b.new_context(viewport={'width': 360, 'height': 645}, locale='zh-TW', timezone_id='Asia/Taipei'); pg = c.new_page(); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e))); pg.route('**/mailbox.js*', lambda r: r.fulfill(body=src, content_type='text/javascript'))
    pg.goto(URL); pg.wait_for_timeout(1200); pid = pg.evaluate('DC.Mail.pid()'); R = lambda t: pg.evaluate('t=>DC.Mail.redeem(t)', t)
    G = lambda: pg.evaluate("(()=>{const s=DC.Game.s;return [s.gems,s.gold,Object.keys(s.gear.items||{}).length,(s.owned.alice||{}).star]})()")
    a = G(); r = R(' 恭喜!\n' + code(f'{pid}|n1|0|g3000,o50,calice*5,eUR*2') + '\n請兌換'); z = G()
    ok(r['ok'] and z[0] == a[0] + 3000 and z[1] == a[1] + 50 and z[2] == a[2] + 2 and z[3] == 5, f'personal code gives everything {r}')
    ok(R(code(f'{pid}|n1|0|g3000'))['err'] == 'used' and G() == z, 'same code id only once')
    pg.reload(); pg.wait_for_timeout(1200); ok(pg.evaluate('DC.Mail.pid()') == pid and R(code(f'{pid}|n1|0|g3000'))['err'] == 'used', 'player ID and used codes survive a reload')
    ok(R(code('ABCDEFGH|n2|0|g1'))['err'] == 'owner', "another player's code is refused"); ok(R(code(f'{pid}|n3|0|g1', other))['err'] == 'format', 'a forged signature is refused')
    x = code(f'{pid}|n4|0|g100'); ok(R(x[:20] + ('A' if x[20] != 'A' else 'B') + x[21:])['err'] == 'format', 'an edited code is refused')
    ok(R(code(f'{pid}|n5|20200101|g1'))['err'] == 'expired', 'expired'); ok(R(code(f'{pid}|n6|0|g1,cnobody*5'))['err'] == 'version' and G() == z, 'unknown reward gives nothing at all')
    ok(R('')['err'] == 'empty' and R('hello')['err'] == 'format', 'empty and nonsense'); ok(R(code('*|n7|0|g10'))['ok'] and R('tea party')['ok'] and R('TEAPARTY')['err'] == 'used', 'anyone code and short code')
    s = pg.evaluate('DC.Game.exportCode()'); q = b.new_context(locale='zh-TW').new_page(); q.goto(URL); q.wait_for_timeout(1000); q.evaluate('s=>DC.Game.importCode(s)', s); ok(q.evaluate('DC.Mail.pid()') == pid, 'the backup code carries the player ID')
    pg.evaluate('DC.Game.restart()'); ok(pg.evaluate('DC.Mail.pid()') == pid, 'restart keeps the player ID')
    pg.evaluate("DC.UI.stack.slice().forEach(o=>DC.UI.close(o));DC.UI.ACT.redeem()"); pg.wait_for_timeout(400); pg.fill('#rd-in', code(f'{pid}|n8|0|g77')); pg.click('[data-act=redeemgo]'); pg.wait_for_timeout(500); ok('77' in pg.inner_text('#rd-msg'), 'redeem through the form')
    pg.evaluate("DC.UI.stack.slice().forEach(o=>DC.UI.close(o));DC.I18N.set('en');DC.UI.ACT.news()"); pg.wait_for_timeout(400); ok('『ピュアニスタ』は、ENSAPIA Tokyo株式会社の商標です。' in pg.inner_text('.pn-note[lang=ja]'), 'official notice stays word for word in English mode')
    pg.evaluate("DC.UI.ACT.newsclose();DC.I18N.set('zh');DC.UI.go('home')"); ok('非營利二創' in pg.inner_text('#s-home'), 'home says it is an unofficial non-profit fan work')
    pg.evaluate("DC.UI.stack.slice().forEach(o=>DC.UI.close(o));DC.UI.ACT.detail({id:'alice'})"); ok(pg.locator('.sheet .art-by').count() == 0, 'no artist line when none is recorded')
    pg.evaluate("DC.UI.stack.slice().forEach(o=>DC.UI.close(o));DC.I18N.set('en');DC.CREDITS.alice='<b>小花・Miin';DC.UI.ACT.detail({id:'alice'})"); pg.wait_for_timeout(300); ok('<b>小花・Miin' in pg.inner_text('.sheet .art-by'), 'artist name shown exactly as given, also in English')
    pg.evaluate("DC.UI.stack.slice().forEach(o=>DC.UI.close(o));delete DC.CREDITS.alice;DC.I18N.set('zh')")
    drafts = pg.evaluate("DC.Mail.NEWS.filter(n=>n.draft).map(n=>n.id)"); L = lambda d: pg.evaluate("d=>DC.Mail.live(new Date(d+'T12:00:00').getTime()).map(n=>n.id)", d)
    ok(not set(drafts) & set(L('2026-12-25')) and 'qqxmas-2026' in L('2026-12-31') and 'qqxmas-2026' not in L('2027-01-01'), 'drafts hidden, dates respected'); ok(not errs, f'no page errors {errs}')
    b.close()
print(fails, 'failed'); sys.exit(1 if fails else 0)
