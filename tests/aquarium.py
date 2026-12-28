"""Plays the aquarium with real touches; the clock is moved by the test. Used by check.py, or alone: python3 tests/aquarium.py [folder for screenshots] [screen sizes]"""

def play_aqua(pg, shot=lambda n: None):
    js = pg.evaluate; cdp = pg.context.new_cdp_session(pg)
    js("()=>{window.__raf=requestAnimationFrame;window.requestAnimationFrame=f=>{window.__next=f;return 1}}")
    def touch(kind, *pts): cdp.send('Input.dispatchTouchEvent', {'type': 'touch' + kind, 'touchPoints': [{'x': x, 'y': y, 'id': i} for i, (x, y) in enumerate(pts)]})
    run = lambda s: js("s=>{for(let i=0;i<s*30;i++)Aqua.step(1/30);Aqua.draw()}", s); count = lambda: js("Aqua.school.length"); shown = lambda i: pg.locator('#' + i).wait_for()
    stored = lambda: js("dbAll().then(a=>a.filter(r=>r.fish).length)"); fits = lambda q: js("q=>[...document.querySelectorAll(q)].filter(b=>b.offsetParent).every(b=>{const r=b.getBoundingClientRect();return r.left>=0&&r.top>=0&&r.right<=innerWidth&&r.bottom<=innerHeight&&r.width>=40&&r.height>=40})", q)
    # a point of the coloring paper (900 x 640) on the screen, and the color shown there
    def spot(x, y): r = pg.locator('#aqPaintCv').bounding_box(); k = min(r['width'] / 900, r['height'] / 640); return r['x'] + (r['width'] - 900 * k) / 2 + x * k, r['y'] + (r['height'] - 640 * k) / 2 + y * k
    shows = lambda x, y: js("([x,y])=>[...$('#aqPaintCv').getContext('2d').getImageData(x,y,1,1).data].join()", [x, y])
    def pick(i): pg.locator('#aqColors .btn').nth(i).click()
    def tap(x, y): touch('Start', spot(x, y)); touch('End')
    art = js("dbAll().then(a=>a.length)")
    pg.click('#home [data-go=aqua]'); shown('aqua'); pg.wait_for_timeout(300); run(1); assert count() == 0 and fits('#aqua .btn'); shot('aqua-empty')
    # going in and out again without coloring leaves nothing
    js("$('#aqAdd').click()"); shown('aqPick'); n = js("Aqua.ANIMALS.length"); assert pg.locator('#aqGrid .card').count() == n; pg.wait_for_timeout(300); shot('aqua-pick')
    pg.locator('#aqGrid .card').nth(0).click(); shown('aqPaint'); js('goBack()'); shown('aqPick'); js('goBack()'); shown('aqua'); assert count() == 0 and stored() == 0
    # a tap fills one part, a drag paints, the outside stays clean, undo goes one step back
    js("$('#aqAdd').click()"); pg.locator('#aqGrid .card').nth(0).click(); shown('aqPaint'); assert fits('#aqPaint .btn') and not pg.locator('#aqBin').is_visible()
    pick(1); tap(340, 330); assert shows(340, 330) == '251,140,0,255' and shows(150, 320) == shows(700, 420) == '255,255,255,255', 'the tap filled more than one part'
    pick(6); tap(470, 220); pick(15); touch('Start', spot(20, 330)); [touch('Move', spot(20 + 80 * i, 330)) for i in range(1, 11)]; touch('End')
    assert shows(20, 330)[-2:] == ',0' and shows(700, 335) not in ('255,255,255,255', '251,140,0,255'); shot('aqua-paint')
    pg.click('#aqUndo'); assert shows(700, 335) == '255,255,255,255' and shows(470, 220) == '30,136,229,255'
    before = js("$('#aqPaintCv').toDataURL()"); pg.click('#aqGo'); shown('aqua'); pg.wait_for_timeout(100); assert count() == stored() == 1; run(.6); shot('aqua-splash')
    # every animal can be colored and joins the others; the phone's back button and leaving the app keep it too
    for i in range(1, n):
        js("$('#aqAdd').click()"); pg.locator('#aqGrid .card').nth(i).click(); shown('aqPaint')
        for k, p in enumerate([(450, 330), (450, 200), (560, 300), (330, 330), (120, 230), (700, 330)]): pick((i * 3 + k * 2) % 14); tap(*p)
        shot(f'aqua-paint-{i}')
        if i == 1: js("Promise.all([saveNow(),saveNow()]).then(()=>0)"); assert stored() == 2, 'saved twice'
        js('goBack()') if i % 2 else pg.click('#aqGo'); shown('aqua'); assert count() == stored() == i + 1, (i, count(), stored())
    run(8); shot('aqua-tank'); run(120)
    assert js("Aqua.school.every(s=>s.x>0&&s.x<1&&s.y>0&&s.y<1)"), 'an animal swam away'; shot('aqua-later')
    # food is eaten, a drag drops more of it
    w, h = js("[$('#aqCv').clientWidth,$('#aqCv').clientHeight]"); js("Aqua.school.forEach((s,i)=>{s.x=.1+.08*i;s.y=.75})")
    touch('Start', (w * .3, h * .3)); touch('Move', (w * .5, h * .35)); touch('Move', (w * .7, h * .3)); touch('End'); assert js("Aqua.food.length") == 5; run(2); shot('aqua-food'); run(18); assert js("Aqua.food.length") == 0, 'food is left'
    # a tap on an animal makes it somersault; a long press takes it out with its colors, and the bin needs a long press too
    js("()=>{Aqua.school.forEach(s=>{s.x=.1;s.y=.2});const s=Aqua.school.find(s=>s.a.n==='Fish');s.x=.6;s.y=.5}"); touch('Start', (w * .6, h * .5)); touch('End'); assert js("Aqua.school.filter(s=>s.joy).length") == 1 and js("Aqua.food.length") == 0; run(.3); shot('aqua-joy'); run(1); assert js("Aqua.school.every(s=>!s.joy)")
    js("()=>{const s=Aqua.school.find(s=>s.a.n==='Fish');s.x=.6;s.y=.5}"); touch('Start', (w * .6, h * .5)); run(.9); shot('aqua-hold'); js("()=>{for(let i=0;i<15&&cur==='aqua';i++)Aqua.step(1/30)}"); touch('End'); shown('aqPaint'); assert js("$('#aqPaintCv').toDataURL()") == before, 'the colors changed'
    pick(0); tap(340, 330); pg.click('#aqGo'); shown('aqua'); assert count() == stored() == n, 'a repainted fish is stored as a new one'
    js("()=>{const s=Aqua.school.find(s=>s.a.n==='Fish');Aqua.school.forEach(q=>{q.x=.1;q.y=.2});s.x=.6;s.y=.5}"); touch('Start', (w * .6, h * .5)); js("()=>{for(let i=0;i<60&&cur==='aqua';i++)Aqua.step(1/30)}"); touch('End'); shown('aqPaint')
    pg.click('#aqBin'); assert stored() == n; r = pg.locator('#aqBin').bounding_box(); pg.mouse.move(r['x'] + 20, r['y'] + 20); pg.mouse.down(); pg.wait_for_timeout(1700); pg.mouse.up(); shown('aqua'); assert count() == stored() == n - 1
    # a full tank; the animals are kept for next time, and only their owner sees them; none of them is in My Art
    js("()=>{window.requestAnimationFrame=__raf;__raf(__next)}"); pg.wait_for_timeout(300); pg.click('#aqua [data-go=home]'); shown('home')
    js("async n=>{const all=(await dbAll()).filter(r=>r.fish);for(let i=0;i<70-n;i++){const{id,...r}=all[i%all.length];await dbPut({...r,t:r.t-1e6-i})}}", n - 1)
    back = restart(pg); pg.click('#home [data-go=aqua]'); pg.wait_for_function('Aqua.school.length===60'); pg.wait_for_timeout(1500); shot('aqua-full')
    pg.click('#aqua [data-go=home]'); shown('home'); pg.click('#home [data-go=art]'); pg.wait_for_timeout(300); assert pg.locator('#galGrid .card').count() == back; pg.click('#gallery [data-go=home]'); shown('home')
    js("async()=>{for(const r of await dbAll())if(r.fish)await dbDel(r.id)}"); assert js("dbAll().then(a=>a.length)") == art

def restart(pg):   # start the app again and return how many pictures this player has
    face = pg.locator('#me').inner_text(); pg.reload(); pg.locator('#kids .big', has_text=face).first.click(); pg.locator('#home').wait_for()
    return pg.evaluate("dbAll().then(a=>a.filter(r=>!r.fish&&(r.kid??1)===kid).length)")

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
            pg.locator('#kids .big').first.click(); play_aqua(pg, lambda n: out and pg.screenshot(path=f'{out}/{name}-{n}.png')); assert not errors, errors
            assert pg.evaluate("[...document.querySelectorAll('#home .big,#home #title')].every(b=>{const r=b.getBoundingClientRect();return r.top>=0&&r.bottom<=innerHeight&&r.left>=0&&r.right<=innerWidth})"), 'home does not fit'
            if out: pg.screenshot(path=f'{out}/{name}-home.png')
            print(name, 'ok'); pg.close()
