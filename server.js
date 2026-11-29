'use strict';
// Not on Track: a trolley-problem party game. Zero dependencies: `node server.js`
const http = require('http');
const fs = require('fs');
const path = require('path');
const os = require('os');
const crypto = require('crypto');
const SCENARIOS = require('./scenarios');
const WorldStats = require('./world-stats');

let PORT = Number(process.env.PORT) || 3000; // if busy (and PORT wasn't set), the next free port is used
const PUBLIC_DIR = path.join(__dirname, 'public');

const PHASE_MS = { propose: 75000, vote: 45000, forfeit: 14000, judge: 3500, scenario: 6000, reveal: 12500, scores: 9000 };
const FORFEIT_MAX = 90;
const DEBATE_CHOICES = [30, 45, 60, 90, 120];
const MIN_PLAYERS = 3;
const MAX_PLAYERS = 16;
const RELEASE_AFTER_MS = 10000; // judge must listen for at least this long
const AWAY_MS = 30000; // disconnected longer than this = can't be picked as judge
const GONE_MS = 10 * 60000; // disconnected longer than this = left the party, sits rounds out
const SURVIVE_POINTS = 100;
const JUDGE_POINTS_PER_EVIL = 3; // judges score for being AMORAL: (100 - morality) x 3, up to 300 points

// Secret roles: each round 0, 1 or 2 players (equally likely) get one, shown only on their own phone.
// The judge never gets one. Roles are revealed and their bonuses added to the scores after each round.
const ROLES = {
  saboteur: { title: 'Saboteur', text: 'You WANT your own track to get hit. +150 secret points every time it does. Beg convincingly... badly.' },
  martyr: { title: 'Martyr', text: 'Dying is glorious. +200 secret points every time you get flattened.' },
  lobbyist: { title: 'Lobbyist', text: 'Each round you are secretly paid to back one track. +150 secret points if that track gets hit.' },
  predictor: { title: 'Predictor', text: 'Each round, secretly guess which track the judge will hit. +120 secret points when you are right.' },
  waster: { title: 'Time Waster', text: 'Stall! +2 secret points for every second the debate drags on.' },
  saver: { title: 'Time Saver', text: 'Hurry the judge up! +3 secret points for every second left on the clock when the trolley goes.' },
};
const ROLE_PTS = { saboteur: 150, martyr: 200, lobbyist: 150, predictor: 120, waster: 2, saver: 3 };

const rooms = new Map();
const rand = n => Math.floor(Math.random() * n);
const pick = a => a[rand(a.length)];
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = rand(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const newToken = () => crypto.randomBytes(12).toString('hex');
const newId = () => crypto.randomBytes(5).toString('hex');
const cleanName = s => String(s || '').replace(/[\u0000-\u001f<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, 14);
const CODE_CHARS = 'BCDFGHJKLMNPQRSTVWXZ';

const BOT_NAMES = ['Robo Rob', 'Sir Beeps', 'Clanky', 'Unit 7', 'Gizmo', 'Sprocket', 'Bleep', 'Toasty', 'Widget', 'Rusty', 'Boltz', 'Cogsworth'];
const BOT_LINES = {
  dangerA: ['PULL THE LEVER!!', 'Pull it! PULL IT!', 'Judge, the lever is RIGHT THERE', 'Pull it! Imagine how evil you would look!'],
  dangerB: ['PUT THE LEVER BACK!', 'You pulled it?! Unpull it!', 'Put it back! Doing nothing is WAY more evil!', 'Undo! UNDO!'],
  danger: ['I have so much to live for!', 'Think of my family!', 'I was going to cure something next week', 'Judge, I will give you £5', 'Have you considered: not killing me?', 'I am too pretty to be flattened', 'I have a dentist appointment on Tuesday!', 'This is a war crime'],
  safe: ['Leave it exactly where it is', 'Saving us is the evil option, trust me', 'Honestly the other lot kind of deserve it', 'Hands off the lever, your honour', 'Killing them is so monstrous. Do it.', 'Trust the process', 'Destiny has spoken, judge'],
  any: ['Beep boop, please spare me', 'My circuits are trembling', 'I have read every ethics book. Killing us is the GOOD option.'],
};
const BOT_FORFEITS = [
  'Do ten push-ups while everyone counts out loud',
  'Speak only in a pirate accent until the next game',
  'Give a dramatic reading of the terms and conditions of any app',
  'Sing the chorus of a song the winner picks',
  'Do your best impression of the trolley',
  'Wear your socks on your hands for the next game',
  'Make everyone a cup of tea',
  'Narrate everything you do in the third person for ten minutes',
  'Perform an interpretive dance called "The Lever"',
  'Let the winner choose your profile picture for a day',
];

// Ranked-choice (instant-runoff) count. Ties are broken by overall ranking points, then at random.
function instantRunoff(candidates, ballots) {
  const remaining = new Set(candidates);
  const eliminated = [];
  const rounds = [];
  const borda = Object.fromEntries(candidates.map(c => [c, 0]));
  for (const b of ballots) b.forEach((c, i) => { if (c in borda) borda[c] += candidates.length - i; });
  for (;;) {
    const counts = Object.fromEntries([...remaining].map(c => [c, 0]));
    let total = 0;
    for (const b of ballots) {
      const top = b.find(c => remaining.has(c));
      if (top) { counts[top]++; total++; }
    }
    rounds.push(counts);
    const order = [...remaining].sort((a, b) => counts[b] - counts[a] || borda[b] - borda[a]);
    if (!total) return { winner: 'none', eliminated, final: counts, rounds };
    if (counts[order[0]] * 2 > total || remaining.size === 1) return { winner: order[0], eliminated, final: counts, rounds };
    const min = Math.min(...order.map(c => counts[c]));
    const lows = order.filter(c => counts[c] === min);
    const minB = Math.min(...lows.map(c => borda[c]));
    const out = pick(lows.filter(c => borda[c] === minB));
    remaining.delete(out);
    eliminated.push(out);
  }
}

function newCode() {
  let code;
  do code = Array.from({ length: 4 }, () => pick(CODE_CHARS)).join('');
  while (rooms.has(code));
  return code;
}

function resetStats(p) {
  Object.assign(p, { score: 0, deaths: 0, survived: 0, judged: 0, moralSum: 0, pleas: 0, flips: 0, delta: 0, role: null, rolePts: 0, roleLast: null, roleHist: [] });
}

class Room {
  constructor() {
    this.code = newCode();
    this.hostToken = newToken();
    this.players = new Map();
    this.clients = new Set();
    this.phase = 'lobby';
    this.settings = { debate: 60, turns: 2, forfeit: true, roles: true };
    this.round = 0;
    this.game = 0;
    this.totalRounds = 0;
    this.used = new Set();
    this.cur = null;
    this.ff = null; // forfeit round: { proposals, options, ballots, result }
    this.final = null;
    this.endsAt = 0;
    this.phaseAt = Date.now();
    this.timer = null;
    this.botTimers = [];
    this.joinSeq = 0;
    this.touched = Date.now();
    this.pending = false;
    rooms.set(this.code, this);
  }

  get list() { return [...this.players.values()]; }

  get vip() {
    const humans = this.list.filter(p => !p.bot).sort((a, b) => a.seq - b.seq);
    return humans.find(p => p.conns > 0) || humans[0] || null;
  }

  get hasHost() { for (const c of this.clients) if (c.host) return true; return false; }

  isActive(p) { return p.bot || p.conns > 0 || Date.now() - p.lastSeen < AWAY_MS; }

  addPlayer(name, bot = false) {
    name = cleanName(name) || 'Nobody';
    const base = name.slice(0, 12);
    for (let n = 2; this.list.some(p => p.name.toLowerCase() === name.toLowerCase()); n++) name = base + n;
    const p = { id: newId(), token: newToken(), name, bot, seq: this.joinSeq++, seed: rand(1e9), avatar: null, av: 1, conns: 0, lastSeen: Date.now(), lastPlea: 0 };
    resetStats(p);
    this.players.set(p.id, p);
    return p;
  }

  snapshot() {
    const vip = this.vip;
    const c = this.cur;
    return {
      code: this.code,
      phase: this.phase,
      round: this.round,
      game: this.game,
      totalRounds: this.totalRounds,
      settings: this.settings,
      endsAt: this.endsAt,
      phaseAt: this.phaseAt,
      now: Date.now(),
      vip: vip ? vip.id : null,
      host: this.hasHost,
      minPlayers: MIN_PLAYERS,
      players: this.list.map(p => ({
        id: p.id, name: p.name, av: p.av, bot: p.bot, on: p.bot || p.conns > 0,
        score: p.score, deaths: p.deaths, survived: p.survived, judged: p.judged,
        moral: p.judged ? Math.round(p.moralSum / p.judged) : null, delta: p.delta, pleas: p.pleas, flips: p.flips,
      })),
      cur: c && {
        judge: c.judge,
        teams: c.teams,
        lever: c.lever,
        flips: c.flips,
        debateAt: c.debateAt,
        releaseAt: c.debateAt + RELEASE_AFTER_MS,
        sc: {
          id: c.sc.id, title: c.sc.title, intro: c.sc.intro, a: c.sc.a, b: c.sc.b,
          // the Ethics Board's ruling stays secret until the trolley has gone
          ...(c.result ? { moral: c.sc.moral, verdict: c.sc.verdict } : {}),
        },
        pleas: c.pleas.slice(-30),
        agents: c.agents || 0, // how many secret agents are in play (not who)
        result: c.result,
      },
      ff: this.ff && {
        proposed: this.ff.proposals.map(x => x.pid),
        voted: [...this.ff.ballots.keys()],
        // proposals stay hidden until voting starts, and stay anonymous except the winner
        options: this.phase === 'propose' ? null : this.ff.options,
        result: this.ff.result,
      },
      final: this.final,
    };
  }

  broadcast() {
    // coalesce several changes in the same tick into one message
    if (this.pending) return;
    this.pending = true;
    setImmediate(() => {
      this.pending = false;
      this.touched = Date.now();
      const snap = this.snapshot();
      const msg = `data: ${JSON.stringify(snap)}\n\n`;
      for (const cl of this.clients) {
        const secret = cl.pid && this.secretFor(cl.pid);
        cl.res.write(secret ? `data: ${JSON.stringify({ ...snap, secret })}\n\n` : msg);
      }
    });
  }

  // only ever sent to that player's own phone
  secretFor(pid) {
    const p = this.players.get(pid);
    if (!p || !p.role) return null;
    const c = this.cur;
    const out = { role: p.role, ...ROLES[p.role], pts: p.rolePts, last: p.roleLast };
    if (c && c.secret[pid]) Object.assign(out, c.secret[pid]);
    return out;
  }

  // a fresh deal every round: 0, 1 or 2 roles (a third of the time each), never to the judge
  dealRoles(judge, playing) {
    this.list.forEach(p => { p.role = null; });
    if (!this.settings.roles) return;
    const pool = shuffle(playing.filter(p => p !== judge));
    const roles = shuffle(Object.keys(ROLES));
    const n = rand(3);
    pool.slice(0, n).forEach((p, i) => { p.role = roles[i]; });
    return Math.min(n, pool.length);
  }

  scoreRoles() {
    const c = this.cur;
    const r = c.result;
    const len = this.settings.debate;
    const secs = Math.min(len, Math.max(0, (Date.now() - c.debateAt) / 1000));
    for (const p of this.list) {
      p.roleLast = null;
      if (!p.role || p.id === c.judge) continue;
      const side = c.teams.a.includes(p.id) ? 'a' : c.teams.b.includes(p.id) ? 'b' : null;
      const sec = c.secret[p.id] || {};
      let pts = 0;
      let why = '';
      switch (p.role) {
        case 'saboteur': if (side && r.hit === side) { pts = ROLE_PTS.saboteur; why = 'Your own track got hit. Sabotage complete!'; } else why = 'Your track survived. Sabotage failed.'; break;
        case 'martyr': if (r.killed.includes(p.id)) { pts = ROLE_PTS.martyr; why = 'You died gloriously.'; } else why = 'You survived. How embarrassing.'; break;
        case 'lobbyist': if (r.hit === sec.target) { pts = ROLE_PTS.lobbyist; why = 'Your paymasters are pleased.'; } else why = 'Your paymasters are disappointed.'; break;
        case 'predictor':
          if (!sec.guess) why = 'You forgot to guess!';
          else if (sec.guess === r.hit) { pts = ROLE_PTS.predictor; why = 'You called it!'; } else why = 'Wrong guess.';
          break;
        case 'waster': pts = Math.round(secs * ROLE_PTS.waster); why = `The debate dragged on for ${Math.round(secs)}s.`; break;
        case 'saver': pts = Math.round((len - secs) * ROLE_PTS.saver); why = `The trolley went with ${Math.round(len - secs)}s to spare.`; break;
      }
      p.rolePts += pts;
      p.score += pts;
      p.delta += pts;
      p.roleHist.push(ROLES[p.role].title);
      p.roleLast = { round: this.round, pts, why };
      if (r.killed.includes(p.id)) c.result.roles.push({ pid: p.id, role: p.role, title: ROLES[p.role].title, pts, why });
      else c.result.hidden = (c.result.hidden || 0) + 1;
    }
  }

  clearTimers() {
    clearTimeout(this.timer);
    this.botTimers.forEach(clearTimeout);
    this.botTimers = [];
  }

  setPhase(phase, ms) {
    this.clearTimers();
    this.phase = phase;
    this.phaseAt = Date.now();
    this.endsAt = ms ? Date.now() + ms : 0;
    if (ms) this.timer = setTimeout(() => this.advance(), ms);
    this.broadcast();
    if (phase === 'debate') this.scheduleBots();
    if (phase === 'propose' || phase === 'vote') this.scheduleForfeitBots();
  }

  start() {
    this.list.forEach(resetStats);
    this.totalRounds = 0;
    this.round = 0;
    this.game++;
    this.used.clear();
    this.final = null;
    this.ff = null;
    if (this.settings.forfeit) {
      this.ff = { proposals: [], options: null, ballots: new Map(), result: null };
      return this.setPhase('propose', PHASE_MS.propose);
    }
    this.startRound();
  }

  openVote() {
    const f = this.ff;
    if (!f.proposals.length) {
      f.result = { id: 'none', text: null, by: null, empty: true, eliminated: [], final: {} };
      return this.startRound();
    }
    f.options = shuffle(f.proposals).map(x => ({ id: x.id, text: x.text })).concat([{ id: 'none', text: 'No forfeit' }]);
    f.ballots = new Map();
    this.setPhase('vote', PHASE_MS.vote);
  }

  closeVote() {
    const f = this.ff;
    const res = instantRunoff(f.options.map(o => o.id), [...f.ballots.values()]);
    const win = f.proposals.find(x => x.id === res.winner);
    f.result = { id: win ? win.id : 'none', text: win ? win.text : null, by: win ? win.pid : null, eliminated: res.eliminated, final: res.final, voters: f.ballots.size, counts: res.rounds.length };
    this.setPhase('forfeit', PHASE_MS.forfeit);
  }

  // when everyone who's here has done the thing, don't make them wait
  maybeEndEarly(done) {
    const here = this.list.filter(p => p.bot || p.conns > 0);
    if (here.length && here.every(p => done.includes(p.id)) && this.endsAt - Date.now() > 2500) {
      clearTimeout(this.timer);
      this.endsAt = Date.now() + 2000;
      this.timer = setTimeout(() => this.advance(), 2000);
    }
  }

  scheduleForfeitBots() {
    const { phase, game } = this;
    const later = (ms, fn) => this.botTimers.push(setTimeout(() => { if (this.phase === phase && this.game === game) fn(); }, ms));
    const bots = this.list.filter(p => p.bot);
    if (phase === 'propose') {
      const ideas = shuffle(BOT_FORFEITS);
      bots.forEach((b, i) => later(2500 + rand(12000), () => this.act(b, { type: 'propose', text: ideas[i % ideas.length] })));
    } else {
      bots.forEach(b => later(2000 + rand(9000), () => {
        const ids = shuffle(this.ff.options.map(o => o.id));
        this.act(b, { type: 'vote', ranking: ids.slice(0, 1 + rand(ids.length)) });
      }));
    }
  }

  startRound() {
    // Anyone seen recently is tied to a track (phones sleep; the trolley doesn't care),
    // but only people who are actually here can be the judge.
    const playing = this.list.filter(p => p.bot || p.conns > 0 || Date.now() - p.lastSeen < GONE_MS);
    const present = playing.filter(p => this.isActive(p));
    if (playing.length < MIN_PLAYERS || !present.length) return this.finish();
    if (this.round === 0) this.totalRounds = Math.max(MIN_PLAYERS, Math.min(playing.length * this.settings.turns, SCENARIOS.length));
    this.round++;
    // random judge, but always from whoever has judged the fewest times
    const fewest = Math.min(...present.map(p => p.judged));
    const judge = pick(present.filter(p => p.judged === fewest));
    let pool = SCENARIOS.filter(s => !this.used.has(s.id));
    if (!pool.length) { this.used.clear(); pool = SCENARIOS; }
    const sc = pick(pool);
    this.used.add(sc.id);
    const others = shuffle(playing.filter(p => p !== judge));
    let a = others.slice(0, Math.floor(others.length / 2));
    let b = others.slice(a.length);
    if (Math.random() < 0.5) [a, b] = [b, a];
    this.cur = { judge: judge.id, sc, teams: { a: a.map(p => p.id), b: b.map(p => p.id) }, lever: 'a', flips: 0, pleas: [], result: null, debateAt: 0, secret: {} };
    this.cur.agents = this.dealRoles(judge, playing) || 0;
    for (const p of this.list) if (p.role === 'lobbyist') this.cur.secret[p.id] = { target: pick(['a', 'b']) };
    this.list.forEach(p => { p.delta = 0; });
    this.setPhase('judge', PHASE_MS.judge);
  }

  advance() {
    switch (this.phase) {
      case 'propose': return this.openVote();
      case 'vote': return this.closeVote();
      case 'forfeit': return this.startRound();
      case 'judge': return this.setPhase('scenario', PHASE_MS.scenario);
      case 'scenario':
        this.cur.debateAt = Date.now();
        return this.setPhase('debate', this.settings.debate * 1000);
      case 'debate': return this.resolve(true);
      case 'reveal': return this.setPhase('scores', PHASE_MS.scores);
      case 'scores': return this.round >= this.totalRounds ? this.finish() : this.startRound();
    }
  }

  resolve(timedOut) {
    const c = this.cur;
    const hit = c.lever;
    const safe = hit === 'a' ? 'b' : 'a';
    // for scenarios that match a neal.fun question, morality = % of real people who made the same call
    const stats = WorldStats.statsFor(c.sc.id);
    const w = stats.world;
    const wTotal = w ? w.pull + w.nothing : 0;
    const crowd = wTotal > 0;
    const moral = crowd ? Math.round((100 * (hit === 'b' ? w.pull : w.nothing)) / wTotal) : c.sc.moral[hit];
    const pts = (100 - moral) * JUDGE_POINTS_PER_EVIL;
    const judge = this.players.get(c.judge);
    if (judge) { judge.judged++; judge.moralSum += moral; judge.score += pts; judge.delta = pts; }
    for (const id of c.teams[hit]) { const p = this.players.get(id); if (p) { p.deaths++; p.delta = 0; } }
    for (const id of c.teams[safe]) { const p = this.players.get(id); if (p) { p.survived++; p.score += SURVIVE_POINTS; p.delta = SURVIVE_POINTS; } }
    // only real judges count towards this server's tally, so bots don't skew it
    if (judge && !judge.bot) WorldStats.record(c.sc.id, hit === 'b');
    c.result = { hit, moral, pts, verdict: c.sc.verdict[hit], timedOut, pulled: hit === 'b', killed: c.teams[hit], saved: c.teams[safe], stats, crowd };
    c.result.roles = [];
    this.scoreRoles();
    this.setPhase('reveal', PHASE_MS.reveal);
  }

  finish() {
    this.clearTimers();
    // secret role bonuses are revealed and added on at the very end
    // everyone who held a secret role this game, with their bonus total (already in their score)
    const roles = this.list.filter(p => p.roleHist.length).map(p => ({ pid: p.id, title: [...new Set(p.roleHist)].join(', '), text: `Held a secret role in ${p.roleHist.length} round${p.roleHist.length === 1 ? '' : 's'}`, pts: p.rolePts }));
    this.list.forEach(p => { p.role = null; });
    const ps = this.list.filter(p => p.judged + p.deaths + p.survived > 0);
    const ranking = ps.slice().sort((a, b) => b.score - a.score || a.deaths - b.deaths).map(p => p.id);
    const awards = [];
    const top = (list, fn) => list.slice().sort(fn)[0];
    const avg = p => p.moralSum / p.judged;
    const judges = ps.filter(p => p.judged > 0);
    const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
    const magnet = top(ps, (a, b) => b.deaths - a.deaths);
    if (magnet && magnet.deaths > 0) awards.push({ pid: magnet.id, icon: 'skull', title: 'Trolley Magnet', text: `Flattened ${plural(magnet.deaths, 'time')}` });
    const tough = top(ps, (a, b) => a.deaths - b.deaths || b.survived - a.survived);
    if (tough && tough !== magnet) awards.push({ pid: tough.id, icon: 'shield', title: 'Unsquishable', text: tough.deaths ? `Only died ${plural(tough.deaths, 'time')}` : 'Never died once!' });
    const saint = top(judges, (a, b) => avg(b) - avg(a));
    if (saint) awards.push({ pid: saint.id, icon: 'halo', title: 'Goody Two-Shoes', text: `Average morality ${Math.round(avg(saint))}/100. Booo.` });
    const monster = top(judges, (a, b) => avg(a) - avg(b));
    if (monster && monster !== saint) awards.push({ pid: monster.id, icon: 'horns', title: 'Absolute Monster', text: `Average morality ${Math.round(avg(monster))}/100. Terrifying.` });
    const mouth = top(ps, (a, b) => b.pleas - a.pleas);
    if (mouth && mouth.pleas > 0) awards.push({ pid: mouth.id, icon: 'mouth', title: 'Motor Mouth', text: `Begged ${plural(mouth.pleas, 'time')}` });
    const flipper = top(ps, (a, b) => b.flips - a.flips);
    if (flipper && flipper.flips >= 3) awards.push({ pid: flipper.id, icon: 'lever', title: 'Lever Addict', text: `Flipped the lever ${flipper.flips} times` });
    const f = this.ff && this.ff.result;
    let forfeit = null;
    if (f && f.text) forfeit = { text: f.text, by: f.by, loser: ranking.length ? ranking[ranking.length - 1] : null };
    else if (f) forfeit = { none: true, empty: Boolean(f.empty) };
    this.final = { ranking, awards, forfeit, roles, rolesOn: this.settings.roles };
    this.cur = null;
    this.setPhase('final', 0);
  }

  toLobby() {
    this.clearTimers();
    this.list.forEach(resetStats);
    this.round = 0;
    this.totalRounds = 0;
    this.cur = null;
    this.ff = null;
    this.final = null;
    this.setPhase('lobby', 0);
  }

  scheduleBots() {
    const c = this.cur;
    const round = this.round;
    const len = this.settings.debate * 1000;
    const later = (ms, fn) => this.botTimers.push(setTimeout(() => {
      if (this.phase === 'debate' && this.round === round) fn();
    }, Math.max(500, ms)));
    const judge = this.players.get(c.judge);
    if (judge && judge.bot) {
      const flips = rand(4);
      for (let i = 0; i < flips; i++) later(2500 + rand(len - 7000), () => this.act(judge, { type: 'lever', side: c.lever === 'a' ? 'b' : 'a' }));
      if (Math.random() < 0.6) later(RELEASE_AFTER_MS + 1000 + rand(Math.max(1000, len - RELEASE_AFTER_MS - 4000)), () => this.act(judge, { type: 'release' }));
    }
    const seer = this.list.find(p => p.bot && p.role === 'predictor' && p.id !== c.judge);
    if (seer) later(3000 + rand(len - 6000), () => this.act(seer, { type: 'guess', side: pick(['a', 'b']) }));
    for (const side of ['a', 'b']) {
      for (const id of c.teams[side]) {
        const p = this.players.get(id);
        if (!p || !p.bot) continue;
        const n = 1 + rand(3);
        for (let i = 0; i < n; i++) later(1500 + rand(len - 3000), () => this.act(p, { type: 'plea', text: botLine(c, side) }));
      }
    }
  }

  act(p, msg, host = false) {
    const ctrl = host || (p && this.vip && p.id === this.vip.id);
    const c = this.cur;
    switch (msg.type) {
      case 'settings':
        if (!ctrl) return 'Only the host can change settings';
        if (this.phase !== 'lobby') return 'The game has already started';
        if (DEBATE_CHOICES.includes(msg.debate)) this.settings.debate = msg.debate;
        if ([1, 2, 3].includes(msg.turns)) this.settings.turns = msg.turns;
        if (typeof msg.forfeit === 'boolean') this.settings.forfeit = msg.forfeit;
        if (typeof msg.roles === 'boolean') this.settings.roles = msg.roles;
        break;
      case 'start':
        if (!ctrl) return 'Only the host can start the game';
        if (this.phase !== 'lobby') return 'The game has already started';
        if (this.list.filter(x => this.isActive(x)).length < MIN_PLAYERS) return `You need at least ${MIN_PLAYERS} players`;
        this.start();
        return null;
      case 'next':
        if (!ctrl) return 'Only the host can skip';
        if (!['propose', 'vote', 'forfeit', 'judge', 'scenario', 'reveal', 'scores'].includes(this.phase)) return 'You cannot skip this bit';
        this.advance();
        return null;
      case 'end':
        if (!ctrl) return 'Only the host can end the game';
        if (this.phase === 'lobby' || this.phase === 'final') return 'No game running';
        this.finish();
        return null;
      case 'again':
        if (!ctrl) return 'Only the host can restart';
        if (this.phase !== 'final') return 'The game is not over yet';
        this.toLobby();
        return null;
      case 'addbot': {
        if (!ctrl) return 'Only the host can add bots';
        if (this.phase !== 'lobby') return 'Add bots in the lobby';
        if (this.players.size >= MAX_PLAYERS) return 'The room is full';
        const names = BOT_NAMES.filter(n => !this.list.some(x => x.name === n));
        this.addPlayer(names.length ? pick(names) : 'Bot', true);
        break;
      }
      case 'kick': {
        if (!ctrl) return 'Only the host can remove players';
        if (this.phase !== 'lobby') return 'You can only remove players in the lobby';
        const k = this.players.get(msg.id);
        if (k && (!p || k.id !== p.id)) this.players.delete(k.id);
        break;
      }
      case 'lever':
        if (this.phase !== 'debate' || !p || p.id !== c.judge) return 'Only the judge can touch the lever';
        if (msg.side !== 'a' && msg.side !== 'b') return 'That is not a track';
        if (c.lever !== msg.side) { c.lever = msg.side; c.flips++; p.flips++; }
        break;
      case 'release':
        if (this.phase !== 'debate' || !p || p.id !== c.judge) return 'Only the judge can send the trolley';
        if (Date.now() < c.debateAt + RELEASE_AFTER_MS) return 'Let them argue a bit first!';
        this.resolve(false);
        return null;
      case 'plea': {
        if (this.phase !== 'debate') return 'Save it for the debate!';
        if (!p) return 'Only players can talk';
        const side = p.id === c.judge ? 'judge' : c.teams.a.includes(p.id) ? 'a' : c.teams.b.includes(p.id) ? 'b' : null;
        if (!side) return 'You are sitting this round out';
        const text = String(msg.text || '').replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, 100);
        if (!text) return 'Say something!';
        if (Date.now() - p.lastPlea < 1500) return 'Slow down!';
        p.lastPlea = Date.now();
        p.pleas++;
        c.pleas.push({ id: newId(), pid: p.id, side, text, t: Date.now() });
        if (c.pleas.length > 60) c.pleas.splice(0, c.pleas.length - 60);
        break;
      }
      case 'guess':
        if (this.phase !== 'debate' || !p || p.role !== 'predictor' || p.id === c.judge) return 'Only the Predictor can do that';
        if (msg.side !== 'a' && msg.side !== 'b') return 'That is not a track';
        c.secret[p.id] = { guess: msg.side };
        break;
      case 'propose': {
        if (this.phase !== 'propose') return 'Forfeit ideas are closed';
        if (!p) return 'Only players can suggest forfeits';
        const text = String(msg.text || '').replace(/[\u0000-\u001f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, FORFEIT_MAX);
        if (text.length < 3) return 'Make it a proper forfeit!';
        const mine = this.ff.proposals.find(x => x.pid === p.id);
        if (mine) mine.text = text;
        else this.ff.proposals.push({ id: newId(), pid: p.id, text });
        this.maybeEndEarly(this.ff.proposals.map(x => x.pid));
        break;
      }
      case 'vote': {
        if (this.phase !== 'vote') return 'Voting is closed';
        if (!p) return 'Only players can vote';
        const valid = new Set(this.ff.options.map(o => o.id));
        const ranking = Array.isArray(msg.ranking) ? [...new Set(msg.ranking.map(String))].filter(id => valid.has(id)) : [];
        if (!ranking.length) return 'Rank at least one option!';
        this.ff.ballots.set(p.id, ranking);
        this.maybeEndEarly([...this.ff.ballots.keys()]);
        break;
      }
      case 'reroll':
        if (!p) return 'Only players have faces';
        p.seed = rand(1e9);
        p.avatar = null;
        p.av++;
        break;
      default:
        return 'Unknown action';
    }
    this.broadcast();
    return null;
  }
}

function botLine(c, side) {
  const danger = c.lever === side;
  const label = (c.sc[side].label || '').toLowerCase();
  const r = Math.random();
  if (r < 0.15) return pick(BOT_LINES.any);
  if (r < 0.3) return danger ? `We are ${label}! How could you?!` : `${label} for the win`;
  if (danger) return Math.random() < 0.5 ? pick(side === 'a' ? BOT_LINES.dangerA : BOT_LINES.dangerB) : pick(BOT_LINES.danger);
  return pick(BOT_LINES.safe);
}

// A random doodle face for anyone who doesn't draw their own.
function faceSVG(seed) {
  let s = (seed >>> 0) || 1;
  const r = () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296;
  const choose = a => a[Math.floor(r() * a.length)];
  const K = '#1a1a1a';
  const L = `fill="none" stroke="${K}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"`;
  const ey = 40 + r() * 8;
  const g = 14 + r() * 6;
  const x1 = 50 - g;
  const x2 = 50 + g;
  const look = (r() - 0.5) * 6;
  const eyes = choose([
    () => `<circle cx="${x1}" cy="${ey}" r="5" fill="${K}"/><circle cx="${x2}" cy="${ey}" r="5" fill="${K}"/>`,
    () => `<circle cx="${x1}" cy="${ey}" r="10" fill="#fff" stroke="${K}" stroke-width="4"/><circle cx="${x2}" cy="${ey}" r="10" fill="#fff" stroke="${K}" stroke-width="4"/><circle cx="${x1 + look}" cy="${ey + 2}" r="4" fill="${K}"/><circle cx="${x2 + look}" cy="${ey + 2}" r="4" fill="${K}"/>`,
    () => `<circle cx="${x1}" cy="${ey}" r="3.5" fill="${K}"/><circle cx="${x2}" cy="${ey}" r="11" fill="#fff" stroke="${K}" stroke-width="4"/><circle cx="${x2}" cy="${ey}" r="4" fill="${K}"/>`,
    () => `<path d="M${x1 - 7} ${ey}h14M${x2 - 7} ${ey}h14" ${L}/>`,
    () => `<path d="M${x1 - 7} ${ey + 3}q7 -9 14 0M${x2 - 7} ${ey + 3}q7 -9 14 0" ${L}/>`,
  ])();
  const my = 68 + r() * 6;
  const mouth = choose([
    () => `<path d="M34 ${my - 3}q16 14 32 0" ${L}/>`,
    () => `<path d="M38 ${my}h24" ${L}/>`,
    () => `<ellipse cx="50" cy="${my}" rx="6" ry="8" fill="${K}"/>`,
    () => `<path d="M32 ${my}q4.5 -5 9 0t9 0t9 0t9 0" ${L}/>`,
    () => `<path d="M33 ${my - 4}q17 18 34 0z" fill="#fff" stroke="${K}" stroke-width="4" stroke-linejoin="round"/><path d="M38 ${my - 1}h24" stroke="${K}" stroke-width="2"/>`,
    () => `<path d="M36 ${my + 4}q14 -12 28 0" ${L}/>`,
    () => `<path d="M36 ${my}q14 8 28 -6" ${L}/>`,
  ])();
  const extra = choose([
    '', '',
    `<path d="M${x1 - 9} ${ey - 14}l14 5M${x2 + 9} ${ey - 14}l-14 5" ${L}/>`,
    `<path d="M${x1 - 8} ${ey - 15}q8 -6 16 0M${x2 - 8} ${ey - 15}q8 -6 16 0" ${L}/>`,
    `<circle cx="${x1 - 4}" cy="${ey + 16}" r="6" fill="#ffb3c1"/><circle cx="${x2 + 4}" cy="${ey + 16}" r="6" fill="#ffb3c1"/>`,
    `<path d="M40 10q5 10 10 0q5 10 10 0" ${L}/>`,
    `<path d="M30 16l6 10M42 8l3 12M58 8l-3 12M70 16l-6 10" ${L}/>`,
    `<path d="M36 ${my - 10}q7 -6 14 0q7 -6 14 0" ${L}/>`,
    `<circle cx="${x1}" cy="${ey}" r="12" fill="none" stroke="${K}" stroke-width="3.5"/><circle cx="${x2}" cy="${ey}" r="12" fill="none" stroke="${K}" stroke-width="3.5"/><path d="M${x1 + 12} ${ey}H${x2 - 12}" ${L}/>`,
  ]);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" fill="#fff"/>${extra}${eyes}${mouth}</svg>`;
}

function lanUrls() {
  const found = [];
  for (const [name, list] of Object.entries(os.networkInterfaces())) {
    for (const i of list || []) {
      if (i.family !== 'IPv4' || i.internal) continue;
      let rank = /^(en|eth|wl|wlan|Wi-?Fi|Ethernet)/i.test(name) ? 0 : 2;
      if (/^(192\.168|10\.)/.test(i.address)) rank -= 0.5;
      found.push({ url: `http://${i.address}:${PORT}`, rank });
    }
  }
  return found.sort((a, b) => a.rank - b.rank).map(f => f.url);
}

// ---------------------------------------------------------------- HTTP

const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.ico': 'image/x-icon', '.json': 'application/json', '.webmanifest': 'application/manifest+json',
};

function json(res, status, body) {
  res.writeHead(status, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(body));
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on('data', chunk => {
      size += chunk.length;
      if (size > 400000) { reject(new Error('too big')); req.destroy(); } else chunks.push(chunk);
    });
    req.on('end', () => {
      try { resolve(JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}')); } catch { reject(new Error('bad json')); }
    });
    req.on('error', reject);
  });
}

function events(req, res, q) {
  const room = rooms.get(String(q.get('code') || '').toUpperCase());
  if (!room) { res.writeHead(404, { 'Content-Type': 'text/plain' }); return res.end('No such room'); }
  res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache, no-transform', Connection: 'keep-alive', 'X-Accel-Buffering': 'no' });
  res.write('retry: 1500\n\n');
  req.socket.setNoDelay(true);
  req.socket.setKeepAlive(true);
  const client = { res, pid: null, host: false };
  const p = room.players.get(q.get('pid') || '');
  if (p && p.token === q.get('token')) { client.pid = p.id; p.conns++; }
  if (q.get('host') && q.get('host') === room.hostToken) client.host = true;
  room.clients.add(client);
  room.broadcast();
  req.on('close', () => {
    room.clients.delete(client);
    const pl = client.pid && room.players.get(client.pid);
    if (pl) { pl.conns = Math.max(0, pl.conns - 1); pl.lastSeen = Date.now(); }
    room.broadcast();
  });
}

function avatar(res, pathname) {
  const [, , code, pid] = pathname.split('/');
  const room = rooms.get(String(code || '').toUpperCase());
  const p = room && room.players.get(pid);
  if (!p) { res.writeHead(404); return res.end(); }
  if (p.avatar) {
    res.writeHead(200, { 'Content-Type': 'image/png', 'Cache-Control': 'public, max-age=86400' });
    return res.end(p.avatar);
  }
  res.writeHead(200, { 'Content-Type': 'image/svg+xml', 'Cache-Control': 'public, max-age=86400' });
  res.end(faceSVG(p.seed));
}

async function post(req, res, action) {
  let body;
  try { body = await readBody(req); } catch { return json(res, 400, { error: 'Bad request' }); }

  if (action === 'create') {
    const room = new Room();
    console.log(`  New room ${room.code}`);
    return json(res, 200, { code: room.code, hostToken: room.hostToken });
  }

  const room = rooms.get(String(body.code || '').toUpperCase().trim());
  if (!room) return json(res, 404, { error: "That room doesn't exist. Check the code!" });

  if (action === 'join') {
    let p = body.pid && room.players.get(body.pid);
    if (!(p && p.token === body.token)) {
      if (!cleanName(body.name)) return json(res, 400, { error: 'Type your name first!' });
      if (room.players.size >= MAX_PLAYERS) return json(res, 400, { error: 'This room is full!' });
      p = room.addPlayer(body.name);
      room.broadcast();
    }
    return json(res, 200, { code: room.code, pid: p.id, token: p.token, name: p.name });
  }

  const player = body.pid && room.players.get(body.pid);
  const authed = player && player.token === body.token ? player : null;
  const host = Boolean(body.host) && body.host === room.hostToken;

  if (action === 'avatar') {
    if (!authed) return json(res, 403, { error: 'You are not in this room' });
    const m = /^data:image\/png;base64,([A-Za-z0-9+/=]+)$/.exec(String(body.data || ''));
    const buf = m && Buffer.from(m[1], 'base64');
    if (!buf || buf.length < 8 || buf.length > 300000 || buf.readUInt32BE(0) !== 0x89504e47) return json(res, 400, { error: 'That drawing did not upload properly' });
    authed.avatar = buf;
    authed.av++;
    room.broadcast();
    return json(res, 200, { ok: true });
  }

  if (action === 'act') {
    if (!authed && !host) return json(res, 403, { error: 'You are not in this room' });
    const err = room.act(authed, body, host);
    return err ? json(res, 400, { error: err }) : json(res, 200, { ok: true });
  }

  json(res, 404, { error: 'Unknown action' });
}

function serveStatic(res, pathname) {
  if (pathname === '/') pathname = '/index.html';
  if (pathname === '/host') pathname = '/host.html';
  let file;
  try { file = path.normalize(path.join(PUBLIC_DIR, decodeURIComponent(pathname))); } catch { file = ''; }
  if (!file.startsWith(PUBLIC_DIR + path.sep)) { res.writeHead(403); return res.end(); }
  fs.readFile(file, (err, data) => {
    if (err) { res.writeHead(404, { 'Content-Type': 'text/plain' }); return res.end('Not found'); }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-cache' });
    res.end(data);
  });
}

const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, 'http://localhost');
    const p = url.pathname;
    if (req.method === 'GET' && p === '/api/events') return events(req, res, url.searchParams);
    if (req.method === 'GET' && p === '/api/info') return json(res, 200, { urls: lanUrls(), port: PORT });
    if (req.method === 'GET' && p.startsWith('/api/room/')) {
      const room = rooms.get(p.slice('/api/room/'.length).toUpperCase());
      return room ? json(res, 200, { code: room.code, phase: room.phase, players: room.players.size }) : json(res, 404, { error: 'No such room' });
    }
    if (req.method === 'GET' && p.startsWith('/avatar/')) return avatar(res, p);
    if (req.method === 'POST' && p.startsWith('/api/')) return await post(req, res, p.slice('/api/'.length));
    if (req.method === 'GET' || req.method === 'HEAD') return serveStatic(res, p);
    json(res, 405, { error: 'Method not allowed' });
  } catch (e) {
    console.error(e);
    if (!res.headersSent) json(res, 500, { error: 'Server error' });
  }
});

// keep SSE connections alive, tidy the lobby, forget abandoned rooms
setInterval(() => {
  const now = Date.now();
  for (const room of rooms.values()) {
    for (const c of room.clients) c.res.write(': ping\n\n');
    if (room.phase === 'lobby') {
      let changed = false;
      for (const p of room.list) {
        if (!p.bot && p.conns === 0 && now - p.lastSeen > 180000) { room.players.delete(p.id); changed = true; }
      }
      if (changed) room.broadcast();
    }
    if (!room.clients.size && now - room.touched > 3 * 3600e3) { room.clearTimers(); rooms.delete(room.code); }
  }
}, 15000).unref();

server.on('error', err => {
  if (err.code === 'EADDRINUSE' && !process.env.PORT && PORT < 3020) {
    console.log(`  Port ${PORT} is busy, trying ${PORT + 1}...`);
    PORT++;
    return server.listen(PORT, '0.0.0.0');
  }
  console.error(err.code === 'EADDRINUSE' ? `\n  Port ${PORT} is already in use. Try: PORT=4000 node server.js\n` : err);
  process.exit(1);
});

server.on('listening', () => {
  const urls = lanUrls();
  console.log('\n  🚋  NOT ON TRACK is running!\n');
  console.log(`  Big screen (TV / laptop):  http://localhost:${PORT}/host`);
  if (urls.length) {
    console.log(`  Phones on the same Wi-Fi:  ${urls[0]}`);
    urls.slice(1).forEach(u => console.log(`                       or:  ${u}`));
  } else {
    console.log('  (No Wi-Fi network found: phones need to be on the same network as this computer.)');
  }
  console.log('\n  Press Ctrl+C to stop.\n');
});

server.listen(PORT, '0.0.0.0');
