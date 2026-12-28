"""Writes every letter, number, word and sentence with real touches; the clock is moved by the test. Used by check.py, or alone: python3 tests/write.py [folder for screenshots] [screen sizes]"""
import random

def play_write(pg, shot=lambda n: None, everything=True):
    js = pg.evaluate; cdp = pg.context.new_cdp_session(pg); rnd = random.Random(3)
    js("()=>{window.__raf=requestAnimationFrame;window.requestAnimationFrame=f=>{window.__next=f;return 1}}")
    pg.click('#home [data-go=write]'); pg.locator('#write').wait_for()
    o = None; st = lambda k: js(f'Write.state.{k}'); run = lambda s: js("s=>{for(let i=0;i<s*30;i++)Write.step(1/30);Write.paint()}", s)
    fits = lambda sel: js("s=>[...document.querySelectorAll(s)].filter(e=>e.offsetParent).every(e=>{const r=e.getBoundingClientRect();return r.width>=43&&r.left>=0&&r.top>=0&&r.right<=innerWidth&&r.bottom<=innerHeight})", sel)
    def touch(kind, *p): cdp.send('Input.dispatchTouchEvent', {'type': 'touch' + kind, 'touchPoints': [{'x': o['x'] + p[0], 'y': o['y'] + p[1]}] if p else []})
    path = lambda every=6: js("e=>{const{strokes:s,now}=Write.state,p=s[now].filter((_,i)=>!(i%e));p.push(s[now].at(-1));return p.map(Write.spot)}", every)
    def stroke(shake=5, part=1, every=6):   # one stroke, by a trembling finger
        p = path(every); p = p[:max(1, int(len(p) * part))]; touch('Start', *p[0]); [touch('Move', x + rnd.uniform(-shake, shake), y + rnd.uniform(-shake, shake)) for x, y in p[1:]]; touch('End')
    def text(name=None):   # all strokes of all words
        for w in range(js("Write.state.list[Write.state.index].words.length")):
            for i in range(st('strokes.length')):
                assert st('now') == i, ('stroke not finished', name, w, i, st('now')); stroke()
                if name and i == 0 and w == 0: run(.05); shot(name + '-half')
            if not st('won'): run(1); assert st('word') == w + 1
        assert st('won') is not None and st('won') != 0, name
    def fast():   # the same trembling finger, but played inside the page
        assert js('''()=>{const c=$('#penCv'),r=c.getBoundingClientRect(),W=Write,f=(t,[x,y],q)=>c.dispatchEvent(new PointerEvent(t,{pointerId:1,clientX:r.left+x+(Math.random()-.5)*q,clientY:r.top+y+(Math.random()-.5)*q}));
          for(let w=0;w<W.state.list[W.state.index].words.length;w++){
            for(let i=0;i<W.state.strokes.length;i++){if(W.state.now!==i)return 0;const p=W.state.strokes[i].filter((_,j,a)=>!(j%6)||j===a.length-1).map(W.spot);f('pointerdown',p[0],0);p.slice(1).forEach(q=>f('pointermove',q,10));f('pointerup',p.at(-1),0)}
            if(!W.state.won)for(let i=0;i<30;i++)W.step(1/30)}
          return W.state.won}'''), ('cannot be written', js('Write.state.list[Write.state.index].key'), st('word'), st('now'))
    pick = lambda sel, k: pg.locator(f'{sel} .btn').nth(k).click()
    cards = pg.locator('#writeGrid .card')
    for level in range(6):
        pick('#writeLevels', level); assert fits('#write header .btn'), ('menu does not fit', level)
        for script in (0, 1):
            pick('#writeScript', script)
            for lang in (0, 1):
                pick('#writeLang', lang); shot(f'write-{level + 1}-{"pc"[script]}-{["fr", "en"][lang]}')
                n = cards.count(); assert n >= 10
    pick('#writeLang', 0); pick('#writeLevels', 1); assert cards.count() == 32; pick('#writeLang', 1); assert cards.count() == 26; pick('#writeTabs', 2); assert cards.count() == 10; pick('#writeTabs', 0)
    # a guided letter: the ball waits when the finger lifts or leaves, goes on from there, and no loop can be skipped
    pick('#writeScript', 1); cards.nth(11).click(); pg.locator('#writing').wait_for(); o = pg.locator('#penCv').bounding_box(); assert fits('#writing .jbar .btn'); run(.1); shot('write-l-start')
    run(3); assert st('demo'), 'the hand does not show the way'; shot('write-l-hand')
    stroke(part=.4); a = st('at'); assert a > 20 and not st('won') and not st('demo'); touch('Start', 5, o['height'] - 5); touch('Move', 40, o['height'] - 9); assert st('at') == a and st('lost') > 0; touch('End')
    p = path(1); touch('Start', *p[a]); touch('Move', *p[-1]); assert st('now') == 0, 'the loop was skipped'; touch('End'); run(.1); shot('write-l-lifted')
    a = st('at'); touch('Start', *p[a]); [touch('Move', *q) for q in p[a::5] + p[-1:]]; touch('End'); assert st('now') == 1; [stroke() for _ in range(st('strokes.length') - 1)]; assert st('won'); run(.4); assert fits('#penEnd .btn'); shot('write-l-done')
    pg.click('#penNext'); assert st('index') == 12 and not st('won'); pg.click('#writing [data-go=write]'); assert pg.locator('#writeGrid .got').count() == 1; pick('#writeScript', 0); assert pg.locator('#writeGrid .got').count() == 0; pick('#writeScript', 1)
    # on my own: blank paper, the ink stays exactly where the finger went, and the child says when it is done
    pick('#writeLevels', 2); cards.nth(19).click(); run(12); assert not st('demo') and st('lost') == 0 and not pg.locator('#penDone').is_visible(); shot('write-own-start')
    q = [(30 + i * 9, o['height'] - 30 - i % 7 * 11) for i in range(20)]; touch('Start', *q[0]); [touch('Move', *x) for x in q[1:]]; touch('End'); run(.1)
    assert not st('won') and js("q=>q.every(([x,y])=>Write.state.ink[0].some(p=>Math.hypot(p[0]-x,p[1]-y)<1.5))", q), 'the ink left the finger'; assert fits('#writing .jbar .btn') and pg.locator('#penDone').is_visible(); shot('write-own-free')
    pg.click('#penUndo'); run(.1); assert not st('ink.length') and not pg.locator('#penDone').is_visible(); pg.click('#penHint'); seen = set()
    for _ in range(80): run(.1); seen.add(js('Write.state.demo?.i'))
    assert seen == {0, 1, None}, seen; stroke(); run(3); shot('write-own'); pg.click('#penDone'); run(.4); assert st('won') and not pg.locator('#penDone').is_visible() and fits('#penEnd .btn'); shot('write-own-done'); pg.evaluate('goBack()'); assert pg.locator('#writeGrid .got').count() == 1
    # a row of the same letter; a model that can be hidden, and stays hidden
    pick('#writeLevels', 1); pick('#writeTabs', 0); cards.nth(0).click(); run(.1); assert 3 <= st('strokes.length') <= 5; shot('write-row'); pg.evaluate('goBack()')
    pick('#writeLevels', 2); cards.nth(0).click(); run(.1); assert fits('#writing .jbar .btn') and st('model') and st('view.top') > 0 and 3 <= st('strokes.length') <= 5; shot('write-model'); stroke(part=.5); pg.click('#penModel'); run(.1); assert st('view.top') == 0 and st('ink.length') == 1; pg.evaluate('goBack()'); cards.nth(1).click(); assert not st('model'); pg.click('#penModel'); pg.evaluate('goBack()')
    # without the ball: a shaky word counts, half a word or a scribble does not, and undo helps
    pick('#writeLevels', 3); cards.nth(1).click(); run(.1); pg.click('#penMagnet'); assert not st('magnet') and st('strokes.length') == 2 and fits('#writing .jbar .btn'); p = path()
    touch('Start', *p[0]); [touch('Move', *q) for q in p[1:len(p) * 2 // 3]]; touch('End'); assert not st('won') and st('missing.length'); run(3); shot('write-free-half'); pg.click('#penUndo'); assert not st('ink.length')
    touch('Start', 4, 4); [touch('Move', o['width'] - 4 if i % 2 else 4, 4 + (o['height'] - 8) * i / 60) for i in range(61)]; touch('End'); assert not st('won') and st('stray') > 0, 'a scribble counts'; run(.1); shot('write-free-scribble'); pg.click('#penUndo')
    for i in range(2):
        q = js("i=>Write.state.strokes[i].filter((_,j,a)=>!(j%6)||j===a.length-1).map(Write.spot)", i); touch('Start', *q[0]); [touch('Move', x + rnd.uniform(-6, 6), y + rnd.uniform(-6, 6)) for x, y in q[1:]]; touch('End')
        if not i: assert not st('won') and {m[0] for m in st('missing')} == {1}, 'a t without its bar counts'
    assert st('won'); run(.6); shot('write-free-done'); pg.evaluate('goBack()'); cards.nth(2).click(); assert not st('magnet'); pg.click('#penMagnet'); assert st('magnet'); pg.evaluate('goBack()')
    # everything can be written to the end
    todo = [(l, s, g, t) for l in (0, 1, 3, 4, 5) for s in (0, 1) for g in ((0, 1) if l > 2 else (0,)) for t in (range(3) if l == 1 else (None,))] if everything else [(l, 1, 0, None) for l in (0, 3, 4, 5)]
    for l, s, g, t in todo:
        if l == 0 and s: continue
        pick('#writeLevels', l); pick('#writeScript', s); pick('#writeLang', g)
        if t is not None: pick('#writeTabs', t)
        n = cards.count()
        for k in range(n) if everything else (0, n - 1):
            cards.nth(k).click(); run(.1); name = f'write-{l + 1}-{s}{g}-{k}' if k in (0, n // 2, n - 1) and t in (None, 1) else None; text(name) if name else fast()
            if name: run(.5); shot(name + '-done')
            pg.evaluate('goBack()')
        assert pg.locator('#writeGrid .got').count() == n if everything else True, (l, s, g, t)
    # without the ball every word counts when it is whole, and none does while a stroke is missing (long words on a small phone are forgiven: their strokes are closer than a finger can tell)
    for l, sc, g in [(l, sc, g) for l in (3, 4) for sc in (0, 1) for g in (0, 1)] if everything else []:
        pick('#writeLevels', l); pick('#writeScript', sc); pick('#writeLang', g); n = cards.count(); cards.nth(0).click(); st('magnet') and pg.click('#penMagnet')
        bad = js('''n=>{const bad=[],c=$('#penCv'),send=(t,[x,y])=>{const r=c.getBoundingClientRect();c.dispatchEvent(new PointerEvent('pointer'+t,{pointerId:9,isPrimary:true,button:0,clientX:x+r.left,clientY:y+r.top}))};
          const put=s=>{const p=s.map(Write.spot);send('down',p[0]);p.forEach(q=>send('move',q));send('up',p.at(-1))};
          for(let i=0;i<n;i++)for(let j=0,m=1;j<m;j++){Write.start(i);const S=Write.state.strokes;m=S.length;S.forEach((s,k)=>k===j||put(s));const early=Write.state.won;early||put(S[j]);if(early?Write.state.view.k>=.13:!Write.state.won)bad.push([i,j,early?'early':'never'])}
          return bad}''', n)
        assert not bad, (l, sc, g, bad); pg.click('#penMagnet'); pg.evaluate('goBack()')
    # the choices are kept
    js("()=>{window.requestAnimationFrame=__raf;__raf(__next)}"); pg.click('#write [data-go=home]'); pg.locator('#home').wait_for(); pg.click('#home [data-go=write]'); assert pg.locator('#writeLevels .on').get_attribute('aria-pressed') == 'true' and st('level') == l
    pg.evaluate('goBack()'); pg.locator('#home').wait_for()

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
            pg.locator('#kids .big').first.click(); play_write(pg, lambda n: out and pg.screenshot(path=f'{out}/{name}-{n}.png'), not os.environ.get('SHORT')); assert not errors, errors
            assert pg.evaluate("[...document.querySelectorAll('#home .big,#home #title')].every(b=>{const r=b.getBoundingClientRect();return r.top>=0&&r.bottom<=innerHeight&&r.left>=0&&r.right<=innerWidth})"), 'home does not fit'
            if out: pg.screenshot(path=f'{out}/{name}-home.png')
            print(name, 'ok'); pg.close()
