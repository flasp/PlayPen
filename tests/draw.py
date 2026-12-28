"""Draws with every brush, color type and paper. Used by check.py, or alone: python3 tests/draw.py [folder for screenshots] [screen sizes]"""
SEE = """(x,y)=>{const c=document.createElement('canvas');c.width=PW;c.height=PH;const g=c.getContext('2d');g.fillStyle=paper;g.fillRect(0,0,PW,PH);g.drawImage(paint,0,0);return[...g.getImageData(x,y,1,1).data].slice(0,3)}"""
COUNT = "pc.getImageData(0,0,PW,PH).data.reduce((n,v,i)=>n+(i%4===3&&v>0),0)"

def play_draw(pg, shot=lambda n: None):
    """Starts and ends on the home screen."""
    def at(x, y): r = pg.locator('#wrap').bounding_box(); return r['x'] + r['width'] * x / 1600, r['y'] + r['height'] * y / 1000
    def line(x, y, u, v): pg.mouse.move(*at(x, y)); pg.mouse.down(); pg.mouse.move(*at(u, v), steps=8); pg.mouse.up()
    def tap(x, y): pg.mouse.click(*at(x, y))
    def tool(n):   # a brush or a stamp by its name
        if n == 'eraser': pg.click('#eraser'); return
        pg.evaluate('shut()'); pg.click('#toolBtn'); pg.click(f'#toolBox [aria-label={n}]'); assert pg.evaluate('tool==="stamp"?stampNow:tool') == n and pg.locator('#toolBox').is_hidden()
    def size(i): pg.evaluate('shut()'); pg.click('#sizeBtn'); pg.click(f'#sizeBox [aria-label="Size {i + 1}"]'); assert pg.evaluate('sizeIdx') == i
    def color(c):
        pg.evaluate('shut()'); pg.click('#colorBtn'); pg.locator('#colorBox .sw').nth(pg.evaluate("c=>[...COLORS,'rainbow'].indexOf(c)", c)).click(); assert pg.evaluate('color') == c and pg.locator('#colorBox').is_hidden()
    def paper(i): pg.click('#colorBtn'); pg.locator('#colorBox .wide').nth(i + 1).click()
    see = lambda x, y: pg.evaluate(f'([x,y])=>({SEE})(x,y)', [x, y]); count = lambda: pg.evaluate(COUNT)
    def kind(k): pg.evaluate('shut()'); pg.click('#kindBtn'); pg.click(f'#kindBox [aria-label={k}]'); assert pg.evaluate('colorKind') == k and pg.locator('#kindBox').is_hidden()
    def glitter(on): kind('glitter' if on else 'flat')
    def way(n): pg.evaluate('shut()'); pg.click('#wayBtn'); pg.click(f'#wayBox [aria-label="{n}"]'); assert pg.locator('#wayBox').is_hidden()
    def reopen(): pg.click('#panel [data-go=home]'); pg.locator('#home').wait_for(); pg.click('[data-go=art]'); pg.locator('#galGrid .card').nth(0).click(); pg.click('#editArt'); pg.locator('#editor').wait_for()
    saved = lambda: pg.evaluate('dbAll().then(a=>a.length)')
    first = saved()

    # a new drawing takes the shape of the screen, also when it is turned, until something is drawn; the bar is slim
    s = pg.viewport_size; w, h = s['width'], s['height']; ratio = lambda: pg.evaluate('PW/PH')
    pg.click('[data-go=draw]'); pg.locator('#editor').wait_for(); r = pg.locator('#wrap').bounding_box(); assert r['width'] * r['height'] > .84 * w * h, ('drawing area too small', r); assert pg.locator('#panel > button').evaluate_all('b=>b.map(e=>e.id||e.dataset.go)') == ['colorBtn', 'toolBtn', 'sizeBtn', 'kindBtn', 'wayBtn', 'eraser', 'undo', 'clear', 'home']
    was = ratio(); pg.set_viewport_size({'width': h, 'height': w}); pg.wait_for_function('r=>(PW>PH)!==(r>1)', arg=was); tap(300, 300); turned = ratio()
    pg.set_viewport_size(s); pg.wait_for_timeout(200); assert ratio() == turned and count() > 0, 'turning the screen changed a drawing'
    r = pg.locator('#wrap').bounding_box(); assert r['x'] >= 0 and r['x'] + r['width'] <= w and r['y'] >= 0 and r['y'] + r['height'] <= h
    reopen(); assert abs(ratio() - turned) < .01 and count() > 0; pg.click('#panel [data-go=home]'); pg.locator('#home').wait_for(); pg.evaluate(f'dbAll().then(a=>Promise.all(a.slice({first}).map(r=>dbDel(r.id))))')
    pg.click('[data-go=draw]'); pg.locator('#editor').wait_for()
    for btn, box in [(f'#{n}Btn', f'#{n}Box') for n in ('color', 'tool', 'size', 'kind', 'way')]:
        pg.evaluate('shut()'); pg.click(btn); shot('draw' + box[1:]); assert pg.locator('.box:visible').count() == 1
        for b in pg.locator(f'{box} .btn, #panel .btn:visible').all():
            r = b.bounding_box(); assert r['width'] >= 40 and r['height'] >= 40 and r['x'] >= 0 and r['y'] >= 0 and r['x'] + r['width'] <= w and r['y'] + r['height'] <= h, (box, r)
    assert pg.locator('#colorBox .sw').count() == 25
    # the eraser goes back to the brush from before; the trash needs a long press
    pg.evaluate('shut()'); tool('crayon'); tool('eraser'); color('#1e88e5'); assert pg.evaluate('tool') == 'crayon'; tool('eraser'); pg.click('#toolBtn'); assert pg.evaluate('tool') == 'crayon' and pg.locator('#toolBox').is_visible()
    tool('marker'); line(300, 300, 900, 300); n = count(); pg.click('#clear'); assert count() == n; pg.locator('#clear').click(delay=1700); assert count() == 0; pg.click('#undo'); assert count() == n

    # from here on the classic paper, for known places on it
    pg.evaluate("setSize(W,H);fitStage();hist.length=0")

    # a stamp per tap, none while dragging, and the open box does not swallow the tap
    size(3); tool('star'); color('#e53935')
    tap(200, 200); one = count(); assert one > 5000; line(1400, 850, 1000, 850); assert count() < one * 2.2
    pg.click('#undo'); assert count() == one; pg.click('#toolBtn'); pg.evaluate("paint.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,clientX:paint.getBoundingClientRect().left+paint.clientWidth*.8,clientY:paint.getBoundingClientRect().top+paint.clientHeight*.8}))"); assert count() > one and pg.locator('#toolBox').is_hidden()

    # watercolor: even along one stroke, mixed where two cross
    pg.click('#undo'); pg.click('#undo'); assert count() == 0
    tool('water'); color('#fdd835'); line(400, 500, 1200, 500); a = see(500, 500); assert a == see(805, 500) and a != [255, 255, 255], (a, see(805, 500))
    color('#1e88e5'); line(800, 200, 800, 800); mix = see(800, 500); assert mix[1] > mix[0] and mix[1] > mix[2], ('yellow and blue should make green', mix); assert see(800, 300) != mix; shot('draw-water')
    color('#ffffff'); line(400, 500, 700, 500); assert see(500, 500) != a, 'white watercolor does nothing'

    # glitter with every brush; a glitter area is filled again in one tap, and a thin line still holds the bucket
    pg.evaluate('pc.clearRect(0,0,W,H)'); glitter(True); color('#8e24aa')
    for i, n in enumerate(['crayon', 'marker', 'water', 'marker', 'sparkle']): tool(n); color('rainbow' if i == 3 else '#8e24aa'); line(150, 120 + i * 130, 700, 120 + i * 130)
    tool('star'); tap(1200, 250); tool('marker'); shot('draw-glitter'); assert len({tuple(see(x, 250)) for x in range(200, 600, 9)}) > 6, 'no glitter'
    pg.evaluate('pc.clearRect(0,0,W,H)'); glitter(False); size(0); color('#212121'); line(800, 0, 800, 999)
    for c in ('#e53935', '#ffffff', '#212121', '#fdd835'):
        glitter(True); tool('fill'); color(c); tap(300, 500); assert pg.evaluate("new Set(new Uint32Array(pc.getImageData(0,0,780,H).data.buffer)).size") > 50, c
        assert see(1200, 500) == [255, 255, 255], 'leaked through the line'
        glitter(False); color('#26c6da'); tap(303, 507); left = pg.evaluate("(()=>{const d=pc.getImageData(0,0,780,H).data;let n=0;for(let i=0;i<d.length;i+=4)if(d[i]!==38||d[i+1]!==198)n++;return n})()"); assert left < 780, ('glitter not filled again', c, left)

    # neon: bright in the middle, a glow around it that is as strong after going over the line again; stamps are outlines
    keep = pg.evaluate("window.__keep=pc.getImageData(0,0,PW,PH),0"); kind('neon'); size(3); color('#1e88e5')
    for n in ('marker', 'crayon', 'water', 'rainbow'):
        pg.evaluate('pc.clearRect(0,0,PW,PH)'); tool('marker' if n == 'rainbow' else n); color('rainbow' if n == 'rainbow' else '#1e88e5'); line(300, 500, 1300, 500); far = see(800, 540); assert see(800, 500) != [255, 255, 255] and far != [255, 255, 255] and see(800, 620) == [255, 255, 255], (n, far)
    pg.evaluate('pc.clearRect(0,0,PW,PH)'); tool('marker'); color('#1e88e5'); pg.mouse.move(*at(300, 500)); pg.mouse.down(); pg.mouse.move(*at(1300, 500), steps=5); once = see(800, 540); pg.mouse.move(*at(300, 500), steps=7); pg.mouse.up(); assert see(800, 540) == once, 'the glow piles up'
    tool('heart'); tap(800, 200); assert see(800, 200)[2] > 200 and count() > 0; tool('fill'); tap(100, 900); assert see(60, 960)[2] > 240, 'neon bucket'
    glitter(False); pg.evaluate("pc.putImageData(__keep,0,0)")

    # mirrors: every brush, stamp and the bucket come back in 12 places, on any shape of paper; undo takes them all; not on coloring pages
    spots = lambda x, y: pg.evaluate("([x,y])=>around(x,y).map(p=>p.slice(0,2).map(Math.round)).filter(([x,y])=>x>=0&&y>=0&&x<PW&&y<PH)", [x, y])
    pg.evaluate('pc.clearRect(0,0,PW,PH)'); size(2); color('#1e88e5'); way('2 axes'); tool('marker'); line(900, 300, 1000, 280); assert len(spots(900, 300)) == 4 and all(see(*p) == [30, 136, 229] for p in spots(900, 300)) and see(900, 500) == [255, 255, 255]
    way('6 axes'); assert pg.locator('#axes').is_visible()
    for k in ('flat', 'neon'):
        for n in ('crayon', 'marker', 'water', 'sparkle', 'star', 'eraser'):
            kind(k); color('#1e88e5'); pg.evaluate("pc.clearRect(0,0,PW,PH)" if n != 'eraser' else "pc.fillStyle='#e53935',pc.fillRect(0,0,PW,PH)"); clean = see(5, 5); tool(n)
            if n == 'star': tap(900, 300)
            else: line(900, 300, 1000, 280)
            near = "([x,y])=>{const d=pc.getImageData(x-50,y-50,100,100).data;let n=0;for(let i=3;i<d.length;i+=4)n+=d[i]>99;return n}"
            got = [pg.evaluate(near, p) for p in spots(900, 300)]; assert len(got) == 12 and (max(got) < 10000 if n == 'eraser' else min(got) > 50), (k, n, got); assert see(5, 5) == clean
    kind('glitter'); tool('marker'); line(300, 200, 1300, 300); line(1300, 300, 300, 200); assert not pg.evaluate("wrap.querySelectorAll('.tw').length"), 'animated sparkles make the brush lag'
    many = pg.evaluate('''() => {let n=0;const old=seg;seg=(...a)=>{n++;old(...a)};const at=i=>({pointerId:9,bubbles:true,clientX:300+i*4,clientY:200}),cap=wrap.setPointerCapture;wrap.setPointerCapture=()=>{};
      wrap.dispatchEvent(new PointerEvent('pointerdown',at(0)));n=0;wrap.dispatchEvent(new PointerEvent('pointermove',{...at(16),coalescedEvents:[...Array(16)].map((_,i)=>new PointerEvent('pointermove',at(i+1)))}));
      const end=ptrs.get(9)[0].x,want=pos({clientX:364,clientY:200})[0];wrap.dispatchEvent(new PointerEvent('pointerup',at(16)));seg=old;wrap.setPointerCapture=cap;return [n,Math.abs(end-want)<1]}''')
    assert many == [pg.evaluate("around(0,0).length*(way==='six'?2:4)"), True], f'a fast mouse draws at most 4 pieces per frame, up to the finger: {many}'
    kind('flat'); pg.evaluate('pc.clearRect(0,0,PW,PH);hist.length=0'); tool('marker'); line(950, 250, 951, 250); pg.evaluate("pc.fillStyle='#212121';for(const[x,y]of around(1000,400)){pc.fillRect(x-60,y-60,120,120);pc.clearRect(x-45,y-45,90,90)}")
    tool('fill'); color('#fdd835'); tap(1000, 400); assert all(see(*p) == [253, 216, 53] for p in spots(1000, 400)) and see(5, 5) == [255, 255, 255]; pg.click('#undo'); pg.click('#undo'); assert count() == 0
    # rainbow is a color: many hues with every brush, stamp and the bucket, and one tap fills over it again, with glitter too
    way('Normal'); assert pg.locator('#axes').is_hidden(); size(3)
    hues = "(()=>{const d=pc.getImageData(0,0,PW,PH).data,h=new Set();for(let i=0;i<d.length;i+=4)if(d[i+3]>99){const m=Math.max(d[i],d[i+1],d[i+2]);if(m-Math.min(d[i],d[i+1],d[i+2])>40)h.add((d[i]>m*.8)+2*(d[i+1]>m*.8)+4*(d[i+2]>m*.8))}return h.size})()"
    for k in ('flat', 'neon', 'glitter'):
        for n in ('crayon', 'marker', 'water', 'sparkle', 'heart', 'fill'):
            pg.evaluate('pc.clearRect(0,0,PW,PH)'); kind(k); color('rainbow'); tool(n); tap(800, 500) if n in ('heart', 'fill') else line(200, 300, 1400, 700); assert pg.evaluate(hues) >= (2 if n == 'heart' and k == 'neon' else 4), (k, n, pg.evaluate(hues))
        kind('flat'); color('#26c6da'); tap(803, 507); left = pg.evaluate("(()=>{const d=pc.getImageData(0,0,PW,PH).data;let n=0;for(let i=0;i<d.length;i+=4)if(d[i]!==38||d[i+1]!==198)n++;return n})()"); assert left < 1600, ('rainbow not filled again', k, left)
    # spiral: a finger that is held still draws a ring, going out it draws a spiral; what is drawn lands under the finger; undo and Normal bring the paper back upright
    pg.evaluate('pc.clearRect(0,0,PW,PH);hist.length=0'); tool('marker'); color('#1e88e5'); size(1); way('Spiral'); r = pg.locator('#stage').bounding_box(); x, y = r['x'] + r['width'] / 2, r['y'] + r['height'] / 2; k = pg.evaluate('paperZoom')
    pg.mouse.move(x + 300 * k, y); pg.mouse.down(); pg.wait_for_timeout(3200); pg.mouse.up()
    ring = pg.evaluate("[...Array(36)].map((_,i)=>pc.getImageData(PW/2+300*Math.cos(i*Math.PI/18),PH/2+300*Math.sin(i*Math.PI/18),1,1).data[3])"); assert min(ring) > 200 and see(800, 500) == [255, 255, 255], ring
    n = pg.evaluate("[wrap.style.transform,pos({clientX:%f,clientY:%f}).map(Math.round)]" % (x, y)); assert 'rotate' in n[0] and abs(n[1][0] - 800) < 2 and abs(n[1][1] - 500) < 2; shot('draw-spiral')
    way('Normal'); assert pg.evaluate('wrap.style.transform') == ''; pg.click('#undo'); assert count() == 0
    # disappearing: there at once, gone after 3 seconds, never on the paper itself; the eraser still works on the paper
    alive = "lv.getImageData(0,0,PW,PH).data.reduce((n,v,i)=>n+(i%4===3&&v>0),0)"; way('Disappearing')
    for k in ('flat', 'glitter', 'neon'):
        for n in ('crayon', 'marker', 'water', 'sparkle', 'paw', 'fill'): kind(k); tool(n); tap(500, 400) if n in ('paw', 'fill') else line(300, 300, 900, 600)
        pg.wait_for_timeout(60); assert pg.evaluate(alive) > 3000 and count() == 0 and pg.evaluate('hist.length') == 0, k
    full, half = pg.evaluate('''()=>{   // 20 to the right every 20 ms, looked at when the end starts to move and half a second later
      setWay('vanish');colorKind='flat';tool='marker';sizeIdx=2;color='#1e88e5';const s={x:200,y:500,hue:0};
      for(let i=1;i<=50;i++){vanishTo(s,200+i*20,500);Object.assign(trail[trail.length-1],{from:i*20-20,t:i*20})}
      return[0,500].map(ms=>{drawTrail(LIFE+ms);const d=lv.getImageData(0,0,PW,PH).data,all=[];for(let x=0;x<PW;x++){let n=0;for(let y=440;y<560;y++)n+=d[(y*PW+x)*4+3]>250;if(n)all.push(n)}return[all.length,Math.max(...all),all[60]]})}''')
    assert abs(full[0] - half[0] - 500) < 8 and full[1] == half[1] == full[2] == half[2], ('the end must follow at full thickness', full, half)
    pg.evaluate("trail.length=0;leave({p:DISC,x:500,y:500,r:50,turn:0,style:'red'})")
    pg.wait_for_timeout(2900); assert pg.evaluate(alive) == 0 and pg.evaluate('trail.length+paperRaf') == 0
    way('Normal'); kind('flat'); pg.evaluate("pc.putImageData(__keep,0,0)")

    # black paper: the picture stays, the eraser shows the paper, everything comes back from My Art
    paper(1); assert see(1200, 500) == [33, 33, 33] and see(300, 500) == [38, 198, 218]
    size(3); tool('eraser'); line(100, 200, 600, 200); assert see(300, 200) == [33, 33, 33]
    tool('water'); color('#fb8c00'); line(1000, 300, 1500, 300); assert max(see(1200, 300)) > 120, 'watercolor does not show on black'
    tool('marker'); color('#ffffff'); line(1000, 700, 1500, 700); assert see(1200, 700) == [255, 255, 255]; shot('draw-black')
    look = [see(x, y) for x in (300, 1200) for y in (200, 300, 500, 700)]; n = count()
    reopen(); assert pg.evaluate('paper') == '#212121' and [see(x, y) for x in (300, 1200) for y in (200, 300, 500, 700)] == look and count() == n, 'changed by saving'
    paper(0); assert see(1200, 850) == [255, 255, 255]; reopen(); assert pg.evaluate('paper') == '#ffffff' and saved() == first + 1, 'a change of paper is not saved'

    # a picture from before there was paper: its white is paper, the rest stays
    pg.evaluate("""(async()=>{const c=document.createElement('canvas');c.width=W;c.height=H;const g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,W,H);g.fillStyle='#e53935';g.fillRect(100,100,300,300);
      await dbPut({blob:await new Promise(r=>c.toBlob(r)),t:Date.now()+1e6,kid,page:''})})()"""); reopen(); assert see(200, 200) == [229, 57, 53] and see(900, 500) == [255, 255, 255]; paper(1); assert see(900, 500) == [33, 33, 33] and see(200, 200) == [229, 57, 53]
    pg.click('#panel [data-go=home]'); pg.locator('#home').wait_for()

    # coloring page on black paper: the lines turn white, and back
    pg.click('[data-go=color]'); pg.locator('#pickGrid .card').nth(5).click(); pg.locator('#editor').wait_for(); assert pg.locator('#wayBtn').is_hidden(); ink = "lc.getImageData(0,0,W,H).data.reduce((n,v,i)=>n+(i%4===0&&v>200),0)"
    assert pg.evaluate(ink) == 0; paper(1); assert pg.evaluate(ink) > 5000; glitter(True); tool('fill'); color('#ec407a'); tap(800, 700); shot('draw-page'); paper(0); assert pg.evaluate(ink) == 0; glitter(False)
    pg.click('#panel [data-go=home]'); pg.locator('#home').wait_for(); pg.evaluate(f'dbAll().then(a=>Promise.all(a.slice({first}).map(r=>dbDel(r.id))))')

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
            pg.locator('#kids .big').first.click(); play_draw(pg, lambda n: out and pg.screenshot(path=f'{out}/{name}-{n}.png')); assert not errors, errors
            print(name, 'ok'); pg.close()
