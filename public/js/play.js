'use strict';
// The phone: join, draw your face, beg for your life, or (as judge) work the lever.

const PKEY = 'not-on-track-player';
let ME = null; // { code, pid, token, name }
let S = null;
let conn = null;
let view = 'home';
let scene = null;
let BASE = location.origin;
let phaseKey = '';
let ctlKey = '';
let cancelRoulette = () => {};
let midTimer = 0;
let myLever = null;
let prevLever = null;
let releaseArmed = 0;
let resultShown = '';
const seenPleas = new Set();

const COLORS = ['#1a1a1a', '#e03131', '#1c7ed6', '#2f9e44', '#f59f00', '#9c36b5', '#8b5a2b', '#ffffff'];
const CHIPS = {
  a: ['Pull the lever!', 'Pulling it is SO evil. Do it!', 'Saving us is the monstrous choice!', 'Think of my family!', 'I have so much to live for!', "I'll give you £5", 'Mercy, your honour!'],
  b: ["Don't touch that lever!", 'Doing nothing is pure evil!', 'Letting them die is very naughty', 'Leave it where it is!', 'They deserve it more!', "I'll give you £10", 'Mercy, your honour!'],
  judge: ['Convince me.', 'Which one is more evil?', 'Why should I save you?', 'Hmm...', "I'm leaning towards pulling it", "I'm not touching it", 'Last chance!'],
};
const FORFEIT_IDEAS = [
  'Do your best evil laugh, loudly', 'Narrate the room like a nature documentary for ten minutes', 'Hold a plank while everyone counts to thirty',
  'Tell your most embarrassing story', 'Serenade the winner', 'Do the washing up', 'Wear a paper crown that says LOSER until bedtime',
  'Act out the trolley problem as a mime', 'Speak only in rhyme for the next round of drinks', 'Do twenty star jumps',
];
let myRanking = [];
let lockedRanking = null;
let ballotOrder = { game: -1, ids: [] };

const load = () => { try { return JSON.parse(localStorage.getItem(PKEY) || 'null'); } catch { return null; } };
const save = () => localStorage.setItem(PKEY, JSON.stringify(ME));
const forget = () => localStorage.removeItem(PKEY);
const act = (type, extra = {}) => api('/api/act', { code: ME.code, pid: ME.pid, token: ME.token, type, ...extra });
const actToast = (type, extra) => act(type, extra).catch(e => toast(e.message));
const setHTML = (el, html) => { if (el && el.dataset.h !== html) { el.dataset.h = html; el.innerHTML = html; } };
const vibrate = p => { try { if (navigator.vibrate && (!navigator.userActivation || navigator.userActivation.hasBeenActive)) navigator.vibrate(p); } catch { /* not supported */ } };
const urlCode = (new URLSearchParams(location.search).get('r') || '').toUpperCase().replace(/[^A-Z]/g, '').slice(0, 4);
const skipHTML = label => `<div class="stack"><button class="btn" id="skipBtn">${label || 'Skip'} ${glyph('skip')}</button></div>`;

async function boot() {
  joinBase().then(b => { BASE = b; });
  const saved = load();
  if (saved && (!urlCode || urlCode === saved.code)) {
    try {
      const r = await api('/api/join', saved);
      ME = { ...saved, ...r };
      save();
      ensureConn();
      return enterGame();
    } catch { forget(); }
  }
  showHome(urlCode || '');
}

function ensureConn() {
  if (conn) return;
  conn = connect({ code: ME.code, pid: ME.pid, token: ME.token }, onState, () => {
    conn = null;
    forget();
    showHome('', 'That game has ended. Start a new one!');
  });
}
function dropConn() { if (conn) conn.close(); conn = null; }

// ------------------------------------------------------------------ home
function showHome(code, err = '') {
  dropConn();
  view = 'home';
  S = null;
  $('#app').innerHTML = `<div class="home">
    <svg class="home-trolley" viewBox="-100 -150 205 156" aria-hidden="true"><g class="trolley-body"><g class="ink">${TROLLEY}</g></g></svg>
    <div class="biglogo boil">Not <span class="t">on</span> Track</div>
    <p class="tag">The trolley problem party game</p>
    <label>Your name<input id="name" maxlength="14" autocomplete="nickname" placeholder="e.g. Kant Stop Me"></label>
    <label>Room code<input id="code" maxlength="4" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="ABCD" value="${esc(code)}"></label>
    <button class="btn primary big" id="joinBtn">Join game</button>
    <div class="err" id="err">${esc(err)}</div>
    <div class="or">or</div>
    <button class="btn" id="createBtn">Start a new game on this phone</button>
    <a class="hostlink" href="/host">Got a laptop or TV? Make it the big screen ${glyph('arrow')}</a>
  </div>`;
  $('#name').value = localStorage.getItem('not-on-track-name') || '';
  $('#code').addEventListener('input', e => { e.target.value = e.target.value.toUpperCase().replace(/[^A-Z]/g, ''); });
  $('#joinBtn').onclick = () => join($('#code').value, false);
  $('#createBtn').onclick = () => join('', true);
  $('#name').addEventListener('keydown', e => { if (e.key === 'Enter') join($('#code').value, false); });
  $('#code').addEventListener('keydown', e => { if (e.key === 'Enter') join($('#code').value, false); });
}

async function join(code, isNew) {
  const name = $('#name').value.trim();
  const err = $('#err');
  if (!name) { err.textContent = 'Type your name first!'; return $('#name').focus(); }
  if (!isNew && code.length !== 4) { err.textContent = 'Room codes are 4 letters.'; return $('#code').focus(); }
  SFX.unlock();
  try {
    if (isNew) code = (await api('/api/create')).code;
    const r = await api('/api/join', { code, name });
    ME = { code: r.code, pid: r.pid, token: r.token, name: r.name };
    save();
    localStorage.setItem('not-on-track-name', name);
    history.replaceState(null, '', `/?r=${r.code}`);
    ensureConn();
    showDraw();
  } catch (e) { err.textContent = e.message; }
}

// ------------------------------------------------------------------ draw your face
function showDraw() {
  view = 'draw';
  $('#app').innerHTML = `<div class="draw">
    <h2 class="wiggle">Draw your face!</h2>
    <p class="sub">This is you, tied to the train tracks. Make it count.</p>
    <div class="pad-wrap"><canvas id="pad"></canvas></div>
    <div class="tools">${COLORS.map((c, i) => `<button class="sw ${i ? '' : 'on'}" data-c="${c}" style="--c:${c}" aria-label="Colour ${c}"></button>`).join('')}</div>
    <div class="tools"><button class="tool" data-w="5">thin</button><button class="tool on" data-w="10">medium</button><button class="tool" data-w="22">fat</button><button class="tool" id="undo">${glyph('undo')} undo</button><button class="tool" id="clear">clear</button></div>
    <button class="btn primary big" id="done">That's me!</button>
    <button class="btn link" id="random">${glyph('dice')} Can't draw? Give me a random face</button>
  </div>`;
  const cv = $('#pad');
  const ctx = cv.getContext('2d');
  const strokes = [];
  let cur = null;
  let color = COLORS[0];
  let width = 10;
  const drawStroke = (g, st, size) => {
    const P = st.p.map(([x, y]) => [x * size, y * size]);
    g.strokeStyle = st.c;
    g.fillStyle = st.c;
    g.lineWidth = (st.w * size) / 300;
    g.lineCap = 'round';
    g.lineJoin = 'round';
    g.beginPath();
    if (P.length === 1) { g.arc(P[0][0], P[0][1], g.lineWidth / 2, 0, Math.PI * 2); g.fill(); return; }
    g.moveTo(P[0][0], P[0][1]);
    for (let i = 1; i < P.length - 1; i++) g.quadraticCurveTo(P[i][0], P[i][1], (P[i][0] + P[i + 1][0]) / 2, (P[i][1] + P[i + 1][1]) / 2);
    g.lineTo(P[P.length - 1][0], P[P.length - 1][1]);
    g.stroke();
  };
  const redraw = (g, size) => {
    g.fillStyle = '#fff';
    g.fillRect(0, 0, size, size);
    strokes.forEach(st => drawStroke(g, st, size));
  };
  const fit = () => {
    const r = cv.getBoundingClientRect();
    const d = Math.min(3, window.devicePixelRatio || 1);
    cv.width = cv.height = Math.max(100, Math.round(r.width * d));
    redraw(ctx, cv.width);
  };
  requestAnimationFrame(fit);
  const pt = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height]; };
  cv.addEventListener('pointerdown', e => {
    e.preventDefault();
    cv.setPointerCapture(e.pointerId);
    cur = { c: color, w: width, p: [pt(e)] };
    strokes.push(cur);
    redraw(ctx, cv.width);
  });
  cv.addEventListener('pointermove', e => {
    if (!cur) return;
    e.preventDefault();
    cur.p.push(pt(e));
    redraw(ctx, cv.width);
  });
  ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(ev => cv.addEventListener(ev, () => { cur = null; }));
  $('.draw').addEventListener('click', async e => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.c) { color = b.dataset.c; $$('.sw').forEach(x => x.classList.toggle('on', x === b)); }
    if (b.dataset.w) { width = Number(b.dataset.w); $$('[data-w]').forEach(x => x.classList.toggle('on', x === b)); }
    if (b.id === 'undo') { strokes.pop(); redraw(ctx, cv.width); }
    if (b.id === 'clear') { strokes.length = 0; redraw(ctx, cv.width); }
    if (b.id === 'random') { await actToast('reroll'); enterGame(); }
    if (b.id === 'done') {
      if (!strokes.length) { await actToast('reroll'); return enterGame(); }
      const out = document.createElement('canvas');
      out.width = out.height = 200;
      redraw(out.getContext('2d'), 200);
      b.disabled = true;
      try {
        await api('/api/avatar', { code: ME.code, pid: ME.pid, token: ME.token, data: out.toDataURL('image/png') });
        enterGame();
      } catch (err) { toast(err.message); b.disabled = false; }
    }
  });
}

// ------------------------------------------------------------------ the game
function enterGame() {
  view = 'game';
  $('#app').innerHTML = `<div class="game">
    <header class="topbar" id="topbar"></header>
    <div class="ptop" id="pTop"></div>
    <div class="scene phone-scene hidden" id="pScene"></div>
    <div class="pmid" id="pMid"></div>
    <div class="pctl" id="pCtl"></div>
    <div class="pfeed feed" id="pFeed"></div>
  </div>`;
  phaseKey = '';
  ctlKey = '';
  scene = new Scene($('#pScene'), { compact: true, sound: false });
  ensureConn();
  if (S) onState(S);
}

function ctl(key, fn) {
  if (ctlKey === key) return;
  ctlKey = key;
  $('#pCtl').innerHTML = fn();
}

function onState(s) {
  S = s;
  const me = byId(s, ME.pid);
  if (!me) { dropConn(); forget(); return showHome(s.code, 'You were removed from the room. Join again?'); }
  if (view !== 'game') return;
  scene.sound = !s.host;
  const key = `${s.game}:${s.phase}:${s.round}`;
  const entering = key !== phaseKey;
  phaseKey = key;
  if (entering) { cancelRoulette(); clearTimeout(midTimer); myLever = null; releaseArmed = 0; }
  // keep the judge's own lever flip on screen until the server catches up
  if (myLever && s.cur && s.phase === 'debate') { if (s.cur.lever === myLever) myLever = null; else s.cur.lever = myLever; }

  const side = sideOf(s, me.id);
  const vip = s.vip === me.id;
  setHTML($('#topbar'), `${headHTML(s, me, 34)}<span class="nm">${esc(me.name)}</span><span class="sc">${me.score} pts · ${glyph('skull')} ${me.deaths}</span>${s.secret ? `<span class="secret-tag">Secret: ${esc(s.secret.title)}</span>` : ''}<span class="code">${s.code}</span>`);
  $('#pScene').classList.toggle('hidden', !['scenario', 'debate', 'reveal'].includes(s.phase));
  if (s.phase !== 'debate') { const f = $('#pFeed'); if (f.innerHTML) { f.innerHTML = ''; f.dataset.sig = ''; } }

  switch (s.phase) {
    case 'lobby': return lobbyView(s, me, vip);
    case 'propose': return proposeView(s, me, vip);
    case 'vote': return voteView(s, me, vip);
    case 'forfeit': return forfeitView(s, me, vip);
    case 'judge': return judgeView(s, me, vip, entering);
    case 'scenario': return scenarioView(s, me, side, vip);
    case 'debate': return debateView(s, me, side, entering);
    case 'reveal': return revealView(s, me, side, vip, entering);
    case 'scores': return scoresView(s, me, vip);
    case 'final': return finalView(s, me, vip, entering);
  }
}

function lobbyView(s, me, vip) {
  scene.clear();
  const live = s.players.filter(p => p.on).length;
  const need = Math.max(0, s.minPlayers - live);
  const vipP = byId(s, s.vip);
  setHTML($('#pTop'), `<h2>You're in!</h2><p>Room <b class="code">${s.code}</b> · ${plural(s.players.length, 'player')}</p>`);
  const invite = s.host ? '<p class="muted center">Look at the big screen!</p>'
    : `<div class="invite">${QR.svg(`${BASE}/?r=${s.code}`)}<div>Friends join by scanning this, or going to <b>${esc(BASE.replace(/^https?:\/\//, ''))}</b> and typing <b class="code">${s.code}</b></div></div>`;
  setHTML($('#pMid'), `<div class="lobby-p"><div class="players">${s.players.map(p => playerTileHTML(s, p, vip)).join('')}</div>${invite}</div>`);
  ctl(`lobby:${vip}:${s.settings.debate}:${s.settings.turns}:${s.settings.forfeit}:${s.settings.roles}:${need}:${live}`, () => vip
    ? `${settingsHTML(s)}<div class="stack" style="margin-top:.7rem">
        <button class="btn primary big" id="startBtn" ${need ? 'disabled' : ''}>${need ? `Need ${plural(need, 'more player')}` : "Everyone's in. Start!"}</button>
        <button class="btn link" id="addBot">+ add a bot (for testing)</button><button class="btn link" id="redraw">${glyph('pencil')} Redraw my face</button></div>`
    : `<div class="stack"><p class="muted center">Waiting for ${esc(vipP ? vipP.name : 'the host')} to start the game...</p><button class="btn" id="redraw">${glyph('pencil')} Redraw my face</button></div>`);
}

function judgeView(s, me, vip, entering) {
  setHTML($('#pTop'), '');
  if (entering) {
    $('#pMid').dataset.h = '';
    cancelRoulette = runRoulette($('#pMid'), s, {
      size: 130,
      sound: !s.host,
      onLand: j => { if (j && j.id === me.id) { vibrate([60, 40, 60]); toast("You're the judge!"); } },
    });
  }
  ctl(`judge:${s.round}:${vip}`, () => (vip ? skipHTML() : ''));
}

function roleHTML(s, side) {
  const c = s.cur;
  if (side === 'judge') return `<div class="role judge">${glyph('gavel', 'big')}<b>You are the judge!</b>You score points for the LEAST moral choice, so be a monster. The Ethics Board will rate you.${s.settings.roles ? `<br><b>${agentsText(c.agents)}.</b>` : ''}</div>`;
  if (side === 'a') return `<div class="role a">You're tied to <b>Track A: ${esc(c.sc.a.label)}</b>The trolley is heading straight for you. Convince the judge that pulling the lever is the evil choice!</div>`;
  if (side === 'b') return `<div class="role b">You're tied to <b>Track B: ${esc(c.sc.b.label)}</b>You're safe unless the judge pulls the lever. Convince them that doing nothing is the most evil option!</div>`;
  return "<div class=\"role\">You're watching this round. You'll be on the tracks next round!</div>";
}

function scenarioView(s, me, side, vip) {
  const c = s.cur;
  setHTML($('#pTop'), `<div class="muted">Round ${s.round} of ${s.totalRounds}</div><h2>${esc(c.sc.title)}</h2><p class="intro">${esc(c.sc.intro)}</p>`);
  scene.build(s);
  setHTML($('#pMid'), roleHTML(s, side) + (side === 'judge' ? '' : secretCardHTML(s)));
  ctl(`scenario:${s.round}:${vip}`, () => (vip ? skipHTML('Skip to the debate') : ''));
}

function debateView(s, me, side, entering) {
  const c = s.cur;
  setHTML($('#pTop'), `<h2>${esc(c.sc.title)}</h2>`);
  scene.build(s);
  if (entering) prevLever = c.lever;
  if (side === 'a' || side === 'b') {
    if (prevLever && prevLever !== c.lever && c.lever === side) { vibrate(300); if (!s.host) SFX.clunk(); }
  }
  prevLever = c.lever;
  let alert;
  if (side === 'judge') alert = `<div class="alert judge"><span class="t" data-t></span><span>Trolley heading for <b>${esc(c.sc[c.lever].label)}</b></span></div>`;
  else if (side && c.lever === side) alert = `<div class="alert danger"><span class="t" data-t></span><span>${glyph('alarm')} THE TROLLEY IS COMING FOR YOU!</span></div>`;
  else if (side) alert = `<div class="alert safe"><span class="t" data-t></span><span>${glyph('phew')} It's heading for the other track... for now</span></div>`;
  else alert = '<div class="alert"><span class="t" data-t></span><span>You\'re watching this one</span></div>';
  setHTML($('#pMid'), alert + (side === 'judge' ? '' : secretDebateHTML(s)));
  $$('[data-t]').forEach(el => { el.textContent = secsLeft(s); });
  ctl(`debate:${s.round}:${side}`, () => {
    if (side === 'judge') {
      return `<div class="judge-ctl">
        <button class="lever-btn ${c.lever}" id="leverBtn">${LEVER_SVG(c.lever)}<span class="lever-lbl"></span></button>
        <button class="btn primary big" id="releaseBtn"></button>
        <form class="say" id="sayForm" autocomplete="off"><input id="sayIn" maxlength="100" placeholder="Ask them something..."><button class="btn">Say</button></form>
        <div class="chips">${CHIPS.judge.map(t => `<button class="qp" type="button">${esc(t)}</button>`).join('')}</div></div>`;
    }
    if (!side) return '';
    return `<form class="say" id="sayForm" autocomplete="off"><input id="sayIn" maxlength="100" placeholder="Beg for your life..."><button class="btn primary">Send</button></form>
      <div class="chips">${CHIPS[side].map(t => `<button class="qp" type="button">${esc(t)}</button>`).join('')}</div>`;
  });
  if (side === 'judge') updateJudgeCtl();
  renderFeed($('#pFeed'), s, 6, seenPleas);
}

// what your secret role needs during the debate
function secretDebateHTML(s) {
  const r = s.secret;
  if (!r) return '';
  const c = s.cur;
  let extra = '';
  if (r.role === 'lobbyist' && r.target) extra = `This round you're paid to get <b>${esc(c.sc[r.target].label)}</b> hit.`;
  if (r.role === 'predictor') {
    const b = side => `<button class="btn ${r.guess === side ? 'primary' : ''}" type="button" data-guess="${side}">${esc(c.sc[side].label)}</button>`;
    extra = `Which track will the judge hit?<div class="ballot-btns">${b('a')}${b('b')}</div>${r.guess ? '<small>Guess locked in. You can change it.</small>' : ''}`;
  }
  if (r.role === 'waster') extra = 'Keep them talking! Every second is points.';
  if (r.role === 'saver') extra = 'Rush the judge! Every second left is points.';
  if (r.role === 'saboteur') extra = 'You want YOUR track hit. Act natural.';
  if (r.role === 'martyr') extra = 'Get yourself flattened.';
  return `<div class="secret-card mini"><div class="sc-kicker">Secret ${esc(r.title)}</div>${extra}</div>`;
}

function updateJudgeCtl() {
  const s = S;
  const btn = $('#leverBtn');
  if (!btn || !s || !s.cur) return;
  const lever = s.cur.lever;
  btn.className = `lever-btn ${lever}`;
  btn.querySelector('.lever-svg').setAttribute('class', `lever-svg ${lever}`);
  btn.querySelector('.lever-lbl').textContent = lever === 'a' ? 'PULL THE LEVER' : 'PUSH IT BACK';
  const rel = $('#releaseBtn');
  const wait = Math.ceil((s.cur.releaseAt - serverNow()) / 1000);
  rel.disabled = wait > 0;
  const label = wait > 0 ? `Listen for ${wait}s more...` : Date.now() - releaseArmed < 3000 ? 'Tap again to confirm!' : `Send the trolley ${glyph('trolley')}`;
  if (rel.dataset.h !== label) { rel.dataset.h = label; rel.innerHTML = label; }
}

function toggleLever() {
  if (!S || S.phase !== 'debate') return;
  const next = S.cur.lever === 'a' ? 'b' : 'a';
  myLever = next;
  S.cur.lever = next;
  if (!scene.sound) SFX.clunk();
  scene.setLever(next);
  vibrate(30);
  updateJudgeCtl();
  const alertB = $('#pMid b');
  if (alertB) alertB.textContent = S.cur.sc[next].label;
  act('lever', { side: next }).catch(e => { myLever = null; toast(e.message); });
}

function release() {
  if (!S || S.phase !== 'debate') return;
  if (serverNow() < S.cur.releaseAt) return toast('Let them argue a bit first!');
  if (Date.now() - releaseArmed > 3000) { releaseArmed = Date.now(); return updateJudgeCtl(); }
  releaseArmed = 0;
  actToast('release');
}

async function sendPlea(text) {
  text = String(text || '').trim();
  if (!text) return;
  try {
    await act('plea', { text });
    const inp = $('#sayIn');
    if (inp && inp.value.trim() === text) inp.value = '';
  } catch (e) { toast(e.message); }
}

function revealView(s, me, side, vip, entering) {
  const c = s.cur;
  setHTML($('#pTop'), `<h2>${esc(c.sc.title)}</h2>`);
  scene.build(s);
  ctl(`reveal:${s.round}:${vip}`, () => (vip ? skipHTML() : ''));
  const wait = s.phaseAt + 4200 - serverNow();
  if (wait > 0) {
    setHTML($('#pMid'), `<div class="result"><div class="big">Here it comes... ${glyph('trolley')}</div></div>`);
    if (entering) midTimer = setTimeout(() => { if (S && S.phase === 'reveal') onState(S); }, wait + 50);
    return;
  }
  const r = c.result;
  let mine = '';
  if (side === 'judge') mine = `<div class="result"><span class="stamp gold">+${r.pts} evil points</span><p>Your morality: ${r.moral}/100 · ${moralMood(r.moral)}</p></div>`;
  else if (side && r.killed.includes(me.id)) mine = `<div class="result dead"><span class="stamp red">Squished</span><p>You were ${esc(c.sc[side].label)}. Rest in pieces.</p></div>`;
  else if (side) mine = '<div class="result safe"><span class="stamp green">You live! +100</span></div>';
  const sr = s.secret && s.secret.last && s.secret.last.round === s.round ? s.secret.last : null;
  const secretLine = sr ? `<div class="secret-card mini"><div class="sc-kicker">Secret ${esc(s.secret.title)}</div>${sr.pts ? `<b>+${sr.pts} secret points!</b> ` : ''}${esc(sr.why)}</div>` : '';
  setHTML($('#pMid'), mine + secretLine + verdictHTML(s, me.id));
  const tag = `${s.round}`;
  if (resultShown !== tag && wait > -3000) {
    resultShown = tag;
    if (side && r.killed.includes(me.id)) { SFX.sad(); vibrate([90, 50, 300]); }
    else if (side === 'a' || side === 'b') SFX.yay();
  }
}

function scoresView(s, me, vip) {
  setHTML($('#pTop'), '');
  setHTML($('#pMid'), scoreboardHTML(s, me.id));
  ctl(`scores:${s.round}:${vip}`, () => (vip
    ? `<div class="stack"><button class="btn primary" id="skipBtn">${s.round >= s.totalRounds ? 'Final results' : 'Next round'} ${glyph('skip')}</button><button class="btn link" id="endBtn">End the game now</button></div>`
    : ''));
}

function finalView(s, me, vip, entering) {
  scene.clear();
  setHTML($('#pTop'), '');
  setHTML($('#pMid'), finalHTML(s, me.id));
  const vipP = byId(s, s.vip);
  ctl(`final:${vip}`, () => (vip
    ? '<div class="stack"><button class="btn primary big" id="againBtn">Play again</button></div>'
    : `<p class="muted center">Waiting for ${esc(vipP ? vipP.name : 'the host')} to start another game...</p>`));
  if (entering && s.final.ranking[0] === me.id) { SFX.fanfare(); vibrate([80, 60, 80, 60, 200]); }
}

// ------------------------------------------------------------------ the forfeit round
function proposeView(s, me, vip) {
  scene.clear();
  const done = s.ff.proposed.includes(me.id);
  const here = s.players.filter(p => p.on).length;
  setHTML($('#pTop'), `<div class="muted">${glyph('ballot')} The forfeit round</div><h2>What should the <span class="scrawl">loser</span> have to do?</h2>`);
  setHTML($('#pMid'), `<div class="alert ${done ? 'safe' : 'judge'}"><span class="t" data-t></span><span>${done
    ? `${glyph('check')} Yours is in! You can still change it.`
    : 'Suggest a forfeit for whoever comes last.'}</span></div><p class="muted center">${s.ff.proposed.length} of ${here} ideas in</p>`);
  $$('[data-t]').forEach(el => { el.textContent = secsLeft(s); });
  ctl(`propose:${s.game}:${vip}`, () => {
    const ideas = FORFEIT_IDEAS.slice().sort(() => Math.random() - 0.5).slice(0, 3);
    return `<form class="ff-form" id="ffForm" autocomplete="off">
        <textarea id="ffIn" maxlength="90" rows="3" placeholder="e.g. Perform an interpretive dance called 'The Lever'"></textarea>
        <button class="btn primary big">Submit forfeit</button>
      </form>
      <div class="muted center" style="margin-top:.6rem">Stuck? Steal one:</div>
      <div class="chips">${ideas.map(t => `<button class="qp idea" type="button">${esc(t)}</button>`).join('')}</div>
      ${vip ? skipHTML("Everyone's done, move on") : ''}`;
  });
}

async function sendForfeit(text) {
  text = String(text || '').trim();
  if (text.length < 3) return toast('Make it a proper forfeit!');
  try { await act('propose', { text }); toast('Forfeit submitted!'); } catch (e) { toast(e.message); }
}

function voteView(s, me, vip) {
  scene.clear();
  if (ballotOrder.game !== s.game) {
    // everyone sees the options in a different order, so nothing wins by being first
    ballotOrder = { game: s.game, ids: s.ff.options.map(o => o.id).sort(() => Math.random() - 0.5) };
    myRanking = [];
    lockedRanking = null;
  }
  const voted = s.ff.voted.includes(me.id);
  const here = s.players.filter(p => p.on).length;
  setHTML($('#pTop'), `<div class="muted">${glyph('ballot')} The forfeit round</div><h2>Rank the forfeits</h2>`);
  setHTML($('#pMid'), `<div class="alert ${voted ? 'safe' : 'judge'}"><span class="t" data-t></span><span>${voted
    ? `${glyph('check')} Vote locked in. You can change it until time's up.`
    : 'Tap them in order: favourite first. You don\'t have to rank them all.'}</span></div><p class="muted center">${s.ff.voted.length} of ${here} have voted</p>`);
  $$('[data-t]').forEach(el => { el.textContent = secsLeft(s); });
  ctl(`vote:${s.game}:${vip}`, () => `<div class="ballot" id="ballot"></div>
    <div class="stack"><button class="btn primary big" id="voteBtn">Lock in my vote</button><button class="btn link" id="clearRank">Start again</button>${vip ? skipHTML('Close the vote') : ''}</div>`);
  renderBallot();
}

function renderBallot(fresh) {
  const el = $('#ballot');
  if (!el || !S || !S.ff || !S.ff.options) return;
  const opts = Object.fromEntries(S.ff.options.map(o => [o.id, o]));
  const ids = ballotOrder.ids.filter(id => opts[id]);
  if (el.dataset.ids !== ids.join()) {
    el.dataset.ids = ids.join();
    el.innerHTML = ids.map(id => `<button class="bopt ${id === 'none' ? 'none' : ''}" data-id="${id}" type="button">
      <span class="rank-badge"></span><span class="btxt">${esc(opts[id].text)}</span></button>`).join('');
  }
  // update in place so only the badge you just added gets stamped
  $$('.bopt', el).forEach(b => {
    const r = myRanking.indexOf(b.dataset.id);
    b.classList.toggle('ranked', r >= 0);
    const badge = b.firstElementChild;
    badge.textContent = r >= 0 ? r + 1 : '';
    badge.classList.toggle('fresh', b.dataset.id === fresh);
  });
  const btn = $('#voteBtn');
  const same = lockedRanking && lockedRanking.join() === myRanking.join();
  btn.disabled = !myRanking.length || same;
  btn.textContent = !myRanking.length ? 'Tap your favourite first' : same ? 'Vote locked in' : lockedRanking ? 'Update my vote' : `Lock in my vote (${myRanking.length} ranked)`;
}

function toggleRank(id) {
  const i = myRanking.indexOf(id);
  if (i >= 0) myRanking.splice(i, 1);
  else myRanking.push(id);
  vibrate(15);
  renderBallot(i >= 0 ? null : id);
}

async function lockVote() {
  if (!myRanking.length) return;
  const ranking = myRanking.slice();
  try {
    await act('vote', { ranking });
    lockedRanking = ranking;
    toast('Vote locked in!');
    renderBallot();
  } catch (e) { toast(e.message); }
}

function forfeitView(s, me, vip) {
  scene.clear();
  setHTML($('#pTop'), '');
  setHTML($('#pMid'), forfeitResultHTML(s));
  ctl(`forfeit:${s.game}:${vip}`, () => (vip ? skipHTML('Start the game') : ''));
}

// countdowns + the judge's release button
setInterval(() => {
  if (!S || view !== 'game') return;
  const left = secsLeft(S);
  $$('[data-t]').forEach(el => { if (el.textContent !== String(left)) el.textContent = left; });
  if (S.phase === 'debate' && S.cur && S.cur.judge === ME.pid) updateJudgeCtl();
}, 250);

document.addEventListener('click', e => {
  if (view !== 'game' || !ME) return;
  const b = e.target.closest('button');
  if (!b) return;
  if (b.dataset.set) actToast('settings', { [b.dataset.set]: JSON.parse(b.dataset.val) });
  else if (b.classList.contains('bopt')) toggleRank(b.dataset.id);
  else if (b.id === 'voteBtn') lockVote();
  else if (b.id === 'clearRank') { myRanking = []; renderBallot(); }
  else if (b.classList.contains('idea')) { const t = $('#ffIn'); if (t) { t.value = b.textContent; t.focus(); } }
  else if (b.dataset.kick) actToast('kick', { id: b.dataset.kick });
  else if (b.classList.contains('qp')) sendPlea(b.textContent);
  else if (b.dataset.guess) { if (S && S.secret) S.secret.guess = b.dataset.guess; if (S) onState(S); actToast('guess', { side: b.dataset.guess }); }
  else if (b.id === 'startBtn') { SFX.unlock(); actToast('start'); }
  else if (b.id === 'addBot') actToast('addbot');
  else if (b.id === 'redraw') showDraw();
  else if (b.id === 'skipBtn') actToast('next');
  else if (b.id === 'endBtn') { if (confirm('End the game now and show the final scores?')) actToast('end'); }
  else if (b.id === 'againBtn') actToast('again');
  else if (b.id === 'leverBtn') toggleLever();
  else if (b.id === 'releaseBtn') release();
});
document.addEventListener('submit', e => {
  if (e.target.id === 'ffForm') { e.preventDefault(); return sendForfeit($('#ffIn').value); }
  if (e.target.id !== 'sayForm') return;
  e.preventDefault();
  sendPlea($('#sayIn').value);
});

boot();
