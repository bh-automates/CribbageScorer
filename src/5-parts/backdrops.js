// The backdrop behind the track, one drawing per theme. The name is the theme's name in 3-tables/themes.js.
// Each is handed the size of the board and the shared brushes: q gives the next number of a fixed scatter (so a theme
// looks the same every time), n a place along a length, dots a field of dots, ridge a line of hills, pines a wood.
const BACKDROPS = {
  classic({ W, H, q, n, dots, ridge, pines }) {
    let o = '';
    o += dots(Math.round((W * H) / 1300), '#fff', 1.2) + ridge(H * 0.96, H * 0.12, 6, '#0c1230');
    return o;
  },
  hike({ W, H, q, n, dots, ridge, pines }) {
    let o = '';
    const g = groundLine();
    o +=
      `<circle cx="${W * 0.12}" cy="${H * 0.14}" r="${Math.min(W, H) * 0.09}" fill="#ffe07a"/><circle cx="${W * 0.12}" cy="${H * 0.14}" r="${Math.min(W, H) * 0.14}" fill="#ffe07a" opacity=".3"/>` +
      ridge(H * (g - 0.2), H * 0.32, 3, '#8fb0cc') +
      ridge(H * g, H * 0.2, 5, '#6dbb63') +
      `<rect y="${H * (g + 0.04)}" width="${W}" height="${H}" fill="#57a852"/><path d="M${W * 0.1} ${H}Q${W * 0.4} ${H * (g + 0.3)} ${W * 0.55} ${H * (g + 0.12)}T${W * 0.8} ${H * (g + 0.02)}" stroke="#d9c08a" stroke-width="${Math.max(6, H * 0.03)}" fill="none" stroke-linecap="round" opacity=".8"/>`;
    return o;
  },
  camp({ W, H, q, n, dots, ridge, pines }) {
    let o = '';
    const g = groundLine();
    o +=
      dots(Math.round((W * H) / 2400), '#ffe9c4', 1.1, g - 0.06) +
      ridge(H * g, H * 0.16, 7, '#1a1622') +
      ridge(H * (g + 0.02), H * 0.07, 13, '#0f1a12') +
      `<rect y="${H * g}" width="${W}" height="${H}" fill="#17241a"/><ellipse cx="${W * 0.46}" cy="${H * (g + (1 - g) * 0.55)}" rx="${W * 0.3}" ry="${H * (1 - g) * 0.34}" fill="#2a3524"/><ellipse cx="${W * 0.46}" cy="${H * (g + (1 - g) * 0.55)}" rx="${W * 0.16}" ry="${H * (1 - g) * 0.2}" fill="#f47a20" opacity=".13"/>`;
    return o;
  },
  cabin({ W, H, q, n, dots, ridge, pines }) {
    let o = '';
    const g = groundLine(),
      w = g - 0.17,
      sx = W * 0.68;
    o +=
      `<circle cx="${sx}" cy="${H * w}" r="${Math.min(W, H) * 0.2}" fill="#ffd27a" opacity=".35"/><circle cx="${sx}" cy="${H * w}" r="${Math.min(W, H) * 0.12}" fill="#ffe29a"/>` +
      ridge(H * w, H * 0.2, 4, '#4b3a78') +
      ridge(H * w, H * 0.1, 7, '#3a2c60') +
      `<rect y="${H * w}" width="${W}" height="${H * 0.2}" fill="#2f78b8"/><rect y="${H * w}" width="${W}" height="${H * 0.025}" fill="#7fc0e8" opacity=".7"/>` +
      Array.from(
        { length: 6 },
        (_, i) =>
          `<path d="M${(sx - 18 - i * 4 + q() * 10).toFixed(0)} ${(H * (w + 0.035 + i * 0.022)).toFixed(0)}h${(30 + i * 6 + q() * 10).toFixed(0)}" stroke="#ffd9a0" stroke-width="2.5" opacity=".8" stroke-linecap="round"/>`
      ).join('') +
      Array.from(
        { length: Math.round(W / 40) },
        () =>
          `<path d="M${n(W)} ${n(H * 0.13, H * (w + 0.03))}q5-3 10 0t10 0" stroke="#bfe0f5" stroke-width="1.5" fill="none" opacity=".5"/>`
      ).join('') +
      `<path d="M0 ${H * g}Q${W * 0.3} ${H * (g - 0.035)} ${W * 0.6} ${H * g}T${W} ${H * (g - 0.02)}V${H}H0Z" fill="#2f6a3f"/><path d="M0 ${H * (g + 0.12)}Q${W * 0.4} ${H * (g + 0.06)} ${W} ${H * (g + 0.14)}V${H}H0Z" fill="#285a36"/>`;
    return o;
  },
  race({ W, H, q, n, dots, ridge, pines }) {
    let o = '';
    o +=
      `<path d="M0 4H${W}M0 ${H - 4}H${W}" stroke="#d22c22" stroke-width="8"/><path d="M0 4H${W}M0 ${H - 4}H${W}" stroke="#fff" stroke-width="8" stroke-dasharray="18 18"/>` +
      dots(Math.round((W * H) / 2200), '#0b0d10', 2.4);
    return o;
  },
  golf({ W, H, q, n, dots, ridge, pines }) {
    let o = '';
    o +=
      Array.from({ length: Math.ceil(W / 44) }, (_, i) =>
        i % 2 ? '' : `<rect x="${i * 44}" width="44" height="${H}" fill="#fff" opacity=".05"/>`
      ).join('') + dots(Math.round((W * H) / 5200), '#215c33', 16);
    return o;
  },
  snow({ W, H, q, n, dots, ridge, pines }) {
    let o = '';
    const g = groundLine();
    o +=
      ridge(H * (g + 0.02), H * 0.14, 4, '#cfe2f1') +
      `<ellipse cx="${W * 0.22}" cy="${H * (g + 0.3)}" rx="${W * 0.55}" ry="${H * 0.3}" fill="#fff"/><ellipse cx="${W * 0.8}" cy="${H * (g + 0.34)}" rx="${W * 0.5}" ry="${H * 0.38}" fill="#f6fbff"/><rect y="${H * (g + 0.05)}" width="${W}" height="${H}" fill="#fff"/>` +
      dots(Math.round((W * H) / 1800), '#fff', 1.9);
    return o;
  },
  game({ W, H, q, n, dots, ridge, pines }) {
    let o = '';
    o +=
      Array.from({ length: Math.round(H / 11) }, (_, i) => {
        const y = i * 11 + q() * 6;
        return `<path d="M0 ${y.toFixed(0)}C${W * 0.3} ${(y + q() * 14 - 7).toFixed(0)} ${W * 0.6} ${(y + q() * 14 - 7).toFixed(0)} ${W} ${(y + q() * 8 - 4).toFixed(0)}" stroke="#2c1608" stroke-width="${(1 + q() * 1.6).toFixed(1)}" fill="none" opacity=".45"/>`;
      }).join('') +
      `<ellipse cx="${W * 0.5}" cy="${H * 0.45}" rx="${W * 0.5}" ry="${H * 0.5}" fill="#f2b05e" opacity=".08"/>`;
    return o;
  },
  regatta({ W, H, q, n, dots, ridge, pines }) {
    let o = '';
    o +=
      `<circle cx="${W * 0.86}" cy="${H * 0.1}" r="${Math.min(W, H) * 0.09}" fill="#ffd98a" opacity=".85"/>` +
      Array.from(
        { length: Math.round((W * H) / 2600) },
        () =>
          `<path d="M${n(W)} ${n(H)}q5-5 10 0t10 0" stroke="#9fd0ee" stroke-width="1.8" fill="none" opacity=".45"/>`
      ).join('');
    return o;
  },
  woods({ W, H, q, n, dots, ridge, pines }) {
    let o = '';
    o +=
      `<path d="M${W * 0.55} 0L${W * 0.2} ${H}H${W * 0.38}L${W * 0.62} 0ZM${W * 0.75} 0L${W * 0.55} ${H}H${W * 0.7}L${W * 0.82} 0Z" fill="#f4f0b0" opacity=".06"/>` +
      pines(Math.round((W * H) / 3800), '#1b3325', 1.2) +
      pines(Math.round((W * H) / 6000), '#28492f', 1) +
      dots(Math.round(W / 40), '#e8f2a0', 1.5);
    return o;
  },
  thanks({ W, H, q, n, dots, ridge, pines }) {
    let o = '';
    const g = groundLine(),
      lf = ['#c8401e', '#e8730c', '#f5a623', '#a8501e', '#d9a01c'];
    o +=
      `<circle cx="${W * 0.84}" cy="${H * 0.16}" r="${Math.min(W, H) * 0.09}" fill="#fff6d0"/>` +
      Array.from({ length: Math.ceil(W / (Math.min(W, H) * 0.15)) + 1 }, (_, i) => {
        const u = Math.min(W, H),
          x = i * u * 0.15 + q() * u * 0.04,
          r0 = u * (0.065 + q() * 0.055);
        return `<rect x="${(x - 2).toFixed(0)}" y="${(H * g - r0).toFixed(0)}" width="4" height="${r0.toFixed(0)}" fill="#6b4a2c"/><circle cx="${x.toFixed(0)}" cy="${(H * g - r0 * 1.4).toFixed(0)}" r="${r0.toFixed(0)}" fill="${lf[i % 5]}"/>`;
      }).join('') +
      `<rect y="${H * g}" width="${W}" height="${H}" fill="#d8b44a"/><rect y="${H * g}" width="${W}" height="${H * 0.05}" fill="#b9d46a"/>` +
      Array.from(
        { length: 7 },
        (_, i) =>
          `<path d="M0 ${(H * (g + 0.09 + i * i * 0.012 + i * 0.03)).toFixed(0)}H${W}" stroke="#c19a34" stroke-width="2" opacity=".7"/>`
      ).join('') +
      Array.from({ length: 26 }, () => {
        const x = +n(W),
          y = +n(H * 0.98),
          c = lf[Math.floor(q() * 5)],
          z = (((0.7 + q() * 0.7) * Math.min(W, H)) / 240).toFixed(2);
        return `<path d="M0-8C7-6 8 1 0 9-8 1-7-6 0-8ZM0 9v5" fill="${c}" stroke="${c}" stroke-width="1" transform="translate(${x} ${y}) rotate(${n(360)}) scale(${z})"/>`;
      }).join('');
    return o;
  },
  xmas({ W, H, q, n, dots, ridge, pines }) {
    let o = '';
    const g = groundLine();
    o +=
      ridge(H * (g + 0.02), H * 0.16, 5, '#1d3a68') +
      `<ellipse cx="${W * 0.25}" cy="${H * (g + 0.3)}" rx="${W * 0.6}" ry="${H * 0.3}" fill="#fff"/><ellipse cx="${W * 0.82}" cy="${H * (g + 0.34)}" rx="${W * 0.5}" ry="${H * 0.36}" fill="#eef5fb"/><rect y="${H * (g + 0.05)}" width="${W}" height="${H}" fill="#fff"/>` +
      dots(Math.round((W * H) / 1500), '#fff', 1.6) +
      Array.from(
        { length: Math.round(W / 26) },
        (_, i) =>
          `<circle cx="${13 + i * 26}" cy="${7 + Math.sin(i * 1.3) * 3}" r="3.4" fill="${['#e23b3b', '#f5c542', '#4aa3e0', '#5fbf6b'][i % 4]}"/>`
      ).join('');
    return o;
  },
  easter({ W, H, q, n, dots, ridge, pines }) {
    let o = '';
    o +=
      [
        ['#f4b6c8', 0],
        ['#f5d76e', 1],
        ['#8fd07a', 2],
        ['#7cc6e8', 3]
      ]
        .map(
          ([c, i]) =>
            `<path d="M${W * 0.12 + i * 7} ${H * (groundLine() + 0.04)}A${W * 0.38 - i * 7} ${W * 0.38 - i * 7} 0 0 1 ${W * 0.88 - i * 7} ${H * (groundLine() + 0.04)}" stroke="${c}" stroke-width="7" fill="none" opacity=".75"/>`
        )
        .join('') +
      `<circle cx="${W * 0.1}" cy="${H * 0.14}" r="${Math.min(W, H) * 0.08}" fill="#ffe07a"/><ellipse cx="${W * 0.5}" cy="${H * (groundLine() + 0.55)}" rx="${W * 0.8}" ry="${H * 0.6}" fill="#8fd07a"/><ellipse cx="${W * 0.1}" cy="${H * (groundLine() + 0.48)}" rx="${W * 0.5}" ry="${H * 0.45}" fill="#a2db8c"/><rect y="${H * (groundLine() + 0.3)}" width="${W}" height="${H}" fill="#8fd07a"/>` +
      dots(Math.round((W * H) / 6000), '#f4b6c8', 2.8) +
      dots(Math.round((W * H) / 7000), '#fff', 2.4) +
      dots(Math.round((W * H) / 8000), '#f5d76e', 2.6);
    return o;
  },
  july({ W, H, q, n, dots, ridge, pines }) {
    let o = '';
    const cs = ['#e23b3b', '#f3f4f6', '#4aa3e0', '#f5c542'],
      burst = (cx, cy, R, c, c2) =>
        `<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${(R * 1.1).toFixed(1)}" fill="${c}" opacity=".1"/>` +
        Array.from({ length: 14 }, (_, i) => {
          const a = (i * Math.PI) / 7,
            k = i % 2 ? 1 : 0.72;
          return `<path d="M${(cx + R * 0.28 * Math.cos(a)).toFixed(1)} ${(cy + R * 0.28 * Math.sin(a)).toFixed(1)}L${(cx + R * k * Math.cos(a)).toFixed(1)} ${(cy + R * k * Math.sin(a)).toFixed(1)}" stroke="${i % 2 ? c : c2}" stroke-width="2.6" stroke-linecap="round"/>`;
        }).join(''),
      R = Math.min(W, H) * 0.15,
      nb = W < 500 ? 5 : 7;
    o +=
      dots(Math.round((W * H) / 2400), '#fff', 1.1, 0.7) +
      Array.from({ length: nb }, (_, i) =>
        burst(
          (W * (i + 0.5)) / nb + (q() - 0.5) * W * 0.06,
          H * (0.1 + q() * (groundLine() - 0.32)),
          R * (0.7 + q() * 0.6),
          cs[i % 4],
          cs[(i + 1) % 4]
        )
      ).join('') +
      (() => {
        const g = groundLine(),
          w = g - 0.13;
        return (
          ridge(H * w, H * 0.06, 12, '#0a1a2a') +
          `<rect y="${H * w}" width="${W}" height="${H * 0.15}" fill="#10265a"/>` +
          Array.from(
            { length: nb * 3 },
            (_, i) =>
              `<path d="M${n(W)} ${(H * (w + 0.015 + q() * 0.1)).toFixed(0)}h${n(26, 10)}" stroke="${cs[i % 4]}" stroke-width="2" opacity=".55" stroke-linecap="round"/>`
          ).join('') +
          `<path d="M0 ${H * g}Q${W * 0.3} ${H * (g - 0.03)} ${W * 0.6} ${H * g}T${W} ${H * (g - 0.02)}V${H}H0Z" fill="#12301f"/>`
        );
      })();
    return o;
  },
  beach({ W, H, q, n, dots, ridge, pines }) {
    let o = '';
    const g = groundLine();
    o +=
      `<circle cx="${W * 0.84}" cy="${H * 0.14}" r="${Math.min(W, H) * 0.1}" fill="#ffe07a"/><circle cx="${W * 0.84}" cy="${H * 0.14}" r="${Math.min(W, H) * 0.16}" fill="#ffe07a" opacity=".3"/><rect y="${H * (g - 0.2)}" width="${W}" height="${H * 0.24}" fill="#2f9fd0"/><rect y="${H * (g - 0.2)}" width="${W}" height="${H * 0.04}" fill="#1f86b8"/>` +
      Array.from(
        { length: Math.round(W / 34) },
        () =>
          `<path d="M${n(W)} ${n(H * 0.13, H * (g - 0.15))}q5-4 10 0t10 0" stroke="#fff" stroke-width="1.8" fill="none" opacity=".6"/>`
      ).join('') +
      `<path d="M0 ${H * g}Q${W * 0.25} ${H * (g - 0.04)} ${W * 0.5} ${H * g}T${W} ${H * (g - 0.01)}V${H}H0Z" fill="#f2dfa7"/><path d="M0 ${H * g}Q${W * 0.25} ${H * (g - 0.04)} ${W * 0.5} ${H * g}T${W} ${H * (g - 0.01)}" stroke="#fff" stroke-width="4" fill="none" opacity=".8"/>` +
      dots(Math.round((W * H) / 6000), '#e3c98a', 1.6);
    return o;
  },
  lake({ W, H, q, n, dots, ridge, pines }) {
    let o = '';
    o +=
      `<circle cx="${W * 0.12}" cy="${H * 0.1}" r="${Math.min(W, H) * 0.08}" fill="#ffe07a"/>` +
      ridge(H * 0.13, H * 0.1, 16, '#2f7a4a') +
      `<rect y="${H * 0.13}" width="${W}" height="${H * 0.87}" fill="url(#sk)"/><rect y="${H * 0.13}" width="${W}" height="4" fill="#e9d8a6" opacity=".7"/>` +
      Array.from(
        { length: Math.round((W * H) / 3200) },
        () =>
          `<path d="M${n(W)} ${n(H * 0.8, H * 0.18)}q5-4 10 0t10 0" stroke="#d7f0fb" stroke-width="1.6" fill="none" opacity=".5"/>`
      ).join('');
    return o;
  },
  bar({ W, H, q, n, dots, ridge, pines }) {
    let o = '';
    const bw = 44,
      bh = 20,
      fy = H * 0.76,
      tube = (d, c) =>
        `<path d="${d}" stroke="${c}" stroke-width="11" fill="none" opacity=".28" stroke-linecap="round" stroke-linejoin="round"/><path d="${d}" stroke="${c}" stroke-width="3.5" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`;
    o +=
      `<g stroke="#3f2760" stroke-width="1.5" opacity=".8">${Array.from({ length: Math.ceil(fy / bh) + 1 }, (_, j) => `<path d="M0 ${j * bh}H${W}"/>` + Array.from({ length: Math.ceil(W / bw) + 1 }, (_, i) => `<path d="M${i * bw + ((j % 2) * bw) / 2} ${j * bh}v${bh}"/>`).join('')).join('')}</g>` +
      tube(`M${W * 0.04} ${H * 0.08}H${W * 0.96}`, '#ff3fa4') +
      tube(`M${W * 0.04} ${fy - 6}H${W * 0.96}`, '#00e5ff') +
      `<rect y="${fy}" width="${W}" height="${H - fy}" fill="#120a22"/><g fill="#3a2460">${Array.from({ length: Math.ceil((H - fy) / 16) + 1 }, (_, j) => Array.from({ length: Math.ceil(W / 32) + 1 }, (_, i) => `<rect x="${i * 32 + (j % 2) * 16}" y="${(fy + j * 16).toFixed(0)}" width="16" height="16"/>`).join('')).join('')}</g>`;
    return o;
  },
  arena({ W, H, q, n, dots, ridge, pines }) {
    let o = '';
    const cs = ['#ff3fa4', '#00e5ff', '#f5e642', '#ffffff', '#7dff5a'],
      L = Math.max(5, Math.min(9, Math.round(W / 70))),
      spk = (x, w) => {
        const h = H * 0.62,
          y = H - h - 6;
        return (
          `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="4" fill="#0b0b12" stroke="#cfd4dc" stroke-width="2"/>` +
          [0, 1, 2]
            .map(
              i =>
                `<circle cx="${x + w / 2}" cy="${y + (h * (i + 0.5)) / 3}" r="${Math.min(w * 0.36, h / 7)}" fill="#23232e" stroke="#cfd4dc" stroke-width="2.5"/><circle cx="${x + w / 2}" cy="${y + (h * (i + 0.5)) / 3}" r="${Math.min(w * 0.12, h / 20)}" fill="#8a8f99"/>`
            )
            .join('')
        );
      };
    o +=
      Array.from({ length: L }, (_, i) => {
        const x = (W * (i + 0.5)) / L,
          c = cs[i % 5],
          t = (W * (((i * 3) % L) + 0.5)) / L;
        return `<path d="M${x} 12L${t - W * 0.07} ${H}H${t + W * 0.07}Z" fill="${c}" opacity=".3"/>`;
      }).join('') +
      `<ellipse cx="${W / 2}" cy="${H}" rx="${W * 0.6}" ry="${H * 0.3}" fill="#ff3fa4" opacity=".35"/>` +
      dots(Math.round((W * H) / 3200), '#fff', 1.2, 0.5) +
      `<path d="M0 10H${W}" stroke="#3a3a46" stroke-width="9"/><path d="M0 10H${W}" stroke="#8a8f99" stroke-width="2" stroke-dasharray="10 8"/>` +
      Array.from({ length: L }, (_, i) => {
        const x = (W * (i + 0.5)) / L,
          c = cs[i % 5];
        return `<circle cx="${x}" cy="13" r="13" fill="${c}" opacity=".35"/><circle cx="${x}" cy="13" r="6.500" fill="${c}"/><circle cx="${x}" cy="13" r="2.5" fill="#fff"/>`;
      }).join('') +
      spk(4, Math.min(W * 0.1, 46)) +
      spk(W - 4 - Math.min(W * 0.1, 46), Math.min(W * 0.1, 46)) +
      `<g fill="#07051a">${Array.from({ length: Math.ceil(W / 15) + 1 }, (_, i) => {
        const x = i * 15,
          y = H - 7 - q() * 9;
        return `<circle cx="${x}" cy="${y.toFixed(0)}" r="7.500"/>${q() > 0.5 ? `<path d="M${x - 4} ${y.toFixed(0)}l-5-15M${x + 4} ${y.toFixed(0)}l5-15" stroke="#07051a" stroke-width="3.5" stroke-linecap="round"/>` : ''}`;
      }).join('')}<rect y="${H - 5}" width="${W}" height="5"/></g>`;
    return o;
  },
  casino({ W, H, q, n, dots, ridge, pines }) {
    let o = '';
    o += `<g fill="#0d3f26">${Array.from({ length: Math.round((W * H) / 2200) }, () => {
      const x = +n(W),
        y = +n(H);
      return `<path d="M${x} ${y - 7}l6 7-6 7-6-7Z"/>`;
    }).join(
      ''
    )}</g><rect x="5" y="5" width="${W - 10}" height="${H - 10}" rx="12" fill="none" stroke="#3b2314" stroke-width="8"/><rect x="5" y="5" width="${W - 10}" height="${H - 10}" rx="12" fill="none" stroke="#ffe07a" stroke-width="5" stroke-dasharray="0 16" stroke-linecap="round"/><rect x="5" y="5" width="${W - 10}" height="${H - 10}" rx="12" fill="none" stroke="#e23b3b" stroke-width="5" stroke-dasharray="0 16" stroke-dashoffset="8" stroke-linecap="round"/>`;
    return o;
  },
  arcade({ W, H, q, n, dots, ridge, pines }) {
    let o = '';
    o +=
      dots(Math.round((W * H) / 1800), '#fff', 1.3, 0.5) +
      `<g stroke="#ff3fa4" stroke-width="1.5" opacity=".4">${Array.from({ length: 15 }, (_, i) => `<path d="M${W / 2 + (i - 7) * W * 0.03} ${H * 0.52}L${W / 2 + (i - 7) * W * 0.22} ${H}"/>`).join('')}${Array.from({ length: 8 }, (_, i) => `<path d="M0 ${(H * 0.52 + H * 0.48 * Math.pow((i + 1) / 8, 1.8)).toFixed(1)}H${W}"/>`).join('')}</g><path d="M0 ${H * 0.52}H${W}" stroke="#19e3b1" stroke-width="2" opacity=".7"/>`;
    return o;
  }
};
