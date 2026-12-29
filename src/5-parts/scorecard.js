// The scorecard: the race, points by hand, where the points came from.
//
// It is given a game's taps, so it draws a finished game as well as the one in play. All its numbers come from
// gameStory in 4-model/scorecard.js. That file says what story.rows, .ks, .src, .best and the rest hold.
function scorecardMarkup(log, playerCount, firstDealer) {
  const story = gameStory(log, playerCount, firstDealer),
    nameOf = side => (playerCount === 4 ? sideColourNames()[side] : playerName(side)),
    // each side's score after every hand, starting at 0
    runningScores = story.ks.map(side =>
      story.rows.reduce((totals, handRow) => [...totals, totals[totals.length - 1] + handRow.pts[side]], [0])
    ),
    handCount = story.rows.length;
  if (!story.best) return '<p>Your scores will fill in here as you play.</p>';
  const width = 360,
    xOfHand = handsPlayed => 30 + (handsPlayed * (width - 66)) / handCount,
    yOfScore = score => 150 - (Math.min(score, GOAL) * 136) / GOAL,
    labelEvery = Math.ceil(handCount / 12),
    sideColour = side => `var(--q${side})`;
  // the final score at the end of each line. Labels that would sit on top of each other are moved apart, then all of
  // them are moved up if the last one would fall off the bottom
  let endLabels = story.ks
    .map(side => ({ side, y: yOfScore(runningScores[side][handCount]) }))
    .sort((firstLabel, secondLabel) => firstLabel.y - secondLabel.y);
  endLabels.forEach((endLabel, position) => {
    if (position && endLabel.y < endLabels[position - 1].y + 15) endLabel.y = endLabels[position - 1].y + 15;
  });
  const overflow = Math.max(0, endLabels[endLabels.length - 1].y - 152);
  endLabels.forEach(endLabel => (endLabel.y -= overflow));
  // the race: grid lines, a hand number under every hand (or every few, past 12), a line per side, the end labels
  const raceChart =
    `<svg class="race" viewBox="0 0 ${width} 174" role="img" aria-label="Running score after each hand: ${story.ks.map(side => safeText(nameOf(side)) + ' ' + runningScores[side].slice(1).join(', ')).join('; ')}">` +
    [0, 60, 90, GOAL]
      .map(
        score =>
          `<path d="M30 ${yOfScore(score)}H${width - 36}" stroke="var(--line)"/><text x="24" y="${yOfScore(score) + 4.5}" text-anchor="end">${score}</text>`
      )
      .join('') +
    story.rows
      .map((_, handIndex) =>
        (handIndex + 1) % labelEvery && handCount > 12
          ? ''
          : `<text x="${xOfHand(handIndex + 1)}" y="170" text-anchor="middle">${handIndex + 1}</text>`
      )
      .join('') +
    story.ks
      .map(
        side =>
          `<polyline points="${runningScores[side].map((score, handsPlayed) => xOfHand(handsPlayed).toFixed(1) + ',' + yOfScore(score).toFixed(1)).join(' ')}" fill="none" stroke="${sideColour(side)}" stroke-width="3" stroke-linejoin="round" stroke-dasharray="${SIDE_DASHES[side]}"/><circle cx="${xOfHand(handCount)}" cy="${yOfScore(runningScores[side][handCount])}" r="5" fill="${sideColour(side)}" stroke="var(--card)" stroke-width="2"/>`
      )
      .join('') +
    endLabels
      .map(
        endLabel =>
          `<text x="${width - 26}" y="${endLabel.y + 4.5}">${runningScores[endLabel.side][handCount]}</text>`
      )
      .join('') +
    '</svg>';
  // which line is whose. The dashes differ as well as the colours
  const chartKey = `<div class="key">${story.ks.map(side => `<span><svg viewBox="0 0 26 6" aria-hidden="true"><path d="M0 3H26" stroke="${sideColour(side)}" stroke-width="4" stroke-dasharray="${SIDE_DASHES[side]}"/></svg>${safeText(playerCount === 4 ? `${nameOf(side)}: ${sideName(side)}` : nameOf(side))}</span>`).join('')}</div>`;
  // points by hand: one bar per side per hand, as long as its share of the most scored in any hand. The dealer's bar
  // carries the cards icon. Tapping a hand opens every score entered in it, and the last hand played starts open
  const mostInAHand = Math.max(...story.rows.flatMap(handRow => handRow.pts), 1),
    dealerSide = seat => (playerCount === 4 ? seat % 2 : seat);
  const lastHandWithTaps = story.rows.reduce(
      (lastSoFar, handRow, handIndex) =>
        handRow.ent.some(entries => entries.length) ? handIndex : lastSoFar,
      -1
    ),
    kindOrder = ['Cut', 'Play', 'Hand', 'Crib', 'Entered'];
  // every score a side entered in one hand, grouped by kind: 4 + 2 = 6
  const handDetail = handRow =>
    story.ks
      .map(side => {
        const byKind = {};
        for (const [kind, pointsScored] of handRow.ent[side])
          (byKind[kind] = byKind[kind] || []).push(pointsScored);
        const kindsShown = kindOrder.filter(kind => byKind[kind]);
        return `<div>${kindsShown.length ? kindsShown.map(kind => `<p><small>${kind}</small> ${byKind[kind].length > 1 ? byKind[kind].join(' + ') + ' = ' : ''}<b>${byKind[kind].reduce((sum, points) => sum + points, 0)}</b></p>`).join('') : '<p><small>No points</small></p>'}</div>`;
      })
      .join('');
  const handBars = `<p class="hint">Tap a hand to check every score that was entered.</p><div class="hb" style="--k:${story.ks.length}"><span></span>${story.ks.map(side => `<b>${safeText(nameOf(side))}</b>`).join('')}${story.rows.map((handRow, handIndex) => `<button class="hn" data-row="${handIndex}" aria-expanded="${handIndex === lastHandWithTaps}" aria-label="Hand ${handIndex + 1}, show each score">${handIndex + 1}</button>` + handRow.pts.map((pointsScored, side) => `<div data-row="${handIndex}" class="${story.win[handIndex] === side ? 'w' : ''}"><i style="width:calc((100% - ${story.ks.length === 3 ? 42 : 50}px)*${pointsScored / mostInAHand});background:${sideColour(side)}"></i><span>${pointsScored}</span>${dealerSide(handRow.dealer) === side ? CARDS_ICON : ''}</div>`).join('') + `<div class="hd" id="hd${handIndex}"${handIndex === lastHandWithTaps ? '' : ' hidden'}><span></span>${handDetail(handRow)}</div>`).join('')}</div>`;
  // where the points came from. It needs the guide on: with under half the points marked as play, hands or crib it
  // says so instead
  const knownPoints = story.src.reduce(
      (sum, sideSources) => sum + sideSources.play + sideSources.hands + sideSources.crib,
      0
    ),
    allPoints = story.tot.reduce((sum, points) => sum + points, 0);
  const pointSources =
    knownPoints * 2 < allPoints
      ? '<p>Keep the guide on to see points from play, hands and crib.</p>'
      : story.ks
          .map(side => {
            const sources = story.src[side],
              parts = [
                ['Play', sources.play],
                ['hands', sources.hands],
                ['crib', sources.crib],
                ['other', sources.other]
              ].filter((part, partIndex) => partIndex < 3 || part[1]);
            return `<div><b>${safeText(nameOf(side))}</b><div class="mk">${parts.map(part => `<i style="flex:${part[1] || 0.001};background:${sideColour(side)}"></i>`).join('')}</div><p>${parts.map(part => part.join(' ')).join(', ')}</p></div>`;
          })
          .join('');
  // the facts under the bars. A streak or a lead is only listed when there was one
  const best = story.best,
    facts = [
      [
        best.kind === 'hands' ? 'Best hand' : best.kind === 'crib' ? 'Best crib' : 'Biggest score',
        `${nameOf(best.p)}, ${best.n} points`
      ],
      story.streak.c > 1 && ['Longest streak', `${nameOf(story.streak.p)}, ${story.streak.c} hands`],
      story.gap.n && ['Biggest lead', `${nameOf(story.gap.p)}, by ${story.gap.n}`],
      ['Lead changes', story.swaps]
    ].filter(Boolean);
  return `<section><h3>The race</h3>${raceChart}${chartKey}</section><section class="rb" id="byHand"><h3>Points by hand</h3>${handBars}<dl class="facts">${facts.map(([label, value]) => `<dt>${label}</dt><dd>${safeText(value)}</dd>`).join('')}</dl></section><section><h3>Where the points came from</h3>${pointSources}</section>`;
}
