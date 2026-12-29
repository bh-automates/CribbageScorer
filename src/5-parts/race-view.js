// The race view that takes the place of the board.
// The board flips to the running score after every hand, at full size. It is the scorecard's race, drawn to fill the
// board's space, with a heading that says who leads. The pacer, when it is on, runs as side 2.
function drawRaceView() {
  const raceBox = $('race');
  if (raceBox.hidden) return;
  const now = gameNow(),
    story = gameStory(S.log, S.n, S.first),
    handCount = story.rows.length,
    // each side's score after every hand, starting at 0
    runningScores = story.ks.map(side =>
      story.rows.reduce((totals, handRow) => [...totals, totals[totals.length - 1] + handRow.pts[side]], [0])
    );
  const bestScore = Math.max(...now.score),
    leaders = sideNumbers().filter(side => now.score[side] === bestScore),
    nextBest = Math.max(...now.score.filter(score => score < bestScore), 0),
    pacerIsOn = pacerOn(),
    pacerScores = [0];
  // the pacer's score after every hand, from the points it was given at each one
  if (pacerIsOn)
    for (const tap of S.log)
      if (tap.h) pacerScores.push(Math.min(GOAL, pacerScores[pacerScores.length - 1] + (tap.z || 0)));
  while (pacerScores.length <= handCount) pacerScores.push(pacerScores[pacerScores.length - 1]);
  // who leads and by how much, with the pacer counted in
  const heading = !S.log.length
    ? 'New game'
    : now.won === 2 && pacerIsOn
      ? `${pacerName()} wins`
      : pacerIsOn && now.pace > bestScore
        ? `${pacerName()} leads by ${now.pace - bestScore}`
        : leaders.length > 1
          ? `Tied at ${bestScore}`
          : pacerIsOn && now.pace === bestScore
            ? `Level with ${pacerName().toLowerCase()} at ${bestScore}`
            : `${shortName(leaders[0])} leads by ${bestScore - Math.max(nextBest, pacerIsOn ? now.pace : 0)}`;
  // with very little height only the lines and the end scores are kept
  const isTiny = raceBox.clientHeight < 130;
  raceBox.classList.toggle('tiny', isTiny);
  const width = Math.max(220, raceBox.clientWidth - 24),
    height = isTiny ? Math.max(36, raceBox.clientHeight - 30) : Math.max(90, raceBox.clientHeight - 70),
    xOfHand = handsPlayed => 34 + (handsPlayed * (width - 76)) / handCount,
    yOfScore = score =>
      height - (isTiny ? 6 : 24) - (Math.min(score, GOAL) * (height - (isTiny ? 14 : 36))) / GOAL,
    labelEvery = Math.ceil(handCount / 12),
    sideColour = side => `var(--q${side})`;
  const sidesShown = pacerIsOn ? [0, 1, 2] : story.ks,
    scoresShown = pacerIsOn ? [...runningScores, pacerScores] : runningScores,
    nameShown = side => (pacerIsOn && side === 2 ? pacerName() : shortName(side));
  // the final score at the end of each line, moved apart where they would sit on top of each other
  let endLabels = sidesShown
    .map(side => ({ side, y: yOfScore(scoresShown[side][handCount]) }))
    .sort((firstLabel, secondLabel) => firstLabel.y - secondLabel.y);
  const labelGap = isTiny ? 13 : 19;
  endLabels.forEach((endLabel, position) => {
    if (position && endLabel.y < endLabels[position - 1].y + labelGap)
      endLabel.y = endLabels[position - 1].y + labelGap;
  });
  const overflow = Math.max(0, endLabels[endLabels.length - 1].y - (height - (isTiny ? 8 : 20)));
  endLabels.forEach(endLabel => (endLabel.y -= overflow));
  raceBox.innerHTML =
    `<h2><span>${safeText(heading)}</span><small>Tap for the board</small></h2><svg viewBox="0 0 ${width} ${height}" preserveAspectRatio="none" role="img" aria-label="Running score after each hand: ${sidesShown.map(side => safeText(nameShown(side)) + ' ' + scoresShown[side].slice(1).join(', ')).join('; ')}">` +
    (isTiny ? [0, GOAL] : [0, 61, 91, GOAL])
      .map(
        score =>
          `<path d="M34 ${yOfScore(score)}H${width - 42}" stroke="var(--line)"/><text x="28" y="${yOfScore(score) + 4.5}" text-anchor="end">${score}</text>`
      )
      .join('') +
    story.rows
      .map((_, handIndex) =>
        isTiny || ((handIndex + 1) % labelEvery && handCount > 12)
          ? ''
          : `<text x="${xOfHand(handIndex + 1)}" y="${height - 5}" text-anchor="middle">${handIndex + 1}</text>`
      )
      .join('') +
    sidesShown
      .map(
        side =>
          `<polyline points="${scoresShown[side].map((score, handsPlayed) => xOfHand(handsPlayed).toFixed(1) + ',' + yOfScore(score).toFixed(1)).join(' ')}" fill="none" stroke="${sideColour(side)}" stroke-width="3.5" stroke-linejoin="round" stroke-dasharray="${SIDE_DASHES[side]}"/><circle cx="${xOfHand(handCount)}" cy="${yOfScore(scoresShown[side][handCount])}" r="6" fill="${sideColour(side)}" stroke="var(--bg)" stroke-width="2"/>`
      )
      .join('') +
    endLabels
      .map(
        endLabel =>
          `<text x="${width - 30}" y="${endLabel.y + 6}" style="font-size:${isTiny ? 14 : 18}px">${scoresShown[endLabel.side][handCount]}</text>`
      )
      .join('') +
    '</svg>' +
    `<div class="key">${sidesShown.map(side => `<span><svg viewBox="0 0 26 6" aria-hidden="true"><path d="M0 3H26" stroke="${sideColour(side)}" stroke-width="4" stroke-dasharray="${SIDE_DASHES[side]}"/></svg>${safeText(S.n === 4 ? `${shortName(side)}: ${sideName(side)}` : nameShown(side))}</span>`).join('')}</div>`;
}
// turn the race view on or off, and say so on its button
const showRaceView = show => {
  $('race').hidden = !show;
  $('raceB').setAttribute('aria-pressed', show);
  $('raceB').setAttribute('aria-label', show ? 'Board view' : 'Race view');
  drawRaceView();
};
