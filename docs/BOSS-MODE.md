# Boss Mode

A boss fought on purpose: **Bosses** on the title menu (and in the sandbox's pause menu) opens a page with a card for
each boss. Choose one and the fight begins in full ceremony. When it ends, a result shows what happened, a grade, your
best, and the boss's leaderboard on Patch.

Code: `src/boss-mode.js` (bosses, loadouts, the fight, the tally, the grade), `src/boss-ui.js` (the pages),
`src/leaderboard.js` (Patch), hooks in `src/main.js`; styles in `index.html` (`#lobby[data-page="bosses" |
"result"]`). Check: `tools/boss-mode-check.mjs` (the whole flow) and `tools/boss-board-check.mjs` (Patch's leaderboards,
under `pch dev`).

## The pages: Bosses (with the leaderboards), and the result

Redesigned in sprint 1 (`src/boss-ui.js`, styles under `#bosses` in `index.html`). The two draw themselves in one
element laid over the menu (menu.js `own`), with no logo or page header over them; the result is
centred on an even wash, the Bosses page has a stage. Each is a
grid of choices: **Left/Right** (A/D, a pad's d-pad or stick) move along a row, **Up/Down** between rows, Enter or a
click chooses, Esc goes back; the mouse moves to what it is over.

- **Bosses** (redesigned after 2.16): the four names down the left, Hyperion, Orvane, Varuun and Erebus, each with his difficulties under
  it (Easy/Normal; Hyperion and Erebus Easy/Normal/Hard) and the grade of those cleared. The one in hand stands large beside them, in
  the dark (`src/boss-stage.js`), between the names and the leaderboard. The heading says that picking a difficulty starts the fight.
  What is said is said once, under the name in hand (only he keeps room for it: the others glide to make it), of the boss and the difficulty in hand: one
  line of how he is beaten, and your best at it ("Your best: A 742 · 2:11", or "Cleared · 3:21" for a Hyperion clear from
  before he was graded), or what to know before it. **Hyperion · Easy** says "Start here" until it is cleared, and is where
  the page begins. Then **Training**, Back (Leave to the title in Boss Mode). The mouse over a name takes him in
  hand; a difficulty is what is clicked. What is in hand has gold laid behind it. Hyperion and Erebus load `?boss=hyperion&level=…` and `?boss=erebus&level=…`; the others load `?boss=<id>`, with
  `&level=easy` for Easy.
  - **The stage** draws each boss from two pictures of his own in-game body (`public/ui/stage-<id>.webp`, and `-n`, which way
    each bit of him faces and what of him burns, or, of Varuun, is gold: three grey pictures side by side), each before his own sky (a sun, an eclipse, a moon), so he is lit live: by what he carries, and by a light where the pointer is
    (with keys or a pad it goes about him by itself). One burns off as the next forms. Easy, Normal and Hard burn hotter in
    turn, and the one chosen blazes up. Reduced motion: a still light, no drift, no burning. No WebGL 2: the pictures as they
    are. Its shader is made ready in the background, from the first pointer or key on the menu. Made again with `tools/boss-stills.mjs`, then `tools/boss-stills.py`.
- **The result** (redesigned with it): low on the left, over its choices, with the boss on the stage beside it: in full light over
  a defeat, back in the dark once beaten. A win: the grade large, the score, a static "New best!", then time, damage taken and
  skill moves, and **one line of what raises the grade next**, worked out from `gradeOf` itself: the easiest single kind of
  answer and the smaller of "s faster" or "less damage taken" that reach the next grade ("1 more perfect dodge, or 20 s faster
  = A"); a grade held down says so ("Held to C: B needs 3 skill moves."); an S says nothing more. A defeat: "Defeated", the time,
  what hit most, and the single most useful tip (Easy first, after a quick fall on a harder level). **Retry is chosen at first**,
  and the Retry key (R) does it too; Feedback; Back to Bosses. Nothing in the seconds before it asks for a key.
  - **The leaderboard** is on the right of the page (2026-12-14; it was a page of its own until then): the board of the
    boss and difficulty in hand, following the choice. Its first place the largest, then second and third, then the rest, up
    to ten, and your own row in gold (under them, after three dots, with its place, when you are further down). The stage is
    dark under it. Every board is read as the page opens, so going between them is instant. One that can't be read says so
    and offers **Try again**, which the keys reach at the end of that boss's row. On touch a tap on a difficulty begins the
    fight, so there the board has the difficulties over it too, to look without fighting. In a tall window it goes under the
    names: its first five, and you. A result's way to it is Back to Bosses, which opens on the difficulty just fought; a
    post that fails offers **Try posting again** there.

Until the Easy tier lands in `boss-mode.js`, `boss-ui.js` stands in for its shape (`levels`, the Easy boards,
`boardOf` for Easy) in one block marked STUB, to be deleted then. Stills and checks: `tools/boss-pages-look.mjs`.

## The main menu, and the address bar

A plain load of the page (what Patch launches, `index.html` with nothing after it) shows the **main menu over the title
picture as soon as loading ends**, in place of "Click to begin". The first choice made in it, by click, Enter or a pad,
is the gesture that wakes the sound and takes the mouse.

The menu, in order: Sandbox, **Bosses**, Practise, Play a friend, Quick match, Controls, Settings, Credits.
- Bosses is second, right under Sandbox. The two always-there ways to play alone lead, the new mode is easy to see,
  and it stays ahead of the duels, two of which only work on Patch.
- **Sandbox** begins the sandbox in place, with no reload.
- **Bosses** opens the Bosses page.
- **The duels** load the duel's own page and go straight into the one chosen (`?duel&then=practise|friend|quick`).
  Play a friend and Quick match are live wherever Patch's rooms are (`window.patch.rooms`). Practise works anywhere.
- **Leave to the title** from the sandbox, a duel or a boss fight comes back to this menu.

The address stays plain on the main menu. `?duel`, `?then`, `?sandbox` and `?boss` are taken out of it
(`history.replaceState`) once acted on, so a refresh or Patch's own launch is always the main menu. A boss fight keeps
`?boss=…` while it's fought, and going back to Bosses cleans it.

Links that say where they go skip the menu: `?sandbox`, `?boss=…`, `?duel`, `?king=…`, `?gym`, `?feel`, `?verdict`,
`?still`.

## How it is loaded

Boss Mode is its own load of the page, `?boss=orvane` or `?boss=mahoraga`, as the duel is `?duel`. The sandbox's own
load is untouched; everything Boss Mode changes is behind `bossAsked` in `main.js`:

- **The feel director is on** (what `?feel` does: the Hung Blow, counters, posture-break ceremonies, the clarity guard,
  the answers of `src/feel/intercept.js`), without `?feel`'s development layer.
- **Orvane wears his authored body and its aura** (`king.js` `MODEL`: any `?boss` load).
- **The boss's nine spells are on keys 1 to 9.** Nothing is written to `small-magic.bar`, so the player's own loadout is
  exactly as they left it when they go back to the sandbox. There is nothing to restore, because it is never replaced.
- **The limits only ever stop a spell from starting.** Going on with one, or ending one already under way, is never
  refused:
  - Time Stop pressed again, or T, lets time move, even while Mahoraga holds you (that trap is fixed in the sandbox
    too);
  - Unlimited Void let fall;
  - the Shrine's choice;
  - the Cleave's drag;
  - a held spell let go.
  
  The limit is asked again while the button is held, silently, so a button held from a free spell onto a resting one
  casts nothing. Each spell's rest, charges and opening belong to the spell (Boss Mode's own state, by its key):
  switching away and back changes nothing, and the spell hand shows every slot's rest counting down. **Time Stop's rest
  begins when its time stop ends.** **The limits' clock stands still while your own time stop holds the world**, so
  Time Stop is never a way to wait out a rest or stretch an opening. Retry, a new fight, resets them all.
- **A foe wears a rim of light while your time stop holds** (`src/boss-outline.js`, Boss Mode and the sandbox alike):
  - in his own colour: Orvane ember gold, Mahoraga pale gold;
  - an inverted hull on his own skinned body, so it follows every pose;
  - its alpha taken out of the picture (as the feel director's protected colours are), so the grey of stopped time
    doesn't touch it;
  - in over 0.15 s and out over 0.2 s, with nothing made per frame.

  His frozen projectiles aren't rimmed yet.
- **No flying.** Space twice doesn't take you up (the sandbox keeps it). A jump, the dash (and its upward vault, the
  answer to Orvane's crescent) and the kept jump are as ever. A fight begun while flying sets you down. The Controls
  page says so in Boss Mode.
- **The book is sealed.** Tab says so in the prompt's place ("The book is sealed · a boss fight's spells are fixed"),
  and the Bosses page says it under the cards. R (reset the meadow) does nothing in a fight.
- **Each fight starts clean:** the meadow put back (no fire, no frost, no scars, the hamlet standing), whoever plays at
  the meadow's start, the why log cleared.
  - **Orvane:** called without `skip`, so his whole arrival plays (9.8 s), then the fight. In Boss Mode his band inks in
    as his name card crumbles (`combat.early`): about **2.3 s after he has risen**, measured in game time. The sandbox
    keeps the card's full hold.
  - **Mahoraga:** the untamed ritual. Boss Mode says the words for you (4 s, you are held as in the sandbox); he comes up
    out of the shadow, and the fight. Beating him here doesn't subjugate him in the sandbox: the result is shown before
    his subjugation beat, and the meadow is put back.
- **Pause** (P, Esc, Start): Resume, Retry, Controls, Settings, **Leave the fight** (the Bosses page again, in place).
  On the Bosses page in Boss Mode, Esc does nothing; **Leave to the title** is its own line.
- **Retry** and choosing the other boss happen in place, with nothing loaded again. Only going between the title and
  Boss Mode loads the page.
- **Retry skips the entrance** (Sprint 1). A boss's arrival plays the first time he is fought in a load. After that
  (Retry, from the pause menu or the result, or him chosen again) he is there at once and the fight is live within 3 s:
  Orvane steps in as the sandbox's own retry calls him (`summon(..., { skip: true })`), and Mahoraga is put 16 m ahead,
  hunting, with no ritual (`wild.trial`). `bossFight.enter(id, level, { ceremony })` can force either way.

**A fall ends the fight on Normal.** Orvane's own rule (three falls and he leaves bored) is for the sandbox. In Boss
Mode the last fall allowed is the defeat: the drained world and "Felled" play, then the result.

## Easy and Normal (Orvane and Mahoraga)

Normal is the fight exactly as it was: its stats (`boss-orvane`, `boss-mahoraga`), its bests, its feel. Easy is its own
level, `?boss=orvane&level=easy` (no `level` is Normal), with its own boards (`boss-orvane-easy`, `boss-mahoraga-easy`)
and its own bests (`orvane-easy`, `mahoraga-easy` in `small-magic.boss-best`, beside the old keys, which are read as
Normal's). All of it is `BOSS_TUNING.easy`:

- **Two falls.** The first is a knock-down: down 1.6 s, struck by nothing and unable to act (`player.knocked`), the
  wizard's fall pose, the life bar filling as they rise; then up whole and safe for 2.5 s (the after-fall grace). The
  call says it, once: "Knocked down" over "1 fall left". The second fall ends the fight. (`entities.js` `spare`: asked
  as a blow would fell them; Boss Mode answers it on Easy.)
- **What strikes them is 0.6 of it** (`player.hurtK`). Damage taken counts what they really took.
- **He takes more:** Orvane 1.25×, Mahoraga 2.2× (in place of 1.6×), and Mahoraga heals 0.15 of the sandbox's at a
  turn (in place of 0.25). The rail's cap per hit and per 3 s still holds, so no one-shots.
- **Its own pars:** Normal's ×1.2 since set 2: Orvane 221 s / 576 s, Varuun 239 s / 576 s (Classic: Orvane 180 s / 600 s,
  Mahoraga 150 s / 540 s); the same formula otherwise.
- Why these numbers: see "Balance, measured", Easy rows.

The API the Bosses page uses: `BOSSES[id].levels` (`['easy', 'normal']`), `LEVELS`, `bossFight.enter(id, level)`,
`bossFight.level`, `result.level` and `result.falls`, `statOf(id, level)`, `boardOf(r)` (`orvane-easy` /
`mahoraga-easy` on Easy), `BOARDS` (ten: Orvane's and Varuun's Easy and Normal, Hyperion's three and Erebus's three). In main.js,
`play(id, level)` fights him here (no level: Retry's, the one he was fought at) and `travel(id, level)` loads Boss Mode
for him (or Training, `travel('training')`).

## What they did right, said as it happens

Every answer the grade counts is named on screen as it happens, just over the great spells' word at the foot of the
view (`combat-hud.js` `call`, fed by `feelBus.emit('hud:call', { text, sub })` from boss-mode.js): Perfect dodge,
Counter, Posture broken, Thermal shock, Verdict broken, Turned aside (a deflection), Cut apart, Wheel jammed, and
Mahoraga's Dodged (a lesser one: it never covers another). One at a time, about 1.3 s, no glow or pulse; the same again
counts up (×2).

**An opening is said once, plainly, as it opens**, under the answer that earned it: "Opening: 9 Unlimited Void ready,
8 s" (Mahoraga: "9 Shrine"; his Court: "ready while his Court stands"). Slot 9 shows the seconds it has left in gold,
and the HUD is no longer hushed by a posture break or the director's great moments in Boss Mode (`combat.steady`), so
the hand is there to read when it matters. Nothing is said once the charge is used up.

## Training

`?boss=training`, its own load, reached from the Bosses page (`travel('training')`; `TRAINING` in boss-mode.js has its
name, line and address). The Gym's drills (`src/feel/gym.js`, `LESSONS`) as a player has them, against a sparring
Orvane who can't fell them, the feel director on: Dodge, Perfect dodge, Counter, Thermal shock, Shield his throws, Posture
break, Use the opening, Free spar. Each has a plain hint in the real keys and a goal counted on its panel ("1 of 3",
then "Done. Press N for the next drill"). N is the next drill, B the one before; the pause menu has Next drill,
Previous drill and Leave training (the Bosses page). None of the Gym's development keys, panel or why log; the spells
they carry are left as they were kept. `?gym` is the developers' Gym, as before.

Since set 2, Training carries **Orvane's own nine, on his fight's keys** (`main.js` `carried = loadoutOf('orvane')`):
each drill only takes up its first spell (`LESSONS[].take`), so the keys learned here are the keys of his fight.
- **Shield his throws** (`intercept`): "He throws a Rend and a volley of shards. Right click just as they reach you:
  your shield sends them back at him. One that's already up only stops them." Fire stays in hand (the shield, since
  2.20, is on the right button whatever is). Two `deflect` complete it.
- **Posture break**: "Hold Gaze (5) on him, then raise Earth (3), or freeze then burn him."
- **Use the opening**: "Hold Explosion (8) over him, then let go."
- Its Constellation has no great beam, as in his fight. Each drill done is sent as `training_drill_done` (telemetry).

## The loadouts, and their limits

**Set 2 (since Sprint 2, boss-loadouts DESIGN §1, §5).** Orvane and Varuun (code id `mahoraga`) are fought with new
nines; the loadouts below them are **Classic**, kept as a record (`CLASSIC` in `src/boss-mode.js`) with their boards
read-only. Fire and Frost stay on 1 and 2 in both, so a newcomer's baseline compares across the sets.

| Key | Orvane (set 2) | Limit | Varuun (set 2) | Limit |
|---|---|---|---|---|
| 1 | Fire | free | Fire | free |
| 2 | Frost | free | Frost | free |
| 3 | Earth | 8 s | Zeus's Spear | 12 s |
| 4 | Ward (the sphere on the other button) | 6 s | Earth | 10 s |
| 5 | Gaze | 20 s | Singularity | 30 s |
| 6 | Constellation (no great beam) | 4 s | Vermilion (the other button shoots too) | 3 s after a clip |
| 7 | Time Stop | 35 s | Time Stop | 35 s |
| 8 | Explosion | 45 s | Cleave | 8 s |
| 9 | The Abyss | 1, opening, 6 s at most | Thousand Cuts | 1, opening |

- **Orvane's jobs:** Fire, Frost (thermal shock), Earth and Gaze earn the opening (posture); Ward turns his thrown Rends
  and shards (set as one arrives, it sends it back: a `deflect`, "Turned aside"; a ward that already stood only stops
  it, and counts nothing); Gaze presses him (he slows, posture ×2) and Constellation hits him from outside his Court;
  Explosion and The Abyss are the payoff. `BOSS_TUNING.hits.orvane` scales Earth ×3.5 and Gaze ×3 on him (calibrated:
  "Balance, measured", set 2): one volley of Earth alone doesn't break him, a volley under the Gaze does.
- **Varuun's wheel** tells each of his nine apart: fire, cold, lightning, stone, gravity, vermilion, time, slash and the
  Thousand Cuts storm. Seven can jam a turning wheel (Frost poured about 1.2 s, about six Vermilion shots, a Spear
  grown past 40%, any Earth pillar, a held Fire bolt, Singularity's burst, a cut). Time Stop holds him, and what lands
  in it arrives as one blow: an emptied Vermilion clip in stopped time is a sure jam. Jammed, his wheel can't be jammed
  again for 25 s in Boss Mode (`BOSS_TUNING.joltRest`; the sandbox keeps its 1.2 s, adaptation.js `JOLTED`): seven
  elements that jam would otherwise make the fight Fire/Frost tapping.
- **The spell hand** shows the longer of the fight's rest and the spell's own wait (Earth's 6 s, Vermilion's clip,
  a ward's), as one sweep (`boss-limits-hud.js`, faces known by their spell's key). Earth has its own medallion.
- **Controls** (Boss Mode) list the other button only for what is carried: "Right click / L2, with Ward: raise a ward
  around you; just as a blow arrives, it sends it back", "…, with Vermilion: also shoots", "…, with Cleave: cancel the
  cut".

**Classic (to version 2.13)**, below, kept for the record. The rule both obeyed, and set 2 obeys still: **never both Unlimited Void and Nova Within.** The audit's
degenerate route (Void → posture break → Nova: 2,720 of 4,061 damage) needs both. Neither boss gets Nova Within (3,200
at the heart, a one-shot).

**Why there are limits.** The owner's playtest killed Mahoraga in **15 s** with the Shrine, plus six Cleaves, taking
no damage. That was a B. Fixed spells alone don't make a boss fight: the strongest of them, cast back to back, end it
before any of its mechanics can happen. So in a boss fight (never in the sandbox) every spell of weight has a limit,
and every boss has a guard on what can reach him. Both are shown to the player.

**The limits** (`BOSSES[id].limits` in `src/boss-mode.js`; checked as the cast button goes down, `spells.js` `gate`):
- **Light spells** (Fire, Frost, Wind) are free. They're what you fight with between answers.
- **The Cleave rests 8 s** after each cut, so it can't be chained.
- **Great spells rest between casts:** Tornado 25 s, Singularity 30 s, Time Stop 35 s, Explosion 45 s, Void Lance 45 s.
- **Each boss's domain-level spell has one charge per fight, and only in an opening** (BRIEF §4.4: openings come from
  skill). An opening lasts 8 s.
  - **Orvane: Unlimited Void.** His openings are a posture break, a thermal shock, Verdict Broken, or his Ashen Court
    opened. The Void is the counter to his Court, so his Court opening it is the domain clash the brief wants.
  - **Mahoraga: the Shrine.** His openings are a jammed wheel, or him cut apart. This is the brief's "feed him a cheap
    element on purpose to make a turn, then jam it with your great spell", with the Shrine as that great spell.
- **On the spell hand** (`src/boss-limits-hud.js`, an overlay on hud.js's faces from outside):
  - a resting spell is dimmed under an ink sweep that wanes as it comes back, with the seconds left;
  - a spell with charges wears its count;
  - an opening-gated spell wears a lock, which turns gold while an opening lasts, with the seconds it has left;
  - pressing a spell that can't be cast says why, in the prompt's place (`refusal` in boss-mode.js): "Cleave · ready in
    5 s", "Unlimited Void · locked until an opening: break his posture, or freeze him and then burn him (thermal
    shock)", "… used up for this fight".
- **The Bosses card** says it: "Unlimited Void (or Shrine): one charge, opened by a break (a jammed wheel) · the rest of
  the great spells rest between casts".

**The guard on what reaches a boss** (`RAIL`, `createRail`, hooked into `king.js` and `mahoraga.js` `takes` through
`api.limit`, and set only while a Boss Mode fight is fought):
- **No single hit takes more than 12% of his life.** That's 360 for Orvane and 312 for Mahoraga. Nova Within would have
  been 3,200, the Void Lance 1,100, a Cleave 480.
- **No more than 15% of his life in any 3 s.** A storm (the Shrine's cuts, gathered) or a chain of answers can't melt
  him.
- **No phase skipping** (BRIEF §5.3). At two thirds and one third of his life he's held for 3.5 s: damage past the line
  waits there while his phase turns (Orvane's ascent; the General's wheel).
- **His adaptation matters again.** A fight now lasts minutes, so Mahoraga's wheel turns against whatever is repeated,
  and repeating a spell visibly loses value.
- **Mahoraga in the arena takes 1.6× and heals a quarter as much at a turn** (`rail.takes.mahoraga` 1.6, `turnHeal`
  0.25, through `api.healK`). The sandbox heals 75% of what that element did since its last step. The limits took away
  the burst that used to outrun his healing, and without this he out-healed any varied fight. The scale comes first and
  the guard after it, so the Shrine one-shot stays impossible. He still learns, resists what's repeated, and heals; jams
  still turn the grey into real damage.

  The skilled bot's results as these were tuned, at 6.5 minutes:
  - sandbox healing: about 70% left;
  - healing 0.5: 31% left;
  - 1.3× and 0.25: 22% left;
  - 1.6× and 0.25: 1% left.

  That bot severed him once in 38 Cleaves and never threw a Lance, so a person should clear him well inside that.

**All of it is in one block, `BOSS_TUNING` at the top of `src/boss-mode.js`:** the limits, the opening's length, the
rail, Mahoraga's scale and turn-heal, and the grade's weights, parts, pars, answer thresholds, grade floors and least
clear. It is commented for retuning after a playtest.

### Classic: Orvane, the Ashen King: answers to his kit (BRIEF §5.3, §7.1)

| Key | Spell | Limit | Why |
|---|---|---|---|
| 1 | Fire | free | The counter after a perfect slip (×1.5, posture), and thermal shock's second half. |
| 2 | Frost | free | Quenches his fire tells, builds chill, freezes him for the shatter: the fight's biggest posture. |
| 3 | Wind | free | A gust turns his Rends and shards (the interception answer). |
| 4 | Explosion | 45 s | Slow and huge: it only lands in his openings (Skyfall's landing, the Verdict's absorb, a break). |
| 5 | Singularity | 30 s | Terrain and control: held open where he means to go. |
| 6 | Tornado | 25 s | Area denial and a moving wall against his strings. |
| 7 | Time Stop | 35 s | The Hung answer: his blow hangs, and you strike it back. |
| 8 | Cleave | 8 s | Sever: cuts his sigils and Rends; capped like everything else on him. |
| 9 | Unlimited Void | 1, opening | The counter-incantation and the domain clash against his Ashen Court. |

Left out: **Nova Within** (the degenerate route). **Void Lance** (a Void-overrun King can't dodge it: the same route
at 1,100). **The Shrine** (a sure-hit storm on top of the Void). **Mahoraga** (an ally would quietly fight him for you,
BRIEF §7.2).

### Classic: the General, a spread that tests his adaptation (BRIEF §7.2)

| Key | Spell | Limit | Why |
|---|---|---|---|
| 1 | Fire | free | Cheap and fast: the element to feed him on purpose, to make the wheel turn. |
| 2 | Frost | free | A different element for the jam. |
| 3 | Wind | free | Turns his thrown slab aside (one of its four answers). |
| 4 | Explosion | 45 s | A heavy different element to jam a turn with. |
| 5 | Singularity | 30 s | Another element, and it holds him. |
| 6 | Time Stop | 35 s | Strike the slab in stopped time and it goes back at him for 420 (another of its answers). |
| 7 | Cleave | 8 s | Cuts him apart (an opening), and splits the slab. Once every 8 s, not six in a row. |
| 8 | Void Lance | 45 s | Erases the slab; a great spell to land when the wheel turns. |
| 9 | Shrine | 1, opening | The storm that cuts him apart; now his finisher, earned by a jam or a cut, and capped. |

Rethought after the playtest: the Shrine and the Cleave stay, because cutting him apart is his fight's signature. They
now cost what they're worth: the Shrine is one earned finisher, not an opener; the Cleave is an answer every 8 s, not a
weapon. **Left out:** Nova Within (it one-shot his phases); Unlimited Void (Void → Nova again, and the Void and the
Shrine clash with each other).

## Erebus, the Night That Follows

blendi's second boss, ported from blendi/small-magic 2.17.30: a wizard of your own size who hunts you under a blood
moon. He is fought in a load of his own, `?boss=erebus&level=easy|normal|hard` (`src/erebus.js` wraps
`src/night-boss.js` as `src/hyperion.js` wraps Hyperion), by `createBossFight` through his adapter, with no rail: his
levels are his balance. He wears his own body (`public/erebus/`, made by `tools/blender/erebus/` on the Warden's bones).

**His three levels** (`BOSS_TUNING.erebus.levels`, as blendi set them): `his` is what his blows take from you, as so
much of their whole; `yours`, what your spells take from him, as so much of the spell's own; `pace`, how quick all he
does is. Easy is also the two falls of `easy.falls` (the first spared: knocked down 1.6 s, then up whole and safe 2.5 s).

| Level | His blows | Your spells | His pace | Board |
| --- | --- | --- | --- | --- |
| Easy | 0.18 | 3.5× | 0.9 | `boss-erebus-easy` |
| Normal | 0.3 | 2.5× | 1 | `boss-erebus-normal` |
| Hard | 0.6 | 1.5× | 1 | `boss-erebus-hard` |

**His loadout** (`EREBUS_SPELLS`, blendi's, on keys 1 to 8; the book is sealed): Cleave, Constellation, Vermilion,
Chains, Earth, Explosion, Zenith and the Singularity (in the Shrine's place: it has him, if opened near enough). The
Chains are his alone: no other fight carries them. The Singularity rests 30 s and the Chains 25 s
(`limits.erebus`); the rest rest as in hand. His fight asks of the load what Hyperion's does (`rules`: the duel's
moves, dashes free in the air, Zenith that frees, the earth's dragons, any blow of his breaking a cast). **The right mouse button is his guard, not a spell** (shown as the shield in his HUD's row, `RMB`; the
pad's left trigger): **tap it to parry** as his blow comes, and a parry that lands on his body throws him down; **hold it
to raise the Great Shield**, which takes his blows in its layers and gives them back to him.

**What a player earns** (`erebus.js` `EARNED`, counted from his cues as they land; points in `weight.erebus`):

| Answer | Counted when | Points |
| --- | --- | --- |
| `parries` | a parry throws him down (one that meets no body is not counted) | 40 |
| `throwsBack` | the Great Shield gives a blow of his back | 50 |
| `breaks` | what he gathers is broken | 60 |
| `cuts` | his moon cut | 80 |
| `eclipses` | an eclipse won (your sun raised against his moon) | 90 |
| `chokes` | his hole choked with your Explosion | 70 |
| `binds` | him taken in your Chains (a throw's first bite) | 30 |

**Easy answer scaling** (`erebusAnswers`): on Easy each answer counts 1.5, as points and towards the answers a grade
asks for (so "Held to C" there asks 2 for B and 4 for S): your spells take 3.5× from him there against Normal's 2.5×,
and he runs at 0.9 pace, so the fight is shorter and has fewer moves to answer. Normal and Hard count 1.

**His pars** (`erebusPar`, s: worth all of the time points, and none) and least believable clears (`erebusLeast`), a
first guess from blendi's "a fight won in 100 s" at his Normal (2026-12-09), not yet measured on Patch's boards:

| Level | Fast par | Slow par | Least believable clear |
| --- | --- | --- | --- |
| Easy | 75 s | 240 s | 30 s |
| Normal | 100 s | 300 s | 40 s |
| Hard | 160 s | 450 s | 60 s |

His `unhurtAt` is 120: no `unhurt` points are left at 120 taken. The result's coaching line for him (`next`) asks for
parries first, then a blow given back with the Great Shield, then an eclipse won with Zenith, then his moon cut with the
Cleave; its time fix says to hit him while he is down (after a parry, a blow given back or an eclipse).

**His sound.** His music (`public/music/erebus-ash.ogg`) and his roars (`public/audio/nr*.ogg`) are his own and are in
the repo. His Chains (`nc*`), his blows on you (`nh*`), his beam's burn (`nbburn`) and his scream (`scare*`) are
Sonniss recordings: `node tools/sounds.mjs fetch` gets and cuts them with the rest, and they are never committed
(`MISSING_ASSETS.md`). Without the chain recordings the Chains still sound, from the game's other recordings of steel and
light (`clang`, `thump`, `shing`, `glint`, `wardup`), and the beam falls back to its older fire and dark; his scream and
blows on you are silent.

## What the result shows

The numbers are counted while the fight is on: from his first moment of fighting to his fall or yours. Counting stops
there; the after (his fall's ceremony, your Felled) isn't counted.

| Line | From |
|---|---|
| Result, time | Real time while fighting. A hit-stop or slow motion is lived through, as the why log counts it. |
| Damage taken, hits taken | Every `why.hit` that wasn't absorbed by the 0.6 s grace (the why log's own numbers; `why.listen`). |
| Struck most by | The move named most often in those hits. Mahoraga's strikes now carry their move's name (`entities.harm` `move`). |
| Perfect dodges | `why.met` with `perfectDodge` (Orvane). |
| Blows slipped | Mahoraga's: the dash's slip (`why.slipped`). His blows have no "perfect" yet. |
| Counters landed | feel bus `counter` (Orvane). |
| Posture breaks | feel bus `break` (Orvane). |
| Verdict Broken | feel bus `verdict` with `name: 'broken'`: the Verdict's last blow perfectly slipped. |
| Times cut apart | Mahoraga sundered (Cleave or the Shrine's great cuts): each time he goes into pieces. |
| Adaptations he reached | His wheel's turns (`adapt.turns`), the most he reached. |
| Wheel jammed | His jolts (a different element at the turn), `mahoraga.wild.jolts`. |
| Spells cast | Each spell's own moment of casting. Fire, Wind, the Lance, Singularity and Explosion count as they are thrown (`spells.threw`). Frost counts as it starts pouring. Tornado, Time Stop (stopping time), Cleave (the cut), Unlimited Void and the Shrine (opening) count on their own state. |

## The grade

A **score out of 1000**, in three parts. A loss gets no score and no grade. **Answers** are the things a boss is
beaten by, counted:
- **Orvane:** perfect dodges, counters, posture breaks, Verdict Broken, thermal shocks, deflections.
- **Mahoraga:** wheel jams, times cut apart, deflections, and one per three blows slipped.

```
points  = 30·perfect + 45·counters + 70·breaks + 80·verdictBroken + 40·thermal + 30·deflects     (Orvane)
        = 12·slipped + 60·cutApart + 70·wheelJammed + 30·deflects                               (Mahoraga)
victory = 150                                       a win is worth something on its own
answers = 400 · (1 − e^(−points / 300))             the skill, saturating
unhurt  = 250 · clamp(1 − damage / D, 0, 1)         D: Orvane 300, Mahoraga 600 (230 against him is an ordinary clear)
time    = 200 · clamp((slow − t) / (slow − fast), 0, 1) · min(1, answers / 6)
          set 2, Normal: Orvane fast 184 s, slow 480 s · Varuun fast 199 s, slow 480 s (measured, below)
          Classic: Orvane fast 150 s, slow 480 s · Mahoraga fast 120 s, slow 420 s
score   = round(victory + answers + unhurt + time)
grade   = S ≥ 850 · A ≥ 720 · B ≥ 560 · C ≥ 400 · D below
then    fewer than 3 answers: C at most · fewer than 6: A at most
        a win is a C at least, unless it barely counts (fewer than 3 answers and slower than the slow par)
and     a grade held down or lifted takes the score to the edge of its band: held to A, at most 849; held to C, at
        most 559; lifted to C, at least 400 (since 2026-12-12)
```

- **The score always says the grade.** A board reads its letters from the score alone (`boss-ui.js` `gradeFor`), so a
  grade the result held down or lifted moves the score with it. Before 2026-12-12 a win lifted to C still posted as
  little as 150 and read as a D on the board (about 170 rows of Hyperion Easy), and a clear held to A could post 870
  and read as an S. Rows posted before then keep the letter their score gives. `tools/grade-test.mjs` checks it over
  28,000 made-up results.

- **Re-scored (playtest, 2026-12-05): the owner's first Mahoraga clear** (3:26.8, 231 damage, 16 hits, 11 slips, one
  cut, no jams) was a D at 375. It is now a **B at 588**: Victory 150, Answers 189 (4), Unhurt 154, Time 95.
- **The result says why, in one line:** what lifted the grade most, then the one thing to do next. That's the weakest
  part's advice:
  - Mahoraga: "Jam his wheel: change element before it turns", "Cut him apart with the Cleave", "Slip the Shockwave";
  - Orvane: "Slip on his glint for a perfect dodge, then counter with fire", "Frost, then fire: thermal shock breaks his
    posture", "Spend each opening".

  The breakdown reads "Victory 150 · Answers 189 (4) · Unhurt 154 · Time 95".
- **Other reference runs under it:**
  - the 15 s Shrine cheese: C 506 (held to C, one answer);
  - the skilled bot's 1:47 Orvane: S 929;
  - an honest 5-minute Orvane with 7 answers and 160 damage: B 624;
  - a 9-minute win with one answer: D 205, the only kind of win that can still be a D.
- **Speed alone earns nothing.** Time points are only paid in proportion to the answers that earned them (full with
  six or more).
- **A clear without real answers is held down.** The 15 s Shrine clear is a **C** at best; with the limits it can't
  happen in 15 s anyway.
- The result shows the answer count and the three parts under the score, and says when the grade was held down and
  why.
- The weights and pars are in `BOSS_TUNING` in `src/boss-mode.js`. `tools/boss-balance.mjs`
  measures them.

**Personal best:** per boss, in this browser (`small-magic.boss-best`; storage is in `try`, so private windows just
don't keep it). A better score replaces it and the result says **New best!**. The boss's card shows the best, its grade
and its time.

## The leaderboard (Patch)

**The Classic boards are gone (2.23, 2026-12-12).** There are ten boards: Hyperion's three, Erebus's three, and
Orvane's and Varuun's set 2 Easy and Normal. The four Classic stats (`boss-orvane`, `boss-orvane-easy`,
`boss-mahoraga`, `boss-mahoraga-easy`) are archived on Patch, not wiped, as that release goes live (archiving them
sooner would leave 2.22.0's Leaderboards page saying "This board couldn't be loaded"). `CLASSIC` stays in
boss-mode.js as the record of those loadouts; a Classic best kept in a browser is left there and shown nowhere. What
follows is how they stood until then.

**Set 2 and Classic (Sprint 2).** The fights fought now post to new stats; the boards before them stay, read-only:

| | Easy | Normal |
|---|---|---|
| Orvane, set 2 (board `orvane-2-easy`, `orvane-2`) | `boss-orvane-2-easy` | `boss-orvane-2` |
| Varuun, set 2 (board `mahoraga-2-easy`, `mahoraga-2`) | `boss-varuun-easy` | `boss-varuun` |
| Orvane, Classic (`orvane-easy`, `orvane`) | `boss-orvane-easy` | `boss-orvane` |
| Varuun, Classic (`mahoraga-easy`, `mahoraga`) | `boss-mahoraga-easy` | `boss-mahoraga` |

- A result is `v: 3` and carries `set: 2`; `boardOf(r)` sends a set 2 result to its `-2` board and anything with no
  set to its Classic one. `sane(r)` refuses a Classic result, and `boss-ui.js` `submit` never posts to a board marked
  `classic`. `gradeAt` is unchanged, so every Classic score keeps its letter.
- **Local bests** are kept by board id, so the old `orvane`, `orvane-easy`, `mahoraga`, `mahoraga-easy` bests *are*
  the Classic bests (no migration); set 2 clears write `orvane-2` and so on. The Bosses cards show set 2 bests only.
- **The Leaderboards page** (gone since: the board is on the Bosses page) listed the boards by boss, and under Orvane's and Varuun's own, small, "*Classic* Easy Normal" (no badge, lock or tinted box). A
  Classic board is titled "Orvane · Normal · Classic" and its note reads "The fight before version 2.13. Closed to new
  scores." Under any board, when this browser has a best there: "Your best here: A 784 · 1:57", on Patch or off it.
  The page is anchored (`#bosses[data-page="boards"]`, a stable scrollbar gutter), so moving between full, empty,
  failed and Classic boards moves nothing (`tools/boss-pages-look.mjs` measures it at 1280×720, 1920×1080, 1024×768).
- **For the PM, on Patch:** add the four set 2 stats with the same settings as the existing ones (order desc, keep
  best, no period, number, written by players); rename the four Classic stats "… (Classic): boss score" and keep them
  unarchived.

The Classic notes, as they were:

- **One stat per boss** in the game's settings on Patch: `boss-orvane` and `boss-mahoraga`. Each is a number, higher
  is better, the best kept, no period, and written by the player's own game (`patch.score`). The value is the
  **score** (0 to 1000). The grade comes from the score, so each row shows both. This beats a fastest time: it rewards
  how you fought, not only how quickly.
- **After a clear:**
  - signed in: the score is posted and the result says "Posted to the leaderboard: #n";
  - a guest: the result says "Sign in with Patch to post your score" and offers **Sign in and post**.
  - The Bosses page shows the top 10 of the boss and difficulty in hand, with name, grade and score, and
    your own row marked (and added below if you're further down). The Bosses card shows your place on Patch.
- **Hyperion** (his own load, `?boss=hyperion&level=`, `src/hyperion.js`) has **a board for each level**:
  `boss-hyperion-easy`, `boss-hyperion-normal` and `boss-hyperion-hard`, made the same way (score 0 to 1000, the best
  kept, written by players). His result is graded by the same formula (`gradeOf`) with his own answers: **blows
  evaded** (one of his moves that never touched you, counted 1.6 s after it ends, while its fronts still run; 25),
  **his thrown sun cut** out of the air with the Cleave (80), and **his supernova come through untouched** (90). Your
  life is 100, so `unhurtAt` is 100; his pars and least believable clears are his level's (`hyperionPar`,
  `hyperionLeast` in BOSS_TUNING). **On Easy each answer counts 5/3** (`hyperionAnswers`), as points and towards
  the answers a grade asks for (so "Held to C" there asks 2 for B and 4 for S): his tempo is the same at every level,
  and what yours take from him (2.5×, 1.5×, 1×) makes Easy's fight 0.6 of Normal's, with 0.6 of his moves to come
  through. Before it, the same player scored a median 53 lower on Easy than on Normal, and 34% of the Easy board was
  under 400; now the same play at the same pace scores about the same on Easy as on Normal, and a little more on Hard.
  **Zeus's Spear rests 8 s in his fight** (`limits.hyperion.smite`); everything else of his rests as in hand, but
  Time Stop and Thousand Cuts, a minute each. With no rest, a bot that only threw the Spear from 25 to 45 m took him
  to 12% on Hard in 45 s. **The Gaze rests 14 s** (`limits.hyperion.gaze`, #87, 2026-12-13): in hand it is ready again
  at once, and held over him from the sky it was 130 a cast and him slowed by 55% for as long as it was kept up.
  **Kept in the sky over him (#87).** What he measured was flat, so one hovering 20-40 m over his head was at his feet
  to him: he only slammed the ground under them, and each slam that missed was a clean evade and a dash given back.
  Now (titan-fight.js `FLARES`, `ALOFT`): one who keeps higher than 0.55 of his height, within 2.2 of his heights of
  him, for 1.3 s is answered by a **Solar Flare** from his crown (his sun swells and burns white 0.75 s, then goes off
  1.65 of his heights all round it, in 3D: 34 at its heart to 14 at its edge, thrown out and down; under 0.25 of his
  height it passes over you; it rests 6.5 s, less as he quickens). One who keeps over 8 m up and more than his height
  off for 1 s is thrown at though nearer than his throw's usual 2.3 heights: his sun is aimed at them in the air,
  leading them a little, and goes off by them (still cut by the Cleave as it flies). And his ground blows (the Sun Fist
  and the crack) count as evaded only if you were under 0.55 of his height at some time in them or the 1.6 s after
  (hyperion.js `GROUND`); his throw, clap, supernova and flare always count. The Flare is "Solar Flare" on the result. He is kept out of `BOSSES` (main.js reads a boss named there as a Boss Mode fight):
  `HYPERION_BOSS`, `bossOf(id)`, and `BOARDS` (each board by its id) stand for him. His result page's Retry loads his
  fight again; his best per level is kept as `hyperion-<level>` in the bests, beside the old best times.
- **Erebus** (his own load, `?boss=erebus&level=`, `src/erebus.js`) has a board for each level too:
  `boss-erebus-easy`, `boss-erebus-normal` and `boss-erebus-hard`, made the same way. His answers, pars and Easy
  scaling are in [Erebus, the Night That Follows](#erebus-the-night-that-follows), above. He is in `SOLO` with
  Hyperion (`EREBUS_BOSS`); his best per level is kept as `erebus-<level>`.
- **Off Patch** (local, a plain host): `window.patch` isn't there. The boards say "Leaderboards appear when playing on
  Patch" and nothing is called. Everything else (results, grades, bests) works the same.
- **Sanity before posting** (`sane()`): only a win; a whole score from 0 to 1000; damage and hits not negative; a fight
  time between the least believable clear (40 s of fighting, for both; 60 s before set 2, whose skilled bot clears Varuun
  on Easy in 56 s with Thousand Cuts in a cut-apart opening: still above the rail's own floor of about 25 s of perfect
  damage, with the cooldowns, the floors' holds and his mending on top) and an hour. Anything else
  says "This clear cannot be posted". A stat that players write can still be forged by someone determined. Making that
  impossible needs room code to referee a single-player fight, which would be out of proportion here.
  `remove_leaderboard_score` takes out a bad one.
- **Tested against Patch's sandbox** with `pch dev` and its test players (`tools/boss-board-check.mjs`):
  - two players' posts ranked in order;
  - a lower later clear left the best in place (checked with `get_leaderboard`);
  - a guest asked to sign in, and nothing posted;
  - a 9 s clear refused.

  The sandbox was wiped afterwards (`reset_sandbox`). Live players' boards start empty and fill the same way once a
  release with Boss Mode is published.

## Balance, measured (tools/boss-balance.mjs)

**Set 2 (Sprint 2, 2026-12-06, L-W2).** The new nines, against the WuWa Orvane (89cde48) and Varuun, real time, one bot
fight per row, in the built page. The bots, new for set 2:
- **skilled Orvane**: slips on his glint and counters; The Abyss first in an opening, then Explosion; Fire once he is
  chilled; Gaze when his posture is past half; Earth inside 25 m; Constellation from outside 20 m or at his Court; and
  the Ward's sphere, raised on the other button as a Rend or shard is 0.04 to 0.2 s out.
- **skilled Varuun**: dodges as his blow is due; Thousand Cuts in an opening; while his wheel turns for one element,
  the first ready spell of another (Spear, Earth, Cleave inside 30 m, Singularity, Vermilion, Fire, Frost); otherwise
  each element in turn.
- **spam**: Orvane, The Abyss, Explosion and Earth on cooldown; Varuun, Thousand Cuts, Cleave and the Spear. **naive**:
  as below (Fire and Frost only).

Before the bots could clear Varuun, one bug in them was fixed: Thousand Cuts was let go a frame after its kind was
chosen, which puts it away before it rises. It never rose, for the skilled bot or the spammer, in set 2 or Classic. So
Classic's "no clear in 6.5 min" below is the bot's, not the fight's.

The tuning these settle (`BOSS_TUNING`): `hits.orvane` stone 2 → **3.5**, gaze 2 → **3**; Orvane's Earth rest 10 s →
**8 s**; `joltRest` (new, Boss Mode only) **25 s**; `least` 60 s → **40 s**; the pars below. Everything else as it was:
the rail (1 and 1.6), the turn-heal, the weights (`deflects` 30, `jams` 70), `gradeAt`.

| Boss | Level | Bot | Tuning | Result |
|---|---|---|---|---|
| Orvane | Normal | skilled | final | **won 3:49.9, S 886**: 24 answers, 8 breaks (2.1/min), 11 deflects, 65 damage |
| Orvane | Normal | skilled | final | **won 3:22.1, S 901**: 22 answers, 7 breaks (2.1/min), 9 deflects, 63 damage |
| Orvane | Easy | skilled | final | **won 3:25.4, S 898**: 18 answers, 5 breaks, 7 deflects |
| Orvane | Normal | spam | final | **lost at 38 s**, no grade |
| Orvane | Normal | skilled | Earth ×2.6, 8 s | won 4:07.9, A 802: 7 breaks (1.7/min), 12 deflects |
| Orvane | Normal | skilled | first (×2, 10 s) | won 4:08.8, S 851: 6 breaks (1.4/min), 8 deflects |
| Orvane | Easy | skilled | first | won 3:28.7, S 893: 6 breaks, 3 deflects |
| Orvane | Easy | naive | first (same for naive) | **won 1:34.7**, S 905, never knocked down |
| Orvane | Normal | naive | first (same for naive) | **won 1:58.8**, A 815, 176 damage |
| Varuun | Normal | skilled | final | **won 4:27.2, B 619**: 2 jams (0.45/min), 3 cuts, 398 damage |
| Varuun | Normal | skilled | final | **won 3:20.6, A 791**: 3 jams (0.9/min), 4 cuts, 182 damage |
| Varuun | Easy | skilled | final | **won 0:56.1, A 750**: 4 cuts, no jams |
| Varuun | Normal | spam | final | **lost at 35 s**: 3 cuts, Thousand Cuts once |
| Varuun | Normal | skilled | no joltRest | won 1:50.4, A 804: 1 jam; won 1:46.9, S 896: **5 jams (2.8/min)** |
| Varuun | Easy | skilled | no joltRest | won 1:15.3, S 889: **3 jams (2.4/min)** |
| Varuun | Easy | naive | first (same for naive) | **alive at 6:34**, no clear (55% left), 0 jams |
| Varuun | Normal | naive | first | felled at 16 s |
| Varuun | Normal | spam | first (bot bug) | lost at 26 s |

Against the targets (DESIGN §5, §6.2):
- **Naive survives 60 s on Easy, both:** Orvane cleared in 1:35; Varuun alive at 6:34. Naive plays only Fire and Frost,
  which the tuning didn't touch.
- **Skilled clears Normal within 390 s, both:** Orvane 3:22 and 3:50; Varuun 3:21 and 4:27.
- **Spam loses:** both, at 38 s and 35 s.
- **Orvane's breaks per minute, ±30% of 2.8 (1.96 to 3.64):** 2.1 and 2.1 (1.4 at first; 1.7 at ×2.6). **Deflects
  ≥ 1 per skilled fight:** 7 to 12, so `weight.deflects` stays 30.
- **Varuun's jams per minute, ≤ 2.5× Classic** (Classic Easy skilled: about one answer in 80 s, 0.75/min, so ≤ 1.9):
  2.4 and 2.8 with nothing between jams; 0.45, 0.9 and 0 with `joltRest` 25 s. `weight.jams` stays 70. (DESIGN
  says lengthen `JOLTED` first; it is shared with the sandbox's General, so Boss Mode has its own rest instead.)
- **Pars, from the medians:** `fast` = 0.85 × skilled Normal's median: Orvane 0.85 × 216 = **184 s**, Varuun 0.85 ×
  234 = **199 s**. `slow` = 1.15 × naive Normal's median, or 480 s if lower; but naive Orvane (perfect aim, thermal
  shock after thermal shock) clears in 1:59, *faster* than skilled, which would put slow (137 s) under fast; and
  naive Varuun never clears. So **slow is 480 s for both**, the formula's cap. Easy's are ×1.2: Orvane 221 / 576,
  Varuun 239 / 576. Classic's results aren't re-scored (a result keeps its score; Classic boards take no more).
- Varuun on Easy, skilled, cleared in 56 s (his cut-apart opening, Thousand Cuts in it). The least believable clear,
  60 s, would have refused it; it is 40 s now.

Caveats as below: the bots aim perfectly and slip near-perfectly; one fight a row, and Varuun's clear time varies
(1:47 to 4:27 across the rows). The owner's playtest decides the next tuning.

**Audit, 2026-12-12 (2.22.0).** The same bots, every boss and level, with Patch's eleven boards read whole (1,037
players). Two things in `tools/boss-balance.mjs` had gone stale and are fixed: the right button is the shield since
2.20, held, and the bot pressed it for a frame (0 deflects); and The Abyss opens only held through its words since
26811b8 (1.35 s), and the bot pressed it 0.25 s, so it fizzled, kept its charge, and was pressed again all through each
opening, with Explosion never cast. Those set 2 rows above had The Abyss open and fall at once; now it stands its 6 s.

| Boss | Level | Bot | Result |
|---|---|---|---|
| Orvane | Normal | skilled (fixed) | **won 1:12, S 908**; won 1:19, A 830 |
| Orvane | Easy | skilled (fixed) | won 1:29, S 903; won 1:36, S 909 |
| Orvane | Normal / Easy | naive | won 1:26, A 817 / won 1:42, A 843 |
| Orvane | Normal / Easy | spam | lost at 45 s / lost at 2:17 |
| Varuun | Normal | skilled | won 1:10, A 804; won 1:19, A 736 (4 and 5 answers: held from S) |
| Varuun | Easy | skilled | won 0:56, A 744; won 1:11, A 819 |
| Varuun | Normal / Easy | naive | felled at 33 s / alive at 6:33, no clear (52% left) |
| Varuun | Normal / Easy | spam | lost at 36 s / lost at 2:32 |
| Hyperion | Easy | skilled (`tools/hyperion-balance.mjs`), Spear with no rest | won 33-49 s, C 285-493: 0-2 of his moves evaded |
| Hyperion | Normal / Hard | skilled, Spear with no rest | felled at 42-56 s / 23-45 s, him at 12-69% |

The boards (median, then S share): Orvane Easy 724, 14% · Normal 661, 10%; Varuun Easy 577, 2% · Normal 595, 2%;
Hyperion Easy 474, 1% · Normal 656, 7% · Hard 748, 25%. What it changed: Hyperion's Easy answers and his Spear's rest,
and the score's band (above). What it left: Orvane's and Varuun's pars. Their clears are now well inside `fast`, so
time no longer tells them apart, but stricter pars would put every new score under the 300-odd already on those
boards; Varuun's S stays rare (a quick clear has 4 or 5 answers of the 6 it asks).

**Classic (Sprint 1).** Real-time fights through the game's own inputs, the bot mortal, with the final tuning (1.6× and 0.25 for Mahoraga).

| Boss | Bot | Result |
|---|---|---|
| Orvane | skilled (slips on the glint, counters, frost then fire, Cleave, the resting spells, the Void in an opening) | **won in 1:47, S 897**: 17 answers, 49 damage taken, 5 breaks, 2 holds at a phase floor |
| Orvane | spam (the Void, Cleave, Explosion on cooldown, nothing else) | **lost at 21 s**: no clear, no grade |
| Mahoraga | skilled (dodges as his blow is due, varied elements, jams the turning wheel, Shrine in an opening) | no clear in 6.5 min: **1% left**, 3 holds |
| Mahoraga | spam (the Shrine and Cleave, nothing else) | **lost at 37 s**: one cut, the Shrine never opened |

**Easy, and the naive player (Sprint 1, 2026-12-05).** `--bot naive`: strafes A/D (turning every 1.5 s), casts Fire (1)
and Frost (2) in turn with the button held a moment, dashes every 4 s whatever is coming, and aims perfectly; nothing
else. `--level easy` fights at Easy.

| Boss | Level | Bot | Result |
|---|---|---|---|
| Orvane | Easy | naive | **won in 1:57.8**, A 784, 223 damage, never knocked down (15 answers: frost then fire is thermal shock) |
| Orvane | Normal | naive | **won in 1:45.4**, A 786, 197 damage |
| Orvane | Easy | skilled | **won in 1:41.8, S 903**, 45 damage, 11 answers |
| Mahoraga | Easy | naive | **alive at 2:32**, no clear (he was at 56%), never knocked down, 302 damage |
| Mahoraga | Normal | naive | **felled at 1:15.8** |
| Mahoraga | Easy | skilled | **won in 1:20.3**, C 524 (one answer: held to C), 16 damage |

So the naive player outlives 60 s on Easy against both; the numbers that make it so are the falls and `hurt` 0.6. The
skilled bot, which never cleared Mahoraga on Normal in 6.5 minutes, clears him on Easy (2.2× and a 0.15 turn-heal):
Easy should be winnable by someone still learning his wheel. Against Orvane the naive pattern wins even on Normal,
because frost then fire with perfect aim is thermal shock after thermal shock; a person's aim is worse.

Caveats: the bot is a weak proxy for a person. Its Cleave severs rarely (1 in 38) and its Void Lance never fired. Its
Orvane fight is close to perfect play (7 perfect dodges, no missed slips), so a person's clear should be slower than
1:47. Against Mahoraga it should be faster than the bot's 6.5 minutes. The owner's playtest decides the next tuning.

## Left for later

- His arrival's cinematic shows the spell hand over it (as in the sandbox).
- The pars are the bots' until people play it (set 2's are from bot medians, "Balance, measured").
- Mahoraga has no perfect-dodge rule yet, so his fight counts slips instead.
- The loadouts are fixed. A choose-your-nine mode would need its own leaderboard, or the scores would stop comparing.
