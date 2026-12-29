// The scorecard: the race, points by hand, where the points came from.
function scorecardMarkup(log, n, first) {
  const t = gameStory(log, n, first),
    nm = p => (n === 4 ? sideColourNames()[p] : playerName(p)),
    cum = t.ks.map(p => t.rows.reduce((a, q) => [...a, a[a.length - 1] + q.pts[p]], [0])),
    H = t.rows.length;
  if (!t.best) return '<p>Your scores will fill in here as you play.</p>';
  const W = 360,
    X = i => 30 + (i * (W - 66)) / H,
    Y = v => 150 - (Math.min(v, GOAL) * 136) / GOAL,
    every = Math.ceil(H / 12),
    col = p => `var(--q${p})`;
  let ends = t.ks.map(p => ({ p, y: Y(cum[p][H]) })).sort((a, b) => a.y - b.y);
  ends.forEach((e, i) => {
    if (i && e.y < ends[i - 1].y + 15) e.y = ends[i - 1].y + 15;
  });
  const over = Math.max(0, ends[ends.length - 1].y - 152);
  ends.forEach(e => (e.y -= over));
  const race =
    `<svg class="race" viewBox="0 0 ${W} 174" role="img" aria-label="Running score after each hand: ${t.ks.map(p => safeText(nm(p)) + ' ' + cum[p].slice(1).join(', ')).join('; ')}">` +
    [0, 60, 90, GOAL]
      .map(
        v =>
          `<path d="M30 ${Y(v)}H${W - 36}" stroke="var(--line)"/><text x="24" y="${Y(v) + 4.5}" text-anchor="end">${v}</text>`
      )
      .join('') +
    t.rows
      .map((_, i) =>
        (i + 1) % every && H > 12 ? '' : `<text x="${X(i + 1)}" y="170" text-anchor="middle">${i + 1}</text>`
      )
      .join('') +
    t.ks
      .map(
        p =>
          `<polyline points="${cum[p].map((v, i) => X(i).toFixed(1) + ',' + Y(v).toFixed(1)).join(' ')}" fill="none" stroke="${col(p)}" stroke-width="3" stroke-linejoin="round" stroke-dasharray="${SIDE_DASHES[p]}"/><circle cx="${X(H)}" cy="${Y(cum[p][H])}" r="5" fill="${col(p)}" stroke="var(--card)" stroke-width="2"/>`
      )
      .join('') +
    ends.map(e => `<text x="${W - 26}" y="${e.y + 4.5}">${cum[e.p][H]}</text>`).join('') +
    '</svg>';
  const key = `<div class="key">${t.ks.map(p => `<span><svg viewBox="0 0 26 6" aria-hidden="true"><path d="M0 3H26" stroke="${col(p)}" stroke-width="4" stroke-dasharray="${SIDE_DASHES[p]}"/></svg>${safeText(n === 4 ? `${nm(p)}: ${sideName(p)}` : nm(p))}</span>`).join('')}</div>`;
  const top = Math.max(...t.rows.flatMap(q => q.pts), 1),
    sd = i => (n === 4 ? i % 2 : i);
  const lastR = t.rows.reduce((a, q, i) => (q.ent.some(x => x.length) ? i : a), -1),
    ORD = ['Cut', 'Play', 'Hand', 'Crib', 'Entered'];
  const detail = q =>
    t.ks
      .map(p => {
        const by = {};
        for (const [l, v] of q.ent[p]) (by[l] = by[l] || []).push(v);
        const ls = ORD.filter(l => by[l]);
        return `<div>${ls.length ? ls.map(l => `<p><small>${l}</small> ${by[l].length > 1 ? by[l].join(' + ') + ' = ' : ''}<b>${by[l].reduce((a, b) => a + b, 0)}</b></p>`).join('') : '<p><small>No points</small></p>'}</div>`;
      })
      .join('');
  const bars = `<p class="hint">Tap a hand to check every score that was entered.</p><div class="hb" style="--k:${t.ks.length}"><span></span>${t.ks.map(p => `<b>${safeText(nm(p))}</b>`).join('')}${t.rows.map((q, i) => `<button class="hn" data-row="${i}" aria-expanded="${i === lastR}" aria-label="Hand ${i + 1}, show each score">${i + 1}</button>` + q.pts.map((v, p) => `<div data-row="${i}" class="${t.win[i] === p ? 'w' : ''}"><i style="width:calc((100% - ${t.ks.length === 3 ? 42 : 50}px)*${v / top});background:${col(p)}"></i><span>${v}</span>${sd(q.dealer) === p ? CARDS_ICON : ''}</div>`).join('') + `<div class="hd" id="hd${i}"${i === lastR ? '' : ' hidden'}><span></span>${detail(q)}</div>`).join('')}</div>`;
  const known = t.src.reduce((a, x) => a + x.play + x.hands + x.crib, 0),
    all = t.tot.reduce((a, b) => a + b, 0);
  const from =
    known * 2 < all
      ? '<p>Keep the guide on to see points from play, hands and crib.</p>'
      : t.ks
          .map(p => {
            const q = t.src[p],
              parts = [
                ['Play', q.play],
                ['hands', q.hands],
                ['crib', q.crib],
                ['other', q.other]
              ].filter((x, i) => i < 3 || x[1]);
            return `<div><b>${safeText(nm(p))}</b><div class="mk">${parts.map(x => `<i style="flex:${x[1] || 0.001};background:${col(p)}"></i>`).join('')}</div><p>${parts.map(x => x.join(' ')).join(', ')}</p></div>`;
          })
          .join('');
  const b = t.best,
    facts = [
      [
        b.kind === 'hands' ? 'Best hand' : b.kind === 'crib' ? 'Best crib' : 'Biggest score',
        `${nm(b.p)}, ${b.n} points`
      ],
      t.streak.c > 1 && ['Longest streak', `${nm(t.streak.p)}, ${t.streak.c} hands`],
      t.gap.n && ['Biggest lead', `${nm(t.gap.p)}, by ${t.gap.n}`],
      ['Lead changes', t.swaps]
    ].filter(Boolean);
  return `<section><h3>The race</h3>${race}${key}</section><section class="rb" id="byHand"><h3>Points by hand</h3>${bars}<dl class="facts">${facts.map(([a, c]) => `<dt>${a}</dt><dd>${safeText(c)}</dd>`).join('')}</dl></section><section><h3>Where the points came from</h3>${from}</section>`;
}
