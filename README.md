# Not on Track

A trolley-problem party game in a scribbly doodle style. Everyone plays on their phone; a laptop or TV can be the big screen.

## Run it

You need [Node.js](https://nodejs.org) 18 or newer. No `npm install` needed.

```bash
node server.js
```

The terminal prints two addresses:

- **Big screen:** open `http://localhost:3000/host` on the laptop/TV everyone can see.
- **Phones:** everyone on the **same Wi-Fi** scans the QR code on the big screen (or types the address and the 4-letter room code).

If port 3000 is busy it picks the next free one. To choose a port yourself: `PORT=4000 node server.js`.
On a Mac, allow incoming connections if the firewall asks, or phones won't be able to connect.

No big screen? Tap **Start a new game on this phone** and everyone plays from their phones.

## How to play

1. Everyone joins and draws their face.
2. Each round one player is randomly picked as **the judge** (everyone gets a turn before anyone judges twice). Everyone else is randomly tied to **Track A** or **Track B**.
3. The trolley is heading for Track A. Pulling the lever sends it to Track B instead.
4. During the debate everyone begs, bribes and argues from their phones. The judge can flip the lever back and forth as often as they like, and sends the trolley once they've listened for at least 10 seconds. If time runs out, the trolley goes wherever the lever is pointing.
5. **The Ethics Board** then rules on how moral the judge's choice was. The less moral, the more the judge scores.

**Scoring:** surviving a round = 100 points; getting flattened = 0 (and a death on your record). As judge you score for being **amoral**: (100 minus the Ethics Board's morality score) × 3, up to 300. The winner has the fewest deaths and the most monstrous judging, i.e. the most points. So players on the tracks try to convince the judge that sparing *them* is the evil option.

**The forfeit round** (on by default, toggle it in the lobby): before round 1, everyone types a forfeit for whoever comes last. Then everyone ranks them on their phone, favourite first, with **No forfeit** on the ballot too. It's counted as an instant runoff: the least popular option is knocked out and its votes move to each voter's next choice, until one option has a majority. The winning forfeit is shown on the final screen next to the loser.

The first player to join (marked with a crown) or the big screen controls the settings, skipping and restarting. **+ add a bot** fills the room with chatty robots so you can try it alone.

## Make your own scenarios

They're all in [`scenarios.js`](scenarios.js). Copy an entry and change it:

```js
s('my-id', 'Title',
  'The trolley is heading for ... Pull the lever and it hits ... instead.',
  t('Label for track A', 'icon', howManyToDraw), t('Label for track B', 'icon'),
  60, // morality (0-100) of hitting track A; hitting B scores 100 minus this
  'What the Ethics Board says if A gets hit',
  'What it says if B gets hit'),
```

You can see every available doodle icon at `/gallery.html`.

## How does that compare?

After every round the verdict card shows how the judge's call stacks up:

- **The real world.** For scenarios that match a question on [neal.fun's Absurd Trolley Problems](https://neal.fun/absurd-trolley-problems/), it shows that question's vote split and what share of people made the same call as the judge, e.g. "You're with 28% of 22.1 million people on neal.fun, who also did nothing. A rare call!". The numbers are a snapshot in `world-votes.json`, and the links between our scenarios and their questions are in `world-stats.js` (`MATCHES`). Where our version only resembles theirs, it says "a similar neal.fun question".
- **This server's judges.** Every round judged by a real player (not a bot) is counted in `data/votes.json` (git-ignored), so it can say "Judges here: 3 of 5 pulled the lever". This works for every scenario, matched or not.

To link another scenario, add a line to `MATCHES` in `world-stats.js`: `myScenarioId: { q: 'neal-question-id' }`, with `flip: true` if pulling the lever in ours is doing nothing in theirs, and `close: true` if it's basically the same question.

## Files

- `server.js`: the game server (rooms, rounds, scoring, bots, live updates)
- `scenarios.js`: the 77 dilemmas
- `world-stats.js`, `world-votes.json`: real-world vote splits from neal.fun and this server's own tally of judges
- `public/host.html`, `public/js/host.js`: the big screen
- `public/index.html`, `public/js/play.js`: the phone controller
- `public/js/doodle.js`: all the doodle art and the animated trolley scene
- `public/js/ui.js`, `public/js/common.js`, `public/css/style.css`: shared UI, sound effects, QR codes, styling
