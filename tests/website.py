"""Opens the website, plays with the network cut, then publishes an update with a new file. Run: python3 tests/website.py"""
import functools, http.server, importlib.util, pathlib, shutil, tempfile, threading
from playwright.sync_api import sync_playwright
ROOT = pathlib.Path(__file__).parent.parent
spec = importlib.util.spec_from_file_location('site_builder', ROOT / 'tools/website.py'); tool = importlib.util.module_from_spec(spec); spec.loader.exec_module(tool)
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
def serve(folder, port=0):
    s = http.server.ThreadingHTTPServer(('127.0.0.1', port), functools.partial(Quiet, directory=folder)); threading.Thread(target=s.serve_forever, daemon=True).start(); return s
CACHED = "(async()=>{const k=(await caches.keys()).filter(k=>k.startsWith('playpen-'));const c=await caches.open(k[0]);return[k,(await c.keys()).length]})()"
PLAY = "typeof THREE==='object'&&typeof Rescue==='object'&&PAGES.length>0"
with tempfile.TemporaryDirectory() as t, sync_playwright() as p:
    t = pathlib.Path(t); site = t / 'www/PlayPen'; site.parent.mkdir()   # in a subfolder, as on GitHub Pages
    files = tool.build(site); srv = serve(site.parent); url = f'http://127.0.0.1:{srv.server_port}/PlayPen/'
    b = p.chromium.launch(); cx = b.new_context(viewport={'width': 844, 'height': 390}, has_touch=True); pg = cx.new_page()
    errs = []; pg.on('pageerror', lambda e: errs.append(str(e))); outside = []; pg.on('request', lambda r: outside.append(r.url) if r.url.startswith('http') and not r.url.startswith(url) else None)
    def cached(n, old=None):
        """Waits until exactly one version is kept, complete and in use."""
        for _ in range(100):
            k, l = pg.evaluate(CACHED)
            if len(k) == 1 and k[0] != old and l == n and pg.evaluate('!!navigator.serviceWorker.controller'): return k[0]
            pg.wait_for_timeout(100)
        raise AssertionError(('not kept for offline play', k, l, n))
    pg.goto(url); first = cached(len(files)); pg.evaluate("localStorage.setItem('keep','1')")
    man = cx.new_cdp_session(pg).send('Page.getAppManifest'); assert man['data'] and not man['errors'], man
    print('installable problems:', cx.new_cdp_session(pg).send('Page.getInstallabilityErrors')['installabilityErrors'])

    port = srv.server_port; srv.shutdown(); srv.server_close()
    pg.goto(url); assert pg.evaluate(PLAY), 'offline'; pg.goto(url + 'index.html?x=1'); assert pg.evaluate(PLAY), 'offline, other address'
    pg.locator('#who .big').first.click(); pg.click('[data-go=draw]'); pg.locator('#editor').wait_for()
    r = pg.locator('#wrap').bounding_box(); x, y = r['x'] + 50, r['y'] + 50; pg.mouse.move(x, y); pg.mouse.down(); pg.mouse.move(x + 200, y + 90, steps=5); pg.mouse.up()
    pg.click('#panel [data-go=home]'); pg.locator('#home').wait_for(); arts = pg.evaluate('dbAll().then(a=>a.length)'); assert arts == 1

    assets = t / 'assets'; shutil.copytree(ROOT / 'app/src/main/assets', assets); (assets / 'newgame.js').write_text('window.NEWGAME=1')
    page = assets / 'index.html'; page.write_text(page.read_text('utf-8').replace('<script src="toys.js"', '<script src="newgame.js" defer></script><script src="toys.js"'), 'utf-8')
    shutil.rmtree(site); tool.build(site, assets); srv = serve(site.parent, port)
    pg.goto(url); cached(len(files) + 1, first)
    srv.shutdown(); srv.server_close(); pg.goto(url)
    assert pg.evaluate('window.NEWGAME') == 1 and pg.evaluate(PLAY), 'the update did not arrive'
    assert pg.evaluate("localStorage.getItem('keep')") == '1' and pg.evaluate('dbAll().then(a=>a.length)') == arts, 'the update lost saved things'
    assert not errs and not outside, (errs, outside); b.close(); print('ok', len(files), 'files')
