"""Plays every puzzle to the end in a browser. Run: python3 tests/check.py [folder for screenshots]"""
import pathlib, sys, threading, functools, http.server
from playwright.sync_api import sync_playwright
ROOT = pathlib.Path(__file__).parent.parent / 'app/src/main/assets'
OUT = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else None
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=ROOT))
threading.Thread(target=srv.serve_forever, daemon=True).start()
SIZES = {'tablet': (1280, 800), 'phone': (850, 390), 'tablet-up': (800, 1280), 'phone-up': (390, 844)}
with sync_playwright() as p:
    b = p.chromium.launch(); errs = []
    for size, (w, h) in SIZES.items():
        pg = b.new_page(viewport={'width': w, 'height': h}); pg.set_default_timeout(3000); pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.goto(f'http://127.0.0.1:{srv.server_port}/index.html')
        shot = lambda n: OUT and pg.screenshot(path=str(OUT / f'{size}-{n}.png'))
        fits = lambda sel: pg.evaluate("s=>[...document.querySelectorAll(s)].every(e=>{const r=e.getBoundingClientRect();return r.left>=-1&&r.top>=-1&&r.right<=innerWidth+1&&r.bottom<=innerHeight+1})", sel)
        assert fits('.big'), size; shot('home')
        for mode, sw, area, state, total in (('numbers', '#numSw', '#numSvg path[data-i="{}"]', 'num', 'num.p.r.map((r,i)=>[i,r[0],r[3-1]])'), ('blocks', '#blkSw', '#blkSvg [data-v="{}"] path:nth-of-type(3)', 'blk', 'blk.m.v.map(v=>[v.id,v.n])')):
            pg.click(f'[data-go={mode}]'); pg.wait_for_timeout(100); shot(mode + '-pick')
            for k in range(pg.locator('#pickGrid .card').count()):
                pg.locator('#pickGrid .card').nth(k).click()
                assert fits('.screen:not([hidden]) .side .btn'), (size, mode, k)
                items = pg.evaluate(total); n_col = pg.locator(sw + ' .btn').count()
                assert {i[1] for i in items} == set(range(1, n_col + 1)), ('unused or missing number', mode, k)
                tap = lambda i: pg.locator(area.format(i)).dispatch_event('pointerdown')
                done = lambda: pg.evaluate(state + '.done.size')
                tap(items[0][0]); assert done() == 0, 'filled with nothing picked'
                for t, item in enumerate(items):
                    if t == len(items) // 2: shot(f'{mode}-{k}-half')
                    if mode == 'numbers':  # the printed number must sit on its own area, not hidden under another one
                        for x, y, s in pg.evaluate(f'num.p.r[{item[0]}].slice(2)'):
                            hit = pg.evaluate("([x,y,s])=>{const v=numSvg,q=v.createSVGPoint();return [[0,-s*.35],[-s*.3,-s*.35],[s*.3,-s*.35],[0,-s*.7],[0,0]].map(([a,c])=>{q.x=x+a;q.y=y+c;const m=q.matrixTransform(v.getScreenCTM());return document.elementFromPoint(m.x,m.y)?.dataset.i})}", [x, y, s])
                            assert set(hit) == {str(item[0])}, ('number not on its area', k, item, hit)
                    if pg.evaluate(state + '.sel') != item[1]:
                        wrong = item[1] % n_col + 1
                        pg.click(f'{sw} [data-n="{wrong}"]'); tap(item[0]); assert done() == t, 'wrong number accepted'
                        pg.click(f'{sw} [data-n="{item[1]}"]')
                    if mode == 'blocks':  # really tap the middle of the block's top, so a hidden or off-screen one fails
                        r = pg.locator(area.format(item[0])).bounding_box()
                        x, y = r['x'] + r['width'] / 2, r['y'] + r['height'] / 2
                        if t % 7 == 0 or size.startswith('phone'):
                            assert pg.evaluate("([x,y])=>document.elementFromPoint(x,y)?.closest('[data-v]')?.dataset.v", [x, y]) == str(item[0]), ('cannot reach block', size, k, item)
                            assert r['width'] > 40, ('block too small', size, k, r)
                    tap(item[0]); assert done() == t + 1, (mode, k, t)
                    left = [i for i in items[t + 1:] if i[1] == item[1]]
                    if mode == 'numbers' and not left: assert pg.evaluate(state + '.sel') == 0, 'picked the next color by itself'
                pg.wait_for_timeout(300); shot(f'{mode}-{k}-done')
                pg.evaluate('goBack()')
            assert pg.locator('.got').count() == pg.locator('#pickGrid .card').count()
            pg.reload()
        pg.click('[data-go=piano]');
        assert pg.locator('.wk').count() == 15 and pg.locator('.bk').count() == 10
        r = pg.locator('.wk').nth(0).bounding_box(); y = r['y'] + r['height'] * .9
        pg.mouse.move(r['x'] + 5, y); pg.mouse.down(); assert pg.locator('.down').count() == 1; shot('piano')
        pg.mouse.move(r['x'] + r['width'] * 1.5, y); assert pg.locator('.down').get_attribute('data-m') == '62'
        pg.mouse.up(); assert pg.locator('.down').count() == 0
        pg.click('#abc'); assert not pg.locator('.wk span').first.is_visible(); shot('piano-off')
        pg.click('#piano [data-go=home]'); pg.click('[data-go=art]'); pg.wait_for_timeout(300)
        assert pg.locator('#galGrid .card').count() == 14; shot('gallery')
        pg.close(); print(size, 'ok')
    assert not errs, errs
