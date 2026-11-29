'use strict';
// The big screen: shows the lobby + QR code, the trolley scene, pleas, verdicts and scores.

const HOSTKEY = 'not-on-track-host';
let H = null; // { code, hostToken }
let S = null;
let joinURL = '';
let phaseKey = '';
let cancelRoulette = () => {};
let verdictTimer = 0;
let lastTick = -1;
let lastLobbyHTML = '';
let lastPlayerCount = 0;
const seenPleas = new Set();
const scene = new Scene($('#hScene'), { sound: true });
const prettyURL = u => u.replace(/^https?:\/\//, '');
const show = sel => $(sel).classList.remove('hidden');
const hide = sel => $(sel).classList.add('hidden');
const setHTML = (el, html) => { if (el.dataset.h !== html) { el.dataset.h = html; el.innerHTML = html; } };
const act = (type, extra = {}) => api('/api/act', { code: H.code, host: H.hostToken, type, ...extra }).catch(e => toast(e.message));

const FORFEIT_PHASES = ['propose', 'vote', 'forfeit'];

function boot() {
  if (window.speechSynthesis) speechSynthesis.getVoices();
  $('#skipBtn').innerHTML = glyph('skip');
  $('#endBtn').innerHTML = glyph('stop');
  $('#voiceBtn').innerHTML = glyph('voice');
  $('#muteBtn').innerHTML = glyph('sound');
  let saved = null;
  try { saved = JSON.parse(sessionStorage.getItem(HOSTKEY) || 'null'); } catch { saved = null; }
  $('#splashBtns').innerHTML = `<button class="btn primary big" id="newGame">Host a new game</button>${saved ? `<button class="btn big" id="resume">Back to game ${esc(saved.code)}</button>` : ''}`;
  $('#newGame').onclick = async () => {
    SFX.unlock();
    try {
      H = await api('/api/create');
      sessionStorage.setItem(HOSTKEY, JSON.stringify(H));
      start();
    } catch (e) { $('#splashNote').textContent = e.message; }
  };
  if (saved) $('#resume').onclick = () => { SFX.unlock(); H = saved; start(); };
}

async function start() {
  joinURL = await joinBase();
  hide('#splash');
  show('#hbar');
  connect({ code: H.code, host: H.hostToken }, onState, () => {
    sessionStorage.removeItem(HOSTKEY);
    location.reload();
  });
}

function onState(s) {
  S = s;
  const key = `${s.game}:${s.phase}:${s.round}`;
  const entering = key !== phaseKey;
  phaseKey = key;
  $('#hRound').textContent = s.phase === 'lobby' ? '' : s.phase === 'final' ? 'Game over!' : FORFEIT_PHASES.includes(s.phase) ? 'The forfeit round' : `Round ${s.round} of ${s.totalRounds}`;
  setHTML($('#hJoin'), `Join at <b>${esc(prettyURL(joinURL))}</b> &nbsp;code <span class="code">${s.code}</span>`);
  $('#skipBtn').classList.toggle('hidden', ![...FORFEIT_PHASES, 'judge', 'scenario', 'reveal', 'scores'].includes(s.phase));
  $('#endBtn').classList.toggle('hidden', ['lobby', 'final'].includes(s.phase));
  if (entering) { cancelRoulette(); clearTimeout(verdictTimer); }
  if (s.phase === 'lobby') return renderLobby(s);
  hide('#hLobby');
  lastLobbyHTML = '';
  if (s.phase === 'final') return renderFinal(s, entering);
  if (FORFEIT_PHASES.includes(s.phase)) return renderForfeit(s, entering);
  renderRound(s, entering);
}

function renderForfeit(s, entering) {
  hide('#hStage');
  scene.clear();
  if (s.phase === 'propose') {
    setOverlay(forfeitProposeHTML(s));
    if (entering) Narrator.say('Before we start. Everyone: suggest a forfeit for whoever comes last.');
  } else if (s.phase === 'vote') {
    setOverlay(forfeitBallotHTML(s));
    if (entering) Narrator.say('Now rank the forfeits on your phones. Favourite first.');
  } else {
    setOverlay(forfeitResultHTML(s));
    if (entering) {
      const f = s.ff.result;
      SFX.drum();
      verdictTimer = setTimeout(() => {
        SFX.gavel();
        Narrator.say(f.text ? `The loser will have to: ${f.text}` : 'No forfeit! Mercy wins.');
      }, (f.eliminated.length * 0.6 + 0.6) * 1000);
    }
  }
}

// only touch the overlay when its content actually changes, so animations don't restart
function setOverlay(html) {
  const o = $('#hOverlay');
  if (o.className !== 'overlay') o.className = 'overlay';
  if (o.dataset.h === html) return;
  o.dataset.h = html;
  o.innerHTML = `<div class="overlay-inner">${html}</div>`;
  $$('[data-t]', o).forEach(el => { el.textContent = secsLeft(S); });
}

function renderLobby(s) {
  show('#hLobby');
  hide('#hStage');
  hideOverlay();
  scene.clear();
  const live = s.players.filter(p => p.on).length;
  const need = Math.max(0, s.minPlayers - live);
  if (s.players.length > lastPlayerCount) SFX.pop();
  lastPlayerCount = s.players.length;
  const html = `
    <div class="lobby-left">
      <div class="biglogo boil">Not <span class="t">on</span> Track</div>
      <p class="tagline">One judge. Two tracks. Somebody's getting flattened.</p>
      ${HOW_TO}
      <div class="lobby-ctl">${settingsHTML(s)}
        <div class="start-wrap"><button class="btn primary big" id="startBtn" ${need ? 'disabled' : ''}>${need ? `Need ${plural(need, 'more player')}` : `Start! (${live} players)`}</button>
        <button class="btn link" id="addBot">+ add a bot</button></div>
      </div>
    </div>
    <div class="lobby-right">
      <div class="joinbox">${QR.svg(`${joinURL}/?r=${s.code}`)}
        <div class="scanme">${glyph('arrow')}<span>scan me!</span></div>
      <div><p>Scan this, or on your phone go to</p><div class="url">${esc(prettyURL(joinURL))}</div><p>and type the code</p><div class="code-big">${s.code}</div></div>
      </div>
      <div class="lobby-players">${s.players.length ? s.players.map(p => playerTileHTML(s, p, true)).join('') : '<div class="waiting">Waiting for players to join...</div>'}</div>
    </div>`;
  if (html === lastLobbyHTML) return;
  lastLobbyHTML = html;
  $('#hLobby').innerHTML = html;
}

function renderRound(s, entering) {
  show('#hStage');
  scene.build(s);
  const c = s.cur;
  setHTML($('#hTitle'), `<h2>${esc(c.sc.title)}</h2><p>${esc(c.sc.intro)}</p>`);
  updateStatus(s);
  const fresh = renderFeed($('#hFeed'), s, 14, seenPleas);
  if (fresh && s.phase === 'debate') SFX.pop();
  if (!entering) return;
  switch (s.phase) {
    case 'judge':
      showOverlay('');
      cancelRoulette = runRoulette($('#hOverlay .overlay-inner'), s, { size: 230, sound: !SFX.muted, onLand: j => j && Narrator.say(`The judge is ${j.name}!`) });
      break;
    case 'scenario':
      showOverlay(scenarioCardHTML(s));
      Narrator.say(`${c.sc.title}. ${c.sc.intro}`);
      break;
    case 'debate':
      hideOverlay();
      lastTick = -1;
      break;
    case 'reveal':
      hideOverlay();
      verdictTimer = setTimeout(() => {
        showOverlay(verdictHTML(s), c.result.hit === 'a' ? 'bottom' : 'top');
        Narrator.say(c.result.verdict);
      }, Math.max(0, s.phaseAt + 4300 - serverNow()));
      break;
    case 'scores':
      showOverlay(scoreboardHTML(s));
      break;
  }
}

function updateStatus(s) {
  const c = s.cur;
  const tgt = c.result ? c.result.hit : c.lever;
  const el = $('#hStatus');
  let html = '';
  if (s.phase === 'reveal' || s.phase === 'scores') html = `The trolley hit<b>${esc(c.sc[tgt].label)}</b>`;
  else html = `Trolley heading for<b>${esc(c.sc[tgt].label)}</b>${c.flips ? `<small>Lever flipped ${plural(c.flips, 'time')}</small>` : '<small>The judge hasn\'t touched the lever</small>'}`;
  el.className = `status ${tgt}`;
  setHTML(el, html);
}

function renderFinal(s, entering) {
  hide('#hStage');
  scene.clear();
  if (!entering) return;
  showOverlay(`${finalHTML(s)}<div class="final-actions"><button class="btn primary big" id="againBtn">Play again</button></div>`);
  SFX.fanfare();
  const w = byId(s, s.final.ranking[0]);
  const ff = s.final.forfeit;
  const loser = ff && ff.text && byId(s, ff.loser);
  if (w) Narrator.say(`Game over! ${w.name} wins, with the dirtiest conscience in the room.${loser ? ` And ${loser.name} came last, so ${loser.name} has to: ${ff.text}` : ''}`);
}

function showOverlay(html, edge = '') {
  const o = $('#hOverlay');
  o.className = `overlay ${edge ? `edge ${edge}` : ''}`;
  o.dataset.h = '';
  o.innerHTML = `<div class="overlay-inner">${html}</div>`;
}
function hideOverlay() {
  const o = $('#hOverlay');
  o.className = 'overlay hidden';
  o.innerHTML = '';
  o.dataset.h = '';
}

// countdowns
setInterval(() => {
  if (!S) return;
  const el = $('#hTimer');
  if (S.phase === 'debate') {
    const left = secsLeft(S);
    setHTML(el, `${left}<small>seconds to decide</small>`);
    el.classList.toggle('urgent', left <= 10);
    if (left <= 10 && left > 0 && left !== lastTick) { lastTick = left; SFX.tick(); }
  } else {
    el.classList.remove('urgent');
    setHTML(el, S.phase === 'reveal' ? `${glyph('trolley')}<small>here it comes!</small>` : S.endsAt ? `${secsLeft(S)}<small>get ready</small>` : '');
  }
  $$('#hOverlay [data-t]').forEach(t => { const v = String(secsLeft(S)); if (t.textContent !== v) t.textContent = v; });
}, 200);

// buttons
document.addEventListener('click', e => {
  const t = e.target.closest('button');
  if (!t || !H) return;
  if (t.dataset.set) act('settings', { [t.dataset.set]: JSON.parse(t.dataset.val) });
  else if (t.dataset.kick) act('kick', { id: t.dataset.kick });
  else if (t.id === 'addBot') act('addbot');
  else if (t.id === 'startBtn') { SFX.unlock(); act('start'); }
  else if (t.id === 'skipBtn') act('next');
  else if (t.id === 'endBtn') { if (confirm('End the game now and show the final scores?')) act('end'); }
  else if (t.id === 'againBtn') act('again');
  else if (t.id === 'muteBtn') { SFX.muted = !SFX.muted; t.innerHTML = glyph(SFX.muted ? 'mute' : 'sound'); t.classList.toggle('off', SFX.muted); }
  else if (t.id === 'voiceBtn') { Narrator.on = !Narrator.on; if (!Narrator.on) Narrator.stop(); t.classList.toggle('off', !Narrator.on); }
});

boot();
