'use strict';
// Hand-drawn doodle art + the animated trolley scene.
// Every icon stands on the ground at y=0, centred on x=0, roughly 70 wide and up to ~110 tall.

const K = '#1a1a1a';
const dot = (x, y, r = 2.3) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${K}" stroke="none"/>`;
const eyes2 = (x, y, g = 5, r = 2.3) => dot(x - g, y, r) + dot(x + g, y, r);
const MOUTHS = {
  o: (x, y) => `<ellipse cx="${x}" cy="${y}" rx="2.6" ry="3.4" fill="${K}" stroke="none"/>`,
  smile: (x, y) => `<path d="M${x - 5} ${y - 1.5}q5 5 10 0"/>`,
  frown: (x, y) => `<path d="M${x - 5} ${y + 2}q5 -5 10 0"/>`,
  flat: (x, y) => `<path d="M${x - 4} ${y}h8"/>`,
  smirk: (x, y) => `<path d="M${x - 4} ${y + 1}q5 2 8 -3"/>`,
  open: (x, y) => `<path d="M${x - 5} ${y - 2}q5 9 10 0z" fill="${K}"/>`,
  none: () => '',
};
const headAt = (x, y, r, m = 'o', fill = '#fff') =>
  `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"/>${eyes2(x, y - r * 0.12, r * 0.34)}${MOUTHS[m](x, y + r * 0.42)}`;

const LIMBS = 'M0 -57V-27M0 -49L-15 -35M0 -49L15 -35M0 -27L-11 0M0 -27L11 0';
const guy = ({ m = 'o', before = '', after = '', limbs = LIMBS, face } = {}) =>
  `${before}<path d="${limbs}"/>${face ?? headAt(0, -72, 15, m)}${after}`;

const RED = '#e8453c';
const GLASSES = '<circle cx="-5.1" cy="-73.8" r="4.8" stroke-width="2.3"/><circle cx="5.1" cy="-73.8" r="4.8" stroke-width="2.3"/>';
const dog = (fur = '#e9c48f', ear = '#8b5a2b') => `
  <path d="M11 -8q16 -4 15 -20"/>
  <path d="M-14 0Q-17 -28 0 -32Q17 -28 14 0Z" fill="${fur}"/>
  <ellipse cx="0" cy="-14" rx="6" ry="9" fill="#fff" stroke="none"/>
  <path d="M-6 0v-10M6 0v-10" stroke-width="2.5"/>
  <circle cx="0" cy="-46" r="14" fill="${fur}"/>
  <path d="M-11 -56Q-24 -52 -19 -36Q-12 -40 -10 -50ZM11 -56Q24 -52 19 -36Q12 -40 10 -50Z" fill="${ear}"/>
  <ellipse cx="0" cy="-40" rx="7" ry="5.5" fill="#fff"/>
  <ellipse cx="0" cy="-43" rx="3" ry="2.2" fill="${K}" stroke="none"/>
  ${eyes2(0, -50, 5)}
  <path d="M-2.5 -35.5q2.5 8 5 0" fill="#ff7b9c" stroke-width="2"/>`;
const bird = (body, wing, extra = '') => `
  <path d="M-3 -10l-2 10M5 -10l1 10" stroke="#ff9f1c" stroke-width="2.5"/>
  <path d="M14 -26L28 -31L25 -18Z" fill="${wing}"/>
  <ellipse cx="0" cy="-22" rx="17" ry="12" fill="${body}"/>
  <path d="M-4 -24q12 -5 20 4q-10 6 -20 -4z" fill="${wing}" stroke-width="2.5"/>
  <circle cx="-14" cy="-36" r="9" fill="${body}"/>
  ${extra}`;

const ICONS = {
  person: () => guy(),
  blank: () => guy({ m: 'flat' }),
  citizen: () => guy({ m: 'smile', after: '<path d="M19 -46l4 4l8 -10" stroke="#2f9e44" stroke-width="3"/>' }),
  shocked: () => guy({
    limbs: 'M0 -57V-27M0 -49L-16 -64M0 -49L16 -64M0 -27L-11 0M0 -27L11 0',
    face: `<circle cx="0" cy="-72" r="15" fill="#fff"/><circle cx="-6" cy="-75" r="5" fill="#fff" stroke-width="2"/><circle cx="6" cy="-75" r="5" fill="#fff" stroke-width="2"/>${dot(-6, -75, 2)}${dot(6, -75, 2)}<ellipse cx="0" cy="-64" rx="3.5" ry="4.5" fill="${K}" stroke="none"/>`,
    after: '<path d="M-22 -80l-5 -3M22 -80l5 -3M-23 -72h-6M23 -72h6" stroke-width="2"/>',
  }),
  hero: () => guy({
    m: 'flat',
    limbs: 'M0 -57V-27M0 -49L-12 -38L-4 -32M0 -49L12 -38L4 -32M0 -27L-11 0M0 -27L11 0',
    before: `<path d="M-2 -56L-20 -18Q0 -12 20 -18L2 -56Z" fill="${RED}"/>`,
    after: '<path d="M-6 -50l3 3l6 -6" stroke="#ffd84d" stroke-width="2.5"/>',
  }),
  grump: () => guy({
    m: 'frown',
    after: '<path d="M-10 -80l7 3M10 -80l-7 3" stroke-width="2.5"/><path d="M-13 -97q-6 0 -5 -6q1 -6 8 -4q3 -6 10 -2q7 -2 7 5q5 1 3 6q-1 2 -4 2z" fill="#b9bec7" stroke-width="2.5"/><path d="M-6 -93l-1 3M2 -93l-1 3M9 -93l-1 3" stroke="#4dabf7" stroke-width="2"/>',
  }),
  grandma: () => guy({
    m: 'smile',
    limbs: 'M-3 -51L-15 -37M3 -51L17 -36M-6 -22L-8 0M6 -22L8 0',
    before: '<circle cx="0" cy="-90" r="7" fill="#dcdcdc"/><path d="M0 -58L-15 -22H15Z" fill="#c9a7e8"/>',
    after: `${GLASSES}<path d="M-14 -78q-3 6 -1 10M14 -78q3 6 1 10" stroke="#999" stroke-width="2.5"/><path d="M17 -36L19 0M17 -36q0 -7 6 -6" stroke="#8b5a2b" stroke-width="3.5"/>`,
  }),
  baby: () => `
    <ellipse cx="0" cy="-20" rx="12" ry="14" fill="#fff"/>
    <path d="M-11 -15Q0 -5 11 -15"/>
    <path d="M-10 -27l-8 -6M10 -27l8 -6M-6 -7l-4 7M6 -7l4 7"/>
    ${headAt(0, -47, 15, 'none')}
    <path d="M-2 -62q1 -7 6 -6q3 1 1 4"/>
    <circle cx="0" cy="-40.5" r="4" fill="#7cc6ff" stroke-width="2"/>`,
  rich: () => guy({
    m: 'smirk',
    after: `<path d="M-17 -85H17" stroke-width="4"/><rect x="-10" y="-108" width="20" height="23" fill="${K}"/><path d="M-10 -91h20" stroke="${RED}" stroke-width="3"/>
      <circle cx="5.1" cy="-73.8" r="5" stroke-width="2"/><path d="M10 -72q4 8 0 14" stroke-width="1.5"/>
      <path d="M-6 -59L0 -56.5L6 -59V-54L0 -56.5L-6 -54Z" fill="${RED}" stroke-width="2"/>
      <path d="M18 -38q-10 6 -7 14q9 5 18 0q3 -8 -7 -14z" fill="#e2c25b" stroke-width="2.5"/><path d="M17 -38l-2 -4h9l-2 4" stroke-width="2.5"/>
      <text x="20.5" y="-25.5" font-size="11" text-anchor="middle" fill="${K}" stroke="none" font-weight="bold">£</text>`,
  }),
  lawyer: () => guy({
    m: 'smirk',
    after: `<path d="M0 -56L-3.5 -49L0 -38L3.5 -49Z" fill="${RED}" stroke-width="2"/><rect x="9" y="-34" width="20" height="14" rx="2" fill="#8b5a2b"/><path d="M15 -34v-3h8v3" stroke-width="2.5"/><path d="M-14 -80q14 -10 28 0" stroke-width="2.5"/>`,
  }),
  doctor: () => guy({
    m: 'smile',
    after: `<path d="M-14 -78Q0 -86 14 -78" stroke-width="2.5"/><circle cx="0" cy="-84" r="5" fill="#dfe6ee" stroke-width="2.5"/>
      <path d="M-5 -57Q-9 -42 0 -40Q9 -42 5 -57" stroke="#555" stroke-width="2.5"/><circle cx="0" cy="-38" r="3" fill="#999" stroke-width="2"/>
      <path d="M-22 -54h7M-18.5 -57.5v7" stroke="${RED}" stroke-width="3"/>`,
  }),
  clapper: () => guy({
    m: 'smile',
    limbs: 'M0 -57V-27M0 -49L-10 -66L-2 -95M0 -49L10 -66L2 -95M0 -27L-11 0M0 -27L11 0',
    after: '<path d="M-7 -100l-5 -5M7 -100l5 -5M0 -102v-7" stroke-width="2"/>',
  }),
  pilot: () => guy({
    m: 'smile',
    after: `<path d="M-15 -80Q-14 -94 0 -94Q14 -94 15 -80Z" fill="#2b4a8b"/><path d="M-17 -80H21" stroke-width="4"/><circle cx="0" cy="-87" r="2.5" fill="#ffd84d" stroke-width="1.5"/><path d="M0 -56L-3 -49L0 -40L3 -49Z" fill="#2b4a8b" stroke-width="2"/>`,
  }),
  villain: () => guy({
    m: 'none',
    before: '<path d="M-2 -57L-23 -16L23 -16L2 -57Z" fill="#5a1a2a"/>',
    after: `<path d="M-17 -85H17" stroke-width="4"/><rect x="-10" y="-112" width="20" height="27" fill="${K}"/>
      <path d="M0 -66q-5 -4 -10 0q-4 3 -7 -2M0 -66q5 -4 10 0q4 3 7 -2" stroke-width="2.5"/>
      <path d="M-10 -80l7 3M10 -80l-7 3" stroke-width="2.5"/>
      <path d="M15 -35q6 6 2 12q-4 6 2 11" stroke="#a0703c" stroke-width="2.5"/>`,
  }),
  philosopher: () => guy({
    m: 'none',
    limbs: 'M0 -57V-27M0 -49L-15 -35M0 -49L13 -60L16 -74M0 -27L-11 0M0 -27L11 0',
    before: '<path d="M0 -57L-12 -24H12Z" fill="#fff"/>',
    after: `<path d="M-12 -67Q-12 -44 0 -41Q12 -44 12 -67Q6 -61 0 -63Q-6 -61 -12 -67Z" fill="#e5e5e5"/>
      <path d="M-15 -78q-3 -6 1 -11M15 -78q3 -6 -1 -11" stroke="#5fb85a" stroke-width="3.5"/>
      <text x="26" y="-86" font-size="22" fill="${K}" stroke="none" font-weight="bold">?</text>`,
  }),
  chef: () => guy({
    m: 'smile',
    after: `<path d="M-11 -84V-92Q-21 -96 -16 -105Q-10 -113 -3 -107Q2 -116 9 -109Q19 -110 16 -99Q22 -93 11 -91V-84Z" fill="#fff"/>
      <path d="M-6 -66.5q3 -3 6 0q3 -3 6 0" stroke-width="2"/>
      <path d="M-5 -57l5 4l5 -4" fill="${RED}" stroke-width="2"/>
      <path d="M15 -35L24 -56" stroke-width="3"/><rect x="19" y="-68" width="10" height="11" rx="2" fill="#bbb" stroke-width="2.5" transform="rotate(22 24 -62)"/>`,
  }),
  scientist: () => guy({
    before: '<path d="M-13 -80l-8 -6M-9 -86l-5 -9M0 -88v-10M9 -86l5 -9M13 -80l8 -6" stroke-width="3"/>',
    face: `<circle cx="0" cy="-72" r="15" fill="#fff"/><circle cx="-5.5" cy="-74" r="5.5" fill="#bfe6ff" stroke-width="2.5"/><circle cx="5.5" cy="-74" r="5.5" fill="#bfe6ff" stroke-width="2.5"/>${eyes2(0, -74, 5.5, 2)}${MOUTHS.smile(0, -65)}`,
    after: '<path d="M18 -52v8l-7 12h18l-7 -12v-8z" fill="#8ff58f" stroke-width="2.5"/><path d="M16 -52h6" stroke-width="2.5"/><path d="M31 -50l4 -3M32 -42h5M30 -34l4 3" stroke="#2f9e44" stroke-width="2"/>',
  }),
  traveller: () => guy({
    m: 'flat',
    before: '<path d="M-13 -80Q-19 -62 -13 -54M13 -80Q19 -62 13 -54" stroke-width="3.5"/>',
    after: `<path d="M-15 -80Q0 -84 15 -80" stroke="#8b5a2b" stroke-width="3"/><circle cx="-6" cy="-81" r="4.5" fill="#ffd84d" stroke-width="2.5"/><circle cx="6" cy="-81" r="4.5" fill="#ffd84d" stroke-width="2.5"/>
      <path d="M-6 -57h12M3 -56l5 12" stroke="${RED}" stroke-width="3.5"/>
      <circle cx="19" cy="-31" r="6.5" fill="#fff"/><path d="M19 -31v-4M19 -31h3" stroke-width="2"/>
      <path d="M-26 -64h6M-23 -67v6M25 -94h6M28 -97v6" stroke="#4dabf7" stroke-width="2"/>`,
  }),
  chewer: () => guy({
    face: `<circle cx="0" cy="-72" r="15" fill="#fff"/>${eyes2(0, -74, 5)}<path d="M-6 -68q6 10 12 0z" fill="${K}"/><path d="M-3 -67.5v2M0 -67.5v2.5M3 -67.5v2" stroke="#fff" stroke-width="1.5"/>`,
    after: `<circle cx="-9" cy="-56" r="1.5" fill="#c98a3c" stroke="none"/><circle cx="8" cy="-54" r="1.5" fill="#c98a3c" stroke="none"/><circle cx="-4" cy="-50" r="1.5" fill="#c98a3c" stroke="none"/>
      <path d="M12 -42h16l-3 8h-10z" fill="#ffd27a" stroke-width="2.5"/><path d="M12 -40h16" stroke="#5fb85a" stroke-width="2.5"/>
      <path d="M-21 -78l-5 -3M-21 -70h-6M21 -78l5 -3" stroke-width="2"/>`,
  }),
  spoiler: () => guy({
    m: 'open',
    limbs: 'M0 -57V-27M0 -49L-15 -35M0 -49L14 -58L20 -66M0 -27L-11 0M0 -27L11 0',
    after: `<path d="M14 -110h40a6 6 0 0 1 6 6v8a6 6 0 0 1 -6 6h-28l-8 7v-7h-4a6 6 0 0 1 -6 -6v-8a6 6 0 0 1 6 -6z" fill="#fff" stroke-width="2.5"/>
      <text x="34" y="-97" font-size="10" text-anchor="middle" fill="${RED}" stroke="none" font-weight="bold">HE DIES!</text>`,
  }),
  influencer: () => guy({
    m: 'smile',
    before: '<path d="M-12 -82q-12 2 -12 16" stroke-width="4.5"/>',
    after: `<rect x="-11" y="-77" width="9" height="6" rx="2" fill="${K}"/><rect x="2" y="-77" width="9" height="6" rx="2" fill="${K}"/><path d="M-2 -75h4" stroke-width="2"/>
      <path d="M15 -35L29 -86" stroke-width="2.5"/><rect x="23" y="-106" width="13" height="20" rx="2" fill="${K}" transform="rotate(15 29 -96)"/>
      <circle cx="41" cy="-108" r="3.5" fill="${RED}" stroke="none"/><text x="41" y="-114" font-size="8" text-anchor="middle" fill="${RED}" stroke="none" font-weight="bold">LIVE</text>`,
  }),
  bff: () => guy({
    m: 'smile',
    limbs: 'M0 -57V-27M0 -49L-15 -35M0 -49L14 -60L20 -72M0 -27L-11 0M0 -27L11 0',
    after: '<path d="M0 -92c-7 -6 -11 -12 -6 -16c3 -2 6 0 6 3c0 -3 3 -5 6 -3c5 4 1 10 -6 16z" fill="#ff6b8a" stroke-width="2.5"/><path d="M24 -76l4 -2M25 -70h5" stroke-width="2"/>',
  }),
  mime: () => guy({
    m: 'flat',
    limbs: 'M-7 -52L-18 -62L-18 -70M7 -52L18 -62L18 -70M-4 -29L-11 0M4 -29L11 0M0 -57V-56',
    before: '<rect x="-8" y="-57" width="16" height="28" rx="3" fill="#fff"/><path d="M-8 -50h16M-8 -43h16M-8 -36h16" stroke-width="2.5"/>',
    after: `<ellipse cx="2" cy="-86" rx="13" ry="4.5" fill="${K}"/><path d="M2 -90v-4" stroke-width="2.5"/><path d="M-5 -69q-2 4 0 5q2 -1 0 -5" fill="#4dabf7" stroke="none"/><path d="M-24 -74v26M24 -74v26" stroke-dasharray="3 4" stroke-width="1.5"/>`,
  }),
  clown: () => guy({
    m: 'smile',
    before: '<circle cx="-15" cy="-80" r="7.5" fill="#ff9f1c"/><circle cx="15" cy="-80" r="7.5" fill="#4dabf7"/><circle cx="0" cy="-89" r="6.5" fill="#51cf66"/>',
    after: `<circle cx="0" cy="-69" r="4" fill="${RED}" stroke-width="2"/><path d="M-8 -64q8 7 16 0" stroke-width="2.5"/><path d="M-7 -58L0 -55L7 -58V-52L0 -55L-7 -52Z" fill="#ffd84d" stroke-width="2"/><ellipse cx="-14" cy="-2" rx="8" ry="3.5" fill="${RED}"/><ellipse cx="14" cy="-2" rx="8" ry="3.5" fill="${RED}"/>`,
  }),
  author: () => guy({
    m: 'flat',
    limbs: 'M0 -57V-27M0 -49L-12 -38L-8 -33M0 -49L12 -38L8 -33M0 -27L-11 0M0 -27L11 0',
    after: `${GLASSES}<path d="M-15 -41L0 -37L15 -41V-24L0 -20L-15 -24Z" fill="#fff" stroke-width="2.5"/><path d="M0 -37V-20" stroke-width="2"/><path d="M-12 -36l8 2M-12 -31l8 2M4 -34l8 -2" stroke-width="1"/><path d="M15 -82q-2.5 4.5 0 5.5q2.5 -1 0 -5.5" fill="#4dabf7" stroke="none"/>`,
  }),
  ghost: () => `<ellipse cx="0" cy="0" rx="14" ry="2.5" fill="#00000022" stroke="none"/><g transform="translate(0 -8)">
    <path d="M-18 0V-52Q-18 -78 0 -78Q18 -78 18 -52V0L12 -7L6 0L0 -7L-6 0L-12 -7Z" fill="#fff"/>
    <ellipse cx="-6" cy="-54" rx="3" ry="4.5" fill="${K}" stroke="none"/><ellipse cx="6" cy="-54" rx="3" ry="4.5" fill="${K}" stroke="none"/>
    <ellipse cx="0" cy="-42" rx="3.5" ry="4.5" fill="${K}" stroke="none"/>
    <path d="M-18 -36q-8 -2 -10 -10M18 -36q8 -2 10 -10"/></g>`,
  robot: () => `
    <path d="M0 -92V-101"/><circle cx="0" cy="-104" r="3.5" fill="${RED}"/>
    <path d="M-13 -58L-22 -42M13 -58L22 -42M-6 -34V0M6 -34V0M-11 0h6M5 0h6"/>
    <rect x="-14" y="-92" width="28" height="24" rx="4" fill="#cfd4da"/>
    <rect x="-9" y="-85" width="6" height="6" fill="#4dabf7" stroke-width="2"/><rect x="3" y="-85" width="6" height="6" fill="#4dabf7" stroke-width="2"/>
    <path d="M-6 -74h12" stroke-width="2.5"/><path d="M0 -68v4"/>
    <rect x="-13" y="-64" width="26" height="30" rx="4" fill="#cfd4da"/>
    <path d="M0 -43c-6 -5 -8 -9 -5 -12c2 -2 5 -1 5 2c0 -3 3 -4 5 -2c3 3 1 7 -5 12z" fill="#ff6b8a" stroke-width="2"/>`,
  alien: () => `
    <path d="M-6 -86L-13 -100M6 -86L13 -100" stroke-width="2.5"/><circle cx="-13" cy="-102" r="3.5" fill="#ffd84d" stroke-width="2"/><circle cx="13" cy="-102" r="3.5" fill="#ffd84d" stroke-width="2"/>
    <path d="${LIMBS}"/>
    <ellipse cx="0" cy="-70" rx="16" ry="18" fill="#9be37a"/>
    <ellipse cx="-6.5" cy="-72" rx="4.5" ry="7" fill="${K}" stroke="none" transform="rotate(-25 -6.5 -72)"/><ellipse cx="6.5" cy="-72" rx="4.5" ry="7" fill="${K}" stroke="none" transform="rotate(25 6.5 -72)"/>
    <circle cx="-7.5" cy="-75" r="1.5" fill="#fff" stroke="none"/><circle cx="5.5" cy="-75" r="1.5" fill="#fff" stroke="none"/>
    <path d="M-3 -59h6" stroke-width="2"/>
    <rect x="15" y="-48" width="15" height="19" rx="1" fill="#fff" stroke-width="2.5"/><path d="M18 -42h9M18 -37h6" stroke-width="1.5"/>`,
  sleeper: () => `
    <ellipse cx="-30" cy="-6" rx="14" ry="5.5" fill="#fff"/>
    <path d="M-20 -3Q-18 -21 0 -21H26Q35 -21 35 -3Z" fill="#9bd1ff"/>
    <path d="M-6 -16l4 4M8 -16l4 4M22 -16l4 4" stroke="#fff" stroke-width="2"/>
    <circle cx="-30" cy="-17" r="12" fill="#fff"/>
    <path d="M-35 -19q2 2 4 0M-28 -19q2 2 4 0" stroke-width="2"/><circle cx="-30" cy="-12" r="1.6" fill="${K}" stroke="none"/>
    <text x="-18" y="-34" font-size="13" fill="${K}" stroke="none" font-weight="bold">z</text><text x="-9" y="-46" font-size="18" fill="${K}" stroke="none" font-weight="bold">Z</text>`,

  cat: () => `
    <path d="M10 -4q22 -2 18 -22q-1 -5 -5 -3"/>
    <path d="M-14 0Q-18 -26 0 -30Q18 -26 14 0Z" fill="#f7b267"/>
    <path d="M-7 0v-5M7 0v-5" stroke-width="2.5"/>
    <path d="M-12 -50L-11 -64L-2 -55ZM12 -50L11 -64L2 -55Z" fill="#f7b267"/>
    <circle cx="0" cy="-44" r="13" fill="#f7b267"/>
    <path d="M-5 -56l1 3M0 -57v3M5 -56l-1 3" stroke-width="2"/>
    ${eyes2(0, -46, 5)}
    <path d="M-2 -41h4l-2 2z" fill="#ff7b9c" stroke-width="1.5"/>
    <path d="M-6 -39l-11 -2M-6 -37l-11 3M6 -39l11 -2M6 -37l11 3" stroke-width="1.6"/>`,
  dog: () => dog(),
  puppy: () => `<g transform="scale(.74)">${dog('#fff', '#5a3a22')}<ellipse cx="7" cy="-50" rx="5" ry="4" fill="#5a3a22" stroke="none" opacity=".5"/></g>`,
  bee: () => `<g transform="translate(0 -44)">
    <ellipse cx="-4" cy="-16" rx="7" ry="11" fill="#d6f0ff" transform="rotate(-20 -4 -16)"/><ellipse cx="7" cy="-15" rx="7" ry="11" fill="#d6f0ff" transform="rotate(22 7 -15)"/>
    <path d="M18 0l7 1l-7 3"/>
    <ellipse cx="0" cy="0" rx="18" ry="12.5" fill="#ffd84d"/>
    <path d="M-4 -11.5V11.5M6 -11V11" stroke-width="5"/>
    <circle cx="-19" cy="-3" r="8" fill="${K}"/><circle cx="-21.5" cy="-5" r="2" fill="#fff" stroke="none"/>
    <path d="M-22 -10q-2 -8 -7 -9M-18 -10q0 -8 3 -10" stroke-width="2"/>
    <path d="M-2 24q8 8 20 2" stroke-dasharray="2 5" stroke-width="2"/></g>`,
  mosquito: () => `<g transform="translate(0 -34)">
    <path d="M-4 3L-14 22L-18 34M2 3L0 22L-2 34M8 3L14 22L18 34" stroke-width="2"/>
    <ellipse cx="2" cy="-10" rx="5" ry="11" fill="#eef4f8" transform="rotate(-25 2 -10)" stroke-width="2"/><ellipse cx="10" cy="-9" rx="5" ry="10" fill="#eef4f8" transform="rotate(25 10 -9)" stroke-width="2"/>
    <ellipse cx="6" cy="0" rx="14" ry="4.5" fill="#bfa98a"/>
    <circle cx="-11" cy="-2" r="5.5" fill="#bfa98a"/>${dot(-12.5, -3.5, 1.8)}
    <path d="M-15 -7l5 1" stroke-width="2"/><path d="M-16 1L-31 7" stroke-width="2"/></g>`,
  panda: () => `
    <path d="M20 -4L27 -52" stroke="#5fb85a" stroke-width="5"/><path d="M22 -20l4 -2M24 -36l4 -2" stroke-width="2"/>
    <ellipse cx="0" cy="-20" rx="19" ry="19" fill="#fff"/>
    <ellipse cx="-11" cy="-3" rx="7" ry="5" fill="${K}"/><ellipse cx="11" cy="-3" rx="7" ry="5" fill="${K}"/>
    <ellipse cx="-15" cy="-25" rx="5.5" ry="10" fill="${K}" transform="rotate(20 -15 -25)"/><ellipse cx="15" cy="-25" rx="5.5" ry="10" fill="${K}" transform="rotate(-20 15 -25)"/>
    <circle cx="-12" cy="-60" r="6" fill="${K}"/><circle cx="12" cy="-60" r="6" fill="${K}"/>
    <circle cx="0" cy="-48" r="15" fill="#fff"/>
    <ellipse cx="-6" cy="-49" rx="4" ry="5.5" fill="${K}" transform="rotate(25 -6 -49)"/><ellipse cx="6" cy="-49" rx="4" ry="5.5" fill="${K}" transform="rotate(-25 6 -49)"/>
    <circle cx="-5.5" cy="-50" r="1.5" fill="#fff" stroke="none"/><circle cx="5.5" cy="-50" r="1.5" fill="#fff" stroke="none"/>
    <ellipse cx="0" cy="-42" rx="2.5" ry="1.8" fill="${K}"/><path d="M-3 -38q3 2 6 0" stroke-width="2"/>`,
  hamster: () => `
    <circle cx="-12" cy="-31" r="5" fill="#ffb3c1"/><circle cx="12" cy="-31" r="5" fill="#ffb3c1"/>
    <ellipse cx="0" cy="-17" rx="20" ry="17" fill="#f2c08a"/>
    <ellipse cx="0" cy="-11" rx="11" ry="9" fill="#fff3e0" stroke="none"/>
    ${eyes2(0, -22, 7, 2.2)}
    <circle cx="0" cy="-18" r="1.8" fill="#ff7b9c" stroke="none"/>
    <circle cx="-13" cy="-15" r="3.5" fill="#ffb3c1" stroke="none"/><circle cx="13" cy="-15" r="3.5" fill="#ffb3c1" stroke="none"/>
    <path d="M-3 -14q3 2 6 0" stroke-width="1.5"/><path d="M-8 -1v-3M8 -1v-3" stroke-width="2.5"/>`,
  ant: () => `<g transform="translate(0 -2)">
    <path d="M-6 -12L-14 -2M-3 -12L-4 -1M0 -12L8 -2M-5 -13L-12 -20M-1 -13L0 -22" stroke-width="2"/>
    <ellipse cx="13" cy="-15" rx="9.5" ry="7.5" fill="${K}"/>
    <ellipse cx="-3" cy="-13" rx="6" ry="4.5" fill="${K}"/>
    <circle cx="-15" cy="-16" r="6" fill="${K}"/><circle cx="-17" cy="-17.5" r="1.8" fill="#fff" stroke="none"/>
    <path d="M-17 -21Q-20 -30 -26 -30M-14 -22Q-14 -30 -9 -32" stroke-width="2"/></g>`,
  goldfish: () => `
    <path d="M-20 -50Q-38 -26 -20 -2H20Q38 -26 20 -50Z" fill="#d4efff"/>
    <path d="M-15 -8q5 -3 9 0q4 -3 9 0q5 -3 9 0" stroke="#a0703c" stroke-width="2"/>
    <path d="M-23 -50h46" stroke-width="4"/>
    <path d="M7 -24L17 -31V-17Z" fill="#ff8c2b" stroke-width="2.5"/>
    <ellipse cx="-2" cy="-24" rx="10" ry="7" fill="#ff8c2b" stroke-width="2.5"/>
    ${dot(-7, -26, 1.6)}<circle cx="-11" cy="-22" r="1.3" fill="${K}" stroke="none"/>
    <circle cx="-14" cy="-35" r="2" stroke-width="1.5"/><circle cx="-17" cy="-43" r="1.5" stroke-width="1.5"/>`,
  lobster: () => `
    <path d="M-2 -32Q-10 -56 -22 -60M2 -32Q10 -56 22 -60" stroke-width="1.8"/>
    <path d="M-9 -16l-7 4M-9 -10l-7 5M9 -16l7 4M9 -10l7 5" stroke-width="2"/>
    <path d="M-7 -24L-16 -36M7 -24L16 -36" stroke-width="3"/>
    <path d="M-16 -36q-11 -4 -9 -16q5 3 7 2q0 -8 7 -6q4 9 -5 20z" fill="${RED}" stroke-width="2.5"/>
    <path d="M16 -36q11 -4 9 -16q-5 3 -7 2q0 -8 -7 -6q-4 9 5 20z" fill="${RED}" stroke-width="2.5"/>
    <path d="M-6 -4L-11 0H11L6 -4Z" fill="${RED}" stroke-width="2.5"/>
    <ellipse cx="0" cy="-18" rx="9" ry="14" fill="${RED}"/>
    <path d="M-8 -14h16M-7 -8h14" stroke-width="2"/>
    <path d="M-3 -31l-3 -8M3 -31l3 -8" stroke-width="2"/>${dot(-6, -40, 2.6)}${dot(6, -40, 2.6)}`,
  duck: () => `
    <path d="M18 -16l10 -8l-2 12z" fill="#ffd84d"/>
    <ellipse cx="2" cy="-12" rx="22" ry="12" fill="#ffd84d"/>
    <path d="M2 -12q8 -1 13 -8" stroke-width="2.5"/>
    <circle cx="-8" cy="-32" r="11" fill="#ffd84d"/>
    <path d="M-18 -33L-30 -30L-18 -26Z" fill="#ff8c2b" stroke-width="2.5"/>
    ${dot(-11, -35, 2)}<path d="M-4 -38q3 -2 5 1" stroke="#fff" stroke-width="2"/>`,
  seagull: () => bird('#fff', '#b9bec7', `
    <path d="M-22 -37L-32 -35L-22 -32Z" fill="#ffd84d" stroke-width="2"/>
    <rect x="-41" y="-38" width="13" height="4" rx="1" fill="#ffe08a" stroke-width="1.5" transform="rotate(-12 -34 -36)"/>
    ${dot(-15, -38, 2)}<path d="M-20 -43l7 3" stroke-width="2.5"/>`),
  pigeon: () => bird('#a5abb5', '#7d838c', `
    <path d="M-19 -31q5 7 11 4" stroke="#8a5cc6" stroke-width="3"/><path d="M-17 -28q5 5 10 2" stroke="#3fb37f" stroke-width="2"/>
    <path d="M-22 -37L-28 -35L-22 -33Z" fill="#555" stroke-width="2"/>
    <circle cx="-15" cy="-38" r="3.5" fill="#ff9f1c" stroke-width="1.5"/>${dot(-15, -38, 1.5)}`),
  cow: () => `<g transform="scale(.92)">
    <path d="M-18 -16V0M-10 -16V0M12 -16V0M20 -16V0" stroke-width="3.5"/>
    <path d="M26 -36q8 4 6 16" stroke-width="2.5"/>
    <rect x="-24" y="-42" width="50" height="28" rx="12" fill="#fff"/>
    <path d="M-12 -41q8 4 4 12q-8 2 -10 -4z" fill="${K}" stroke="none"/><path d="M10 -37q10 -2 10 8q-8 4 -12 -2z" fill="${K}" stroke="none"/>
    <path d="M4 -14q4 6 8 0" fill="#ffb3c1" stroke-width="2"/>
    <path d="M-35 -56l-4 -7M-21 -56l4 -7" stroke-width="3"/>
    <ellipse cx="-28" cy="-46" rx="11" ry="12" fill="#fff"/>
    <ellipse cx="-30" cy="-38" rx="8.5" ry="5.5" fill="#ffb3c1"/>${dot(-33, -38, 1.5)}${dot(-27, -38, 1.5)}
    ${dot(-32, -50, 2)}${dot(-24, -50, 2)}</g>`,
  teddy: () => `
    <circle cx="-12" cy="-58" r="6" fill="#b07a46"/><circle cx="12" cy="-58" r="6" fill="#b07a46"/>
    <ellipse cx="-16" cy="-26" rx="5" ry="9" fill="#b07a46" transform="rotate(25 -16 -26)"/><ellipse cx="16" cy="-26" rx="5" ry="9" fill="#b07a46" transform="rotate(-25 16 -26)"/>
    <ellipse cx="0" cy="-20" rx="16" ry="18" fill="#b07a46"/>
    <ellipse cx="0" cy="-18" rx="9" ry="10" fill="#e3c39d" stroke="none"/>
    <path d="M-4 -22l3 3M1 -22l3 3" stroke-width="1.5"/>
    <ellipse cx="-11" cy="-5" rx="7" ry="6" fill="#b07a46"/><ellipse cx="11" cy="-5" rx="7" ry="6" fill="#b07a46"/>
    <circle cx="0" cy="-48" r="14" fill="#b07a46"/>
    <ellipse cx="0" cy="-43" rx="6" ry="4.5" fill="#e3c39d"/><ellipse cx="0" cy="-45" rx="2.2" ry="1.6" fill="${K}"/>
    ${eyes2(0, -51, 5, 2.4)}`,
  gnome: () => `
    <path d="M-13 -26L-16 -6H16L13 -26Z" fill="#4d7fd6"/>
    <ellipse cx="-8" cy="-3" rx="7" ry="3.5" fill="#8b5a2b"/><ellipse cx="8" cy="-3" rx="7" ry="3.5" fill="#8b5a2b"/>
    <circle cx="0" cy="-46" r="10" fill="#f3d9a8"/>
    <path d="M-12 -46Q-12 -20 0 -16Q12 -20 12 -46Q6 -40 0 -42Q-6 -40 -12 -46Z" fill="#fff"/>
    <circle cx="0" cy="-44" r="3.5" fill="#ffb3a7" stroke-width="2"/>${eyes2(0, -49, 4.5, 1.8)}
    <path d="M-14 -50L0 -96L14 -50Z" fill="${RED}"/>`,
  hedgehog: () => `
    <path d="M-12 -6L-18 -14L-12 -20L-16 -30L-6 -28L-6 -40L3 -32L8 -44L12 -32L21 -38L20 -26L30 -26L25 -16L32 -10L22 -4Z" fill="#8b5a2b"/>
    <ellipse cx="-12" cy="-11" rx="13" ry="9" fill="#e3c39d"/>
    <circle cx="-25" cy="-12" r="2.6" fill="${K}"/>${dot(-14, -15, 2)}
    <path d="M-20 -7q3 2 5 0" stroke-width="1.5"/><path d="M-8 -2v2M8 -4v4" stroke-width="2.5"/>`,

  tree: () => `
    <path d="M-6 0L-5 -32H5L6 0Z" fill="#a0703c"/>
    <path d="M-24 -36Q-36 -50 -24 -62Q-24 -80 -6 -80Q4 -92 18 -80Q34 -76 30 -60Q40 -46 26 -36Q14 -28 0 -34Q-12 -28 -24 -36Z" fill="#7cc95a"/>
    <path d="M-12 -55q4 -4 8 0M8 -66q4 -4 8 0M10 -46q4 -4 8 0" stroke-width="2"/>`,
  solar: () => `
    <path d="M0 0V-28M-12 0H12"/>
    <path d="M-34 -28H34L24 -70H-24Z" fill="#4d7fd6"/>
    <path d="M-30.7 -42H30.7M-27.3 -56H27.3M-11.3 -28L-8 -70M11.3 -28L8 -70" stroke="#cfe0ff" stroke-width="2"/>
    <path d="M-34 -28H34L24 -70H-24Z"/>
    <path d="M-20 -64h7" stroke="#fff" stroke-width="2.5"/>
    <circle cx="30" cy="-86" r="7" fill="#ffd84d" stroke-width="2.5"/><path d="M30 -98v-4M42 -86h4M39 -95l3 -3" stroke-width="2"/>`,
  painting: () => `
    <path d="M-20 0L-8 -76M20 0L8 -76M0 -76V0M-14 -22H14" stroke="#8b5a2b"/>
    <rect x="-27" y="-90" width="54" height="62" fill="#e2b13c"/>
    <rect x="-21" y="-84" width="42" height="50" fill="#a9c79a" stroke-width="2"/>
    <path d="M-15 -34Q-14 -52 0 -52Q14 -52 15 -34Z" fill="#5b3a29" stroke-width="2"/>
    <ellipse cx="0" cy="-62" rx="7.5" ry="9.5" fill="#f3d9a8" stroke-width="2"/>
    <path d="M-8 -56Q-11 -74 0 -73Q11 -74 8 -56" stroke="#3a2618" stroke-width="3"/>
    ${dot(-3, -63, 1.2)}${dot(3, -63, 1.2)}<path d="M-2.5 -57.5q3 1.5 5 -1" stroke-width="1.5"/>`,
  pizza: () => `
    <path d="M-24 -8L24 -8L0 -74Z" fill="#ffd27a"/>
    <path d="M-27 -8Q0 2 27 -8" stroke="#c98a3c" stroke-width="9"/>
    <rect x="-14" y="-33" width="7" height="7" fill="#fff27a" stroke-width="2" transform="rotate(12 -10 -29)"/><rect x="2" y="-47" width="7" height="7" fill="#fff27a" stroke-width="2"/><rect x="-3" y="-63" width="6" height="6" fill="#fff27a" stroke-width="2"/>
    <circle cx="10" cy="-31" r="4" fill="#ff9aa2" stroke-width="2"/><circle cx="-6" cy="-47" r="3.5" fill="#ff9aa2" stroke-width="2"/>
    ${eyes2(0, -19, 5, 2)}<ellipse cx="0" cy="-14" rx="2" ry="2.5" fill="${K}" stroke="none"/>`,
  vacuum: () => `
    <ellipse cx="0" cy="-7" rx="27" ry="8" fill="#555"/>
    <ellipse cx="0" cy="-12" rx="27" ry="8.5" fill="#8a8f98"/>
    <circle cx="0" cy="-17" r="2.6" fill="#7cff7c" stroke-width="1.5"/>
    ${eyes2(0, -11, 8, 1.8)}`,
  phone: () => `
    <rect x="-16" y="-62" width="32" height="58" rx="6" fill="${K}"/>
    <rect x="-12" y="-56" width="24" height="44" rx="2" fill="#bfe6ff" stroke="none"/>
    <path d="M-11 -18L-4 -30L1 -24L5 -28L11 -18Z" fill="#7cc95a" stroke-width="2"/>
    <circle cx="5" cy="-44" r="3.5" fill="#ffd84d" stroke-width="1.5"/>
    <circle cx="0" cy="-8" r="1.8" fill="#fff" stroke="none"/>`,
  snowman: () => `
    <path d="M-12 -48L-28 -60M-24 -57l-3 -6M12 -48L28 -60M24 -57l2 -6" stroke="#8b5a2b" stroke-width="3"/>
    <circle cx="0" cy="-17" r="17" fill="#fff"/><circle cx="0" cy="-45" r="13" fill="#fff"/><circle cx="0" cy="-67" r="11" fill="#fff"/>
    <path d="M-10 -56h20" stroke="${RED}" stroke-width="5"/>
    ${dot(0, -46, 2)}${dot(0, -38, 2)}${dot(0, -22, 2)}
    <path d="M-12 -76h24" stroke-width="3.5"/><rect x="-8" y="-92" width="16" height="16" fill="${K}"/>
    ${eyes2(0, -69, 4)}<path d="M0 -65l12 2l-12 2z" fill="#ff8c2b" stroke-width="2"/>`,
  toaster: () => `
    <rect x="-14" y="-58" width="11" height="18" rx="3" fill="#d9a066"/><rect x="3" y="-56" width="11" height="16" rx="3" fill="#d9a066"/>
    <path d="M-16 -6v4M16 -6v4" stroke-width="4"/>
    <rect x="-24" y="-44" width="48" height="38" rx="10" fill="#d9dde3"/>
    <path d="M-14 -44h11M3 -44h11" stroke-width="4"/>
    <path d="M24 -28h6" stroke-width="4"/>
    <circle cx="-8" cy="-28" r="4.5" fill="#fff" stroke-width="2"/><circle cx="8" cy="-28" r="4.5" fill="#fff" stroke-width="2"/>${dot(-8, -28, 1.8)}${dot(8, -28, 1.8)}
    <ellipse cx="0" cy="-16" rx="2.5" ry="3" fill="${K}" stroke="none"/>
    <text x="26" y="-48" font-size="20" fill="${K}" stroke="none" font-weight="bold">!</text>`,
  box: () => `
    <path d="M-26 0V-40H26V0Z" fill="#d9a066"/>
    <path d="M-29 -40H29V-48H-29Z" fill="#c98a50"/>
    <path d="M0 -48V-30" stroke="#f0dcb4" stroke-width="5"/>
    <text x="0" y="-8" text-anchor="middle" font-size="26" font-weight="bold" fill="${K}" stroke="none">?</text>
    <circle cx="-17" cy="-28" r="1.8" fill="${K}" stroke="none"/><circle cx="17" cy="-28" r="1.8" fill="${K}" stroke="none"/><circle cx="-17" cy="-20" r="1.8" fill="${K}" stroke="none"/><circle cx="17" cy="-20" r="1.8" fill="${K}" stroke="none"/>`,
  laptop: () => `
    <rect x="-24" y="-52" width="48" height="36" rx="3" fill="#333"/>
    <path d="M-18 -44h12M-14 -38h18M-14 -32h10M-18 -26h14" stroke="#7cff7c" stroke-width="2.5"/>
    <circle cx="18" cy="-46" r="3" fill="#ff6b6b" stroke="none"/>
    <path d="M-32 -2H32L26 -16H-26Z" fill="#aab0b8"/>
    <path d="M-6 -9h12" stroke-width="2"/>`,
  plant: () => `
    <path d="M0 -32Q-30 -40 -26 -70Q-8 -60 0 -32Z" fill="#5fb85a"/>
    <path d="M0 -32Q30 -44 24 -76Q6 -62 0 -32Z" fill="#7cc95a"/>
    <path d="M0 -32Q-6 -66 6 -92Q14 -64 0 -32Z" fill="#4ea84a"/>
    <path d="M-2 -36Q-14 -50 -20 -62M2 -38Q14 -54 20 -68M1 -40Q2 -64 5 -82" stroke-width="1.5"/>
    <path d="M-15 0L-18 -26H18L15 0Z" fill="#d9774a"/>
    <rect x="-20" y="-32" width="40" height="7" rx="2" fill="#d9774a"/>`,
  router: () => `
    <path d="M-16 -18L-20 -44M16 -18L20 -44" stroke-width="3"/>
    <rect x="-26" y="-20" width="52" height="16" rx="4" fill="#f1f3f5"/>
    <path d="M-18 -4v4M18 -4v4" stroke-width="3"/>
    <circle cx="-14" cy="-12" r="2" fill="#51cf66" stroke="none"/><circle cx="-7" cy="-12" r="2" fill="#51cf66" stroke="none"/><circle cx="0" cy="-12" r="2" fill="#ffd84d" stroke="none"/><circle cx="7" cy="-12" r="2" fill="#51cf66" stroke="none"/>
    <path d="M-10 -56Q0 -64 10 -56M-17 -63Q0 -76 17 -63M-24 -70Q0 -88 24 -70" stroke="#4dabf7" stroke-width="3"/>
    <circle cx="0" cy="-50" r="2.5" fill="#4dabf7" stroke="none"/>`,
  money: () => `
    <ellipse cx="-24" cy="-3" rx="8" ry="3.5" fill="#ffd84d"/><ellipse cx="-22" cy="-7" rx="8" ry="3.5" fill="#ffd84d"/>
    <path d="M-9 -44Q-28 -26 -22 -6Q0 4 22 -6Q28 -26 9 -44Z" fill="#e2c25b"/>
    <path d="M-8 -45L-14 -56Q0 -50 14 -56L8 -45" fill="#e2c25b"/>
    <path d="M-10 -44h20" stroke-width="4"/>
    <text x="0" y="-12" text-anchor="middle" font-size="22" font-weight="bold" fill="${K}" stroke="none">£1M</text>`,
  king: () => guy({
    m: 'smirk',
    before: '<path d="M-2 -57L-21 -14Q0 -8 21 -14L2 -57Z" fill="#9c36b5"/><path d="M-21 -14Q0 -8 21 -14" stroke="#fff" stroke-width="5"/><path d="M-21 -14Q0 -8 21 -14" stroke-width="1.5" stroke-dasharray="2 4"/>',
    after: `<path d="M-12 -85L-14 -101L-6 -93L0 -104L6 -93L14 -101L12 -85Z" fill="#ffd43b"/><circle cx="0" cy="-92" r="1.8" fill="${RED}" stroke="none"/><path d="M15 -35L19 -60" stroke="#c98a50" stroke-width="3"/><circle cx="19.5" cy="-63" r="4" fill="#ffd43b" stroke-width="2.5"/>`,
  }),
  zombie: () => guy({
    limbs: 'M0 -57V-27M0 -50L22 -52M0 -45L22 -42M0 -27L-9 0M0 -27L13 -2',
    face: `<circle cx="0" cy="-72" r="15" fill="#a9e34b"/><circle cx="-5" cy="-75" r="4" fill="#fff" stroke-width="2"/>${dot(-5, -75, 1.6)}${dot(6, -74, 2.2)}<path d="M-7 -64l2 -2l2 2l2 -2l2 2l2 -2l2 2" stroke-width="2"/><path d="M7 -84l3 4M10 -84l-3 4" stroke-width="1.6"/>`,
    after: '<path d="M-5 -40l4 3l3 -3" stroke-width="2"/>',
  }),
  wizard: () => guy({
    m: 'none',
    limbs: 'M0 -49L-15 -35M0 -49L17 -40M-5 -22L-9 0M5 -22L9 0',
    before: '<path d="M0 -57L-13 -22H13Z" fill="#4c6ef5"/>',
    after: `<path d="M-12 -67Q-12 -40 0 -36Q12 -40 12 -67Q6 -61 0 -63Q-6 -61 -12 -67Z" fill="#e9ecef"/>
      <path d="M-17 -84H17L2 -122Z" fill="#4c6ef5"/><path d="M-19 -84H19" stroke-width="4"/>
      <path d="M-2 -104l1.5 4h4l-3.2 2.4l1.2 4l-3.5 -2.5l-3.5 2.5l1.2 -4l-3.2 -2.4h4z" fill="#ffd43b" stroke-width="1"/>
      <path d="M18 -40L22 0" stroke="#8b5a2b" stroke-width="3.5"/><circle cx="17" cy="-44" r="4.5" fill="#74c0fc" stroke-width="2.5"/>`,
  }),
  astronaut: () => `
    <rect x="-18" y="-60" width="9" height="22" rx="3" fill="#ced4da"/>
    <rect x="-11" y="-32" width="9" height="32" rx="4" fill="#f8f9fa"/><rect x="2" y="-32" width="9" height="32" rx="4" fill="#f8f9fa"/>
    <rect x="-21" y="-56" width="8" height="22" rx="4" fill="#f8f9fa" transform="rotate(14 -17 -56)"/>
    <rect x="12" y="-72" width="8" height="22" rx="4" fill="#f8f9fa" transform="rotate(-28 16 -56)"/>
    <rect x="-12" y="-60" width="24" height="32" rx="7" fill="#f8f9fa"/>
    <rect x="-7" y="-54" width="8" height="5" fill="#ff6b6b" stroke-width="1.5"/>
    <circle cx="0" cy="-74" r="17" fill="#f8f9fa"/>
    <ellipse cx="0" cy="-74" rx="11" ry="9" fill="#5c7cfa"/>
    <path d="M-6 -78q3 -4 7 -3" stroke="#fff" stroke-width="2"/>`,
  firefighter: () => guy({
    m: 'flat',
    before: '<rect x="-9" y="-56" width="18" height="28" rx="3" fill="#ffd43b"/><path d="M-9 -44h18" stroke="#adb5bd" stroke-width="3"/>',
    after: `<path d="M-16 -79Q-15 -97 0 -97Q15 -97 16 -79Z" fill="${RED}"/><path d="M-20 -79H24" stroke-width="4"/><rect x="-4" y="-94" width="8" height="8" rx="1" fill="#ffd43b" stroke-width="1.8"/>
      <path d="M15 -35q10 4 12 14q1 6 -4 8" stroke="#495057" stroke-width="4"/><path d="M21 -14l6 -2" stroke-width="3"/>`,
  }),
  penguin: () => `
    <path d="M-8 -2l-7 2h10zM8 -2l7 2h-10z" fill="#ff922b" stroke-width="2"/>
    <path d="M-16 -36q-9 10 -6 20M16 -36q9 10 6 20" stroke-width="5"/>
    <ellipse cx="0" cy="-28" rx="17" ry="27" fill="${K}"/>
    <ellipse cx="0" cy="-22" rx="11" ry="19" fill="#fff" stroke="none"/>
    <circle cx="-5" cy="-44" r="3" fill="#fff" stroke="none"/><circle cx="5" cy="-44" r="3" fill="#fff" stroke="none"/>${dot(-5, -44, 1.5)}${dot(5, -44, 1.5)}
    <path d="M-4 -39l4 5l4 -5z" fill="#ff922b" stroke-width="1.8"/>`,
  chicken: () => `
    <path d="M-4 -12l-2 12M4 -12l2 12M-10 0h6M2 0h7" stroke="#ff922b" stroke-width="2.5"/>
    <path d="M14 -30l12 -10l-2 14z" fill="#fff"/>
    <ellipse cx="2" cy="-24" rx="17" ry="14" fill="#fff"/>
    <path d="M-2 -26q8 -2 10 6" stroke-width="2.5"/>
    <path d="M-17 -48q1 -7 5 -2q3 -6 5 0q3 -4 3 2" fill="${RED}" stroke-width="2"/>
    <circle cx="-12" cy="-40" r="9" fill="#fff"/>
    <path d="M-21 -41l-8 2l8 3z" fill="#ffd43b" stroke-width="2"/>
    <path d="M-18 -35q-3 5 1 6" fill="${RED}" stroke-width="1.8"/>
    ${dot(-13, -42, 1.8)}`,
  egg: () => `<path d="M0 -44C-12 -44 -17 -26 -17 -16C-17 -5 -9 0 0 0C9 0 17 -5 17 -16C17 -26 12 -44 0 -44Z" fill="#fff4e0"/><path d="M-10 -22l4 3l4 -4l4 3" stroke-width="1.8"/><path d="M-9 -32q2 -6 6 -8" stroke="#fff" stroke-width="2.5"/>`,
  frog: () => `
    <path d="M-18 -2q-6 2 -9 0M18 -2q6 2 9 0" stroke-width="3"/>
    <ellipse cx="0" cy="-14" rx="20" ry="13" fill="#69db7c"/>
    <ellipse cx="0" cy="-8" rx="10" ry="4.5" fill="#d3f9d8" stroke="none"/>
    <circle cx="-9" cy="-27" r="7" fill="#69db7c"/><circle cx="9" cy="-27" r="7" fill="#69db7c"/>
    <circle cx="-9" cy="-28" r="3.5" fill="#fff" stroke-width="1.5"/><circle cx="9" cy="-28" r="3.5" fill="#fff" stroke-width="1.5"/>${dot(-9, -28, 1.6)}${dot(9, -28, 1.6)}
    <path d="M-9 -16q9 6 18 0" stroke-width="2.5"/>`,
  frogking: () => `${ICONS.frog()}<path d="M-7 -33l-1 -10l4.5 4.5l3.5 -7l3.5 7l4.5 -4.5l-1 10z" fill="#ffd43b" stroke-width="1.8"/>`,
  cake: () => `
    <path d="M-30 0h60" stroke-width="4"/>
    <path d="M-14 -31v-12M0 -31v-14M14 -31v-12" stroke="#4dabf7" stroke-width="3.5"/>
    <path d="M-14 -46q-3 -4 0 -8q3 4 0 8zM0 -48q-3 -4 0 -8q3 4 0 8zM14 -46q-3 -4 0 -8q3 4 0 8z" fill="#ffd43b" stroke-width="1.5"/>
    <rect x="-24" y="-31" width="48" height="29" rx="3" fill="#f3d9fa"/>
    <path d="M-24 -23q6 7 12 0t12 0t12 0t12 0V-31H-24Z" fill="#fff" stroke-width="2.5"/>
    <circle cx="-12" cy="-12" r="1.6" fill="#ff6b6b" stroke="none"/><circle cx="2" cy="-9" r="1.6" fill="#4dabf7" stroke="none"/><circle cx="13" cy="-14" r="1.6" fill="#51cf66" stroke="none"/><circle cx="-4" cy="-16" r="1.6" fill="#ffd43b" stroke="none"/>`,
  dino: () => `
    <path d="M12 -20Q34 -18 42 -6Q28 -9 14 -11" fill="#8ce99a"/>
    <path d="M-8 -12V0M8 -12V0" stroke-width="5"/>
    <path d="M-12 -34L-16 -47L-8 -41L-4 -53L2 -42L8 -51L11 -36Z" fill="#ffa94d" stroke-width="2.5"/>
    <path d="M-10 -32Q-16 -48 -22 -57" stroke-width="11"/><path d="M-10 -32Q-16 -48 -22 -57" stroke="#8ce99a" stroke-width="6"/>
    <ellipse cx="0" cy="-24" rx="18" ry="15" fill="#8ce99a"/>
    <ellipse cx="-27" cy="-61" rx="11" ry="7.5" fill="#8ce99a"/>
    ${dot(-29, -63, 1.8)}<path d="M-36 -58q4 2 8 0" stroke-width="1.8"/>
    <circle cx="4" cy="-28" r="2.5" fill="#51cf66" stroke="none"/><circle cx="-6" cy="-18" r="2" fill="#51cf66" stroke="none"/>`,
  unicorn: () => `
    <path d="M-14 -18v18M-6 -18v18M9 -18v18M17 -18v18" stroke-width="3.5"/>
    <path d="M21 -30q14 -2 10 18" stroke="#cc5de8" stroke-width="5"/>
    <ellipse cx="2" cy="-26" rx="21" ry="12" fill="#fff"/>
    <path d="M-14 -32L-21 -52" stroke-width="12"/><path d="M-14 -32L-21 -52" stroke="#fff" stroke-width="7"/>
    <ellipse cx="-27" cy="-56" rx="11" ry="8" fill="#fff" transform="rotate(-18 -27 -56)"/>
    <path d="M-25 -63L-21 -82L-18 -62Z" fill="#ffd43b" stroke-width="2"/>
    <path d="M-17 -60q7 4 4 12q6 3 3 11" stroke="#f783ac" stroke-width="4"/>
    ${dot(-28, -58, 1.8)}<circle cx="-35" cy="-53" r="1" fill="${K}" stroke="none"/>`,
  trophy: () => `
    <path d="M-16 0h32" stroke-width="4"/>
    <rect x="-12" y="-10" width="24" height="9" fill="#8b5a2b"/>
    <path d="M-3 -24h6v14h-6z" fill="#fcc419"/>
    <path d="M-18 -52q-10 0 -9 9q1 8 11 8M18 -52q10 0 9 9q-1 8 -11 8" stroke-width="3"/>
    <path d="M-18 -58H18Q18 -30 0 -24Q-18 -30 -18 -58Z" fill="#fcc419"/>
    <path d="M-9 -52v12" stroke="#fff3bf" stroke-width="3"/>
    <path d="M3 -50l2 4.4l4.8 .6l-3.5 3.3l.9 4.8l-4.2 -2.4l-4.2 2.4l.9 -4.8l-3.5 -3.3l4.8 -.6z" fill="#fff3bf" stroke-width="1.2"/>`,
  car: () => `
    <path d="M-34 -10V-22Q-34 -26 -28 -27L-20 -28L-12 -40H14L24 -28L32 -26Q36 -25 36 -20V-10Z" fill="#74c0fc"/>
    <path d="M-10 -38L-17 -28H0V-38ZM4 -38V-28H20L12 -38Z" fill="#e7f5ff" stroke-width="2.5"/>
    <circle cx="-6" cy="-32" r="3.5" fill="#fff" stroke-width="1.5"/>
    <circle cx="-20" cy="-9" r="8" fill="#495057"/><circle cx="22" cy="-9" r="8" fill="#495057"/>
    <circle cx="-20" cy="-9" r="2.5" fill="#dee2e6" stroke-width="1.5"/><circle cx="22" cy="-9" r="2.5" fill="#dee2e6" stroke-width="1.5"/>
    <text x="-2" y="-45" font-size="11" fill="${K}" stroke="none" font-weight="bold">z</text><text x="5" y="-53" font-size="14" fill="${K}" stroke="none" font-weight="bold">Z</text>`,
  tv: () => `
    <path d="M-6 -50L-15 -64M6 -50L15 -64" stroke-width="2.5"/>
    <path d="M-16 -10l-4 10M16 -10l4 10" stroke-width="3"/>
    <rect x="-26" y="-50" width="52" height="40" rx="6" fill="#a87a46"/>
    <rect x="-21" y="-45" width="34" height="30" rx="4" fill="#99e9f2"/>
    <circle cx="19" cy="-40" r="2.5" fill="#ffd43b" stroke-width="1.5"/><circle cx="19" cy="-30" r="2.5" fill="#ffd43b" stroke-width="1.5"/>
    <text x="-4" y="-27" font-size="8" text-anchor="middle" fill="${K}" stroke="none" font-weight="bold">FINALE</text>`,
};

// small things get drawn a bit bigger so you can see them
const ICON_SCALE = { frog: 1.25, frogking: 1.25, egg: 1.05, chicken: 1.1, baby: 1.15, ant: 1.5, hamster: 1.35, vacuum: 1.1, mosquito: 1.25, bee: 1.15, duck: 1.25, goldfish: 1.1, hedgehog: 1.25, phone: 1.15, router: 1.1, box: 1.1, money: 1.1, sleeper: 1.1, teddy: 1.1 };

// icons with writing on them shouldn't be mirrored
const NO_FLIP = ['rich', 'money', 'box', 'toaster', 'spoiler', 'influencer', 'philosopher', 'sleeper', 'car', 'tv'];

const iconSVG = (name, extraClass = '') => {
  const art = (ICONS[name] || ICONS.person)();
  return `<g class="ink ${extraClass}">${art}</g><g class="ink sk2" transform="translate(1.6 -1.2) rotate(.6)">${art}</g>`;
};

// A stand-alone SVG of one icon, for use in HTML (cards, lists).
const iconImg = (name, size = 64) =>
  `<svg class="icon-svg" viewBox="-45 -118 90 124" width="${size}" height="${size * 124 / 90}" aria-hidden="true">${iconSVG(name)}</svg>`;

const TROLLEY = `
  <g class="speed"><path d="M-112 -84h-44M-108 -62h-72M-114 -40h-38M-106 -22h-58" stroke-width="3" stroke-dasharray="16 7 24 6"/></g>
  <path d="M-34 -108L6 -140" stroke-width="3"/><circle cx="8" cy="-142" r="4" fill="#fff" stroke-width="2.5"/>
  <rect x="-46" y="-113" width="24" height="7" rx="2" fill="#555" stroke-width="2.5"/>
  <path d="M-80 -96Q-78 -108 -62 -108H68Q82 -108 86 -96Z" fill="#6e2a22"/>
  <rect x="48" y="-119" width="34" height="12" rx="2" fill="${K}"/>
  <text x="65" y="-110" font-size="8.5" text-anchor="middle" fill="#ffcf5a" stroke="none" font-weight="bold" letter-spacing=".5">NO. 13</text>
  <path d="M-84 -96H88Q96 -96 96 -88V-30Q96 -22 88 -22H-82Q-90 -22 -90 -30V-88Q-90 -96 -84 -96Z" fill="#a8392b"/>
  <path d="M-90 -87H96V-55H-90Z" fill="#efe2c0" stroke="none"/>
  <path d="M-90 -87H96M-90 -55H96" stroke-width="2.5"/>
  <rect x="-82" y="-83" width="18" height="24" rx="2" fill="#a9c2cc"/><path d="M-78 -79l5 -2" stroke="#fff" stroke-width="2"/><rect x="-60" y="-83" width="18" height="24" rx="2" fill="#a9c2cc"/><path d="M-56 -79l5 -2" stroke="#fff" stroke-width="2"/><rect x="-38" y="-83" width="18" height="24" rx="2" fill="#a9c2cc"/><path d="M-34 -79l5 -2" stroke="#fff" stroke-width="2"/><rect x="-16" y="-83" width="18" height="24" rx="2" fill="#a9c2cc"/><path d="M-12 -79l5 -2" stroke="#fff" stroke-width="2"/><rect x="6" y="-83" width="18" height="24" rx="2" fill="#a9c2cc"/><path d="M10 -79l5 -2" stroke="#fff" stroke-width="2"/><rect x="28" y="-83" width="18" height="24" rx="2" fill="#a9c2cc"/><path d="M32 -79l5 -2" stroke="#fff" stroke-width="2"/>
  <rect x="48" y="-87" width="18" height="62" fill="#8f3125" stroke-width="2.5"/><rect x="51" y="-83" width="12" height="22" rx="2" fill="#a9c2cc" stroke-width="2.5"/><circle cx="62" cy="-50" r="1.6" fill="${K}" stroke="none"/>
  <path d="M74 -83H92V-58H74Z" fill="#a9c2cc" stroke-width="2.5"/>
  <path d="M-80 -27l7 -13M-71 -27l7 -13M-62 -27l7 -13M-53 -27l7 -13M-44 -27l7 -13M-35 -27l7 -13M-26 -27l7 -13M-17 -27l7 -13M-8 -27l7 -13M1 -27l7 -13M10 -27l7 -13M19 -27l7 -13M28 -27l7 -13M37 -27l7 -13M46 -27l7 -13M55 -27l7 -13M64 -27l7 -13M73 -27l7 -13M82 -27l7 -13" stroke-width="1.4" opacity=".35"/>
  <text x="-38" y="-33" font-size="12" fill="#efe2c0" stroke="none" font-weight="bold">13</text>
  <circle cx="97" cy="-40" r="4.5" fill="#ffe8a3" stroke-width="2.5"/>
  <path d="M88 -22L102 -11H82Z" fill="#555" stroke-width="2.5"/><path d="M-82 -22L-96 -13H-78Z" fill="#555" stroke-width="2.5"/>
  <rect x="-74" y="-24" width="150" height="9" fill="#3a3a3a" stroke-width="2.5"/>
  <path d="M-70 -11H-26M30 -11H74" stroke-width="4"/>
  <circle cx="-60" cy="-9" r="8.5" fill="#555"/><circle cx="-60" cy="-9" r="2.4" fill="#ccc" stroke-width="1.5"/><circle cx="-36" cy="-9" r="8.5" fill="#555"/><circle cx="-36" cy="-9" r="2.4" fill="#ccc" stroke-width="1.5"/><circle cx="40" cy="-9" r="8.5" fill="#555"/><circle cx="40" cy="-9" r="2.4" fill="#ccc" stroke-width="1.5"/><circle cx="64" cy="-9" r="8.5" fill="#555"/><circle cx="64" cy="-9" r="2.4" fill="#ccc" stroke-width="1.5"/>`;

// Small doodle icons used in the UI instead of emojis (32x32, ink = currentColor).
const GLYPHS = {
  skull: '<path d="M16 3.5C9.6 3.5 5 8 5 13.8c0 3.3 1.5 5.6 3.6 7.1v4.6h14.8v-4.6c2.1-1.5 3.6-3.8 3.6-7.1C27 8 22.4 3.5 16 3.5z" fill="#fff"/><path d="M8.5 13.5q3-2 5.5.5q-1 3.5-3.5 3t-2-3.5zM23.5 13.5q-3-2-5.5.5q1 3.5 3.5 3t2-3.5z" fill="currentColor"/><path d="M16 18.5l-1.6 2.8h3.2z" fill="currentColor" stroke-width="1.2"/><path d="M12.6 25.5v-2.6M16 25.5v-2.6M19.4 25.5v-2.6" stroke-width="1.8"/>',
  halo: '<ellipse cx="16" cy="6.5" rx="9" ry="3" stroke="#e0a100" stroke-width="2.8"/><circle cx="16" cy="19" r="8.5" fill="#fff"/><path d="M11.8 18.2q1.6-1.8 3.2 0M17 18.2q1.6-1.8 3.2 0M12.5 22.3q3.5 2.4 7 0"/>',
  horns: '<path d="M8.5 11.5L5 3.5l7.5 5M23.5 11.5L27 3.5l-7.5 5" fill="#e8453c"/><circle cx="16" cy="18.5" r="9" fill="#fff"/><path d="M11 14.8l3.5 1.6M21 14.8l-3.5 1.6M11.5 21.5q4.5 4 9 0"/><circle cx="12.6" cy="18" r="1.3" fill="currentColor" stroke="none"/><circle cx="19.4" cy="18" r="1.3" fill="currentColor" stroke="none"/>',
  shield: '<path d="M16 3.2l10 3.8v7.4c0 6.8-4.3 11.6-10 14.4C10.3 26 6 21.2 6 14.4V7z" fill="#fff"/><path d="M11 15.4l3.6 3.6 6.6-7"/>',
  megaphone: '<path d="M4.5 12.5h5.5L22 6.5v19L10 19.5H4.5z" fill="#fff"/><path d="M8.5 19.5l2 7h3.4l-1.6-7M25.5 12.5q2.2 3.5 0 7M28.5 10q3.6 6 0 12"/>',
  lever: '<path d="M6 27h20M16 22.5L22.5 8.5"/><rect x="10.5" y="21.5" width="11" height="5" rx="1.5" fill="#fff"/><circle cx="23.4" cy="6.6" r="3.2" fill="#e8453c"/>',
  crown: '<path d="M5 24.5L3.8 10l7.2 6.2L16 6l5 10.2L28.2 10 27 24.5z" fill="#ffd43b"/><path d="M5 27.5h22"/><circle cx="16" cy="18.5" r="1.6" fill="#e8453c" stroke="none"/>',
  bot: '<path d="M16 9.5V5M6.5 16H3.5M25.5 16h3"/><circle cx="16" cy="4" r="2" fill="#e8453c"/><rect x="6.5" y="9.5" width="19" height="15" rx="3" fill="#fff"/><rect x="10.5" y="14" width="3.6" height="3.6" fill="currentColor" stroke="none"/><rect x="18" y="14" width="3.6" height="3.6" fill="currentColor" stroke="none"/><path d="M11.5 21h9"/>',
  gavel: '<g transform="rotate(-38 15 13)"><rect x="7" y="7" width="16" height="7.5" rx="1.6" fill="#c98a50"/><path d="M15 14.5v13"/></g><path d="M5 28h13" stroke-width="3"/>',
  sound: '<path d="M4.5 12h5l7-6v20l-7-6h-5z" fill="#fff"/><path d="M20.5 12q2.6 4 0 8M24 8.8q4.8 7.2 0 14.4"/>',
  mute: '<path d="M4.5 12h5l7-6v20l-7-6h-5z" fill="#fff"/><path d="M20.5 12.5l7 7M27.5 12.5l-7 7"/>',
  voice: '<path d="M4.5 6.5h23v13h-12l-6.5 5.5v-5.5h-4.5z" fill="#fff"/><path d="M9 11.5h14M9 15.5h9"/>',
  skip: '<path d="M4.5 7l9.5 9-9.5 9zM14 7l9.5 9L14 25z" fill="currentColor" stroke-width="1.5"/><path d="M27 7v18" stroke-width="3"/>',
  stop: '<rect x="7" y="7" width="18" height="18" rx="2.5" fill="currentColor"/>',
  trolley: '<path d="M11 6.5l6-4"/><rect x="3.5" y="7" width="25" height="15.5" rx="2.5" fill="#a8392b"/><rect x="3.5" y="10" width="25" height="6" fill="#efe2c0" stroke="none"/><path d="M3.5 10h25M3.5 16h25M8.5 10v6M13.5 10v6M18.5 10v6M23.5 10v6" stroke-width="1.5"/><circle cx="9.5" cy="25" r="2.8" fill="#fff"/><circle cx="22.5" cy="25" r="2.8" fill="#fff"/>',
  alarm: '<path d="M16 3.5l13.5 24h-27z" fill="#ffd43b"/><path d="M16 11.5v8"/><circle cx="16" cy="23.5" r="1.5" fill="currentColor" stroke="none"/>',
  phew: '<circle cx="14.5" cy="17.5" r="10" fill="#fff"/><path d="M9.8 16.5q1.6-1.8 3.2 0M16 16.5q1.6-1.8 3.2 0M10.5 21.5q4 2.6 8 0"/><path d="M26.5 4.5q-3.4 5 0 6.6q3.4-1.6 0-6.6z" fill="#74c0fc" stroke-width="1.8"/>',
  dice: '<g transform="rotate(-9 16 16)"><rect x="5" y="5" width="22" height="22" rx="4" fill="#fff"/><circle cx="11" cy="11" r="2" fill="currentColor" stroke="none"/><circle cx="16" cy="16" r="2" fill="currentColor" stroke="none"/><circle cx="21" cy="21" r="2" fill="currentColor" stroke="none"/></g>',
  pencil: '<path d="M5.5 26.5l1.8-6.8L21 6l5 5L12.3 24.7z" fill="#ffd43b"/><path d="M18 9l5 5M7.3 19.7l5 5M5.5 26.5l3.5-1"/>',
  undo: '<path d="M9 8L4 13l5 5M4.5 13H19a7.5 7.5 0 0 1 0 15h-6"/>',
  check: '<path d="M5 17l7 7L27 7" stroke-width="3.2"/>',
  cross: '<path d="M7 7l18 18M25 7L7 25" stroke-width="3.2"/>',
  ballot: '<path d="M9.5 15V4.5h13V15" fill="#fff"/><path d="M12.5 8.5h7M12.5 11.5h5" stroke-width="1.8"/><path d="M4.5 15h23v12h-23z" fill="#fff"/><path d="M10 18.5h12" stroke-width="3"/>',
  arrow: '<path d="M4 16h22M19 9l7 7-7 7"/>',
};
const glyph = (name, cls = '') => `<svg class="glyph ${cls}" viewBox="0 0 32 32" aria-hidden="true"><g class="gl">${GLYPHS[name] || ''}</g></svg>`;

const BOARD = `<svg class="board-svg" viewBox="0 0 170 86" aria-hidden="true"><g class="ink">
  ${[-1, 0, 1].map(i => {
    const x = 85 + i * 50;
    return `<path d="M${x - 20} 86Q${x - 22} 52 ${x} 50Q${x + 22} 52 ${x + 20} 86" fill="${K}"/>
      <path d="M${x - 6} 52l6 10l6 -10" fill="#fff" stroke-width="2"/>
      <circle cx="${x}" cy="38" r="15" fill="#fff"/>
      ${i === 0 ? `<circle cx="${x - 5}" cy="37" r="4.5" stroke-width="2"/><circle cx="${x + 5}" cy="37" r="4.5" stroke-width="2"/>` : ''}
      ${eyes2(x, 37, 5, 2)}
      <path d="M${x - 5} ${i === 1 ? 46 : 45}h10" stroke-width="2.5"/>
      ${i !== 0 ? `<path d="M${x - 9} 31l6 2M${x + 9} 31l-6 2" stroke-width="2"/>` : ''}
      <path d="M${x - 18} 23L${x} 15L${x + 18} 23L${x} 30Z" fill="${K}"/>
      <path d="M${x + 10} 24v10" stroke="#ffd84d" stroke-width="2.5"/>`;
  }).join('')}
</g></svg>`;

const LEVER_SVG = (side) => `<svg class="lever-svg ${side}" viewBox="-60 -80 120 100" aria-hidden="true"><g class="ink">
  <path d="M-44 10H44" stroke-width="5"/>
  <g class="lever-arm"><path d="M0 0V-56" stroke-width="7"/><circle cx="0" cy="-62" r="11" fill="${RED}"/></g>
  <rect x="-22" y="-8" width="44" height="16" rx="5" fill="#8a8f98"/>
</g></svg>`;

// ------------------------------------------------------------------ the scene

const SC = { W: 1000, H: 640, YA: 228, YB: 500, YM: 350, JX: 330, X0: 590, X1: 960, START: 120 };
const BRANCH = y => `C${SC.JX + 90} ${SC.YM} ${SC.JX + 110} ${y} ${SC.JX + 200} ${y} L1250 ${y}`;
const ROUTE = { a: `M-150 ${SC.YM} L${SC.JX} ${SC.YM} ${BRANCH(SC.YA)}`, b: `M-150 ${SC.YM} L${SC.JX} ${SC.YM} ${BRANCH(SC.YB)}` };
const TRACKS = [`M-150 ${SC.YM} L${SC.JX + 2} ${SC.YM}`, `M${SC.JX} ${SC.YM} ${BRANCH(SC.YA)}`, `M${SC.JX} ${SC.YM} ${BRANCH(SC.YB)}`];
const BONKS = ['BONK!', 'SPLAT!', 'YEET!', 'THWACK!', 'BOOP!', 'SQUISH!', 'KER-PLUNK!'];

const esc2 = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const short = (s, n) => (s.length > n ? s.slice(0, n - 1) + '…' : s);

class Scene {
  constructor(el, { compact = false, sound = true } = {}) {
    this.el = el;
    this.compact = compact;
    this.sound = sound;
    this.key = null;
    this.revealed = false;
    this.raf = 0;
  }

  q(sel) { return this.svg && this.svg.querySelector(sel); }

  avatar(state, id, x, y, r, side) {
    const p = state.players.find(pl => pl.id === id);
    if (!p) return '';
    const name = short(p.name, this.compact ? 7 : 10);
    return `<g class="av ${p.on ? '' : 'off'}" data-pid="${id}" transform="translate(${x} ${y})"><g class="av-in">
      <circle r="${r}" fill="#fff"/>
      <image href="/avatar/${state.code}/${id}?v=${p.av}" x="${-r}" y="${-r}" width="${r * 2}" height="${r * 2}" clip-path="url(#hc${r})" preserveAspectRatio="xMidYMid slice"/>
      <circle r="${r}" fill="none" class="av-ring ring-${side}" stroke-width="4"/>
      <g class="xeyes" stroke-width="3.5"><path d="M${-r * .55} ${-r * .3}l${r * .3} ${r * .3}m0 ${-r * .3}l${-r * .3} ${r * .3}M${r * .25} ${-r * .3}l${r * .3} ${r * .3}m0 ${-r * .3}l${-r * .3} ${r * .3}"/></g>
      <ellipse class="halo" cx="0" cy="${-r - 8}" rx="${r * .7}" ry="5" fill="none" stroke="#f5b700" stroke-width="3.5"/>
      <text y="${r + 19}" class="nm">${esc2(name)}</text></g></g>`;
  }

  team(state, ids, y, side) {
    const n = ids.length;
    if (!n) return '';
    const r = this.compact ? 24 : 22;
    const step = Math.min(this.compact ? 92 : 80, 390 / n);
    const cx = (SC.X0 + SC.X1) / 2;
    return ids.map((id, i) => this.avatar(state, id, cx + (i - (n - 1) / 2) * step, y, r, side)).join('');
  }

  lane(def, y, side) {
    const n = Math.max(1, Math.min(6, def.n || 1));
    const base = n === 1 ? 1.2 : n === 2 ? 1.15 : n === 3 ? 1.08 : n === 4 ? 1 : 0.94;
    const s = base * (ICON_SCALE[def.icon] || 1);
    const step = Math.min(88, (SC.X1 - SC.X0) / n);
    const cx = (SC.X0 + SC.X1) / 2;
    let out = '';
    for (let i = 0; i < n; i++) {
      const x = Math.round(cx + (i - (n - 1) / 2) * step + (n > 1 ? ((i * 37) % 7) - 3 : 0));
      const flip = n > 1 && i % 2 === 1 && !NO_FLIP.includes(def.icon);
      const art = flip ? `<g transform="scale(-1 1)">${iconSVG(def.icon)}</g>` : iconSVG(def.icon);
      out += `<path class="scuff" d="M${x - 24} ${y + 9}q7 -3 13 0t13 0t13 0" /><g transform="translate(${x} ${y + 4}) scale(${s})"><g class="item" data-x="${x}" data-y="${y}">${art}</g></g>`;
    }
    return out;
  }

  build(state) {
    const c = state.cur;
    const key = `${state.code}:${state.game}:${state.round}:${c.sc.id}`;
    if (key === this.key && this.svg) return this.update(state);
    cancelAnimationFrame(this.raf);
    this.key = key;
    this.revealed = false;
    const judge = state.players.find(p => p.id === c.judge);
    const rTeam = this.compact ? 24 : 22;
    const rails = d => `<path d="${d}" class="sleeper"/>`;
    const railsOut = d => `<path d="${d}" class="rail-out"/>`;
    const railsIn = d => `<path d="${d}" class="rail-in"/><path d="${d}" class="sleeper-in"/>`;
    const capY = { a: SC.YA + 46, b: SC.YB + 46 };
    this.el.innerHTML = `<svg class="scene-svg ${this.compact ? 'compact' : ''}" viewBox="0 0 ${SC.W} ${SC.H}" preserveAspectRatio="xMidYMid meet">
      <defs>
        <clipPath id="hc${rTeam}" clipPathUnits="userSpaceOnUse"><circle r="${rTeam}"/></clipPath>
        <clipPath id="hc30" clipPathUnits="userSpaceOnUse"><circle r="30"/></clipPath>
        <filter id="wob" x="-5%" y="-5%" width="110%" height="110%"><feTurbulence type="fractalNoise" baseFrequency="0.032" numOctaves="2" seed="3"/><feDisplacementMap in="SourceGraphic" scale="3.8" xChannelSelector="R" yChannelSelector="G"/></filter>
        <pattern id="hatchA" width="9" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(-32)"><rect width="9" height="9" fill="#ffe3e3"/><path d="M0 3h9" stroke="#ffa8a8" stroke-width="3.2"/></pattern>
        <pattern id="hatchB" width="9" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(-32)"><rect width="9" height="9" fill="#dbeeff"/><path d="M0 3h9" stroke="#91c9f7" stroke-width="3.2"/></pattern>
        <path id="route-a" d="${ROUTE.a}"/><path id="route-b" d="${ROUTE.b}"/>
      </defs>
      <g class="clouds ink" filter="url(#wob)">
        <path d="M70 120q-24 0 -20 -20q4 -18 26 -12q10 -22 34 -10q24 -6 26 16q18 4 10 22z" fill="#fff" stroke-width="3"/>
        <path d="M250 70q-14 0 -12 -12q3 -11 16 -7q7 -14 21 -6q15 -3 15 10q11 3 6 15z" fill="#fff" stroke-width="3"/>
      </g>
      <path class="glow glow-a" d="${ROUTE.a}"/><path class="glow glow-b" d="${ROUTE.b}"/>
      <g class="tracks" filter="url(#wob)">${TRACKS.map(rails).join('')}${TRACKS.map(railsOut).join('')}${TRACKS.map(railsIn).join('')}</g>
      <path class="flow flow-a" d="${ROUTE.a}"/><path class="flow flow-b" d="${ROUTE.b}"/>
      <text x="${SC.JX + 150}" y="${SC.YA - 36}" class="hint" text-anchor="middle">if you do nothing</text>
      <text x="${SC.JX + 150}" y="${SC.YB + 50}" class="hint" text-anchor="middle">if you pull the lever</text>
      <g class="lane lane-a" filter="url(#wob)">${this.lane(c.sc.a, SC.YA, 'a')}</g>
      <g class="lane lane-b" filter="url(#wob)">${this.lane(c.sc.b, SC.YB, 'b')}</g>
      <g class="cap cap-a"><rect class="cap-bg" rx="10"/><text x="${(SC.X0 + SC.X1) / 2}" y="${capY.a}" class="cap-t" text-anchor="middle">${esc2(c.sc.a.label)}</text></g>
      <g class="cap cap-b"><rect class="cap-bg" rx="10"/><text x="${(SC.X0 + SC.X1) / 2}" y="${capY.b}" class="cap-t" text-anchor="middle">${esc2(c.sc.b.label)}</text></g>
      <g class="team team-a">${this.team(state, c.teams.a, this.compact ? 36 : 42, 'a')}</g>
      <g class="team team-b">${this.team(state, c.teams.b, this.compact ? 584 : 590, 'b')}</g>
      <g class="fx"></g>
      <g class="lever" transform="translate(300 474)" filter="url(#wob)"><g class="ink">
        <path d="M-30 6H30" stroke-width="5"/>
        <g class="lever-arm"><path d="M0 0V-50" stroke-width="6"/><circle cx="0" cy="-55" r="9" fill="${RED}"/></g>
        <rect x="-15" y="-6" width="30" height="12" rx="4" fill="#8a8f98"/>
      </g></g>
      <g class="judge" transform="translate(206 520)">
        <g class="ink"><path d="M0 -50V-22M0 -42L-15 -28M0 -42L22 -52M0 -22L-11 4M0 -22L11 4"/>
          <g transform="translate(-20 -26) rotate(-35)"><rect x="-2.5" y="-14" width="5" height="16" fill="#a0703c" stroke-width="2"/><rect x="-9" y="-22" width="18" height="10" rx="2" fill="#a0703c" stroke-width="2.5"/></g></g>
        ${judge ? `<g transform="translate(0 -80)"><g class="av-in"><circle r="30" fill="#fff"/><image href="/avatar/${state.code}/${judge.id}?v=${judge.av}" x="-30" y="-30" width="60" height="60" clip-path="url(#hc30)" preserveAspectRatio="xMidYMid slice"/><circle r="30" fill="none" stroke="#f5b700" stroke-width="5"/></g>
          <g class="ink wig" stroke-width="2.5">${[-1, 1].map(sd => [0, 1, 2].map(k => `<circle cx="${sd * 33}" cy="${-10 + k * 11}" r="6" fill="#fff"/>`).join('')).join('')}</g></g>` : ''}
        <text y="34" class="judge-t" text-anchor="middle">JUDGE ${esc2(judge ? short(judge.name, 12) : '')}</text>
      </g>
      <g id="trolley" transform="translate(${SC.START} ${SC.YM + 4}) scale(.8)"><g class="trolley-body"><g class="ink">${TROLLEY}</g></g></g>
    </svg>`;
    this.svg = this.el.querySelector('svg');
    // size the caption pills to their text
    this.svg.querySelectorAll('.cap').forEach(g => {
      const t = g.querySelector('text').getBBox();
      const r = g.querySelector('rect');
      r.setAttribute('x', t.x - 14); r.setAttribute('y', t.y - 3);
      r.setAttribute('width', t.width + 28); r.setAttribute('height', t.height + 6);
    });
    this.update(state);
  }

  update(state) {
    const c = state.cur;
    if (!this.svg || !c) return;
    if (!this.revealed) this.setLever(c.lever);
    this.svg.classList.toggle('debating', state.phase === 'debate' || state.phase === 'scenario');
    this.svg.querySelectorAll('.av').forEach(g => {
      const p = state.players.find(pl => pl.id === g.dataset.pid);
      g.classList.toggle('off', Boolean(p && !p.on));
    });
    if (c.result && (state.phase === 'reveal' || state.phase === 'scores' || state.phase === 'final')) {
      this.reveal(state, state.phase === 'reveal' ? serverNowSafe() - state.phaseAt : 1e9);
    }
  }

  setLever(side) {
    if (!this.svg || this.lever === side && this.svg.dataset.lever === side) return;
    const changed = this.lever && this.lever !== side;
    this.lever = side;
    this.svg.dataset.lever = side;
    if (changed && this.sound) SFX.clunk();
  }

  reveal(state, elapsed) {
    if (this.revealed || !this.svg) return;
    this.revealed = true;
    const res = state.cur.result;
    const hit = res.hit;
    const safe = hit === 'a' ? 'b' : 'a';
    this.lever = hit;
    this.svg.dataset.lever = hit;
    this.svg.classList.remove('debating');
    this.svg.classList.add('revealing');
    const route = this.q(`#route-${hit}`);
    const L = route.getTotalLength();
    const tro = this.q('#trolley');
    const items = [...this.svg.querySelectorAll(`.lane-${hit} .item`)].sort((a, b) => a.dataset.x - b.dataset.x);
    const avs = [...this.svg.querySelectorAll(`.team-${hit} .av`)];
    const DUR = 3700;
    const S0 = SC.START + 150;

    if (elapsed > DUR + 600) { // late arrival: jump straight to the aftermath
      tro.style.display = 'none';
      items.forEach(it => { it.style.opacity = 0; this.tomb(it); });
      avs.forEach(a => a.classList.add('dead'));
      return;
    }
    if (this.sound) { SFX.ding(); SFX.rumble(DUR / 1000); }
    tro.classList.add('moving');
    let hits = 0;
    let avsGone = false;
    const t0 = performance.now() - Math.max(0, elapsed);
    const step = now => {
      const t = Math.max(0, Math.min(1, (now - t0) / DUR));
      const pos = S0 + (L - S0) * Math.pow(t, 1.7);
      const p = route.getPointAtLength(pos);
      const p2 = route.getPointAtLength(Math.min(L, pos + 2));
      const ang = Math.atan2(p2.y - p.y, p2.x - p.x) * 180 / Math.PI;
      tro.setAttribute('transform', `translate(${p.x} ${p.y + 4}) rotate(${ang}) scale(.8)`);
      const front = p.x + 78;
      for (const it of items) {
        if (it.dataset.hit || front < +it.dataset.x - 22) continue;
        it.dataset.hit = '1';
        this.yeet(it, 1);
        if (hits === 0) this.burst(+it.dataset.x, +it.dataset.y - 70);
        if (this.sound && hits < 5) SFX.bonk();
        hits++;
        setTimeout(() => this.tomb(it, true), 900);
      }
      if (!avsGone && front > SC.X0 - 40) {
        avsGone = true;
        avs.forEach((a, i) => setTimeout(() => {
          const anim = this.yeet(a.querySelector('.av-in'), 0.7);
          setTimeout(() => { anim.cancel(); a.classList.add('dead', 'back'); }, 1500);
        }, 60 + i * 90));
        this.svg.querySelectorAll(`.team-${safe} .av-in, .lane-${safe} .item`).forEach(g => g.classList.add('cheer'));
        if (this.sound && avs.length) setTimeout(() => SFX.whoosh(), 120);
      }
      if (t < 1) this.raf = requestAnimationFrame(step);
      else { tro.style.display = 'none'; if (this.sound) SFX.angels(); }
    };
    this.raf = requestAnimationFrame(step);
  }

  yeet(g, k) {
    const dir = Math.random() < 0.3 ? -1 : 1;
    const dx = (200 + Math.random() * 260) * dir * k;
    const dy = -(320 + Math.random() * 260) * k;
    const rot = dir * (480 + Math.random() * 600);
    return g.animate([
      { transform: 'translate(0px, 0px) rotate(0deg)', opacity: 1 },
      { transform: `translate(${dx}px, ${dy}px) rotate(${rot}deg)`, opacity: 1, offset: 0.8 },
      { transform: `translate(${dx * 1.2}px, ${dy * 1.2}px) rotate(${rot * 1.2}deg)`, opacity: 0 },
    ], { duration: 1150, easing: 'cubic-bezier(.12,.7,.35,1)', fill: 'forwards' });
  }

  tomb(it, animate = false) {
    const x = +it.dataset.x;
    const y = +it.dataset.y;
    const fx = this.q('.fx');
    const g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
    g.setAttribute('transform', `translate(${x} ${y + 4})`);
    g.innerHTML = `<g class="tomb ${animate ? 'pop' : ''}"><g class="ink"><path d="M-15 0V-28Q-15 -43 0 -43Q15 -43 15 -28V0Z" fill="#dfe3e8"/><path d="M-20 0h40" stroke-width="4"/><text y="-19" text-anchor="middle" class="rip">RIP</text></g></g>
      ${animate ? `<g class="soul"><g class="ink" transform="scale(.42)">${ICONS.ghost()}<ellipse cx="0" cy="-96" rx="14" ry="4" stroke="#f5b700" stroke-width="5"/></g></g>` : ''}`;
    fx.appendChild(g);
  }

  burst(x, y) {
    const fx = this.q('.fx');
    const g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
    g.setAttribute('transform', `translate(${x} ${y})`);
    const pts = [];
    for (let i = 0; i < 20; i++) {
      const a = (i / 20) * Math.PI * 2;
      const r = i % 2 ? 40 : 70;
      pts.push(`${(Math.cos(a) * r * 1.35).toFixed(1)},${(Math.sin(a) * r * 0.8).toFixed(1)}`);
    }
    g.innerHTML = `<g class="burst"><polygon points="${pts.join(' ')}" fill="#ffd84d" stroke="${K}" stroke-width="4" stroke-linejoin="round"/><text y="10" text-anchor="middle" class="burst-t">${BONKS[Math.floor(Math.random() * BONKS.length)]}</text></g>`;
    fx.appendChild(g);
  }

  clear() {
    cancelAnimationFrame(this.raf);
    this.key = null;
    this.svg = null;
    this.el.innerHTML = '';
  }
}

function serverNowSafe() { return typeof serverNow === 'function' ? serverNow() : Date.now(); }
