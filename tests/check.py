"""Plays every puzzle to the end in a browser, with real taps. Run: python3 tests/check.py [folder for screenshots] [screen sizes]"""
import pathlib, sys, threading, functools, http.server
from playwright.sync_api import sync_playwright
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
    return[blk.done.size,m.v.length,Math.round(small)]}
}"""
with sync_playwright() as p:
    b = p.chromium.launch(); errs = []
    for size, (w, h) in SIZES.items():
        pg = b.new_page(viewport={'width': w, 'height': h}); pg.set_default_timeout(8000); pg.on('pageerror', lambda e: errs.append(e.stack or str(e)))
        pg.goto(f'http://127.0.0.1:{srv.server_port}/index.html'); pg.evaluate(f'void eval({DRIVER!r})')
        shot = lambda n: OUT and pg.screenshot(path=str(OUT / f'{size}-{n}.png'))
        fits = lambda sel: pg.evaluate("s=>[...document.querySelectorAll(s)].every(e=>{const r=e.getBoundingClientRect();return r.width>=43&&r.left>=-1&&r.top>=-1&&r.right<=innerWidth+1&&r.bottom<=innerHeight+1})", sel)
        assert fits('.big'), size; shot('home')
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
        # two fingers zoom in, one finger moves, neither colors anything
        pg.click('[data-go=numbers]'); pg.locator('#pickGrid .card').nth(9).click()
        k = pg.evaluate("(()=>{num.done.clear();num.sel=1;drawNum();const e=$('#numSvg'),r=e.getBoundingClientRect(),f=(t,id,x,y)=>e.dispatchEvent(new PointerEvent(t,{pointerId:id,clientX:r.left+r.width*x,clientY:r.top+r.height*y,bubbles:true}));f('pointerdown',1,.4,.5);f('pointerdown',2,.6,.5);f('pointermove',1,.2,.5);f('pointermove',2,.8,.5);f('pointerup',1,.2,.5);f('pointerup',2,.8,.5);const z=numZoom.v.k,x=numZoom.v.x;f('pointerdown',1,.5,.5);f('pointermove',1,.4,.5);f('pointerup',1,.4,.5);return[z,numZoom.v.x<x,num.done.size]})()")
        assert k[0] > 2.5 and k[1] and k[2] == 0, k; pg.click('#nums [data-go=home]')
        pg.click('[data-go=piano]'); assert pg.locator('.wk').count() == 15 and pg.locator('.bk').count() == 10
        r = pg.locator('.wk').nth(0).bounding_box(); y = r['y'] + r['height'] * .9
        pg.mouse.move(r['x'] + 5, y); pg.mouse.down(); assert pg.locator('.down').count() == 1
        pg.mouse.move(r['x'] + r['width'] * 1.5, y); assert pg.locator('.down').get_attribute('data-m') == '62'; pg.mouse.up(); assert pg.locator('.down').count() == 0
        pg.click('#piano [data-go=home]'); pg.click('[data-go=art]'); pg.wait_for_timeout(600); assert pg.locator('#galGrid .card').count() == 34, 'finished puzzles missing from My Art'; shot('gallery')
        pg.close(); print(size, 'ok', flush=True)
    assert not errs, errs[:3]
