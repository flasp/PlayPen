"""Plays the marble run with real touches; the clock is moved by the test. Used by check.py, or alone: python3 tests/marbles.py [folder for screenshots] [screen sizes]"""
import random

def play_marbles(pg, shot=lambda n: None):
    js = pg.evaluate; cdp = pg.context.new_cdp_session(pg); rnd = random.Random(4)
    pg.click('#home [data-go=runs]'); assert pg.locator('#pickGrid .card').count() == 13; pg.wait_for_timeout(200); shot('runs-pick')
    js("()=>{window.__raf=requestAnimationFrame;window.requestAnimationFrame=f=>{window.__next=f;return 1}}")
    run = lambda s: js("s=>{for(let i=0;i<s*240&&!Marbles.game.won;i++)Marbles.step(1/240);Marbles.paint()}", s)
    lines = lambda: js("Marbles.game.lines.length"); got = lambda: js("Marbles.game.buckets.map(b=>b.got)"); won = lambda: js("!!Marbles.game.won")
    def touch(kind, *p): cdp.send('Input.dispatchTouchEvent', {'type': 'touch' + kind, 'touchPoints': [{'x': x, 'y': y} for x, y in p]})
    def draw(line, shake=0):   # places on the board from 0 to 1; the hand trembles by `shake` units
        W, H, s, ox, oy, x0, y0 = js("(()=>{const g=Marbles.game,r=$('#runCv').getBoundingClientRect();return[g.W,g.H,g.s,g.ox+r.left,g.oy+r.top,0,0]})()"); at = lambda u, v: (ox + u * W * s, oy + v * H * s)
        pts = [(a[0] + (b[0] - a[0]) * k / 8, a[1] + (b[1] - a[1]) * k / 8) for a, b in zip(line, line[1:]) for k in range(8)] + [line[-1]]
        pts = [(u + rnd.uniform(-shake, shake) / W, v + rnd.uniform(-shake, shake) / H) for u, v in pts]; touch('Start', at(*pts[0])); [touch('Move', at(*p)) for p in pts[1:]]; touch('End')
    for k in range(12):
        pg.locator('#pickGrid .card').nth(k + 1).click(); pg.locator('#run').wait_for()
        assert js("[...document.querySelectorAll('#run .jbar .btn:not([hidden])')].every(b=>{const r=b.getBoundingClientRect();return r.width>=44&&r.left>=0&&r.top>=0&&r.right<=innerWidth&&r.bottom<=innerHeight})")
        run(12); assert not any(got()), ('wins by itself', k)
        if k == 0:
            assert js("Marbles.game.flowers.length") >= 3, 'no flowers'; shot('run-flowers')
            # undo and a tap take a ramp away, a tap on nothing does nothing, and turning the tablet keeps the ramps
            draw([[.3, .3], [.6, .3]]); draw([[.3, .5], [.6, .5]]); assert lines() == 2; pg.click('#runUndo'); assert lines() == 1; draw([[.8, .5], [.8, .5]]); assert lines() == 1; draw([[.45, .3], [.45, .3]]); assert lines() == 0, 'a tap does not erase'
            draw([[.05, .35], [.4, .35]]); run(4); assert js("Marbles.game.balls.every(b=>b.still<2)"); run(10); assert js("Marbles.game.balls.length") <= 4, 'marbles pile up'
            view = pg.viewport_size; pg.set_viewport_size({'width': view['height'], 'height': view['width']}); js("()=>__next(performance.now())"); assert lines() == 1 and js("Marbles.game.up") == (view['width'] > view['height']); pg.set_viewport_size(view); js("()=>__next(performance.now())"); pg.click('#runUndo'); assert lines() == 0
            pg.click('#runHint'); run(2); shot('run-hint'); run(10); assert js("Marbles.game.hint") is None
        for line in js("Marbles.hintLines()"): draw(line, .12 if k % 2 else 0)
        assert lines() == js("Marbles.hintLines().length"); run(6); shot(f'run-{k}'); run(40); assert won(), ('level cannot be won', k, got())
        js("()=>{for(let i=0;i<360;i++)Marbles.step(1/240);__next(performance.now())}"); assert pg.locator('#runNext').is_visible() and pg.locator('#runAgain').is_visible()
        if k == 1: shot('run-won'); pg.click('#runNext'); assert js("Marbles.game.l===Marbles.LEVELS[2]&&!Marbles.game.won") and not pg.locator('#runNext').is_visible()
        pg.evaluate('goBack()'); pg.locator('#picker').wait_for()
    assert pg.locator('.got').count() == 12
    # the endless board: four buckets that take every color and count, no end, nothing piles up, and the ramps are still there the next time
    free = lambda: pg.locator('#pickGrid .card').nth(0).click(); free(); assert pg.locator('#runClear').is_visible() and not pg.locator('#runHint').is_visible() and lines() == 0
    run(30); assert not any(got()), 'marbles go in without a ramp'; left = [[[.35, .33], [.14, .62]]]; mid = [[[.8, .16], [.58, .3]]]
    run(3); shot('run-free-empty'); [draw(l, .1) for l in left + mid]; run(20); shot('run-free'); a = got(); assert a[0] > 3 and a[1] > 3, a
    draw([[.33, .55], [.24, .7]]); pg.click('#runUndo'); run(120); assert sum(got()) > 80 and not won() and js("Marbles.game.balls.length") < 40, (got(), js("Marbles.game.balls.length"))
    pg.evaluate('goBack()'); free(); assert lines() == 2, 'the ramps are lost'; r_ = pg.locator('#runClear').bounding_box(); pg.click('#runClear'); assert lines() == 2, 'a short tap clears all'
    # sixty long ramps and an hour of marbles: it stays quick
    for i in range(60): draw([[.02 + .015 * i, .2], [.1 + .013 * i, .5], [.02 + .015 * i, .9]])
    ms = js("()=>{for(let i=0;i<2400;i++)Marbles.step(1/240);const t=performance.now();for(let i=0;i<240;i++)Marbles.step(1/240);return performance.now()-t}"); print('one second of 60 ramps takes', round(ms), 'ms'); run(0); shot('run-free-full'); assert ms < 400
    pg.mouse.move(r_['x'] + 20, r_['y'] + 20); pg.mouse.down(); pg.wait_for_timeout(1700); pg.mouse.up(); assert lines() == 0; js("()=>{for(let i=0;i<240*3600;i++)Marbles.step(1/240)}"); assert js("Marbles.game.balls.length<40&&Marbles.game.flowers.length<=40&&Marbles.game.bits.length<200"); run(1); shot('run-free-hour')
    pg.evaluate('goBack()'); free(); assert lines() == 0; pg.evaluate('goBack()')
    js("()=>{window.requestAnimationFrame=__raf;__raf(__next)}"); pg.wait_for_timeout(100); pg.locator('#pickGrid .card').nth(1).click(); pg.wait_for_timeout(700); assert js("Marbles.game.t") > .2, 'the game stands still'; pg.click('#run [data-go=home]'); pg.locator('#home').wait_for()

if __name__ == '__main__':
    import sys, pathlib, functools, http.server, threading, os
    from playwright.sync_api import sync_playwright
    root = pathlib.Path(os.environ.get('ASSETS', pathlib.Path(__file__).parent.parent / 'app/src/main/assets')); out = sys.argv[1] if sys.argv[1:] else None
    class Quiet(http.server.SimpleHTTPRequestHandler):
        def log_message(self, *a): pass
    srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=root)); threading.Thread(target=srv.serve_forever, daemon=True).start()
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path=os.environ.get('CHROMIUM'))
        for name, (w, h) in {'tablet': (1280, 800), 'phone': (850, 390), 'tablet-up': (800, 1280), 'phone-up': (390, 844)}.items():
            if sys.argv[2:] and name not in sys.argv[2:]: continue
            pg = b.new_context(viewport={'width': w, 'height': h}, has_touch=True).new_page(); errors = []; pg.on('pageerror', lambda e: errors.append(str(e))); pg.goto(f'http://127.0.0.1:{srv.server_port}/')
            pg.locator('#kids .big').first.click(); play_marbles(pg, lambda n: out and pg.screenshot(path=f'{out}/{name}-{n}.png')); assert not errors, errors
            assert pg.evaluate("[...document.querySelectorAll('#home .big,#home #title')].every(b=>{const r=b.getBoundingClientRect();return r.top>=0&&r.bottom<=innerHeight&&r.left>=0&&r.right<=innerWidth})"), 'home does not fit'
            if out: pg.screenshot(path=f'{out}/{name}-home.png')
            print(name, 'ok'); pg.close()
