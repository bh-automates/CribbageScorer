// The board: the track, its holes, the pegs on it and how they move. Classic first, then loop and hill.
//
// Words used here. A track is one side's lane of holes: two or three run side by side. A score's place is how far
// along its track that hole is. Each track has two pegs: the front one shows the score, the back one the score before.
// Whatever its shape, a drawn board leaves the same facts in drawnBoard, and that is all the rest of the app needs:
//   placeOf      for each track, a function from a score to its place along that track's drawn line
//   tracks       how many tracks were drawn
//   pegRadius, width, height    sizes in the drawing
//   inner        the free space inside the loop board, where the play area can sit

// what is on screen now: the board's facts, where each peg is drawn (while it moves, not yet where it belongs), the
// animation in progress and what to do when it lands, and how high a hopping peg is lifted
let drawnBoard = null,
  shownPegPlaces = [],
  moveFrame = 0,
  afterMove = null,
  pegLift = {},
  boardIsWide = null; // the board keeps the way it lies unless the space really changes

// ---- lines to draw a track along: for the loop and the hill, one centre line with the tracks beside it ----

// points along a straight line, about 3 apart
const linePoints = (from, to) => {
  const pieces = Math.max(1, (Math.hypot(to[0] - from[0], to[1] - from[1]) / 3) | 0);
  return Array.from({ length: pieces + 1 }, (_, i) => [
    from[0] + ((to[0] - from[0]) * i) / pieces,
    from[1] + ((to[1] - from[1]) * i) / pieces
  ]);
};
// points along part of a circle. Angles in degrees
const arcPoints = (cx, cy, radius, startAngle, endAngle) => {
  const pieces = Math.max(2, ((((Math.abs(endAngle - startAngle) * Math.PI) / 180) * radius) / 3) | 0);
  return Array.from({ length: pieces + 1 }, (_, i) => {
    const angle = ((startAngle + ((endAngle - startAngle) * i) / pieces) * Math.PI) / 180;
    return [cx + radius * Math.cos(angle), cy + radius * Math.sin(angle)];
  });
};
// the loop: from the bottom middle to the left, round the four corners, and back to the bottom middle
const loopCentreLine = (left, top, right, bottom, radius, gap) => {
  const middleX = (left + right) / 2;
  return [
    ...linePoints([middleX - gap / 2, bottom], [left + radius, bottom]),
    ...arcPoints(left + radius, bottom - radius, radius, 90, 180),
    ...linePoints([left, bottom - radius], [left, top + radius]),
    ...arcPoints(left + radius, top + radius, radius, 180, 270),
    ...linePoints([left + radius, top], [right - radius, top]),
    ...arcPoints(right - radius, top + radius, radius, 270, 360),
    ...linePoints([right, top + radius], [right, bottom - radius]),
    ...arcPoints(right - radius, bottom - radius, radius, 0, 90),
    ...linePoints([right - radius, bottom], [middleX + gap / 2, bottom])
  ];
};
// the hill: four rows that climb a little, joined by half-circle turns, with a stub at the start and the finish
const hillCentreLine = (left, right, bottomY, rise, gap, stub) => {
  const slope = rise / (right - left);
  let points = linePoints([left - stub, bottomY + stub * slope], [left, bottomY]),
    y = bottomY;
  for (let leg = 0; leg < 4; leg++) {
    const [fromX, toX] = leg % 2 ? [right, left] : [left, right];
    points.push(...linePoints([fromX, y], [toX, y - rise]));
    y -= rise;
    if (leg < 3) {
      points.push(
        ...(leg % 2
          ? arcPoints(toX, y - gap / 2, gap / 2, 90, 270)
          : arcPoints(toX, y - gap / 2, gap / 2, 90, -90))
      );
      y -= gap;
    }
  }
  return [...points, ...linePoints([left, y], [left - stub, y - stub * slope])];
};
// A line through the points, with its length. pointAt(along, sideways) gives the spot that far along it, moved
// sideways by so much: that is how a track runs beside the centre line
function measuredLine(rawPoints) {
  const points = [rawPoints[0]];
  for (const point of rawPoints)
    if (Math.hypot(point[0] - points[points.length - 1][0], point[1] - points[points.length - 1][1]) > 0.01)
      points.push(point);
  const lengthTo = [0];
  for (let i = 1; i < points.length; i++)
    lengthTo.push(
      lengthTo[i - 1] + Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1])
    );
  const total = lengthTo[lengthTo.length - 1];
  return {
    length: total,
    pointAt(along, sideways = 0) {
      along = Math.max(0, Math.min(total, along));
      let low = 1,
        high = lengthTo.length - 1;
      while (low < high) {
        const middle = (low + high) >> 1;
        lengthTo[middle] < along ? (low = middle + 1) : (high = middle);
      }
      const segStart = points[low - 1],
        segEnd = points[low],
        segLength = lengthTo[low] - lengthTo[low - 1],
        share = (along - lengthTo[low - 1]) / segLength,
        dirX = (segEnd[0] - segStart[0]) / segLength,
        dirY = (segEnd[1] - segStart[1]) / segLength;
      return [
        segStart[0] + (segEnd[0] - segStart[0]) * share - dirY * sideways,
        segStart[1] + (segEnd[1] - segStart[1]) * share + dirX * sideways
      ];
    }
  };
}
//
// ---- the classic board: four straight rows of 30 holes, joined by three turns ----
// It is drawn lying wide or standing tall, whichever fits the space. Everything is worked out along the long side and
// across the short side, and toScreen turns that into a spot on the screen
function drawBoard() {
  const box = $('board'),
    width = box.clientWidth,
    height = box.clientHeight;
  if (width < 50 || height < 50) return;
  if (boardShape() !== 'classic') return drawLoopOrHill(box, width, height);
  const tracks = trackNumbers(),
    trackCount = tracks.length,
    lyingWide = (boardIsWide = width > height * (boardIsWide === null ? 1.15 : boardIsWide ? 0.92 : 1.35)),
    longSide = lyingWide ? width : height,
    shortSide = lyingWide ? height : width,
    topMargin = lyingWide ? 9 : 0,
    rowDepth = (shortSide - topMargin) / 4;
  const halfSpacing = Math.min(rowDepth * (trackCount === 3 ? 0.107 : 0.15), 22),
    laneWidth = halfSpacing * 1.6,
    halfSpread = (trackCount - 1) * halfSpacing,
    turnRoom = halfSpacing + 6 + 2 * halfSpread,
    margin = Math.max(
      turnRoom + laneWidth / 2 + 5,
      (2.3 * (longSide - laneWidth - 8)) / 37.1 + laneWidth / 2 + 4
    ); // room for the turns, and for the start holes
  const straight = longSide - 2 * margin,
    holeGap = straight / 32.5,
    holeRadius = Math.min(holeGap * 0.3, laneWidth * 0.27),
    finishDrop = Math.min(holeGap * 3.1, margin - laneWidth * 0.62 - 3),
    startStub = holeGap * 2.3;
  const toScreen = (along, across) => (lyingWide ? [along, across] : [across, height - along]),
    fixed = spot => spot.map(x => x.toFixed(2)).join(' ');
  // a hole's distance along its row: evenly spaced, with a wider gap after every five
  const alongRow = i => i * holeGap + Math.floor(i / 5) * holeGap * 0.7,
    rowCentre = row => topMargin + rowDepth * (row + 0.5),
    sideShift = (track, row) => (row % 2 ? -1 : 1) * (track * 2 - (trackCount - 1)) * halfSpacing;
  const trackAcross = (track, row) => rowCentre(row) + sideShift(track, row);
  const turnOf = (track, row) => {
    const turnWidth = trackAcross(track, row + 1) - trackAcross(track, row),
      turnDepth = turnRoom - (sideShift(track, row) + halfSpread);
    return { turnWidth, turnDepth, turnRadius: Math.min(turnDepth, turnWidth / 2) };
  };
  // the row a score is in, and how far along the long side its hole is. Rows run there and back in turn
  const holePlace = score => {
    const row = Math.floor((score - 1) / 30),
      i = (score - 1) % 30;
    return { row, along: row % 2 ? longSide - margin - alongRow(i) : margin + alongRow(i) };
  };
  // each track's line: a stub for the start holes, four rows, three turns, then in to the finish
  const trackPaths = tracks.map(track => {
    let pathText = 'M' + fixed(toScreen(margin - startStub, trackAcross(track, 0)));
    for (let row = 0; row < 4; row++) {
      const direction = row % 2 ? -1 : 1,
        rowEnd = row % 2 ? margin : longSide - margin;
      pathText += 'L' + fixed(toScreen(rowEnd, trackAcross(track, row)));
      if (row < 3) {
        const { turnDepth, turnRadius } = turnOf(track, row),
          thisAcross = trackAcross(track, row),
          nextAcross = trackAcross(track, row + 1),
          turnEdge = rowEnd + direction * turnDepth;
        pathText +=
          'L' +
          fixed(toScreen(turnEdge - direction * turnRadius, thisAcross)) +
          'Q' +
          fixed(toScreen(turnEdge, thisAcross)) +
          ' ' +
          fixed(toScreen(turnEdge, thisAcross + turnRadius)) +
          'L' +
          fixed(toScreen(turnEdge, nextAcross - turnRadius)) +
          'Q' +
          fixed(toScreen(turnEdge, nextAcross)) +
          ' ' +
          fixed(toScreen(turnEdge - direction * turnRadius, nextAcross)) +
          'L' +
          fixed(toScreen(rowEnd, nextAcross));
      }
    }
    return pathText + 'L' + fixed(toScreen(margin - finishDrop, rowCentre(3)));
  });
  // two start holes, then 120
  const holes = tracks.flatMap(track => [
    toScreen(margin - 2.3 * holeGap, trackAcross(track, 0)),
    toScreen(margin - 1.3 * holeGap, trackAcross(track, 0)),
    ...Array.from({ length: 120 }, (_, j) => {
      const spot = holePlace(j + 1);
      return toScreen(spot.along, trackAcross(track, spot.row));
    })
  ]);
  const finish = toScreen(margin - finishDrop, rowCentre(3)),
    halfBand = halfSpread + laneWidth / 2;
  let labels = '';
  for (let score = 10; score <= 120; score += 10) {
    if (lyingWide && score === 70 && holeGap < 10) continue;
    const spot = holePlace(score),
      labelPlace = toScreen(spot.along, rowCentre(spot.row) - halfBand - (lyingWide ? 9 : 13));
    labels += `<text x="${labelPlace[0]}" y="${labelPlace[1] + 4.5}" text-anchor="middle">${score}</text>`;
  }
  // a line across all the tracks just before 61 and 91, with its words
  const skunkLine = (row, words) => {
    const direction = row % 2 ? 1 : -1,
      lineAlong = (row % 2 ? longSide - margin : margin) + direction * holeGap * 0.62,
      nearEnd = toScreen(lineAlong, rowCentre(row) - halfBand - 3),
      farEnd = toScreen(lineAlong, rowCentre(row) + halfBand + 3);
    const labelSpot = toScreen(
      row % 2
        ? longSide - margin - (lyingWide ? 0 : holeGap * 0.6)
        : margin + (lyingWide ? 0 : holeGap * 0.6),
      rowCentre(row) - halfBand - (lyingWide ? 9 : (rowDepth - 2 * halfBand) / 2)
    );
    return (
      `<path d="M${fixed(nearEnd)}L${fixed(farEnd)}" stroke="var(--bg)" stroke-width="6"/><path d="M${fixed(nearEnd)}L${fixed(farEnd)}" stroke="var(--on)" stroke-width="3.4"/><path d="M${fixed(toScreen(lineAlong, rowCentre(row) - halfBand))}L${fixed(toScreen(lineAlong, rowCentre(row) + halfBand))}" stroke="var(--cut)" stroke-width="3.4"/>` +
      (lyingWide
        ? `<text x="${labelSpot[0]}" y="${labelSpot[1] + 4.5}" text-anchor="${row % 2 ? 'end' : 'start'}">${words.join(' ')}</text>`
        : words
            .map(
              (word, i) =>
                `<text x="${labelSpot[0]}" y="${labelSpot[1] + 4.5 + (i - (row % 2 ? 0 : words.length - 1)) * 14}" text-anchor="middle">${word}</text>`
            )
            .join(''))
    );
  };
  labels +=
    skunkLine(2, ['double', 'skunk']) +
    skunkLine(3, ['skunk']) +
    finishMark(
      finish,
      toScreen(margin - holeGap * 0.75, rowCentre(3) - halfBand),
      toScreen(margin - holeGap * 0.75, rowCentre(3) + halfBand)
    );
  const gapHeight = rowDepth - 2 * halfBand - 2,
    sceneryMarkup = drawScenery(width, height, [], null, {
      count: 3,
      size: gapHeight,
      at: (row, share) => toScreen(margin + share * (longSide - 2 * margin), topMargin + rowDepth * (row + 1))
    });
  const pegRadius = Math.max(7.5, Math.min(laneWidth * 0.64, 15));
  const pegMarkup = (track, i) =>
    sceneryOn() && theme().monsterPegs && !(track === 2 && pacerOn())
      ? `<g id="g${track}${i}"><rect x="${-pegRadius + 1.5}" y="${-pegRadius + 2.5}" width="${pegRadius * 2}" height="${pegRadius * 2}" rx="3" fill="#0006"/>${monsterPeg(track, pegRadius)}<text id="x${track}${i}" style="display:none"></text></g>`
      : track === 2 && pacerOn()
        ? `<g id="g${track}${i}"><circle cx="1.5" cy="2.5" r="${pegRadius + 2.5}" fill="#0006"/>${pacerToken(pegRadius + 1)}<text id="x${track}${i}"></text></g>`
        : `<g id="g${track}${i}"><circle cx="1.5" cy="2.5" r="${pegRadius + 1.5}" fill="#0006"/>${pegShape(track, pegRadius, `fill="var(--p${track})" stroke="var(--s${track})" stroke-width="2.5"`)}${shapesOn() ? '' : `<circle r="${pegRadius + 1.6}" fill="none" stroke="#12161c" stroke-width="1"/>`}<text id="x${track}${i}" y="${pegRadius * (shapesOn() && track === 2 ? 0.62 : 0.4)}" text-anchor="middle" style="font-size:${pegRadius * 1.2}px;font-weight:700;fill:var(--t${track})"></text></g>`;
  $('svg')?.remove();
  box.insertAdjacentHTML(
    'afterbegin',
    `<svg viewBox="0 0 ${width} ${height}" role="img" id="svg">${sceneryMarkup}
  <g fill="none" stroke-linejoin="round" stroke-linecap="round">${trackPaths.map((pathText, track) => `<path d="${pathText}" stroke="var(--edge)" stroke-width="${laneWidth + 2.5}"/><path id="l${track}" d="${pathText}" stroke="var(--lane)" stroke-width="${laneWidth}"/>`).join('')}${trackPaths.map((pathText, track) => `<path id="t${track}" d="${pathText}" stroke="var(--p${track})" stroke-width="${laneWidth}"/>`).join('')}</g>
  <circle cx="${finish[0]}" cy="${finish[1]}" r="${Math.max(laneWidth * 0.62, 9) - 1}" fill="var(--hole)" stroke="var(--on)" stroke-width="2"/><circle cx="${finish[0]}" cy="${finish[1]}" r="${Math.max(holeRadius * 1.4, 3)}" fill="var(--lane)"/>
  <path id="holes" d="${holes.map(hole => `M${(hole[0] - holeRadius).toFixed(2)} ${hole[1].toFixed(2)}a${holeRadius} ${holeRadius} 0 1 0 ${2 * holeRadius} 0a${holeRadius} ${holeRadius} 0 1 0 ${-2 * holeRadius} 0`).join('')}" fill="var(--hole)"/>
  ${labels}${tracks.map(track => pegMarkup(track, 0) + pegMarkup(track, 1)).join('')}${pacerOn() ? PACER_SCORE_TAG : ''}</svg>`
  );
  // a score's place along each track's drawn line. The straights are known; the turns are measured from the line itself
  const placeOf = tracks.map(track => {
    const pathLength = $('l' + track).getTotalLength(),
      finishTail = Math.hypot(finishDrop, sideShift(track, 3)),
      turnLengths = [0, 1, 2].map(row => {
        const { turnWidth, turnDepth, turnRadius } = turnOf(track, row);
        return 2 * (turnDepth - turnRadius) + (turnWidth - 2 * turnRadius) + 2 * turnRadius * 1.6232;
      });
    const turnScale =
      (pathLength - startStub - finishTail - 4 * straight) /
      (turnLengths[0] + turnLengths[1] + turnLengths[2]);
    return score => {
      if (score >= GOAL) return pathLength;
      if (score < 1) return startStub - (score < 0 ? 2.3 : 1.3) * holeGap;
      const row = Math.floor((score - 1) / 30);
      return (
        startStub +
        row * straight +
        turnLengths.slice(0, row).reduce((sum, length) => sum + length * turnScale, 0) +
        alongRow((score - 1) % 30)
      );
    };
  });
  drawnBoard = { placeOf, tracks: trackCount, pegRadius, width, height };
  // for the checks: how far each track's place for a score is from that score's hole. It should be next to nothing
  box.geo = score =>
    tracks.map(track => {
      const spot = $('l' + track).getPointAtLength(placeOf[track](score)),
        hole = holes[track * 122 + score + 1];
      return Math.hypot(spot.x - hole[0], spot.y - hole[1]);
    });
  if (sceneryOn() && theme().monsterPegs) $('t' + tracks[0]).before($('holes'));
  showDistanceToGo(gameNow());
  movePegs(false, afterMove);
}
//
// ---- the loop and the hill: one centre line, with each track running beside it ----
function drawLoopOrHill(box, width, height) {
  const tracks = trackNumbers(),
    trackCount = tracks.length,
    shape = boardShape(),
    fixed = point => point[0].toFixed(1) + ' ' + point[1].toFixed(1);
  boardIsWide = width > height * (boardIsWide === null ? 1.15 : boardIsWide ? 0.92 : 1.35);
  let centreLine,
    halfSpacing,
    centreSpots = [],
    distanceText = null,
    alongOf = null,
    hillHoleGap = 0,
    gaps = null,
    inner = null;
  // the loop runs round the edge and leaves the middle free. The hill climbs from the bottom in four rows
  if (shape === 'loop') {
    halfSpacing = Math.max(
      4,
      Math.min(Math.min(width, height) * (trackCount === 3 ? 0.024 : 0.031), trackCount === 3 ? 11 : 14)
    );
    const laneWidth = halfSpacing * 1.6,
      halfBand = (trackCount - 1) * halfSpacing + laneWidth / 2,
      edgePad = halfBand + 5,
      cornerRadius = Math.max(halfBand + laneWidth, Math.min(width, height) * 0.2);
    centreLine = measuredLine(
      loopCentreLine(
        edgePad,
        edgePad,
        width - edgePad,
        height - edgePad,
        cornerRadius,
        Math.max(laneWidth * 2.8, 36)
      )
    );
    const innerX = edgePad + halfBand + 24,
      innerY = edgePad + halfBand + 20,
      innerWidth = width - 2 * innerX,
      innerHeight = height - 2 * innerY,
      showsDistance = sceneryOn() && theme().showsDistance,
      crowdedSky = sceneryOn() && (theme().place.inSky || []).length > 1,
      spotSize = Math.max(
        0,
        Math.min(innerHeight * (showsDistance ? 0.6 : crowdedSky ? 0.56 : 0.7), innerWidth * 0.3)
      ),
      centreY = height / 2 - (showsDistance ? 9 : 0);
    const ground = sceneryOn() && groundLine(),
      footY = ground
        ? Math.min(
            innerY + innerHeight + 6,
            Math.max(centreY + spotSize * 0.48, ground * height + spotSize * 0.12)
          )
        : centreY + spotSize * 0.48;
    centreSpots = [
      { x: width / 2, y: footY - spotSize * 0.48, size: spotSize },
      { x: width / 2 - innerWidth * 0.33, y: footY - spotSize * 0.31, size: spotSize * 0.62 },
      { x: width / 2 + innerWidth * 0.33, y: footY - spotSize * 0.31, size: spotSize * 0.62 }
    ];
    distanceText = { x: width / 2, y: (innerY + innerHeight - 1).toFixed(0) };
    inner = { x0: innerX, y0: innerY, x1: width - innerX, y1: height - innerY };
    if (spreadOnLoop()) centreSpots = [];
  } else {
    const fitSpacing = gapSpace =>
      Math.max(3.2, Math.min((gapSpace * 0.3) / (trackCount - 1 + 0.8), trackCount === 3 ? 10 : 13));
    halfSpacing = fitSpacing((height - 40) / 3.3);
    const laneWidth = halfSpacing * 1.6,
      halfBand = (trackCount - 1) * halfSpacing + laneWidth / 2,
      bottomY = height - halfBand - 19,
      climb = bottomY - (15 + halfBand),
      rise = climb * 0.07,
      gap = (climb - 4 * rise) / 3,
      sideRoom = gap / 2 + halfBand + 5,
      left = Math.max(sideRoom, (3.1 * (width - 2 * sideRoom)) / 32.5 + 7),
      rowLength = Math.hypot(width - 2 * left, rise),
      holeGap = rowLength / 32.5,
      startStub = 2.7 * holeGap,
      turnLength = (Math.PI * gap) / 2;
    centreLine = measuredLine(hillCentreLine(left, width - left, bottomY, rise, gap, startStub));
    alongOf = score =>
      score >= GOAL
        ? centreLine.length
        : score < 1
          ? startStub - (score < 0 ? 2.3 : 1.3) * holeGap
          : startStub +
            Math.floor((score - 1) / 30) * (rowLength + turnLength) +
            ((score - 1) % 30) * holeGap +
            Math.floor(((score - 1) % 30) / 5) * 0.7 * holeGap;
    hillHoleGap = holeGap;
    gaps = {
      count: 3,
      size: gap - 2 * halfBand,
      at: (i, share) => {
        const oneSide = centreLine.pointAt(startStub + i * (rowLength + turnLength) + share * rowLength),
          otherSide = centreLine.pointAt(
            startStub + (i + 1) * (rowLength + turnLength) + (1 - share) * rowLength
          );
        return [(oneSide[0] + otherSide[0]) / 2, (oneSide[1] + otherSide[1]) / 2];
      }
    };
  }
  const laneWidth = halfSpacing * 1.6,
    halfBand = (trackCount - 1) * halfSpacing + laneWidth / 2,
    holeGap = hillHoleGap || centreLine.length / 140.9,
    leadIn = 3.2 * holeGap,
    finishTail = 2.6 * holeGap;
  alongOf =
    alongOf ||
    (score =>
      score >= 1
        ? leadIn + (score - 1) * holeGap + Math.floor((score - 1) / 5) * 0.7 * holeGap
        : leadIn - (score < 0 ? 2.3 : 1.3) * holeGap);
  // each track sits to one side of the centre line. Near the finish they come together
  const sideOffset = track => (track * 2 - (trackCount - 1)) * halfSpacing,
    sideOffsetAt = (track, along) =>
      sideOffset(track) * Math.max(0, Math.min(1, (centreLine.length - along) / (finishTail * 0.85)));
  const pieces = Math.ceil(centreLine.length / 3),
    trackLines = tracks.map(track => {
      const points = [],
        lengthTo = [0];
      for (let i = 0; i <= pieces; i++) {
        const along = (centreLine.length * i) / pieces;
        points.push(centreLine.pointAt(along, sideOffsetAt(track, along)));
        if (i)
          lengthTo.push(
            lengthTo[i - 1] + Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1])
          );
      }
      return { path: 'M' + points.map(fixed).join('L'), lengthTo };
    });
  const holes = tracks.flatMap(track =>
      Array.from({ length: 122 }, (_, j) => centreLine.pointAt(alongOf(j - 1), sideOffset(track)))
    ),
    holeRadius = Math.min(holeGap * 0.3, laneWidth * 0.27),
    pegRadius = Math.max(7.5, Math.min(laneWidth * 0.64, 15)),
    finish = centreLine.pointAt(centreLine.length);
  // where a number or a word goes beside the track at this distance: inside the loop, below a row of the hill
  const labelSpot = (along, extra) => {
    const oneSide = centreLine.pointAt(along, halfBand + extra),
      otherSide = centreLine.pointAt(along, -halfBand - extra),
      onLine = centreLine.pointAt(along),
      distanceA = Math.hypot(oneSide[0] - width / 2, oneSide[1] - height / 2),
      distanceB = Math.hypot(otherSide[0] - width / 2, otherSide[1] - height / 2),
      point =
        shape === 'loop'
          ? distanceA < distanceB
            ? oneSide
            : otherSide
          : oneSide[1] > otherSide[1]
            ? oneSide
            : otherSide,
      outX = point[0] - onLine[0],
      outY = point[1] - onLine[1];
    return {
      point: point,
      anchor: Math.abs(outX) > Math.abs(outY) * 1.2 ? (outX > 0 ? 'start' : 'end') : 'middle'
    };
  };
  const labelText = (along, text, fontSize) => {
    let spot = labelSpot(along, 10);
    if (spot.anchor !== 'middle') spot = labelSpot(along, 5);
    return `<text x="${spot.point[0].toFixed(1)}" y="${(spot.point[1] + 4.5).toFixed(1)}" text-anchor="${spot.anchor}"${fontSize ? ` style="font-size:${fontSize}px"` : ''}>${text}</text>`;
  };
  let labels = '';
  for (let score = 10; score <= 120; score += 10)
    labels += labelText(
      alongOf(score),
      score,
      holeGap < 7 || (shape === 'hill' && trackCount === 3) ? 11 : 0
    );
  const skunkLine = (score, text) => {
    const along = alongOf(score) - holeGap * (shape === 'hill' ? 0.62 : 0.85),
      nearEnd = centreLine.pointAt(along, halfBand + 3),
      farEnd = centreLine.pointAt(along, -halfBand - 3);
    return (
      `<path d="M${fixed(nearEnd)}L${fixed(farEnd)}" stroke="var(--bg)" stroke-width="6"/><path d="M${fixed(nearEnd)}L${fixed(farEnd)}" stroke="var(--on)" stroke-width="3.4"/><path d="M${fixed(centreLine.pointAt(along, halfBand))}L${fixed(centreLine.pointAt(along, -halfBand))}" stroke="var(--cut)" stroke-width="3.4"/>` +
      (holeGap < 6.5
        ? ''
        : labelText(
            alongOf(score) +
              holeGap * (labelSpot(alongOf(score) + holeGap * 1.4, 5).anchor === 'middle' ? 3.9 : 1.4),
            text,
            11
          ))
    );
  };
  labels += skunkLine(61, 'double skunk') + skunkLine(91, 'skunk');
  labels += finishMark(
    finish,
    centreLine.pointAt(alongOf(120) + holeGap * 0.75, halfBand),
    centreLine.pointAt(alongOf(120) + holeGap * 0.75, -halfBand)
  );
  const pegMarkup = (track, i) =>
    sceneryOn() && theme().monsterPegs && !(track === 2 && pacerOn())
      ? `<g id="g${track}${i}"><rect x="${-pegRadius + 1.5}" y="${-pegRadius + 2.5}" width="${pegRadius * 2}" height="${pegRadius * 2}" rx="3" fill="#0006"/>${monsterPeg(track, pegRadius)}<text id="x${track}${i}" style="display:none"></text></g>`
      : track === 2 && pacerOn()
        ? `<g id="g${track}${i}"><circle cx="1.5" cy="2.5" r="${pegRadius + 2.5}" fill="#0006"/>${pacerToken(pegRadius + 1)}<text id="x${track}${i}"></text></g>`
        : `<g id="g${track}${i}"><circle cx="1.5" cy="2.5" r="${pegRadius + 1.5}" fill="#0006"/>${pegShape(track, pegRadius, `fill="var(--p${track})" stroke="var(--s${track})" stroke-width="2.5"`)}${shapesOn() ? '' : `<circle r="${pegRadius + 1.6}" fill="none" stroke="#12161c" stroke-width="1"/>`}<text id="x${track}${i}" y="${pegRadius * (shapesOn() && track === 2 ? 0.62 : 0.4)}" text-anchor="middle" style="font-size:${pegRadius * 1.2}px;font-weight:700;fill:var(--t${track})"></text></g>`;
  $('svg')?.remove();
  box.insertAdjacentHTML(
    'afterbegin',
    `<svg viewBox="0 0 ${width} ${height}" role="img" id="svg">${drawScenery(width, height, centreSpots, distanceText, gaps, inner)}
  <g fill="none" stroke-linejoin="round" stroke-linecap="round">${trackLines.map((line, track) => `<path d="${line.path}" stroke="var(--edge)" stroke-width="${laneWidth + 2.5}"/><path id="l${track}" d="${line.path}" stroke="var(--lane)" stroke-width="${laneWidth}"/>`).join('')}${trackLines.map((line, track) => `<path id="t${track}" d="${line.path}" stroke="var(--p${track})" stroke-width="${laneWidth}"/>`).join('')}</g>
  <circle cx="${finish[0]}" cy="${finish[1]}" r="${Math.max(laneWidth * 0.62, 9) - 1}" fill="var(--hole)" stroke="var(--on)" stroke-width="2"/><circle cx="${finish[0]}" cy="${finish[1]}" r="${Math.max(holeRadius * 1.4, 3)}" fill="var(--lane)"/>
  <path id="holes" d="${holes.map(hole => `M${(hole[0] - holeRadius).toFixed(2)} ${hole[1].toFixed(2)}a${holeRadius} ${holeRadius} 0 1 0 ${2 * holeRadius} 0a${holeRadius} ${holeRadius} 0 1 0 ${-2 * holeRadius} 0`).join('')}" fill="var(--hole)"/>
  ${labels}${tracks.map(track => pegMarkup(track, 0) + pegMarkup(track, 1)).join('')}${pacerOn() ? PACER_SCORE_TAG : ''}</svg>`
  );
  const placeOf = trackLines.map(line => score => {
    if (score >= GOAL) return line.lengthTo[pieces];
    const along = (alongOf(score) / centreLine.length) * pieces,
      i = Math.floor(along);
    return line.lengthTo[i] + (line.lengthTo[Math.min(pieces, i + 1)] - line.lengthTo[i]) * (along - i);
  });
  drawnBoard = { placeOf, tracks: trackCount, pegRadius, width, height, inner };
  // for the checks: how far each track's place for a score is from that score's hole. It should be next to nothing
  box.geo = score =>
    tracks.map(track => {
      const point = $('l' + track).getPointAtLength(placeOf[track](score)),
        hole = holes[track * 122 + score + 1];
      return Math.hypot(point.x - hole[0], point.y - hole[1]);
    });
  if (sceneryOn() && theme().monsterPegs) $('t' + tracks[0]).before($('holes'));
  showDistanceToGo(gameNow());
  movePegs(false, afterMove);
}
//
// ---- the pegs ----
// Put each peg where shownPegPlaces says. The front peg is full size and carries the letter, the back one is half size
function paintPegs(now) {
  for (const track of now.pegs.keys()) {
    const line = $('l' + track),
      front = now.k[track] % 2;
    $('t' + track).setAttribute('stroke-dasharray', Math.max(...shownPegPlaces[track]) + ' 99999');
    for (const peg of [0, 1]) {
      const point = line.getPointAtLength(shownPegPlaces[track][peg]);
      $('g' + track + peg).setAttribute(
        'transform',
        `translate(${point.x} ${point.y}) scale(${(peg === front ? 1 : 0.5) * (pegLift[track + '' + peg] || 1)})`
      );
      $('g' + track + peg).classList.toggle('bk', peg !== front);
      $('x' + track + peg).textContent = peg === front && !(track === 2 && pacerOn()) ? pegLetter(track) : '';
    }
    const frontPeg = $('g' + track + front),
      backPeg = $('g' + track + (1 - front));
    if (backPeg.compareDocumentPosition(frontPeg) & 2) backPeg.after(frontPeg);
  }
  // the pacer's score rides beside its token, on the side away from the players' lanes
  const pacerTag = $('pzT');
  if (pacerTag && pacerOn() && now.pegs[2]) {
    const pacerLine = $('l2'),
      pathLength = pacerLine.getTotalLength(),
      along = shownPegPlaces[2][now.k[2] % 2],
      point = pacerLine.getPointAtLength(along),
      justBefore = pacerLine.getPointAtLength(Math.max(0, along - 3)),
      justAfter = pacerLine.getPointAtLength(Math.min(pathLength, along + 3)),
      stepLength = Math.hypot(justAfter.x - justBefore.x, justAfter.y - justBefore.y) || 1,
      normalX = -(justAfter.y - justBefore.y) / stepLength,
      normalY = (justAfter.x - justBefore.x) / stepLength;
    const otherTrackPoint = $('l1').getPointAtLength((along / pathLength) * $('l1').getTotalLength()),
      text = String(now.pace),
      tagWidth = 11 + text.length * 7.4,
      tagDistance = drawnBoard.pegRadius + 13,
      sideSign =
        (point.x + normalX * tagDistance - otherTrackPoint.x) ** 2 +
          (point.y + normalY * tagDistance - otherTrackPoint.y) ** 2 >=
        (point.x - normalX * tagDistance - otherTrackPoint.x) ** 2 +
          (point.y - normalY * tagDistance - otherTrackPoint.y) ** 2
          ? 1
          : -1;
    const tagX = Math.max(
        tagWidth / 2 + 2,
        Math.min(
          drawnBoard.width - tagWidth / 2 - 2,
          point.x + sideSign * normalX * (tagDistance + (Math.abs(normalX) > 0.5 ? tagWidth / 2 - 9 : 0))
        )
      ),
      tagY = Math.max(11, Math.min(drawnBoard.height - 11, point.y + sideSign * normalY * tagDistance));
    pacerTag.setAttribute('transform', `translate(${tagX.toFixed(1)} ${tagY.toFixed(1)})`);
    pacerTag.firstChild.setAttribute('x', -tagWidth / 2);
    pacerTag.firstChild.setAttribute('width', tagWidth);
    pacerTag.lastChild.textContent = text;
    pacerTag.setAttribute('aria-label', `${pacerName()} on ${text}`);
  }
}
// Move the pegs to where the game now puts them. animate: they hop there, otherwise they jump. whenDone runs once
// they have landed
function movePegs(animate, whenDone) {
  cancelAnimationFrame(moveFrame);
  afterMove = whenDone;
  if (!drawnBoard) return;
  if (drawnBoard.tracks !== trackNumbers().length) {
    boardIsWide = null;
    return drawBoard();
  }
  const finishMove = () => {
    afterMove = null;
    whenDone?.();
  };
  pegLift = {};
  const now = gameNow(),
    targets = now.pegs.map((pair, track) => pair.map(drawnBoard.placeOf[track]));
  $('svg').setAttribute(
    'aria-label',
    sideNumbers()
      .map(track => `${sideName(track)} at ${now.score[track]}`)
      .join(', ') + ', first to 121'
  );
  if (
    !animate ||
    shownPegPlaces.length !== targets.length ||
    matchMedia('(prefers-reduced-motion:reduce)').matches
  ) {
    shownPegPlaces = targets;
    paintPegs(now);
    finishMove();
    return;
  }
  // a peg that scores runs up to the old front peg, then hops one hole at a time; anything else (undo) just slides
  const pegMoves = targets.map((pair, track) =>
    pair.map((target, peg) => {
      const shownAt = shownPegPlaces[track][peg],
        score = now.pegs[track][peg],
        otherPegScore = now.pegs[track][1 - peg];
      if (Math.abs(target - shownAt) < 0.5) return null;
      if (peg !== now.k[track] % 2 || target < shownAt || score <= otherPegScore)
        return {
          duration: Math.min(700, 300 + Math.abs(target - shownAt) * 1.5),
          placeAt: progress => [
            shownAt +
              (target - shownAt) *
                (progress < 0.5 ? 2 * progress * progress : 1 - (2 - 2 * progress) ** 2 / 2),
            1
          ]
        };
      const placeOfHole = drawnBoard.placeOf[track],
        hopStart = Math.max(shownAt, placeOfHole(otherPegScore)),
        stops = [hopStart];
      for (let hole = otherPegScore + 1; hole <= score; hole++)
        if (placeOfHole(hole) > hopStart + 0.5) stops.push(placeOfHole(hole));
      const runTime = hopStart > shownAt + 0.5 ? 260 : 0,
        hopTime = Math.max(42, Math.min(150, 1150 / (stops.length - 1))),
        duration = runTime + hopTime * (stops.length - 1);
      return {
        duration,
        placeAt: progress => {
          const time = progress * duration;
          if (time < runTime) return [shownAt + ((hopStart - shownAt) * time) / runTime, 1];
          const hops = (time - runTime) / hopTime,
            hopIndex = Math.min(stops.length - 2, Math.floor(hops)),
            hopShare = Math.min(1, hops - hopIndex);
          return [
            stops[hopIndex] + (stops[hopIndex + 1] - stops[hopIndex]) * hopShare,
            1 + 0.32 * Math.sin(Math.PI * hopShare)
          ];
        }
      };
    })
  );
  let startTime;
  const frame = time => {
    startTime ??= time;
    let busy = false;
    pegLift = {};
    pegMoves.forEach((pair, track) =>
      pair.forEach((pegMove, peg) => {
        if (!pegMove) return;
        const progress = Math.min(1, (time - startTime) / pegMove.duration);
        if (progress < 1) busy = true;
        const [target, lift] = pegMove.placeAt(progress);
        shownPegPlaces[track][peg] = progress < 1 ? target : targets[track][peg];
        if (progress < 1 && lift !== 1) pegLift[track + '' + peg] = lift;
      })
    );
    paintPegs(now);
    if (busy) moveFrame = requestAnimationFrame(frame);
    else finishMove();
  };
  moveFrame = requestAnimationFrame(frame);
}
// on a theme that shows it: how far the leader has to go
const showDistanceToGo = now => {
  if ($('heroT'))
    $('heroT').textContent =
      now.won >= 0
        ? 'Finished'
        : now.out
          ? 'Counting out'
          : `${GOAL - Math.max(...now.score)} to the finish line`;
};
