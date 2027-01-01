// The pacer tokens. One row is one token: its name ("The tortoise wins"), the colour behind it, and its picture.
const PACERS = {
  cracker: {
    name: 'firecracker',
    background: '#0a1030',
    picture:
      '<g transform="rotate(35)"><path d="M0-44C14-30 16-4 12 22H-12C-16-4-14-30 0-44Z" fill="#f3f4f6"/><path d="M-13 0h26v10h-26z" fill="#e23b3b"/><path d="M-12-16h24v8h-24z" fill="#1d3f8f"/><path d="M-7 22Q0 48 7 22Z" fill="#f5a623"/></g>'
  },
  speedboat: {
    name: 'speedboat',
    background: '#1f7fb5',
    picture:
      '<path d="M-50 42q10-8 20 0t20 0 20 0 20 0 20 0" stroke="#fff" stroke-width="3" fill="none"/><path d="M-44 14v-16" stroke="#cfd4dc" stroke-width="3"/><path d="M-44-14h18v10h-18z" fill="#e23b3b"/><path d="M-10 14 0-6h18l8 20Z" fill="#9fd0ee" stroke="#fff" stroke-width="2"/><path d="M-46 14H42l-12 22H-36Z" fill="#fff"/><path d="M-46 14H42l-4 8H-42Z" fill="#e23b3b"/>'
  },
  gobbler: {
    name: 'gobbler',
    background: '#16162c',
    picture:
      '<path d="M-30-40h10v10h-10zM20-40h10v10h-10z" fill="#19e3b1"/><path d="M-30-30h60v10h10v50h-10v10h-60v-10h-10v-50h10z" fill="#19e3b1"/><rect x="-22" y="-18" width="16" height="16" fill="#fff"/><rect x="6" y="-18" width="16" height="16" fill="#fff"/><rect x="-14" y="-12" width="8" height="10" fill="#111"/><rect x="14" y="-12" width="8" height="10" fill="#111"/><path d="M-26 8h52v18h-52z" fill="#0a0a24"/><path d="M-26 8h10v8h-10zM-6 8h10v8h-10zM14 8h10v8h-10zM-16 18h10v8h-10zM4 18h10v8h-10z" fill="#fff"/>'
  },
  eight: {
    name: 'eight ball',
    background: '#1f5a33',
    picture:
      '<circle r="40" fill="#111" stroke="#555" stroke-width="2"/><circle cx="-12" cy="-14" r="24" fill="#fff" opacity=".1"/><circle r="18" fill="#fff"/><text y="9.5" text-anchor="middle" style="font:700 27px Arial,Helvetica,sans-serif;fill:#111;stroke:none">8</text>'
  },
  jukebox: {
    name: 'jukebox',
    background: '#241046',
    picture:
      '<path d="M-30 44V-12a30 30 0 0 1 60 0V44Z" fill="#a3322c"/><path d="M-22 44V-12a22 22 0 0 1 44 0V44" fill="none" stroke="#f5c542" stroke-width="5"/><path d="M-14 0a14 14 0 0 1 28 0Z" fill="#00e5ff"/><rect x="-16" y="6" width="32" height="10" fill="#f3f4f6"/><rect x="-16" y="22" width="32" height="18" rx="3" fill="#3b2314"/><path d="M-10 26v10M-4 26v10M2 26v10M8 26v10" stroke="#f5c542" stroke-width="2"/>'
  },
  joker: {
    name: 'joker',
    background: '#0a3520',
    picture:
      '<path d="M-30-4C-46-30-30-46-22-40-16-50 0-46 0-28 0-46 16-50 22-40 30-46 46-30 30-4Z" fill="#7a3fc0"/><path d="M0-28C-6-40-16-44-22-40M0-28C6-40 16-44 22-40" stroke="#f5c542" stroke-width="3" fill="none"/><circle cx="-36" cy="-4" r="5.5" fill="#f5c542"/><circle cx="36" cy="-4" r="5.5" fill="#f5c542"/><circle cy="-46" r="5.5" fill="#f5c542"/><circle cy="12" r="24" fill="#f3f4f6"/><circle cx="-8" cy="8" r="3.2" fill="#111"/><circle cx="8" cy="8" r="3.2" fill="#111"/><path d="M-8 2v-9M8 2v-9" stroke="#111" stroke-width="2"/><path d="M-12 18q12 12 24 0" stroke="#d22c22" stroke-width="4" fill="none" stroke-linecap="round"/><circle cx="-17" cy="16" r="3.5" fill="#f08aa8" opacity=".7"/><circle cx="17" cy="16" r="3.5" fill="#f08aa8" opacity=".7"/>'
  },
  shark: {
    name: 'shark',
    background: '#0b6fa0',
    picture:
      '<path d="M-34 44C-38 6-22-38 0-52C22-38 38 6 34 44Z" fill="#7f9bb0"/><path d="M-27 44C-28 28-16 20 0 20C16 20 28 28 27 44Z" fill="#eef4f8"/><path d="M-24 6C-24-19 24-19 24 6C24 36-24 36-24 6Z" fill="#7a1424"/><ellipse cx="0" cy="13" rx="12" ry="9" fill="#4a0a15"/><path d="M-23 0L-18 10-14-4-9 9-5-8 0 9 5-8 9 9 14-4 18 10 23 0C20-15-20-15-23 0Z" fill="#fff"/><path d="M-20 20L-15 11-11 22-6 12-2 23 2 12 6 23 11 12 15 22 20 20C14 33-14 33-20 20Z" fill="#fff"/><circle cx="-17" cy="-23" r="3.8" fill="#10202c"/><circle cx="17" cy="-23" r="3.8" fill="#10202c"/><circle cx="-18" cy="-24" r="1.2" fill="#fff"/><circle cx="16" cy="-24" r="1.2" fill="#fff"/><path d="M-6-39l3 3M6-39l-3 3" stroke="#4f6a7e" stroke-width="2.2" stroke-linecap="round"/><path d="M-57 38q9.5-9 19 0t19 0 19 0 19 0 19 0 19 0A68.5 68.5 0 0 1-57 38Z" fill="#bfe9f7"/><path d="M-57 38q9.5-9 19 0t19 0 19 0 19 0 19 0 19 0" stroke="#fff" stroke-width="4" fill="none" stroke-linecap="round"/><circle cx="-42" cy="12" r="3" fill="#fff"/><circle cx="44" cy="6" r="3" fill="#fff"/><circle cx="-49" cy="24" r="2.2" fill="#fff"/><circle cx="50" cy="22" r="2.2" fill="#fff"/>'
  },
  tortoise: {
    name: 'tortoise',
    background: '#24504a',
    picture:
      '<path d="M-34 18a30 26 0 0 1 60 0Z" fill="#3f8f4f"/><path d="M-20 18a16 14 0 0 1 32 0M-4-8v26M-26 6l12 12M18 6 6 18" stroke="#2a6b3a" stroke-width="3" fill="none"/><circle cx="34" cy="8" r="10" fill="#9ccf6a"/><circle cx="37" cy="5" r="2" fill="#222"/><rect x="-28" y="18" width="12" height="12" rx="5" fill="#9ccf6a"/><rect x="10" y="18" width="12" height="12" rx="5" fill="#9ccf6a"/><path d="M-34 16l-10 4" stroke="#9ccf6a" stroke-width="5" stroke-linecap="round"/>'
  },
  turkey: {
    name: 'turkey',
    background: '#5a3418',
    picture:
      '<g fill="none" stroke-width="12" stroke-linecap="round"><path d="M0 6-34-22" stroke="#c8553d"/><path d="M0 6-18-36" stroke="#f47a20"/><path d="M0 6 0-42" stroke="#f5c542"/><path d="M0 6 18-36" stroke="#f47a20"/><path d="M0 6 34-22" stroke="#c8553d"/></g><ellipse cy="14" rx="22" ry="24" fill="#7a4a2a"/><circle cy="-8" r="12" fill="#8a5a34"/><path d="M0-6l10 5-10 4Z" fill="#f5c542"/><path d="M2 2q6 8 0 14" stroke="#d22c22" stroke-width="5" fill="none" stroke-linecap="round"/><circle cx="-4" cy="-11" r="2.4" fill="#fff"/><circle cx="5" cy="-11" r="2.4" fill="#fff"/><circle cx="-4" cy="-11" r="1.1" fill="#222"/><circle cx="5" cy="-11" r="1.1" fill="#222"/>'
  },
  reindeer: {
    name: 'reindeer',
    background: '#12305a',
    picture:
      '<path d="M-14-18C-18-34-34-30-36-44M-20-28l-12 2M14-18C18-34 34-30 36-44M20-28l12 2" stroke="#8a5a2b" stroke-width="5" fill="none" stroke-linecap="round"/><ellipse cx="-24" cy="-8" rx="10" ry="6" fill="#a8703a" transform="rotate(-20 -24 -8)"/><ellipse cx="24" cy="-8" rx="10" ry="6" fill="#a8703a" transform="rotate(20 24 -8)"/><path d="M-20-10C-20-26 20-26 20-10 20 12 12 36 0 36-12 36-20 12-20-10Z" fill="#a8703a"/><ellipse cy="26" rx="12" ry="10" fill="#e3c9a3"/><circle cy="22" r="7" fill="#e23b3b"/><circle cx="-9" cy="-4" r="3.2" fill="#222"/><circle cx="9" cy="-4" r="3.2" fill="#222"/>'
  },
  rabbit: {
    name: 'rabbit',
    background: '#4f8f4a',
    picture:
      '<path d="M-12-14C-20-48-4-52-4-16ZM12-14C20-48 4-52 4-16Z" fill="#fff" stroke="#e0b8c8" stroke-width="2"/><path d="M-9-20C-12-38-6-40-6-20Z" fill="#f4b6c8"/><path d="M9-20C12-38 6-40 6-20Z" fill="#f4b6c8"/><circle cy="2" r="22" fill="#fff" stroke="#e0b8c8" stroke-width="2"/><circle cx="-8" cy="-2" r="3" fill="#222"/><circle cx="8" cy="-2" r="3" fill="#222"/><ellipse cy="7" rx="3.5" ry="2.5" fill="#f08aa8"/><path d="M-5 13q5 4 10 0" stroke="#222" stroke-width="1.8" fill="none" stroke-linecap="round"/><ellipse cx="24" cy="32" rx="11" ry="14" fill="#7cc6e8"/><path d="M14 28q10-6 20 0M14 36q10 6 20 0" stroke="#fff" stroke-width="3" fill="none"/>'
  },
  ball: {
    name: 'beach ball',
    background: '#16224f',
    picture:
      '<circle r="38" fill="#fff"/><path d="M0-38A38 38 0 0 1 33-19L0 0Z" fill="#e23b3b"/><path d="M33 19A38 38 0 0 1 0 38L0 0Z" fill="#1d5fc2"/><path d="M-33 19A38 38 0 0 1-33-19L0 0Z" fill="#f5c542"/><circle r="38" fill="none" stroke="#cfd4dc" stroke-width="2"/><circle r="6" fill="#fff" stroke="#cfd4dc" stroke-width="1.5"/>'
  },
  rocket: {
    name: 'rocket',
    background: '#1b2450',
    picture:
      '<g transform="rotate(35)"><path d="M0-44C16-28 18 0 12 22H-12C-18 0-16-28 0-44Z" fill="#e6e9ed"/><circle cy="-12" r="7" fill="#4aa3e0"/><path d="M-12 10-26 30-12 24ZM12 10 26 30 12 24Z" fill="#e23b3b"/><path d="M-7 24Q0 48 7 24Z" fill="#f5a623"/></g>'
  },
  goat: {
    name: 'mountain goat',
    background: '#3f8f4f',
    picture:
      '<ellipse cx="-4" cy="6" rx="26" ry="15" fill="#f3f1ea"/><path d="M-22 16v26M-8 18v24M8 18v24M18 14v28" stroke="#f3f1ea" stroke-width="7" stroke-linecap="round"/><circle cx="26" cy="-12" r="12" fill="#f3f1ea"/><path d="M22-22C16-40 4-40 2-34M30-22C30-40 20-44 16-40" stroke="#5a4630" stroke-width="4" fill="none" stroke-linecap="round"/><path d="M30-2l4 14" stroke="#f3f1ea" stroke-width="4" stroke-linecap="round"/><circle cx="30" cy="-14" r="2.2" fill="#222"/>'
  },
  firefly: {
    name: 'firefly',
    background: '#2a1a12',
    picture:
      '<circle cy="14" r="24" fill="#ffe66b" opacity=".35"/><ellipse cy="12" rx="10" ry="16" fill="#ffd21f"/><circle cy="-8" r="9" fill="#5a4630"/><path d="M-4-2C-36-32-38 4-6 6ZM4-2C36-32 38 4 6 6Z" fill="#f3f4f6" opacity=".9"/><path d="M-4-16l-8-12M4-16l8-12" stroke="#5a4630" stroke-width="3" stroke-linecap="round"/>'
  },
  canoe: {
    name: 'canoe',
    background: '#3a3766',
    picture:
      '<path d="M-46 8Q0 32 46 8 30 30 0 30-30 30-46 8Z" fill="#c8553d"/><circle cx="-4" cy="-20" r="9" fill="#f1c9a0"/><path d="M-14 16V-6q10-8 20 0v22Z" fill="#2f6b4a"/><path d="M8-8 30 22" stroke="#e9d8a6" stroke-width="4" stroke-linecap="round"/><ellipse cx="32" cy="25" rx="5" ry="8" transform="rotate(-35 32 25)" fill="#e9d8a6"/>'
  },
  car: {
    name: 'pace car',
    background: '#2b3038',
    picture:
      '<path d="M-44 14v-12q0-6 8-8l10-14q4-6 12-6h14q8 0 14 6l10 12 14 4q6 2 6 8v10Z" fill="#f5c400"/><path d="M-22-6l8-12q2-3 6-3h6v15ZM4-21h8q5 0 9 4l8 11H4Z" fill="#1d2a3a"/><circle cx="-24" cy="16" r="11" fill="#0b0d10"/><circle cx="24" cy="16" r="11" fill="#0b0d10"/><circle cx="-24" cy="16" r="4.5" fill="#cfd4dc"/><circle cx="24" cy="16" r="4.5" fill="#cfd4dc"/>'
  },
  cart: {
    name: 'golf cart',
    background: '#1f5a33',
    picture:
      '<path d="M-36 14V-4h60l10 8v10Z" fill="#f3f4f6"/><path d="M-34-4V-36M22-4V-36" stroke="#f3f4f6" stroke-width="4"/><path d="M-40-38H28" stroke="#e23b3b" stroke-width="8" stroke-linecap="round"/><circle cx="-22" cy="18" r="10" fill="#0b0d10"/><circle cx="20" cy="18" r="10" fill="#0b0d10"/><path d="M-30-4h16v-14h-16z" fill="#e23b3b"/>'
  },
  yeti: {
    name: 'yeti',
    background: '#3f6f96',
    picture:
      '<path d="M-30-30l-9-9M30-30l9-9" stroke="#f4f8fb" stroke-width="9" stroke-linecap="round"/><path d="M-30 40C-40 10-34-30 0-40 34-30 40 10 30 40 14 46-14 46-30 40Z" fill="#f4f8fb" stroke="#8fa9c0" stroke-width="2.5" stroke-linejoin="round"/><ellipse cy="-8" rx="18" ry="14" fill="#9fc4e0"/><circle cx="-7" cy="-11" r="3.2" fill="#12263a"/><circle cx="7" cy="-11" r="3.2" fill="#12263a"/><path d="M-9 0h18" stroke="#12263a" stroke-width="3" stroke-linecap="round"/><path d="M-5 0v5M5 0v5" stroke="#fff" stroke-width="3"/>'
  },
  meeple: {
    name: 'game piece',
    background: '#3a200d',
    picture:
      '<path d="M0-44a13 13 0 0 1 12 18c20 4 32 12 32 22 0 6-10 6-16 2l-4 4 14 36H12L0 18-12 38H-38l14-36-4-4c-6 4-16 4-16-2 0-10 12-18 32-22A13 13 0 0 1 0-44Z" fill="#f2c14e"/>'
  },
  boat: {
    name: 'sailboat',
    background: '#0c3d6b',
    picture:
      '<path d="M-40 26H40L28 44H-28Z" fill="#b5472b"/><path d="M-2 24V-46" stroke="#eee" stroke-width="3"/><path d="M2-44C22-24 30-4 32 20H2Z" fill="#fff"/><path d="M-6-34C-20-18-26-2-28 20H-6Z" fill="#dfe9f3"/><path d="M2-8H28l3 10H2Z" fill="#d22c22"/>'
  },
  bear: {
    name: 'bear',
    background: '#24382a',
    picture:
      '<circle cx="-24" cy="-28" r="11" fill="#7a4a2a"/><circle cx="24" cy="-28" r="11" fill="#7a4a2a"/><circle cy="-2" r="34" fill="#8a5a34"/><ellipse cy="10" rx="16" ry="12" fill="#e3c9a3"/><ellipse cy="4" rx="6" ry="4.500" fill="#2a180d"/><circle cx="-13" cy="-10" r="3.5" fill="#2a180d"/><circle cx="13" cy="-10" r="3.5" fill="#2a180d"/><path d="M0 8v6M-6 16q6 4 12 0" stroke="#2a180d" stroke-width="2.4" fill="none" stroke-linecap="round"/>'
  }
};
