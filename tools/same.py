#!/usr/bin/env python3
"""Plays the same random games on an older version of the page and on this one, and compares the whole page after every tap.

    python3 tools/same.py                  against the last commit, 60 games of 150 taps
    python3 tools/same.py 119c121 200      against any commit, 200 games
    python3 tools/same.py HEAD 1 17        only game 17, to look at a difference again

Use it with `screens.py` when code is moved, renamed or rewritten and nothing should change. `screens.py` looks at
screens somebody listed. This finds the ones nobody thought of: Undo in the middle of a count, a hand that ends a
game, four players passing the phone. Both pages get the same shuffles, the same chances and the same clock, so any
difference comes from the code. It reports the taps that led to the first difference. A change that players should see
will show up as a difference too, so for those it proves nothing.
"""
import json
import os
import random
import re
import subprocess
import sys
from concurrent.futures import ProcessPoolExecutor

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from check import KEY, NAMES, ROOT  # noqa: E402
from playwright.sync_api import sync_playwright  # noqa: E402

TAPS = 150
SIZES = ((390, 844), (844, 390), (1280, 800), (768, 1024))
THEMES = re.findall(r'^  (\w+): \{$', open(os.path.join(ROOT, 'src', '3-tables', 'themes.js'), encoding='utf-8').read(), re.M)

# Runs before the app: chance and time come from here, so they are the same on both pages. tick(ms) lets time pass.
FAKES = """(()=>{const realFrame=requestAnimationFrame.bind(window),realWait=setTimeout.bind(window);let seed=%d;const next=()=>(seed=seed*48271%%2147483647)/2147483647;
Math.random=next;crypto.getRandomValues=a=>{for(let i=0;i<a.length;i++)a[i]=Math.floor(next()*4294967295);return a};
let now=1.8e12,id=1,queue=new Map();const add=(f,ms,every)=>{queue.set(++id,{at:now+Math.max(ms||0,1),f,every});return id};
Date.now=()=>now;performance.now=()=>now-1.8e12;
window.setTimeout=(f,ms)=>add(f,ms);window.setInterval=(f,ms)=>add(f,ms,ms);window.clearTimeout=window.clearInterval=window.cancelAnimationFrame=i=>queue.delete(i);
window.requestAnimationFrame=f=>add(()=>f(performance.now()),16);
window.tick=ms=>{const end=now+ms;for(;;){const due=[...queue].filter(([,q])=>q.at<=end).sort((a,b)=>a[1].at-b[1].at||a[0]-b[0])[0];if(!due)break;
 const [i,q]=due;now=Math.max(now,q.at);if(q.every)q.at+=q.every;else queue.delete(i);q.f()}now=end};
Element.prototype.animate=function(_,how){const a={};add(()=>a.onfinish?.(),how.duration||how);return a};
window.settle=()=>new Promise(r=>realFrame(()=>realFrame(()=>realWait(r,0))));   // the browser lays the page out and tells the app about new sizes

window.errors=[];addEventListener('error',e=>errors.push(e.message))})()"""

# Runs in the page: plays the taps, and writes down the page after each one. stopAt: give the whole page at that tap.
PLAY = """async([seed,taps,stopAt])=>{
let s=seed;const chance=()=>(s=s*16807%2147483647)/2147483647,one=a=>a[Math.floor(chance()*a.length)];
const seen=new Set(),out=[],said=[];
const whole=()=>{const parts=[document.documentElement.getAttribute('style'),document.body.className,JSON.stringify(document.body.dataset)];
 for(const e of document.body.children)if(e.tagName!=='SCRIPT')parts.push(e.outerHTML);
 for(const e of document.querySelectorAll('input'))parts.push(e.id+(e.type==='checkbox'?e.checked:e.value));
 parts.push(JSON.stringify(localStorage),errors.join());return parts.join('\\n').replace(/Version \\d{4}-\\d\\d-\\d\\d \\w+/g,'Version')};
const hash=t=>{let h=5381;for(let i=0;i<t.length;i++)h=(h*33^t.charCodeAt(i))|0;return h};
const shows=e=>!e.disabled&&!e.closest('[hidden]')&&e.getClientRects().length&&!e.matches('#full,[data-cg=full],#upd,#inst');
const name=e=>(e.id?'#'+e.id:'')+(e.dataset&&Object.keys(e.dataset).length?JSON.stringify({...e.dataset}):'')+' '+(e.textContent||'').trim().slice(0,24);
for(let i=0;i<=taps;i++){
 if(i){const sheet=[...document.querySelectorAll('dialog[open]')].pop(),room=sheet||document;let done='';
  const cards=[...document.querySelectorAll('.seat.turn [data-card],.seat [data-card]')].filter(shows),go=chance();
  if(sheet&&go<.16){sheet.querySelector('[data-x]')?.click();done='close the sheet'}
  else if(sheet&&go<.34&&sheet.querySelector('input')){const e=one([...sheet.querySelectorAll('input')].filter(shows).concat(sheet.querySelector('input')));
   if(e.type==='checkbox'){if(!e.disabled)e.click()}else if(e.type==='range'){e.value=Math.floor(chance()*+(e.max||100));e.dispatchEvent(new Event('input',{bubbles:true}))}
   else{e.value=one(['Ann','Bartholomew','<b>','','Zoë']);e.dispatchEvent(new Event('input',{bubbles:true}))}done='set '+name(e)+' to '+(e.type==='checkbox'?e.checked:e.value)}
  else if(!sheet&&cards.length&&go<.6){const mine=cards.filter(c=>c.closest('.turn')),key=one(mine.length&&chance()<.95?mine:cards).dataset.card,twice=chance()<.9;
   const tap=()=>document.querySelector(`[data-card="${key}"]`)?.click();tap();if(twice){tick(90);tap()}done=(twice?'double tap ':'tap ')+'card '+key}
  else if(!sheet&&cards.length&&go<.66){const e=one([...document.querySelectorAll('[data-hold]')].filter(shows));if(e){const ms=one([200,1500,3600]);
   e.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,cancelable:true}));tick(ms);if(chance()<.8)dispatchEvent(new PointerEvent('pointerup'));done='hold Show for '+ms}}
  if(!done){let all=[...room.querySelectorAll('button')].filter(shows);if(!sheet)all=all.filter(e=>!e.closest('dialog'));
   const main=all.filter(e=>e.matches('.seat .big,#cgMid button,#next,.keys button,.rkeys button,.dealme,#pick button,[data-k]'));
   const calm=all.filter(e=>!e.matches('#open,[data-cg=menu]'));
   const e=one(main.length&&chance()<.75?main:calm.length&&chance()<.9?calm:all);
   if(e&&e.classList.contains('holds')&&chance()<.8){e.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,cancelable:true}));tick(1000);dispatchEvent(new PointerEvent('pointerup'));done='hold '+name(e)}
   else if(e){done='tap '+name(e);e.click()}else done='nothing to tap'}
  said.push(done);tick(one([60,400,400,1300,5000]));await settle()}
 const saved=JSON.parse(localStorage['cribbage-board-v1']||'{}');seen.add((saved.cg?'digital cards, '+saved.cg.ph:document.body.classList.contains('cards')?'real cards around the table':'main screen')+', '+saved.n+' players');
 document.querySelectorAll('dialog[open]').forEach(d=>seen.add('sheet '+d.id));if(document.body.classList.contains('over'))seen.add('a finished game');if((saved.log||[]).some(e=>e.o))seen.add('counting out');
 const text=whole();if(i===stopAt)return{text,said};out.push(hash(text));
}return{out,said,seen:[...seen],errors}}"""


def starting_point(r):
    """A made-up saved game. Many start close to 121, so that games end."""
    n = r.choice([2, 2, 3, 4])
    log = []
    sides = 3 if n == 3 else 2
    if r.random() < .55:
        for _ in range(r.randint(1, 5)):
            log += [{'s': 1}] + [{'p': p, 'n': r.randint(1, 28)} for p in range(sides)] + [{'h': 1}]
        total = {p: sum(e['n'] for e in log if e.get('p') == p) for p in range(sides)}
        while max(total.values()) > 115:                      # nobody has won yet
            log = log[:-(sides + 2)]
            total = {p: sum(e['n'] for e in log if e.get('p') == p) for p in range(sides)}
        log.append({'s': 1})
    yes = lambda: r.random() < .5
    saved = {'n': n, 'v': 5, 'pal': r.choice(['theme', 'classic', 'safe', 'own']), 'theme': r.choice(THEMES), 'shape': r.choice(['classic', 'loop', 'loop', 'hill']),
             'scene': yes(), 'bg': r.choice(['#14171d', '#e6e9ed']), 'names': list(NAMES), 'games': [], 'log': log, 'first': r.randrange(n),
             'cards': r.random() < .55, 'cself': yes(), 'cside': yes(), 'rside': yes(), 'cin': yes(), 'rin': yes(), 'cmug': r.random() < .7, 'cnight': yes(),
             'guide': r.random() < .7, 'pacer': yes(), 'fx': yes()}
    return saved, r.choice(SIZES)


def compare(job):
    """One game on both pages. Gives back what the game went through, and what was found."""
    seed, ref, old, new = job
    findings = []
    with sync_playwright() as p:
        browser = p.chromium.launch(args=['--font-render-hinting=none'], proxy={'server': 'http://127.0.0.1:9'})

        def play(html, stop=-1):
            saved, (w, h) = starting_point(random.Random(seed))
            context = browser.new_context(viewport={'width': w, 'height': h}, reduced_motion='reduce' if seed % 3 else 'no-preference', service_workers='block')
            context.route('**/*', lambda route: route.fulfill(body=html, content_type='text/html; charset=utf-8') if route.request.url == 'http://cribbage.test/' else route.abort())
            pg = context.new_page()
            pg.add_init_script(FAKES % (seed * 7919 + 1) + f';localStorage[{json.dumps(KEY)}]={json.dumps(json.dumps(saved))}')
            pg.goto('http://cribbage.test/', wait_until='domcontentloaded')
            result = pg.evaluate(PLAY, [seed * 104729 + 1, TAPS, stop])
            context.close()
            return result

        a, b = play(old), play(new)
        findings += [f'  game {seed}: the page reported an error: {error}' for error in sorted(set(b['errors']))]
        at = next((i for i, (x, y) in enumerate(zip(a['out'], b['out'])) if x != y), None)
        if at is not None:
            x, y = play(old, at)['text'], play(new, at)['text']
            i = next((i for i, (c, d) in enumerate(zip(x, y)) if c != d), None)
            findings.append(f'  game {seed} differs after tap {at}: {" > ".join(b["said"][max(0, at - 4):at])}')
            findings.append('     but not when played again: something real-time got in' if i is None else
                            f'     {ref}: …{x[max(0, i - 90):i + 130]!r}\n     this version: …{y[max(0, i - 90):i + 130]!r}')
        browser.close()
    return seed, b['seen'], findings


def main():
    ref = sys.argv[1] if len(sys.argv) > 1 else 'HEAD'
    games = int(sys.argv[2]) if len(sys.argv) > 2 else 60
    first = int(sys.argv[3]) if len(sys.argv) > 3 else 1
    old = subprocess.run(['git', '-C', ROOT, 'show', ref + ':index.html'], capture_output=True, check=True).stdout.decode()
    pages = {ref: old, 'this version': open(os.path.join(ROOT, 'index.html'), encoding='utf-8').read()}
    if pages[ref] == pages['this version']:
        print(f'The page is the same as in {ref}. Publish the build first. This run only shows that the tool repeats itself.')
    seen, different = {}, 0
    with ProcessPoolExecutor(4) as pool:
        for seed, went, findings in pool.map(compare, [(seed, ref, *pages.values()) for seed in range(first, first + games)]):
            for what in went:
                seen[what] = seen.get(what, 0) + 1
            different += bool(findings)
            if different <= 6:
                for line in findings:
                    print(line)
    print('\nWhat the games went through:')
    for what in sorted(seen):
        print(f'  {what} ({seen[what]} games)')
    print(f'\n{games} games of {TAPS} taps: ' + ('the page was the same after every tap' if not different else f'{different} went differently'))
    return 1 if different else 0


if __name__ == '__main__':
    sys.exit(main())
