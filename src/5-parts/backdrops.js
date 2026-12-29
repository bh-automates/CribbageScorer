// The backdrop behind the track, one drawing per theme. The name is the theme's name in 3-tables/themes.js.
// Each is handed the size of the board and the shared brushes: random gives the next number, from 0 to 1, of a fixed
// scatter (so a theme looks the same every time), whole a whole number up to a limit, dots a field of dots, ridge a
// line of hills, pines a wood. ground is how far down the board the ground starts, as a share of its height.
// The long lines are drawings written as text.
const BACKDROPS = {
  classic({ width, height, random, whole, dots, ridge, pines }) {
    let drawing = '';
    drawing +=
      dots(Math.round((width * height) / 1300), '#fff', 1.2) +
      ridge(height * 0.96, height * 0.12, 6, '#0c1230');
    return drawing;
  },
  hike({ width, height, random, whole, dots, ridge, pines }) {
    let drawing = '';
    const ground = groundLine();
    drawing +=
      `<circle cx="${width * 0.12}" cy="${height * 0.14}" r="${Math.min(width, height) * 0.09}" fill="#ffe07a"/><circle cx="${width * 0.12}" cy="${height * 0.14}" r="${Math.min(width, height) * 0.14}" fill="#ffe07a" opacity=".3"/>` +
      ridge(height * (ground - 0.2), height * 0.32, 3, '#8fb0cc') +
      ridge(height * ground, height * 0.2, 5, '#6dbb63') +
      `<rect y="${height * (ground + 0.04)}" width="${width}" height="${height}" fill="#57a852"/><path d="M${width * 0.1} ${height}Q${width * 0.4} ${height * (ground + 0.3)} ${width * 0.55} ${height * (ground + 0.12)}T${width * 0.8} ${height * (ground + 0.02)}" stroke="#d9c08a" stroke-width="${Math.max(6, height * 0.03)}" fill="none" stroke-linecap="round" opacity=".8"/>`;
    return drawing;
  },
  camp({ width, height, random, whole, dots, ridge, pines }) {
    let drawing = '';
    const ground = groundLine();
    drawing +=
      dots(Math.round((width * height) / 2400), '#ffe9c4', 1.1, ground - 0.06) +
      ridge(height * ground, height * 0.16, 7, '#1a1622') +
      ridge(height * (ground + 0.02), height * 0.07, 13, '#0f1a12') +
      `<rect y="${height * ground}" width="${width}" height="${height}" fill="#17241a"/><ellipse cx="${width * 0.46}" cy="${height * (ground + (1 - ground) * 0.55)}" rx="${width * 0.3}" ry="${height * (1 - ground) * 0.34}" fill="#2a3524"/><ellipse cx="${width * 0.46}" cy="${height * (ground + (1 - ground) * 0.55)}" rx="${width * 0.16}" ry="${height * (1 - ground) * 0.2}" fill="#f47a20" opacity=".13"/>`;
    return drawing;
  },
  cabin({ width, height, random, whole, dots, ridge, pines }) {
    let drawing = '';
    const ground = groundLine(),
      waterLine = ground - 0.17,
      sunX = width * 0.68;
    drawing +=
      `<circle cx="${sunX}" cy="${height * waterLine}" r="${Math.min(width, height) * 0.2}" fill="#ffd27a" opacity=".35"/><circle cx="${sunX}" cy="${height * waterLine}" r="${Math.min(width, height) * 0.12}" fill="#ffe29a"/>` +
      ridge(height * waterLine, height * 0.2, 4, '#4b3a78') +
      ridge(height * waterLine, height * 0.1, 7, '#3a2c60') +
      `<rect y="${height * waterLine}" width="${width}" height="${height * 0.2}" fill="#2f78b8"/><rect y="${height * waterLine}" width="${width}" height="${height * 0.025}" fill="#7fc0e8" opacity=".7"/>` +
      Array.from(
        { length: 6 },
        (_, index) =>
          `<path d="M${(sunX - 18 - index * 4 + random() * 10).toFixed(0)} ${(height * (waterLine + 0.035 + index * 0.022)).toFixed(0)}h${(30 + index * 6 + random() * 10).toFixed(0)}" stroke="#ffd9a0" stroke-width="2.5" opacity=".8" stroke-linecap="round"/>`
      ).join('') +
      Array.from(
        { length: Math.round(width / 40) },
        () =>
          `<path d="M${whole(width)} ${whole(height * 0.13, height * (waterLine + 0.03))}q5-3 10 0t10 0" stroke="#bfe0f5" stroke-width="1.5" fill="none" opacity=".5"/>`
      ).join('') +
      `<path d="M0 ${height * ground}Q${width * 0.3} ${height * (ground - 0.035)} ${width * 0.6} ${height * ground}T${width} ${height * (ground - 0.02)}V${height}H0Z" fill="#2f6a3f"/><path d="M0 ${height * (ground + 0.12)}Q${width * 0.4} ${height * (ground + 0.06)} ${width} ${height * (ground + 0.14)}V${height}H0Z" fill="#285a36"/>`;
    return drawing;
  },
  race({ width, height, random, whole, dots, ridge, pines }) {
    let drawing = '';
    drawing +=
      `<path d="M0 4H${width}M0 ${height - 4}H${width}" stroke="#d22c22" stroke-width="8"/><path d="M0 4H${width}M0 ${height - 4}H${width}" stroke="#fff" stroke-width="8" stroke-dasharray="18 18"/>` +
      dots(Math.round((width * height) / 2200), '#0b0d10', 2.4);
    return drawing;
  },
  golf({ width, height, random, whole, dots, ridge, pines }) {
    let drawing = '';
    drawing +=
      Array.from({ length: Math.ceil(width / 44) }, (_, index) =>
        index % 2 ? '' : `<rect x="${index * 44}" width="44" height="${height}" fill="#fff" opacity=".05"/>`
      ).join('') + dots(Math.round((width * height) / 5200), '#215c33', 16);
    return drawing;
  },
  snow({ width, height, random, whole, dots, ridge, pines }) {
    let drawing = '';
    const ground = groundLine();
    drawing +=
      ridge(height * (ground + 0.02), height * 0.14, 4, '#cfe2f1') +
      `<ellipse cx="${width * 0.22}" cy="${height * (ground + 0.3)}" rx="${width * 0.55}" ry="${height * 0.3}" fill="#fff"/><ellipse cx="${width * 0.8}" cy="${height * (ground + 0.34)}" rx="${width * 0.5}" ry="${height * 0.38}" fill="#f6fbff"/><rect y="${height * (ground + 0.05)}" width="${width}" height="${height}" fill="#fff"/>` +
      dots(Math.round((width * height) / 1800), '#fff', 1.9);
    return drawing;
  },
  game({ width, height, random, whole, dots, ridge, pines }) {
    let drawing = '';
    drawing +=
      Array.from({ length: Math.round(height / 11) }, (_, index) => {
        const y = index * 11 + random() * 6;
        return `<path d="M0 ${y.toFixed(0)}C${width * 0.3} ${(y + random() * 14 - 7).toFixed(0)} ${width * 0.6} ${(y + random() * 14 - 7).toFixed(0)} ${width} ${(y + random() * 8 - 4).toFixed(0)}" stroke="#2c1608" stroke-width="${(1 + random() * 1.6).toFixed(1)}" fill="none" opacity=".45"/>`;
      }).join('') +
      `<ellipse cx="${width * 0.5}" cy="${height * 0.45}" rx="${width * 0.5}" ry="${height * 0.5}" fill="#f2b05e" opacity=".08"/>`;
    return drawing;
  },
  regatta({ width, height, random, whole, dots, ridge, pines }) {
    let drawing = '';
    drawing +=
      `<circle cx="${width * 0.86}" cy="${height * 0.1}" r="${Math.min(width, height) * 0.09}" fill="#ffd98a" opacity=".85"/>` +
      Array.from(
        { length: Math.round((width * height) / 2600) },
        () =>
          `<path d="M${whole(width)} ${whole(height)}q5-5 10 0t10 0" stroke="#9fd0ee" stroke-width="1.8" fill="none" opacity=".45"/>`
      ).join('');
    return drawing;
  },
  woods({ width, height, random, whole, dots, ridge, pines }) {
    let drawing = '';
    drawing +=
      `<path d="M${width * 0.55} 0L${width * 0.2} ${height}H${width * 0.38}L${width * 0.62} 0ZM${width * 0.75} 0L${width * 0.55} ${height}H${width * 0.7}L${width * 0.82} 0Z" fill="#f4f0b0" opacity=".06"/>` +
      pines(Math.round((width * height) / 3800), '#1b3325', 1.2) +
      pines(Math.round((width * height) / 6000), '#28492f', 1) +
      dots(Math.round(width / 40), '#e8f2a0', 1.5);
    return drawing;
  },
  thanks({ width, height, random, whole, dots, ridge, pines }) {
    let drawing = '';
    const ground = groundLine(),
      leafColours = ['#c8401e', '#e8730c', '#f5a623', '#a8501e', '#d9a01c'];
    drawing +=
      `<circle cx="${width * 0.84}" cy="${height * 0.16}" r="${Math.min(width, height) * 0.09}" fill="#fff6d0"/>` +
      Array.from({ length: Math.ceil(width / (Math.min(width, height) * 0.15)) + 1 }, (_, index) => {
        const shortSide = Math.min(width, height),
          x = index * shortSide * 0.15 + random() * shortSide * 0.04,
          treeRadius = shortSide * (0.065 + random() * 0.055);
        return `<rect x="${(x - 2).toFixed(0)}" y="${(height * ground - treeRadius).toFixed(0)}" width="4" height="${treeRadius.toFixed(0)}" fill="#6b4a2c"/><circle cx="${x.toFixed(0)}" cy="${(height * ground - treeRadius * 1.4).toFixed(0)}" r="${treeRadius.toFixed(0)}" fill="${leafColours[index % 5]}"/>`;
      }).join('') +
      `<rect y="${height * ground}" width="${width}" height="${height}" fill="#d8b44a"/><rect y="${height * ground}" width="${width}" height="${height * 0.05}" fill="#b9d46a"/>` +
      Array.from(
        { length: 7 },
        (_, index) =>
          `<path d="M0 ${(height * (ground + 0.09 + index * index * 0.012 + index * 0.03)).toFixed(0)}H${width}" stroke="#c19a34" stroke-width="2" opacity=".7"/>`
      ).join('') +
      Array.from({ length: 26 }, () => {
        const x = +whole(width),
          y = +whole(height * 0.98),
          colour = leafColours[Math.floor(random() * 5)],
          leafScale = (((0.7 + random() * 0.7) * Math.min(width, height)) / 240).toFixed(2);
        return `<path d="M0-8C7-6 8 1 0 9-8 1-7-6 0-8ZM0 9v5" fill="${colour}" stroke="${colour}" stroke-width="1" transform="translate(${x} ${y}) rotate(${whole(360)}) scale(${leafScale})"/>`;
      }).join('');
    return drawing;
  },
  xmas({ width, height, random, whole, dots, ridge, pines }) {
    let drawing = '';
    const ground = groundLine();
    drawing +=
      ridge(height * (ground + 0.02), height * 0.16, 5, '#1d3a68') +
      `<ellipse cx="${width * 0.25}" cy="${height * (ground + 0.3)}" rx="${width * 0.6}" ry="${height * 0.3}" fill="#fff"/><ellipse cx="${width * 0.82}" cy="${height * (ground + 0.34)}" rx="${width * 0.5}" ry="${height * 0.36}" fill="#eef5fb"/><rect y="${height * (ground + 0.05)}" width="${width}" height="${height}" fill="#fff"/>` +
      dots(Math.round((width * height) / 1500), '#fff', 1.6) +
      Array.from(
        { length: Math.round(width / 26) },
        (_, index) =>
          `<circle cx="${13 + index * 26}" cy="${7 + Math.sin(index * 1.3) * 3}" r="3.4" fill="${['#e23b3b', '#f5c542', '#4aa3e0', '#5fbf6b'][index % 4]}"/>`
      ).join('');
    return drawing;
  },
  easter({ width, height, random, whole, dots, ridge, pines }) {
    let drawing = '';
    drawing +=
      [
        ['#f4b6c8', 0],
        ['#f5d76e', 1],
        ['#8fd07a', 2],
        ['#7cc6e8', 3]
      ]
        .map(
          ([colour, index]) =>
            `<path d="M${width * 0.12 + index * 7} ${height * (groundLine() + 0.04)}A${width * 0.38 - index * 7} ${width * 0.38 - index * 7} 0 0 1 ${width * 0.88 - index * 7} ${height * (groundLine() + 0.04)}" stroke="${colour}" stroke-width="7" fill="none" opacity=".75"/>`
        )
        .join('') +
      `<circle cx="${width * 0.1}" cy="${height * 0.14}" r="${Math.min(width, height) * 0.08}" fill="#ffe07a"/><ellipse cx="${width * 0.5}" cy="${height * (groundLine() + 0.55)}" rx="${width * 0.8}" ry="${height * 0.6}" fill="#8fd07a"/><ellipse cx="${width * 0.1}" cy="${height * (groundLine() + 0.48)}" rx="${width * 0.5}" ry="${height * 0.45}" fill="#a2db8c"/><rect y="${height * (groundLine() + 0.3)}" width="${width}" height="${height}" fill="#8fd07a"/>` +
      dots(Math.round((width * height) / 6000), '#f4b6c8', 2.8) +
      dots(Math.round((width * height) / 7000), '#fff', 2.4) +
      dots(Math.round((width * height) / 8000), '#f5d76e', 2.6);
    return drawing;
  },
  july({ width, height, random, whole, dots, ridge, pines }) {
    let drawing = '';
    const colours = ['#e23b3b', '#f3f4f6', '#4aa3e0', '#f5c542'],
      burst = (cx, cy, radius, colour, secondColour) =>
        `<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${(radius * 1.1).toFixed(1)}" fill="${colour}" opacity=".1"/>` +
        Array.from({ length: 14 }, (_, index) => {
          const angle = (index * Math.PI) / 7,
            reach = index % 2 ? 1 : 0.72;
          return `<path d="M${(cx + radius * 0.28 * Math.cos(angle)).toFixed(1)} ${(cy + radius * 0.28 * Math.sin(angle)).toFixed(1)}L${(cx + radius * reach * Math.cos(angle)).toFixed(1)} ${(cy + radius * reach * Math.sin(angle)).toFixed(1)}" stroke="${index % 2 ? colour : secondColour}" stroke-width="2.6" stroke-linecap="round"/>`;
        }).join(''),
      radius = Math.min(width, height) * 0.15,
      burstCount = width < 500 ? 5 : 7;
    drawing +=
      dots(Math.round((width * height) / 2400), '#fff', 1.1, 0.7) +
      Array.from({ length: burstCount }, (_, index) =>
        burst(
          (width * (index + 0.5)) / burstCount + (random() - 0.5) * width * 0.06,
          height * (0.1 + random() * (groundLine() - 0.32)),
          radius * (0.7 + random() * 0.6),
          colours[index % 4],
          colours[(index + 1) % 4]
        )
      ).join('') +
      (() => {
        const ground = groundLine(),
          waterLine = ground - 0.13;
        return (
          ridge(height * waterLine, height * 0.06, 12, '#0a1a2a') +
          `<rect y="${height * waterLine}" width="${width}" height="${height * 0.15}" fill="#10265a"/>` +
          Array.from(
            { length: burstCount * 3 },
            (_, index) =>
              `<path d="M${whole(width)} ${(height * (waterLine + 0.015 + random() * 0.1)).toFixed(0)}h${whole(26, 10)}" stroke="${colours[index % 4]}" stroke-width="2" opacity=".55" stroke-linecap="round"/>`
          ).join('') +
          `<path d="M0 ${height * ground}Q${width * 0.3} ${height * (ground - 0.03)} ${width * 0.6} ${height * ground}T${width} ${height * (ground - 0.02)}V${height}H0Z" fill="#12301f"/>`
        );
      })();
    return drawing;
  },
  beach({ width, height, random, whole, dots, ridge, pines }) {
    let drawing = '';
    const ground = groundLine();
    drawing +=
      `<circle cx="${width * 0.84}" cy="${height * 0.14}" r="${Math.min(width, height) * 0.1}" fill="#ffe07a"/><circle cx="${width * 0.84}" cy="${height * 0.14}" r="${Math.min(width, height) * 0.16}" fill="#ffe07a" opacity=".3"/><rect y="${height * (ground - 0.2)}" width="${width}" height="${height * 0.24}" fill="#2f9fd0"/><rect y="${height * (ground - 0.2)}" width="${width}" height="${height * 0.04}" fill="#1f86b8"/>` +
      Array.from(
        { length: Math.round(width / 34) },
        () =>
          `<path d="M${whole(width)} ${whole(height * 0.13, height * (ground - 0.15))}q5-4 10 0t10 0" stroke="#fff" stroke-width="1.8" fill="none" opacity=".6"/>`
      ).join('') +
      `<path d="M0 ${height * ground}Q${width * 0.25} ${height * (ground - 0.04)} ${width * 0.5} ${height * ground}T${width} ${height * (ground - 0.01)}V${height}H0Z" fill="#f2dfa7"/><path d="M0 ${height * ground}Q${width * 0.25} ${height * (ground - 0.04)} ${width * 0.5} ${height * ground}T${width} ${height * (ground - 0.01)}" stroke="#fff" stroke-width="4" fill="none" opacity=".8"/>` +
      dots(Math.round((width * height) / 6000), '#e3c98a', 1.6);
    return drawing;
  },
  lake({ width, height, random, whole, dots, ridge, pines }) {
    let drawing = '';
    drawing +=
      `<circle cx="${width * 0.12}" cy="${height * 0.1}" r="${Math.min(width, height) * 0.08}" fill="#ffe07a"/>` +
      ridge(height * 0.13, height * 0.1, 16, '#2f7a4a') +
      `<rect y="${height * 0.13}" width="${width}" height="${height * 0.87}" fill="url(#sk)"/><rect y="${height * 0.13}" width="${width}" height="4" fill="#e9d8a6" opacity=".7"/>` +
      Array.from(
        { length: Math.round((width * height) / 3200) },
        () =>
          `<path d="M${whole(width)} ${whole(height * 0.8, height * 0.18)}q5-4 10 0t10 0" stroke="#d7f0fb" stroke-width="1.6" fill="none" opacity=".5"/>`
      ).join('');
    return drawing;
  },
  bar({ width, height, random, whole, dots, ridge, pines }) {
    let drawing = '';
    const brickWidth = 44,
      brickHeight = 20,
      floorY = height * 0.76,
      tube = (pathText, colour) =>
        `<path d="${pathText}" stroke="${colour}" stroke-width="11" fill="none" opacity=".28" stroke-linecap="round" stroke-linejoin="round"/><path d="${pathText}" stroke="${colour}" stroke-width="3.5" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`;
    drawing +=
      `<g stroke="#3f2760" stroke-width="1.5" opacity=".8">${Array.from({ length: Math.ceil(floorY / brickHeight) + 1 }, (_, row) => `<path d="M0 ${row * brickHeight}H${width}"/>` + Array.from({ length: Math.ceil(width / brickWidth) + 1 }, (_, index) => `<path d="M${index * brickWidth + ((row % 2) * brickWidth) / 2} ${row * brickHeight}v${brickHeight}"/>`).join('')).join('')}</g>` +
      tube(`M${width * 0.04} ${height * 0.08}H${width * 0.96}`, '#ff3fa4') +
      tube(`M${width * 0.04} ${floorY - 6}H${width * 0.96}`, '#00e5ff') +
      `<rect y="${floorY}" width="${width}" height="${height - floorY}" fill="#120a22"/><g fill="#3a2460">${Array.from({ length: Math.ceil((height - floorY) / 16) + 1 }, (_, row) => Array.from({ length: Math.ceil(width / 32) + 1 }, (_, index) => `<rect x="${index * 32 + (row % 2) * 16}" y="${(floorY + row * 16).toFixed(0)}" width="16" height="16"/>`).join('')).join('')}</g>`;
    return drawing;
  },
  arena({ width, height, random, whole, dots, ridge, pines }) {
    let drawing = '';
    const colours = ['#ff3fa4', '#00e5ff', '#f5e642', '#ffffff', '#7dff5a'],
      lightCount = Math.max(5, Math.min(9, Math.round(width / 70))),
      speaker = (x, speakerWidth) => {
        const speakerHeight = height * 0.62,
          y = height - speakerHeight - 6;
        return (
          `<rect x="${x}" y="${y}" width="${speakerWidth}" height="${speakerHeight}" rx="4" fill="#0b0b12" stroke="#cfd4dc" stroke-width="2"/>` +
          [0, 1, 2]
            .map(
              index =>
                `<circle cx="${x + speakerWidth / 2}" cy="${y + (speakerHeight * (index + 0.5)) / 3}" r="${Math.min(speakerWidth * 0.36, speakerHeight / 7)}" fill="#23232e" stroke="#cfd4dc" stroke-width="2.5"/><circle cx="${x + speakerWidth / 2}" cy="${y + (speakerHeight * (index + 0.5)) / 3}" r="${Math.min(speakerWidth * 0.12, speakerHeight / 20)}" fill="#8a8f99"/>`
            )
            .join('')
        );
      };
    drawing +=
      Array.from({ length: lightCount }, (_, index) => {
        const x = (width * (index + 0.5)) / lightCount,
          colour = colours[index % 5],
          beamFoot = (width * (((index * 3) % lightCount) + 0.5)) / lightCount;
        return `<path d="M${x} 12L${beamFoot - width * 0.07} ${height}H${beamFoot + width * 0.07}Z" fill="${colour}" opacity=".3"/>`;
      }).join('') +
      `<ellipse cx="${width / 2}" cy="${height}" rx="${width * 0.6}" ry="${height * 0.3}" fill="#ff3fa4" opacity=".35"/>` +
      dots(Math.round((width * height) / 3200), '#fff', 1.2, 0.5) +
      `<path d="M0 10H${width}" stroke="#3a3a46" stroke-width="9"/><path d="M0 10H${width}" stroke="#8a8f99" stroke-width="2" stroke-dasharray="10 8"/>` +
      Array.from({ length: lightCount }, (_, index) => {
        const x = (width * (index + 0.5)) / lightCount,
          colour = colours[index % 5];
        return `<circle cx="${x}" cy="13" r="13" fill="${colour}" opacity=".35"/><circle cx="${x}" cy="13" r="6.500" fill="${colour}"/><circle cx="${x}" cy="13" r="2.5" fill="#fff"/>`;
      }).join('') +
      speaker(4, Math.min(width * 0.1, 46)) +
      speaker(width - 4 - Math.min(width * 0.1, 46), Math.min(width * 0.1, 46)) +
      `<g fill="#07051a">${Array.from({ length: Math.ceil(width / 15) + 1 }, (_, index) => {
        const x = index * 15,
          y = height - 7 - random() * 9;
        return `<circle cx="${x}" cy="${y.toFixed(0)}" r="7.500"/>${random() > 0.5 ? `<path d="M${x - 4} ${y.toFixed(0)}l-5-15M${x + 4} ${y.toFixed(0)}l5-15" stroke="#07051a" stroke-width="3.5" stroke-linecap="round"/>` : ''}`;
      }).join('')}<rect y="${height - 5}" width="${width}" height="5"/></g>`;
    return drawing;
  },
  casino({ width, height, random, whole, dots, ridge, pines }) {
    let drawing = '';
    drawing += `<g fill="#0d3f26">${Array.from({ length: Math.round((width * height) / 2200) }, () => {
      const x = +whole(width),
        y = +whole(height);
      return `<path d="M${x} ${y - 7}l6 7-6 7-6-7Z"/>`;
    }).join(
      ''
    )}</g><rect x="5" y="5" width="${width - 10}" height="${height - 10}" rx="12" fill="none" stroke="#3b2314" stroke-width="8"/><rect x="5" y="5" width="${width - 10}" height="${height - 10}" rx="12" fill="none" stroke="#ffe07a" stroke-width="5" stroke-dasharray="0 16" stroke-linecap="round"/><rect x="5" y="5" width="${width - 10}" height="${height - 10}" rx="12" fill="none" stroke="#e23b3b" stroke-width="5" stroke-dasharray="0 16" stroke-dashoffset="8" stroke-linecap="round"/>`;
    return drawing;
  },
  arcade({ width, height, random, whole, dots, ridge, pines }) {
    let drawing = '';
    drawing +=
      dots(Math.round((width * height) / 1800), '#fff', 1.3, 0.5) +
      `<g stroke="#ff3fa4" stroke-width="1.5" opacity=".4">${Array.from({ length: 15 }, (_, index) => `<path d="M${width / 2 + (index - 7) * width * 0.03} ${height * 0.52}L${width / 2 + (index - 7) * width * 0.22} ${height}"/>`).join('')}${Array.from({ length: 8 }, (_, index) => `<path d="M0 ${(height * 0.52 + height * 0.48 * Math.pow((index + 1) / 8, 1.8)).toFixed(1)}H${width}"/>`).join('')}</g><path d="M0 ${height * 0.52}H${width}" stroke="#19e3b1" stroke-width="2" opacity=".7"/>`;
    return drawing;
  }
};
