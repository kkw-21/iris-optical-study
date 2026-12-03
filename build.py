"""Assemble the standalone offline page from the compiled scene and editable UI."""
from pathlib import Path
root=Path(__file__).resolve().parent
page=(root/'template.html').read_text()
for marker,name in [('/*STYLE*/','style.css'),('/*RENDERER*/','renderer.js'),('/*DATA*/','measurements.js'),('/*APP*/','app.js')]:
    page=page.replace(marker,(root/name).read_text().replace('</script','<\\/script'))
notices = '\n\n'.join((root / name).read_text() for name in ['LICENSE', 'THREE-LICENSE.txt'])
page = page.replace('</head>', '<!--\n' + notices + '\n-->\n</head>', 1)
(root/'iris.html').write_text(page)
