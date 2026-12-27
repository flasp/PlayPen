"""Plays the bubble game with real touches; the clock is moved by the test. Used by check.py, or alone: python3 tests/bubbles.py [folder for screenshots] [screen sizes]"""

def play_bubbles(pg, shot=lambda n: None):
    js = pg.evaluate; cdp = pg.context.new_cdp_session(pg)
    js("()=>{window.__raf=requestAnimationFrame;window.requestAnimationFrame=f=>{window.__next=f;return 1}}")
    pg.click('#home [data-go=bubbles]'); pg.locator('#bubbles').wait_for()
    w, h = js("[$('#bubCv').clientWidth,$('#bubCv').clientHeight]"); m = min(w, h)
    run = lambda s: js("s=>{for(let i=0;i<s*60;i++)Bubbles.step(1/60);Bubbles.paint()}", s)
    clear = lambda: js("Bubbles.bubbles=[]"); count = lambda: js("Bubbles.bubbles.length"); held = lambda: js("Bubbles.bubbles.filter(b=>b.held).map(b=>b.r)")
    def touch(kind, *pts): cdp.send('Input.dispatchTouchEvent', {'type': 'touch' + kind, 'touchPoints': [{'x': x, 'y': y, 'id': i} for i, (x, y) in enumerate(pts)]})
    assert count() == 3; run(.5); shot('bubbles-start')
    # a press makes a bubble, a longer press a bigger one, and a trembling finger keeps it
    clear(); touch('Start', (w * .3, h * .5)); touch('End'); short = js("Bubbles.bubbles[0].r"); assert count() == 1 and not held()
    clear(); touch('Start', (w * .5, h * .5)); run(1); touch('Move', (w * .5 + 8, h * .5 + 6)); run(.4); long = held(); assert len(long) == 1 and long[0] > short * 2, (short, long); shot('bubbles-grow'); touch('End'); assert not held()
    # it floats up, and a touch pops it without making a new one
    y = js("Bubbles.bubbles[0].y"); run(1); x, y2 = js("[Bubbles.bubbles[0].x,Bubbles.bubbles[0].y]"); assert y2 < y; js("Bubbles.bubbles=Bubbles.bubbles.slice(0,1)"); js("Bubbles.bubbles[0].toy=0"); touch('Start', (x, y2)); assert count() == 0; touch('End')
    assert js("Bubbles.toys.length") >= 1, 'the surprise does not come out'; run(.25); shot('bubbles-surprise'); run(8); assert js("Bubbles.toys.length") == 0
    # a drag leaves a stream, evenly filled also when the finger is fast; a finger that starts on a bubble pops its way through
    clear(); touch('Start', (w * .15, h * .5)); touch('Move', (w * .5, h * .55)); touch('Move', (w * .85, h * .5)); touch('End'); n = count(); assert n >= .7 * w / (.11 * m) - 1, n
    xs = sorted(js("Bubbles.bubbles.map(b=>b.x)")); assert max(b - a for a, b in zip(xs, xs[1:])) < .2 * m; run(.4); shot('bubbles-stream')
    x, y = js("[Bubbles.bubbles[1].x,Bubbles.bubbles[1].y]"); touch('Start', (x, y)); [touch('Move', (x + (w * .85 - x) * i / 20, h * (.5 + .05 * (1 - abs(i / 10 - 1))))) for i in range(21)]; touch('End'); assert count() < n * .5, (count(), n)
    # ten fingers at once; a bubble that is held too long bursts into little ones, and the finger can go on
    clear(); hand = [(w * (.14 + .18 * (i % 5)), h * (.4 + .4 * (i // 5))) for i in range(10)]; touch('Start', *hand); assert len(held()) == 10; run(.6); shot('bubbles-hands'); touch('End'); assert not held() and js("Bubbles.fingers.size") == 0
    clear(); touch('Start', (w / 2, h / 2)); run(3); shot('bubbles-giant'); assert held()[0] == js("Bubbles.biggest()"); run(.5); assert not held() and count() == 14, count(); shot('bubbles-burst'); touch('Move', (w * .8, h / 2)); assert count() > 14; touch('End')
    # the sound button silences the pops, stays off for next time, and every note is on the pentatonic scale
    js("()=>{window.__notes=[];const f=AudioContext.prototype.createOscillator;AudioContext.prototype.createOscillator=function(){const o=f.call(this),g=o.frequency.exponentialRampToValueAtTime;o.frequency.exponentialRampToValueAtTime=function(v,t){__notes.push(v);return g.call(this,v,t)};return o}}")
    blow = "()=>{Bubbles.bubbles=[.03,.04,.05,.07,.1,.14,.2,.26].map(k=>({x:200,y:200,r:k*Math.min($('#bubCv').clientWidth,$('#bubCv').clientHeight),tint:0,toy:k===.1?1:null}));[...Bubbles.bubbles].forEach(b=>Bubbles.pop(b));return __notes.map(f=>Math.round(69+12*Math.log2(f/440)))}"
    notes = js(blow); assert len(notes) == 11 and all(k % 12 in (0, 2, 4, 7, 9) for k in notes), notes
    pg.click('#bubSound'); assert pg.locator('#bubSound').get_attribute('aria-checked') == 'false' and len(js(blow)) == 11, 'pops with the sound off'; shot('bubbles-quiet')
    # small sounds high and big low; scribbling cannot fill the screen; left alone it empties, but never quite
    assert js("[.028,.06,.27].map(k=>Bubbles.note(k*Math.min($('#bubCv').clientWidth,$('#bubCv').clientHeight)))") == [14, 9, 0]
    touch('Start', (5, h * .9)); [touch('Move', ((w - 5) if i % 2 else 5, h * (.9 - .02 * i))) for i in range(40)]; touch('End'); assert count() <= 110; shot('bubbles-full')
    run(60); assert 2 <= count() <= 5, count()
    assert js("(()=>{const b=$('#bubbles .btn').getBoundingClientRect();return b.left>=0&&b.width>=44})()")
    js("()=>{window.requestAnimationFrame=__raf;__raf(__next)}"); pg.wait_for_timeout(200); pg.click('#bubbles [data-go=home]'); pg.locator('#home').wait_for()
    pg.click('#home [data-go=bubbles]'); assert pg.locator('#bubSound').inner_text() == '🔇', 'the sound choice is lost'; pg.click('#bubSound'); assert pg.locator('#bubSound').inner_text() == '🔊'; pg.evaluate('goBack()'); pg.locator('#home').wait_for()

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
            pg.locator('#kids .big').first.click(); play_bubbles(pg, lambda n: out and pg.screenshot(path=f'{out}/{name}-{n}.png')); assert not errors, errors
            assert pg.evaluate("[...document.querySelectorAll('#home .big,#home #title')].every(b=>{const r=b.getBoundingClientRect();return r.top>=0&&r.bottom<=innerHeight&&r.left>=0&&r.right<=innerWidth})"), 'home does not fit'
            if out: pg.screenshot(path=f'{out}/{name}-home.png')
            print(name, 'ok'); pg.close()
