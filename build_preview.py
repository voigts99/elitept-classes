"""Makes preview/elite-pt-preview.html: one file with the photos built in, so it opens anywhere (phone, email, Files app)."""
import base64, re, pathlib
root = pathlib.Path(__file__).parent
html = (root / 'index.html').read_text()
def inline(m):
    f = root / m.group(1)
    mime = 'image/png' if f.suffix == '.png' else 'image/jpeg'
    return 'src="data:%s;base64,%s"' % (mime, base64.b64encode(f.read_bytes()).decode())
html = re.sub(r'src="(img/[^"]+)"', inline, html)
(root / 'preview').mkdir(exist_ok=True)
(root / 'preview' / 'elite-pt-preview.html').write_text(html)
print('wrote preview/elite-pt-preview.html', len(html) // 1024, 'KB')
