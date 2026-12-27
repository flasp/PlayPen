"""Builds the website from the app's own files plus web/. Run: python3 tools/website.py <new folder>
New game files need nothing here: everything in assets is copied and kept for offline play."""
import hashlib, json, pathlib, shutil, sys
ROOT = pathlib.Path(__file__).parent.parent

def build(out, assets=ROOT / 'app/src/main/assets'):
    out = pathlib.Path(out)
    shutil.copytree(assets, out)
    shutil.copytree(ROOT / 'web', out, dirs_exist_ok=True)
    head, page = out / 'head.html', out / 'index.html'
    html = page.read_text('utf-8')
    assert html.count('</head>') == 1, 'index.html needs exactly one </head>'
    page.write_text(html.replace('</head>', head.read_text('utf-8') + '</head>'), 'utf-8')
    head.unlink()
    files = sorted(f.relative_to(out).as_posix() for f in out.rglob('*') if f.is_file())
    version = hashlib.sha256(b''.join(f.encode() + (out / f).read_bytes() for f in files)).hexdigest()[:12]
    files.remove('sw.js')
    sw = out / 'sw.js'
    sw.write_text(sw.read_text('utf-8').replace('__VERSION__', version).replace('__FILES__', json.dumps(files)), 'utf-8')
    return files

if __name__ == '__main__':
    print(*build(sys.argv[1]), sep='\n')
