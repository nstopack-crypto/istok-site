"""Build the T123 parts for the public apartment pickers, using Python 3."""
import base64
import gzip
import json
from pathlib import Path

root = Path(__file__).resolve().parent
for name in ('istok','diez'):
    project = root / name
    def read(path):
        return (project / path).read_text(encoding='utf-8')
    page = (read('picker.html').replace('__STYLE__', read('picker.css'))
            .replace('__APP__', read('media.js') + read('picker.js')))
    body = dict(html=page, form=read('booking.js'), font=read('fonts.css'), css=read('booking.css'))
    raw = json.dumps(body, ensure_ascii=False, separators=(',', ':')).encode('utf-8')
    data = base64.b64encode(gzip.compress(raw, compresslevel=9, mtime=0)).decode('ascii')
    chunks = [data[:43000]] + [data[i:i+46700] for i in range(43000,len(data),46700)]
    blocks = [f'<script type="application/octet-stream" id="rsc-{i}">{chunk}</script>'
              for i,chunk in enumerate(chunks)]
    blocks[0] = read('host.html').replace('__COUNT__', str(len(blocks))) + '\n' + blocks[0]
    out = root / 'build' / name
    out.mkdir(exist_ok=True, parents=True)
    for i, part in enumerate(blocks):
        if len(part.encode('utf-8')) >= 49000:
            raise ValueError(f'{name} part {i} is too large for a single block')
        (out / f'{i}.html').write_text(part, encoding='utf-8')
    print(name, len(blocks), 'blocks')
