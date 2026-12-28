"""Plays every puzzle to the end in a browser, with real taps. Run: python3 tests/check.py [folder for screenshots] [screen sizes]"""
import os, pathlib, sys, threading, functools, http.server
from playwright.sync_api import sync_playwright
from town import play_town
from space import play_space
from bubbles import play_bubbles
from marbles import play_marbles
from draw import play_draw
from aquarium import play_aqua
from write import play_write
ROOT = pathlib.Path(__file__).parent.parent / 'app/src/main/assets'
OUT = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else None
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=ROOT))
threading.Thread(target=srv.serve_forever, daemon=True).start()
SIZES = {'tablet': (1280, 800), 'phone': (850, 390), 'tablet-up': (800, 1280), 'phone-up': (390, 844)}
SIZES = {k: v for k, v in SIZES.items() if not sys.argv[2:] or k in sys.argv[2:]}
DRIVER = r"""
window.T={
  fail(m){throw Error(m)},
  press(stage,el,x,y){const r=stage.getBoundingClientRect(),o={clientX:r.left+x,clientY:r.top+y,pointerId:1,bubbles:true};el.dispatchEvent(new PointerEvent('pointerdown',o));el.dispatchEvent(new PointerEvent('pointerup',o))},
  pick(sw,n){document.querySelector(`${sw} [data-n="${n}"]`).click()},
  num(from,to){const p=num.p,st=$('#numStage'),tap=(i,zoom)=>{let[x,y,f]=p.r[i][2];const o=numView();if(!(p.s>1))y-=f*.36;numZoom.reset();
      const X=(x-o.x)/o.u,Y=(y-o.y)/o.u;zoom?numZoom.show(X,Y,zoom):numZoom.commit();const v=numZoom.v;T.press(st,$('#numSvg'),X*v.k+v.x,Y*v.k+v.y)};
    let small=99;for(let i=from;i<Math.min(to,p.r.length);i++){if(num.done.has(i))continue;const n=p.r[i][0],before=num.done.size,f=p.r[i][2][2],u=numView().u;
      num.sel=0;drawNum();tap(i,0);if(num.done.size!==before)T.fail('filled with nothing picked');
      T.pick('#numSw',n%p.c.length+1);tap(i,6);if(num.done.has(i))T.fail('wrong color accepted '+i);if(num.done.size>before&&f/u*6>=16)T.fail('a wrong tap filled a neighbour '+p.n+' '+i);
      T.pick('#numSw',n);tap(i,f/u<24?Math.min(6,24*u/f):0);if(!num.done.has(i))T.fail('cannot fill '+p.n+' '+i);small=Math.min(small,f/u*6);
      if(p.r.every((r,k)=>r[0]!==n||num.done.has(k))&&num.sel)T.fail('picked the next color by itself')}
    numZoom.reset();numZoom.commit();return[num.done.size,p.r.length,Math.round(small)]},
  blk(from,to){const m=blk.m,st=$('#blkStage');let small=99;
    for(let i=from;i<Math.min(to,m.v.length);i++){const v=m.v[i],before=blk.done.size,go=()=>{const o=blkView(),[X,Y]=spin(v.x+.5-m.w/2,v.y+.5-m.d/2,blk.q),x=o.ox+(X-Y)*o.a,y=o.oy+(X+Y)*o.a/2-(v.z+1)*BH*o.a;
        small=Math.min(small,o.a);o.a<22?blkZoom.show(x,y,22/o.a):(blkZoom.reset(),blkZoom.commit());const z=blkZoom.v,sx=x*z.k+z.x,sy=y*z.k+z.y;if(sx<0||sy<0||sx>o.w||sy>o.h)T.fail('block off screen '+m.n);T.press(st,$('#blkCv'),sx,sy)};
      if(v.z!==blk.z)T.fail('layer order');T.pick('#blkSw',v.n%m.k.length+1);if(v.n!==blk.sel){go();if(blk.done.size!==before)T.fail('wrong block accepted')}
      T.pick('#blkSw',v.n);go();if(!blk.done.has(v.id)||blk.done.size!==before+1)T.fail('cannot place '+m.n+' '+i);if(i%97===0)$('#blkTurn').click()}
    return[blk.done.size,m.v.length,Math.round(small)]},
  async jig(from,to){const j=jig.j,tray=$('#jigTray'),up=innerHeight>innerWidth,wait=t=>new Promise(r=>setTimeout(r,t)),fire=(e,t,x,y)=>e.dispatchEvent(new PointerEvent(t,{clientX:x,clientY:y,pointerId:1,bubbles:true})),mid=e=>{const r=e.getBoundingClientRect();return[r.left+r.width/2,r.top+r.height/2]};
    const move=async(k,x,y)=>{const c=[...tray.children].find(e=>+e.dataset.k===k);c.scrollIntoView();const[a,b]=mid(c),hit=document.elementFromPoint(a,b);if(hit?.closest('.jcell')!==c)T.fail('piece cannot be touched '+j.n+' '+k);if(c.clientWidth<78)T.fail('tray too small');
      fire(c,'pointerdown',a,b);fire(tray,'pointermove',up?a:a-12,up?b-12:b);if(drag?.mode!=='piece')T.fail('piece not lifted');fire(tray,'pointermove',x,y);fire(tray,'pointerup',x,y);await wait(205)};
    const o=$('#jigBoard').getBoundingClientRect(),left=()=>j.p.map((_,k)=>k).filter(k=>!jig.done.has(k));
    if(!from){const c=tray.children[0],[a,b]=mid(c),n=jig.done.size;fire(c,'pointerdown',a,b);for(let i=1;i<5;i++)fire(tray,'pointermove',up?a-i*12:a,up?b:b-i*12);if(drag.mode!=='scroll'||!(up?tray.scrollLeft:tray.scrollTop)&&(up?tray.scrollWidth>tray.clientWidth+50:tray.scrollHeight>tray.clientHeight+50))T.fail('tray does not scroll');fire(tray,'pointerup',a,b);if(jig.done.size!==n)T.fail('scrolling placed a piece')}
    while(left().length&&jig.done.size<to){const k=left()[0],p=jig.pics[k],n=jig.done.size;
      if(n%9===0){await move(k,o.left+4,o.top+4);if(jig.done.size!==n)T.fail('accepted in the wrong place');if(getComputedStyle($('#jigFloat')).display!=='none')T.fail('piece left floating')}
      const r=10*Math.random(),q=6.28*Math.random();await move(k,o.left+p.x+r*Math.cos(q),o.top+p.y+r*Math.sin(q));if(jig.done.size!==n+1||[...tray.children].length!==j.p.length-n-1)T.fail('piece not placed '+j.n+' '+k)}
    const s=JSON.parse(localStorage.getItem(jig.key));if(s.length!==jig.done.size)T.fail('not saved');return[jig.done.size,j.p.length]},
  // washes with taps on the toy, and lets the hint turn the muddiest side to the front; the drawing is left out to save time
  wash(max){const s=$('#washStage'),w=s.clientWidth,h=s.clientHeight,draw=gl.r.render,at=(t,x,y)=>washCv.dispatchEvent(new PointerEvent(t,{pointerId:1,clientX:x+s.getBoundingClientRect().left,clientY:y+s.getBoundingClientRect().top,bubbles:true})),
      settle=()=>{for(let i=0;(wash.to||wash.done)&&i<200;i++)washLoop(washLast+40)},turn=k=>{const b=$(`[data-turn="${k}"]`),y=wash.yaw,t=wash.tilt;b.click();settle();return[Math.sign(Math.round((wash.yaw-y)*9)),Math.sign(Math.round((wash.tilt-t)*9))]+''};
    gl.r.render=()=>{};const raf=requestAnimationFrame;cancelAnimationFrame(washRaf);window.requestAnimationFrame=()=>1;   // the test moves the clock itself
    for(const[k,v]of[['1,0','1,0'],['-1,0','-1,0'],['0,1','0,1'],['0,-1','0,-1']])if(turn(k)!==v)T.fail('arrow '+k+' turns the wrong way');
    let left=wash.t.left,yaw=wash.yaw;at('pointerdown',5,h*.75);at('pointermove',60,h*.75);at('pointerup',60,h*.75);if(wash.yaw<=yaw||wash.t.left!==left)T.fail('a finger beside the toy must only turn it');
    let sides=0;while(!wash.won&&sides<max){$('#washHint').click();settle();sides++;const u=Math.min(w,h)/28;for(let x=u;x<w&&!wash.won&&!wash.done;x+=u)for(let y=u;y<h&&!wash.won&&!wash.done;y+=u)if(pick(x,y,.05)){at('pointerdown',x,y);at('pointerup',x,y)}}
    settle();gl.r.render=draw;window.requestAnimationFrame=raf;washRaf=0;washLast=performance.now();wakeWash();return[wash.won,wash.steps.length,sides,Math.round(washed(wash.t)*100)]},
  // drives like a small child: the finger always points straight at the nearest fire, whatever is in between. Puts out n fires, returns the seconds it took
  rescue(n){const{city,town}=Rescue.state,{stepCity,nearest,gap,onScreen,touching,TILT,REACH,BODY,FIRES}=Rescue,cityCv=$('#rescueCv'),cityStage=$('#rescueStage'),at=(t,x,y)=>{const r=cityCv.getBoundingClientRect();cityCv.dispatchEvent(new PointerEvent(t,{pointerId:1,clientX:x+r.left,clientY:y+r.top,bubbles:true}))},w=cityStage.clientWidth,h=cityStage.clientHeight,goal=city.saved+n;
    let t=0,most=0,none=0,down=false,x=city.x,z=city.z;const step=()=>{stepCity(.04);t+=.04;const k=city.fires.length;most=Math.max(most,k);none=k?0:none+.04;if(none>3)T.fail('no fire for too long');if(k>FIRES||new Set(city.fires.map(f=>f.b)).size!==k)T.fail('too many fires');town.cam.position.set(city.x,Math.sin(TILT)*town.far,city.z+Math.cos(TILT)*town.far);town.cam.updateMatrixWorld()};
    for(let i=0;i<600;i++)step();if(city.x!==x||city.z!==z)T.fail('the truck drives without a finger');if(most!==FIRES||city.fires.length!==FIRES)T.fail('fires do not keep coming');
    while(city.saved<goal&&t<n*90){const f=nearest(),near=!f||gap(f.b,city.x,city.z)<REACH-.5;if(near){if(down)at('pointerup',0,0);down=false}
      else{const[a,b]=onScreen(city.x,.8,city.z),d=Math.hypot(f.b.x-city.x,f.b.z-city.z),[u,v]=onScreen(city.x+(f.b.x-city.x)/d*7,.8,city.z+(f.b.z-city.z)/d*7);if(!down)at('pointerdown',a,b);down=true;at('pointermove',Math.max(5,Math.min(w-5,u)),Math.max(5,Math.min(h-5,v)))}
      step();const q=touching(city.x,city.z);if(q&&q[2]<BODY-.01||Math.abs(city.x)>city.half[0]||Math.abs(city.z)>city.half[1])T.fail('the truck left the road')}
    if(down)at('pointerup',0,0);if(city.saved<goal)T.fail('cannot reach a fire at '+[city.x,city.z]);return Math.round(t-24)}
}"""
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=os.environ.get('CHROME') or None); errs = []
    for size, (w, h) in SIZES.items():
        pg = b.new_page(viewport={'width': w, 'height': h}); pg.set_default_timeout(8000); pg.on('pageerror', lambda e: errs.append(e.stack or str(e)))
        pg.goto(f'http://127.0.0.1:{srv.server_port}/index.html'); pg.evaluate(f'void eval({DRIVER!r})')
        shot = lambda n: OUT and pg.screenshot(path=str(OUT / f'{size}-{n}.png'))
        fits = lambda sel: pg.evaluate("s=>[...document.querySelectorAll(s)].every(e=>{const r=e.getBoundingClientRect();return r.width>=43&&r.left>=-1&&r.top>=-1&&r.right<=innerWidth+1&&r.bottom<=innerHeight+1})", sel)
        assert fits('#who .big'), size; shot('who'); pg.locator('#kids .big').nth(0).click(); assert fits('#home .big, #me'), size; shot('home')
        for mode, run in (('numbers', 'num'), ('blocks', 'blk')):
            pg.click(f'[data-go={mode}]'); pg.wait_for_timeout(700); shot(mode + '-pick')
            counts = pg.evaluate('NUMS.map(p=>p.r.length)' if run == 'num' else 'MODELS.map(m=>m.v.length)'); assert counts == sorted(counts), 'not in order of difficulty'
            for k, n in enumerate(counts):
                pg.locator('#pickGrid .card').nth(k).click()
                assert fits('.screen:not([hidden]) .side .btn'), ('buttons too small or off screen', size, mode, k)
                colors = pg.evaluate('num.p.c.length' if run == 'num' else 'blk.m.k.length'); used = pg.evaluate('[...new Set(num.p.r.map(r=>r[0]))].length' if run == 'num' else '[...new Set(blk.m.v.map(v=>v.n))].length'); assert colors == used, ('unused number', mode, k)
                pg.evaluate(f'T.{run}(0,{n * 6 // 10})'); shot(f'{mode}-{k}-half')
                if k == 0: pg.evaluate('goBack()'); pg.locator('#pickGrid .card').nth(k).click(); assert pg.evaluate(run + '.done.size') == n * 6 // 10, 'progress lost'
                res = pg.evaluate(f'T.{run}({n * 6 // 10},{n})'); assert res[0] == res[1] == n, res
                pg.wait_for_timeout(120); shot(f'{mode}-{k}-done'); assert pg.locator('.again:visible').count() == 1; pg.evaluate('goBack()')
            pg.wait_for_timeout(300); assert pg.locator('.got').count() == len(counts); pg.click('#picker [data-go=home]')
        pg.click('[data-go=puzzles]'); pg.wait_for_timeout(600); shot('puzzles-pick'); counts = pg.evaluate('JIGSAWS.map(j=>j.p.length)'); assert counts == sorted(counts) and counts[0] == 10 and counts[-1] == 50
        for k, n in enumerate(counts):
            pg.locator('#pickGrid .card').nth(k).click(); pg.evaluate(f'T.jig(0,{n // 2})'); shot(f'puzzles-{k}-half')
            if k == 0: # the picture underneath can be switched off, and that is remembered
                ink = "(()=>{const c=$('#jigCv');return c.toDataURL().length})()"; a = pg.evaluate(ink); pg.click('#jigGuide'); assert pg.evaluate(ink) < a; shot('puzzles-no-guide'); pg.evaluate('goBack()'); pg.locator('#pickGrid .card').nth(0).click(); assert pg.evaluate('jig.done.size') == n // 2 and pg.locator('#jigGuide').get_attribute('aria-pressed') == 'false'; pg.click('#jigGuide'); pg.click('#jigHint')
            res = pg.evaluate(f'T.jig({n // 2},{n})'); assert res == [n, n], res; pg.wait_for_timeout(150); shot(f'puzzles-{k}-done'); assert pg.locator('#jigAgain').is_visible(); pg.evaluate('goBack()')
        assert pg.locator('.got').count() == 10; pg.click('#picker [data-go=home]')
        pg.click('[data-go=toys]'); pg.wait_for_timeout(2500); shot('toys-pick'); toys = pg.evaluate('TOYS.length')
        for k in range(toys):
            pg.locator('#pickGrid .card').nth(k).click(); assert fits('#wash .btn:not(#washEnd .btn)'), ('wash buttons', size)
            if k == 0: # a half washed toy stays half washed, also after the app was closed
                pg.evaluate('T.wash(1)'); left = pg.evaluate('wash.t.left'); pg.wait_for_function('!washRaf', timeout=60000); shot('toys-0-half'); assert left < pg.evaluate('wash.t.all'); again = pg.evaluate('(()=>{delete toys[0];openWash(0);return wash.t.left})()'); assert abs(again - left) < 1e-3, 'wash progress lost'
                pg.evaluate('T.wash(5)'); step = pg.evaluate('wash.t.step'); assert step > 0; pg.evaluate('(()=>{delete toys[0];openWash(0)})()'); assert pg.evaluate('wash.t.step') == step, 'washing step lost'
            res = pg.evaluate('T.wash(40)'); assert res[0] and res[1] == 4, ('toy cannot be washed clean', k, res); pg.wait_for_function('!washRaf', timeout=60000); shot(f'toys-{k}-done'); assert fits('#washEnd .btn'); pg.evaluate('goBack()')
        assert pg.locator('.got').count() == toys; pg.locator('#pickGrid .card').nth(0).click(); assert not pg.evaluate('wash.won') and pg.evaluate('wash.t.left>0'), 'a finished toy can be washed again'; pg.evaluate('goBack()'); pg.click('#picker [data-go=home]')
        # the firetruck: fires keep coming, three at most, all can be reached, and the count is kept
        pg.click('[data-go=rescue]'); pg.wait_for_timeout(500); assert fits('#rescue .btn, #rescueFires'); shot('rescue')
        print(size, '60 fires in', pg.evaluate('T.rescue(60)'), 's'); pg.wait_for_timeout(500); shot('rescue-party'); pg.evaluate('goBack()'); pg.locator('#home').wait_for()
        pg.click('[data-go=rescue]'); assert pg.locator('#rescueFires span').inner_text() == '60', 'the count is lost'; pg.click('#rescue [data-go=home]')
        # picking a color shows nothing; the hint puts dots on its areas until another color is picked
        pg.click('[data-go=numbers]'); pg.locator('#pickGrid .card').nth(9).click(); dots = lambda: pg.locator('#numSvg [data-i][fill="url(#dots)"]').count()
        pg.evaluate('num.done.clear();drawNum()'); pg.click('#numSw [data-n="2"]'); assert dots() == 0; pg.click('#numHint'); assert dots() == pg.evaluate('num.p.r.filter(r=>r[0]===2).length'); shot('hint')
        assert pg.evaluate("(()=>{const r=$('#numSvg [data-i]').parentNode.getBoundingClientRect();return[...document.querySelectorAll('#numStage [data-zoom]')].every(b=>{const q=b.getBoundingClientRect();return q.right<=r.left||q.top>=r.bottom})})()"), 'zoom buttons cover the picture'
        pg.click('#numSw [data-n="3"]'); assert dots() == 0; pg.click('#numHint'); assert dots() > 0; pg.click('#numHint'); assert dots() == 0; pg.click('#nums [data-go=home]')
        # the pictures with little sums: every sum gives the number of its color, three have only +, two mix + and −
        sums = pg.evaluate("NUMS.filter(p=>p.r[0][2][3]).map(p=>[p.c.length,p.r.map(r=>[r[0],r[2][3]])])"); assert len(sums) == 5 and all(c <= 10 for c, _ in sums)
        for _, r in sums: assert all(eval(t.replace('\u2212', '-')) == n for n, t in r), r
        assert [any('\u2212' in t for _, t in r) for _, r in sums] == [False] * 3 + [True] * 2 and all(any('+' in t for _, t in r) for _, r in sums)
        # two fingers zoom in, one finger moves, neither colors anything
        pg.click('[data-go=numbers]'); pg.locator('#pickGrid .card').nth(9).click()
        k = pg.evaluate("(()=>{num.done.clear();num.sel=1;drawNum();const e=$('#numSvg'),r=e.getBoundingClientRect(),f=(t,id,x,y)=>e.dispatchEvent(new PointerEvent(t,{pointerId:id,clientX:r.left+r.width*x,clientY:r.top+r.height*y,bubbles:true}));f('pointerdown',1,.4,.5);f('pointerdown',2,.6,.5);f('pointermove',1,.2,.5);f('pointermove',2,.8,.5);f('pointerup',1,.2,.5);f('pointerup',2,.8,.5);const z=numZoom.v.k,x=numZoom.v.x;f('pointerdown',1,.5,.5);f('pointermove',1,.4,.5);f('pointerup',1,.4,.5);return[z,numZoom.v.x<x,num.done.size]})()")
        assert k[0] > 2.5 and k[1] and k[2] == 0, k; pg.click('#nums [data-go=home]')
        pg.click('[data-go=town]'); pg.wait_for_timeout(600); assert fits('#town .btn:not([hidden], #townTray .btn)'); play_town(pg, shot)
        # the bakery: every level can be won by drawing the belts that the light bulb asks for, with real drags; time is moved by hand
        pg.click('[data-go=bakes]'); assert pg.locator('#pickGrid .card').count() == 12; shot('bakes-pick')
        run = lambda s: pg.evaluate(f'(()=>{{for(let i=0;i<{s * 20};i++)bakeStep(.05);drawBake()}})()')
        def drag(a, b, bend=0):
            o = pg.locator('#bakeCv').bounding_box(); pg.mouse.move(o['x'] + a[0], o['y'] + a[1]); pg.mouse.down()
            for q in (.3, .6, 1): pg.mouse.move(o['x'] + a[0] + (b[0] - a[0]) * q, o['y'] + a[1] + (b[1] - a[1]) * q + bend * (q < 1), steps=3)
            pg.mouse.up()
        belts = lambda: pg.evaluate('bake.belts.length'); node = lambda i: pg.evaluate(f'[bake.nodes[{i}].x,bake.nodes[{i}].y]')
        for k in range(12):
            pg.locator('#pickGrid .card').nth(k).click(); pg.locator('#bakery').wait_for(); pg.evaluate('cancelAnimationFrame(bakeRaf)'); assert fits('#bakery .jbar .btn')
            assert pg.evaluate("(()=>{const{nodes:n,s,w,h}=bake;return n.every((a,i)=>a.x>s*.5&&a.x<w-s*.5&&a.y>s*.5&&a.y<h-s*.5&&n.every((b,j)=>i===j||Math.hypot(a.x-b.x,a.y-b.y)>s*1.15))})()"), ('things too close or off screen', size, k)
            if k == 3: # wheat in the pie maker, which wants flour: a yuck face, then the belt goes away; a tap takes a belt away; letting go nowhere leaves nothing
                drag(node(1), node(3)); assert belts() == 1; run(4); shot('bake-yuck'); run(9); assert belts() == 0 and pg.evaluate('!bake.nodes[3].have.wheat'), 'a wrong belt stays'
                drag(node(0), node(3)); x, y = pg.evaluate('bake.belts[0].pts[Math.floor(bake.belts[0].pts.length/2)]'); o = pg.locator('#bakeCv').bounding_box(); pg.mouse.click(o['x'] + x, o['y'] + y); assert belts() == 0, 'a tap does not take the belt away'
                a = node(0); drag(a, pg.evaluate('[bake.w*(bake.up?.45:.2),bake.h*(bake.up?.24:.45)]')); assert belts() == 0
            if k == 4: # the cow gives what the other one likes: milk to the mixer, butter to the cat, and a missing belt stops nothing
                drag(node(1), node(2)); drag(node(1), node(4)); assert pg.evaluate('bake.belts.map(b=>b.t).join()') == 'milk,butter'; run(20); assert pg.evaluate('bake.nodes[4].got') == 3; pg.evaluate('bake.belts=[]')
            for n in range(16):
                f = pg.evaluate('(()=>{const f=nextBelt();return f&&f.map(n=>[n.x,n.y])})()')
                if not f: break
                drag(*(f[::-1] if n == 1 else f), 14); assert belts() == n + 1, ('belt not made', size, k, n)
            run(6 + 4 * n); shot(f'bake-{k}'); run(60); assert pg.evaluate('!!bake.won&&baked(BAKES[bake.i])'), ('level cannot be won', size, k)
            pg.evaluate('bakeLoop(performance.now())'); assert fits('#bakeEnd .btn'); pg.evaluate('goBack()')
        assert pg.locator('.got').count() == 12; pg.click('#picker [data-go=home]')
        pg.click('[data-go=piano]'); assert pg.locator('.wk').count() == 15 and pg.locator('.bk').count() == 10
        r = pg.locator('.wk').nth(0).bounding_box(); y = r['y'] + r['height'] * .9
        pg.mouse.move(r['x'] + 5, y); pg.mouse.down(); assert pg.locator('.down').count() == 1
        pg.mouse.move(r['x'] + r['width'] * 1.5, y); assert pg.locator('.down').get_attribute('data-m') == '62'; pg.mouse.up(); assert pg.locator('.down').count() == 0
        pg.click('#piano [data-go=home]'); pg.click('[data-go=art]'); pg.wait_for_timeout(600); assert pg.locator('#galGrid .card').count() == 50 + toys, 'finished puzzles missing from My Art'; shot('gallery')
        # drawings: undo after a save is kept, saves at the same time make one picture, a colored page opens again with its lines apart
        art = lambda: pg.evaluate('dbAll().then(a=>a.length)'); home = '#panel [data-go=home]'; pg.click('#gallery [data-go=home]')
        def stroke(y): r = pg.locator('#wrap').bounding_box(); pg.mouse.move(r['x'] + r['width'] * .3, r['y'] + r['height'] * y); pg.mouse.down(); pg.mouse.move(r['x'] + r['width'] * .6, r['y'] + r['height'] * y, steps=4); pg.mouse.up()
        look = "[...pc.getImageData(0,0,PW,PH).data].reduce((n,v,i)=>n+(i%4===3&&v>0),0)"
        pg.click('[data-go=color]'); pg.locator('#pickGrid .card').nth(5).click(); pg.locator('#editor').wait_for(); stroke(.3); one = pg.evaluate(look); stroke(.6)
        pg.evaluate('Promise.all([saveNow(),saveNow()]).then(()=>0)'); assert art() == 51 + toys, 'saved twice'
        pg.click('#undo'); pg.click(home); pg.locator('#home').wait_for(); pg.click('[data-go=art]'); pg.locator('#galGrid .card').nth(0).click(); assert fits('#viewer header .btn'); shot('viewer'); pg.click('#editArt'); pg.locator('#editor').wait_for()
        assert pg.evaluate(look) == one and pg.evaluate("artPage==='Cat'&&!!lineAlpha"), 'undo or page lost'
        stroke(.8); pg.click(home); pg.locator('#home').wait_for(); assert art() == 51 + toys, 'reopened picture was stored as a new one'
        # drawing on a finished puzzle leaves the puzzle's picture alone
        pg.click('[data-go=art]'); pg.locator('#galGrid .card').nth(1).click(); pg.click('#editArt'); pg.locator('#editor').wait_for(); stroke(.5); pg.click(home); pg.locator('#home').wait_for(); assert art() == 52 + toys
        # a second player starts with nothing, and the first one keeps everything, also after a restart
        pg.click('#me'); pg.click('#grown'); assert pg.locator('#kids .big').count() == 1, 'a short tap opened the grown-up part'
        r = pg.locator('#grown').bounding_box(); pg.mouse.move(r['x'] + 20, r['y'] + 20); pg.mouse.down(); pg.wait_for_timeout(1700); pg.mouse.up()
        pg.locator('#kids .big').nth(1).click(); pg.fill('#kidName', '<b>Zoé'); pg.locator('#faces .btn').nth(3).click(); pg.click('#kidEasy'); assert fits('#kid header > *'); shot('kid'); pg.click('#kidOk'); assert fits('#who .big'); shot('who-two')
        pg.reload(); assert pg.locator('#kids b').all_inner_texts() == ['Player 1', '<b>Zoé']; pg.locator('#kids .big').nth(1).click(); pg.click('[data-go=art]'); pg.locator('#empty').wait_for(); pg.click('#gallery [data-go=home]')
        pg.click('[data-go=puzzles]'); assert pg.locator('.got').count() == 0; pg.click('#picker [data-go=home]'); pg.click('[data-go=toys]'); assert pg.locator('.got').count() == 0; pg.locator('#pickGrid .card').nth(1).click(); assert pg.evaluate('wash.t.left===wash.t.all'), 'washed by another player'; pg.evaluate(f'void eval({DRIVER!r})'); assert pg.evaluate('T.wash(9)')[:2] == [True, 1], 'the short game is water only'; pg.evaluate('goBack()'); pg.click('#picker [data-go=home]'); pg.click('[data-go=draw]'); stroke(.5); pg.click(home); pg.locator('#home').wait_for(); pg.click('[data-go=art]'); pg.locator('#galGrid .card').nth(0).wait_for(); assert pg.locator('#galGrid .card').count() == 2, 'the washed toy and the drawing'; pg.click('#gallery [data-go=home]')
        pg.click('#me'); pg.locator('#kids .big').nth(0).click(); pg.click('[data-go=art]'); pg.locator('#galGrid .card').nth(0).wait_for(); assert pg.locator('#galGrid .card').count() == 52 + toys; pg.click('#gallery [data-go=home]'); pg.click('[data-go=puzzles]'); assert pg.locator('.got').count() == 10
        pg.evaluate("store.set('kids',Array.from({length:8},(_,i)=>({id:i+1,face:FACES[i],name:'Player number'})));openWho()"); assert fits('#who .big, #grown') and pg.locator('#kids .big').count() == 8; shot('who-eight')
        pg.locator('#kids .big').nth(0).click(); play_space(pg, shot); play_bubbles(pg, shot); play_aqua(pg, shot); play_marbles(pg, shot); play_write(pg, shot, False); play_draw(pg, shot)
        pg.close(); print(size, 'ok', flush=True)
    assert not errs, errs[:3]
