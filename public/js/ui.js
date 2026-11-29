'use strict';
// UI blocks shared by the big screen and the phones.

const TRACK_TAG = { a: 'Track A · if you do nothing', b: 'Track B · if you pull the lever' };
const AWARD_ICON = { skull: 'skull', shield: 'shield', halo: 'halo', horns: 'horns', mouth: 'megaphone', lever: 'lever' };
const inRound = s => s.cur ? [s.cur.judge, ...s.cur.teams.a, ...s.cur.teams.b] : [];
const people = (s, ids) => ids.map(id => byId(s, id)).filter(Boolean);
const moralMood = m => (m >= 80 ? 'Saintly' : m >= 60 ? 'Pretty decent' : m >= 45 ? 'Debatable' : m >= 25 ? 'Questionable' : 'Monstrous');

// "Who's the judge?" slot machine. Returns a cancel function.
function runRoulette(el, s, { size = 150, sound = false, onLand } = {}) {
  const pool = people(s, inRound(s));
  const judge = byId(s, s.cur.judge);
  const SPIN = 1800;
  el.innerHTML = `<div class="roulette">
    <div class="r-kicker">Round ${s.round} of ${s.totalRounds}</div>
    <div class="r-q">And the judge is...</div>
    <div class="r-slot" style="--sz:${size}px"></div>
    <div class="r-name">&nbsp;</div></div>`;
  const slot = $('.r-slot', el);
  const name = $('.r-name', el);
  let timer = 0;
  const land = () => {
    slot.innerHTML = headHTML(s, judge, size) + '<span class="r-wig"></span>';
    slot.classList.add('landed');
    name.innerHTML = `${esc(judge ? judge.name : '?')}! ${glyph('gavel')}`;
    name.classList.add('landed');
    if (sound) SFX.gavel();
    if (onLand) onLand(judge);
  };
  let t = serverNow() - s.phaseAt;
  if (t >= SPIN || pool.length < 2) { land(); return () => {}; }
  let i = Math.floor(Math.random() * pool.length);
  const tick = () => {
    const p = pool[i++ % pool.length];
    slot.innerHTML = headHTML(s, p, size);
    name.textContent = p.name;
    if (sound) SFX.drum();
    const delay = 70 + 360 * Math.pow(t / SPIN, 2.2);
    t += delay;
    timer = t < SPIN ? setTimeout(tick, delay) : setTimeout(land, delay);
  };
  tick();
  return () => clearTimeout(timer);
}

function sideCardHTML(s, k, meId) {
  const def = s.cur.sc[k];
  const team = people(s, s.cur.teams[k]);
  return `<div class="side side-${k}">
    <div class="side-tag">${TRACK_TAG[k]}</div>
    <div class="side-art">${iconImg(def.icon, 58)}${def.n > 1 ? `<span class="times">×${def.n}</span>` : ''}</div>
    <div class="side-label">${esc(def.label)}</div>
    <div class="side-team">${team.map(p => `<span class="chip ${p.id === meId ? 'me' : ''}">${headHTML(s, p, 30)}${esc(p.name)}</span>`).join('')}</div>
  </div>`;
}

function scenarioCardHTML(s, meId) {
  const c = s.cur;
  const judge = byId(s, c.judge);
  return `<div class="sc-card">
    <div class="sc-round">Round ${s.round} of ${s.totalRounds} · Judge ${esc(judge ? judge.name : '')}</div>
    ${s.settings.roles ? `<div class="agents-line">${agentsText(c.agents)}</div>` : ''}
    <h1 class="sc-title wiggle">${esc(c.sc.title)}</h1>
    <p class="sc-intro">${esc(c.sc.intro)}</p>
    <div class="sides">${sideCardHTML(s, 'a', meId)}<div class="vs">VS</div>${sideCardHTML(s, 'b', meId)}</div>
  </div>`;
}

function verdictHTML(s, meId) {
  const c = s.cur;
  const r = c.result;
  const judge = byId(s, c.judge);
  const killed = people(s, r.killed);
  const saved = people(s, r.saved);
  const action = r.timedOut && !r.pulled ? 'ran out of time and did nothing' : r.pulled ? 'pulled the lever' : 'did nothing';
  const pill = (p, cls, txt) => `<span class="pill ${cls} ${p.id === meId ? 'me' : ''}">${headHTML(s, p, 26)}${esc(p.name)} <b>${txt}</b></span>`;
  return `<div class="verdict">
    <div class="v-head">${BOARD}<div>
      <div class="v-kicker">The Ethics Board has ruled</div>
      <div class="v-what">${esc(judge ? judge.name : 'The judge')} ${action}, and the trolley flattened <b class="hit-${r.hit}">${esc(c.sc[r.hit].label)}</b>.</div>
    </div></div>
    <p class="v-text">“${esc(r.verdict)}”</p>
    <div class="meter" style="--m:${r.moral}"><div class="meter-fill"></div><div class="meter-n">Morality ${r.moral}/100 · ${r.crowd ? `${r.moral}% of neal.fun agreed` : moralMood(r.moral)}</div></div>
    <div class="v-evil">${r.moral <= 30 ? 'Deliciously evil.' : r.moral >= 70 ? 'Disgustingly decent.' : 'Meh. Could have been eviller.'} ${esc(judge ? judge.name : 'The judge')} scores ${100 - r.moral} evil × 3.</div>
    ${roundRolesHTML(s, meId)}
    ${statsHTML(s, meId)}
    <div class="v-scores">
      ${judge ? pill(judge, 'judge', `+${r.pts} evil`) : ''}
      ${saved.map(p => pill(p, 'safe', '+100')).join('')}
      ${killed.map(p => pill(p, 'dead', glyph('skull'))).join('')}
    </div>
  </div>`;
}

// "How does that compare?": the real-world split (neal.fun) and this server's own judges.
const bigNum = n => (n >= 1e6 ? `${(n / 1e6).toFixed(1).replace(/\.0$/, '')} million` : n.toLocaleString('en-GB'));
const pctOf = (n, total) => (total ? Math.round((100 * n) / total) : 0);
function statsHTML(s, meId) {
  const c = s.cur;
  const r = c.result;
  const st = r.stats;
  if (!st) return '';
  const isJudge = meId && meId === c.judge;
  const choice = r.pulled ? 'pull' : 'nothing';
  const did = r.pulled ? 'pulled the lever' : 'did nothing';
  const rows = [];
  const w = st.world;
  if (w && w.pull + w.nothing > 0) {
    const total = w.pull + w.nothing;
    const same = pctOf(w[choice], total);
    const pullPct = pctOf(w.pull, total);
    const who = isJudge ? `You're with <b>${same}%</b>` : `The judge sided with <b>${same}%</b>`;
    const q = w.close ? 'on neal.fun' : `on a similar neal.fun question (“${esc(w.title)}”)`;
    rows.push(`<div class="w-row">
      <div class="w-text">${who} of ${bigNum(total)} people ${q}, who also ${did}.${same < 30 ? ' A rare call!' : ''}</div>
      <div class="w-bar ${choice}" style="--p:${pullPct}">
        <span class="w-pull">${glyph('lever')} Pull ${pullPct}%</span><span class="w-nothing">Nothing ${100 - pullPct}%</span>
      </div>
    </div>`);
  }
  const l = st.local;
  const lt = l.pull + l.nothing;
  if (lt > 0) {
    rows.push(`<div class="w-local">${lt === 1 ? 'First time a judge here has faced this one.' : `Judges here: <b>${l.pull} of ${lt}</b> pulled the lever, ${l.nothing} did nothing.`}</div>`);
  }
  return rows.length ? `<div class="world"><div class="w-kicker">How does that compare?</div>${rows.join('')}</div>` : '';
}

const agentsText = n => (n ? `${n} secret agent${n === 1 ? ' is' : 's are'} hiding on the tracks this round` : 'No secret agents this round... apparently');

// Secret agents are only unmasked if the trolley flattens them
function roundRolesHTML(s, meId) {
  const r = s.cur.result;
  if (!r.roles) return '';
  const hidden = r.hidden ? `<div>${r.hidden} secret agent${r.hidden === 1 ? '' : 's'} survived. Identity still secret.</div>` : '';
  if (!r.roles.length) return s.cur.agents ? `<div class="roles-round"><b>Secret agents:</b> nobody was unmasked.${hidden}</div>` : '';
  return `<div class="roles-round"><b>Secret agent flattened and unmasked!</b>${hidden}${r.roles.map(x => {
    const p = byId(s, x.pid);
    return p ? `<div class="${p.id === meId ? 'me' : ''}">${headHTML(s, p, 24)} ${esc(p.name)} was the <b>${esc(x.title)}</b>: ${x.pts ? `<b>+${x.pts}</b>` : 'no bonus'}. <small>${esc(x.why)}</small></div>` : '';
  }).join('')}</div>`;
}

function roundDelta(s, p) {
  const r = s.cur && s.cur.result;
  if (!r) return '';
  const sr = (r.roles || []).find(x => x.pid === p.id);
  const bonus = sr && sr.pts ? ` <span class="d secret">+${sr.pts} ${esc(sr.title)}</span>` : '';
  if (s.cur.judge === p.id) return `<span class="d judge">+${r.pts} ${glyph('gavel')}</span>`;
  if (r.killed.includes(p.id)) return `<span class="d dead">squished ${glyph('skull')}${bonus}</span>`;
  if (r.saved.includes(p.id)) return `<span class="d safe">+100${bonus}</span>`;
  return bonus;
}

function rankedPlayers(s) {
  return s.players.slice().sort((a, b) => b.score - a.score || a.deaths - b.deaths || a.name.localeCompare(b.name));
}

function scoreboardHTML(s, meId) {
  const rows = rankedPlayers(s);
  return `<div class="scoreboard">
    <h2>Scores after round ${s.round} of ${s.totalRounds}</h2>
    <div class="sb-head"><span></span><span></span><span></span><span></span><span class="st-d" title="Times flattened">${glyph('skull')}</span><span class="st-m" title="Average evil as judge (100 minus morality)">${glyph('horns')}</span><span>Points</span></div>
    <ol>${rows.map((p, i) => `<li class="${p.id === meId ? 'me' : ''}">
      <span class="rank">${i + 1}</span>${headHTML(s, p, 40)}
      <span class="nm">${esc(p.name)}</span>${roundDelta(s, p) || '<span></span>'}
      <span class="stat st-d">${p.deaths}</span><span class="stat st-m">${p.moral == null ? '–' : 100 - p.moral}</span>
      <span class="pts">${p.score}</span></li>`).join('')}</ol>
  </div>`;
}

function finalHTML(s, meId) {
  const f = s.final;
  const ranked = f.ranking.map(id => byId(s, id)).filter(Boolean);
  const place = (p, n) => p ? `<div class="pod pod-${n}">
      <div class="pod-who">${n === 1 ? glyph('crown', 'crown') : ''}${headHTML(s, p, n === 1 ? 96 : 72)}<div class="pod-name">${esc(p.name)}</div><div class="pod-pts">${p.score} pts</div></div>
      <div class="pod-block">${n}</div></div>` : '<div class="pod empty"></div>';
  return `<div class="final">
    <h1 class="wiggle">${ranked[0] ? `${esc(ranked[0].name)} wins!` : 'Game over!'}</h1>
    <p class="final-sub">Fewest deaths + the most monstrous judging = the dirtiest conscience in the room.</p>
    <div class="podium">${place(ranked[1], 2)}${place(ranked[0], 1)}${place(ranked[2], 3)}</div>
    ${finalForfeitHTML(s, meId)}
    ${finalRolesHTML(s, meId)}
    <div class="awards">${f.awards.map(a => {
      const p = byId(s, a.pid);
      return p ? `<div class="award"><span class="aw-ico">${glyph(AWARD_ICON[a.icon] || 'crown')}</span><div><b>${esc(a.title)}</b><div>${headHTML(s, p, 26)} ${esc(p.name)} · <small>${esc(a.text)}</small></div></div></div>` : '';
    }).join('')}</div>
    ${ranked.length > 3 ? `<ol class="final-list" start="4">${ranked.slice(3).map(p => `<li class="${p.id === meId ? 'me' : ''}">${headHTML(s, p, 30)} ${esc(p.name)} <span>${p.score} pts · ${glyph('skull')} ${p.deaths}</span></li>`).join('')}</ol>` : ''}
  </div>`;
}

// The secret roles reveal on the final screen
function finalRolesHTML(s, meId) {
  const f = s.final;
  if (!f.rolesOn) return '';
  if (!f.roles || !f.roles.length) return '<div class="roles-reveal"><h3>Secret roles</h3><p class="muted">Nobody had a secret role this game. Or did they? (They didn&#39;t.)</p></div>';
  return `<div class="roles-reveal"><h3>Secret roles revealed!</h3><div class="awards">${f.roles.map(r => {
    const p = byId(s, r.pid);
    return p ? `<div class="award secret ${p.id === meId ? 'me' : ''}"><span class="aw-ico">?</span><div><b>${esc(p.name)} was the ${esc(r.title)}</b><div><small>${esc(r.text)}</small></div><div>${headHTML(s, p, 26)} <b>+${r.pts} secret points</b> in total</div></div></div>` : '';
  }).join('')}</div></div>`;
}

// The private role card on your own phone
function secretCardHTML(s) {
  const r = s.secret;
  if (!r) return '';
  return `<div class="secret-card"><div class="sc-kicker">Top secret · only you can see this</div><b>You are the ${esc(r.title)}</b><p>${esc(r.text)}</p><div class="muted">Secret points so far: ${r.pts}</div></div>`;
}

function pleaHTML(s, pl, fresh) {
  const p = byId(s, pl.pid);
  return `<div class="plea plea-${pl.side} ${fresh ? 'fresh' : ''}">${headHTML(s, p, 38)}<div class="bubble"><b>${esc(p ? p.name : '?')}${pl.side === 'judge' ? ` ${glyph('gavel')}` : ''}</b> ${esc(pl.text)}</div></div>`;
}

// Keeps a plea feed up to date; returns how many pleas were new.
function renderFeed(el, s, max, seen) {
  const list = (s.cur ? s.cur.pleas : []).slice(-max).reverse();
  const sig = list.map(p => p.id).join(',');
  if (el.dataset.sig === sig) return 0;
  el.dataset.sig = sig;
  let fresh = 0;
  el.innerHTML = list.length
    ? list.map(pl => { const isNew = !seen.has(pl.id); if (isNew) { seen.add(pl.id); fresh++; } return pleaHTML(s, pl, isNew); }).join('')
    : '<div class="feed-empty">No pleas yet. Somebody start begging!</div>';
  return fresh;
}

function playerTileHTML(s, p, canKick) {
  return `<div class="ptile ${p.on ? '' : 'off'}">
    ${headHTML(s, p, 58)}
    <svg class="pbody" viewBox="-20 0 40 44" aria-hidden="true"><path d="M0 0V22M0 8L-13 18M0 8L13 18M0 22L-10 42M0 22L10 42" fill="none" stroke="#1a1a1a" stroke-width="3.5" stroke-linecap="round"/></svg>
    <div class="pname">${p.id === s.vip ? glyph('crown') : ''}${esc(p.name)}${p.bot ? glyph('bot') : ''}</div>
    ${canKick && p.id !== s.vip ? `<button class="kick" data-kick="${p.id}" title="Remove ${esc(p.name)}">${glyph('cross')}</button>` : ''}
  </div>`;
}

function settingsHTML(s) {
  const chip = (k, v, label) => `<button class="opt ${s.settings[k] === v ? 'on' : ''}" data-set="${k}" data-val="${v}">${label}</button>`;
  const n = Math.max(s.minPlayers, s.players.filter(p => p.on).length);
  return `<div class="settings">
    <div class="set-row"><span>Debate time</span>${[30, 45, 60, 90, 120].map(v => chip('debate', v, `${v}s`)).join('')}</div>
    <div class="set-row"><span>Everyone judges</span>${[1, 2, 3].map(v => chip('turns', v, `${v}×`)).join('')}<small>≈ ${n * s.settings.turns} rounds</small></div>
    <div class="set-row"><span>Forfeit for the loser</span>${chip('forfeit', true, 'Yes')}${chip('forfeit', false, 'No')}<small>${s.settings.forfeit ? 'everyone suggests + votes first' : ''}</small></div>
    <div class="set-row"><span>Secret roles</span>${chip('roles', true, 'Yes')}${chip('roles', false, 'No')}<small>${s.settings.roles ? '0 to 2 players each round' : ''}</small></div>
  </div>`;
}

const HOW_TO = `<ol class="howto">
  <li><b>Everyone joins</b> on their phone and draws their face.</li>
  <li>Each round <b>one player is the judge</b>. Everyone else is tied to one of two tracks.</li>
  <li>A trolley is heading for track A. <b>Beg, bribe and argue</b> while the judge decides whether to pull the lever.</li>
  <li><b>Survive</b> for points. As judge, score points for <b>picking the LEAST moral option</b>. The Ethics Board decides what's moral, so be a monster.</li>
  <li>Optional: before it starts, everyone suggests a <b>forfeit for the loser</b> and ranks them.</li>
</ol>`;

// ------------------------------------------------------------------ the forfeit round

const doneChipsHTML = (s, done) => `<div class="done-chips">${s.players.map(p => {
  const ok = done.includes(p.id);
  return `<span class="dchip ${ok ? 'done' : ''} ${p.on ? '' : 'off'}">${headHTML(s, p, 34)}<span>${esc(p.name)}</span>${ok ? glyph('check', 'tick') : ''}</span>`;
}).join('')}</div>`;

function forfeitProposeHTML(s) {
  return `<div class="ff-card taped">
    <div class="ff-kicker">${glyph('ballot')} Before we start: the forfeit round</div>
    <h1>What should the <span class="scrawl">loser</span> have to do?</h1>
    <p class="ff-sub">Everyone, type a forfeit on your phone. Then you'll all rank them, and <b>No forfeit</b> will be on the ballot too.</p>
    <div class="ff-timer"><span data-t></span><small>seconds left</small></div>
    ${doneChipsHTML(s, s.ff.proposed)}
  </div>`;
}

function forfeitBallotHTML(s) {
  return `<div class="ff-card taped">
    <div class="ff-kicker">${glyph('ballot')} The forfeit round</div>
    <h1>Rank the forfeits!</h1>
    <p class="ff-sub">On your phone, tap them in order, favourite first. The least popular gets knocked out and its votes move on, until one has a majority.</p>
    <ol class="ff-options">${s.ff.options.map((o, i) => `<li class="${o.id === 'none' ? 'none' : ''}"><span class="ff-letter">${String.fromCharCode(65 + i)}</span><span>${esc(o.text)}</span></li>`).join('')}</ol>
    <div class="ff-timer"><span data-t></span><small>seconds left</small></div>
    ${doneChipsHTML(s, s.ff.voted)}
  </div>`;
}

function forfeitResultHTML(s) {
  const f = s.ff.result;
  const opts = s.ff.options || [];
  const textOf = id => { const o = opts.find(x => x.id === id); return o ? o.text : '?'; };
  const by = f.by && byId(s, f.by);
  const n = f.eliminated.length;
  const total = Object.values(f.final || {}).reduce((a, b) => a + b, 0);
  const won = f.final && f.final[f.id];
  return `<div class="ff-card ff-result">
    <div class="ff-kicker">${glyph('ballot')} The votes are in ${f.voters ? `(${plural(f.voters, 'ballot')})` : ''}</div>
    ${n ? `<div class="ff-knocked"><span class="muted">Knocked out:</span> ${f.eliminated.map((id, i) => `<span class="ko" style="--i:${i}">${esc(textOf(id))}</span>`).join('')}</div>` : ''}
    <div class="ff-win taped" style="--d:${(n * 0.6 + 0.3).toFixed(1)}s">
      ${f.text
        ? `<div class="ff-label">The loser will have to...</div><div class="ff-text">${esc(f.text)}</div>
           <div class="ff-by">${by ? `suggested by ${headHTML(s, by, 26)} ${esc(by.name)}` : ''}${won ? ` · ${won} of ${plural(total, 'vote')} in the final count` : ''}</div>`
        : `<div class="ff-label">The people have spoken:</div><div class="ff-text">No forfeit!</div><div class="ff-by">${f.voters ? 'Mercy wins. How boring.' : 'Nobody voted, so nobody suffers.'}</div>`}
    </div>
  </div>`;
}

function finalForfeitHTML(s, meId) {
  const ff = s.final.forfeit;
  if (!ff || ff.empty) return '';
  if (ff.none) return '<div class="ff-final none">No forfeit tonight. You all voted for mercy.</div>';
  const loser = byId(s, ff.loser);
  const who = !loser ? 'The loser has' : loser.id === meId ? 'You came last, so you have' : `${esc(loser.name)} came last, so they have`;
  return `<div class="ff-final taped">
    <span class="stamp red">Forfeit</span>
    ${loser ? headHTML(s, loser, 64) : ''}
    <div><div class="ff-label">${who} to...</div><div class="ff-text">${esc(ff.text)}</div></div>
  </div>`;
}
