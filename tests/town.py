"""Plays the toy town with real taps and drags; the clock is moved by the test. Used by check.py, which opens the town first."""
def play_town(pg, shot=lambda n: None):
    js = pg.evaluate
    js("()=>{window.__draw=Town.state.tg.r.render;Town.state.tg.r.render=()=>{};window.__raf=requestAnimationFrame;window.requestAnimationFrame=f=>{window.__next=f;return 1};window.__t=0}")
    run = lambda s: js("s=>{for(let i=0;i<s*20;i++)Town.step(.05,__t+=.05)}", s)
    at = lambda x, y: js("([x,y])=>{const r=$('#townStage').getBoundingClientRect(),p=Town.onScreen(...(([a,b])=>[a,0,b])(Town.spot(x,y)));return[r.left+p[0],r.top+p[1]]}", [x, y])
    items = lambda: js("Town.state.town.items.length")
    kind = lambda x, y: js("([x,y])=>Town.thingAt(x,y)?.k??null", [x, y])
    stars = lambda: js("Town.state.town.stars")
    def pick(k): pg.locator(f'#townTray [data-k={k}]').click()
    def tap(x, y): pg.mouse.click(*at(x, y)); run(.1)
    def drag(*tiles, end=None):
        pts = [at(*t) for t in tiles] + ([end] if end else []); pg.mouse.move(*pts[0]); pg.mouse.down()
        for q in pts[1:]: pg.mouse.move(*q, steps=6)
        pg.mouse.up()
    def mid(sel): r = pg.locator(sel).bounding_box(); return r['x'] + r['width'] / 2, r['y'] + r['height'] / 2
    for x in range(8):
        for y in range(6): hit = js("([x,y])=>{const e=document.elementFromPoint(x,y);return e.id||!!e.closest('.wish')}", at(x, y)); assert hit in ('townCv', True), ('tile cannot be touched', x, y, hit)

    # roads: one fast drag leaves no gaps, a tap takes a tile away, undo brings it back
    road = js("Town.state.town.items.find(i=>i.k==='road').y"); drag((3, road), (7, road)); assert all(kind(x, road) == 'road' for x in range(1, 8)), 'gap in the road'
    n = items(); tap(7, road); assert kind(7, road) is None and items() == n - 1; pg.click('#townUndo'); assert kind(7, road) == 'road'
    # a building without a road: the wish asks for one, and comes true once it is there
    pick('ice'); tap(5, road + 2); assert kind(5, road + 2) == 'ice'; run(2); assert pg.locator('.wish[data-k="ice+"]').count() == 1, 'no road asked for'; assert stars() == 0
    pick('road'); drag((5, road), (5, road + 1)); run(25); assert stars() == 1, 'wish did not come true'
    # wishes: every one of them can be granted, new animals and buildings keep coming
    spots = [(x, y) for y in (road - 1, road + 1) for x in range(1, 8)] + [(x, y) for y in (0, 4, 5) for x in range(8)]
    for turn in range(60):
        if js("Town.state.town.res.filter(r=>r.home).length===8&&new Set(Town.state.town.items.map(i=>i.k)).size===11"): break
        w = js("Town.state.town.res.filter(r=>r.wish&&!Town.granted(r)).map(r=>r.wish.k).reverse()")   # the newest animal first, it needs a house
        if w: before = items(); pick(w[0]); free = [s for s in spots if kind(*s) is None and js("([x,y])=>document.elementFromPoint(x,y).id==='townCv'", at(*s))]; tap(*free[0]); assert items() == before + 1, ('not placed', w[0], free[0], js('JSON.stringify([Town.state.town.sel,Town.state.town.items])'))
        if turn == 8: shot('town-wishes')
        run(12)
    s = js("(()=>{const{res,items}=Town.state.town;return[res.length,new Set(items.map(i=>i.k)).size,res.filter(r=>r.home).length]})()"); assert s == [8, 11, 8], (stars(), s); print('stars', stars(), 'turns', turn)
    assert pg.locator('#townTray .btn').count() == 11
    js("$('#townWishes').style.display='none'")   # a bubble may lie over a thing this test wants to touch
    # from the tray straight onto the island; move; not on top of another; into the bin; undo
    free = [s for s in spots if kind(*s) is None]; a, c = free[-1], free[-2]; n = items()
    pg.locator('#townTray [data-k=tree]').scroll_into_view_if_needed(); pg.mouse.move(*mid('#townTray [data-k=tree]')); pg.mouse.down(); pg.mouse.move(*at(*c), steps=5); pg.mouse.move(*at(*a), steps=5); pg.mouse.up(); assert kind(*a) == 'tree' and items() == n + 1, 'not dropped from the tray'
    drag(a, c); assert kind(*c) == 'tree' and kind(*a) is None, 'not moved'; drag(c, (5, road)); assert kind(*c) == 'tree', 'must go back when the place is taken'
    x, y = at(*c); pg.mouse.move(x, y); pg.mouse.down(); pg.mouse.move(x - 40, y - 40, steps=3); pg.mouse.move(*mid('#townBin'), steps=5); pg.mouse.up(); assert items() == n, 'not in the bin'
    pg.click('#townUndo'); assert kind(*c) == 'tree'
    # tapping a house changes its color; without its house an animal asks for a new one
    h = js("(()=>{const i=Town.state.town.items.find(i=>i.k==='house');return[i.x,i.y,i.c]})()"); tap(h[0], h[1]); assert js("([x,y])=>Town.thingAt(x,y).c", h[:2]) != h[2]
    x, y = at(h[0], h[1]); pg.mouse.move(x, y); pg.mouse.down(); pg.mouse.move(x + 40, y + 20, steps=3); pg.mouse.move(*mid('#townBin'), steps=5); pg.mouse.up(); run(1)
    assert js("Town.state.town.res.filter(r=>!r.home&&r.wish.k==='house').length") == 1; pg.click('#townUndo'); assert js("Town.state.town.res.every(r=>r.home)"), 'did not go back home'
    f = js("(()=>{const i=Town.state.town.items.find(i=>i.k==='fire');return[i.x,i.y]})()"); tap(*f); by_road = any(kind(f[0] + a, f[1] + b) == 'road' for a, b in ((0, 1), (1, 0), (0, -1), (-1, 0))); assert by_road == js("[...Town.state.tg.things.values()].some(g=>g.userData.car)"), 'the fire truck stays in'; run(20)
    keep = js("JSON.stringify(store.get('town'))"); js("()=>{window.requestAnimationFrame=__raf;__raf(__next);Town.state.tg.r.render=__draw;$('#townWishes').style.display='';goBack()}"); pg.locator('#home').wait_for(); pg.click('[data-go=town]')
    assert js("JSON.stringify(store.get('town').items)") in keep and js("Town.state.town.items.length") == n + 1, 'town lost'
    a = js('Town.state.doing.map(d=>d.at+d.wait).join()'); pg.wait_for_timeout(1500); assert js('Town.state.doing.map(d=>d.at+d.wait).join()') != a, 'the town stands still'; shot('town'); pg.click('#townPhoto'); pg.wait_for_function("$('#toast').textContent", timeout=15000, polling=100); assert 'Saved' in pg.inner_text('#toast')
    pg.evaluate("goBack()"); pg.locator('#home').wait_for()
