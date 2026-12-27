"""Flies the space trip with a real finger; the clock is moved by the test. Used by check.py, or alone: python3 tests/space.py [folder for screenshots] [screen sizes]"""
import math

def play_space(pg, shot=lambda n: None):
    js = pg.evaluate
    js("()=>{window.__raf=requestAnimationFrame;window.requestAnimationFrame=f=>{window.__next=f;return 1}}")
    pg.click('#home [data-go=space]'); pg.locator('#space').wait_for()
    run = lambda s: js("s=>{for(let i=0;i<s*30;i++)Space.step(1/30);Space.paint(1/30)}", s)
    w, h = js("[$('#spaceCv').clientWidth,$('#spaceCv').clientHeight]")
    me = lambda: js("(()=>{const g=Space.g,w=$('#spaceCv').clientWidth,h=$('#spaceCv').clientHeight;return[(g.x-g.cx)*g.z+w/2,(g.y-g.cy)*g.z+h/2]})()")
    docked = lambda: js("Space.g.at?.n??null")
    hits = lambda x, y: js("([x,y])=>document.elementFromPoint(x,y).id", [x, y])
    def finger(a, far=.3):   # puts the finger ahead of the rocket, on the screen
        x, y = me(); x += math.cos(a) * far * min(w, h); y += math.sin(a) * far * min(w, h); pg.mouse.move(min(w - 5, max(5, x)), min(h - 5, max(5, y)))
    def fly(i, seconds=40):   # drags toward stop i until the rocket circles it
        aim = lambda: js("i=>{const s=Space.STOPS[i],g=Space.g;return Math.atan2(s.y-g.y,s.x-g.x)}", i)
        name = js("i=>Space.STOPS[i].n", i); pg.mouse.move(*me()); pg.mouse.down()
        for t in range(int(seconds * 5)):
            finger(aim()); run(.2)
            if t == 9: shot('space-fly')
            if docked() == name: break
        assert docked() == name, ('did not arrive', name, js("[Space.g.x,Space.g.y]")); pg.mouse.up(); run(1.5); return t / 5
    assert hits(w / 2, h / 2) == 'spaceCv'; run(.5); shot('space-start')
    # letting go stops the rocket, and it never leaves the sky
    pg.mouse.move(*me()); pg.mouse.down(); finger(math.pi / 2); run(1); pg.mouse.up(); run(6); assert js("Math.hypot(Space.g.vx,Space.g.vy)") < 5, 'does not stop'
    # every place can be reached from the one before, in the order of the signs
    order = [3, 0, 1, 2, 4, 5, 6, 7, 8, 9, 10, 11, 12]; times = []
    for i in order:
        if i == 1: assert js("store.get('space').seen.length") == 2
        times.append(fly(i)); assert js("i=>Space.g.seen.includes(i)", i); assert pg.locator('#spaceName').inner_text().startswith(js("i=>Space.STOPS[i].n", i))
        if i in (6, 8): shot(f'space-{i}')
        if i == 3:   # a tap on the planet makes it do its trick again and does not send the rocket away
            run(5); js("Space.STOPS[3].b=null"); x, y = js("(()=>{const g=Space.g,s=g.at,w=$('#spaceCv').clientWidth,h=$('#spaceCv').clientHeight;return[(s.x-g.cx)*g.z+w/2,(s.y-g.cy)*g.z+h/2]})()"); pg.mouse.click(x, y); run(.5); assert docked() == 'Earth' and js("Space.STOPS[3].b!==null")
    print('seconds per flight', times)
    pg.wait_for_function("$('#toast').textContent.startsWith('Saved')", polling=100)   # the finished trip goes to My Art
    # the map: a tap on a planet points the sign there
    pg.click('#spaceMap'); run(2); shot('space-map'); x, y = js("(()=>{const g=Space.g,s=Space.STOPS[5],w=$('#spaceCv').clientWidth,h=$('#spaceCv').clientHeight;return[(s.x-g.cx)*g.z+w/2,(s.y-g.cy)*g.z+h/2]})()")
    assert hits(x, y) == 'spaceCv'; pg.mouse.click(x, y); run(2); assert js("Space.g.aim") == 5 and not js("Space.g.wide")
    # the travellers say hello when the rocket passes
    js("()=>{const g=Space.g,f=Space.FOLK[0];g.at=null;g.lock=null;g.x=g.cx=f.x+150;g.y=g.cy=f.y+230;g.vx=g.vy=0}"); run(1.2); assert js("Space.FOLK[0].hi!=null"); shot('space-hello')
    js("()=>{const g=Space.g;g.x=-3000;g.y=6000;g.vx=g.vy=0}"); run(20); x, y = js("[Space.g.x,Space.g.y]"); assert x > -1100 and y < 3100, ('lost in space', x, y)
    js("()=>{window.requestAnimationFrame=__raf;__raf(__next)}"); pg.click('#space [data-go=home]'); pg.locator('#home').wait_for()
    pg.click('#home [data-go=space]'); assert js("Space.g.seen.length") == 0, 'a finished trip starts again'; pg.evaluate('goBack()'); pg.locator('#home').wait_for()

if __name__ == '__main__':
    import sys, pathlib, functools, http.server, threading, os
    from playwright.sync_api import sync_playwright
    root = pathlib.Path(__file__).parent.parent / 'app/src/main/assets'; out = sys.argv[1] if sys.argv[1:] else None
    class Quiet(http.server.SimpleHTTPRequestHandler):
        def log_message(self, *a): pass
    srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=root)); threading.Thread(target=srv.serve_forever, daemon=True).start()
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path=os.environ.get('CHROMIUM'))
        for name, (w, h) in {'tablet': (1280, 800), 'phone': (850, 390), 'tablet-up': (800, 1280), 'phone-up': (390, 844)}.items():
            if sys.argv[2:] and name not in sys.argv[2:]: continue
            pg = b.new_page(viewport={'width': w, 'height': h}); errors = []; pg.on('pageerror', lambda e: errors.append(str(e))); pg.goto(f'http://127.0.0.1:{srv.server_port}/')
            pg.locator('#kids .big').first.click(); play_space(pg, lambda n: out and pg.screenshot(path=f'{out}/{name}-{n}.png')); assert not errors, errors
            pg.evaluate("scrollTo(0,0)"); assert pg.evaluate("[...document.querySelectorAll('#home .big,#home #title')].every(b=>{const r=b.getBoundingClientRect();return r.top>=0&&r.bottom<=innerHeight&&r.left>=0&&r.right<=innerWidth})"), 'home does not fit'
            if out: pg.screenshot(path=f'{out}/{name}-home.png')
            print(name, 'ok'); pg.close()
