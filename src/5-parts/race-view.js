// The race view that takes the place of the board.
// race view: the board flips to the running score after every hand, at full size
function drawRaceView() {
  const box = $('race');
  if (box.hidden) return;
  const v = gameNow(),
    t = gameStory(S.log, S.n, S.first),
    H = t.rows.length,
    cum = t.ks.map(p => t.rows.reduce((a, q) => [...a, a[a.length - 1] + q.pts[p]], [0]));
  const top = Math.max(...v.score),
    lead = sideNumbers().filter(p => v.score[p] === top),
    nx = Math.max(...v.score.filter(x => x < top), 0),
    pzOn = pacerOn(),
    pc = [0];
  if (pzOn) for (const e of S.log) if (e.h) pc.push(Math.min(GOAL, pc[pc.length - 1] + (e.z || 0)));
  while (pc.length <= H) pc.push(pc[pc.length - 1]);
  const head = !S.log.length
    ? 'New game'
    : v.won === 2 && pzOn
      ? `${pacerName()} wins`
      : pzOn && v.pace > top
        ? `${pacerName()} leads by ${v.pace - top}`
        : lead.length > 1
          ? `Tied at ${top}`
          : pzOn && v.pace === top
            ? `Level with ${pacerName().toLowerCase()} at ${top}`
            : `${shortName(lead[0])} leads by ${top - Math.max(nx, pzOn ? v.pace : 0)}`;
  const tiny = box.clientHeight < 130;
  box.classList.toggle('tiny', tiny);
  const W = Math.max(220, box.clientWidth - 24),
    Ht = tiny ? Math.max(36, box.clientHeight - 30) : Math.max(90, box.clientHeight - 70),
    X = i => 34 + (i * (W - 76)) / H,
    Y = s => Ht - (tiny ? 6 : 24) - (Math.min(s, GOAL) * (Ht - (tiny ? 14 : 36))) / GOAL,
    every = Math.ceil(H / 12),
    col = p => `var(--q${p})`;
  const ks2 = pzOn ? [0, 1, 2] : t.ks,
    cm = pzOn ? [...cum, pc] : cum,
    nm2 = q => (pzOn && q === 2 ? pacerName() : shortName(q));
  let ends = ks2.map(p => ({ p, y: Y(cm[p][H]) })).sort((a, b) => a.y - b.y);
  const gapY = tiny ? 13 : 19;
  ends.forEach((e, i) => {
    if (i && e.y < ends[i - 1].y + gapY) e.y = ends[i - 1].y + gapY;
  });
  const over = Math.max(0, ends[ends.length - 1].y - (Ht - (tiny ? 8 : 20)));
  ends.forEach(e => (e.y -= over));
  box.innerHTML =
    `<h2><span>${safeText(head)}</span><small>Tap for the board</small></h2><svg viewBox="0 0 ${W} ${Ht}" preserveAspectRatio="none" role="img" aria-label="Running score after each hand: ${ks2.map(p => safeText(nm2(p)) + ' ' + cm[p].slice(1).join(', ')).join('; ')}">` +
    (tiny ? [0, GOAL] : [0, 61, 91, GOAL])
      .map(
        s =>
          `<path d="M34 ${Y(s)}H${W - 42}" stroke="var(--line)"/><text x="28" y="${Y(s) + 4.5}" text-anchor="end">${s}</text>`
      )
      .join('') +
    t.rows
      .map((_, i) =>
        tiny || ((i + 1) % every && H > 12)
          ? ''
          : `<text x="${X(i + 1)}" y="${Ht - 5}" text-anchor="middle">${i + 1}</text>`
      )
      .join('') +
    ks2
      .map(
        p =>
          `<polyline points="${cm[p].map((s, i) => X(i).toFixed(1) + ',' + Y(s).toFixed(1)).join(' ')}" fill="none" stroke="${col(p)}" stroke-width="3.5" stroke-linejoin="round" stroke-dasharray="${SIDE_DASHES[p]}"/><circle cx="${X(H)}" cy="${Y(cm[p][H])}" r="6" fill="${col(p)}" stroke="var(--bg)" stroke-width="2"/>`
      )
      .join('') +
    ends
      .map(
        e => `<text x="${W - 30}" y="${e.y + 6}" style="font-size:${tiny ? 14 : 18}px">${cm[e.p][H]}</text>`
      )
      .join('') +
    '</svg>' +
    `<div class="key">${ks2.map(p => `<span><svg viewBox="0 0 26 6" aria-hidden="true"><path d="M0 3H26" stroke="${col(p)}" stroke-width="4" stroke-dasharray="${SIDE_DASHES[p]}"/></svg>${safeText(S.n === 4 ? `${shortName(p)}: ${sideName(p)}` : nm2(p))}</span>`).join('')}</div>`;
}
const showRaceView = on => {
  $('race').hidden = !on;
  $('raceB').setAttribute('aria-pressed', on);
  $('raceB').setAttribute('aria-label', on ? 'Board view' : 'Race view');
  drawRaceView();
};
