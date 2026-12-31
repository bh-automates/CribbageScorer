#!/usr/bin/env python3
"""Makes the two font files in src/fonts from Zilla Slab. Only needed to change the font: the files it makes are kept in the repo.

    pip install fonttools brotli
    python3 tools/make_fonts.py <folder with zilla-slab-latin-500-normal.woff2 and zilla-slab-latin-700-normal.woff2>

Zilla Slab hangs its 3, 4, 5, 7 and 9 below the line, where they ran into what is under them. It also has a level set of
numbers. This makes that set the ordinary one, and leaves out the letters the app has no use for.
"""
import os
import sys

from fontTools import subset
from fontTools.ttLib import TTFont

LETTERS = 'U+20-7E,U+B7,U+C0-FF,U+2013,U+2014,U+2018,U+2019,U+201C,U+201D,U+2022,U+2026'
OUT = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'src', 'fonts')

for weight in (500, 700):
    font = TTFont(os.path.join(sys.argv[1], f'zilla-slab-latin-{weight}-normal.woff2'))
    rules = font['GSUB'].table
    level = {}
    for feature in rules.FeatureList.FeatureRecord:
        if feature.FeatureTag == 'lnum':
            for index in feature.Feature.LookupListIndex:
                for part in rules.LookupList.Lookup[index].SubTable:
                    level.update(getattr(part, 'ExtSubTable', part).mapping)
    names = dict(font.getBestCmap())            # a copy: the tables below may share one list of letters
    for table in font['cmap'].tables:
        for digit in '0123456789':
            if ord(digit) in table.cmap:
                table.cmap[ord(digit)] = level[names[ord(digit)]]
    options = subset.Options(flavor='woff2', hinting=False, layout_features=['kern', 'liga', 'tnum'])
    cut = subset.Subsetter(options)
    cut.populate(unicodes=subset.parse_unicodes(LETTERS))
    cut.subset(font)
    path = os.path.join(OUT, f'slab-{weight}.woff2')
    font.flavor = 'woff2'
    font.save(path)
    print(path, os.path.getsize(path))
