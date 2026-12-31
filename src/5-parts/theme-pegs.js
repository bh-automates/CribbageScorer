// Pegs that belong to the theme: one drawing for everyone, or a list of three, one for each player. Each is about 34 across
// with the middle at 0,0. P stands for the player's colour, W for its outline, STR for the outline's colour alone, and E
// for a dark outline. The player's colour is always the biggest part, and the letter sits on it.
// The Arcade has monsters of its own (pegs.js).
// the same piece again and again in a ring, for rays and sparks. first: how far round the first one is, in degrees
const around = (count, piece, first = 0) =>
  Array.from(
    { length: count },
    (_, i) => `<g transform="rotate(${first + (i * 360) / count})">${piece}</g>`
  ).join('');
const PEG_ART = {
  dawn: '<path d="M-3 14V21M5 14V21" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/><path d="M17-13 25-9 16-6Z" fill="#fff" E/><path d="M-24-5-12-3C-9-9-3-9 1-11 3-19 9-21 13-20 19-19 20-12 18-6 17 8 9 16-1 16-11 16-16 9-17 3Z" fill="P" W/><circle cx="12" cy="-13" r="1.9" fill="#12161c"/>',
  balloons:
    '<path d="M0-21C13-21 18-12 18-4 18 6 8 10 5 14H-5C-8 10-18 6-18-4-18-12-13-21 0-21Z" fill="P" W/><rect x="-5" y="15" width="10" height="7" rx="1.5" fill="#fff" E/>',
  reef: '<path d="M-11 21Q0 14 11 21L6 9Q17-3 0-19-17-3-6 9Z" fill="P" W/>',
  classic: '',
  maple: '<circle r="15.5" fill="#f0d3a0" E/><circle r="12.6" fill="P" stroke="#5c3519" stroke-width="1.6"/>',
  stars: '<path d="M0-20 6.6-8.6 19.5-6 10.6 3.8 12 17 0 11.6-12 17-10.6 3.8-19.5-6-6.6-8.6Z" fill="P" W/>',
  kitchen:
    '<path d="M10-7h5a5 5 0 0 1 5 5v3a5 5 0 0 1-5 5h-5" fill="none" stroke="#fff" stroke-width="6"/><path d="M10-7h5a5 5 0 0 1 5 5v3a5 5 0 0 1-5 5h-5" fill="none" stroke="P" stroke-width="3.4"/><path d="M-13-13H12V8Q12 15 5 15H-6Q-13 15-13 8Z" fill="P" W/>',
  porch:
    '<path d="M-7-13Q0-25 7-13" fill="none" stroke="#fff" stroke-width="3"/><rect x="-12" y="-13" width="24" height="26" rx="5" fill="P" W/><rect x="-14" y="12" width="28" height="5" rx="2" fill="#2b2f45" E/><rect x="-10" y="-16" width="20" height="5" rx="2" fill="#2b2f45" E/>',
  harbor: '<path d="M2-21 18 8H-16Q-3-4 2-21Z" fill="P" W/><path d="M-17 9H18L13 17H-12Z" fill="#fff" E/>',
  hike: '<path d="M-19 14 0-19 19 14Z" fill="P" W/><path d="M-6.5-8 0-19 6.5-8 2.5-9.5 0-6.5-2.5-9.5Z" fill="#fff"/>',
  camp: '<path d="M1-21C16-10 17 0 14 8 11 18-11 18-14 8-17-1-9-5-8-13-4-11-1-14 1-21Z" fill="P" W/>',
  cabin:
    '<rect x="7" y="-18" width="6" height="12" fill="#fff" E/><path d="M0-19 19-2H14V16H-14V-2H-19Z" fill="P" W/>',
  race: '<path d="M-17-15h7v11h-7zM10-15h7v11h-7zM-18 3h8v13h-8zM10 3h8v13h-8z" fill="#12161c" stroke="#fff" stroke-width="1"/><path d="M-12-22H12V-17H4L6-9 11-3V11L7 15H12V20H-12V15H-7L-11 11V-3L-6-9-4-17H-12Z" fill="P" W/>',
  golf: '<path d="M4-12V-25L16-20 6-16" fill="#fff" stroke="#12161c" stroke-width="1.4"/><circle r="13.5" fill="P" W/><path d="M-8-6h.1M-9 1h.1M8-6h.1M9 1h.1M-6 8h.1M6 8h.1" stroke="#0004" stroke-width="2.6" stroke-linecap="round"/>',
  snow: '<circle cy="-16" r="5" fill="#fff" E/><path d="M-14 8Q-14-14 0-14T14 8Z" fill="P" W/><rect x="-16" y="7" width="32" height="8" rx="4" fill="#fff" E/>',
  game: '<path d="M0-19A8.5 8.5 0 0 1 8-8C14-7 20-3 20 2 20 6 14 6 10 6 12 11 16 14 16 18H-16C-16 14-12 11-10 6-14 6-20 6-20 2-20-3-14-7-8-8A8.5 8.5 0 0 1 0-19Z" fill="P" W/>',
  woods: [
    '<path d="M-6 3V14Q-6 19 0 19T6 14V3Z" fill="#fff" E/><path d="M-19 7C-19-11-10-20 0-20S19-11 19 7Q0 12-19 7Z" fill="P" W/><circle cx="-12" cy="-3" r="2.4" fill="#fff"/><circle cx="12" cy="-3" r="2.4" fill="#fff"/><circle cy="-15" r="2.4" fill="#fff"/>',
    '<path d="M0 12V22" stroke="#fff" stroke-width="4.4" stroke-linecap="round"/><path d="M0-23Q5-19 4-15 10-18 13-14 11-9 8-9 15-10 18-5 15 0 10 0 16 1 18 6 13 10 8 8 11 12 10 16 4 17 0 13-4 17-10 16-11 12-8 8-13 10-18 6-16 1-10 0-15 0-18-5-15-10-8-9-11-9-13-14-10-18-4-15-5-19 0-23Z" fill="P" W/>',
    '<path d="M-12 13-20 21" stroke="#fff" stroke-width="4" stroke-linecap="round"/><path d="M-13 14C-23-4-8-21 18-19 22 6 5 22-13 14Z" fill="P" W/><path d="M9-10 15-16M-9 10-5 14M-13 2-15-3M4 14 9 11" stroke="#fff" stroke-width="1.6" stroke-linecap="round"/>'
  ],
  bar: '<circle r="17" fill="#14121c" stroke="#fff" stroke-width="1.8"/><circle r="14.4" fill="none" stroke="#4a4560" stroke-width="1"/><circle r="11.6" fill="P"/>',
  arena: '<path d="M0 19C-7 12-18-2-15-11-13-17 13-17 15-11 18-2 7 12 0 19Z" fill="P" W/>',
  casino:
    '<circle r="16" fill="P" W/><circle r="13.6" fill="none" stroke="STR" stroke-width="4.6" stroke-dasharray="7.1 7.1"/>',
  beach: [
    around(10, '<path d="M0-18V-24" stroke="STR" stroke-width="6" stroke-linecap="round"/>') +
      around(10, '<path d="M0-18V-24" stroke="P" stroke-width="3" stroke-linecap="round"/>') +
      '<circle r="17" fill="P" W/><path d="M-14-13H14L12-7.5H2.5L1-10.5H-1L-2.5-7.5H-12Z" fill="#12161c" stroke="#fff" stroke-width="1" stroke-linejoin="round"/><path d="M-6 10Q0 14 6 10" stroke="STR" stroke-width="2" fill="none" stroke-linecap="round"/>',
    '<path d="M0-17V-26" stroke="#12161c" stroke-width="1.8"/><path d="M0-26 9-23 0-20Z" fill="#fff" E/><path d="M-20 17V-9H-16V-5H-12V-9H-8V-17H-4.5V-13.5H-2V-17H2V-13.5H4.5V-17H8V-9H12V-5H16V-9H20V17Z" fill="P" W/>',
    '<path d="M10 8Q23 3 21-8L13-15" fill="none" stroke="STR" stroke-width="8.6" stroke-linecap="round" stroke-linejoin="round"/><path d="M10 8Q23 3 21-8L13-15" fill="none" stroke="P" stroke-width="4.6" stroke-linecap="round" stroke-linejoin="round"/><circle cx="-2" cy="-2" r="14.5" fill="P" W/><path d="M-16-9.5H12" stroke="#12161c" stroke-width="2"/><rect x="-11.5" y="-13" width="8.6" height="5.6" rx="2.6" fill="#cfeefc" E/><rect x="-1" y="-13" width="8.6" height="5.6" rx="2.6" fill="#cfeefc" E/><path d="M-26 13Q-19 8-13 13T0 13 13 13 26 12V20Q19 23 13 20T0 20-13 20-26 20Z" fill="#fff" E/>'
  ],
  lake: [
    '<path d="M0-22C9-15 13-8 12-1L21 8 10 9 7 12 12 22Q0 16-12 22L-7 12-10 9-21 8-12-1C-13-8-9-15 0-22Z" fill="P" W/><circle cx="-5" cy="-12" r="1.8" fill="#12161c"/><circle cx="5" cy="-12" r="1.8" fill="#12161c"/>',
    '<path d="M-9 20-13 25M9 20 13 25" stroke="#fff" stroke-width="2.6" stroke-linecap="round"/><rect x="-5" y="17" width="10" height="7" rx="1.5" fill="#2b2f45" stroke="#fff" stroke-width="1.2"/><path d="M0-26C9-17 14-7 14 5V16Q0 20-14 16V5C-14-7-9-17 0-26Z" fill="P" W/><path d="M-8.5-9Q0-17 8.5-9L6.5-6.5Q0-11-6.5-6.5Z" fill="#cfeefc" E/>',
    '<path d="M-22 20Q-16 16-10 20T2 20 14 20 23 19" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M12-12 4-19" stroke="#12161c" stroke-width="5" stroke-linecap="round"/><path d="M12-12 4-19" stroke="#fff" stroke-width="2" stroke-linecap="round"/><path d="M-23-8H5L11-15H16L17-8 25-1Q20 13 8 14H-13Q-21 9-23-8Z" fill="P" W/><path d="M-20-9H2" stroke="#12161c" stroke-width="4" stroke-linecap="round"/>'
  ],
  thanks:
    '<path d="M0-12Q0-19 5-20" fill="none" stroke="#fff" stroke-width="5"/><path d="M0-12Q0-19 5-20" fill="none" stroke="#3f7d3a" stroke-width="3"/><ellipse cy="1" rx="17" ry="13.5" fill="P" W/><path d="M-10-7Q-14 1-10 10M10-7Q14 1 10 10" fill="none" stroke="#0004" stroke-width="1.8"/>',
  xmas: '<rect x="-4" y="-20" width="8" height="7" rx="1.5" fill="#f2c14e" E/><circle r="14.5" fill="P" W/><path d="M-12 8Q0 14 12 8" stroke="#fff" stroke-width="1.8" fill="none"/>',
  easter:
    '<path d="M0-19C9-19 14-5 14 3 14 12 7 16 0 16S-14 12-14 3C-14-5-9-19 0-19Z" fill="P" W/><path d="M-9-7l4.5-3.5 4.5 3.5 4.5-3.5L9-7" fill="none" stroke="#fff" stroke-width="1.9"/>',
  july:
    around(
      8,
      '<path d="M0-12.5Q2.9-18.5 2.175-21.5A2.175 2.175 0 0 0-2.175-21.5Q-2.9-18.5 0-12.5Z" fill="P" stroke="STR" stroke-width="1.5" stroke-linejoin="round"/>'
    ) +
    around(
      8,
      '<path d="M0-12.5Q2.2-16.25 1.65-17A1.65 1.65 0 0 0-1.65-17Q-2.2-16.25 0-12.5Z" fill="P" stroke="STR" stroke-width="1.5" stroke-linejoin="round"/>',
      22.5
    ) +
    '<circle r="10.4" fill="P" W/>'
};
PEG_ART.regatta = PEG_ART.harbor;
// these point the way they are going: drawn heading up, and paintPegs in board.js turns them. Which players' pegs do it
const PEGS_THAT_TURN = { race: [0, 1, 2], lake: [0, 1], reef: [0, 1, 2] };
const themePeg = (side, r) => {
  const drawings = PEG_ART[themeId()];
  const art = Array.isArray(drawings) ? drawings[side] : drawings;
  if (!art) return pegShape(side, r, `fill="var(--p${side})" stroke="var(--s${side})" stroke-width="2.5"`);
  const turns = PEGS_THAT_TURN[themeId()]?.includes(side) ? ' class="turns"' : '';
  const coloured = art
    .replace(/"P"/g, `"var(--p${side})"`)
    .replace(/"STR"/g, `"var(--s${side})"`)
    .replace(/ E(?=\/>)/g, ' stroke="#12161c" stroke-width="1.5" stroke-linejoin="round"')
    .replace(/ W(?=\/>)/g, ` stroke="var(--s${side})" stroke-width="2.4" stroke-linejoin="round"`);
  return `<g${turns}><g transform="scale(${(r / 15).toFixed(3)})">${coloured}</g></g>`;
};
