"""Plays the bubble game with real touches; the clock is moved by the test. Used by check.py, or alone: python3 tests/bubbles.py [folder for screenshots] [screen sizes]"""
import math

def play_bubbles(pg, shot=lambda n: None):
    js = pg.evaluate; cdp = pg.context.new_cdp_session(pg)
    js("()=>{window.__raf=requestAnimationFrame;window.requestAnimationFrame=f=>{window.__next=f;return 1}}")
    pg.click('#home [data-go=bubbles]'); pg.locator('#bubbles').wait_for()
    w, h = js("[$('#bubCv').clientWidth,$('#bubCv').clientHeight]"); m = min(w, h)
    run = lambda s: js("s=>{for(let i=0;i<s*60;i++)Bubbles.step(1/60);Bubbles.paint()}", s)
    clear = lambda: js("Bubbles.bubbles=[]"); count = lambda: js("Bubbles.bubbles.length"); held = lambda: js("Bubbles.bubbles.filter(b=>b.held).map(b=>b.r)")
    def touch(kind, *pts): cdp.send('Input.dispatchTouchEvent', {'type': 'touch' + kind, 'touchPoints': [{'x': x, 'y': y, 'id': i} for i, (x, y) in enumerate(pts)]})
    js('Bubbles.giant=1e9'); assert count() == 3; run(.5)   # no giants of its own until their turn
    shot("bubbles-start")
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
    # bubbles come in from all four sides and cross the screen; giants come by themselves and split when touched
    sides = js("()=>{const w=$('#bubCv').clientWidth,h=$('#bubCv').clientHeight,n=[0,0,0,0,0];for(let i=0;i<200;i++){Bubbles.bubbles=[];Bubbles.drift(i%4?50:Bubbles.biggest(),null);const b=Bubbles.bubbles[0];n[b.y>h?0:b.x<0?1:b.y<0?2:3]++;let seen=false;for(let t=0;t<1800&&Bubbles.bubbles.includes(b);t++){Bubbles.bubbles=[b];Bubbles.step(1/30);seen||=b.x>0&&b.x<w&&b.y>0&&b.y<h}if(!seen||Bubbles.bubbles.includes(b))n[4]++}return n}")
    assert min(sides[:4]) > 20 and sides[4] == 0, sides
    clear(); giants = js("()=>{Bubbles.giant=3;let n=0,had=null;for(let t=0;t<30*120;t++){Bubbles.step(1/30);const g=Bubbles.bubbles.find(b=>b.r>=Bubbles.biggest());if(g&&g!==had)n++;had=g||had}Bubbles.giant=1e9;return n}"); assert 3 <= giants <= 14, giants
    clear(); js("()=>{Bubbles.drift(Bubbles.biggest(),1);const b=Bubbles.bubbles[0];b.x=$('#bubCv').clientWidth/2;b.y=$('#bubCv').clientHeight/2}"); run(0); shot('bubbles-drift'); touch('Start', (w / 2 + .15 * m, h / 2)); assert count() == 14, count(); touch('End')
    # fifteen chimes that ring for seconds, each on the pentatonic scale; every bubble rings once, also one with a surprise, and no note comes twice in a row; the sound button silences all and stays off for next time
    pg.wait_for_function("Bubbles.chimes?.filter(Boolean).length===15", polling=100)
    for k, hz, peak, late in js("""()=>Bubbles.chimes.map((b,k)=>{const d=b.getChannelData(0),f=Bubbles.hz(k),R=b.sampleRate,at=q=>{let c=0,s=0;for(let i=R;i<R*2;i++){c+=d[i]*Math.cos(6.283185*q*i/R);s+=d[i]*Math.sin(6.283185*q*i/R)}return Math.hypot(c,s)},rms=(a,z)=>Math.sqrt(d.slice(a*R,z*R).reduce((n,v)=>n+v*v,0)/(z-a)/R);
      return[k,at(f)>5*Math.max(at(f*1.06),at(f/1.06))?f:0,d.reduce((n,v)=>Math.max(n,Math.abs(v)),0),rms(2.5,3.5)/rms(.1,1)]})"""):
        assert hz and round(12 * math.log2(hz / 440) + 69) % 12 in (0, 2, 4, 7, 9) and .2 < peak < 1.6 and late > .05, (k, hz, peak, late)
    js("()=>{window.__rung=[];const f=AudioContext.prototype.createBufferSource;AudioContext.prototype.createBufferSource=function(){const s=f.call(this);setTimeout(()=>__rung.push(Bubbles.chimes.indexOf(s.buffer)));return s}}")
    def blow(n=8, wait=200):
        js("window.__rung=[]"); js("async([n,wait])=>{for(let i=0;i<n;i++){const b={x:200,y:200,r:.04*Math.min($('#bubCv').clientWidth,$('#bubCv').clientHeight),tint:0,toy:i%2?1:null};Bubbles.bubbles=[b];Bubbles.pop(b);await new Promise(r=>setTimeout(r,wait))}}", [n, wait]); return js("__rung")
    tune = blow(); assert len(tune) == 8 and all(a != b for a, b in zip(tune, tune[1:])) and len(set(tune)) >= 3, tune
    assert len(blow(60, 0)) == 60 and js("Bubbles.voices.length") <= 16, 'one bubble, one chime, also in a quick swipe'
    pg.click('#bubSound'); assert pg.locator('#bubSound').get_attribute('aria-checked') == 'false' and not blow() and js("Bubbles.voices.length") == 0, 'rings with the sound off'; run(0); shot('bubbles-quiet')
    # small sounds high and big low; scribbling cannot fill the screen; left alone it empties, but never quite
    assert js("[.028,.06,.27].map(k=>Bubbles.note(k*Math.min($('#bubCv').clientWidth,$('#bubCv').clientHeight)))") == [14, 9, 0]
    touch('Start', (5, h * .9)); [touch('Move', ((w - 5) if i % 2 else 5, h * (.9 - .02 * i))) for i in range(40)]; touch('End'); assert count() <= 110; shot('bubbles-full')
    run(60); assert 2 <= count() <= 6, count()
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
