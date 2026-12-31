#!/usr/bin/env python3
"""Builds the app from src/ into one page.

    python3 build.py            build a draft into dist/site. Changes nothing live
    python3 build.py --publish  build, then copy the page to the top of the repo, which is what GitHub Pages serves
    python3 build.py --check    build, then say whether the published page matches src/. Exits with 1 when it does not

It needs Python alone, and gives the same page on any computer. The page carries the code as it is written in src/,
without the lines that hold only a comment and the spaces at the start of each line: a phone has no use for them.
Nothing else is shrunk or rewritten.
"""
import base64
import os
import shutil
import sys

os.chdir(os.path.dirname(os.path.abspath(__file__)))
ARGS = set(sys.argv[1:])
unknown = ARGS - {'--publish', '--check'}
if unknown:
    sys.exit('build.py does not know ' + ' '.join(sorted(unknown)) + '. It takes --publish or --check')


def text(path):
    return open(path, encoding='utf-8').read()


def under(folder, ending):
    return [f'{folder}/{name}' for name in sorted(os.listdir(folder)) if name.endswith(ending)]


# The script: every stage folder in number order, and the files inside each in name order.
# Order only matters while the page opens: everything in stages 3 to 6 is a table or a function, and the lines that
# do something when the page opens are all in 7-shell, whose files are numbered. 9-start.js stays last.
stages = sorted(d for d in os.listdir('src') if d[:1] in '1234567' and os.path.isdir('src/' + d))
def for_the_page(path):
    lines = text(path).rstrip('\n').split('\n')
    # the spaces at the start of a line go too, except inside such a text. Everything else is as written
    kept, in_text = [], False                       # in_text: inside a `...` that runs over several lines, where // is not a comment
    for line in lines:
        if in_text or (line.strip() and not line.lstrip().startswith('//')):
            kept.append(line if in_text else line.lstrip())
            in_text ^= line.count('`') % 2 == 1
    return '\n'.join(kept)


script = '\n'.join(for_the_page(path) for stage in stages for path in under('src/' + stage, '.js'))
assert '</script' not in script, 'a file in src/ holds the text </script, which would end the page early'

head, board, sheets = (text(path) for path in under('src/page', '.html'))
base, main, table = (text(path) for path in under('src/styles', '.css'))

# The lettering travels inside the page, so it is the same on every phone, with or without a signal: tools/make_fonts.py
fonts = ''
for path in under('src/fonts', '.woff2'):
    weight = path.rsplit('-', 1)[1].split('.')[0]
    data = base64.b64encode(open(path, 'rb').read()).decode()
    fonts += f'@font-face{{font-family:"App Slab";font-weight:{weight};src:url(data:font/woff2;base64,{data}) format("woff2")}}\n'

page = f'''{head}<style>
{fonts}{base}</style></head><body data-n="2" data-k="2">
<style>
{main}</style>
{board}<style>
{table}</style>
{sheets}<script>
{{
{script}
}}
</script>
</body></html>
'''

os.makedirs('dist/site', exist_ok=True)
open('dist/site/index.html', 'w', encoding='utf-8', newline='').write(page)
print(f"built dist/site/index.html: {len(page.encode('utf-8')) // 1024} KB from {len(stages)} stages")

# What GitHub Pages serves from the top of the repo. sw.js, the install card and the icons are kept there by hand.
LIVE = ('index.html',)


def same(name):
    return os.path.exists(name) and open(name, 'rb').read() == open('dist/site/' + name, 'rb').read()


if '--publish' in ARGS:
    changed = [name for name in LIVE if not same(name)]
    for name in changed:
        shutil.copy('dist/site/' + name, name)
    print('published: ' + (', '.join(changed) if changed else 'nothing had changed'))
if '--check' in ARGS:
    stale = [name for name in LIVE if not same(name)]
    if stale:
        sys.exit('the published page does not match src/: ' + ', '.join(stale) + '. Run python3 build.py --publish')
    print('the published page matches src/')
