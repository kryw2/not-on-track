'use strict';
// Real-world vote splits and this server's own running tally, shown after each round.
//
// world-votes.json is a snapshot of neal.fun's Absurd Trolley Problems vote totals.
// MATCHES links one of our scenarios to the neal.fun question it most resembles:
//   q     the neal.fun question id (a key in world-votes.json)
//   flip  true when OUR "pull the lever" is THEIR "do nothing" (the tracks are the other way round)
//   close true when it's basically the same question; otherwise we call it "a similar question"
// Every scenario also gets a local tally in data/votes.json: how often real (non-bot) judges
// on this server pulled the lever or did nothing.
const fs = require('fs');
const path = require('path');

const WORLD = require('./world-votes.json');
const MATCHES = {
  classic: { q: 'original', close: true },
  opposite: { q: 'original', flip: true },
  bingo: { q: 'age', close: true },
  ages: { q: 'age' },
  babies: { q: 'age', flip: true },
  sleepy: { q: 'sleeping' },
  uprising: { q: 'robots' },
  clones: { q: 'clones' },
  bff: { q: 'best-friend' },
  art: { q: 'painting' },
  jaywalk: { q: 'citizen', flip: true },
};

const DATA_DIR = path.join(__dirname, 'data');
const TALLY_FILE = path.join(DATA_DIR, 'votes.json');
let tally = {};
try { tally = JSON.parse(fs.readFileSync(TALLY_FILE, 'utf8')) || {}; } catch (e) { tally = {}; }

let saveTimer = 0;
function save() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    try {
      fs.mkdirSync(DATA_DIR, { recursive: true });
      fs.writeFileSync(TALLY_FILE + '.tmp', JSON.stringify(tally, null, 1));
      fs.renameSync(TALLY_FILE + '.tmp', TALLY_FILE);
    } catch (e) { console.warn('Could not save vote tally:', e.message); }
  }, 200);
}

function record(scId, pulled) {
  const t = tally[scId] || (tally[scId] = { pull: 0, nothing: 0 });
  t[pulled ? 'pull' : 'nothing']++;
  save();
}

// Stats for one scenario, in OUR terms: pull = the trolley went to track B.
function statsFor(scId) {
  const local = tally[scId] ? { ...tally[scId] } : { pull: 0, nothing: 0 };
  const m = MATCHES[scId];
  const w = m && WORLD.questions[m.q];
  const world = w ? {
    title: w.title,
    close: !!m.close,
    pull: m.flip ? w.nothing : w.pull,
    nothing: m.flip ? w.pull : w.nothing,
    source: WORLD.source,
    fetchedAt: WORLD.fetchedAt,
  } : null;
  return { local, world };
}

module.exports = { record, statsFor, MATCHES, WORLD };
