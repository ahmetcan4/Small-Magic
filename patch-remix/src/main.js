import { bossLevel } from './boss-select.js';
import { createVermilion } from './vermilion.js';
import { createEarth } from './earth.js';
import { createEarth as createTitanEarth } from './earth-titan.js';
import { createConstellation } from './constellation.js';
import { createWard } from './ward.js';
import { createShield, SHIELD } from './shield.js';
import { createShieldFx } from './shield-fx.js';
import { createSteady } from './steady.js';
import { breath } from './boss-prep.js';
import { createSmite } from './smite.js';
import { createGaze } from './gaze.js';
import { createDoom } from './doom.js';
import { createZenith } from './zenith.js';
import { wireNadir } from './nadir-wire.js';
import { createRose } from './rose.js';
import { createGather } from './gather.js';
import { createLodestar } from './lodestar.js';
// Magic: a meadow, seen through the eyes of whoever is walking in it, staff in hand.
//   ?capture       no clock: window.lab.step(dt, n) advances it (for stills and films)
//   ?patch-test=1  as Patch's test opens it: it begins by itself once loaded, never pauses, and reads no controller;
//                  the rival walks about and never attacks, so whoever is walked by the test's keys is never down
//   ?nostaff       the staff is not drawn
//   ?marks         a burnt patch and a frozen one by the start
//   ?noruin        no ruin (the thing there is to break), and so no physics
//   ?duel          the duel, in place of the sandbox (the sandbox is what opens: the meadow, its spells and its buildings)
//   ?wizard        the old wizard from Mixamo (public/people/wizard.glb, MISSING_ASSETS.md) in place of the Warden
//   ?bot=0..1      how well the other wizard fights (0.2)
//   ?calm          the other wizard begins calm: he moves and never attacks
//   ?asleep        he begins still: he stands where he is and does nothing (T goes round: fights, calm, still)
//   ?nowizard      no figure: you are only an eye, as in the sandbox before the Warden
//   ?still         the rival stands still (for stills of him)
//   ?first         begins seen through your own eyes, not from behind your wizard (V changes the view)
import * as THREE from 'three';
import { createAir, SUN } from './air.js';
import { createWorld } from './meadow/world.js';
import { createStaff, createHeldBare } from './staff.js';
import { createView } from './cull.js';
import { createBudget } from './budget.js';
import { createPage } from './page.js';
import { GRADES, gradeNamed, qualityOf } from './quality.js';
import { detectMobile, classifyDeviceTier, createRefreshTracker, lockMobileViewport, createHaptics, createOrientationGuard } from './mobile.js';
import { createTouchControls } from './touch.js';
import { Walker } from './player.js';
import { Input, lockPointer } from './input.js';
import { binds } from './binds.js';
import { createBindsUi } from './binds-ui.js';
import { createSettingsUi } from './settings-ui.js';
import { createFx, SIGHT } from './fx.js';
import { createFire } from './fire.js';
import { createFlames } from './flames.js';
import { createBeam } from './beam.js';
import { createRuin, physicsFor } from './ruin.js';
import { createBlast } from './blast.js';
import { createHole } from './hole.js';
import { createTwister } from './twister.js';
import { createSpells, SPELLS, ALL_SPELLS, COLOSSUS, KEYS, CODES } from './spells.js';
import { createSound } from './sound.js';
import { createTime, CALL } from './time.js';
import { spellBar } from './hud.js';
import { DEV, devToast } from './dev.js'; // (ui/hand) the development layer
import { createBook } from './book.js';
import { loadWizard, rehearse } from './wizard.js';
import { createWarden } from './warden.js';
import { createDuel, RULES } from './duel.js';
import { duelKits, PVP_SPELLS } from './duel-kits.js';
import { createDuelKitUi } from './duel-kit-ui.js';
import { createDuelResultUi } from './duel-result-ui.js';
import { SUPPORT, SUPPORT_URL, askedEnough, supportText, supportersHtml } from './support.js';
import { createDuelChat } from './duel-chat.js';
import { createNet, invited, STAND } from './net.js';
import { createSandboxNet, probeSandboxInvite } from './sandbox-net.js';
import { createSandboxFriend } from './sandbox-friend.js';
import { createSandboxFar } from './sandbox-far.js';
import { createSandboxBossSync } from './sandbox-boss-sync.js';
import { createMenu } from './menu.js';
import { createMusic, createHymn, createAnthem, createDirge, createGazeBeats, createChant } from './music.js';
import { glyph, kindOf, padNow, axis, KINDS } from './pads.js';
import { createCleave } from './cleave.js';
import { createGiant } from './giant.js';
import { createPurple } from './purple.js';
import { createAtomic } from './atomic.js';
import { createBody as lookBody } from './mahoraga-body.js';
import { createEntities, createPlayer, aimOf } from './entities.js';
import { createMahoraga } from './mahoraga.js';
import { createStand } from './stand.js';
import { createAllyMark } from './ally-mark.js';
import { createDomain } from './domain.js';
import { createShrine } from './shrine.js';
import { createKings } from './king.js';
import { createEclipseContent } from './eclipse-content.js';
import { VERDICT_FRAMES } from './king-verdict-fx.js';
import { createGuard, GUARD } from './guard.js';
import { why, SLIP_RULES } from './why.js';
import { feelBus } from './feel/bus.js';
import { createDirector } from './feel/director.js';
import { createMotion } from './feel/motion.js'; // (feel/motion2)
import { createGym } from './feel/gym.js';
import { createIntercept } from './feel/intercept.js';
import { createFeelAnim } from './feel/anim.js'; // (feel/anim: the Warden's slips, composure, counters, gestures)
import { createPanel } from './feel/panel.js';
import { createReplay } from './feel/replay.js';
import { registerSfx } from './feel/sfx.js';
import { createVfx } from './feel/vfx.js';
// (this build's dash slips any blow, from anyone, but a red one)
SLIP_RULES.slip.default = GUARD.DODGE;
import { createKingSound } from './king-sound.js';
import { createClash } from './clash.js';
import { createWeb } from './web.js';
import { createCry } from './cry.js';
import { combatHud } from './combat-hud.js'; // (ui/combat)
import { BOSSES, loadoutOf, createBossFight, gradeOf, HYPERION_BOSS } from './boss-mode.js';
import { createLimitsHud } from './boss-limits-hud.js';
import { createOutline } from './boss-outline.js';
import { createBossUi } from './boss-ui.js';
import { createBoards } from './leaderboard.js';
import { createProfile, createCastWatch } from './profile.js';
import { createFeatToast } from './feats.js';
import { createMeButton } from './me-button.js';
import { createProfileUi } from './profile-ui.js';
import { track } from './telemetry.js';
import { createHandSwitch } from './hand-switch.js';
import { createFeedbackUi, recordError } from './feedback.js';

const q = new URLSearchParams(location.search);
// Strip transient auto-action flag (`then`) immediately once parsed so a reload during load never re-opens Play a friend / Quick match.
if (q.has('then')) { try { const u = new URL(location.href); u.searchParams.delete('then'); history.replaceState(history.state, '', u.toString()); } catch { /* not ours to change */ } }
// (a boss fought in a load of his own, at three levels: Hyperion (hyperion.js) or Erebus (erebus.js). `bossMode` is
// either; `soloId` says which)
const soloId = ['hyperion', 'erebus'].includes(q.get('boss')) ? q.get('boss') : null;
const bossMode = Boolean(soloId), erebusMode = soloId === 'erebus', level = bossLevel(q.get('level'));
let hyperion = null, erebus = null;
const mobileInfo = detectMobile(q);
let deviceTier = mobileInfo.isMobile ? 'mobile-mid' : 'desktop';
let keptQuality = 'auto', foundGrade = null;
// (how much of the meadow this machine is given: quality.js)
// (what Settings says of it, and what the game came to for itself last time, are read before anything is made)
const grade = (() => { let kept = {}; try { kept = JSON.parse(localStorage.getItem('small-magic.settings') ?? '{}'); foundGrade = localStorage.getItem('small-magic.grade'); keptQuality = kept.quality ?? 'auto'; } catch { /* nothing kept */ } return qualityOf(q, keptQuality, foundGrade, deviceTier); })();
const refresh = createRefreshTracker();
const haptics = createHaptics();
let touchCtl = null;
const capture = q.has('capture'), testing = q.has('patch-test');
// ?dev: what is there for making the game, kept from players: the rule sets (a Rules page, the keys 5 to 0 and their name
// under the round), the rival calmed or stilled with T, and Settings' menu sounds and looking about.
const dev = q.has('dev');
if (dev) document.body.classList.add('dev');
// The sandbox, unless the duel is asked for (?duel): the duel has no buildings to break, and its own spells.
// (And there is no duel without a figure to fight as. Said further down.)
let duelling = !bossMode && q.has('duel') && !q.has('nowizard');
// Boss Mode (boss-mode.js, docs/BOSS-MODE.md): ?boss=orvane or ?boss=mahoraga is a load of its own, as the duel is. A
// boss fought from the menu, with the feel director on, his fixed spells carried and nothing of them kept.
const bossAsked = !duelling && !bossMode && Object.hasOwn(BOSSES, q.get('boss') ?? '') ? q.get('boss') : null;
// (whose fight this load is, Hyperion's among them: his load is his own, but his fight is run as theirs, boss-mode.js)
const bossId = soloId ?? bossAsked;
// (the level he is fought at: ?level=easy; anything else is Normal, the fight as it always was)
const bossLevelAsked = q.get('level') === 'easy' ? 'easy' : 'normal';
// Training (feel/gym.js LESSONS): ?boss=training, a load of its own. The Gym's drills as a player has them, against a
// sparring Orvane who can't fell them, with the director on and none of its development keys.
const trainingAsked = !duelling && q.get('boss') === 'training';
// The player's profile (profile.js): told what is done here, and where. Nothing is counted of a check's or a filmed run's,
// nor of Training; a boss fight's skills are counted from its result, so of those only a domain won is told as it happens.
const profile = createProfile(), boards = createBoards(), counted = !capture && !testing && !trainingAsked;
if (counted && boards.on) {
  profile.sync(boards);
  window.patch?.addEventListener?.('playerchange', () => { boards.forget(); profile.sync(boards, true); });
}
const did = (key) => { if (counted && !duelling && !bossId) profile.skill(key); };
for (const [event, key] of [['perfectSlip', 'perfect'], ['counter', 'counters'], ['break', 'breaks'], ['thermalShock', 'thermal'], ['deflect', 'deflects']]) feelBus.on(event, () => did(key));
feelBus.on('verdict', (d) => { if (d?.name === 'broken') did('verdictBroken'); });
// What is missing from this copy, said where it is seen: one line at the foot of the page.
const lacking = [];
// (how many spells there are, in a word, wherever it is said: written in by hand it said eight, then ten, while there were eleven)
const spellsSaid = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen'][SPELLS.length] ?? String(SPELLS.length);
const lack = (text) => { lacking.push(text); const note = document.getElementById('note'); if (note) { note.textContent = lacking.join(' · '); note.hidden = false; } };
if (q.has('shot')) document.body.classList.add('shot');
const timings = {};
let mark = performance.now();
const lap = (name) => { const now = performance.now(); timings[name] = Math.round(now - mark); mark = now; };
const loading = document.getElementById('loading');
// The cover is over everything while the meadow is made, and until they begin.
const title = document.getElementById('title'), bar = document.getElementById('sigil');
if (capture) title?.remove();
let shown = true, loaded = false, told = 0.02, begun = capture, paused = false;
// (the title, where the game is a duel: the meadow is alive behind the menu, and seen from an eye that goes slowly by)
let titled = false, titleT = 0, leaveTitle = null, menuUp = false, startWaits = false;
// (a menu over a game: what is typed and moved is the menu's, not the wizard's, whether or not the game has stopped)
let deaf = false;
const titleEye = { position: new THREE.Vector3(), target: new THREE.Vector3() };
const say = (text) => { told = Math.min(0.95, told + 0.1); if (loading && !startWaits) loading.textContent = text; bar?.style.setProperty('--p', told); };
const turn = () => new Promise((resolve) => setTimeout(resolve, 0));
// If making the game fails, they are told so, and are not left looking at a circle that will never close.
let ready = false;
const failed = (e) => { if (ready || !loading?.isConnected) return; loading.textContent = 'Could not start: reload the page'; loading.classList.add('failed'); console.error('loading failed:', e?.reason ?? e?.error ?? e?.message ?? e); };
addEventListener('error', failed);
addEventListener('unhandledrejection', failed);

const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' });
// If the card drops the picture (its driver reset, or the browser taking its memory back), the game goes on unseen:
// it is said so, rather than left black. three.js asks for it back, and draws again when it comes; if it does not, a
// reload is the way on.
let glLost = false;
{
  const lost = document.createElement('div'); lost.id = 'gl-lost'; lost.hidden = true;
  const lostText = document.createElement('div');
  const reloadBtn = document.createElement('button'); reloadBtn.type = 'button'; reloadBtn.className = 'gl-reload'; reloadBtn.textContent = 'Reload';
  reloadBtn.addEventListener('click', () => location.reload());
  lost.append(lostText, reloadBtn);
  document.body.appendChild(lost);
  let longT = 0;
  renderer.domElement.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
    glLost = true;
    sharp?.clear?.();
    recordError('webgl context lost');
    console.warn('The WebGL context was lost');
    lostText.innerHTML = 'The picture was lost &middot; waiting for it to come back'; lost.hidden = false;
    clearTimeout(longT); longT = setTimeout(() => { lostText.innerHTML = 'The picture did not come back &middot; reload the page to carry on'; }, 4000);
  });
  renderer.domElement.addEventListener('webglcontextrestored', () => { glLost = false; sharp?.clear?.(); console.warn('The WebGL context came back'); clearTimeout(longT); lost.hidden = true; });
}
function baseRatio() {
  if (capture) return 1;
  let r = Math.min(devicePixelRatio, grade.ratio) * grade.scale;
  if (grade.maxPixels > 0) {
    const px = Math.max(1, innerWidth * innerHeight) * r * r;
    if (px > grade.maxPixels) r *= Math.sqrt(grade.maxPixels / px);
  }
  return Math.max(0.35, r);
}
let sharp = null;
renderer.setPixelRatio(baseRatio());
renderer.setSize(innerWidth, innerHeight);
renderer.autoClear = false;
// A browser with its hardware acceleration off draws on the processor: a frame takes seconds, and loading minutes.
// They are told what to change, at once, and nothing more is made. (?slow: go on all the same.)
{
  const gl = renderer.getContext(), named = gl.getExtension('WEBGL_debug_renderer_info');
  const card = named ? String(gl.getParameter(named.UNMASKED_RENDERER_WEBGL)) : '';
  if (!capture && !q.has('slow') && /swiftshader|llvmpipe|softpipe|software|basic render/i.test(card)) {
    if (loading) { loading.textContent = 'Turn on hardware acceleration in your browser'; loading.classList.add('failed'); }
    console.warn('drawn on the processor:', card);
    await new Promise(() => {});
  }
  // Refine mobile GPU tier BEFORE world/post creation so phones never allocate desktop 4K shadows or 4x MSAA.
  deviceTier = classifyDeviceTier(card, mobileInfo);
  if (mobileInfo.isMobile && !grade.fixed) {
    Object.assign(grade, qualityOf(q, keptQuality, foundGrade, deviceTier));
    renderer.setPixelRatio(baseRatio());
  }
}
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
// (the shadows made only every so many frames, where a machine is given less: asked for by hand, below, before each such frame)
renderer.shadowMap.autoUpdate = capture || grade.shadowEvery <= 1;
let shadowIn = 0;
document.getElementById('view').appendChild(renderer.domElement);
// Listened for from the start, not once loaded: the page may go fullscreen while the world is still being made.
const fitting = [];
const fitSize = new THREE.Vector2();
let fitW = 0, fitH = 0;
function fitView() {
  fitW = innerWidth; fitH = innerHeight;
  const wantR = baseRatio() * (sharp ? sharp.k : 1);
  if (Math.abs(renderer.getPixelRatio() - wantR) > 1e-3) renderer.setPixelRatio(wantR);
  renderer.getSize(fitSize);
  if (fitSize.x !== innerWidth || fitSize.y !== innerHeight) renderer.setSize(innerWidth, innerHeight);
  for (const fit of fitting) fit();
}
addEventListener('resize', fitView);
if (!capture) lockMobileViewport(fitView);
const orientationGuard = !capture ? createOrientationGuard({ mobile: mobileInfo, onLandscape: fitView }) : null;
// How finely the view is drawn, eased to what the card can keep up with (60 / 90 / 120 / 144 Hz aware).
// Works with EXT_disjoint_timer_query_webgl2 where available AND with frame-time hysteresis on mobile browsers (iOS/Android).
sharp = (() => {
  const base = baseRatio, fixed = capture || q.has('sharp'), MIN = mobileInfo.isMobile ? 0.55 : 0.6, STEP = 0.9;
  const gl = renderer.getContext(), timer = fixed ? null : gl.getExtension('EXT_disjoint_timer_query_webgl2');
  const queries = [];
  let k = 1, gap = 0, card = 0, seen = 0, heard = 0, since = 0, good = 0, slowFor = 0, hold = 5, upAt = -9, clock = 0, open = null, want = 0;
  // (a change is only asked for here, and made just before the next frame is drawn: changing the view's size wipes
  // it, and changed after a frame was drawn, the wiped view is what is shown, a frame of black)
  const set = (to) => { k = to; want = to; };
  const apply = () => {
    want = 0;
    renderer.setPixelRatio(base() * k);
    for (const fit of fitting) fit();
    // (what the card said of the old size says nothing of the new: it is heard afresh)
    heard = 0; slowFor = 0;
  };
  // (what the card has answered so far: its time for each frame, in milliseconds; none at all if it lost count)
  const listen = () => {
    while (queries.length) {
      const qy = queries[0];
      if (!gl.getQueryParameter(qy, gl.QUERY_RESULT_AVAILABLE)) break;
      queries.shift();
      const ns = gl.getQueryParameter(qy, gl.QUERY_RESULT);
      gl.deleteQuery(qy);
      if (gl.getParameter(timer.GPU_DISJOINT_EXT)) continue;
      const ms = ns / 1e6;
      card = heard++ ? card + (ms - card) * 0.08 : ms;
    }
  };
  return {
    get k() { return k; },
    get card() { return card; },
    clear() { open = null; queries.length = 0; },
    /** A frame is about to be drawn. */
    begin() {
      if (glLost || gl.isContextLost?.()) { open = null; queries.length = 0; return; }
      if (want) apply();
      if (!timer || open || queries.length > 6) return;
      open = gl.createQuery();
      gl.beginQuery(timer.TIME_ELAPSED_EXT, open);
    },
    /** It has been, so many milliseconds after the last. */
    judge(ms) {
      if (glLost || gl.isContextLost?.()) { open = null; queries.length = 0; return; }
      if (open) { gl.endQuery(timer.TIME_ELAPSED_EXT); queries.push(open); open = null; }
      if (fixed || !(ms > 0)) return;
      if (timer) listen();
      ms = Math.min(ms, 50); clock += ms / 1000;
      gap = seen++ ? gap + (ms - gap) * 0.06 : ms;
      since += ms / 1000; hold -= ms / 1000;
      // (not in the first seconds, while everything is built for the first time and frames are slow for that)
      if (seen < 40 || clock < 5 || since < 0.75 || (timer && heard < 30)) return;
      since = 0;
      // Adapt dynamic resolution cleanly to display target (60 / 90 / 120 Hz) while never dropping below 60 fps.
      const tgt = refresh.targetMs;
      const slowGap = Math.max(16.5, tgt * 1.24);
      const spareGap = Math.min(15.5, tgt * 1.04);
      let slow, spare;
      if (timer) {
        const cardLimit = Math.max(7.6, Math.min(15.5, tgt * 0.92));
        slow = card > cardLimit && gap > slowGap;
        spare = card / (STEP * STEP) < cardLimit * 0.85;
      } else {
        slow = gap > (mobileInfo.isMobile ? Math.max(19.5, tgt * 1.22) : 22);
        spare = gap < spareGap;
      }
      // (slow twice running, not once: a stutter is not a card that cannot keep up)
      slowFor = slow ? slowFor + 1 : 0;
      if (slowFor >= 2 && k > MIN) {
        hold = clock - upAt < 2.5 ? 20 : Math.max(hold, 8);
        set(Math.max(MIN, k * (timer ? Math.max(STEP ** 3, Math.min(STEP, Math.sqrt((tgt * 0.84) / Math.max(card, 1)))) : STEP))); good = 0;
      } else if (!slow && spare && k < 1) {
        good += 0.75;
        if (good >= 3 && hold <= 0) { set(Math.min(1, k / STEP)); good = 0; upAt = clock; }
      } else good = 0;
    },
    /** As fine as it goes, at once, at the screen's own fineness (it has changed). */
    reset(now = false) { hold = 5; good = 0; heard = 0; slowFor = 0; if (now) { k = 1; want = 0; if (!capture) renderer.setPixelRatio(base()); } else if (!capture) set(1); },
  };
})();

const scene = new THREE.Scene();
lap('start');
const air = createAir();
const world = await createWorld({ air, renderer, scene, say, turn, grade });
const camera = new THREE.PerspectiveCamera(world.fov, innerWidth / innerHeight, 0.12, world.far);
fitting.push(() => { camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); });
// ?marks: a burnt patch and a frozen one by the start, to see that the ground takes what magic will write to it
if (q.has('marks')) { world.mark(-5, 27, 4.5, 0, 1); world.mark(5.5, 26, 4.5, 1, 1); }
lap('world');
// The card is asked to build what the meadow is drawn with now, while the buildings are raised and the rest is made:
// the card builds it away from the page (KHR_parallel_shader_compile), so nothing here waits on it until the first
// frames, and by then most of it is done. (A thing first drawn before its build has landed is built there and then,
// one at a time, with the page held: on a cold cache that was half a minute of the load.)
// (and a little at a time while the main menu is up over it, so that the menu is never held: steady.js. `gentle`: this
// is such a load; a choice made in the menu ends it, for then the meadow is being waited for: `wanted`)
let gentle = false, wantNow = null;
const wanted = new Promise((resolve) => { wantNow = resolve; });
const making = createSteady({ renderer, done: gpuDone, hurry: () => !gentle || begun || startWaits });
const post = createPage(renderer, grade.samples, making);
post.fast = Boolean(grade.postFast);
// What a thing is drawn into the sun's shadow with is built by three.js only as that shadow is first drawn, and then
// one at a time with the page held. So it is asked for with the rest, as three.js will ask for it (WebGLShadowMap's
// own choice of material, side and cut-out, for each light that casts): each caster stood in for by a copy of itself
// wearing that material, built onto the page's sheet (drawn the same way: linear, untoned) under the world's lights.
const depthMade = new Map(), SHADOW_SIDE = { [THREE.FrontSide]: THREE.BackSide, [THREE.BackSide]: THREE.FrontSide, [THREE.DoubleSide]: THREE.DoubleSide };
// (`cut`: the things are cut by planes of their own)
function shadowsCompile(root, cut = false) {
  const lights = [];
  scene.traverse((o) => { if (o.isLight && o.castShadow && o.shadow) lights.push(o); });
  if (!lights.length) return Promise.resolve();
  const stands = [];
  root.traverse((o) => {
    if (!o.castShadow || !(o.isMesh || o.isLine || o.isPoints) || !o.material) return;
    for (const m of [].concat(o.material)) {
      if (!m || m.visible === false) continue;
      for (const light of lights) {
        const point = Boolean(light.isPointLight);
        let d = point ? o.customDistanceMaterial : o.customDepthMaterial;
        if (!d) {
          const own = ((cut || renderer.localClippingEnabled) && m.clipShadows === true && Array.isArray(m.clippingPlanes) && m.clippingPlanes.length !== 0) || (m.displacementMap && m.displacementScale !== 0) || (m.alphaMap && m.alphaTest > 0) || (m.map && m.alphaTest > 0) || m.alphaToCoverage === true;
          const side = m.shadowSide !== null && m.shadowSide !== undefined ? m.shadowSide : SHADOW_SIDE[m.side];
          // (one for each way it can be built: three's one material is set afresh for each thing it draws)
          const key = `${point}|${own ? m.uuid : ''}|${side}|${Boolean(m.map)}|${Boolean(m.alphaMap)}|${m.alphaTest > 0 || m.alphaToCoverage === true}|${Boolean(m.displacementMap)}|${m.clippingPlanes?.length ?? 0}|${Boolean(m.wireframe)}`;
          d = depthMade.get(key);
          if (!d) { d = point ? new THREE.MeshDistanceMaterial() : new THREE.MeshDepthMaterial(); depthMade.set(key, d); }
        }
        // (as WebGLShadowMap sets them on whichever it uses, before each drawing)
        d.visible = m.visible; d.wireframe = m.wireframe;
        d.side = m.shadowSide !== null && m.shadowSide !== undefined ? m.shadowSide : SHADOW_SIDE[m.side];
        d.alphaMap = m.alphaMap; d.alphaTest = m.alphaToCoverage === true ? 0.5 : m.alphaTest; d.map = m.map;
        d.clipShadows = m.clipShadows; d.clippingPlanes = m.clippingPlanes; d.clipIntersection = m.clipIntersection;
        d.displacementMap = m.displacementMap; d.displacementScale = m.displacementScale; d.displacementBias = m.displacementBias;
        d.wireframeLinewidth = m.wireframeLinewidth; d.linewidth = m.linewidth;
        const stand = Object.create(o); stand.material = d; stands.push(stand);
      }
    }
  });
  if (!stands.length) return Promise.resolve();
  const cast = { traverse: (f) => { for (const o of stands) f(o); }, traverseVisible() {} };
  return post.compileLate(cast, lights[0].shadow.camera, scene, cut).catch(() => {});
}
const building = [];
if (!capture) building.push(post.compile(scene, camera, null), shadowsCompile(scene));
// The meadow is ready (built, its first frames drawn, its measure found): `settled`. The King's and the General's bodies, and
// the Court, are built by the card as they will be drawn (onto the page's sheet, with their shadows: built for the
// screen, as they were, each was built again, a few seconds with the page held, the first time it was drawn). At once,
// as each is made, and hidden until it is built: a frame that draws a thing still being built waits for it, the page
// held. (The card builds what is hidden as well: three.js compile goes through everything.) In his own Boss Mode the
// fight waits for him; otherwise the first frames do (below).
let settled = false, settledThen = null;
const settledP = new Promise((resolve) => { settledThen = resolve; });
const bodyCompile = (o, cut = false) => {
  const was = o.visible;
  o.visible = false;
  return Promise.all([post.compileLate(o, camera, scene, cut), shadowsCompile(o, cut)]).finally(() => { o.visible = was; });
};

say('Taking up the staff');
await turn();
const walker = new Walker(world);
const staff = q.has('nostaff') ? null : createStaff({ air, atlas: world.atlas });
if (staff) { staff.resize(innerWidth / innerHeight); fitting.push(() => staff.resize(innerWidth / innerHeight)); }
// Wizards: the figure every player is seen as. One is your own, seen only when the view is from behind him (V);
// the other stands for another player, and for now goes through what a player does by himself, a few paces along the way.
// (the figure is the Warden, warden.js, unless the old wizard is asked for)
// (Erebus's own body (public/erebus, tools/blender/erebus); `&body=erebus` puts it on the player, to look at it)
const erebusBody = () => createWarden({ base: './erebus/erebus', mesh: 'Erebus', light: 'ErebusLight', size: 1.12 });
const wizards = q.has('nowizard') ? null : await (async () => loadWizard({ air, world, scene, ...(q.has('wizard') ? {} : await (q.get('body') === 'erebus' ? erebusBody() : createWarden())) }))().catch((e) => { console.warn('no wizard:', e?.message ?? e); return null; });
// (no wizard in this copy: then there is no duel, and it is the sandbox whole, with its spells and its buildings)
if (duelling && !wizards) {
  duelling = false;
  lack(`This version is the sandbox: ${spellsSaid} spells, and a hamlet to try them on`);
  console.info('Duel: none, since public/people/wizard.glb is not here. MISSING_ASSETS.md in the repo says what he is and how to get him. The sandbox plays as it is.');
}
// (Erebus wears a second figure, which he drives himself (night-boss.js): his own heavy one if this copy has it
// (public/people/brute.glb, MISSING_ASSETS.md), else the Warden's. `&body=wizard` asks for the Warden's on purpose)
// (a figure loaded apart from yours, so that the night he paints himself with is his alone)
// (Erebus's body: his own, on the Warden's bones (erebusBody, above); `&body=brute`, blendi's heavy Mixamo figure if this
// copy has it (MISSING_ASSETS.md: not asked for otherwise, so no load looks for a file that is not there); `&body=wizard`,
// a second Warden. Each loaded apart from the player's, for the night paints the figure it is given)
const brutes = erebusMode && wizards ? (q.get('body') === 'brute' ? await loadWizard({ air, world, scene, url: './people/brute.glb' }).catch(() => null) : null) ?? (q.get('body') !== 'wizard' ? await erebusBody().then((b) => loadWizard({ air, world, scene, ...b })).catch((e) => { console.warn('no Erebus body:', e?.message ?? e); return null; }) : null) ?? await loadWizard({ air, world, scene, ...(q.has('wizard') ? {} : await createWarden()) }).catch(() => null) : null;
// (in the sandbox there is no rival, only you: unless one is asked to stand still, to be looked at)
const other = duelling || q.has('still') ? wizards?.make() ?? null : erebusMode ? (brutes ?? wizards)?.make() ?? null : null, me = wizards?.make() ?? null;
if (other && !erebusMode) { const s = world.start; other.place(s.x + Math.sin(s.yaw) * 7, s.z + Math.cos(s.yaw) * 7, s.yaw + Math.PI); }
const drill = other && !q.has('still') && !duelling && !erebusMode ? rehearse(other, world) : null;
// (the Warden's afterimages, left behind him as he dashes)
const shades = me && wizards?.ghosts && !q.has('wizard') ? wizards.ghosts(14, '#9a5cff') : null;
if (me) me.body.visible = false;
let third = !q.has('first');
// (what the spell in hand is doing, as the staff is told it: your own wizard is told the same)
const spellNow = { colour: '#58d8ff', power: 1, circle: 0, kick: 0, threw: 0 };
if (staff) {
  const cast0 = staff.cast, tip0 = staff.tip;
  staff.cast = (colour, power, circle, kick, dt, sides) => { spellNow.colour = colour; spellNow.power = power; spellNow.circle = circle; if (kick > spellNow.kick + 0.25) spellNow.threw++; spellNow.kick = kick; cast0(colour, power, circle, kick, dt, sides); };
  // (seen from behind, a spell leaves the staff he holds, not the one before the eye)
  staff.tip = (eye, out) => (third && me ? me.held.heart(out) : tip0(eye, out));
}
const input = new Input(renderer.domElement, { pads: !capture && !testing && !q.has('nopad') });
/** The measure of quality is changed, now: by Settings, or by the game finding its frames long. */
function regrade(name) {
  if (grade.name === name) return;
  Object.assign(grade, gradeNamed(name, grade.mobile));
  ruin?.regrade?.(grade.name);
  sharp.reset(true);
  post.samples = grade.samples; post.fast = Boolean(grade.postFast); world.less(grade);
  fx?.setScale?.(grade.fxScale ?? 1);
  renderer.shadowMap.autoUpdate = capture || grade.shadowEvery <= 1; shadowIn = 0; renderer.shadowMap.needsUpdate = true;
  fitView();
}
world.less(grade);
// (what of the meadow is in the view is worked out just before each time it is drawn)
const seen = createView();
post.before = (camera) => { seen.take(camera); world.dress(seen); };
// With Settings at `auto`, the measure is found by trying: the scene as it stands is drawn ten times at a measure,
// shadows and all, each drawing waited for until the card has done it (so that is what a frame costs, whatever rate
// the screen keeps), and the quickest of the last eight is taken: a machine that has only just loaded has other
// things to do, and its frames then are longer than they will be (on a fast card, twice as long: taken by their
// average it was given less than it could draw). Over the most that measure may cost, the next down is tried (or
// the lowest at once, if it is far over). It is done afresh each visit, from the most, so a machine is never left
// with less than it can draw. Under a second on a slow machine, a tenth on a fast one.
const MOST = { high: 11.5, medium: 15 };
// (`most`: what it may cost. Once a drawing has cost no more, the rest would change nothing, and are not made)
async function costNow(most) {
  const gl = renderer.getContext(), px = new Uint8Array(4);
  let least = Infinity;
  const yieldMenu = () => new Promise((r) => requestAnimationFrame(r));
  for (let i = 0; i < 10; i++) {
    // When measuring behind the Main Menu, yield a frame between samples so cursor hovers never freeze.
    // (two: one that is all the menu's)
    if (menuEarly && !begun && !startWaits) { await yieldMenu(); await yieldMenu(); }
    const t = performance.now();
    renderer.shadowMap.needsUpdate = true;
    post.render(scene, camera, null, SUN);
    gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
    if (i >= 2) least = Math.min(least, performance.now() - t);
    if (least <= most) break;
  }
  return least;
}
// (A measure over the most is taken again a moment later, twice at most, and the quickest kept, before the next down is tried: on a cold
// load the card may still be finishing what it was asked to build, or the machine be busy with something else for a
// moment, and a frame slowed by that is not what the card can draw. A card that is slow is as slow the second time.)
let gradeFinding = false;
async function findGrade() {
  // (one at a time; and a quality chosen in Settings while it measures is the one kept: it stops at its next look)
  if (gradeFinding || !grade.auto || capture || testing || document.visibilityState !== 'visible') return false;
  gradeFinding = true;
  try { return await findingGrade(); } finally { gradeFinding = false; }
}
async function findingGrade() {
  // (always from the most: what was kept from an earlier visit is only what is drawn until this has been done)
  regrade(GRADES[0]);
  const measure = async () => {
    const most = MOST[grade.name];
    let c = await costNow(most);
    for (let again = 0; again < 2 && c > most; again++) {
      await gpuDone(); await new Promise((resolve) => setTimeout(resolve, 150));
      c = Math.min(c, await costNow(most));
    }
    return c;
  };
  let c = await measure(), i = 0;
  while (grade.auto && i < GRADES.length - 1 && c > MOST[GRADES[i]]) { i = c > MOST[GRADES[i]] * 2.6 ? GRADES.length - 1 : i + 1; regrade(GRADES[i]); if (i < GRADES.length - 1) c = await measure(); }
  if (!grade.auto) return false;
  timings.grade = `${grade.name} ${c.toFixed(1)} ms`;
  try { localStorage.setItem('small-magic.grade', grade.name); } catch { /* nowhere to keep it */ }
  return true;
}
// (ui/hand) What it chose is never said in play (UI-LANGUAGE 1: no quality notices); in the development layer it is
// said once, for four seconds, as play first begins.
const gradeNote = { at: 0, done: !DEV };
function sayGrade(now) {
  if (gradeNote.done || !begun || capture || testing) return;
  gradeNote.done = true;
  devToast(`quality ${grade.name}${grade.auto ? ' (auto)' : ''}`, 4000);
  void now;
}
// The frame rate: how many frames there were in the last half second, said twice a second, small in the top left
// corner (index.html, #fps). Only when Settings says so (SET.fps, off unless they turn it on, ?dev and ?feel too).
const fps = { el: document.getElementById('fps'), on: false, n: 0, from: 0, last: 0 };
function countFrame(now) {
  if (!fps.from) { fps.from = now; fps.n = 0; return; }
  fps.n++;
  if (now - fps.from >= 500) {
    fps.last = Math.round((fps.n * 1000) / (now - fps.from));
    if (fps.on && fps.el) fps.el.textContent = `${fps.last} fps`;
    fps.from = now; fps.n = 0;
  }
}
function showFps(on) { fps.on = Boolean(on) && !capture; fps.from = 0; if (fps.el) { fps.el.hidden = !fps.on; if (!fps.on) fps.el.textContent = ''; } }
// And as a second look, in case that could not be done (the window was not being looked at as it loaded) or was wrong:
// in the first seconds of play, each time the middle frame of fifty is long (under about forty a second) twice running,
// the measure goes down one; what it comes to is kept for the next visit. Only while the window is being looked at:
// a window behind another is slowed by the browser, and that is not the machine.
const auto = { frames: [], slow: 0, left: 0 };
function autoGrade(ms) {
  if (!grade.auto || auto.left <= 0 || document.visibilityState !== 'visible' || !document.hasFocus()) return;
  auto.left--; auto.frames.push(ms);
  if (auto.frames.length < 50) return;
  const mid = auto.frames.sort((a, b) => a - b)[25]; auto.frames.length = 0;
  if (mid <= 24) { auto.slow = 0; return; }
  if (++auto.slow < 2) return;
  auto.slow = 0;
  const i = GRADES.indexOf(grade.name);
  if (i < 0 || i >= GRADES.length - 1) { auto.left = 0; return; }
  regrade(GRADES[i + 1]); auto.left = Math.max(auto.left, 400);
  try { localStorage.setItem('small-magic.grade', grade.name); } catch { /* nowhere to keep it */ }
}

// magic: what is seen of it in the air, the fire that spreads by itself, and the spells
const fx = createFx(air, { mobile: grade.mobile });
fx.setScale(grade.fxScale ?? 1);
scene.add(fx.group);
// things to break: what is built in the meadow, standing on Patch's destruction physics. Where there is no WebGPU, none.
// (They are raised before the fire is made: nothing grows through their paving, so nothing burns there.)
say('Raising the walls');
await turn();
// On phones, running a WebGPU compute device alongside WebGL2 frequently trips Android/Chrome's GPU-process OOM or
// watchdog kill (#92); skip ruin by default on mobile unless explicitly requested via ?ruin.
const skipRuin = q.has('noruin') || duelling || (mobileInfo.isMobile && !q.has('ruin'));
const ruin = skipRuin ? null : await createRuin({ air, meadow: world, scene, fx, say, turn, slowCard: Number(q.get('slowcard')) || 1, share0: physicsFor(grade.name).share, rung0: physicsFor(grade.name).rung }).catch((e) => { console.warn('no buildings:', e); return null; });
// (what the Cleave cut off the land is stood on, with buildings or without them)
world.blockers = ruin ? (f) => { ruin.block(f); world.capBlock?.(f); } : (f) => world.capBlock?.(f);
// (and the card can take its device back mid-game: then nothing more breaks, and they are told why)
// (why the card took it back goes with any report they send: 'unknown' is a driver that started again, or the browser taking its memory)
if (ruin) ruin.onLost = (info) => { recordError(`physics device lost (${info?.reason ?? 'unknown'}): ${info?.message ?? ''}`); lack('The physics stopped: reload the page'); };
// (no WebGPU, or it failed: the meadow and the spells are all there, the buildings are not, and they are told why)
else if (!skipRuin) lack('No buildings here: this browser has no WebGPU');
lap('ruin');
const flames = createFlames(air);
scene.add(flames.mesh);
const fire = createFire({ world, air, fx, flames });
const spellsBar = spellBar(document.getElementById('spells'), SPELLS);
// (free in the meadow, what is in hand is named on a wash, to be read on bright grass; in a fight there is none)
if (!duelling && !q.get('boss')) document.getElementById('spells').dataset.free = '';
const beam = createBeam(air);
scene.add(beam.mesh);
// (the ground is dug where there are no duels: in one, both would have to see the same holes)
world.digs = !duelling && !q.has('nodig');
const blast = createBlast({ air, world, fx, fire, ruin, scene });
const hole = createHole({ air, world, fx, fire, ruin, scene });
const twister = createTwister({ air, world, fx, fire, ruin, scene });
const time = createTime({ air, world, fx, fire, ruin, blast, hole, twister, scene });
fitting.push(() => time.resize(innerHeight * renderer.getPixelRatio()));
// (the Cleave draws its stroke in the scene and runs its own instant; its sounds go to the sound, which is made further down)
// (what it says: how the Cleave is drawn; or, while the Shrine waits, how it is told which of its two)
// (and how wide it is to be, as it is vowed; and whether that is in Unlimited Void's wall or over it, if it stands)
// (ui/hand: COPY-AUDIT's words; the keys in them in <b>; the Void's overlap is shown by the barriers, not said)
let cutSay = 'Drag to cut', shrineSay = (r) => `<b>1</b> Slow &middot; <b>2</b> Fast &middot; <b>Scroll</b> Size ${r} m`;
let bookSay = `<b>Tab</b> Spellbook: all ${SPELLS.length} spells`, resetSay = { once: '<b>R</b> Reset the meadow', held: 'Hold to reset' };
const shrineTip = () => shrineSay(Math.round(shrine.size));
const giant = staff && !duelling && COLOSSUS ? createGiant({ air, world, ruin, fx, scene, wizards, heard: (what, o) => sound?.cue(what, o) }) : null;
const cleave = staff && !duelling ? createCleave({ air, world, ruin, fx, scene, camera, heard: (what, o) => sound?.cue(what, o) }) : null;
const purple = staff && !duelling ? createPurple({ air, world, ruin, fx, fire, scene, camera, heard: (what, o) => sound?.cue(what, o) }) : null;
const atomic = staff && !duelling ? createAtomic({ air, world, ruin, fx, fire, scene, camera, heard: (what, o) => sound?.cue(what, o) }) : null;
// Whoever is in the meadow and can be struck (entities.js): whoever plays, and whatever is called into it. The Ten
// Shadows call the first such thing: the Divine General, who is not theirs until they have brought him down (mahoraga.js).
const entities = createEntities();
const player = entities.add(createPlayer({ walker, heard: (what, o) => sound?.cue(what, o), why, onSlip: () => guard?.noteSlip(), exposedMult: () => (guard?.consumeExposed() ? GUARD.EXPOSED_MULT : 1) }));
why.mount(q.has('why'));
const mahoraga = staff && !duelling && !bossMode ? createMahoraga({ air, world, ruin, fx, fire, scene, camera, walker, entities, player, heard: (what, o) => { sound?.cue(what, o); if (o?.what === 'subjugated') { did('subjugated'); did('rituals'); } else if (o?.what === 'jolt' && mahoraga?.wild?.phase === 'fight') did('jams'); }, spells: { blast, hole, twister, purple, atomic, cleave, time, get ward() { return ward; }, get domain() { return domain; } }, grade, compile: bodyCompile }) : null;
const stand = spellsIn() ? createStand({ air, fx, world, ruin, entities, scene, camera, walker, heard: (what, o) => sound?.cue(what, o) }) : null;
// (whatever is theirs, known at a glance: the Warden's teal about it, ally-mark.js)
const allyMark = createAllyMark({ scene, world, entities });
// (ui/combat) where whoever plays stands on the screen, so that a great spell's name is never written over them
const cryA = new THREE.Vector3(), cryB = new THREE.Vector3();
const cry = createCry({ avoid: () => {
  if (!third) return null;
  cryA.copy(walker.feet).project(camera); cryB.copy(walker.feet).setY(walker.feet.y + 1.85).project(camera);
  if (cryA.z > 1 || cryB.z > 1) return null;
  const x = (cryA.x * 0.5 + 0.5) * innerWidth, y0 = (-cryA.y * 0.5 + 0.5) * innerHeight, y1 = (-cryB.y * 0.5 + 0.5) * innerHeight, w = Math.abs(y0 - y1) * 0.24;
  return { left: x - w, right: x + w, top: Math.min(y0, y1), bottom: Math.max(y0, y1) };
} });
const domain = spellsIn() ? createDomain({ air, world, fx, scene, camera, walker, entities, time, heard: (what, o) => sound?.cue(what, o), grade }) : null;
if (domain) { fitting.push(() => domain.resize(innerHeight * renderer.getPixelRatio())); domain.resize(innerHeight * renderer.getPixelRatio()); entities.between = (a, b) => domain.between(a, b); }
// (ui/hand) whether anything in the meadow is against whoever plays: then their hand stays out
function foeNear() { for (const e of entities.list) if (e.faction !== 'debris' && e.alive !== false && entities.hostile(player, e)) return true; return false; }
// (who the eye is kept on, X (feedback #68): the nearest boss against them within sight. Orvane as kings.js has him, with
// how high he has gone; the General and Hyperion by their chests. One on their side, or out of sight, is not)
const lockAim = new THREE.Vector3();
function bossToLock() {
  const f = walker.feet, k = kings?.lockTarget?.();
  let best = k ?? null, bd = k ? Math.hypot(k.x - f.x, k.z - f.z) : Infinity;
  for (const e of entities.list) {
    if (!e.alive || e.king || e.faction !== 'wild' || !(e.boss || e === mahoraga?.entity)) continue;
    const d = Math.hypot(e.pos.x - f.x, e.pos.z - f.z);
    if (d >= bd || d > (e.titan ? 160 : 70)) continue;
    aimOf(e, lockAim); bd = d; best = { x: lockAim.x, y: lockAim.y, z: lockAim.z, lift: 0 };
  }
  // (Hyperion's own fight has him as no entity: his chest, while he stands)
  const T = hyperion?.titan;
  if (T?.chest && hyperion.bossHud?.boss > 0 && Math.hypot(T.chest.x - f.x, T.chest.z - f.z) < bd) best = { x: T.chest.x, y: T.chest.y, z: T.chest.z, lift: 0 };
  // (and Erebus's, likewise: his chest, while he stands)
  const E = erebus?.chest;
  if (E && erebus.bossHud?.boss > 0 && Math.hypot(E.x - f.x, E.z - f.z) < bd) best = { x: E.x, y: E.y, z: E.z, lift: 0 };
  return best;
}
function spellsIn() { return Boolean(staff) && !duelling; }
// What is cut in stopped time hangs where it was cut, and falls when time moves: the Shrine's cuts, a Cleave's sheet (web.js)
const web = cleave ? createWeb({ fx, ruin, world, scene, camera, entities, player, cleave, heard: (what, o) => sound?.cue(what, o), thrift: () => grade.name.startsWith('low') }) : null;
// The Shrine (pmar's, from blendi/small-magic): a dome in which the Cleave cuts by itself, over and over (shrine.js)
// (how wide it was last vowed is kept, as the bar is: not while it is being looked into)
const shrine = cleave ? createShrine({ air, world, fx, ruin, scene, camera, cleave, web, keep: !capture && !testing, heard: (what, o) => sound?.cue(what, o), thrift: () => grade.name.startsWith('low') }) : null;
if (web) web.shrine = shrine;
// (while it waits to be called, where the wall of Unlimited Void stands is written on the ground, if it does)
if (shrine) shrine.voidAt = () => (domain?.isOpen && domain.full ? { x: domain.centre.x, z: domain.centre.z, r: domain.radius } : null);
// Unlimited Void and the Shrine open at once: they push on one another, and one has the place (clash.js)
const clash = domain && shrine ? createClash({ domain, shrine, fx, camera, time, heard: (what, o) => sound?.cue(what, o) }) : null;
if (domain) domain.clash = clash;
const spellScore = spellsIn() && !testing && !q.has('nosound') && !q.has('nomusic');
const ctx = () => sound?.ctx;
const hymn = spellScore ? createHymn({ ctx }) : null;
const anthem = spellScore ? createAnthem({ ctx }) : null;
const dirge = spellScore ? createDirge({ ctx, hit: 0, opens: 2.2, boost: 1.35 }) : null;
const gazeBeats = spellScore ? createGazeBeats({ ctx }) : null;
// (in a boss fight, boss-mode.js: each of the meadow's set strikes as its own phenomenon, for the General's wheel to
// tell apart and for each boss's scale of it, BOSS_TUNING.hits; its kind, a blow or a shock, is as it was. The sandbox
// strikes untagged, as it always did: docs, boss-loadouts DESIGN §3.2)
const tagged = (phenomenon) => (bossAsked ? phenomenon : null);
const spellCue = (what, o) => {
  hyperion?.cue(what, o);
  erebus?.cue(what, o);
  suns?.cue(what, o);
  nights?.cue(what, o);
  if (what === 'gaze' && (o?.what === 'pulse' || o?.what === 'wake')) {
    gazeBeats?.hit(o.what === 'wake' ? 0 : o.n, sound?.quiet ?? true);
    const under = entities.harm({ kind: 'blow', at: gaze.ground, r: gaze.foot, amount: 20, phenomenon: tagged('gaze'), spell: 'gaze' });
    // (and in a boss fight, what is under the eyes is pressed down: slower, and its balance the easier broken. king.js)
    if (bossAsked) for (const e of under) e.status?.pressed?.(0.6, 1.1);
    sbFriend?.sendCast({ spell: 'gaze', at: [Math.round(gaze.ground.x * 100) / 100, Math.round(gaze.ground.y * 100) / 100, Math.round(gaze.ground.z * 100) / 100] });
  }
  if (what === 'lodeBurst' && lodestar) {
    const p = new THREE.Vector3(o.x, o.y, o.z), R = lodestar.radius, h = o.heat ?? 0;
    entities.harm({ kind: 'blow', at: p, r: 1.4 * R + 5, amount: 50 + 60 * h, push: 16, spell: 'lodestar' });
    sbFriend?.sendCast({ spell: 'lodestar', at: [Math.round(p.x * 100) / 100, Math.round(p.y * 100) / 100, Math.round(p.z * 100) / 100] });
  }
  if (what === 'gatherImpact') {
    const p = new THREE.Vector3(o.x, o.y, o.z);
    entities.harm({ kind: 'blow', at: p, r: 2.1 * o.R + 6, amount: 80 + o.R * 4, push: 18, spell: 'gather' });
    sbFriend?.sendCast({ spell: 'gather', at: [Math.round(p.x * 100) / 100, Math.round(p.y * 100) / 100, Math.round(p.z * 100) / 100] });
  }
  if (what === 'smite' && o?.what === 'strike') {
    entities.harm({ kind: 'shock', at: o.p, r: 3 + 9 * o.might, amount: 40 * o.might, phenomenon: tagged('lightning'), spell: 'smite' });
    sbFriend?.sendCast({ spell: 'smite', at: [Math.round(o.p.x * 100) / 100, Math.round(o.p.y * 100) / 100, Math.round(o.p.z * 100) / 100], might: Math.round(o.might * 100) / 100 });
  }
  sound?.cue(what, o);
};
const stared = { base: null, rise: 0, view: null };
const spearTip = new THREE.Vector3(), spearGrip = new THREE.Vector3();
const spellScene = { air, world, fx, ruin, scene, fire, camera, heard: spellCue };
const gather = spellsIn() ? createGather(spellScene) : null;
// (Blue, blendi's Lodestar from blendi/small-magic: a blue star led where they look, and everything goes to it)
const lodestar = !bossMode && !bossAsked && spellsIn() ? createLodestar(spellScene) : null;
const zenith = spellsIn() ? createZenith(spellScene) : null;
// (Nadir, blendi's spell from blendi/small-magic: whoever casts it goes up, and is what comes down. Seen from outside, by
// one eye that goes with them; ?nadircut=2, in shots as a film is cut; 1, their own eyes. Not in Boss Mode: nadir-wire.js)
const nadirWire = !bossMode && !bossAsked && spellsIn() ? wireNadir({ ...spellScene, quality: () => (grade.name.startsWith('low') ? 0.45 : grade.name.startsWith('medium') ? 0.7 : 1), cuts: q.has('nadircut') ? Number(q.get('nadircut')) || 0 : 3, harm: (o) => entities.harm(o), friend: () => sbFriend, sound: () => sound, music: spellScore, ctx, like: anthem }) : null;
const nadir = nadirWire?.nadir ?? null;
const doom = !bossMode && spellsIn() ? createDoom({ ...spellScene, own: me, rival: other }) : null;
const gaze = spellsIn() ? createGaze(spellScene) : null;
const smite = spellsIn() ? createSmite(spellScene) : null;
const ward = spellsIn() ? createWard(spellScene) : null;
// (Release Recollection: the frozen garden. What it is drawn with is made once the meadow has settled, if it is carried,
// or as it is first taken up; and built by the card before it is wanted)
const rose = !bossMode && spellsIn() ? createRose({ ...spellScene, entities, player, thrift: () => Boolean(grade?.name?.startsWith('low')) }) : null;
let gardened = false;
async function warmRose() {
  if (!rose || !settled || !rose.ready() || capture) return;
  for (const m of rose.meshes) {
    await post.compileLate(m, camera, scene).then(() => shadowsCompile(m)).catch(() => {});
    if (menuEarly && !begun) await new Promise((r) => requestAnimationFrame(r));
  }
}
settledP.then(() => shieldFx?.warm()); // (built by the card before it is wanted)
settledP.then(() => { if (spells && rose && spells.bar.some((i) => SPELLS[i]?.key === 'rose')) warmRose(); });
// (its cells stop only what comes at whoever cast it: their own spells go out through it. ward.js)
if (ward) ward.oneWay = true;
// (and the Gaze is held for six beats at most there)
if (gaze && bossAsked) gaze.most = 6;
const constellation = spellsIn() ? createConstellation(spellScene) : null;
// (Earth: its courses of stone (earth.js), but in Hyperion's Boss Mode its dragons, made and tuned for him (earth-titan.js;
// ?pillars there has the courses, and ?dragons the dragons anywhere else))
const earthDragons = bossMode ? !q.has('pillars') : q.has('dragons');
const earth = spellsIn() ? (earthDragons ? createTitanEarth({ ...spellScene, dragons: true }) : createEarth(spellScene)) : null;
const vermilion = spellsIn() ? createVermilion(spellScene) : null;
if (vermilion) {
  const point = new THREE.Vector3(), ray = new THREE.Vector3();
  const enemy = () => entities.nearest(player, 100, walker.feet);
  // (in a boss fight Earth and the Constellation go after him, not his thrown slab: a slab is 'debris', mahoraga.js)
  const foe = () => {
    if (!bossAsked) return enemy();
    let best = null, bd = 100;
    for (const o of entities.list) { if (o.faction === 'debris' || !entities.hostile(player, o)) continue; const d = Math.hypot(o.pos.x - walker.feet.x, o.pos.z - walker.feet.z); if (d < bd) { bd = d; best = o; } }
    return best;
  };
  const target = () => { const o = enemy(); return o ? point.copy(o.pos).setY(o.pos.y + o.height * 0.5) : null; };
  const aimed = () => { const o = foe(); return o ? point.copy(o.pos).setY(o.pos.y + o.height * 0.5) : null; };
  vermilion.target = target;
  constellation.target = aimed;
  vermilion.hits = (a, b) => {
    const length = ray.subVectors(b, a).length();
    const hit = length > 0 ? entities.ray(a, ray.divideScalar(length), length, player) : null;
    return hit == null ? null : point.copy(a).addScaledVector(ray, hit);
  };
  vermilion.impact = (at) => entities.harm({ kind: 'shock', at, r: 2, amount: 8, phenomenon: tagged('vermilion'), spell: 'vermilion' });
  constellation.passed = (at, to, great, shot) => {
    const exclude = shot ? (shot.struckEntities ??= new Set()) : null;
    const hit = entities.harm({ kind: 'shock', at, to, r: great ? 2 : 0.5, amount: great ? 45 : 6, exclude, phenomenon: tagged('star'), spell: 'constellation' });
    for (const e of hit) exclude?.add(e);
  };
  constellation.block = (a, b) => {
    const cell = ward.between(a, b, 1);
    return cell < 0 ? null : { at: ward.where(cell, new THREE.Vector3()), n: ward.normal(cell, new THREE.Vector3()) };
  };
  earth.rival = { get present() { return Boolean(foe()); }, get feet() { return foe().pos; } };
  earth.block = (a, b) => ward.between(a, b, 3) >= 0 || domain?.between(a, b);
  earth.impact = (at) => entities.harm({ kind: 'blow', at, r: 5, amount: 24, push: 22, lift: 8, phenomenon: tagged('stone'), spell: 'earth' });
  zenith.onLand = ({ at, might, reach }) => {
    entities.harm({ kind: 'fire', at, r: reach, amount: 70 + 14 * might, spell: 'zenith' });
    sbFriend?.sendCast({ spell: 'zenith', at: [Math.round(at.x * 100) / 100, Math.round(at.y * 100) / 100, Math.round(at.z * 100) / 100] });
  };
}
const doomSaid = doom ? ['me', 'rival'].map((w) => { const e = document.createElement('div'); e.className = `said ${w}`; e.hidden = true; document.body.appendChild(e); return { w, e, text: '' }; }) : [];
const doomDark = doom ? (() => { const e = document.createElement('div'); e.id = 'doom-dark'; e.hidden = true; renderer.domElement.after(e); return e; })() : null;
const saidAt = new THREE.Vector3();
let doomHoled = false;
const chant = shrine && !testing && !q.has('nosound') && !q.has('nomusic') ? createChant({ ctx: () => sound?.ctx }) : null;
// (who its cuts hurt: whatever in it is against whoever plays. The Divine General learns them as the Cleave's: mahoraga.js)
// (pushing on Unlimited Void from outside it, whoever is inside the Void's shell is kept from its cuts: clash.js)
// (and what they do to each is gathered a few frames at a time, and given it at once: a thing that adapts is shown the
// storm, as one thing, and not each of its thousands of cuts as too little to learn from)
const storm = new Map(), STORM_FRAMES = 12, STORM_MOST = 48;
function stormFlush(o, n) { storm.delete(o); if (n > 0 && o.alive && o.takes) o.takes({ kind: 'slash', phenomenon: 'shrine', amount: n, at: o.pos, dir: new THREE.Vector3(Math.random() - 0.5, 0, Math.random() - 0.5).normalize(), push: 0, lift: 0, from: player, near: 1 }); }
if (shrine) shrine.victims = () => {
  for (const [o, g] of storm) if (++g.frames >= STORM_FRAMES || g.n >= STORM_MOST) stormFlush(o, g.n);
  const C = shrine.centre, R = shrine.radius, out = [], shut = clash?.outer ? domain.centre : null;
  for (const o of entities.list) {
    if (!o.alive || !o.takes || o === player || o.faction === 'debris' || !entities.hostile(player, o) || Math.hypot(o.pos.x - C.x, o.pos.z - C.z) > R || (shut && o.pos.distanceTo(shut) < domain.radius)) continue;
    out.push({ p: new THREE.Vector3(o.pos.x, o.pos.y + (o.height ?? 1.7) * 0.5, o.pos.z), hurt: (n) => { const g = storm.get(o) ?? storm.set(o, { n: 0, frames: 0 }).get(o); g.n += 6 * n; } });
  }
  return out;
};
// Orvane, the Ashen King (king.js): called into the meadow from the book (or ?king), and no one's. His sounds are made in the
// game's own mix once there is one (`kingSound`, below).
let kingSound = null;
// (each King's domain meets Unlimited Void through a clash of its own, the same engine as the Shrine's: clash.js; and a
// heavy blow of his breaks whoever plays' concentration: spells.js `interrupt`)
// How whoever plays slips a blow (guard.js): Shift's dash, taken
// just before a blow lands. Whatever strikes them asks it first (the Ashen King's blows do).
const guard = createGuard({ player });
let lockOn = false, lockAir = 0;
const kings = staff && !duelling && !bossMode ? createKings({ guard, air, world, renderer, ruin, fx, fire, scene, camera, walker, entities, player, spells: { blast, hole, twister, purple, atomic, cleave, time, shrine, get cast() { return spells?.cast; }, get bolts() { return spells?.bolts ?? []; }, turnAside: (bolt, way) => spells?.turnAside?.(bolt, way) }, mahoraga, domain, cry, grade, compile: bodyCompile, draw: (things) => post.drawOnly(scene, camera, things), breathe: making.breathe, sfx: { cue: (w, o) => kingSound?.cue(w, o), stop: () => kingSound?.stop() },
  makeClash: (contender) => (domain ? createClash({ domain, shrine: contender, fx, camera, time, heard: (what, o) => { sound?.cue(what, o); if (o?.what === 'won' && o.by === 'void' && counted) profile.skill('clashes'); } }) : null), interruptPlayer: () => spells?.interrupt?.() }) : null;
if (domain && kings) {
  const theShrine = clash;
  domain.clash = {
    get active() { return Boolean(theShrine?.active) || kings.clashActive; },
    push(side) { let r = false; if (theShrine?.active) r = theShrine.push(side) || r; for (const k of kings.all()) if (k.clashEngine?.active) r = k.clashEngine.push(side) || r; return r; },
    concede() { theShrine?.concede(); for (const k of kings.all()) k.clashEngine?.concede(); },
  };
}
{ const was = world.blockers; world.blockers = (f) => { was?.(f); entities.block(f); if (f === walker.feet) domain?.block(f, hop.t > 0); }; }
// Your life (ui/combat: src/combat-hud.js, a teal hairline low on the left, only while it is not full or something
// is against you), and the edges of the view red a moment when you are struck (not while felled: the fall drains the
// world instead). A fall to Orvane that ends the fight offers to call him again, at once.
const combat = duelling ? null : combatHud();
// (in Boss Mode a fall is the end of the fight, and the result says what next)
if (combat) { combat.camera = camera; combat.retry = bossAsked ? null : () => { retryKing = true; }; combat.early = Boolean(bossAsked); combat.steady = Boolean(bossAsked) || trainingAsked; }
// (ui/playtest 2026-12-04: Mahoraga at their side has his bar under their life, and against them his chips in his own
// HUD: combat-hud.js, "an ally at your side", "Mahoraga against them")
if (combat && mahoraga) { combat.ally = mahoraga.ally; combat.foe = mahoraga.wild; }
// (his band and lines, the spell's name and the open fan yield to his hands, head and body when they come up under them:
// docs/UI-INTEGRATION.md 5. A boss of another kind gives its own points the same way.)
if (combat && kings) {
  // (a bone the rig no longer has, should it change, is left out from then on, never a throw a frame)
  const LIMBS = ['LHand', 'RHand', 'Head', 'Hips', 'LFoot', 'RFoot'], at = LIMBS.map(() => new THREE.Vector3()), out = LIMBS.map(() => null), gone = new Set();
  combat.keepClear = () => {
    const k = kings.first; if (!k || k.phase === 'idle') return null;
    for (let i = 0; i < LIMBS.length; i++) { out[i] = null; if (gone.has(i)) continue; try { out[i] = k.limb(LIMBS[i], at[i]); } catch { gone.add(i); } }
    return out;
  };
}
let retryKing = false;
const lifeShow = (() => {
  const hurt = document.getElementById('hurt');
  if (!combat) return null;
  let hitsWas = 0, red = 0;
  return (dt) => {
    const k = Math.max(0, Math.min(1, player.life / player.most)), want = entities.list.some((e) => e.faction !== 'debris' && entities.hostile(player, e));
    const K = kings?.first, lost = Boolean(K && K.seq === 'leave');
    combat.you(k, { felled: player.felled, since: player.since, fight: want, lost });
    if (retryKing && kings && kings.phase === 'idle' && !player.felled) { retryKing = false; kings.summon(walker.feet, walker.yaw, { skip: true }); }
    if (player.hits !== hitsWas) { hitsWas = player.hits; red = 1; haptics.heavy(); }
    red = player.felled ? 0 : Math.max(0, red - dt * 1.8);
    if (hurt) hurt.style.opacity = red.toFixed(3);
  };
})();
// Which spells the staff carries, and on which keys (the bar), is the player's to choose, and is kept from one visit
// to the next, by the names the spells go by in the code.
const keptBar = !capture && !testing && !bossAsked && !trainingAsked, barKey = erebusMode ? 'small-magic.bar.erebus' : bossMode ? 'small-magic.bar.boss' : 'small-magic.bar';
// (in Boss Mode, the boss's own nine, whatever they carry otherwise; and what they carry otherwise is left as it was kept)
// (Training, his sparring: Orvane's own nine, as his fight carries them, on the keys his fight has them on)
let carried = bossAsked ? loadoutOf(bossAsked) : trainingAsked ? loadoutOf('orvane') : null;
try { const kept = keptBar ? JSON.parse(localStorage.getItem(barKey) ?? 'null') : null; if (Array.isArray(kept)) carried = kept.map((id) => SPELLS.findIndex((s) => s.key === id)).filter((i) => i >= 0); } catch { /* nothing kept */ }
const onBar = (bar) => { spellsBar.set(bar); book?.set(bar); if (keptBar) try { localStorage.setItem(barKey, JSON.stringify(bar.map((i) => SPELLS[i].key))); } catch { /* nowhere to keep it */ } };
// The book of spells (book.js): the wizard's notebook, with his list of every spell there is, his study of the one
// pointed at, and those carried hanging from it on ribbons. Opened by Tab (or touchpad / View on a pad); its sounds
// are a menu's. It is the sandbox's, as the spell bar is. While it is up the number keys and the wheel are its own,
// not the spells' (`own`).
let bookSounds = 'paper', book = null, wheelHeld = false;
// (the keys spells are on, as they are said in a line; and the key one spell is on now, or its name if it is on none)
const keysSaid = () => { const n = spells?.bar.length ?? 0; const ls = binds.slotLabels().slice(0, n); if (ls.every((l, i) => l === String(i + 1))) return n > 11 ? '1 to 0, - and =' : n > 10 ? '1 to 0 and -' : n > 9 ? '1 to 0' : `1 to ${n}`; return ls.join(', '); };
const keyOf = (key) => { const i = SPELLS.findIndex((s) => s.key === key), slot = spells?.bar.indexOf(i) ?? -1; return slot >= 0 ? (binds.slotLabels()[slot] ?? KEYS[slot]) : SPELLS[i]?.name ?? ''; };
const spells = staff && !duelling ? createSpells({ world, air, fx, fire, staff, beam, ruin, blast, hole, twister, time, cleave, giant, gather, lodestar, zenith, nadir, doom, gaze, smite, ward, constellation, earth, vermilion, purple, atomic, mahoraga, rose, domain, shrine, clash, web, kings, entities, camera, walker, dom: renderer.domElement, carried, onBar, own: () => !solo()?.outcome && !book?.shown && !paused && !menuUp && !deaf, gate: bossId ? (k, quiet) => bossFight?.allows(k, quiet) ?? true : null, onSelect: (i) => { spellsBar.select(i); book?.show(i); if (SPELLS[i]?.key === 'rose') warmRose(); ({ gather: hymn, zenith: anthem, doom: dirge, gaze: gazeBeats, shrine: chant })[SPELLS[i]?.key]?.ready(); } }) : null;
const eclipseContent = spells && !duelling ? createEclipseContent({ scene, world, walker, me, entities, ruin, spells, dom: renderer.domElement }) : null;
if (spells) { spellsBar.set(spells.bar); book = createBook({ box: document.getElementById('book'), spells: SPELLS, bar: spells.bar, keys: binds.slotLabels(), per: Number(q.get('leaf')) || undefined, runes: world.atlas?.image, glCircle: !mobileInfo.isMobile, tie: (slot, i) => spells.carry(slot, i), heard: (what) => sound?.cue('menu', { what: what === 'open' ? 'move' : what, set: bookSounds }) }); binds.onChange(() => book?.setKeys(binds.slotLabels())); }
spellsBar.select(spells?.selected ?? 0);
// (what the book gives back is taken up, if it is not in hand already: -1 is nothing chosen)
const takeUp = (i) => { if (spells && i >= 0 && i !== spells.selected) spells.select(i); };
fitting.push(() => post.resize());
let bookW = innerWidth, bookH = innerHeight;
fitting.push(() => { if (innerWidth !== bookW || innerHeight !== bookH) { bookW = innerWidth; bookH = innerHeight; book?.resize(); } });
lap('staff');

// Sound. A film of the game is made with no clock and no sound card: then the sound is worked out alongside, frame by
// frame, only when it is asked for (?capture&sound=<seconds>).
// (If a browser will not make it, the game is played without: it is never a reason not to load.)
let onQuiet = null;
const sound = q.has('nosound') || (capture && !q.get('sound')) ? null : (() => { try { return createSound({ offline: capture ? Number(q.get('sound')) : 0, latency: q.get('latency') ?? (q.has('gym') ? 'balanced' : 'playback') }); } catch (e) { console.warn('no sound:', e); return null; } })();
kingSound = sound ? createKingSound({ sound, camera }) : null;
// The feel director, and the Gym (src/feel/): ?gym opens the Gym; ?feel turns the director on in an ordinary fight.
// Off (as made), the fight feels as it always did: nothing of the director runs.
const feelFull = Boolean(kings) && Boolean(spells) && (q.has('gym') || q.has('feel') || Boolean(bossAsked) || trainingAsked);
// (WuWa overhaul: in the open meadow too, the director answers a fight with Orvane, its dodge, counter and break: made
// whenever he can be called, switched on only while he is fought (below, each frame), so ordinary play and its dash are
// as they always were; not the Verdict's bare practice page, ?verdict, whose contract is checked without it)
const feelOn = Boolean(kings) && Boolean(spells) && (feelFull || !q.has('verdict'));
// (the director's own tools, its tuning panel and replay, are for ?gym / ?feel: in a boss fight a player has the director, not its keys)
const feelDev = feelFull && (q.has('gym') || q.has('feel'));
const director = createDirector({ sound, why });
// (the feel lab's sound kit, src/feel/sfx.js: its cues are only played by the director, which is off outside ?gym/?feel)
const feelSfx = registerSfx(director, sound);
if (feelFull) director.enable(true);
let skipDraw = false;
// (the interception verbs, an experiment of the Gym and ?feel: a gust turns his Rends and shards, G wards, the Cleave severs)
// (in a boss fight, and in Training, the Ward spell's own cells meet them: set just as one arrives, it goes back; and the
// hidden G ward is not there in a boss fight, a key nobody is told of. ?feel and ?gym keep it, and Training)
// (the shield, on the right button whatever is in hand: shield.js. In the meadow, alone or with a friend, in Orvane's fight
// and in Training; the General's fight and Hyperion's are balanced without it, and the button is there what it was)
const shieldFx = spells && !duelling && !bossMode && (!bossAsked || bossAsked === 'orvane') ? createShieldFx({ scene, fx, heard: (what, o) => sound?.cue(what, o) }) : null;
const shieldSeen = { centre: new THREE.Vector3(), far: null }, shieldWay = new THREE.Vector3(), shieldFrom = new THREE.Vector3();
const shieldLook = () => shieldWay.set(Math.sin(walker.yaw), 0, Math.cos(walker.yaw));
const shield = shieldFx ? createShield({ say(what, o) {
  const way = o?.way ?? shieldLook();
  if (what === 'raise') { shieldFx.at(shieldSeen.centre.copy(walker.feet).setY(walker.feet.y + 1.1)); shieldFx.raise(way); tell('shield'); }
  else if (what === 'break') { shieldFx.shatter(); haptics.heavy(); }
  else if (what === 'lower') shieldFx.lower();
  else { shieldFx.struck(way, what === 'perfect'); if (what === 'perfect') haptics.parry(); else haptics.tap(); }
  shieldSeen.far?.(what, { way: { x: way.x, y: way.y, z: way.z }, k: shield.k });
} }) : null;
let shieldCast = false; // (whether the cast button was down last frame: a fresh press of it brings the shield down)
if (shield) player.guarded = (h) => {
  const c = shieldSeen.centre.copy(walker.feet); c.y += 1.1;
  // (from where it came: a place on the ground is whoever stands there, struck from as high as their chest)
  const from = shieldFrom.copy(h.at ?? c); if (from.y < c.y) from.y = Math.min(c.y, from.y + 1.1);
  if (from.distanceToSquared(c) < 0.04 && h.dir) from.copy(c).sub(h.dir);
  if (ward && ward.between(from, c, Math.min(3, Math.max(0.5, h.amount / 10))) >= 0) return 0;
  return shield.meet(h.amount, { way: shieldWay.copy(from).sub(c).normalize() });
};
const intercept = feelFull || (shield && kings) ? createIntercept({ kings, spells, walker, fx, ward, shield, keys: feelFull && !bossAsked, verbs: feelFull }) : null;
intercept?.mount();
const gym = feelFull && (q.has('gym') || trainingAsked) ? createGym({ kings, spells, walker, world, player, director, why, sound, fire, intercept, reset: () => resetMeadow(), training: trainingAsked, own: () => !paused && !menuUp && !deaf }) : null;
const feelPanel = feelDev ? createPanel({ director, here: () => ({ at: walker.feet.clone(), player: walker.feet.clone(), foe: kings?.first?.entity?.pos?.clone() ?? null, king: kings?.first ?? null }), anim: () => feelAnim }) : null;
gym?.mount();
// (the Gym's tools for looking at a moment: / the last 2 s again at 0.25×; ; the whole Gym at 0.25×, 0.1×, as it is;
// ' flips the drill's moment between its A and B variants. feel/replay.js, feel/panel.js)
const feelReplay = feelDev ? createReplay({ director, source: renderer.domElement }) : null;
if (feelDev) addEventListener('keydown', (e) => {
  if (e.repeat) return;
  if (feelReplay.key(e.code)) return;
  if (e.code === 'Backslash') feelPanel.toggle(gym?.drill.moment);
  else if (e.code === 'Slash') feelReplay.toggle();
  else if (e.code === 'Semicolon') feelPanel.review();
  else if (e.code === 'Quote' && gym) feelPanel.flip(gym.drill.moment);
});
// (feel/anim: the Warden's body answers the fight, in the Gym and ?feel only)
const feelAnim = feelFull && me ? createFeelAnim({ me, walker, spells, guard, kings }) : null;
// (the feel vfx: the shapes the moments are seen as, src/feel/vfx.js; its shaders built once he is ready)
// (feel/motion2: the yaw gate, her afterimages for the eye's clearance, his shake; made before the vfx so it sees its ghosts)
const motion = feelOn ? createMotion({ director, walker, wizards, kings }) : null;
const vfx = feelOn ? createVfx({ scene, director, wizards, me, world, fx, kings, post }) : null;
const vfxWarm = vfx ? kings.whenReady?.then(() => vfx.warm(camera)) : null;
if (sound && !capture) {
  for (const what of ['pointerdown', 'mousedown', 'touchstart', 'touchend', 'keydown']) addEventListener(what, () => sound.wake());
  addEventListener('keydown', (e) => { if (e.repeat) return; const tag = document.activeElement?.tagName; if (tag === 'TEXTAREA' || tag === 'INPUT' || bindsUiListening?.()) return; if (binds.matches('mute', e.code)) { sound.quiet = !sound.quiet; onQuiet?.(sound.quiet); chant?.setQuiet(sound.quiet); (hyperion ?? erebus)?.setQuiet?.(sound.quiet); } });
}

// (what is thrown, he can see coming)
if (spells) mahoraga?.attach(spells);
domain?.attach({ blast, purple, atomic, cleave });
if (sound && spells) spells.hear = (what, o) => sound.cue(what, o);

// The duel: you and the other wizard, by the same rules.
const duel = duelling && me && other ? createDuel({ world, air, fx, scene, camera, walker, staff, me, other, sound, dom: capture ? null : renderer.domElement, view: () => third, skill: q.has('bot') ? Math.min(1, Math.max(0, Number(q.get('bot')))) : 0.2, calm: q.has('calm') || testing, asleep: q.has('asleep'), dev, set: q.get('rules') ?? 'duel', kit: duelKits.kit, botMode: q.has('calm') || testing ? 'classic' : duelKits.botMode }) : null;
const updateDuelHint = () => {
  if (!duel) return;
  const h = document.getElementById('hint');
  if (!h) return;
  const k = duelKits.kit;
  const prim = k.primary === 'fire' ? 'Left click throws fire, hold for more' : `Left click casts ${PVP_SPELLS[k.primary].name}`;
  h.innerHTML = `${binds.moveLabel()} move &middot; ${binds.label('jump')} jumps, again in the air &middot; ${binds.label('dash')} dashes, upward with ${binds.label('jump')}<br>${prim} &middot; Right click wards &middot; ${binds.label('wall')} ${PVP_SPELLS[k.utility].name} &middot; ${binds.label('drop')} or Middle click ${PVP_SPELLS[k.heavy].name} &middot; ${binds.label('allyAttack')} ${PVP_SPELLS[k.control].name} &middot; Enter chats${dev ? ` &middot; ${binds.label('time')} calms or stills the rival` : ''} &middot; ${binds.label('view')} view &middot; ${binds.label('pause')} pauses &middot; H hides this${dev ? '<br>5 6 7 8 9 0 change the rules' : ''}`;
};
if (duel) {
  duelKits.onChange(() => { duel.setKit(duelKits.kit); duel.setBotMode(duelKits.botMode); updateDuelHint(); });
  binds.onChange(() => { duel.setKit(duelKits.kit); updateDuelHint(); });
}
// Another player to fight, where the game is played on Patch (net.js); what the page does about it is said further down.
let onNet = null, onSbNet = null, onSbChat = null, onSbState = null, sbFar = null;
let varuunTold = false; const varuunAt = new THREE.Vector3(); // (the mark at Varuun's coming blow: told once a blow)
const net = duel ? createNet({ duel, onChange: (s) => onNet?.(s) }) : null;
const sandboxMulti = !duel && !bossAsked && !bossMode && !trainingAsked && Boolean(spells) && !capture && !testing;
const sbNet = sandboxMulti ? createSandboxNet({ onChange: (s) => { onSbNet?.(s); sbFar?.onNet(); }, onMessage: (m) => { if (!sbFar?.onMessage(m)) sbFriend?.onMessage(m); } }) : null;
// (the friend's great spells, played here as they are, and this page's said to them: sandbox-far.js)
sbFar = sbNet ? createSandboxFar({ net: sbNet, air, world, fx, fire, ruin, scene, camera, sound, time, atomic, blast, hole, twister,
  // (every spell of this page's, for sandbox-far's files in src/far/: theirs are watched, and played again on the friend's page)
  mods: { spells, cleave, purple, gather, lodestar, zenith, nadir, doom, gaze, smite, ward, shieldSeen: shield ? shieldSeen : null, rose, constellation, earth, vermilion, domain, shrine, walker, player, entities, me, other, warmRose },
  friend: () => sbFriend }) : null;
const sbFriend = sbNet ? createSandboxFriend({
  net: sbNet, wizards, world, entities, player, walker, camera, fx, fire, ruin, sound, spellNow, spells, far: sbFar,
  onChat: (kind, text) => onSbChat?.(kind, text),
  onState: () => onSbState?.(),
  bodyNow: () => ({ yaw: walker.yaw + turnTo.off * turnTo.k, lean: leanOf(), stance: stanceNow(), sign: mahoraga?.sign ?? 0, threw: spellNow.threw, pours: Boolean(SPELLS[spells?.selected ?? 0]?.pour), striking: Boolean(stand?.striking), holdsTime: time.stopped && !time.farOn, down: player.felled || player.knocked }),
  theirStance: () => (time.farOn ? worldStance(farStand) : null),
  onReset: () => resetMeadow(),
}) : null;
// (Time Stop, as the friend calls it: the gold burns up round them, where they stand, and not round whoever plays here)
const farStand = sbFriend && stand ? createStand({ fx, ruin, entities, scene, camera, heard: (what, o) => sound?.cue(what, o),
  walker: { get feet() { return sbFriend.friendPos; }, get yaw() { return sbFriend.friendYaw; } },
  aim: (out) => { const y = sbFriend.friendYaw, p = sbFriend.friendPitch; out.set(Math.sin(y) * Math.cos(p), Math.sin(p), Math.cos(y) * Math.cos(p)); } }) : null;
if (spells && sbFriend) {
  const sbDir = new THREE.Vector3(), sbTo = new THREE.Vector3();
  spells.onCast = (ev) => {
    sbFriend.sendCast(ev);
    if (!sbFriend.pvp || !sbFriend.hasFriendPose) return;
    if (ev.spell === 'explosion' && ev.phase === 'fire' && ev.at) {
      sbFriend.hitCheck({ spell: 'explosion', at: sbTo.set(...ev.at), r: 14, amount: 90, push: 22, lift: 10 });
    } else if (ev.spell === 'cleave' && ev.p && ev.d) {
      sbDir.set(...ev.d).normalize();
      sbTo.copy(sbFriend.friendPos).sub(new THREE.Vector3(...ev.p));
      const dist = sbTo.length();
      if (dist < 24 && dist > 0.2 && sbTo.divideScalar(dist).dot(sbDir) > 0.72) {
        sbFriend.hitCheck({ spell: 'cleave', at: sbFriend.friendPos, r: 2.5, amount: 30, push: 14, lift: 4 });
      }
    } else if (ev.spell === 'purple' && ev.p && ev.d) {
      const origin = new THREE.Vector3(...ev.p);
      sbDir.set(...ev.d).normalize();
      const proj = sbTo.copy(sbFriend.friendPos).sub(origin).dot(sbDir);
      if (proj > 0 && proj < 50) {
        const near = origin.addScaledVector(sbDir, proj);
        sbFriend.hitCheck({ spell: 'purple', at: near, r: 5.5, amount: 85, push: 22, lift: 7 });
      }
    } else if (ev.spell === 'atomic' && ev.at) {
      sbFriend.hitCheck({ spell: 'atomic', at: sbTo.set(...ev.at), r: 18, amount: 95, push: 24, lift: 10 });
    } else if (ev.spell === 'rose' && ev.at) {
      const rel = ev.phase === 'release';
      sbFriend.hitCheck({ spell: 'rose', at: sbTo.set(...ev.at), r: rel ? 28 : 14, amount: rel ? 75 : 22, push: 8, lift: 3 });
    } else if (ev.spell === 'shrine' && ev.at) {
      sbFriend.hitCheck({ spell: 'shrine', at: sbTo.set(...ev.at), r: shrine?.radius ?? 16, amount: 32, push: 6, lift: 2 });
    }
  };
}
// (a boss called in a friend's meadow, seen and fought on both pages: whoever called him owns him, the other page draws
// him from what it is told, and its blows on him are counted where he is. sandbox-boss-sync.js; its `sb:boss*` go there)
const sbBoss = sbFriend ? createSandboxBossSync({ net: sbNet, friend: sbFriend, kings, mahoraga, suns: () => suns, wakeSuns, nights: () => nights, wakeNights, entities, player }) : null;
if (sbBoss) { const toFriend = sbFriend.onMessage; sbFriend.onMessage = (m) => (typeof m?.k === 'string' && m.k.startsWith('sb:boss') ? sbBoss.onMessage(m) : toFriend(m)); }
let duelChat = null, sbChat = null;
if (duel) { document.getElementById('spells').hidden = true; updateDuelHint(); }

// The one clock. Everything that moves is a function of it; `pace` is how fast it runs (1 as a rule).
const clock = { pace: 1 };
let padCast = false, vowFor = 0;
let free = null;
let shaking = 0;
// (Settings' Screen shake and Flashes, from blendi's Small Magic 2.9.8, for those who find it a lot. `shake`: so many
// times the eye's shaking, the Cleave's blows and the feel director's kicks, 0 none. `white`, `blaze`: how much of a
// view gone white or blazing is kept; `mix`: how far an instant of ink, the Cleave's and the nova's frames and stopped
// time's negative take the picture's place. Full is the game as made. `?shake=`, `?flashes=` (full, less, off): for trying.)
const SHAKES = { full: 1, less: 0.4, off: 0 }, FLASHES = { full: { white: 1, blaze: 1, mix: 1 }, less: { white: 0.3, blaze: 0.5, mix: 0.55 }, off: { white: 0, blaze: 0, mix: 0 } };
const steady = { shake: SHAKES[q.get('shake')] ?? 1, flash: FLASHES[q.get('flashes')] ?? FLASHES.full };
const kingShockAt = new THREE.Vector3(), blastAt = new THREE.Vector3(), behind = new THREE.Vector3(), anchor = new THREE.Vector3(), feelLag = new THREE.Vector3(), feelBack = new THREE.Vector3(), eyeAt = { position: new THREE.Vector3() }, eyeWay = new THREE.Vector3();
// The sandbox put back as it was: the buildings raised again, every tree standing, the ground unburnt and unfrozen,
// the earth untorn, no fire anywhere, nothing in the air. Whoever plays stays where they stand. (R, or the top button held.)
const state0 = world.state.data.slice(), woods0 = world.trees.map((t) => (t ? [t.burnt ?? 0, t.frost ?? 0] : null));
// (ui/hand) What they are told, one thing at a time and only when it is wanted (UI-LANGUAGE 1). A first play: three
// lines in turn, each until it is done (or `FIRST_FOR` s of it shown): cast, change spell, the Spellbook. Then R, once
// the meadow has taken a beating; and once, after their first reset or four minutes in the meadow, where the boss fights
// begin. The Cleave's "Drag to cut" until the first cut; the Shrine's choice while it is being made; a pad's reset while
// it is held. Nothing taught while something is against them, and none of it in Boss Mode or the duel. Low on the left,
// over a feathered ink wash, clear of the figure and of the hand. (What is done is kept in small-magic.told.)
const promptEl = document.getElementById('prompt');
const toldOnce = (() => { try { return keptBar ? JSON.parse(localStorage.getItem('small-magic.told') ?? '{}') : {}; } catch { return {}; } })();
const tell = (what) => { if (what === 'reset') prompt.didReset = true; if (toldOnce[what]) return; toldOnce[what] = 1; if (keptBar) try { localStorage.setItem('small-magic.told', JSON.stringify(toldOnce)); } catch { /* nowhere to keep it */ } };
const promptsOn = Boolean(promptEl) && !duel && Boolean(spells) && !capture && !bossAsked && !bossMode && !trainingAsked;
// (how time is let go again is said wherever it can be stopped, a boss fight too: the key is the same whatever is in hand)
const timeSaid = Boolean(promptEl) && !duel && Boolean(spells) && !capture;
const prompt = { html: '', g: -1, playing: 0, on: null, shown: 0, gap: 0, at: -1, didReset: false, lockFor: 0 };
// (whoever opened the book before these lines were made has cast and changed spell already)
if (toldOnce.book) toldOnce.cast = toldOnce.change = 1;
// (in order; how long into play each may first be said, s; and the most it is said for, s)
const FIRST = ['cast', 'change', ...(shield ? ['shield'] : []), 'book'], FIRST_AFTER = { cast: 1.5, change: 0, shield: 0, book: 0, reset: 0, bosses: 0 }, FIRST_FOR = { cast: 15, change: 15, shield: 12, book: 15, reset: 6, bosses: 9 };
let timeSay = '<b>T</b> Start time again', castSay = '<b>Left click</b> Cast', changeSay = '<b>1–9</b> or <b>Scroll</b> Change spell', shieldSay = 'Hold <b>Right click</b> Shield', bossesSay = `<b>P</b> Menu, then <b>Bosses</b>: start with ${HYPERION_BOSS.name} on Easy`;
const SAY = { cast: () => castSay, change: () => changeSay, shield: () => shieldSay, book: () => bookSay, reset: () => resetSay.once, bosses: () => bossesSay };
function sayPrompt(dt, hold) {
  // (time stopped, its flourish over: how it is let go, for as long as it stands. Not where it goes on by itself: Hyperion's fight)
  // (time the friend stopped is theirs to start again: nothing is said of the key here)
  const held = time.stillFor > 1.4 && !time.going && !time.only && !time.farOn ? timeSay : '';
  // (a boss against them, and they have never kept the eye on one: how, for a few seconds, a boss fight too)
  const lockSaid = !lockOn && !toldOnce.lock && prompt.lockFor < 8 && begun && !paused && !menuUp && !book?.shown && bossToLock() ? (touchCtl?.active ? 'Tap <b>Lock</b> to lock on' : `<b>${binds.label('lock')}</b> Lock on`) : '';
  if (lockSaid) prompt.lockFor += dt;
  if (!promptsOn) return showPrompt(begun && !paused && !menuUp && !book?.shown ? held || lockSaid : '', 0);
  if (book?.shown) tell('book');
  if (cleave?.phase === 'strike') tell('cut');
  // (each is done by doing it, whenever it is done, whichever is being said)
  if (begun && spells.down) tell('cast');
  if (begun && prompt.at !== spells.selected) { if (prompt.at >= 0) tell('change'); prompt.at = spells.selected; }
  let html = '';
  if (begun && !paused && !menuUp && !book?.shown) {
    prompt.playing += dt;
    const next = FIRST.find((k) => !toldOnce[k]) ?? (!toldOnce.reset && !toldOnce.resetSaid && spells.threw >= 12 ? 'reset' : !toldOnce.bosses && (prompt.didReset || prompt.playing > 240) ? 'bosses' : null);
    // (a breath between one line and the next)
    if (next !== prompt.on) { if (prompt.on) prompt.gap = 1.2; prompt.on = next; prompt.shown = 0; }
    prompt.gap -= dt;
    if (shrine?.phase === 'choose') html = shrineTip();
    // (only with the Cleave in hand: its brush out under anything else is not theirs to draw)
    else if (cleave?.phase === 'aim' && !toldOnce.cut && SPELLS[spells.selected]?.key === 'cleave') html = cutSay;
    else if (hold > 0.02) html = resetSay.held;
    else if (held) html = held;
    // (nothing taught while something is against them: the fight is theirs)
    else if (foeNear()) html = lockSaid;
    else if (next && prompt.gap <= 0 && prompt.playing > FIRST_AFTER[next]) {
      prompt.shown += dt;
      if (prompt.shown > FIRST_FOR[next]) tell(next === 'reset' ? 'resetSaid' : next); else html = SAY[next]();
    }
  }
  showPrompt(html, hold);
}
function showPrompt(html, hold) {
  if (html !== prompt.html) { prompt.html = html; if (html) promptEl.querySelector('.say').innerHTML = html; promptEl.classList.toggle('on', Boolean(html)); }
  const g = hold > 0.02 ? Math.round(hold * 50) / 50 : 0;
  if (g !== prompt.g) { prompt.g = g; promptEl.style.setProperty('--g', g); }
}
// (ui/hand) Under the name of the spell in hand: how it is cast, the first three times each is taken up (its `tip`,
// spells.js), and, at most twice a spell, why one let go too soon came to nothing (its `fizzle`). Kept in
// small-magic.taught. In Boss Mode too (it is the spell's own line, and its counts are the same); never in a capture.
// `hintPad`: how a pad's buttons are drawn, while a pad is what is in hand (main.js showDevice), else null.
let hintPad = null;
const handTips = Boolean(spells) && !capture && !testing;
const taught = (() => { try { const t = JSON.parse(localStorage.getItem('small-magic.taught') ?? '{}'); return { how: t.how ?? {}, fizzle: t.fizzle ?? {} }; } catch { return { how: {}, fizzle: {} }; } })();
const keepTaught = () => { try { localStorage.setItem('small-magic.taught', JSON.stringify(taught)); } catch { /* nowhere to keep it */ } };
const HOW_TIMES = 3, FIZZLE_TIMES = 2;
const hand = { at: -1, key: '', kind: '', left: 0, as: undefined, text: '' }, handO = { html: true, ms: 2500 };
const howSaid = (t) => (typeof t === 'string' ? t : t?.[hintPad ? 'pad' : 'keys'] ?? t?.keys ?? '').replace(/\{(\w+)\}/g, (_, k) => (k === 'B' ? (hintPad ? hintPad('r2') : 'left click') : k === 'Click' ? (hintPad ? `Press ${hintPad('r2')}` : 'Click') : k === 'click' ? (hintPad ? `press of ${hintPad('r2')}` : 'click') : hintPad ? hintPad(k) : k));
const handSays = (kind, key, s) => { hand.kind = kind; hand.key = key; hand.left = s; hand.as = undefined; handO.ms = s * 1000; };
if (spells) spells.onFizzle = (k, why = 'fizzle') => {
  if (!begun) return;
  // (Hyperion already here, or he could not be loaded: said each time, hints or none)
  if (why !== 'fizzle') { handSays(why, k, 3); return; }
  if (!handTips) return;
  const n = taught.fizzle[k] ?? 0;
  if (n >= FIZZLE_TIMES) return;
  taught.fizzle[k] = n + 1; keepTaught(); handSays('fizzle', k, 3.5);
};
function handSay(dt) {
  const loud = (hand.kind === 'refuse' || hand.kind === 'failed') && hand.left > 0;
  if (!begun || (!handTips && !loud)) return '';
  if (handTips && hand.at !== spells.selected) {
    hand.at = spells.selected;
    const s = SPELLS[hand.at], n = taught.how[s?.key] ?? 0;
    if (s?.tip && n < HOW_TIMES) { taught.how[s.key] = n + 1; keepTaught(); handSays('how', s.key, 6); } else hand.left = 0;
  }
  hand.left -= dt;
  if (hand.left <= 0) return '';
  if (hand.as !== hintPad) { hand.as = hintPad; const s = SPELLS.find((x) => x.key === hand.key); hand.text = howSaid(hand.kind === 'how' ? s?.tip : s?.[hand.kind]); }
  return hand.text;
}
// (Boss Mode: the book is sealed, so the hand says nothing of spells to be had off its keys)
if (bossAsked || bossMode) spellsBar.sealed(true);
// ?king: the shard of the burnt crown in hand; ?king=fight, 2 or 3: he is called up at once, at that point of his fight
if (!bossMode && q.has('king') && spells && kings) {
  const i = SPELLS.findIndex((x) => x.key === 'king');
  if (!spells.bar.includes(i)) spells.carry(spells.bar.length - 1, i);
  spells.select(i);
  // (fight: as he comes; 2: half his life gone, his interest up; 3: badly hurt and serious; mirror: and another of him)
  const st = { fight: [1, 0], 1: [1, 0], 2: [0.5, 0.45], 3: [0.3, 0.8], mirror: [1, 0.5] }[q.get('king')];
  if (st) kings.whenReady.then(() => { kings.summon(walker.feet, walker.yaw, { skip: true, life: st[0], mood: st[1] }); if (q.get('king') === 'mirror') kings.rival().whenReady.then((b) => b && kings.second.summon(walker.feet, walker.yaw + 2.2, { skip: true, mood: 0.5 })); });
}
// Hyperion in the meadow (sun.js, hyperion-summon DESIGN): his seal in the book (spells.js `hyperion`). Nothing of him is
// fetched until his seal is first in hand (`wakeSuns`, from the frame); then he is built while it is held. ?sun (dev): he
// is woken at once; ?sun=fight: and stands 55 m ahead, fighting.
let suns = null, sunsWaking = null;
// (what a boss of the sandbox is drawn with, built as the page will draw it: onto its sheet, and his shadow's; nothing shown for it. boss-prep.js)
const bossCompile = (o, w = scene) => Promise.all([post.compileLate(o, camera, w), shadowsCompile(o)]);
// (and drawn once, just those things, where no one sees it: what the card does at a thing's first drawing, done then)
const bossDraw = (things, w = scene) => post.drawOnly(w, camera, things);
const sunsHere = Boolean(spells) && !bossMode && !bossAsked && !duelling;
function wakeSuns() {
  if (!sunsHere || sunsWaking) return sunsWaking;
  sunsWaking = import('./sun.js').then(({ createSuns }) => {
    suns = createSuns({ air, world, scene, fx, fire, ruin, camera, renderer, walker, entities, player, spells: { blast, hole, twister, purple, atomic, cleave }, cast: spells, kings, mahoraga, time, sound, grade,
      hud: (slot, o) => combat?.boss(slot, o) ?? null, zenith, constellation, gaze, compile: bossCompile, draw: bossDraw });
    spells.suns = suns;
    return suns.whenReady;
  }).catch((e) => {
    console.error('Could not load Hyperion', e);
    suns?.clear(); suns = null; spells.suns = null; spells.sunsFailed = true;
    // (asked again a while after: taken up again, it is tried again)
    setTimeout(() => { sunsWaking = null; }, 4000);
    return null;
  });
  return sunsWaking;
}
if (sunsHere && q.has('sun')) wakeSuns().then((s) => { if (s && q.get('sun') === 'fight') s.summon({ x: walker.feet.x + Math.sin(walker.yaw) * 55, z: walker.feet.z + Math.cos(walker.yaw) * 55 }, walker.yaw + Math.PI); });
// Erebus in the meadow (erebus-meadow.js, blendi's night-boss.js): his seal in the book (spells.js `erebus`), as
// Hyperion's. Nothing of him (his body, his fight, his night) is fetched until his seal is first in hand (`wakeNights`,
// from the frame); then he is built while it is held. ?night (dev): he is woken at once; ?night=fight: and called.
let nights = null, nightsWaking = null;
const nightsHere = sunsHere, musicNow = { off: false, m: 1 };
function wakeNights() {
  if (!nightsHere || nightsWaking) return nightsWaking;
  nightsWaking = import('./erebus-meadow.js').then(({ createNights }) => {
    nights = createNights({ renderer, scene, camera, world, air, fx, walker, entities, player, me, cast: spells, time, fire, ruin, sound, grade, withMusic: spellScore,
      spells: { blast, hole, twister, purple, atomic, cleave, zenith, constellation, gaze, smite },
      hud: (slot, o) => combat?.boss(slot, o) ?? null,
      compile: bossCompile, draw: bossDraw,
      // (a frame let go between the parts of his body's making: made in the middle of play, as his seal is taken up)
      body: async () => { const b = await erebusBody(); await breath(); const w = await loadWizard({ air, world, scene, ...b, ...(q.get('staff') === '1' ? {} : { held: createHeldBare }) }); await breath(); return w.make(); } });
    nights.music = !musicNow.off; nights.musicVolume = musicNow.m;
    spells.nights = nights;
    return nights.whenReady;
  }).catch((e) => {
    console.error('Could not load Erebus', e);
    nights?.clear(); nights = null; spells.nights = null; spells.nightsFailed = true;
    setTimeout(() => { nightsWaking = null; }, 4000);
    return null;
  });
  return nightsWaking;
}
if (nightsHere && q.has('night')) wakeNights().then((n) => { if (n && q.get('night') === 'fight') n.call(walker.feet, walker.yaw); });
const wideQ = new THREE.Quaternion(), wideM = new THREE.Matrix4();
function resetMeadow() {
  if (!spells || duel) return;
  tell('reset');
  spells.reset(); shield?.clear(); shieldFx?.clear();
  stand?.clear(); farStand?.clear(); cry?.clear(); combat?.clear(); retryKing = false; allyMark.clear(); storm.clear();
  // (the feel lab's state, all of it, at once: nothing of a moment outlives the meadow it was in; GPT review, P2)
  if (feelOn) { director.clear(); vfx?.clear(); intercept?.clear?.(); feelAnim?.clear?.(); }
  time.forget();
  // (the ground first, filled where it was dug: then what stands on it is put back)
  world.unboil(); world.unbare(0);
  ruin?.reset();
  fire.reset();
  world.state.data.set(state0); world.state.touch();
  world.trees.forEach((t, i) => { if (!t || !woods0[i]) return; t.burnt = woods0[i][0]; t.frost = woods0[i][1]; t.burning = 0; t.warm = 0; t.shake = 0; world.treeChanged(t); });
  player.clear();
  guard.clear();
  hop.n = hopMax(); hop.wait = 0; hop.no = 0; hop.jumps = 0; hop.jumpGap = 9;
  suns?.clear();
  nights?.clear();
}
// The boss fight, in Boss Mode: the meadow put back, the boss called, what happens tallied, the end found (boss-mode.js)
let bossUi = null;
const bossFight = bossId && spells && (bossMode || (kings && mahoraga)) ? createBossFight({ kings, mahoraga, get hyperion() { return hyperion; }, get erebus() { return erebus; }, walker, world, player, why, spells, time, cleave, atomic, domain, shrine, twister, hole, blast, purple, earth, ward, gaze, constellation, smite, vermilion, reset: resetMeadow, onEnd: (r) => bossUi?.ended(r), refused: (k, st) => bossUi?.refused(k, st) }) : null;
// (and what of the spells is resting, spent or waiting for an opening, laid over the spell hand)
const outline = spellsIn() && (kings || mahoraga) ? createOutline() : null, OUTLINE = { orvane: 0xffb347, mahoraga: 0xffd27a };
const limitsHud = bossAsked && bossFight ? createLimitsHud({ box: document.getElementById('spells'), fight: bossFight, spells: SPELLS, caster: spells }) : null;
// (funnel telemetry, telemetry.js: where a visit goes, a few events a visit, never a frame's. The fights begun here)
const modeName = () => (duel ? 'duel' : bossMode ? soloId : bossFight ? 'boss' : trainingAsked ? 'training' : 'sandbox');
const bossBegun = (id, lv) => { if (counted) profile.begin(id, lv); track('boss_started', { boss: id, level: lv ?? 'normal', set: BOSSES[id]?.set ?? 0 }); };
// (each spell cast, for the profile: in the sandbox and in a boss fight)
let castAt = -1e9;
const castWatch = spells && counted ? createCastWatch({ spells, list: SPELLS, time, twister, cleave, atomic, domain, shrine, gather, lodestar, zenith, nadir, doom, vermilion, mahoraga, kings, suns: () => suns, nights: () => nights }, (key) => { castAt = performance.now(); profile.cast(key); }) : null;
feelBus.on('training:done', (d) => track('training_drill_done', { drill: d?.id ?? '', n: d?.n ?? 0, of: d?.of ?? 0 }));
// The sandbox has the duel's dash: the same bound on a gust, as far and as fast (duel.js, RULES.dash), upward with a
// jump held, and one to spend at a time. Shift, or the right one of a pad's four. It has no medallion: it is not a spell.
// The Warden goes otherwise: not on a gust but by the dark itself, so fast that he is left behind himself, afterimages
// of him in teal light along the way he went, a streak of it and of dusk where he passed, and a ring of it at each end.
const flight = { clock: 0, space: -9, mote: 0 }, turnTo = { k: 0, off: 0 }, orderTip = { say: '', left: 0 };
/** Whether a spell tipped them last frame (Doom's fall, Nadir's dive): the frame after it, they are stood up. */
let leanWas = false;
let dashAsked = false;
const cutSeen = {};
// (the sandbox & Orvane/Varuun keep 2 dashes; Hyperion keeps 3 quick air dashes that refund on clean evades / sun cuts)
const HOP = { most: 2, every: 1.4 };
const HYPERION_HOP = { most: 3, every: 0.85, everyEasy: 0.7, chainAfter: 0.22 };
// (Erebus's fight keeps Hyperion's dashes: three, quick, free in the air)
const solo = () => hyperion ?? erebus;
const hopMax = () => (solo() ? HYPERION_HOP.most : HOP.most);
const hopEvery = () => (solo() ? (solo().level === 'easy' ? HYPERION_HOP.everyEasy : HYPERION_HOP.every) : HOP.every);
// (the shield resting: a ring round the aim that closes as it comes ready, and is gone once it is)
const shieldRingEl = document.getElementById('shield-wait');
let shieldRingAt = -1;
function shieldRing(k) {
  const at = k >= 1 ? 1 : Math.round(k * 60) / 60;
  if (at === shieldRingAt || !shieldRingEl) return;
  shieldRingAt = at; shieldRingEl.classList.toggle('on', at < 1);
  if (at < 1) shieldRingEl.style.setProperty('--k', at);
}
const hop = { t: 0, way: [0, 0], up: 0, far: 0, wait: 0, n: HOP.most, since: 9, shade: 0, no: 0 }, HOP_COLOUR = shades ? [0.3, 0.92, 0.85] : [0.75, 0.95, 1];
const refundDash = () => { const m = hopMax(); hop.n = Math.min(m, hop.n + 1); if (hop.n >= m) hop.wait = 0; };
if (soloId === 'hyperion' && spells) {
  say('Waking Hyperion');
  await turn();
  try {
    const { createHyperion } = await import('./hyperion.js');
    hyperion = await createHyperion({ air, world, scene, fx, fire, ruin, camera, renderer, walker, spells, blast, cleave, constellation, vermilion, earth, zenith, gaze, smite, time, sound, withMusic: spellScore, level,
      dash: () => ({ left: hop.n + (hop.n < hopMax() && hop.wait > 0 ? Math.max(0, 1 - hop.wait / hopEvery()) : 0), no: hop.no }),
      onRefund: () => { refundDash(); },
      // (what of his two is resting a minute after it is cast, boss-mode.js `limits.hyperion`: shown in his sockets)
      rest: (k) => { const st = bossFight?.status(k); return st?.why === 'cool' ? st.left : 0; } });
    hop.n = HYPERION_HOP.most;
    walker.kit = RULES.move;
    time.only = 4;
    zenith.frees = true;
  } catch (e) {
    lack('Hyperion could not load. Leave to the title to try again.');
    console.error('Could not load Hyperion', e);
  }
}
// Erebus, the Night That Follows (erebus.js, night-boss.js): blendi's second boss, in his own load as Hyperion is.
if (erebusMode && spells) {
  say('The night is coming');
  await turn();
  try {
    if (!other) throw new Error('no figure for him to wear');
    const { createErebus } = await import('./erebus.js');
    erebus = createErebus({ renderer, scene, camera, world, air, fx, walker, other, mine: me, spells, zenith, blast, hole, smite, cleave, constellation, vermilion, earth, gaze, time, fire, ruin, sound, withMusic: spellScore, level,
      dash: () => ({ left: hop.n + (hop.n < hopMax() && hop.wait > 0 ? Math.max(0, 1 - hop.wait / hopEvery()) : 0), no: hop.no }),
      rest: (k) => { const st = bossFight?.status(k); return st?.why === 'cool' ? st.left : 0; },
      thrift: () => grade.name.startsWith('low') });
    hop.n = HYPERION_HOP.most;
    walker.kit = RULES.move;
    zenith.frees = true;
  } catch (e) {
    lack('Erebus could not load. Leave to the title to try again.');
    console.error('Could not load Erebus', e?.stack ?? e);
  }
}
// (Fight again: at once, here, as the others are; the page is not loaded again)
function retryHyperion() { const id = soloId ?? 'hyperion'; if (!bossFight?.can(id)) { location.reload(); return; } if (bossFight.enter(id, bossFight.level)) bossBegun(id, bossFight.level); input.hush = true; input.forget(); }
function requestReset() {
  // (a boss fight is never reset from under itself: that took the boss away and was counted a defeat. Pause has Retry)
  if (bossFight) return;
  // (in a meadow shared with a friend, it is put back for both: sandbox-friend.js)
  if (!solo()) { if (!bossMode) { resetMeadow(); sbFriend?.sendReset(); } return; }
  if (solo().outcome && bossFight?.phase !== 'after') retryHyperion();
}

function stepRing(f, big = 1) {
  for (let i = 0; i < 16; i++) { const a = (i / 16) * 6.283; fx.spawn({ kind: 7, x: f.x + Math.cos(a) * 0.5 * big, y: f.y + 0.12, z: f.z + Math.sin(a) * 0.5 * big, vx: Math.cos(a) * 3 * big, vy: 0.3, vz: Math.sin(a) * 3 * big, life: 0.45, size: [0.24, 0.3], colour: HOP_COLOUR }); }
  for (let i = 0; i < 18; i++) fx.spawn({ kind: 5, x: f.x + fx.rnd(0.3), y: f.y + 0.2 + Math.random() * 1.4, z: f.z + fx.rnd(0.3), vx: fx.rnd(5) * big, vy: 1 + Math.random() * 3, vz: fx.rnd(5) * big, life: 0.3 + 0.3 * Math.random(), size: [0.02, 0.02], colour: [0.7, 1, 0.95], alpha: 0.8, rot: 20 + 30 * Math.random() });
  fx.spawn({ kind: 6, x: f.x, y: f.y + 0.9, z: f.z, life: 0.35, size: [2.2 * big, 1.2], colour: [0.2, 0.75, 0.7], alpha: 0.3 });
}
// A warning of his is never hidden by her own dash: while one is up (a 'tell': his glint, the crescent's line, the
// Verdict's mark, until its blow is due), the dash's afterimages, wisps, streaks and motes are not drawn where they
// would lie between the eye and him, over his figure on the screen (the feel director's own afterimages step back by
// the same rule, src/feel/vfx.js stepBack).
const warnUp = { clock: 0, until: -1, drawn: 0, held: 0 }, coverA = new THREE.Vector3(), coverB = new THREE.Vector3(), coverP = new THREE.Vector3();
feelBus.on('tell', (d) => { warnUp.until = Math.max(warnUp.until, warnUp.clock + (d?.eta ?? 0.4) + 0.08); });
/** Whether something of hers about `p` (within `r` m) would be drawn over him while a warning of his is up. */
function coversHim(p, r = 1.1) {
  if (warnUp.clock > warnUp.until) return false;
  const k = kings?.first?.entity;
  if (!k?.alive) return false;
  const kp = k.pos, dk = camera.position.distanceTo(kp), dp = camera.position.distanceTo(p);
  if (dp >= dk + 0.6) return false;
  const t = Math.tan((camera.fov * Math.PI) / 360), asp = camera.aspect;
  coverP.copy(p).project(camera); coverA.copy(kp).setY(kp.y + 0.1).project(camera); coverB.copy(kp).setY(kp.y + (k.height ?? 3)).project(camera);
  const px = coverP.x * asp, py = coverP.y, ax = coverA.x * asp, ay = coverA.y, bx = coverB.x * asp - ax, by = coverB.y - ay;
  const u = Math.min(1, Math.max(0, ((px - ax) * bx + (py - ay) * by) / Math.max(bx * bx + by * by, 1e-8)));
  // (his figure, arms and all, ~1 m about his line; and the reach of what she leaves, `r`, both as the eye sees them)
  const over = Math.hypot(px - ax - bx * u, py - ay - by * u) < 1.0 / (Math.max(dk, 0.5) * t) + r / (Math.max(dp, 0.5) * t);
  if (over) warnUp.held++; else warnUp.drawn++;
  return over;
}
function gustOn(dt, inp) {
  const D = RULES.dash;
  const maxN = hopMax(), every = hopEvery();
  // (guard panic/off-balance tracking applies only to bosses routed through player.takes / guard.meet, not Hyperion's aerial dash-chain fight)
  const guardCombat = Boolean(!solo() && (bossFight || foeNear()));
  const drop = Boolean(solo() && inp.drop && !book?.shown && !walker.grounded && walker.aloft == null && !spells.casting);
  if (solo() && inp.rise) { inp.dash = true; inp.jumpHeld = true; }
  if (drop) inp.dash = true;
  warnUp.clock += dt;
  hop.no = Math.max(0, hop.no - dt);
  // (off-balance after a panic/empty whiff slows dash recharge briefly)
  const regen = guardCombat && guard.exposed > 0 ? 0.55 : 1;
  if (hop.n < maxN) { hop.wait -= dt * regen; if (hop.wait <= 0) { hop.n++; hop.wait = hop.n < maxN ? every : 0; } }
  const readyTime = hop.t <= 0 || (solo() && hop.t < RULES.dash.takes - HYPERION_HOP.chainAfter);
  if (inp.dash && !paused && readyTime && hop.n <= 0) hop.no = 0.35;
  if (!solo() && dashAsked && !paused && !(inp.dash && hop.t <= 0 && hop.n > 0)) why.dash({ ok: false, why: !inp.dash ? 'locked (held, felled, casting, aiming or a menu)' : hop.t > 0 ? 'already dashing' : `no dash ready (${hop.wait.toFixed(1)} s)`, n: hop.n, most: maxN, wait: hop.wait });
  if (inp.dash && readyTime && hop.n > 0 && !paused) {
    const sy = Math.sin(walker.yaw), cy = Math.cos(walker.yaw), x = inp.move.y * sy - inp.move.x * cy, z = inp.move.y * cy + inp.move.x * sy, l = Math.hypot(x, z);
    if (drop) { hop.up = -1; hop.way = [0, 0]; hop.far = D.up; }
    else if (inp.jumpHeld) { hop.up = l > 0.1 ? 0.87 : 1; hop.way = l > 0.1 ? [(x / l) * 0.5, (z / l) * 0.5] : [0, 0]; hop.far = D.up; }
    else { hop.up = 0; hop.way = l > 0.1 ? [x / l, z / l] : [sy, cy]; hop.far = D.far; }
    hop.t = D.takes;
    hop.n--; if (hop.wait <= 0) hop.wait = every;
    solo()?.dashed();
    const slipWin = guard.dashed(walker.feet.clone(), { combat: guardCombat, empty: guardCombat && hop.n === 0 });
    player.slip(slipWin);
    feelBus.emit('dash', { at: walker.feet.clone(), way: hop.way.slice(), up: hop.up, player: walker.feet.clone(), foe: kings?.first?.entity?.pos?.clone() ?? null });
    why.dash({ ok: true, n: hop.n, most: maxN, wait: hop.wait });
    // (where he left: a ring of runes, and the grass's leaves thrown up)
    const f = walker.feet;
    // (under the feel director the dash is seen by its few stepped afterimages, src/feel/vfx.js: not these)
    const quiet = feelBus.owns('dash') || coversHim(coverP.copy(f).setY(f.y + 0.9));
    if (shades && !quiet) { stepRing(f); if (me?.body.visible) shades.spawn(me, 0.55); hop.shade = 0; }
    else if (!shades && !quiet) for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.283; fx.spawn({ kind: 7, x: f.x + Math.cos(a) * 0.7, y: f.y + 0.25, z: f.z + Math.sin(a) * 0.7, vx: Math.cos(a) * 1.5, vy: 0.8, vz: Math.sin(a) * 1.5, life: 0.5, size: [0.2, 0.3], colour: HOP_COLOUR }); }
    if (!quiet) for (let i = 0; i < 14; i++) fx.spawn({ kind: 4, x: f.x + fx.rnd(0.5), y: f.y + 0.2, z: f.z + fx.rnd(0.5), vx: -hop.way[0] * 3 + fx.rnd(2), vy: 2 + 2 * Math.random(), vz: -hop.way[1] * 3 + fx.rnd(2), life: 0.9 + 0.6 * Math.random(), size: [0.07, 0.07], colour: [0.36, 0.7, 0.24], grav: -6, drag: 1, spin: fx.rnd(8) });
    sound?.cue(shades ? 'wardenStep' : 'windThrow', { charge: 0 });
    sbFriend?.sendDash(f, hop.way, hop.up);
  }
  // (a jump asked inside the dash (kept: player.js) lets go of its last 0.09 s, where it carries him 4 cm (0.5 % of its
  // way): he goes up out of its tail, with its carry, rather than hanging there (the Verdict's crescent comes 0.15 s
  // after a perfect slip's dash would let go: a slip then a vault is a real answer to it, at every frame rate))
  if (hop.t > 0 && hop.up === 0 && walker.asked > 0 && hop.t <= D.takes * 0.18) hop.t = Math.min(hop.t, 1e-6);
  if (hop.t > 0) {
    // (fastest as it takes him, easing as it sets him down; he does not fall while it has him. Each frame carries him
    // the whole of the way the gust covers in that time, (t/T)^3 of `far` left at t, not its speed at the frame's start
    // times dt: that over-ran at low frame rates, 8.8 m at 30 Hz against 8.2 at 144 (feel/verdict))
    const u0 = hop.t / D.takes, u1 = Math.max(0, hop.t - dt) / D.takes, step = hop.far * (u0 * u0 * u0 - u1 * u1 * u1);
    const sp = dt > 0 ? step / dt : 0, f = walker.feet;
    walker.shove(hop.way[0] * step, hop.way[1] * step);
    f.y += hop.up * step; walker.vel.y = 0; walker.hang = true;
    if (hop.up < 0) {
      const ground = (world.walk ?? world.ground)(f.x, f.z, f.y);
      if (f.y <= ground) { f.y = ground; walker.grounded = true; hop.t = dt; }
    }
    if (hop.up > 0) walker.grounded = false;
    // (the gust he rides is seen: a ribbon of light and moving air where he has just been)
    // (under the feel director, none of it: the dash is seen by its stepped afterimages, src/feel/vfx.js; nor over him
    // while a warning of his is up)
    const quiet = feelBus.owns('dash') || coversHim(coverP.copy(f).setY(f.y + 0.9));
    for (let q = Math.max(2, sp * dt * 7); q > 0; q--) {
      const back = Math.random() * sp * dt, x = f.x - hop.way[0] * back, z = f.z - hop.way[1] * back, y = f.y + 0.25 + 1.5 * Math.random();
      if (!quiet) fx.spawn({ kind: 3, x: x + fx.rnd(0.25), y, z: z + fx.rnd(0.25), vx: hop.way[0] * 2 + fx.rnd(0.6), vy: fx.rnd(0.6), vz: hop.way[1] * 2 + fx.rnd(0.6), life: 0.45 + 0.4 * Math.random(), size: [0.14, 0.03], colour: HOP_COLOUR });
      if (!quiet && q % 2 < 1) fx.spawn({ kind: 5, x, y, z, vx: hop.way[0] * 20, vy: 0, vz: hop.way[1] * 20, life: 0.22 + 0.15 * Math.random(), size: [0.016, 0.016], colour: [0.92, 1, 0.96], alpha: me?.body.visible ? 0.3 : 0.6, rot: 30 + 30 * Math.random() }); // (fainter where he is seen himself: they ran across him)
    }
    if (!quiet) fx.spawn({ kind: 6, x: f.x, y: f.y + 1.0, z: f.z, life: 0.32, size: [1.5, 0.5], colour: HOP_COLOUR, alpha: 0.22 });
    // (an afterimage of him every few hundredths of a second, each fading; and dark motes, like dusk shaken off)
    if (shades && !quiet) {
      hop.shade -= dt;
      if (hop.shade <= 0 && me?.body.visible) { shades.spawn(me, 0.42); hop.shade = 0.035; }
      for (let i = 0; i < 3; i++) fx.spawn({ kind: 4, x: f.x + fx.rnd(0.3), y: f.y + 0.3 + Math.random() * 1.2, z: f.z + fx.rnd(0.3), vx: -hop.way[0] * 2 + fx.rnd(1), vy: 0.5 + Math.random(), vz: -hop.way[1] * 2 + fx.rnd(1), life: 0.5 + 0.4 * Math.random(), size: [0.045, 0.045], colour: [0.03, 0.08, 0.08], grav: -5, drag: 1.5, spin: fx.rnd(6) });
    }
  }
  const rode = hop.t; hop.t = Math.max(0, hop.t - dt);
  // (as it sets him down he keeps some of its speed: a jump made then goes far)
  if (rode > 0 && hop.t <= 0 && shades && !feelBus.owns('dash') && !coversHim(coverP.copy(walker.feet).setY(walker.feet.y + 0.9))) stepRing(walker.feet, 0.7);
  if (rode > 0 && hop.t <= 0) { walker.vel.x += hop.way[0] * D.carry; walker.vel.z += hop.way[1] * D.carry; if (hop.up > 0) walker.vel.y = 2; walker.hang = false; }
  hop.since = hop.t > 0 ? 0 : hop.since + dt;
}
// The World, as time is called: the eye is brought round before them and low, so that they are seen against the gold with
// it risen at their back; and back behind them as the ring goes out. (Called again soon after, the eye stays where it is.)
const cine = { view: { k: 0, eye: new THREE.Vector3(), target: new THREE.Vector3() }, cues: '' };
// (the least height of the eye behind them over the ground: over the tallest blades of the meadow's grass, grass.js 0.42-0.46 m drawn up to twice that)
let EYE_OVER = 1.05;
// (how much further back the eye stands from them while Zeus's Spear is in hand and thrown (m): see where it is placed)
let SPEAR_BACK = 6;
function cineView(dt) {
  const v = cine.view, called = time.farOn ? -1 : time.called, on = third && me && !free && called >= 0 && !time.again;
  const want = on ? 1 : time.stopped && time.stillFor < 0.28 && v.k > 0.5 ? 1 : 0;
  v.k += (want - v.k) * Math.min(1, dt * (want ? 9 : 5.5));
  // (cut back, not carried: behind the ring, as all of it is turned about)
  if (v.k < 0.004 || (!on && time.stopped && want === 0)) v.k = 0;
  if (v.k > 0) {
    const f = walker.feet, u = called >= 0 ? Math.min(1, called / CALL) : 1, sy = Math.sin(walker.yaw), cy = Math.cos(walker.yaw), side = 1.5 - 1.1 * u, far = 4.7 - 0.5 * u;
    v.eye.set(f.x + sy * far + cy * side, Math.max(world.ground(f.x + sy * far + cy * side, f.z + cy * far - sy * side) + 0.35, f.y + 0.5), f.z + cy * far - sy * side);
    v.target.set(f.x, f.y + 1.75 + 0.2 * u, f.z);
    // (nothing between)
    if (ruin) { eyeWay.subVectors(v.eye, v.target); const d = eyeWay.length(), hit = ruin.ray(v.target, eyeWay.divideScalar(d), d); if (hit !== null) v.eye.copy(v.target).addScaledVector(eyeWay, Math.max(1.2, hit - 0.25)); }
  }
  return v;
}
/** The stance whoever plays is in for a spell that has one of its own (wizard.js): which, how far through it. */
/** The small mark over the foe the eye is kept on (X): a diamond of ember, drawn where they are seen. */
const lockEl = typeof document !== 'undefined' ? Object.assign(document.createElement('div'), { id: 'lock-mark' }) : null;
if (lockEl) { lockEl.style.cssText = 'position:fixed;left:0;top:0;width:1.3vh;height:1.3vh;margin:-0.65vh 0 0 -0.65vh;border:0.22vh solid rgba(255,170,90,0.9);transform:rotate(45deg);pointer-events:none;z-index:3;display:none;box-shadow:0 0 0.8vh rgba(255,110,30,0.7)'; document.body.appendChild(lockEl); }
const lockP = new THREE.Vector3();
function lockMark(t) {
  if (!lockEl) return;
  if (!t) { lockEl.style.display = 'none'; return; }
  lockP.set(t.x, t.y, t.z).project(camera);
  if (lockP.z > 1 || Math.abs(lockP.x) > 1.1 || Math.abs(lockP.y) > 1.1) { lockEl.style.display = 'none'; return; }
  lockEl.style.display = 'block'; lockEl.style.left = `${(lockP.x * 0.5 + 0.5) * innerWidth}px`; lockEl.style.top = `${(-lockP.y * 0.5 + 0.5) * innerHeight}px`;
}
function stanceNow() {
  if (domain?.stance) return domain.stance;
  if (rose?.stance) return rose.stance;
  return time.farOn ? null : worldStance(stand);
}
/** Time called, as whoever calls it stands (`s`: their stand.js): their arms crossed, and thrown wide. */
function worldStance(s) {
  return s && s.sign > 0 ? { key: 'world', t: time.called >= 0 ? (time.again ? time.called * 2.2 : time.called) : 1.2 + time.stillFor, k: time.stopped && time.stillFor > 0.9 ? 0 : 1 } : null;
}
/** How a spell has them tipped this frame (Doom's fall, Nadir's dive), or null. */
// (and Zeus's Spear: they are drawn back as it is held, and thrown forward after it, as a javelin is: smite.tilt)
function leanOf() { return doom?.busy ? doom.lean ?? null : nadir?.aiming ? nadir.lean : smite?.busy && Math.abs(smite.tilt) > 0.005 ? [smite.tilt, 0] : null; }
// (light added over the picture leaves its alpha as it was: in stopped time that says what keeps its own colours, page.js `zown`)
function keepAlpha(root) { root.traverse((o) => { for (const m of [].concat(o.material ?? [])) if (m.blending === THREE.AdditiveBlending) Object.assign(m, { blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor }); }); }
function standUpdate(dt, bid) {
  for (const what of time.cues) {
    // (called by the friend, it is theirs: the gold and the stance are on them, and its name is not written here)
    const far = time.farOn && farStand;
    if (what === 'call' || what === 'callAgain') { (far ? farStand : stand).rise(what === 'callAgain'); if (!far) cry.say(what === 'call' ? 'world' : 'worldAgain'); }
    else if (what === 'resume') { if (!far) cry.say('moves'); }
    else if (what === 'go' || what === 'gone') for (const s of [stand, farStand]) { s?.leave(); if (what === 'gone') s?.clear(); }
    else if (what.startsWith('second')) cry.second(Number(what.slice(6)));
  }
  for (const what of domain?.cues.splice(0) ?? []) cry.say(what);
  for (const what of rose?.cues.splice(0) ?? []) cry.say(what);
  for (const what of shrine?.cues.splice(0) ?? []) cry.say(what);
  for (const what of clash?.cues.splice(0) ?? []) cry.say(what);
  stand.update(dt, { time, strikeDown: bid && !time.farOn, seen: third && Boolean(me), cine: cine.view.k });
  farStand?.update(dt, { time, strikeDown: time.farOn && sbFriend.friendStrikes });
}
// ---- tick()'s guard: an error in a frame is counted and logged, and the next frame still runs; after a few, a small
// message says what to do (R resets; if it keeps failing after R, the page reloads). Errors still reach the console:
// the first in full, each different one after it once. ?capture rethrows (the stills and films want to stop).
// ?tickfail throws in every frame once play has begun, until R; ?tickfail=N in N frames (tools/smoke.mjs uses it).
const tickGuard = { errors: 0, recent: [], said: new Set(), clean: 0, el: null, resetAt: -1, fail: q.has('tickfail') ? Number(q.get('tickfail')) || Infinity : 0 };
function tick(dt) {
  try {
    if (tickGuard.fail > 0 && begun) { tickGuard.fail--; throw new Error('a test error in tick() (?tickfail)'); }
    tickFrame(dt);
  } catch (e) {
    if (capture) throw e;
    const g = tickGuard, now = performance.now();
    g.errors++; g.clean = 0; g.recent = g.recent.filter((t) => now - t < 3000); g.recent.push(now);
    const what = String(e?.message ?? e);
    recordError(what);
    if (!g.said.has(what)) { g.said.add(what); console.error(g.said.size === 1 ? 'tick() failed (the game goes on; each different error is logged once):' : 'tick() failed again, differently:', e); }
    if (g.resetAt > 0 && now - g.resetAt > 1500) { location.reload(); return; }
    if (g.recent.length >= 3 && !g.el) {
      g.el = document.createElement('div'); g.el.id = 'tick-error'; g.el.setAttribute('role', 'alert');
      g.el.textContent = 'Something went wrong. Press R to reset, or reload. (P \u2192 Feedback to report it.)';
      g.el.style.cssText = 'position:fixed;left:50%;bottom:48px;transform:translateX(-50%);z-index:50;padding:10px 16px;border-radius:4px;background:#0e1016;color:#ede6d6;font:500 15px/1.4 "SM Sans",system-ui,sans-serif;pointer-events:none';
      document.body.append(g.el);
    }
    if (g.el) g.el.dataset.errors = String(g.errors);
    return;
  }
  // (two seconds of clean frames: whatever it was has passed, and the message goes)
  const g = tickGuard;
  if (g.el && ++g.clean > 120) { g.el.remove(); g.el = null; g.recent = []; g.resetAt = -1; }
}
let bindsUiListening = null;
addEventListener('keydown', (e) => {
  const tag = document.activeElement?.tagName;
  if (tag === 'TEXTAREA' || tag === 'INPUT' || bindsUiListening?.() || !binds.matches('reset', e.code) || e.repeat || !tickGuard.el) return;
  tickGuard.fail = 0; tickGuard.resetAt = performance.now();
  // (R resets only where there are spells; elsewhere, a reload is the reset)
  if (!spells) location.reload();
});
function tickFrame(dt) {
  dt = Number.isFinite(dt) ? Math.max(0, Math.min(dt, 1 / 20)) : 0;
  rose?.lift(); // (the day as it was: whatever asks the light this frame is told the meadow's own)
  motion?.begin(); // (feel/motion2: what turned the view since the last frame, not the player's look)
  // (the Gym looked at slowly: everything, the player and the director too, at review speed)
  if (feelFull) dt *= director.review;
  // (a blast all but stops time for the instant it lands)
  // (and the spell of time stops it, and winds it back)
  // (and the Cleave stops it for its instant)
  // (and the book of spells all but stops it for as long as it is up)
  // (the director's own slowing of the world, taken once for the frame: the player's body and magic run outside it, so
  // it is divided back out with this same value, never with one that changed during the frame (GPT review, P1))
  const dirPace = Math.max(0.01, director.pace);
  const pace = dirPace * clock.pace * (hyperion?.titanSlam.pace ?? suns?.pace ?? 1) * (gather?.pace ?? 1) * (lodestar?.pace ?? 1) * (zenith?.pace ?? 1) * (nadir?.pace ?? 1) * (doom?.pace ?? 1) * (gaze?.pace ?? 1) * (smite?.pace ?? 1) * blast.pace * hole.pace * time.pace * (cleave?.pace ?? 1) * (giant?.pace ?? 1) * (purple?.pace ?? 1) * (atomic?.pace ?? 1) * (mahoraga?.pace ?? 1) * (kings?.pace ?? 1) * (rose?.pace ?? 1) * (domain?.pace ?? 1) * (book?.pace ?? 1) * (erebus?.pace ?? 1) * (nights?.pace ?? 1), back = time.back;
  // (a singularity opens the eye wider)
  const fovNow = world.fov + director.fov + (hyperion?.titanFight.zoom ?? suns?.fov ?? 0) + (hyperion?.titanShock.fov ?? 0) + (erebus?.fov ?? 0) + (nights?.fov ?? 0) + (gather?.fov ?? 0) + (lodestar?.fov ?? 0) + (zenith?.fov ?? 0) + (nadir?.fov ?? 0) + (doom?.fov ?? 0) + (gaze?.fov ?? 0) + (smite?.fov ?? 0) + (constellation?.fov ?? 0) + hole.fov + (duel?.fov ?? 0) + (cleave?.fov ?? 0) + (giant?.fov ?? 0) + (purple?.fov ?? 0) + (atomic?.fov ?? 0) + (mahoraga?.fov ?? 0) + (kings?.fov ?? 0) + (rose?.fov ?? 0) + time.fov + (domain?.fov ?? 0) + (shrine?.fov ?? 0) + (duel ? 0 : 9 * Math.sin(Math.PI * Math.min(1, hop.t / RULES.dash.takes)) * (feelFull || director.on ? director.dashFov : 1));
  if (Math.abs(camera.fov - fovNow) > 0.01) { camera.fov = fovNow; camera.updateProjectionMatrix(); }
  air.uniforms.uNow.value += dt * pace - dt * back;
  // (flying, a pad's d-pad down sinks him rather than drawing the eye in)
  input.flying = walker.flying;
  input.airborne = Boolean(solo() && !walker.grounded);
  const inp = input.read(dt);
  dashAsked = Boolean(inp.dash) && !duel;
  if (deaf) { inp.drop = inp.dash = inp.rise = false; inp.move.x = inp.move.y = 0; inp.look.x = inp.look.y = 0; inp.jump = inp.jumpHeld = false; inp.sprint = false; inp.cast = null; inp.spell = 0; inp.zoom = 0; inp.vow = 0; inp.duel = null; inp.view = false; inp.book = inp.bookHit = false; }
  // (Hand casting: the hand casts and chooses the spell; the mouse's button, the keys of spells, a pad's trigger and the book do not)
  if (handSwitch?.hands && !paused && !menuUp) handSwitch.update(dt, inp);
  if (solo()?.outcome === 'lost' || solo()?.knocked) {
    inp.move.x = inp.move.y = 0; inp.cast = false; inp.spell = 0;
    inp.jump = inp.jumpHeld = inp.dash = inp.drop = inp.bookHit = false;
  }
  if (inp.view && me) third = !third;
  // (the dodge's clock; and the eye kept on the foe, or let go)
  guard.update(time.stopped ? dt : dt * pace);
  if (guard.takeRefund()) refundDash();
  if (inp.lock && !deaf) { lockOn = !lockOn; tell('lock'); }
  duel?.shape(inp);
  // (the book of spells: while it is up the mouse moves its point of light and the view holds still, and nothing is
  // cast under it. It does not break in on a spell that has the look to itself. What it gives back is in hand.)
  if (book && spells) {
    const kept = Boolean(cleave?.locked || giant?.locked || atomic?.locked || zenith?.locked || nadir?.locked || doom?.locked || rose?.locked), up = book.shown;
    // (Boss Mode: the book is sealed, and says so)
    if ((bossAsked || bossMode) && inp.bookHit && !kept && !book.shown) bossUi?.sealed();
    takeUp(book.hold(false, Boolean(inp.bookHit) && !kept && !bossAsked && !bossMode, spells.selected, dt));
    // (its wheel of keys: held up by the right button of the mouse)
    if (!book.shown) wheelHeld = false;
    takeUp(book.wheel(wheelHeld));
    // (and a pad: steps through it, takes up, asks which key, shuts it; the shoulders turn its leaves. Not in the
    // frame it was opened in: what opened it is not also a step in it)
    if (up && book.shown) takeUp(book.pad({ nav: inp.nav, ok: inp.ok, back: inp.back, alt: inp.alt, leaf: inp.cast !== null ? inp.spell : 0 }));
    // (The frame it is put away in is the book's still: nothing is jumped, dashed or cast by what put it away. And
    // a button of a pad still down then is nothing until it has been let go.)
    if (up && !book.shown) { inp.jump = false; inp.dash = false; if (inp.cast !== null) inp.cast = false; if (inp.ok || inp.back || inp.alt) input.hush = true; }
    input.raw = book.shown;
    if (book.steer(inp.mouse?.x ?? 0, inp.mouse?.y ?? 0, null, dt)) { inp.look.x = 0; inp.look.y = 0; inp.jump = false; inp.dash = false; inp.strafe = inp.guard = inp.other = false; inp.spell = 0; inp.zoom = 0; if (inp.cast !== null) { inp.cast = false; inp.move.x = 0; inp.move.y = 0; } spells.cancelHold(); }
    book.update(dt);
  }
  // (what holds him where he is holds the shoulders too: a spell is not changed out from under the sign being made)
  if (rose?.locked || cleave?.locked || giant?.locked || (atomic?.locked && !spells?.primed) || mahoraga?.locked || domain?.locked || kings?.locked) inp.spell = 0;
  if (inp.cast !== null && spells) { if (inp.cast !== padCast) { padCast = inp.cast; if (padCast) spells.press(); else spells.release(); } if (inp.pick && shrine?.phase === 'choose') shrine.choose(inp.pick < 0 ? 0 : 1); if (inp.spell) { if (shrine?.phase === 'choose') shrine.choose(inp.spell < 0 ? 0 : 1); else spells.step(inp.spell); } }
  // (while the Shrine waits, a pad's d-pad up and down vows it wider and narrower: a step as it is struck, and on, held)
  if (shrine?.phase === 'choose' && inp.vow) { vowFor += dt; if (vowFor === dt) shrine.vow(inp.vow * 2); else if (vowFor > 0.3) shrine.vow(inp.vow * 12 * dt); } else vowFor = 0;
  if (inp.any) sound?.wake();
  // (time is let move again from anywhere, with anything in hand; with Time in hand, the right button bids The World strike)
  // (T: their own time stop is always theirs to end, held or not; starting one is as it was, and Boss Mode's limit on it)
  if (inp.timeKey && !deaf && spells && !book?.shown && (time.stopped || (!player.locked && !player.felled && !rose?.locked && !mahoraga?.locked && !domain?.locked && SPELLS[spells.selected]?.key === 'time' && (!bossFight || bossFight.allows('time'))))) time.toggle();
  // (a spell's second use: its own key where the right button is the shield)
  if (spells) spells.alternate = !book?.shown && !paused && !deaf && Boolean(shield || erebusMode ? inp.other : inp.strafe);
  if (constellation?.steer(inp.look.x, inp.look.y)) inp.look.x = inp.look.y = 0;
  { const busy = Boolean(gaze?.busy) || Boolean(smite?.busy && smite.phase !== 'after');
    // (held open, it carries him up: five metres over where he stood, or over where he was in the air; he hangs
    // there, rising and sinking a hand's breadth, and comes down when it is let go)
    // (and Smite: he leaps as it gathers, hangs at the top of the leap with the spear over his shoulder, and throws it from there)
    if (gaze?.lifts || smite?.lifts) {
      const leap = !gaze?.lifts;
      // (another spear begun before he has come down from the last: he goes back up to where he hung for that one, not
      // as far again over where he has fallen to)
      if (stared.base === null) { stared.base = leap && !walker.grounded && stared.last != null ? stared.last : walker.feet.y; stared.last = stared.base; stared.from = walker.feet.y; stared.rise = 0; }
      stared.rise = Math.min(1, stared.rise + dt / (leap ? 0.55 : 0.7));
      const e = 1 - (1 - stared.rise) ** 3;
      walker.aloft = stared.from + (stared.base + (leap ? smite.leap : 5) - stared.from) * e + 0.07 * Math.sin(air.uniforms.uNow.value * 1.3) * e;
      // (hung there for the Gaze he does not move; with a spear in hand he can still dash, through the air, at the height he hangs at)
      walker.vel.x *= Math.exp(-dt * 5); walker.vel.z *= Math.exp(-dt * 5); inp.jump = false; if (!leap) inp.dash = false; else inp.jumpHeld = false;
    } else if (stared.base !== null) { stared.base = null; stared.rise = 0; walker.aloft = null; }
    if (walker.grounded && stared.base === null) stared.last = null;
    if (busy && me && stared.view === null) { stared.view = third; third = true; }
    if (!busy && stared.view !== null) { third = stared.view; stared.view = null; } }
  const bidStrike = Boolean(inp.strafe && time.stopped && spells && SPELLS[spells.selected]?.key === 'time');
  if (inp.reset && !deaf && !bossAsked) requestReset();
  // (the Divine General at their side, told how to fight: E, Q, Z; or a pad's d-pad where it is not asking which of the Shrine's two)
  { const order = deaf ? null : inp.order ?? (shrine?.phase === 'choose' ? null : inp.padOrder); if (order && mahoraga?.command(order)) { orderTip.say = { attack: 'Attack', guard: 'Guard', follow: 'Follow' }[order]; orderTip.left = 1.6; } orderTip.left = Math.max(0, orderTip.left - dt); }
  if (timeSaid) sayPrompt(dt, inp.resetHold ?? 0);
  // (while the Cleave is drawn the look moves its brush, and the view holds still)
  // (and while its brush is out he stands where he is; the right button, or a pad's left trigger, puts it away)
  const cutAway = Boolean(cleave?.locked && inp.strafe);
  if (cutAway) cleave.cancel();
  if (cleave?.steer(inp.look.x, inp.look.y)) { inp.look.x = 0; inp.look.y = 0; inp.move.x = 0; inp.move.y = 0; inp.jump = inp.jumpHeld = false; inp.sprint = false; inp.dash = false; inp.spell = 0; }
  // (ui/hand: what the Cleave and the Shrine ask for is said by sayPrompt, one thing at a time)
  // (while the giant stands they stand where they are, and turn: he turns with them)
  // (and while the Ten Shadows have them: the words being said, the Divine General coming, falling, or they felled)
  if (mahoraga?.locked && mahoraga.view.k > 0.3) { inp.look.x = 0; inp.look.y = 0; }
  if (kings?.locked && kings.view.k > 0.3) { inp.look.x = 0; inp.look.y = 0; }
  if (rose?.locked && rose.view.k > 0.3) { inp.look.x = 0; inp.look.y = 0; }
  if (rose?.locked || zenith?.locked || nadir?.locked || doom?.locked || giant?.locked || (atomic?.locked && !spells?.primed) || mahoraga?.locked || domain?.locked || kings?.locked) { inp.move.x = 0; inp.move.y = 0; inp.jump = inp.jumpHeld = false; inp.sprint = false; inp.dash = false; inp.spell = 0; }
  // (the Cleave's stopped and slowed time is his as well: he walks, jumps and falls as slowly as the world goes, and
  // only his look is his own. Otherwise he ran about at full speed among things hanging in the air.)
  // (the Warden flies: Space twice, quickly, takes him up into the air, and twice again lets him down)
  // (not in a boss fight: no hanging out of his reach. A jump, the dash's vault and the jump kept for later are as ever)
  if (shades && spells && !duel && !bossAsked && !bossMode) {
    flight.clock += dt;
    if (inp.jump) {
      if (flight.clock - flight.space < 0.32) { walker.fly(!walker.flying); inp.jump = false; flight.space = -9; if (walker.flying) { stepRing(walker.feet); sound?.cue('wardenStep', {}); } }
      else flight.space = flight.clock;
    }
  }
  // (the shield. What has them, or has the look to itself, leaves no hand for it: the Cleave's brush out, the right button
  // puts that away. Raised, what was being gathered comes to nothing; a cast begun, or a dash, brings it down)
  if (shield) {
    const can = !cutAway && begun && !deaf && !paused && !book?.shown && !player.locked && !(time.stopped && !time.farOn) && shrine?.phase !== 'choose'
      && !(cleave?.locked || giant?.locked || atomic?.locked || zenith?.locked || nadir?.locked || doom?.locked || rose?.locked || mahoraga?.locked || domain?.locked || kings?.locked);
    const was = shield.up, casts = spells.down;
    if (was && ((casts && !shieldCast) || (inp.dash && hop.n > 0))) shield.lower();
    shield.update(time.stopped ? dt : dt * pace, Boolean(inp.guard ?? inp.strafe), can);
    if (shield.up && !was) spells.cancelHold();
    shieldCast = spells.down;
    if (shield.up) { inp.move = { x: inp.move.x * SHIELD.slow, y: inp.move.y * SHIELD.slow }; inp.sprint = false; }
    shieldRing(shield.ready);
  }
  if (solo() && inp.jump && !walker.grounded && walker.aloft == null) { inp.rise = true; inp.jump = false; }
  const wasFlying = walker.flying;
  walker.jumpedNow = false;
  // (and so is the book's)
  motion?.beforeWalk(); walker.update(dt * (cleave?.pace ?? 1) * (book?.pace ?? 1) * (erebus?.pace ?? 1), inp); motion?.afterWalk(); // (feel/motion2: the look input passes whole)
  // (curb mindless bunny-hop spam in Orvane/Varuun fights without eating jumps over Hyperion's shockwaves)
  if (!duel && !solo() && (bossFight || foeNear())) {
    if (walker.jumpedNow) {
      hop.jumps = (hop.jumpGap ?? 9) < 1.15 ? (hop.jumps ?? 0) + 1 : 1;
      hop.jumpGap = 0;
      if (hop.jumps >= 3) walker.jumpWait = 0.22;
    } else if (walker.grounded) {
      hop.jumpGap = (hop.jumpGap ?? 9) + dt;
      if (hop.jumpGap > 0.6) hop.jumps = 0;
    }
  } else { hop.jumps = 0; hop.jumpGap = 9; }
  // (set down: a ring of it where he lands)
  if (wasFlying && !walker.flying && shades) stepRing(walker.feet, 0.6);
  // (the eye kept softly on the foe: turned toward them a little each frame, less while the look is being moved, and let
  // go of when they are gone or far; aiming stays free)
  { const t = lockOn ? bossToLock() : null; lockMark(t);
    if (t) { const f = walker.feet, want = Math.atan2(t.x - f.x, t.z - f.z), d = Math.hypot(t.x - f.x, t.z - f.z), wy = want - walker.yaw, w = Math.atan2(Math.sin(wy), Math.cos(wy)), free = 1 / (1 + 40 * Math.abs(inp.look.x));
      walker.yaw += w * Math.min(1, dt * 7) * free; /* (and up after them, as far as they go and as quickly, when they leave the ground) */ const over = Math.max(0, Math.min(1, (t.lift ?? 0) / 3)); lockAir = Math.max(over, lockAir - dt * 1.1); /* (and as quickly down again with them) */ const pw = -Math.atan2(t.y - (f.y + 1.6), d) * (0.6 + 0.3 * over) + 0.1 * (1 - over); walker.pitch += (pw - walker.pitch) * Math.min(1, dt * (1 + 5.5 * Math.max(over, Math.min(1, lockAir * 2)))) * free; } }
  // (afloat: a faint violet light under him, and motes of it drifting down)
  if (walker.flying && shades) {
    flight.mote -= dt;
    if (flight.mote <= 0) {
      flight.mote = 0.05;
      const f = walker.feet;
      fx.spawn({ kind: 5, x: f.x + fx.rnd(0.35), y: f.y + 0.1 + Math.random() * 0.8, z: f.z + fx.rnd(0.35), vx: fx.rnd(0.4), vy: -0.6 - Math.random(), vz: fx.rnd(0.4), life: 0.7 + 0.5 * Math.random(), size: [0.018, 0.018], colour: [0.55, 1, 0.92], alpha: 0.7, rot: 10 * Math.random() });
      fx.spawn({ kind: 6, x: f.x, y: f.y + 0.05, z: f.z, life: 0.2, size: [1.1, 0.35], colour: [0.2, 0.8, 0.75], alpha: 0.16 });
    }
  }
  if (spells && !duel) gustOn(dt * (cleave?.pace ?? 1) * (book?.pace ?? 1), inp);
  motion?.gate(dt, hop.t > 0); // (feel/motion2: no swing of the view in a dash but the player's own)
  if (spells && !duel) { why.charges(hop.n, hopMax(), hop.wait); why.draw(); }
  // (the director's clocks and eye: what the player's look did this frame lets go of any framing at once; how much she
  // is moving keeps her pose on her walker's clock, so a held pose is never slid across the ground)
  // (the sightline: what is cast steps back between the eye and him, so it never hides him; feel lab only)
  if (feelFull || director.on) { const K = kings?.first, on = K?.entity && K.phase === 'fight' && director.settings.guard !== false; if (on) { const p = K.entity.pos; SIGHT.uSight.value.set(p.x, p.y + 1.4, p.z, 1); } else SIGHT.uSight.value.w = 0; } else SIGHT.uSight.value.w = 0;
  // (the open meadow: the director on while Orvane is fought, off again once he is gone)
  if (feelOn && !feelFull) { const fought = kings?.first?.phase === 'fight'; if (fought !== director.on) { director.enable(fought); if (!fought) { director.clear(); vfx?.clear(); } } }
  if (feelOn) director.update(dt, { foe: kings?.first?.entity?.pos ?? null, player: walker.feet, look: Math.hypot(inp.look.x, inp.look.y), moving: hop.t > 0 ? 1 : Math.min(1, Math.max(0, (walker.speed - 0.25) / 1.2)) });
  motion?.sync(); // (feel/motion2: the aim handed the still eye's view as it lets go)
  // (the title's eye: behind your own wizard and to his left, a little above his shoulder, swaying slowly. It looks
  // along the way he faces and a little to the left of it, so that he stands large in the right of the view with
  // his rival beyond him, and the menu has the left.)
  if (titled && duel) {
    titleT += dt;
    const a = duel.you.feet, b = duel.foe.feet, far = Math.hypot(b.x - a.x, b.z - a.z) || 1, dx = (b.x - a.x) / far, dz = (b.z - a.z) / far, lx = dz, lz = -dx;
    const back = 4.3 + 0.35 * Math.sin(titleT * 0.05), side = 2.5 + 0.45 * Math.sin(titleT * 0.071 + 1), ex = a.x - dx * back + lx * side, ez = a.z - dz * back + lz * side;
    titleEye.position.set(ex, Math.max(world.ground(ex, ez) + 0.9, a.y + 1.75 + 0.12 * Math.sin(titleT * 0.09)), ez);
    titleEye.target.set(a.x + dx * 10 + lx * 4.2, a.y + 1.45, a.z + dz * 10 + lz * 4.2);
  }
  if (free) { camera.position.copy(free.position); camera.lookAt(free.target); } else walker.look(camera);
  eyeAt.position.copy(walker.feet).setY(walker.feet.y + 1.66);
  // (from behind your own wizard: back along the way you look, a little over his right shoulder, never under the ground)
  if (third && me && !free) {
    // (in a dash the eye is left behind a moment and comes after, so that he is seen to go)
    const keep = duel?.follow ?? (hop.since > 0.7 ? 0 : 6 + 39 * (hop.since / 0.7));
    if (keep > 0) {
      // (in the Gym the eye is left behind only as she goes away or across: dashing back toward it, it gives way with
      // her and keeps no more than half a metre of lag, so she never flies into it. feel/camera.js keeps it out of her)
      if (feelFull || director.on) { feelLag.copy(camera.position); anchor.lerp(feelLag, 1 - Math.exp(-dt * keep)); feelBack.set(0, 0, 1).applyQuaternion(camera.quaternion); const back = feelLag.sub(anchor).dot(feelBack) - 0.5; if (back > 0) anchor.addScaledVector(feelBack, back); camera.position.copy(anchor); }
      else camera.position.copy(anchor.lerp(camera.position, 1 - Math.exp(-dt * keep)));
    } else anchor.copy(camera.position);
    camera.updateMatrixWorld(true);
    // (Zeus's Spear: while it is in hand, in the air and planted the eye stands well back from them and a little more to
    // one side, so that the spear, where it is going and the sky's answer are all seen past them. smite.view, 0 to 1)
    const spearBack = smite?.view ?? 0;
    camera.position.addScaledVector(behind.setFromMatrixColumn(camera.matrixWorld, 2), 3.3 + SPEAR_BACK * spearBack).addScaledVector(behind.setFromMatrixColumn(camera.matrixWorld, 0), 0.62 + 0.9 * spearBack);
    // (and never down in the grass: blades stand to about 0.9 m, and an eye among them, looking up after a knock or on a
    // slope behind them, saw only blades. Kept a little over them: EYE_OVER)
    camera.position.y = Math.max(camera.position.y + 0.22, world.ground(camera.position.x, camera.position.z) + EYE_OVER);
    // (and never inside a wall or beyond it, with his back to one: brought in from behind him to short of the stone.
    // Else the view was the inside of the wall, and he was not to be seen.)
    const far = eyeWay.subVectors(camera.position, eyeAt.position).length(), hit = ruin && far > 0.01 ? ruin.ray(eyeAt.position, eyeWay.divideScalar(far), far + 0.3) : null;
    if (hit !== null) camera.position.copy(eyeAt.position).addScaledVector(eyeWay, Math.max(0.15, hit - 0.3));
    // (nor inside the Divine General, or anything as solid, standing behind him: brought in short of it)
    { const d2 = camera.position.distanceTo(eyeAt.position); if (d2 > 0.01) { eyeWay.subVectors(camera.position, eyeAt.position).divideScalar(d2); const body = entities.ray(eyeAt.position, eyeWay, d2 + 0.6); if (body !== null) camera.position.copy(eyeAt.position).addScaledVector(eyeWay, Math.max(0.15, body - 0.6)); } }
  } else anchor.copy(camera.position); // (kept where the eye is, so that a view changed in a dash does not come after him from where it was last behind him)
  // (the giant: the eye is taken back and up behind him, so that he, they and what he strikes are all in it)
  // (and Nova Within: up and back, to see the whole of what it does)
  // (and the summoning of the Divine General, and his fall: shot by shot)
  // Zero-GC wide-view selection (replaces per-frame 10-element array allocation).
  let wideView = null, wideK = 0;
  {
    const cv = cineView(dt);
    let cand;
    if (!spells?.primed && (cand = atomic?.view) && cand.k > wideK) { wideView = cand; wideK = cand.k; }
    if ((cand = giant?.view) && cand.k > wideK) { wideView = cand; wideK = cand.k; }
    if ((cand = zenith?.view) && cand.k > wideK) { wideView = cand; wideK = cand.k; }
    if ((cand = nadir?.view) && cand.k > wideK) { wideView = cand; wideK = cand.k; }
    if ((cand = doom?.view) && cand.k > wideK) { wideView = cand; wideK = cand.k; }
    if ((cand = rose?.view) && cand.k > wideK) { wideView = cand; wideK = cand.k; }
    if ((cand = mahoraga?.view) && cand.k > wideK) { wideView = cand; wideK = cand.k; }
    if ((cand = kings?.view) && cand.k > wideK) { wideView = cand; wideK = cand.k; }
    if ((cand = domain?.view) && cand.k > wideK) { wideView = cand; wideK = cand.k; }
    if (cv && cv.k > wideK) { wideView = cv; wideK = cv.k; }
  }
  const wide = !free && wideView ? wideK : 0;
  if (wide > 0) { camera.updateMatrixWorld(true); wideQ.setFromRotationMatrix(wideM.lookAt(wideView.eye, wideView.target, camera.up)); camera.position.lerp(wideView.eye, wide); camera.quaternion.slerp(wideQ, wide); }
  // (and shakes the eye)
  const spellShake = (sbFar?.look.shake ?? 0) + (rose?.shake ?? 0) * 0.6 + (hyperion?.titanFight.shake ?? suns?.shake ?? 0) + (hyperion?.titanShock.shake ?? 0) + (erebus?.shake ?? 0) + (nights?.shake ?? 0) + (zenith?.shake ?? 0) + (nadir?.shake ?? 0) + (gather?.shake ?? 0) + (lodestar?.shake ?? 0) + (doom?.shake ?? 0) + (gaze?.shake ?? 0) + (smite?.shake ?? 0) + (constellation?.shake ?? 0) * 0.6 + (earth?.shake ?? 0) + (vermilion?.shake ?? 0) * 0.5;
  if (spellShake + blast.shake + hole.shake + twister.shake + (duel?.shake ?? 0) + (cleave?.shake ?? 0) + (giant?.shake ?? 0) + (purple?.shake ?? 0) + (atomic?.shake ?? 0) + (mahoraga?.shake ?? 0) + time.shake + (domain?.shake ?? 0) + (shrine?.shake ?? 0) + (clash?.shake ?? 0) + (web?.shake ?? 0) + (kings?.shake ?? 0) > 0.002) { const s = steady.shake * (spellShake + time.shake * 0.6 + (domain?.shake ?? 0) * 0.6 + (shrine?.shake ?? 0) + (clash?.shake ?? 0) * 0.7 + (web?.shake ?? 0) * 0.8 + blast.shake + hole.shake + twister.shake * 0.5 + (duel?.shake ?? 0) + (cleave?.shake ?? 0) * 0.8 + (giant?.shake ?? 0) * 0.6 + (purple?.shake ?? 0) * 0.7 + (atomic?.shake ?? 0) * 0.7 + (mahoraga?.shake ?? 0) * 0.75 + (kings?.shake ?? 0) * 0.7); shaking += dt; camera.rotateX(Math.sin(shaking * 61) * Math.sin(shaking * 37 + 1) * 0.03 * s); camera.rotateY(Math.sin(shaking * 53 + 2) * Math.sin(shaking * 29) * 0.03 * s); camera.rotateZ(Math.sin(shaking * 47 + 4) * 0.018 * s); }
  // (and the Cleave's blows)
  if (cleave && (cleave.jolt.x || cleave.jolt.y || cleave.jolt.z)) { camera.rotateX(cleave.jolt.x * steady.shake); camera.rotateY(cleave.jolt.y * steady.shake); camera.rotateZ(cleave.jolt.z * steady.shake); }
  // (and Erebus's blows: your head goes the way of them, and after his smash you are on the ground: night-boss.js `jolt`, `low`)
  if (erebus) { const j = erebus.jolt; if (j.jx || j.jy || j.jz) { camera.rotateX(j.jx * steady.shake); camera.rotateY(j.jy * steady.shake); camera.rotateZ(j.jz * steady.shake); } camera.position.y -= erebus.low; }
  // (and his in the meadow, while it is you he hunts: erebus-meadow.js)
  { const j = nights?.jolt; if (j && (j.jx || j.jy || j.jz)) { camera.rotateX(j.jx * steady.shake); camera.rotateY(j.jy * steady.shake); camera.rotateZ(j.jz * steady.shake); } if (j) camera.position.y -= nights.low; }
  if (feelOn) director.applyCamera(camera, steady.shake);
  // (and never inside the player's own figure: the hood seen from inside, at a dash)
  if (feelOn && third && me && !free && wide < 0.5) director.clearBody(camera, walker.feet, 1.95, motion?.ghosts()); // (feel/motion2: and her afterimages)
  camera.updateMatrixWorld(true);
  vfx?.update(dt, dt * pace, camera);
  world.update(dt, walker.feet, camera, walker.speed);
  staff?.update(dt, walker, camera, world.sunAt?.(camera.position) ?? 1);
  if (me && !duel) {
    me.body.visible = (third || wide > 0.03) && !doom?.bodyGone;
    if (me.body.visible) {
      // (a spell that is poured is neither gathered nor thrown: his arms are not raised for it)
      const pours = Boolean(SPELLS[spells?.selected ?? 0]?.pour);
      // (in a dash he faces the way he goes, unless it takes him up)
      // (turned toward it and back again over a moment, not in one frame; and a dash back the way he looks is a
      // step back, facing on)
      const dashing = hop.t > 0 && Boolean(shades);
      let off = Math.atan2(hop.way[0], hop.way[1]) - walker.yaw;
      off -= Math.round(off / (Math.PI * 2)) * Math.PI * 2;
      const faceIt = dashing && hop.up === 0 && Math.abs(off) < 1.9 && !feelAnim?.slips; // (feel/anim: his slips keep him facing)
      if (faceIt) turnTo.off = off;
      turnTo.k += ((faceIt ? 1 : 0) - turnTo.k) * (1 - Math.exp(-dt * 16));
      const dashYaw = walker.yaw + turnTo.off * turnTo.k;
      const at = doom?.body ?? walker.feet;
      // (a spell that tips them sets it each frame it does; the frame after it lets go they are stood up again, once,
      // or they would go on tipped as it left them: Nadir's dive, face down, walked away from)
      const leanNow = leanOf(), lean = leanNow ?? (leanWas ? [0, 0] : undefined);
      leanWas = Boolean(leanNow);
      me.drive({ x: at.x, y: at.y, z: at.z, lean, yaw: dashYaw, dash: dashing, fly: walker.flying, vx: walker.vel.x, vz: walker.vel.z, grounded: walker.grounded, circle: pours ? 0 : spellNow.circle, kick: pours ? 0 : spellNow.kick, pour: Boolean(spells?.cast.pour), ward: Boolean(shield?.up), colour: spellNow.colour, power: spellNow.power, sign: mahoraga?.sign ?? 0, stance: stanceNow(), dead: player.felled || player.knocked || solo()?.outcome === 'lost' || Boolean(solo()?.knocked), struck: player.hits });
      { const w = world.waterU?.uWade, d = w ? (world.water - at.y) : 0; w?.value.set(at.x, at.z, me.body.visible && d > 0.03 && d < 1.1 ? 1 : 0, Math.min(1, Math.hypot(walker.vel.x, walker.vel.z) / 5)); } // (rings where he stands in the stream)
      feelAnim?.update(time.stopped || domain?.locked ? dt : (dt * pace) / dirPace); // (feel/anim)
      // (and in time they have stopped, they go on)
      // (in the Gym her pose keeps her walker's clock while she moves, and her own scope of the director's while she
      // stands: a pose held by a hit-stop is never slid across the ground)
      me.update(time.stopped || domain?.locked ? dt : feelFull || director.on ? dt * director.poseRate(pace / dirPace, (cleave?.pace ?? 1) * (book?.pace ?? 1)) : (dt * pace) / dirPace, camera);
      shades?.update(time.stopped ? dt : dt * pace);
    }
  }
  drill?.update(dt * pace, eyeAt);
  entities.update(dt * pace, dt);
  eclipseContent?.update(dt * pace);
  lifeShow?.(dt);
  { const g = rose?.phase === 'release' && rose.view.k > 0.3; if (g) combat?.hush(0.12); if (g !== gardened) document.body.classList.toggle('garden', (gardened = Boolean(g))); } // (nothing is written over the garden)
  combat?.frame(dt, pace, Math.min(1, Math.max(time.on ?? 0, director.desat))); // (ui/combat: the HUD in the world's time)
  // (the Ten Shadows in hand: its name says which it will be, his coming as theirs or the ritual)
  if (orderTip.left > 0) spellsBar.tip(orderTip.say);
  // (ui/hand: his standing instructions are the book's; the hand says only what he is now)
  else { if (mahoraga && spells && SPELLS[spells.selected]?.key === 'mahoraga') spellsBar.rename(mahoraga.label); spellsBar.tip(handSay(dt), handO); }
  if (!duel) other?.update(dt * pace, camera);
  // (a duel has no winding back: no history of the meadow is kept for it)
  if (!duel) time.before(dt, walker.feet);
  fx.still = time.stopped;
  if (time.moved) stand?.land();
  ruin?.update(dt * pace);
  // (what the Cleave cut off the land: hung by the clock on the wall, slid by the world's)
  world.slide?.(dt * pace, dt, fx, ruin?.heave);
  mahoraga?.update(dt * pace, dt);
  // (a blow of Varuun's coming at the player: the crimson mark at his front from its wind-up until it lands, as Orvane's. combat-hud.js)
  { const V2 = mahoraga?.wild.entity, s = combat && V2?.alive ? V2.strikeIn : null; if (!s) varuunTold = false; else if (!varuunTold && s.on === player) { varuunTold = true; const p = walker.feet, dx = p.x - V2.pos.x, dz = p.z - V2.pos.z, l = Math.hypot(dx, dz) || 1; combat.peril(varuunAt.set(V2.pos.x + (dx / l) * V2.radius * 1.4, V2.pos.y + V2.height * (s.kind === 'stomp' ? 0.15 : 0.55), V2.pos.z + (dz / l) * V2.radius * 1.4), s.eta); } }
  if (feelOn && kings?.first) kings.first.feelScale = director.foe;
  // (the ward's sharp window and its life run on the world's time, as what it meets does: the press itself is taken at
  // once, on the key; GPT review, P2)
  intercept?.update(dt * pace);
  if (shieldFx) { shieldFx.at(shieldSeen.centre.copy(walker.feet).setY(walker.feet.y + 1.1)); shieldFx.update(time.stopped ? dt : dt * pace, shield.k, shield.up ? shield.age : undefined); }
  kings?.update(dt * pace, dt);
  motion?.after(dt, camera); // (feel/motion2: his shake through a hit-stop, drawn only)
  gym?.update(dt * pace, dt);
  bossFight?.update(dt * pace, dt);
  limitsHud?.update();
  // (a foe picked out in his own colour while their time stop holds the world: Boss Mode and the sandbox alike)
  if (outline) { const K = kings?.first, W = mahoraga?.wild; outline.update(dt, Boolean(time.stopped), K && K.phase !== 'idle' ? K.bodyMesh : null, OUTLINE.orvane, W?.entity.alive ? W.bodyMesh : null, OUTLINE.mahoraga); }
  allyMark.update(dt, shrine ? shrine.grade * (clash?.shrineSeen ?? 1) : 0);
  // (the Shrine's storm, gathered: what is left of it given as it ends, or is wound back out of having been)
  if (storm.size && (!shrine || (shrine.phase !== 'live' && shrine.phase !== 'finale'))) { if (time.back > 0 || shrine?.phase === 'idle' && time.stopped) storm.clear(); else for (const [o, g] of storm) stormFlush(o, g.n); }
  if (cleave) cleave.frozen = time.stopped && time.back <= 0;
  if (smite?.busy) smite.who(walker.feet, third && me?.held?.heart ? me.held.heart(spearTip) : null, third && me?.held?.grip ? me.held.grip(spearGrip) : null);
  if (gaze?.busy) gaze.who(walker.feet);
  if (spells) spells.update((dt * pace) / dirPace, dt); else { blast.update(dt * pace, dt, camera.position); hole.update(dt * pace, dt, camera.position); twister.update(dt * pace, dt, camera.position); }
  sbFar?.update(dt * pace, dt, walker.feet);
  // (after the domains: whether they push on one another; and what hangs in stopped time, let fall as it moves)
  clash?.update(dt * pace, dt);
  web?.update(dt, time);
  if (begun) castWatch?.();
  fire.step(dt * pace, camera.position);
  // (what the Cleave's blast throws is not slowed by the Cleave's own slowing of the world: by everything else, it is)
  { const cp = cleave?.pace ?? 1; fx.update(dt * pace - time.went, cp > 0.02 ? (dt * pace) / cp - time.went : dt * pace - time.went, time.stopped && time.back <= 0 ? dt : 0); }
  if (!duel) time.after(dt * pace);
  duel?.update(dt * pace);
  sbFriend?.update(dt, { dashingNow: hop.t > 0 });
  sbBoss?.update(dt);
  if (stand) standUpdate(dt, bidStrike);
  if (!sound) time.heard();
  if (doom?.wants) { doom.took(); resetMeadow(); }
  hyperion?.update(dt, pace, begun && !paused && !menuUp && (bossFight?.fighting ?? true));
  // (his guard: the right button, a pad's left trigger or the touch Shield button; not the press that puts the Cleave away)
  const erebusGuard = Boolean(inp.guard ?? inp.strafe) && !cutAway && !cleave?.locked && !paused && !menuUp && !book?.shown && !deaf;
  erebus?.update(dt, pace, begun && !paused && !menuUp && (bossFight?.fighting ?? true), dt, erebusGuard);
  if (!paused && !menuUp) suns?.update(dt, pace);
  if (sunsHere && !sunsWaking && SPELLS[spells.selected]?.key === 'hyperion') wakeSuns();
  nights?.update(dt, pace, begun && !paused && !menuUp, dt);
  if (nightsHere && !nightsWaking && SPELLS[spells.selected]?.key === 'erebus') wakeNights();
  // (audio runs inside its own guard so an audio exception can never abort tickFrame() and skip post.render())
  try {
    const quiet = sound?.quiet ?? true;
    // (a spell left out of this game, as Doom is from Hyperion's fight, has no piece to drive)
    if (gather) hymn?.drive(gather, quiet, dt); if (zenith) anthem?.drive(zenith, quiet, dt); if (doom) dirge?.drive(doom, quiet, dt); if (gaze) gazeBeats?.drive(gaze, quiet, dt);
    nadirWire?.audio(dt, quiet);
    if (shrine) chant?.drive(shrine, sound ? sound.quiet : true, dt, time.stopped);
    sound?.update(dt, { ...(hyperion ?? suns)?.audio, gather, lodestar, zenith, gaze, domain, blast, hole, twister, time, ruin, camera, fire, cast: duel ? duel.cast : spells?.cast, theirs: duel?.theirs, world, walker, mahoraga, clash, web });
  } catch (e) {
    if (capture) throw e;
    const what = String(e?.message ?? e);
    recordError(what);
    if (!tickGuard.said.has(what)) { tickGuard.said.add(what); console.error('audio update failed (rendering continues):', e); }
  }
  // (the rim of the spell in hand fills as it is gathered, and stands full while it is poured or held open)
  let handCharge = 0;
  if (spells) { const c = spells.cast; handCharge = time.phase !== 'idle' ? time.left : c.holding ? c.charge : blast.charge > 0 ? blast.charge : shrine?.charge > 0 && SPELLS[spells.selected]?.key === 'shrine' ? shrine.charge : domain?.charge > 0 && SPELLS[spells.selected]?.key === 'domain' ? domain.charge : cleave?.charge > 0 ? cleave.charge : rose?.charge > 0 && SPELLS[spells.selected]?.key === 'rose' ? rose.charge : purple?.charge > 0 ? purple.charge : atomic?.charge > 0 ? atomic.charge : mahoraga?.charge > 0 ? mahoraga.charge : giant?.charge > 0 ? giant.charge : c.pour || hole.phase === 'open' || twister.phase === 'gather' || twister.phase === 'live' ? 1 : 0; spellsBar.charge(handCharge); }
  // (ui/hand: the hand's ink ring, how long until the staff casts again; it stays while something is against them, and greys with the world)
  const hostileNear = spells ? foeNear() : false;
  if (spells) spellsBar.update(spells.wait, hostileNear, Math.max(time.stopped ? 1 : 0, director.desat ?? 0));
  if (touchCtl?.active) {
    touchSync.bar = spells?.bar ?? null;
    touchSync.selected = spells?.selected ?? -1;
    touchSync.sealed = Boolean(bossAsked || bossMode);
    touchSync.charge = handCharge;
    touchSync.wait = spells?.wait ?? 0;
    touchSync.cancelable = Boolean(spells && (spells.cast.holding || blast.charge > 0 || (purple?.charge ?? 0) > 0 || (atomic?.charge ?? 0) > 0 || (mahoraga?.charge ?? 0) > 0 || (domain?.charge ?? 0) > 0 || (shrine?.charge ?? 0) > 0 || (rose?.charge ?? 0) > 0 || (giant?.charge ?? 0) > 0 || (gather?.heat ?? 0) > 0 || (zenith?.heat ?? 0) > 0 || (smite?.busy && smite.phase !== 'after')));
    touchSync.dashN = hop.n;
    touchSync.dashMax = hopMax();
    touchSync.shieldK = shield ? shield.ready : 1;
    touchSync.shieldUp = Boolean(shield?.up || erebus?.night?.guard?.up);
    touchSync.altLabel = !shield && SPELLS[spells?.selected]?.key === 'constellation' ? 'Beam' : !shield && cleave?.locked ? 'Cancel' : 'Alt';
    touchSync.flying = walker.flying;
    touchSync.airborneDrop = Boolean(solo() && !walker.grounded && walker.aloft == null);
    touchSync.hasFoe = Boolean(bossToLock());
    touchSync.locked = lockOn;
    touchSync.cleaveLocked = Boolean(cleave?.locked);
    touchSync.timeStopped = Boolean(time.stopped);
    touchSync.shrineChoose = Boolean(shrine?.phase === 'choose');
    touchSync.shrineSize = shrine?.size ?? 20;
    touchSync.hasAlly = Boolean(mahoraga?.ally?.entity?.alive);
    touchSync.duelWait = duel?.you?.wait ?? null;
    touchCtl.sync(touchSync);
  }
  // (the day goes dark red for a blast being gathered, and violet for a singularity)
  // (and the grey of a storm for a whirlwind)
  // (and the cold silver of stopped time, gold while it is wound back)
  post.doomWarm = time.dark > Math.max(twister.dark, hole.dark, blast.dark, purple?.dark ?? 0) ? 1 : 0;
  post.gloom = Math.max(domain?.inside ? 0 : mahoraga?.gloom ?? 0, domain?.dark ?? 0, director.desat, combat?.drain ?? 0) + director.gloom; // (ui/combat: a fall drains it)
  // (and a deep violet for the Void Lance, being made and thrown)
  // (and indigo while Atomic is drawn in, then its own blue light)
  // (and the grey of the Ten Shadows: the colour gone out of the day while the Divine General is in it)
  if (domain?.inside && time.back <= 0) post.doom = 0;
  else if (kings && kings.dark > Math.max(mahoraga?.dark ?? 0, atomic?.dark ?? 0, time.dark, twister.dark, hole.dark, blast.dark, purple?.dark ?? 0)) { post.doom = kings.dark; const c = kings.tint; post.doomTint(c[0], c[1], c[2], c[3]); }
  else if (mahoraga && mahoraga.dark > Math.max(atomic?.dark ?? 0, time.dark, twister.dark, hole.dark, blast.dark, purple?.dark ?? 0)) { post.doom = mahoraga.dark; const c = mahoraga.tint; post.doomTint(c[0], c[1], c[2], c[3]); }
  else if (atomic && atomic.dark > Math.max(time.dark, twister.dark, hole.dark, blast.dark, purple?.dark ?? 0)) { post.doom = atomic.dark; const c = atomic.tint; post.doomTint(c[0], c[1], c[2], c[3]); }
  else if (purple && purple.dark > Math.max(time.dark, twister.dark, hole.dark, blast.dark)) { post.doom = purple.dark; post.doomTint(0.2, 0.05, 0.42, 0.3); }
  else if (time.dark > Math.max(twister.dark, hole.dark, blast.dark)) { post.doom = time.dark; const c = time.tint; post.doomTint(c[0], c[1], c[2], c[3]); }
  else if (twister.dark > hole.dark && twister.dark > blast.dark) { post.doom = twister.dark; post.doomTint(0.2 + 0.3 * twister.fire, 0.25 - 0.08 * twister.fire, 0.34 - 0.24 * twister.fire, 0.3); }
  else if (hole.dark > blast.dark) { post.doom = hole.dark; const g = hole.gone; post.doomTint(0.07 * (1 - g), 0.035 * (1 - g), 0.3 * (1 - 0.9 * g), 0.22 * (1 - g)); } else { post.doom = blast.dark; post.doomTint(0.5, 0.06, 0.05); }
  const otherDark = Math.max(time.dark, twister.dark, hole.dark, blast.dark, purple?.dark ?? 0, atomic?.dark ?? 0, mahoraga?.dark ?? 0);
  if (smite?.dark > otherDark) { post.doom = smite.dark; post.doomTint(0.04, 0.16, 0.9, 0.12); }
  if (gaze?.dark > Math.max(otherDark, smite?.dark ?? 0)) { post.doom = gaze.dark; post.doomTint(0.7, 0.02, 0.05, 0.1); }
  if (gather?.dark > Math.max(otherDark, smite?.dark ?? 0, gaze?.dark ?? 0)) { post.doomWarm = 1; post.doom = gather.dark; post.doomTint(0.3, 0.23, 0.13, 0.55); }
  // (and one deep blue for Blue, for as long as it is out)
  if (lodestar?.dark > Math.max(otherDark, smite?.dark ?? 0, gaze?.dark ?? 0, gather?.dark ?? 0)) { post.doomWarm = 0; post.doom = lodestar.dark; post.doomTint(0.006, 0.035, 0.22, 0.03); }
  if (doom?.dark > 0) { post.doomWarm = 0; post.doom = 0.62 * doom.dark; post.doomTint(1, 0.07, 0.19, 0.45); }
  // (and red and black under the Shrine; before it rises the world goes out altogether: `black`)
  // (from inside Unlimited Void as the two push, only as much of it as is the Shrine's: clash.js)
  const shrineSeen = clash?.shrineSeen ?? 1;
  if (shrine && (shrine.black > 0 || shrine.dark > Math.max(time.dark, twister.dark, hole.dark, blast.dark))) { const b = shrine.black; post.doomWarm = 0; post.doom = Math.max(shrine.dark * shrineSeen, 0.985 * b); post.doomTint(0.5 * (1 - b), 0.03 * (1 - b), 0.035 * (1 - b), 0.14 * (1 - b)); }
  // (the friend's great spells, seen from here: as dark as the darkest of them, if it is darker than this page's own)
  if (sbFar && sbFar.look.dark > post.doom) { post.doomWarm = 0; post.doom = sbFar.look.dark; const c = sbFar.look.tint; post.doomTint(c[0], c[1], c[2], c[3]); }
  // (the feel director's darkness: the beat before a break or a great impact lands)
  if (director.dark > 0.01) { post.doomWarm = 0; post.doom = director.dark; post.doomTint(0.012, 0.012, 0.02, 0.03); }
  // (Doom: what is said stands over whoever says it, kept inside the view; and its dark)
  if (doom) {
    const b = doom.black, ir = doom.iris;
    if (doomDark.hidden !== !(b > 0)) doomDark.hidden = !(b > 0);
    if (b > 0) doomDark.style.opacity = b.toFixed(3);
    // (the hole in its dark, below them: painted as the one in the sky was, a band of cream and a band of red at its edge)
    if (ir > 0) { const r = ir.toFixed(2), r1 = (ir * 1.07 + 0.3).toFixed(2), r2 = (ir * 1.2 + 0.9).toFixed(2); doomDark.style.background = `radial-gradient(circle at 50% 50%, transparent ${r}vh, #fff1d6 ${r}vh, #fff1d6 ${r1}vh, #ff1838 ${r1}vh, #ff1838 ${r2}vh, #000 ${r2}vh)`; doomHoled = true; }
    else if (doomHoled) { doomDark.style.background = ''; doomHoled = false; }
    for (const s of doomSaid) {
      const l = doom.lines[s.w];
      if (l.k <= 0.004) { if (!s.e.hidden) s.e.hidden = true; continue; }
      if (s.text !== l.text) { s.text = l.text; s.e.textContent = l.text; s.e.dataset.loud = l.loud; }
      let x = 0.5, y = 0.5;
      if (!l.mid) { saidAt.copy(l.at).project(camera); const off = saidAt.z > 1 || saidAt.z < -1; x = off ? 0.5 : saidAt.x * 0.5 + 0.5; y = off ? 0.84 : 0.5 - saidAt.y * 0.5; x = Math.min(0.86, Math.max(0.14, x)); y = Math.min(0.86, Math.max(0.12, y)); }
      s.e.style.transform = l.punch > 0.01 ? `translate(-50%, -100%) scale(${(1 + 0.4 * l.punch).toFixed(3)})` : '';
      s.e.hidden = false; s.e.style.opacity = l.k.toFixed(3); s.e.style.left = `${(x * 100).toFixed(2)}%`; s.e.style.top = `${(y * 100).toFixed(2)}%`;
    }
  }
  post.sunDim = (1 - (shrine?.grade ?? 0) * shrineSeen) * (1 - 0.8 * (gather?.cover ?? 0)) * (1 - 0.85 * (doom?.dark ?? 0));
  // (ink: the two domains meeting, or one of them broken; what hung in stopped time let fall; the Shrine's own)
  const inkRed = doom?.ink || clash?.ink || (web?.ink && web.red) || shrine?.ink;
  if (inkRed) post.inkTint(1, 0.09, 0.06); else post.inkTint();
  post.aberr = director.aberr;
  if (vfx) post.impulses(camera, vfx.impulses);
  post.inkPair();
  if (lodestar?.ink) post.inkPair([0, 0.012, 0.09], [0.55, 1.45, 2.1]);
  post.ink = director.gateInk(director.ink ? director.ink : erebus?.ink ? erebus.ink : nights?.ink ? nights.ink : clash?.ink ? clash.ink : web?.ink ? web.ink : shrine?.ink ? shrine.ink : (doom?.ink || gather?.ink || lodestar?.ink || smite?.ink || gaze?.ink || constellation?.ink || vermilion?.ink || blast.ink || kings?.ink || mahoraga?.ink || domain?.ink || time.ink)); post.wave = 9; post.za(camera, time.za); post.rewind = Math.max(time.streak, domain?.streak ?? 0); post.flashMix = VERDICT_FRAMES.uK.value = steady.flash.mix; post.white = steady.flash.white * director.gateWhite(Math.max(sbFar?.look.white ?? 0, hyperion?.titanShock.white ?? 0, erebus?.white ?? 0, nights?.white ?? 0, gather?.white ?? 0, zenith?.white ?? 0, smite?.white ?? 0, constellation?.white ?? 0, gaze?.white ?? 0, vermilion?.white ?? 0, blast.white, hole.white, twister.white, time.white, duel?.white ?? 0, purple?.white ?? 0, atomic?.white ?? 0, mahoraga?.white ?? 0, kings?.white ?? 0, domain?.white ?? 0, web?.white ?? 0, rose?.white ?? 0, director.white)); post.blaze = steady.flash.blaze * Math.max(blast.blaze * (1 - 0.88 * time.on), gather?.blaze ?? 0, zenith?.blaze ?? 0);
  if (kings && kings.shock.P > 0.01) post.shock(camera, kingShockAt.copy(kings.shock.c).setY(kings.shock.c.y + 1.2), kings.shock.R, kings.shock.P);
  else if (atomic && atomic.shockP > 0) post.shock(camera, atomic.centre, atomic.shockR, atomic.shockP);
  else if (mahoraga && mahoraga.shockP > 0.02) post.shock(camera, blastAt.copy(mahoraga.centre).setY(mahoraga.centre.y + 1.5), mahoraga.shockR, mahoraga.shockP * 0.7);
  else if (hyperion?.titanShock.shockP > 0) post.shock(camera, hyperion.titanShock.at, hyperion.titanShock.shockR, hyperion.titanShock.shockP);
  else if (doom?.shockP > 0) post.shock(camera, doom.shockAt, doom.shockR, doom.shockP);
  else if (zenith?.shockP > 0) post.shock(camera, zenith.shockAt, zenith.shockR, zenith.shockP);
  else if (gather?.shockP > 0) post.shock(camera, gather.shockAt, gather.shockR, gather.shockP);
  else if (smite?.shockP > 0) post.shock(camera, smite.shockAt, smite.shockR, smite.shockP);
  else if (gaze?.shockP > 0) post.shock(camera, gaze.ground, gaze.shockR, gaze.shockP);
  else if (rose?.shock.P > 0) post.shock(camera, rose.shock.at, rose.shock.R, rose.shock.P);
  else if (time.shockP > 0) post.shock(camera, time.centre, time.shockR, time.shockP);
  else if (hole.shockP > 0) post.shock(camera, hole.centre, hole.shockR, hole.shockP);
  else if (sbFar?.look.shockP > 0 && !(blast.shockP > 0)) post.shock(camera, sbFar.look.shockAt, sbFar.look.shockR, sbFar.look.shockP); else post.shock(camera, blastAt.copy(blast.centre).setY(blast.centre.y + 3), blast.shockR, blast.shockP);
  // (the Void Lance bends light about it as a singularity does, though less, and has no dark at its heart: the ball itself is in front of that)
  if (doom?.power > 0) post.hole(camera, doom.centre, doom.radius, doom.power, doom.blur, 0);
  else if (gather?.lens > 0) post.hole(camera, gather.centre, gather.radius * 0.75, gather.lens, gather.lensPull, 0);
  else if (purple && purple.lens > 0 && !(hole.power > 0)) post.hole(camera, purple.centre, purple.radius * 0.8, purple.lens, 0);
  else post.hole(camera, hole.centre, hole.radius, hole.power, hole.blur, hole.reach * 1.05);
  post.dust(camera, hyperion?.titanShock.dust.on ? hyperion.titanShock.dust : erebus?.shock.dust.on ? erebus.shock.dust : nights?.dust?.on ? nights.dust : zenith?.dust.on ? zenith.dust : smite?.dust.on ? smite.dust : gaze?.dust.on ? gaze.dust : gather?.dust);
  post.nova(lodestar?.nova.on ? lodestar.nova : zenith?.nova.on ? zenith.nova : hyperion?.titanSlam.nova); post.sear(camera, zenith?.sear, air.uniforms.uNow.value);
  hyperion?.post(post, air.uniforms.uNow.value);
  suns?.post(post, air.uniforms.uNow.value);
  // (Erebus's night over the day, after everything else has had its say: night-boss.js `sky`)
  erebus?.post(post);
  nights?.post(post);
  nadirWire?.look(post, camera, air.uniforms.uNow.value, steady.flash);
  // (the Cleave's flash stages through the feel director's budget, in the lab: a copy, its own state left alone)
  if (cleave) post.cleave(gather?.post.on ? gather.post : feelOn ? Object.assign(cutSeen, cleave.post, { mode: director.gateCut(cleave.post.mode) }) : cleave.post);
  // (the Shrine from inside it; its water is not looked into while time is stopped: whoever stopped it is drawn as the water is, for The World)
  post.shrine(camera, shrine && shrine.grade * shrineSeen > 0.003 ? { k: shrine.grade * shrineSeen, C: shrine.centre, R: shrine.radius, wet: shrine.wet && !time.stopped, now: shrine.clock } : null);
  // (in stopped time the eye has all the time it wants to get used to a glare: the blaze over the whole view and the closing of the eye for fire ease off)
  post.heat = Math.min(1, fire.glare * 0.85 + (spells?.glare ?? 0) * 0.6) * (1 - 0.6 * time.on);
  if (!capture && grade.shadowEvery > 1 && --shadowIn <= 0) { shadowIn = grade.shadowEvery; renderer.shadowMap.needsUpdate = true; }
  const roseDay = rose?.day ?? 0; if (roseDay > 0) { post.doom *= 1 - roseDay; post.gloom *= 1 - roseDay; }
  post.roseGrade = domain?.inside ? 0 : roseDay;
  if (kings?.presence) kings.presence.apply(post, camera, 1 - roseDay);
  // (a headless check may step the world without drawing it: tools/gym-check.mjs, between its stills)
  rose?.see(renderer.domElement.height, Boolean(domain?.inside)); rose?.lay();
  // (Hand casting: their own hand is before the eye where the staff was)
  handSwitch?.late();
  if (!skipDraw && !glLost) { post.render(scene, camera, free || (third && me) || wide > 0.03 || handSwitch?.hands ? null : staff, domain?.sun(SUN) ?? SUN); feelReplay?.grab(); }
}

// (the measuring tools were written for a figure seen from behind: these are the same handles on one seen from within)
const head = new THREE.Vector3();
const lab = window.lab = {
  get sbFar() { return sbFar; }, sbFriend, allyMark,
  get hyperion() { return hyperion; }, get erebus() { return erebus; }, get suns() { return suns; }, wakeSuns, get nights() { return nights; }, wakeNights, retryHyperion, cleave,
  gather, lodestar, zenith, doom, gaze, smite, ward, constellation, earth, vermilion, rose,
  nadir, nadirWire,
  get kingSound() { return kingSound; },
  /** (her dash's effects while a warning of his was up: frames drawn, frames held back for being over him) */
  dashFx: warnUp,
  combat, shield, shieldFx, domain, shrine, eclipseContent, clash, web, chant, stand, farStand, cine, cry, guard, why, director, bossFight, bossGrade: gradeOf, get bossUi() { return bossUi; }, gym, intercept, feelBus, feelPanel, feelSfx, vfx, feelAnim, motion, set skipDraw(v) { skipDraw = Boolean(v); }, set lockOn(v) { lockOn = Boolean(v); }, get lockOn() { return lockOn; }, resetMeadow, keyIndex: (k) => SPELLS.findIndex((s) => s.key === k), grade, regrade, giant, purple, atomic, book, mahoraga, kings, entities, summoner: player, THREE, camera, input, post, renderer, scene, timings, world, walker, clock, air, fx, fire, flames, spells, ruin, blast, hole, twister, time, wizard: other, me, drill, duel, get duelChat() { return duelChat; }, get sbChat() { return sbChat; }, net, sandboxNet: sbNet, sandboxFriend: sbFriend, sandboxBoss: sbBoss, set third(v) { third = Boolean(v); }, get third() { return third; }, way: world.way, heightAt: world.ground, ground: world.ground, counts: world.counts,
  player: walker,
  follow: { get yaw() { return walker.yaw; }, set yaw(v) { walker.yaw = v; }, get pitch() { return walker.pitch; }, set pitch(v) { walker.pitch = v; }, want: 0, distance: 0, pivot: new THREE.Vector3() },
  doll: { man: { bones: { Head: { getWorldPosition: (v) => v.copy(walker.feet).setY(walker.feet.y + 1.66) } } } },
  sharp,
  step(dt = 1 / 60, n = 1) { for (let i = 0; i < n; i++) tick(dt); },
  sound,
  /** One frame, and the sound of it worked out before the next (films with sound). */
  async stepSound(dt = 1 / 60) { tick(dt); await sound.advance(dt); },
  setInput(fn) { input.override = fn; },
  /** Puts them at (x, z), facing (fx, fz). */
  teleport(x, z, fx, fz) { walker.place(x, z, Math.atan2(fx - x, fz - z)); tick(1 / 60); },
  /** A fixed view for stills: eye and what it looks at. Call with nothing to see through their eyes again. */
  /** (for the stills: the eye's least height over the ground, as it was before Sprint 1 (0.35) and as it is) */
  set eyeOver(v) { EYE_OVER = Number(v); }, get eyeOver() { return EYE_OVER; }, set spearBack(v) { SPEAR_BACK = Number(v); }, get spearBack() { return SPEAR_BACK; },
  view(eye, target) { free = eye ? { position: new THREE.Vector3(...eye), target: new THREE.Vector3(...target) } : null; },
};
void head;
// Hand casting (blendi's, hands.js): Settings' Hand casting, or ?hands. Nothing of it is fetched, and no camera asked
// for, until it is turned on (hand-switch.js)
const handSwitch = spells && !duel ? createHandSwitch({ opts: { camera, cleave, scene, air, gaze, walker, ground: world.ground }, spells, weak: () => grade.name === 'low', keyIndex: lab.keyIndex, names: (k) => SPELLS.find((s) => s.key === k)?.name ?? k, view: { third: () => third, setThird: (v) => { third = v; }, me: Boolean(me) } }) : null;
Object.defineProperties(lab, { handSwitch: { value: handSwitch }, hands: { get: () => handSwitch?.hands ?? null } });

say('Letting the light in');
await turn();
keepAlpha(scene); if (staff) keepAlpha(staff.scene);
// The first frames are drawn before Patch is told the demo is ready, and each is waited for: the card builds a
// good deal the first time it draws a thing, after JavaScript has gone on, and that must not land after ready.
function gpuDone() {
  const gl = renderer.getContext();
  if (!gl || gl.isContextLost?.()) return Promise.resolve();
  const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
  if (!sync) return Promise.resolve();
  gl.flush();
  return new Promise((resolve) => {
    const poll = () => {
      if (gl.isContextLost?.()) { resolve(); return; }
      if (gl.clientWaitSync(sync, 0, 0) === gl.TIMEOUT_EXPIRED) return void setTimeout(poll, 4);
      gl.deleteSync(sync);
      resolve();
    };
    poll();
  });
}
// Everything magic draws is drawn in these frames too, small, a few metres ahead and gone again at once: a card
// builds a thing the first time it is really drawn, and that must not be the first time a spell is cast.
const ahead = new THREE.Vector3();
function warmMagic() {
  camera.getWorldDirection(ahead).multiplyScalar(7).add(camera.position);
  for (let kind = 0; kind <= 7; kind++) fx.spawn({ kind, x: ahead.x + (kind - 3) * 0.2, y: ahead.y, z: ahead.z, vx: 0.1, life: 0.04, size: 0.05, alpha: 0.03 });
  flames.extra = [ahead.x, world.ground(ahead.x, ahead.z), ahead.z];
  beam.warm(ahead.clone().setY(ahead.y - 0.6), ahead);
  blast.warm(ahead.clone().setY(world.ground(ahead.x, ahead.z)));
  hole.warm(ahead.clone());
  twister.warm(ahead.clone().setY(world.ground(ahead.x, ahead.z)));
  lodestar?.warm(ahead.clone());
  purple?.warm(ahead.clone());
  atomic?.warm(ahead.clone());
  time.warm(); domain?.warm();
  if (!earthDragons) earth?.warm();
  nadir?.warm(ahead.clone());
  world.warm?.(true);
}
timings.warm = [];
// (and what is shown over the view when there is something to fight: painted once, all but unseen, and put away with it)
const warmOver = (on) => { mahoraga?.warmHud(on); kings?.warmHud(on); combat?.prepaint?.(on); vfx?.warmHurt?.(on); if (!duelling) for (const id of ['hurt']) document.getElementById(id)?.classList.toggle('warm', on); };
// The plain load (the main menu first, over the title's picture) shows the menu as soon as it can be: the rest of the
// building, the first frames and the measure are done behind it, and a choice made before they are is acted on once
// they are. Any other load (a link into a mode, the duel, Patch's test, a film) waits for all of it, as it did.
const menuEarly = !capture && !testing && !duel && !bossMode && !bossFight && !trainingAsked && Boolean(spells) && !['sandbox', 'king', 'gym', 'feel', 'verdict', 'still'].some((k) => q.has(k));
gentle = menuEarly;
if (!gentle) wantNow();
const settling = (async () => {
  // (with what Hyperion first shows in his last move shown too, and the speck of what the Cleave cuts off the land, so
  // that neither is built in the middle of play; and in his own Boss Mode, the King or the General, so that his
  // arrival is not)
  hyperion?.warm(true); world.warm?.(true);
  if (!capture) {
    building.push(post.compile(scene, camera, staff), shadowsCompile(scene));
    if (bossAsked === 'orvane' && kings) building.push(kings.whenReady);
    if (bossAsked === 'mahoraga' && mahoraga) building.push(mahoraga.whenReady);
    // (and in a boss fight the feel director's own shapes, built once he is: so the first moment named is not built mid-fight)
    if (bossAsked === 'orvane' && vfxWarm) building.push(vfxWarm);
    // (and the King and the General, made away from the page and built as each is ready: the first frames draw each a
    // few times, small, to have him ready, and he would be built in them the slow way. Not for ever, once the meadow is
    // wanted: a card that is slow to make them is not kept from it)
    const from = performance.now(), longEnough = () => new Promise((resolve) => setTimeout(resolve, 8000 - (performance.now() - from)));
    building.push(Promise.race([Promise.all([kings?.whenReady, mahoraga?.whenReady]), wanted.then(longEnough)]));
    await Promise.all(building);
  }
  hyperion?.warm(false);
  lap('shaders');
  // (and the book of spells, under the cover: laid out and drawn now, not when it is first held up. It is left there
  // until they begin: these few frames are too busy for the page to finish painting it, and whoever is reading the
  // cover is giving it all the time it wants)
  // (behind the menu, what the first frame would give the card all at once is given to it first, a few things a frame)
  seen.everything = true;
  const giveOut = (hidden) => making.give(scene, (some) => post.drawOnly(scene, camera, some), hidden);
  if (menuEarly) await giveOut([kings?.first?.figure, ...(mahoraga?.bodies ?? [])].filter(Boolean));
  await book?.warm(true, menuEarly ? making.next : null);
  if (menuEarly) await making.next();
  warmOver(true);
  if (menuEarly) await making.next();
  for (let i = 0; i < (capture ? 3 : 6); i++) {
    const t = performance.now();
    if (i > 0) warmMagic();
    if (i === 1 && menuEarly) await giveOut();
    seen.everything = i < 2;
    // (Erebus's: everything of his drawn in these frames, a share of it a frame, so that none of it is first built in
    // his fight: night-boss.js `warm`. Upstream measured the whole of it in one frame holding the page 1.4 s)
    if (erebus && !capture) erebus.warm(1, [i, 6]);
    tick(1 / 60);
    if (!capture) {
      await gpuDone(); say('Letting the light in');
      if (menuEarly && !startWaits) await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
      else await turn();
    }
    timings.warm.push(Math.round(performance.now() - t));
  }
  world.warm?.(false);
  if (capture || testing) { book?.warm(false); warmOver(false); }
  nadir?.unwarm();
  lap('first frames');
  // (the measure, once nothing more is being built: frames timed while the card is still building are not what it can draw)
  if (!capture) { await gpuDone(); await turn(); }
  await findGrade();
  lap('its measure');
  settled = true; settledThen();
  // (the recordings not wanted at once are decoded now, one at a time: sound.js)
  sound?.idle?.();
})();
if (!menuEarly) await settling;

const touchSync = {};
const budget = createBudget({ world, ruin, sharp, fx, refresh });
lab.budget = budget;
lab.mobile = { info: mobileInfo, get tier() { return deviceTier; }, refresh, orientation: orientationGuard, get touch() { return touchCtl; } };
let last = performance.now(), lastRaf = last;
function run() {
  last = performance.now(); lastRaf = last;
  // (every frame also looks at the window's size itself, in case a resize was ever missed)
  const going = settled && shown && (begun || titled) && !paused && !capture;
  // (stopped with a menu over it, sound goes on: the menu has sounds of its own, and the world is turned down under it;
  // also keep sound awake while waiting on settling after a menu click so a slow GPU never suspends the unlocked context)
  if (sound && !capture) { if (going || ((menuUp || startWaits) && shown)) sound.wake(); else sound.sleep(); }
  renderer.setAnimationLoop(going ? () => {
    const now = performance.now();
    const rafMs = Math.max(0, now - lastRaf);
    lastRaf = now;
    refresh.sample(rafMs);
    if (refresh.shouldSkip(now - last)) return;
    if (innerWidth !== fitW || innerHeight !== fitH) fitView();
    const rawMs = Math.max(0, now - last);
    autoGrade(rawMs); sayGrade(now); countFrame(now);
    sharp.begin();
    tick(rawMs / 1000);
    budget.frame(rawMs, performance.now() - now, camera.position);
    sharp.judge(rawMs);
    last = now;
  } : null);
}
fitView();
loaded = true;
run();
// (ui/hand: no wall of controls over the game; they are in the pause menu's Controls and the book)
if (sound && capture) await sound.ready;
if (!capture) {
  // Stopped: when the window is left, when the mouse is let go (Esc is Patch's, and lets it go), on P, or on a pad's
  // Start. Never while Patch tests it: its window cannot hold the mouse.
  const pauseEl = document.getElementById('pause'), resume = document.getElementById('resume'), begin = document.getElementById('begin');
  const dom = renderer.domElement;
  // (while the game is played the view itself holds the focus, and no button or link of the page does: a pad on an
  // iPad can be the iPad's too, moving through what can be focused and pressing it (#42); and the keys go to the game,
  // not to Patch's page round it. Taken only from nothing, from what is no longer shown, or from the menu going away:
  // never from a box being written in, nor from what moves through its own buttons by focus (a duel's result, its kits))
  dom.tabIndex = -1; dom.style.outline = 'none';
  const takeFocus = () => {
    const a = document.activeElement;
    if (a === dom || !(!a || a === document.body || !a.getClientRects().length || a.closest('#lobby'))) return;
    a?.blur?.(); dom.focus({ preventScroll: true });
  };
  let byPad = false, locked = false, device = mobileInfo.isMobile ? 'touch' : 'keys';
  const wantLock = () => !testing && !byPad && device !== 'touch' && !touchCtl?.active;
  const maybeLock = () => { if (wantLock()) lockPointer(dom); else if (mobileInfo.isMobile) orientationGuard?.tryLock(false); };
  // what they are told follows what they last used: a pad left plugged in changes nothing for someone on the keys
  // (and a pad is shown as the kind it is: a PlayStation pad's shapes, or another's letters; `SET.pad` can say which)
  let padKind = 'xbox';
  const kind = () => (SET.pad === 'ps' || SET.pad === 'xbox' ? SET.pad : padKind);
  const G = (b) => glyph(kind(), b), dot = ' &middot; ';
  let shownAs = '';
  const showDevice = (force = false) => {
    const as = device === 'pad' ? kind() : device === 'touch' ? 'touch' : 'keys';
    if (!force && as === shownAs) return;
    shownAs = as;
    hintPad = as === 'keys' || as === 'touch' ? null : G;
    const isTouch = as === 'touch';
    timeSay = isTouch ? 'Tap <b>Resume Time</b> to start time again' : `${as === 'keys' ? `<b>${binds.label('time')}</b>` : G('west')} Start time again`;
    castSay = isTouch ? '<b>Cast</b> orb &middot; hold &amp; drag to aim' : as === 'keys' ? '<b>Left click</b> Cast' : `${G('r2')} Cast`;
    changeSay = isTouch ? 'Tap a medallion below to switch spell' : as === 'keys' ? `<b>${binds.slotsSummary()}</b> or <b>Scroll</b> Change spell` : `${G('l1')} ${G('r1')} Change spell`;
    shieldSay = isTouch ? 'Hold <b>Shield</b> button' : as === 'keys' ? 'Hold <b>Right click</b> Shield' : `Hold ${G('l2')} Shield`;
    bookSay = isTouch ? `Tap <b>Spellbook</b>: all ${SPELLS.length} spells` : as === 'keys' ? `<b>${binds.label('book')}</b> Spellbook: all ${SPELLS.length} spells` : `${G('book')} Spellbook: all ${SPELLS.length} spells`;
    resetSay = isTouch ? { once: 'Pause menu to reset', held: 'Pause menu to reset' } : as === 'keys' ? { once: `<b>${binds.label('reset')}</b> Reset the meadow`, held: 'Hold to reset' } : { once: `${G('north')} Hold to reset the meadow`, held: `${G('north')} Hold to reset` };
    bossesSay = isTouch ? `Tap <b>Menu</b>, then <b>Bosses</b>: start with ${HYPERION_BOSS.name} on Easy` : as === 'keys' ? `<b>${binds.label('pause')}</b> Menu, then <b>Bosses</b>: start with ${HYPERION_BOSS.name} on Easy` : `${G('start')} Menu, then <b>Bosses</b>: start with ${HYPERION_BOSS.name} on Easy`;
    resume.textContent = isTouch ? 'Tap to resume' : as === 'keys' ? 'Click to resume' : 'Press Start to resume';
    if (begin && !testing) begin.textContent = isTouch ? 'Tap to begin' : 'Click to begin';
    cutSay = isTouch ? 'Swipe across glass to cut' : as === 'keys' ? 'Drag to cut' : `${G('r2')} Hold &middot; ${G('rs')} Draw`;
    shrineSay = isTouch ? (r) => `Tap <b>Slow</b> or <b>Fast</b> &middot; Size ${r} m` : as === 'keys' ? (r) => `<b>${binds.label('slot1')}</b> Slow &middot; <b>${binds.label('slot2')}</b> Fast &middot; <b>Scroll</b> Size ${r} m` : (r) => `${G('l1')} Slow &middot; ${G('r1')} Fast &middot; ${G('dpad')} Size ${r} m`;
    prompt.html = null; // (said again in the device's own terms)
    // (how the book is chosen from; and how its page is turned, where it has more than the one)
    { const many = (book?.leaves ?? 1) > 1, keys = as === 'keys';
      // (the book's one work is the keys (ui/playtest 2026-12-04). By the mouse: a click asks which key, the right
      // button held is the wheel of keys to flick. By a pad: stepped through, and the four on the right)
      // (ui/hand: COPY-AUDIT's footers, one to each state of the book: the input in <b>, then what it does)
      const stay = isTouch ? `<b>Tap a spell</b> Assign to slot${dot}<b>Tap Close</b> Return`
        : keys ? `<b>Click</b> Put on a key${dot}<b>Hold right button</b> Flick to a key${many ? `${dot}<b>Scroll</b> Page` : ''}${dot}<b>${binds.label('book')}</b> Close`
        : `${G('south')} Put on a key${dot}${G('west')} Put on a key, book stays${dot}${G('east')} Close${many ? `${dot}${G('l1')} ${G('r1')} Page` : ''}`;
      book?.told(keys || isTouch ? 'keys' : 'pad', stay, stay, 'Choose a slot, then release', isTouch ? '<b>Tap a slot</b> Equip' : keys ? `Choose a slot${dot}<b>Click away</b> Cancel` : `${G('south')} Confirm${dot}${G('east')} Cancel`, `<b>&larr; &rarr;</b> Slot${dot}${G('south')} Confirm${dot}${G('east')} Cancel`); }
    if (duel) duel.device = as === 'touch' ? 'keys' : as;
    menu?.foot(isTouch ? 'Tap to choose' : as === 'keys' ? `Arrows move${dot}Enter chooses${dot}Esc goes back` : `${G('dpad')} moves${dot}${G('south')} chooses${dot}${G('east')} goes back`, isTouch ? 'Tap to choose' : as === 'keys' ? `Arrows move${dot}Enter chooses` : `${G('dpad')} moves${dot}${G('south')} chooses`, isTouch ? 'Tap Back' : as === 'keys' ? 'Esc goes back' : `${G('east')} goes back`);
    if (menu?.shown) menu.draw();
    told();
  };
  binds.onChange(() => showDevice(true));
  const useDevice = (d) => { if (d !== device) device = d; syncTouchMode?.(); showDevice(); };
  const liveOnline = () => Boolean(net?.playing || sbNet?.active);
  const activeChat = () => (duel ? duelChat : sbChat);
  // (never while another player is being fought or sharing a meadow: their page goes on, and so must this)
  // (stopped, the menu is over it: to carry on, to see the controls, to change a setting, or to leave)
  const setPaused = (v) => {
    if (!begun || testing || v === paused || (v && liveOnline())) return;
    paused = v;
    if (v) activeChat()?.close();
    if (menu) { menuUp = v; sound?.dull(v); if (v) page('pause'); else shut(); } else pauseEl.hidden = !v;
    // (and going on, what was pressed while stopped is not acted on: Space chooses Resume in the menu, and he jumped for it)
    // (a spell being gathered comes to nothing: stopping the game never throws it; the Shrine's music and the cries wait)
    if (v) { spells?.cancelHold(); padCast = false; touchCtl?.forget?.(); } else input.forget();
    chant?.pause(v); cry?.pause(v);
    // (and the boss's own music and night stop with it: the frame that ran them does not run under the menu)
    solo()?.setPaused?.(v);
    nights?.setPaused(v);
    run();
  };
  // The title: the meadow alive behind the menu, the two wizards standing in the ring, the eye going slowly by.
  // (Where the game is a duel; the sandbox keeps its plain cover for now.)
  const titleOn = Boolean(duel) && !testing, online = Boolean(net?.available) || (!duel && Boolean(window.patch?.rooms));
  // The main menu first: a plain load of the page (what Patch opens: index.html) shows the main menu over the title's
  // picture as soon as it has loaded, in place of "Click to begin" (the first choice made in it is the gesture that wakes
  // the sound and takes the mouse, as that click was). Sandbox begins the sandbox here, in place; Bosses is the Bosses
  // page; the duels are the duel's own load. Leave to the title comes back to it. A link that says where it goes skips
  // it: ?sandbox, ?boss=, ?duel, ?king, ?gym, ?feel, ?verdict, ?still.
  const menuFirst = !duel && !bossMode && !bossFight && !trainingAsked && Boolean(spells) && !testing && !['sandbox', 'king', 'gym', 'feel', 'verdict', 'still'].some((k) => q.has(k));
  let covered = false;
  // (the address of the main menu is the plain one: whatever said which load this is goes once it has been acted on,
  // so that a refresh, or Patch's own launch, is the main menu again. A boss fight keeps ?boss= while it is fought)
  const plainUrl = () => { const u = new URL(location.href); for (const k of ['duel', 'then', 'sandbox', 'boss', 'level']) u.searchParams.delete(k); return u.toString(); };
  const cleanUrl = () => { try { if (location.href !== plainUrl()) history.replaceState(history.state, '', plainUrl()); } catch { /* not ours to change */ } };
  // (flush any pending local & cloud profile save before navigating to another mode's URL)
  const leaveTo = (url) => { const wait = counted ? profile.flushCloud(450) : null; if (wait) wait.finally(() => { location.href = url; }); else location.href = url; };
  // (the duel's own load, for the duels chosen from the sandbox's menu: `then` says which to go straight into)
  const toDuelLoad = (then = '') => { const u = new URL(plainUrl()); u.searchParams.set('duel', ''); if (then) u.searchParams.set('then', then); leaveTo(u.toString().replace('duel=', 'duel')); };
  // (one main menu, whichever load it is: the duel's title is the same as the sandbox's, over the title's picture with
  // its painted name, the menu in the same place; the duel waits behind it, held. Not a reload of the plain page: that
  // would be a whole load each time a duel is backed out of, and the address is the plain one already)
  const showCover = () => { title.hidden = false; title.classList.remove('gone'); if (begin) begin.hidden = true; document.body.classList.add('covered'); };
  const hideCover = () => { document.body.classList.remove('covered'); title.classList.add('gone'); setTimeout(() => { if (!titled && !covered) title.hidden = true; }, 1400); };
  const toTitle = (page = 'main') => {
    titled = true; free = titleEye; titleT = 0; cleanUrl(); showCover();
    document.body.classList.add('titled'); document.body.classList.remove('menued', 'blurred');
    duel.held = true; duel.again(rulesKey);
    duelChat?.hide(); duelChat?.clear();
    menuUp = true; deaf = true; duel.deaf = true; if (music) music.on = true; syncTouchMode?.(); if (counted) profile.sync(boards); menu.show(page); run();
  };
  const fromTitle = () => {
    if (!titled) return;
    titled = false; free = null;
    document.body.classList.remove('titled', 'blurred'); hideCover();
    duel.held = false; menuUp = false; deaf = false; duel.deaf = false; if (music) music.on = false; menu?.hide();
    duelChat?.show();
  };
  leaveTitle = fromTitle;
  // (the sandbox's main menu: over the title's picture, which stays as it is; the meadow waits behind it, still)
  const toCover = (page = 'main') => {
    covered = true; cleanUrl(); showCover();
    document.body.classList.remove('menued', 'blurred');
    menuUp = true; deaf = true; if (music) music.on = true; syncTouchMode?.(); if (counted) profile.sync(boards); menu.show(page); told(); run();
  };
  const fromCover = () => { if (!covered) return; covered = false; document.body.classList.remove('covered', 'blurred'); menuUp = false; deaf = false; if (music) music.on = false; menu.hide(); };
  const start = (pad, chosen = false) => {
    if (begun) return;
    // (a choice is already waiting for the meadow: a key or a click meanwhile neither brings the menu back nor chooses again)
    if (startWaits) return;
    if (menuFirst && !chosen) { if (!covered) toCover(); return; }
    // (chosen before the meadow is ready, behind the menu: the menu goes, the loading line says so under the
    // title, and the game begins as soon as it is. perf: main.js `settling`)
    if (!settled) { if (!startWaits) { startWaits = true; wantNow(); if (loading) loading.textContent = 'Getting the meadow ready\u2026'; fromCover(); settledP.then(() => { startWaits = false; start(pad, true); }); } return; }
    fromCover();
    if (titled) { fromTitle(); if (duel) { duel.again(rulesKey); duel.forget(); } }
    if (!bossFight && !bossMode && !trainingAsked) cleanUrl();
    input.hush = true; input.forget();
    book?.warm(false); warmOver(false);
    begun = true; byPad = pad;
    takeFocus();
    sound?.dull(false);
    if (sound && !SET.sound) showSoundNote(true, true);
    if (sbNet?.active) sbChat?.show();
    title.classList.add('gone'); setTimeout(() => { if (begun) title.hidden = true; }, 1400);
    syncTouchMode?.();
    if (!pad && !testing && wantLock()) lockPointer(dom);
    track('mode_entered', { mode: modeName(), pad: Boolean(pad), touch: Boolean(touchCtl?.active) });
    const lv0 = bossMode ? level : bossLevelAsked;
    if (bossFight?.enter(bossId, lv0)) bossBegun(bossId, lv0);
    run();
  };
  // The ways in, and the rest of what the title's menu holds. A duel with a friend (a room of your own, and a link to
  // send them) and a quick match with whoever else is looking are there where another player can be fought (the game
  // is on Patch); practice against the rival the game makes, and the sandbox, are there anywhere.
  const lobby = document.getElementById('lobby'), grab = document.getElementById('grab');
  const WHY = { left: 'Your rival left', lost: 'The connection was lost', room_full: 'That room is full', room_not_found: 'That room is over', room_needs_update: 'Reload the page to play', not_signed_in: 'Sign in with Patch to play another player', duel_room: 'That code is for a duel. Open your friend\u2019s link to join it' };
  let copied = null, sbCopied = null, sbJoinDraft = '';
  // (in a game with the mouse let go and no menu up, they are told how to take it up again)
  const told = () => { if (grab) grab.hidden = !(begun && !paused && !locked && !menu?.shown && !testing && device !== 'pad' && device !== 'touch' && !touchCtl?.active); };
  // (what is kept from one visit to the next)
  // (Screen shake begins at less for those whose device asks for reduced motion; else, as both Flashes, at full)
  const SET = { sound: true, effects: 100, musicVol: 100, piece: 'achaidh', menu: 'paper', behind: true, sens: 100, pad: 'auto', quality: 'auto', fpsCap: 'auto', touch: 'auto', touchAim: true, haptics: true, fps: false, shake: typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches ? 'less' : 'full', flashes: 'full' };
  const MENUS = [['paper', 'paper'], ['clicks', 'soft clicks'], ['balafon', 'a balafon'], ['off', 'none']];
  const MADE = { ...SET }; // (as made, for Settings' Restore defaults)
  try { Object.assign(SET, JSON.parse(localStorage.getItem('small-magic.settings') ?? '{}')); } catch { /* nothing kept */ }
  // (music turned off before it had a slider stays off; and whatever was kept, each is a number in its slider's reach)
  if (SET.music === false) SET.musicVol = 0;
  delete SET.music; delete SET.look;
  const SLIDES = { effects: [0, 100], musicVol: [0, 100], sens: [10, 300] };
  for (const [k, [least, most]] of Object.entries(SLIDES)) SET[k] = Number.isFinite(SET[k]) ? Math.min(most, Math.max(least, SET[k])) : 100;
  const look0 = input.sensitivity, keep = () => { try { localStorage.setItem('small-magic.settings', JSON.stringify(SET)); } catch { /* nowhere to keep it */ } };
  // Native Glass Grimoire touch controls (src/touch.js): auto-enabled on mobile/coarse touch or ?touch, or via Settings.
  const aimProj = new THREE.Vector3(), aimRes = { dx: 0, dy: 0 };
  const getAimTarget = () => {
    let tx = 0, ty = 0, tz = 0, found = false;
    if (duel && duel.foe && !duel.foe.dead) {
      const f = duel.foe.feet; tx = f.x; ty = f.y + 1.25; tz = f.z; found = true;
    } else if (entities) {
      let bestD = 90;
      for (let i = 0; i < entities.list.length; i++) {
        const o = entities.list[i];
        if (!o.alive || o === player || o.faction === 'debris' || !entities.hostile(player, o)) continue;
        const d = Math.hypot(o.pos.x - walker.feet.x, o.pos.z - walker.feet.z);
        if (d < bestD) { bestD = d; tx = o.pos.x; ty = o.pos.y + (o.height ?? 1.8) * 0.55; tz = o.pos.z; found = true; }
      }
    }
    if (!found) return null;
    aimProj.set(tx, ty, tz).project(camera);
    if (aimProj.z > 1 || aimProj.z < -1) return null;
    aimRes.dx = aimProj.x;
    aimRes.dy = -aimProj.y;
    return aimRes;
  };
  let syncTouchMode = null;
  if (!testing) {
    touchCtl = createTouchControls({
      duel: Boolean(duel),
      duelKits,
      pvpSpells: PVP_SPELLS,
      spellsList: SPELLS,
      hasShield: Boolean(shield || erebusMode),
      canFly: Boolean(shades && !bossAsked && !bossMode),
      haptics,
      onUse: () => { if (device !== 'touch') { device = 'touch'; syncTouchMode?.(); showDevice(); } },
      onPause: () => { if (liveOnline()) page('pause'); else setPaused(!paused); },
      onView: () => { if (me) third = !third; },
      onSelectSpell: (idx) => { if (spells && !book?.shown && !paused && !menuUp && !deaf) spells.select(idx); },
      onCancelCast: () => { if (cleave?.locked) cleave.cancel(); spells?.cancelHold(); },
      onShrinePick: (n) => { shrine?.choose?.(n); },
      onShrineVow: (delta) => { shrine?.vow?.(delta); },
      onAllyOrder: (order) => { if (mahoraga?.command(order)) { orderTip.say = { attack: 'Attack', guard: 'Guard', follow: 'Follow' }[order]; orderTip.left = 1.6; } },
      getSensitivity: () => (SET.sens ?? 100) / 100,
      getAimAssist: () => Boolean(SET.touchAim),
      getAimTarget,
    });
    input.touch = touchCtl;
    // Direct native touch support for the Spellbook (#book): tap any medallion or wheel slot, plus Close button.
    const bookBox = document.getElementById('book');
    if (book && bookBox) {
      const bkClose = document.createElement('button');
      bkClose.type = 'button'; bkClose.className = 'bk-close'; bkClose.textContent = 'Close';
      bkClose.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); takeUp(book.drop()); haptics.tap(); });
      bookBox.appendChild(bkClose);
      let bkTouchId = null;
      bookBox.addEventListener('pointerdown', (e) => {
        if (!book.shown || e.pointerType !== 'touch' || e.target?.closest?.('.bk-close')) return;
        e.preventDefault(); e.stopPropagation();
        bkTouchId = e.pointerId;
        book.pointAt(e.clientX, e.clientY);
        takeUp(book.take());
        spells?.release();
        try { bookBox.setPointerCapture?.(e.pointerId); } catch { /* synthetic or cancelled pointer */ }
        haptics.tap();
      });
      bookBox.addEventListener('pointermove', (e) => {
        if (!book.shown || e.pointerId !== bkTouchId) return;
        e.preventDefault();
        book.pointAt(e.clientX, e.clientY);
      });
      const bkEnd = (e) => {
        if (e.pointerId !== bkTouchId) return;
        bkTouchId = null;
        if (book.shown) takeUp(book.lift());
      };
      bookBox.addEventListener('pointerup', bkEnd);
      bookBox.addEventListener('pointercancel', bkEnd);
    }
  }
  const coarseQuery = typeof matchMedia === 'function' ? matchMedia('(hover: none) and (pointer: coarse)') : null;
  const isTouchEnv = () => Boolean(mobileInfo.isMobile || mobileInfo.forced || coarseQuery?.matches);
  syncTouchMode = () => {
    const mode = mobileInfo.forced ? 'on' : (SET.touch ?? 'auto');
    const want = Boolean(touchCtl) && (mode === 'on' || (mode === 'auto' && (isTouchEnv() || device === 'touch')));
    touchCtl?.setVisible(want && begun);
    input.lockable = !want;
    if (want && document.pointerLockElement === dom) document.exitPointerLock?.();
    told();
  };
  // Live-react when Chrome DevTools Responsive Mode / tablet keyboard dock toggles pointer type.
  coarseQuery?.addEventListener?.('change', () => {
    if (coarseQuery.matches && SET.touch !== 'off') device = 'touch';
    else if (!mobileInfo.forced && !mobileInfo.isMobile && SET.touch === 'auto' && device === 'touch') device = 'keys';
    syncTouchMode();
    showDevice();
  });
  // Auto-switch cleanly into touch mode on first finger tap anywhere on a touch screen.
  if (!testing) {
    addEventListener('touchstart', () => {
      if (device !== 'touch' && SET.touch !== 'off') { device = 'touch'; syncTouchMode(); showDevice(); }
    }, { passive: true });
    // If a touch tap lands while the page hasn't begun (or while #grab is showing), start/enter touch cleanly.
    addEventListener('pointerdown', (e) => {
      if (e.pointerType !== 'touch') return;
      const chat = activeChat();
      if (chat?.open || e.target?.closest?.('#duel-chat, #lobby, #rotate-guard')) return;
      if (SET.touch !== 'off' && device !== 'touch') { device = 'touch'; syncTouchMode(); showDevice(); }
      if (!begun && !titleOn && !covered) start(false);
    }, { passive: true });
  }
  // (half way along is heard as about half as loud: the ear goes by ratios, so the gain is the square)
  const gainOf = (pct) => (pct / 100) ** 2;
  const levels = () => {
    const m = gainOf(SET.musicVol), off = SET.musicVol === 0;
    if (sound) sound.volume = gainOf(SET.effects);
    if (music) { music.off = off; music.master = m; }
    if (hyperion) { hyperion.music = !off; hyperion.musicVolume = m; }
    if (erebus) { erebus.music = !off; erebus.musicVolume = m; }
    musicNow.off = off; musicNow.m = m; if (nights) { nights.music = !off; nights.musicVolume = m; }
    for (const score of [hymn, anthem, dirge, gazeBeats, chant]) if (score) { score.off = off; score.master = m; }
    input.sensitivity = look0 * SET.sens / 100; input.padLook = SET.sens / 100;
  };
  const slide = (k, step) => ({ min: SLIDES[k][0], max: SLIDES[k][1], step, value: SET[k], set: (v) => { SET[k] = v; levels(); keep(); } });
  let qualityWas = null;
  const settle = () => {
    showFps(SET.fps);
    refresh.mode = SET.fpsCap ?? 'auto';
    haptics.enabled = SET.haptics !== false;
    syncTouchMode?.();
    if (!q.has('shake')) steady.shake = SHAKES[SET.shake] ?? 1;
    if (!q.has('flashes')) steady.flash = FLASHES[SET.flashes] ?? FLASHES.full;
    // (the measure of quality: what Settings says; at `auto` the game finds it for itself, and chosen afresh it begins again from all of it)
    if (!grade.fixed && SET.quality !== qualityWas) {
      const first = qualityWas === null; qualityWas = SET.quality;
      if (GRADES.includes(SET.quality)) { grade.auto = false; regrade(SET.quality); }
      else { grade.auto = true; if (!first) { regrade('high'); findGrade(); } auto.left = 600; auto.frames.length = 0; auto.slow = 0; }
    }
    if (sound) sound.quiet = !SET.sound;
    if (music) { music.quiet = !SET.sound; music.piece = SET.piece; }
    chant?.setQuiet(!SET.sound);
    solo()?.setQuiet?.(!SET.sound);
    nights?.setQuiet(!SET.sound);
    levels();
    bookSounds = SET.menu;
    third = Boolean(SET.behind) && Boolean(me) && !q.has('first');
    keep();
  };
  // (what only ?dev can change is as made for everyone else, whatever was kept from a visit with ?dev)
  if (!dev) SET.menu = 'paper';
  // The title's music (music.js): on while the title is up, and waiting for the first key or click as all sound must.
  const music = !testing && !q.has('nosound') && !q.has('nomusic') ? createMusic() : null;
  if (music) for (const what of ['pointerdown', 'mousedown', 'touchstart', 'touchend', 'keydown']) addEventListener(what, () => music.wake());
  const soundNoteEl = document.getElementById('sound-note');
  let soundNoteT = 0;
  function showSoundNote(muted, remind = false) {
    if (!soundNoteEl || testing) return;
    clearTimeout(soundNoteT);
    const key = binds.label('mute');
    soundNoteEl.textContent = muted ? `${remind ? 'Sound is off' : 'Sound muted'} \u00b7 ${key} to unmute` : 'Sound on';
    soundNoteEl.hidden = false;
    soundNoteEl.classList.add('on');
    soundNoteT = setTimeout(() => { soundNoteEl.classList.remove('on'); soundNoteT = setTimeout(() => { soundNoteEl.hidden = true; }, 260); }, remind ? 3200 : 2000);
  }
  onQuiet = (v) => {
    SET.sound = !v;
    settle();
    if (menu?.shown && menu.page === 'settings') menu.draw();
    showSoundNote(v);
  };
  lab.music = music;
  if (!testing) settle();
  const BACK = { do: 'back', text: 'Back' };
  const key = (k, what) => `<div><i>${k}</i><span>${what}</span></div>`;
  // (a spell's name as the game calls it now: never written out here, so a rename is made in one place, spells.js)
  const nm = (k) => ALL_SPELLS.find((x) => x.key === k)?.name ?? k;
  // (a boss fight's other button, said for each spell carried that has one: `on`, the button as it is called)
  const carries = (k) => Boolean(spells?.bar.some((i) => SPELLS[i]?.key === k));
  // (with the shield on it, it is the shield whatever is carried)
  const shieldLine = (on) => (shield ? [[`${on}, hold`, 'Shield. Raise it just as a blow lands to block it for free']] : []);
  const altLines = (on) => (shield ? shieldLine(on) : [['vermilion', 'Also shoots'], ['cleave', 'Cancel the cut']].filter(([k]) => carries(k)).map(([k, said]) => [`${on}, with ${nm(k)}`, said]));
  const beamLine = (on) => (shield && carries('constellation') ? [[`${on}, with ${nm('constellation')}`, 'Fire the great beam']] : []);
  const whyNot = () => (net?.state.why ? `<p><b>${WHY[net.state.why] ?? 'Could not connect'}</b></p>` : '');
  // (the page each is a part of, where the menu is the title's: in a game they are all the pause menu's)
  const UP = { friend: 'with', sbfriend: 'with', quick: 'duel', rules: 'duel', controls: 'settings', credits: 'settings' };
  const above = (from) => (begun && from !== 'credits' ? 'pause' : UP[from] ?? 'main');
  const rankLine = () => `${profile.rank.name} ${profile.rank.numeral}`;
  const pages = {
    main: () => ({
      // (why a duel did not start is said under the choices, not over them: the main menu stands in the one place always)
      // (Bosses second, under Sandbox: the two ways in that are always there to play alone, the boss fights being the new
      // one, ahead of the duels, two of which are only on Patch)
      lines: [
        // (`say`: what each is, in a line under the choices while it is the one marked: menu.js)
        { do: 'sandbox', text: 'Sandbox', say: `All ${SPELLS.length} spells in an open meadow. No goal: try anything.` },
        { do: 'bosses', text: 'Bosses', say: `Graded boss fights. Start with ${HYPERION_BOSS.name} on Easy.` },
        { do: 'duel', text: 'Duel', say: 'One wizard against another: a stranger, or the computer.' },
        { do: 'with', text: 'Play with a friend', off: !online, say: 'Send a friend a link: duel them, or share the sandbox.' },
        { do: 'profile', text: 'Profile', value: rankLine(), say: 'Your rank, your best fights, feats and spell mastery.' },
        { do: 'settings', text: 'Settings', say: 'Sound, camera, controls and credits.' },
        { do: 'feedback', text: 'Feedback & Bugs', value: feedbackUi?.unread ? `${feedbackUi.unread} new` : '', say: 'Report a bug or suggest a spell, boss or change. Every note is read.' },
        // (last: never in the way of playing)
        { do: 'support', text: SUPPORT, say: 'Tips keep updates coming, and your name can go in the credits.' },
      ],
      after: whyNot(),
    }),
    // (the duels against whoever is there, and what is brought to them)
    duel: () => ({
      title: 'Duel',
      lines: [
        { do: 'quick', text: 'Quick match', off: !online, say: 'Duel whoever else is looking for a match.' },
        { do: 'practise', text: 'Practise', say: 'Duel a wizard played by the computer.' },
        { do: 'loadout', text: 'Loadout', value: duelKits.presetName, say: 'Choose the spells you bring to duels.' },
        dev && duel && { do: 'rules', text: 'Rules', value: duel.sets[rulesKey].name, say: 'Which rules duels are fought by.' },
        BACK,
      ],
      after: whyNot(),
    }),
    with: () => ({
      title: 'Play with a friend',
      lines: [
        { do: 'friend', text: 'Duel', off: !online, say: 'Make a duel and send a friend the link.' },
        { do: 'sbfriend', text: 'Sandbox', off: !online, say: 'Explore the meadow together and toggle 1v1 PvP freely.' },
        BACK,
      ],
      after: whyNot(),
    }),
    friend: () => ({ title: 'Duel a friend', text: `<p>Send your friend the link</p>${copied && !copied.copied ? `<p class="link">${copied.link}</p>` : ''}`, lines: [{ do: 'copy', text: copied?.copied ? 'Link copied' : 'Copy link' }, BACK] }),
    sbfriend: () => {
      const s = sbNet?.state ?? { phase: 'off' };
      const why = s.why ? `<p><b>${WHY[s.why] ?? 'Could not connect'}</b></p>` : '';
      if (s.phase === 'joining') return { title: 'Sandbox with a friend', text: '<p>Connecting to meadow\u2026</p>', lines: [BACK] };
      if (s.phase === 'waiting') {
        const linkHtml = sbCopied && !sbCopied.copied ? `<p class="link">${sbCopied.link}</p>` : '';
        return {
          title: 'Sandbox with a friend',
          text: `<p>Send your friend the invite link, or share code <b>${s.code ?? ''}</b>.</p>${linkHtml}${why}`,
          lines: [
            { do: 'sb-copy', text: sbCopied?.copied ? 'Invite link copied' : 'Copy invite link' },
            begun ? { do: 'resume', text: 'Back to meadow' } : { do: 'sb-enter', text: 'Enter meadow while waiting' },
            { do: 'sb-leave', text: 'Close room' },
            BACK,
          ],
        };
      }
      if (s.phase === 'connected') {
        return {
          title: 'Sandbox with a friend',
          text: `<p>Sharing the meadow with <b>${s.friend ?? 'Friend'}</b>${s.code ? ` &middot; Room <b>${s.code}</b>` : ''}.</p><p class="small">Toggle 1v1 PvP anytime here or by typing <b>/pvp</b> in chat (Enter).</p>`,
          lines: [
            { do: 'sb-pvp', text: 'PvP 1v1', value: sbFriend?.pvp ? 'on (1v1)' : 'off (co-op)' },
            sbFriend?.pvp && { do: 'sb-reset-score', text: 'Reset 1v1 score', value: `${sbFriend.scores.me} \u2013 ${sbFriend.scores.them}` },
            begun && { do: 'sb-tp', text: 'Teleport to friend' },
            begun ? { do: 'resume', text: 'Resume' } : { do: 'sb-enter', text: 'Enter meadow' },
            { do: 'sb-leave', text: "Leave friend's meadow" },
            BACK,
          ],
        };
      }
      return {
        title: 'Sandbox with a friend',
        text: `<p>Invite a friend into an open meadow with all ${SPELLS.length} spells. Toggle 1v1 PvP on or off freely at any time.</p>${why}`,
        lines: [
          { do: 'sb-host', text: 'Host a meadow', off: !online, say: 'Open a 2-player Sandbox room and get an invite link.' },
          { do: 'sbjoin', text: 'Join by room code', off: !online, say: "Enter a friend's room code to join their meadow." },
          BACK,
        ],
      };
    },
    sbjoin: () => ({
      title: 'Join by room code',
      text: `<p>Enter the room code your friend shared:</p><div class="sb-code-row"><input class="sb-code" type="text" maxlength="12" autocomplete="off" spellcheck="false" placeholder="CODE" value="${sbJoinDraft.replace(/"/g, '&quot;')}" /></div>`,
      lines: [
        { do: 'sb-join-go', text: 'Join meadow' },
        { do: 'sbfriend', text: 'Back' },
      ],
    }),
    // (nobody may be looking just then: the wait can be spent against the game's own rival, and the match begins
    // over it when someone comes)
    quick: () => ({ title: 'Quick match', text: '<p>Looking for a rival</p>', lines: [{ do: 'warmup', text: 'Practise while you wait' }, BACK] }),
    joining: () => ({ title: net?.state.mode === 'quick' ? 'Quick match' : 'Duel a friend', text: '<p>Joining</p>', lines: [BACK] }),
    rules: () => ({ title: 'Rules', text: '<p class="small">Which rules a duel is fought by, while they are being tried</p>', lines: [...Object.entries(duel.sets).map(([k, v]) => ({ do: 'pick', rules: k, text: v.name, on: k === rulesKey })), BACK] }),
    // (what each key and button does, in plain words, for what is in hand and for where they are: the duel, a boss
    // fight (no book, no flying, no Mahoraga's orders, no reset), or the sandbox)
    controls: () => ({
      title: 'Controls',
      text: `${handSwitch?.guide() ?? ''}<div class="keys">${(device === 'touch' ? (duel
        ? (() => {
            const k = duelKits.kit;
            const prim = k.primary === 'fire' ? [['Cast orb (tap)', 'Lightning'], ['Cast orb (hold & slide)', 'Fire; slide thumb while holding to aim']] : [['Cast orb (hold & slide)', `${PVP_SPELLS[k.primary].name}: ${PVP_SPELLS[k.primary].summary}`]];
            return [['Left side', 'Floating analog movement joystick (push edge to sprint)'], ['Right side', 'Drag to aim camera'], ...prim, ['Ward button', 'Hold to ward incoming spells'], ['Dash button', 'Dash; swipe upward to vault'], ['Jump button', 'Jump; tap again in air for double jump'], ['Ability arc', `${PVP_SPELLS[k.utility].name}, ${PVP_SPELLS[k.heavy].name}, ${PVP_SPELLS[k.control].name}`], ['Top pills', 'Pause menu & camera view']];
          })()
        : [['Left side', 'Floating analog movement joystick (push outer ring to sprint)'], ['Right side', 'Drag anywhere to look around'], ['Cast orb', 'Tap or hold to cast; slide thumb on Cast to aim while charging'], ['Drag to Cancel (✕)', 'While holding a charged spell, drag to ✕ to cancel safely'], ['Dash button', 'Dash / Perfect Dodge; swipe upward to aerial vault'], ['Shield button', shield ? 'Hold to raise Shield; tap just before impact to parry' : 'Alternate spell action'], ['Jump button', shades && !bossFight && !bossMode ? 'Jump; double-tap to Fly (Rise / Sink buttons appear)' : 'Jump'], ['Spell dock', 'Tap any medallion at bottom to switch spell instantly'], ...(!bossFight && !bossMode ? [['Spellbook icon', `Open all ${SPELLS.length} spells; tap a spell then a slot to equip`]] : []), ['Cleave', 'Swipe directly across the glass to draw your cut'], ['Lock button', 'Toggle soft camera lock-on during fights']])
        : device === 'pad' ? (duel
        ? (() => {
            const k = duelKits.kit;
            const prim = k.primary === 'fire' ? [[`${G('r1')}, tap`, 'Lightning'], [`${G('r1')}, hold`, 'Fire; hold longer for a bigger one']] : [[G('r1'), `${PVP_SPELLS[k.primary].name}: ${PVP_SPELLS[k.primary].summary}`]];
            return [[G('ls'), 'Move'], [G('rs'), 'Aim'], [G('south'), 'Jump; again in the air for a double jump'], [G('r2'), `Dash; with ${G('south')} held, upward`], ...prim, [G('l2'), 'Ward'], [G('west'), `${PVP_SPELLS[k.utility].name}`], [G('north'), `${PVP_SPELLS[k.heavy].name}`], [G('l1'), `${PVP_SPELLS[k.control].name}`], [G('r3'), 'Change the camera'], [G('start'), 'Pause']];
          })()
        : bossFight || bossMode
          ? [[G('ls'), 'Move'], [G('rs'), 'Look'], [G('l3'), 'Sprint'], [G('south'), 'Jump'], [G('east'), `Dash; with ${G('south')} held, upward`], [G('r2'), 'Cast the spell in hand; hold for more'], [`${G('l1')} ${G('r1')}`, 'Previous or next spell'], ...altLines(G('l2')), [G('r3'), 'Change the camera'], [G('start'), 'Pause: resume, retry or leave the fight']]
          : [[G('ls'), 'Move'], [G('rs'), 'Look'], [G('l3'), 'Sprint'], [G('south'), 'Jump'], [G('east'), `Dash; with ${G('south')} held, upward`], [G('r2'), 'Cast the spell in hand; hold for more'], ...shieldLine(G('l2')), ...beamLine(G('north')), [`${G('l1')} ${G('r1')}`, 'Previous or next spell'], [G('book'), 'Spellbook: how each spell is cast, and which key it is on'], [G('west'), 'Start time again, whatever is in hand'], ...(shades ? [[`${G('south')} twice`, `Fly: hold ${G('south')} to rise, ${G('dpad')} down to sink, ${G('south')} twice to land`]] : []), [`${G('north')}, hold`, 'Reset the meadow'], [G('r3'), 'Change the camera'], [G('start'), 'Pause']])
        : duel ? (() => {
            const k = duelKits.kit;
            const prim = k.primary === 'fire' ? [['Left click, tap', 'Lightning'], ['Left click, hold', 'Fire; hold longer for a bigger one']] : [['Left click', `${PVP_SPELLS[k.primary].name}: ${PVP_SPELLS[k.primary].summary}`]];
            return [[binds.moveLabel(), 'Move'], [binds.label('jump'), 'Jump; again in the air for a double jump'], [binds.label('dash'), `Dash; with ${binds.label('jump')}, upward`], ...prim, ['Right click', 'Ward'], [binds.label('wall'), `${PVP_SPELLS[k.utility].name}`], [`${binds.label('drop')} or Middle click`, `${PVP_SPELLS[k.heavy].name}`], [binds.label('allyAttack'), `${PVP_SPELLS[k.control].name}`], ['Enter', 'Chat'], [binds.label('view'), 'Change the camera'], [`${binds.label('pause')} or Esc`, 'Pause'], [binds.label('mute'), 'Sound on or off']];
          })()
        : bossFight || bossMode
          ? [[binds.moveLabel(), 'Move'], ['Mouse', 'Look'], [binds.label('jump'), 'Jump'], [binds.label('dash'), `Dash; with ${binds.label('jump')}, upward. Hold to sprint`], ['Left click', 'Cast the spell in hand; hold for more'], [`${keysSaid()} or Scroll`, 'Change spell'], ...(bossMode ? [[`${binds.label('drop')}, in the air`, 'Dash down to the ground']] : []), ...altLines('Right click'), [binds.label('view'), 'Change the camera'], [`${binds.label('pause')} or Esc`, 'Pause: resume, retry or leave the fight'], [binds.label('mute'), 'Sound on or off']]
          : [[binds.moveLabel(), 'Move'], ['Mouse', 'Look'], [binds.label('jump'), 'Jump'], [binds.label('dash'), `Dash; with ${binds.label('jump')}, upward. Hold to sprint`], ...(shades ? [[`${binds.label('jump')} twice`, `Fly: hold ${binds.label('jump')} to rise, ${binds.label('sink')} to sink, ${binds.label('jump')} twice to land`]] : []), ['Left click', 'Cast the spell in hand; hold for more'], ...shieldLine('Right click'), ...beamLine(binds.label('wall')), [keysSaid(), 'Take the spell on that key'], ['Scroll', 'Previous or next spell'], [binds.label('book'), 'Spellbook: how each spell is cast, and which key it is on'], [binds.label('time'), 'Start time again, whatever is in hand'], [`${binds.label('allyAttack')}, ${binds.label('drop')}, ${binds.label('allyFollow')}`, `${nm('mahoraga')} as your ally: attack, guard, follow`], [binds.label('reset'), 'Reset the meadow'], [binds.label('view'), 'Change the camera'], [`${binds.label('pause')} or Esc`, 'Pause'], [binds.label('mute'), 'Sound on or off']]).map(([a, b]) => key(a, b)).join('')}</div>`,
      lines: [device !== 'pad' && device !== 'touch' && { do: 'binds', text: 'Customize keybinds', value: binds.presetName }, BACK],
    }),
    // (in a game: stopped, or, against another player, only the mouse let go, for their page goes on)
    pause: () => (bossFight ? {
      // (Boss Mode: Leave the fight is the Bosses page again)
      title: 'Paused', esc: 'resume',
      lines: [{ do: 'resume', text: 'Resume' }, { do: 'retry', text: 'Retry' }, { do: 'controls', text: 'Controls' }, { do: 'settings', text: 'Settings' }, { do: 'feedback', text: 'Feedback & Bugs' }, { do: 'unfight', text: 'Leave the fight' }],
    } : trainingAsked && gym ? {
      // (Training: the drills, and the way out to the Bosses page)
      title: 'Paused', esc: 'resume',
      lines: [{ do: 'resume', text: 'Resume' }, { do: 'drill-next', text: 'Next drill' }, { do: 'drill-prev', text: 'Previous drill' }, { do: 'controls', text: 'Controls' }, { do: 'settings', text: 'Settings' }, { do: 'feedback', text: 'Feedback & Bugs' }, { do: 'bosses', text: 'Bosses' }, { do: 'leave', text: 'Leave to the title' }],
    } : {
      title: net?.playing ? 'The duel goes on' : liveOnline() ? 'The game goes on' : 'Paused', esc: 'resume',
      lines: [
        { do: 'resume', text: 'Resume' },
        duel && { do: 'loadout', text: 'Duel Loadout', value: duelKits.presetName },
        sbNet && !sbNet.active && { do: 'sbfriend', text: 'Invite a friend', off: !online },
        sbNet?.waiting && { do: 'sb-copy', text: sbCopied?.copied ? 'Invite link copied' : 'Copy invite link', value: sbNet.state.code ?? '' },
        sbNet?.connected && { do: 'sb-pvp', text: 'PvP 1v1', value: sbFriend?.pvp ? 'on (1v1)' : 'off (co-op)' },
        sbNet?.connected && sbFriend?.pvp && { do: 'sb-reset-score', text: 'Reset 1v1 score', value: `${sbFriend.scores.me} \u2013 ${sbFriend.scores.them}` },
        sbNet?.connected && { do: 'sb-tp', text: 'Teleport to friend' },
        sbNet?.active && { do: 'sb-leave', text: sbNet.connected ? "Leave friend's meadow" : 'Close room' },
        solo()?.outcome && { do: 'hyperion-retry', text: 'Fight again' },
        !duel && !bossFight && !bossMode && !trainingAsked && spells && (device === 'touch' || touchCtl?.active) && { do: 'reset-meadow', text: 'Reset the meadow' },
        { do: 'controls', text: 'Controls' },
        { do: 'settings', text: 'Settings' },
        { do: 'feedback', text: 'Feedback & Bugs' },
        !duel && !sbNet?.active && spells && { do: 'bosses', text: 'Bosses' },
        { do: 'leave', text: net?.playing ? 'Leave the duel' : 'Leave to the title' },
      ],
    }),
    credits: () => ({
      title: 'Credits',
      text: '<p><b>Small Magic: Eclipse</b> is made by oddava, with Patch, from <i>Small Magic</i> by blendi.</p><div class="cr-links"><a href="https://x.com/oddava" target="_blank" rel="noopener noreferrer">X (@oddava)</a><a href="https://instagram.com/oddava_me" target="_blank" rel="noopener noreferrer">Instagram (@oddava_me)</a><a class="sup" href="' + SUPPORT_URL + '" target="_blank" rel="noopener noreferrer">&hearts; Support</a></div>' + supportersHtml() + '<p>Orvane, the Ashen King: his body is modelled in Blender for this game, and the Ashen Verdict is animated on his own rig in Blender. His fire, embers and ash are made in code.</p><p>The Warden is modelled and painted in Blender for this game, on a body from MakeHuman and a face from pixiv&rsquo;s VRoid samples, both CC0.</p><p>' + ALL_SPELLS.find((s) => s.key === 'shrine').name + ' is pmar&rsquo;s spell: the idea of it and its first making, in his remix of this game.</p><p>Nadir is from blendi&rsquo;s <i>Small Magic</i>, where chris made it, with its music.</p><p>Hand casting is blendi&rsquo;s, from <i>Small Magic</i>. The hand is found on your own computer with Google&rsquo;s MediaPipe (its library and its hand and face models, Apache License 2.0); the camera&rsquo;s picture never leaves the page.</p><p>Music: "Achaidh Cheide", "Enchanted Valley" and "Evening Fall (Harp)" by Kevin MacLeod (incompetech.com), licensed Creative Commons: By Attribution 4.0, creativecommons.org/licenses/by/4.0. ' + ALL_SPELLS.find((s) => s.key === 'shrine').name + '&rsquo;s music ("shrine.ogg") is made for this game with a music model.</p><p>The meadow, the staff, the spells and their circles are made in code; so is every move of the Warden&rsquo;s, and the way a fight is staged: its stopped moments, its camera and its sound. The medallions (all but the Ashen King&rsquo;s, inked from his model), the book of spells and the frame of a life are painted with image models.</p><p>Type: IM FELL French Canon, Igino Marini&rsquo;s digitisation of the Fell types, and Alegreya by Huerta Tipogr&aacute;fica, both SIL Open Font License 1.1. The book&rsquo;s hand is "Dr Sugiyama" by Alejandro Paul (Sudtipos), SIL Open Font License 1.1.</p><p>Footsteps on grass: Kenney&rsquo;s Impact Sounds (kenney.nl), CC0. The recordings are from the Sonniss GDC Game Audio Bundles. The old wizard (?wizard) and his moves are from Mixamo.</p><p>Built on three.js, on three-avbd by Steven Bobyn, and on Patch&rsquo;s destruction block for what breaks.</p>',
      lines: [BACK],
    }),
  };
  // Boss Mode's pages: the Bosses, with their leaderboards, and a fight's result (boss-ui.js). Here, in Boss Mode, a boss is fought
  // again at once; anywhere else, Boss Mode is loaded for him.
  const bossFlags = ['duel', 'king', 'gym', 'feel', 'verdict', 'model'];
  // (a level: Hyperion's always in the address; any other boss's only when it is not Normal, as no level means Normal)
  const leveled = (u, id, level) => { if (level && (id === 'hyperion' || id === 'erebus' || level !== 'normal')) u.searchParams.set('level', level); else u.searchParams.delete('level'); };
  // (travel(id, level): Boss Mode loaded for him at that level, or Training (id 'training'); play(id, level): fought here,
  // at once. With no level, Retry's: the one he was fought at; another boss, Normal)
  const travel = (id, level) => { const u = new URL(location.href); for (const k of bossFlags) u.searchParams.delete(k); u.searchParams.set('boss', id); leveled(u, id, level); leaveTo(u.toString()); };
  const playBoss = (id, lv) => {
    if (!bossFight?.can(id)) return travel(id, lv);
    const L = lv ?? (id === bossFight.id ? bossFight.level : 'normal');
    try { const u = new URL(plainUrl()); u.searchParams.set('boss', id); leveled(u, id, L); history.replaceState(history.state, '', u.toString()); } catch { /* not ours to change */ }
    if (paused) setPaused(false); else if (menu?.shown) shut(); if (bossFight.enter(id, L)) bossBegun(id, L); input.hush = true; input.forget(); maybeLock();
  };
  const bossTitle = () => leaveTo(plainUrl());
  let feedbackFrom = null, bindsFrom = null, loadoutFrom = null, profileFrom = null;
  // (what a tip is for, and the way to give one: from the title, the credits, or the line under a win; Back is wherever
  // it was come to from. Patch's window opens no new tabs: there its address is copied)
  let supportFrom = null, supportSaid = null;
  const framed = window.self !== window.top;
  const openSupport = (from) => { supportFrom = from; supportSaid = null; track('support_opened', { from: from ?? '' }); page('support'); };
  // (the address is copied, from its own line on the card or from Copy link; what came of it is said on Copy link)
  const copySupport = () => {
    askedEnough(); track('support_link', { from: supportFrom ?? '' });
    Promise.resolve().then(() => navigator.clipboard.writeText(SUPPORT_URL)).then(() => 'Link copied', () => 'Couldn\u2019t copy it: use the address above').then((said) => { supportSaid = said; if (menu?.page === 'support') menu.draw(); });
  };
  pages.support = () => ({ title: SUPPORT, text: supportText(), lines: [{ do: 'support-link', text: supportSaid ?? (framed ? 'Copy link' : 'Open the page') }, BACK] });
  bossUi = Object.assign(createBossUi({ quiet: settledP, fight: bossFight, boards, record: (r) => (counted ? profile.boss(r) : null), profile: (from) => openProfile(from), inspect: (who, from) => openPlayer(who, from), onSignIn: () => { boards.forget(); profile.sync(boards, true); }, inBoss: Boolean(bossFight), root: lobby, back: () => page(begun ? 'pause' : 'main'), feedback: (from) => { feedbackFrom = from; page('feedback'); }, support: (from) => openSupport(from), hear: (what) => sound?.cue('menu', { set: SET.menu, what }), page: (to) => { if (to === 'bosses' && bossFight) cleanUrl(); page(to); }, draw: () => menu?.draw(), current: () => menu?.page ?? null, play: playBoss, replay: () => retryHyperion(), travel, toTitle: bossTitle, sealedEl: promptEl }), {
    /** The fight is over: the world stopped under its result, and the mouse let go to choose. */
    ended(r) {
      track('boss_ended', { boss: r.boss, level: r.level ?? 'normal', set: r.set ?? 0, won: Boolean(r.won), time: Math.round(r.time ?? 0), grade: r.grade ?? '', score: r.score ?? 0, answers: r.answers ?? 0, falls: r.falls ?? 0, damage: r.damage ?? 0 });
      document.exitPointerLock?.(); setPaused(true); if (menu) bossUi.result(r);
    },
  });
  Object.assign(pages, bossUi.pages);
  // The profile (profile-ui.js), from the title (its line, or the face at the top right) or a fight's result; Back is
  // wherever it was come to from. With feats won and not yet looked at, it opens at them.
  const profileUi = createProfileUi({
    root: lobby, profile, boards, back: () => page(profileFrom ?? 'main'), signedIn: () => boards.forget(),
    hear: (what) => sound?.cue('menu', { set: SET.menu, what }),
    foot: ({ signs, picks, single }) => { const does = signs ? ' signs in' : picks ? ' changes which are shown' : ''; return device === 'touch' ? '' : device === 'pad' ? `${single ? `${G('dpad')} scrolls` : `${G('dpad')} turns the tabs and scrolls`}${does ? `${dot}${G('south')}${does}` : ''}${dot}${G('east')} goes back` : `${single ? 'Up and Down scroll' : `Left and Right turn the tabs${dot}Up and Down scroll`}${does ? `${dot}Enter${does}` : ''}${dot}Esc goes back`; },
  });
  const openProfile = (from) => { profileFrom = from; profileUi.open(profile.unseen ? 'feats' : 'you'); page('profile'); };
  const openPlayer = (who, from) => { profileFrom = from; profileUi.inspect(who); page('profile'); };
  Object.assign(pages, profileUi.pages);
  // (their rank, beside its line on the title, when Patch's record of them has come in behind it)
  profile.onChange(() => { const at = menu?.page === 'main' && lobby.querySelector('[data-do="profile"] small'); if (at && at.textContent !== rankLine()) at.textContent = rankLine(); });
  let toast = null;
  if (!testing) {
    // (a feat won is said where nothing is under way: never over a boss, a duel, a card or a cinematic, nor before there is a page)
    toast = createFeatToast({
      busy: () => (menu?.shown ? false : !begun || Boolean(duel || bossFight || bossMode || trainingAsked || book?.shown || combat?.hushed || document.body.classList.contains('hud-hush') || (kings && kings.phase !== 'idle') || mahoraga?.wild?.entity?.alive || (suns && suns.phase !== 'idle') || (nights && nights.phase !== 'idle') || player.felled || time.stopped)),
      // (a new Wizard Rank takes the middle of the view: over a game, only once nothing has been cast for a moment)
      lull: () => Boolean(menu?.shown) || performance.now() - castAt > 2500, playing: () => !menu?.shown,
      hear: (what) => sound?.cue('menu', { set: SET.menu, what: what === 'rank' ? 'start' : 'choose' }), hailed: profile.hailed,
    });
    profile.onFeats(toast.show); if (counted) profile.onRank(toast.rise); lab.toast = toast;
  }
  lab.profile = profile;
  const activeBosses = () => {
    const up = [];
    if (kings?.phase && kings.phase !== 'idle') up.push('orvane');
    if (mahoraga?.wild?.entity?.alive || mahoraga?.ally?.entity?.alive) up.push('varuun');
    if (suns?.phase && suns.phase !== 'idle') up.push('hyperion');
    if (nights?.phase === 'fight' || nights?.puppeted) up.push('erebus');
    if (bossMode && solo()) up.push(`${soloId}:${level}`);
    return up.join(',');
  };
  const feedbackUi = createFeedbackUi({
    root: lobby,
    back: () => page(feedbackFrom ?? (begun ? 'pause' : 'main')),
    open: () => { feedbackFrom = menu?.page ?? (begun ? 'pause' : 'main'); page('feedback'); },
    hear: (what) => sound?.cue('menu', { set: SET.menu, what }),
    renderer,
    onUnread: () => { if (menu?.page === 'main' || menu?.page === 'pause') menu.draw(); },
    context: () => ({
      mode: bossId ? `boss:${bossId}:${bossMode ? level : bossLevelAsked}` : modeName(),
      quality: `${grade.name}${grade.auto ? ' (auto)' : ''}`,
      fps: fps.last,
      bosses: activeBosses(),
      audio: sound ? `${sound.stats.state}${sound.quiet ? ':muted' : ''}:${sound.decoded.n}/${sound.decoded.of}` : 'none',
    }),
  });
  const bindsUi = createBindsUi({
    root: lobby,
    binds,
    back: () => page(bindsFrom ?? 'settings'),
    hear: (what) => sound?.cue('menu', { set: SET.menu, what }),
  });
  // Settings (settings-ui.js): what there is to set, in its four tabs. What is set is in force, and kept, at once.
  const onOff = [[false, 'Off'], [true, 'On']], amounts = [['full', 'Full'], ['less', 'Less'], ['off', 'Off']];
  const put = (k) => (v) => { SET[k] = v; settle(); };
  // (a tab's Restore defaults: these of SET as made, and `more`, what it has that SET does not keep: [is it as made, make it so])
  const asMade = (keys, say, more = []) => ({ say, can: keys.some((k) => SET[k] !== MADE[k]) || more.some(([is]) => !is), do() { for (const k of keys) SET[k] = MADE[k]; for (const [is, make] of more) if (!is) make(); settle(); } });
  const settingsUi = createSettingsUi({
    root: lobby,
    tabs: () => [
      { id: 'sound', name: 'Sound', reset: asMade(['sound', 'effects', 'musicVol', 'piece'], 'Puts every setting on this page back to how it began.'), rows: [
        { id: 'sound', text: 'Sound', options: onOff, value: SET.sound, set: put('sound'), say: `All sound and music. ${binds.label('mute')} also turns it on and off.` },
        dev && { id: 'menus', text: 'Menu sounds', off: !SET.sound, step: true, options: MENUS, value: SET.menu, set: (v) => { put('menu')(v); setTimeout(() => sound?.cue('menu', { what: 'choose', set: SET.menu }), 260); }, say: 'What the menus sound like (?dev).' },
        sound && { id: 'effects', text: 'Sound effects', off: !SET.sound, slide: slide('effects', 5), say: 'How loud spells, blows and the meadow are.' },
        music && { id: 'musicVol', text: 'Music', off: !SET.sound, slide: slide('musicVol', 5), say: 'How loud the music is, here and in fights.' },
        music && !begun && { id: 'piece', text: 'Menu music', off: SET.musicVol === 0 || !SET.sound, step: true, options: music.pieces.map((p) => [p.id, p.name]), value: SET.piece, set: put('piece'), say: 'The piece that plays on the title screen.' },
      ] },
      { id: 'display', name: 'Display', reset: asMade([...(grade.fixed ? [] : ['quality']), 'fpsCap', 'shake', 'flashes', 'fps'], 'Puts every setting on this page back to how it began.'), rows: [
        { id: 'quality', text: 'Quality', off: grade.fixed, options: [['auto', 'Auto'], ['low', 'Low'], ['medium', 'Medium'], ['high', 'High']], value: grade.fixed ? grade.name : GRADES.includes(SET.quality) ? SET.quality : 'auto', set: put('quality'), say: grade.auto ? `Auto picks what runs smoothly on this device (${grade.name}${grade.mobile ? ' mobile' : ''}).` : 'How much detail is drawn. Lower it if the game stutters.' },
        { id: 'fpsCap', text: 'Frame rate', options: [['auto', 'Auto'], ['60', '60 FPS'], ['max', 'Max']], value: ['auto', '60', 'max'].includes(SET.fpsCap) ? SET.fpsCap : 'auto', set: put('fpsCap'), say: `Auto matches your display (${refresh.hz} Hz). 60 FPS reduces heat and battery use on 90–120 Hz screens.` },
        { id: 'shake', text: 'Screen shake', options: amounts, value: SHAKES[SET.shake] === undefined ? 'full' : SET.shake, set: put('shake'), say: 'How much heavy blows shake the view.' },
        { id: 'flashes', text: 'Flashes', options: amounts, value: FLASHES[SET.flashes] ? SET.flashes : 'full', set: put('flashes'), say: 'How bright sudden flashes are. Lower it if they bother your eyes.' },
        { id: 'fps', text: 'Show FPS', options: onOff, value: Boolean(SET.fps), set: put('fps'), say: 'Frames per second, small in the corner.' },
      ] },
      { id: 'controls', name: 'Controls', reset: asMade(['sens', 'touch', 'touchAim', 'haptics', 'pad'], 'Puts this page back to how it began. Your keybinds are kept.', handSwitch ? [[handSwitch.value !== 'on' && handSwitch.value !== 'starting', () => handSwitch.off()]] : []), rows: [
        { id: 'sens', text: 'Sensitivity', slide: slide('sens', 5), say: 'How fast the view turns, by touch, mouse or controller.' },
        { id: 'touch', text: 'Touch controls', options: [['auto', 'Auto'], ['on', 'On'], ['off', 'Off']], value: ['auto', 'on', 'off'].includes(SET.touch) ? SET.touch : 'auto', set: (v) => { put('touch')(v); if (v === 'on') useDevice('touch'); }, say: 'Floating joystick, aim-while-casting orb and spell dock for glass.' },
        { id: 'touchAim', text: 'Touch aim assist', off: SET.touch === 'off', options: onOff, value: SET.touchAim !== false, set: put('touchAim'), say: 'Subtle target magnetism when tracking bosses or rivals on touch.' },
        { id: 'haptics', text: 'Haptics', off: SET.touch === 'off', options: onOff, value: SET.haptics !== false, set: put('haptics'), say: 'Subtle tactile vibration on casts, dashes and parries.' },
        !mobileInfo.isMobile && { id: 'binds', text: 'Keybinds', value: binds.presetName, say: 'Choose a keyboard layout, or change any key.' },
        !mobileInfo.isMobile && { id: 'pad', text: 'Controller icons', options: KINDS, value: ['ps', 'xbox'].includes(SET.pad) ? SET.pad : 'auto', set: (v) => { put('pad')(v); showDevice(); }, say: 'Which buttons are shown. Auto matches the controller you use.' },
        !mobileInfo.isMobile && handSwitch && { id: 'hands', text: 'Hand casting', options: onOff, value: ['on', 'starting'].includes(handSwitch.value), set: () => { handSwitch.toggle().then(() => { if (menu.shown) menu.draw(); }); },
          say: handSwitch.value === 'starting' ? 'Starting. Allow the camera if your browser asks.' : ['on', 'off'].includes(handSwitch.value) ? 'Cast with your hand held up to the webcam. The picture stays on this computer.' : `Could not turn on: ${handSwitch.value}.` },
        // (in a game the pause menu has Controls)
        !begun && { id: 'controls', text: 'All controls', say: 'What every control does.' },
      ] },
      { id: 'game', name: 'Game', reset: asMade(['behind'], 'Puts every setting on this page back to how it began.', mahoraga?.tamed ? [[!mahoraga.ritual, () => { mahoraga.ritual = false; }]] : []), rows: [
        { id: 'view', text: 'Camera', options: [[true, 'Third person'], [false, 'First person']], value: Boolean(SET.behind), set: put('behind'), say: `See your wizard, or see through their eyes. ${binds.label('view')} switches while you play.` },
        // (once the Divine General is theirs: whether he comes as theirs, or the ritual is fought again)
        mahoraga?.tamed && { id: 'mahoraga', text: `${nm('mahoraga')} comes as`, options: [[false, 'Your ally'], [true, 'A ritual fight']], value: mahoraga.ritual, set: (v) => { mahoraga.ritual = v; }, say: 'Summon him to fight beside you, or face his ritual again.' },
        { id: 'credits', text: 'Credits', say: 'Who made the game, its music and its spells.' },
      ] },
    ],
    open: (id) => { if (id === 'binds') bindsFrom = 'settings'; page(id); },
    back: () => page(above('settings')),
    hear: (what, r) => { if (r?.id !== 'menus') sound?.cue('menu', { set: SET.menu, what }); },
    foot: () => (device === 'pad' ? `${G('l1')} ${G('r1')} switch section${dot}${G('dpad')} moves and sets${dot}${G('east')} goes back` : `Tab switches section${dot}Arrows move and set${dot}Esc goes back`),
  });
  const duelKitUi = createDuelKitUi({
    root: lobby,
    store: duelKits,
    binds,
    back: () => page(loadoutFrom ?? (begun ? 'pause' : 'main')),
    hear: (what) => sound?.cue('menu', { set: SET.menu, what }),
    online: () => Boolean(net?.playing),
    device: () => device,
    ready: () => net?.ready(),
  });
  const duelResultUi = duel && !testing ? createDuelResultUi({
    root: lobby,
    binds,
    onRematch: () => duel.requestRematch(),
    onLoadout: () => { loadoutFrom = 'duel-result'; page('loadout'); },
    onProfile: () => openProfile('duel-result'),
    onLeave: () => leave(),
    hear: (what) => sound?.cue('menu', { set: SET.menu, what }),
  }) : null;
  duelChat = duel && !testing ? createDuelChat({
    onSend: (text) => duel.sayChat(text),
    onState: (open) => {
      deaf = open || Boolean(menuUp || paused);
      duel.deaf = deaf;
      input.hush = true; input.forget(); duel.forget();
    },
    online: () => Boolean(net?.playing),
    hear: (what) => sound?.cue('menu', { set: SET.menu, what }),
  }) : null;
  if (duel && duelChat) duel.onChat = (who, text) => duelChat.receive(who, text);
  sbChat = sbNet && !testing ? createDuelChat({
    raised: true,
    placeholder: 'Chat with friend · /pvp · /tp · /heal · Enter',
    onSend: (text) => {
      const cmd = text.trim().toLowerCase();
      if (cmd === '/pvp' || cmd === '/1v1') {
        if (!sbNet.connected) { sbChat.system('Wait for your friend to join before enabling 1v1 PvP.'); return true; }
        sbFriend?.setPvp(!sbFriend.pvp);
        return true;
      }
      if (cmd === '/tp') {
        if (sbFriend?.teleportToFriend()) sbChat.system(`Teleported to ${sbNet.state.friend ?? 'Friend'}.`);
        else sbChat.system('Friend position not ready yet.');
        return true;
      }
      if (cmd === '/heal') {
        sbFriend?.healBoth();
        sbChat.system('Restored full health.');
        return true;
      }
      if (cmd === '/reset') {
        if (sbNet.connected && sbFriend?.pvp) sbFriend.resetScores();
        return true;
      }
      sbFriend?.sayChat(text);
    },
    onState: (open) => {
      deaf = open || Boolean(menuUp || paused);
      input.hush = true; input.forget();
    },
    online: () => Boolean(sbNet?.connected),
    hear: (what) => sound?.cue('menu', { set: SET.menu, what }),
  }) : null;
  onSbChat = (kind, text) => {
    if (!sbChat) return;
    if (kind === 'system') sbChat.system(text);
    else sbChat.receive(sbNet?.state.friend ?? 'Friend', text);
  };
  onSbState = () => { if (menu?.shown && ['sbfriend', 'pause'].includes(menu.page)) menu.draw(); };
  if (duel && duelResultUi) {
    duel.onMatchEnd = (summary) => {
      if (counted) profile.duel(summary);
      duelResultUi.setResult(summary);
      menuUp = true;
      document.exitPointerLock?.();
      page('duel-result');
    };
    duel.onRematch = (state) => {
      if (state?.started) {
        menuUp = false;
        shut();
        maybeLock();
      } else {
        duelResultUi.setRematch(state);
      }
    };
  }
  bindsUiListening = () => bindsUi.listening;
  Object.assign(pages, settingsUi.pages);
  Object.assign(pages, bindsUi.pages);
  Object.assign(pages, duelKitUi.pages);
  if (duelResultUi) Object.assign(pages, duelResultUi.pages);
  Object.assign(pages, feedbackUi.pages);
  if (online && !testing) setTimeout(() => feedbackUi.checkUpdates(), 1200);
  // (in Boss Mode with no fight going, nothing is resumed: the menu stays until a boss is chosen or the title)
  const bossHeld = () => Boolean(bossFight) && !bossFight.live;
  // Looking for a rival while practising: said on the page, and what it says when one comes.
  let warming = false, seekT = 0;
  const seek = document.getElementById('seek');
  const seekSay = (text, ms = 0) => { if (!seek) return; clearTimeout(seekT); seek.hidden = !text; seek.textContent = text ?? ''; seek.classList.toggle('here', ms > 0); if (ms) seekT = setTimeout(() => { seek.hidden = true; }, ms); };
  // (a menu over a game puts the book of spells away, with nothing taken)
  // (who they are on Patch, and where they stand, asked as the title's first page comes: at most once a minute)
  const page = (to) => { if (counted && (begun || to === 'pause' || to === 'main')) profile.flush(); if (to === 'main' && counted) profile.sync(boards); activeChat()?.close(); document.body.classList.toggle('duel-result', to === 'duel-result'); document.body.classList.toggle('blurred', to !== 'main' && (!liveOnline() || to === 'duel-result' || to === 'versus' || to === 'support')); document.body.classList.toggle('menued', begun); lobby.classList.toggle('in', begun); if (begun) { deaf = true; if (duel) duel.deaf = true; spells?.cancelHold(); takeUp(book?.drop() ?? -1); solo()?.setPaused?.(true); nights?.setPaused(true); } menu.show(to); if (to === 'sbjoin') setTimeout(() => lobby.querySelector('.sb-code')?.focus?.(), 20); told(); };
  // Another player has been found: the loadout is up until just before the first round, by the room's clock, the same for
  // both. (The round begins when it does whatever this page is at: a tab that was away only finds the page gone.)
  let choosingT = 0;
  const choosing = () => Boolean(choosingT);
  const choiceLeft = () => (duel?.net ? duel.net.fightAt - STAND - duel.net.now() : 0);
  const unchoose = () => { clearInterval(choosingT); choosingT = 0; };
  /** Both are ready, or the time is up: into the ring. */
  const chosen = () => { if (!choosing()) return; unchoose(); shut(); maybeLock(); };
  const choose = (rival) => {
    unchoose();
    if (!menu || choiceLeft() < 1500) return false;
    duelKitUi.against(rival ?? 'your rival', Math.ceil(choiceLeft() / 1000));
    choosingT = setInterval(() => {
      // (the rival left, or they did: whatever is up now is not this)
      if (menu.page !== 'versus') { unchoose(); return; }
      const ms = choiceLeft();
      if (ms <= 0) chosen(); else duelKitUi.left = Math.ceil(ms / 1000);
    }, 100);
    document.exitPointerLock?.();
    page('versus');
    return true;
  };
  // (the menu taken off a game that goes on: the keys are the wizard's again, and nothing typed meanwhile is cast)
  const shut = () => { menu.hide(); document.body.classList.remove('blurred', 'menued', 'duel-result'); deaf = false; solo()?.setPaused?.(Boolean(paused)); nights?.setPaused(Boolean(paused)); input.hush = true; input.forget(); if (duel) { duel.deaf = false; duel.forget(); } if (begun) takeFocus(); told(); };
  // Out of a game, back to the title. (The sandbox is a different loading of the page: it is left by loading the other.)
  const leave = () => {
    // (the sandbox, however it was come to: its main menu, here, over the title's picture, the meadow as it was left)
    if (!duel) { if (bossFight || bossMode || trainingAsked) return bossTitle(); if (sbNet?.active) sbNet.leave(); sbChat?.hide(); sbChat?.clear(); spells?.cancelHold(); begun = false; paused = false; sound?.dull(false); document.exitPointerLock?.(); input.forget(); toCover('main'); return; }
    if (net?.playing || warming) net.leave();
    warming = false; seekSay(null);
    begun = false; paused = false; menuUp = false; sound?.dull(false); document.exitPointerLock?.();
    if (net) net.state.why = null;
    toTitle('main');
  };
  const MAIN_LINKS = '<a class="ib" href="https://x.com/oddava" target="_blank" rel="noopener noreferrer" aria-label="X (@oddava)" title="@oddava on X"><svg viewBox="0 0 24 24"><path d="M18.2 2.25h3.3l-7.2 8.26L22.8 21.75h-6.6l-5.2-6.8-6 6.8H1.7l7.7-8.8L1.2 2.25h6.8l4.7 6.2 5.5-6.2zm-1.2 17.5h1.8L7.1 4.15H5.1l11.9 15.6z"/></svg></a>'
    + '<a class="ib" href="https://instagram.com/oddava_me" target="_blank" rel="noopener noreferrer" aria-label="Instagram (@oddava_me)" title="@oddava_me on Instagram"><svg viewBox="0 0 24 24"><path d="M12 2.2c3.2 0 3.6 0 4.9.1 1.2.1 1.8.2 2.2.4.6.2 1 .5 1.4.9.4.4.7.8.9 1.4.2.4.4 1.1.4 2.2.1 1.3.1 1.6.1 4.8s0 3.6-.1 4.9c-.1 1.2-.2 1.8-.4 2.2-.2.6-.5 1-.9 1.4-.4.4-.8.7-1.4.9-.4.2-1.1.4-2.2.4-1.3.1-1.6.1-4.9.1s-3.6 0-4.9-.1c-1.2-.1-1.8-.2-2.2-.4a3.9 3.9 0 0 1-1.4-.9c-.4-.4-.7-.8-.9-1.4-.2-.4-.4-1.1-.4-2.2-.1-1.3-.1-1.6-.1-4.9s0-3.6.1-4.9c.1-1.2.2-1.8.4-2.2.2-.6.5-1 .9-1.4.4-.4.8-.7 1.4-.9.4-.2 1.1-.4 2.2-.4 1.3-.1 1.6-.1 4.9-.1M12 0C8.7 0 8.3 0 7.1.1 5.8.1 4.9.3 4.1.6c-.8.3-1.5.7-2.2 1.4A6 6 0 0 0 .6 4.1C.3 4.9.1 5.8.1 7.1 0 8.3 0 8.7 0 12s0 3.7.1 4.9c.1 1.3.3 2.1.6 2.9.3.8.7 1.5 1.4 2.2.7.7 1.4 1.1 2.2 1.4.8.3 1.6.5 2.9.6 1.2.1 1.6.1 4.9.1s3.7 0 4.9-.1c1.3-.1 2.1-.3 2.9-.6.8-.3 1.5-.7 2.2-1.4.7-.7 1.1-1.4 1.4-2.2.3-.8.5-1.6.6-2.9.1-1.2.1-1.6.1-4.9s0-3.7-.1-4.9c-.1-1.3-.3-2.1-.6-2.9a5.9 5.9 0 0 0-1.4-2.2A5.9 5.9 0 0 0 19.9.6c-.8-.3-1.6-.5-2.9-.6C15.7 0 15.3 0 12 0zm0 5.8a6.2 6.2 0 1 0 0 12.4 6.2 6.2 0 0 0 0-12.4zM12 16a4 4 0 1 1 0-8 4 4 0 0 1 0 8zm7.8-10.4a1.4 1.4 0 1 1-2.9 0 1.4 1.4 0 0 1 2.9 0z"/></svg></a>';
  // (Credits' Support is not a link out but the Support page: what it is for is said first)
  lobby.addEventListener('click', (e) => { if (e.target.closest?.('.sup-copy')) { sound?.cue('menu', { set: SET.menu, what: 'choose' }); copySupport(); } });
  lobby.addEventListener('keydown', (e) => { if (e.target.closest?.('.sup-copy') && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); e.stopPropagation(); copySupport(); } });
  lobby.addEventListener('click', (e) => { if (!e.target.closest?.('a.sup')) return; e.preventDefault(); sound?.cue('menu', { set: SET.menu, what: 'choose' }); openSupport(menu?.page ?? 'main'); });
  // (Patch's window opens no new tabs: there, X and Instagram copy their address and say so. Anywhere else they
  // are plain links)
  if (framed) {
    const said = document.createElement('div'); said.className = 'link-said'; said.setAttribute('role', 'status'); said.hidden = true;
    let gone = 0;
    lobby.addEventListener('click', async (e) => {
      const a = e.target.closest?.('a[target="_blank"]:not(.sup)'); if (!a) return;
      e.preventDefault();
      let ok = true; try { await navigator.clipboard.writeText(a.href); } catch { ok = false; }
      const at = a.href.replace(/^https:\/\//, '').replace(/\/$/, '');
      if (!said.isConnected) lobby.appendChild(said);
      said.textContent = ok ? `Link copied: ${at}` : `Open in your browser: ${at}`; said.hidden = false;
      const r = a.getBoundingClientRect(), w = said.offsetWidth, h = said.offsetHeight;
      said.style.left = `${Math.max(12, Math.min(r.left, innerWidth - w - 12, r.right > innerWidth / 2 ? r.right - w : r.left))}px`;
      said.style.top = `${Math.max(12, r.top - h - 8)}px`;
      clearTimeout(gone); gone = setTimeout(() => { said.hidden = true; }, ok ? 3000 : 8000);
    });
  }
  const menu = !testing ? createMenu({
    root: lobby, name: '<span class="logo" role="img" aria-label="Small Magic: Eclipse"></span><span class="eclipse">Eclipse</span>', under: duel ? 'a duel of wizards' : (bossFight || bossMode) ? 'boss mode' : trainingAsked ? 'training' : `a meadow, and ${spellsSaid} spells`, pages, links: MAIN_LINKS,
    hear: (what, l) => sound?.cue('menu', { set: SET.menu, what: what === 'choose' && ['practise', 'friend', 'quick', 'sandbox'].includes(l?.do) ? 'start' : what }),
    act: (l, from) => {
      const act = l.do;
      if (bossUi?.act(l, from)) return;
      if (act === 'unfight') { bossFight?.leave(); solo()?.setPaused?.(true); page('bosses'); return; }
      if (act === 'drill-next' || act === 'drill-prev') { gym?.step(act === 'drill-next' ? 1 : -1); maybeLock(); setPaused(false); return; }
      if (act === 'resume') { maybeLock(); if (paused) setPaused(false); else shut(); return; }
      if (act === 'sb-host') { sbCopied = null; sbNet?.host(); page('sbfriend'); return; }
      if (act === 'sb-copy') { sbNet?.invite().then((r) => { sbCopied = r; menu.draw(); }); return; }
      if (act === 'sb-enter') { maybeLock(); if (!begun) start(device === 'pad', true); else if (paused) setPaused(false); else shut(); return; }
      if (act === 'sb-pvp') { sbFriend?.setPvp(!sbFriend.pvp); menu.draw(); return; }
      if (act === 'sb-reset-score') { sbFriend?.resetScores(); menu.draw(); return; }
      if (act === 'sb-tp') { if (sbFriend?.teleportToFriend()) sbChat?.system(`Teleported to ${sbNet?.state.friend ?? 'Friend'}.`); maybeLock(); if (paused) setPaused(false); else shut(); return; }
      if (act === 'sb-leave') { sbCopied = null; sbNet?.leave(); sbChat?.hide(); sbChat?.clear(); if (begun) { maybeLock(); if (paused) setPaused(false); else shut(); } else page('with'); return; }
      if (act === 'sb-join-go') {
        const raw = lobby.querySelector('.sb-code')?.value ?? sbJoinDraft;
        sbJoinDraft = String(raw ?? '').trim().toUpperCase();
        if (!sbJoinDraft) return;
        page('sbfriend');
        sbNet?.join(sbJoinDraft).then((ok) => { if (ok) { sbJoinDraft = ''; if (!begun) start(device === 'pad', true); else shut(); } });
        return;
      }
      if (act === 'feedback') { feedbackFrom = from; page('feedback'); return; }
      if (act === 'support') { openSupport(from); return; }
      if (act === 'support-link') { if (framed) copySupport(); else { askedEnough(); track('support_link', { from: supportFrom ?? '' }); window.open(SUPPORT_URL, '_blank', 'noopener'); } return; }
      if (act === 'back' && from === 'support') { page(supportFrom ?? 'main'); return; }
      if (act === 'binds') { bindsFrom = from; page('binds'); return; }
      if (act === 'loadout') { loadoutFrom = from; page('loadout'); return; }
      if (act === 'profile') { openProfile(from); return; }
      if (act === 'leave') return leave();
      if (act === 'reset-meadow') { requestReset(); if (paused) setPaused(false); else shut(); return; }
      if (act === 'hyperion-retry') return bossFight?.can(soloId ?? 'hyperion') ? playBoss(soloId ?? 'hyperion') : retryHyperion();
      // (from the sandbox's menu, the duels are the duel's own load)
      if (!duel && ['practise', 'friend', 'quick'].includes(act)) return toDuelLoad(act);
      // (and from the duel's, the shared sandbox is the plain load)
      if (duel && act === 'sbfriend') { const u = new URL(plainUrl()); u.searchParams.set('then', 'sbfriend'); leaveTo(u.toString()); return; }
      if (act === 'practise') start(device === 'pad');
      else if (act === 'friend') { copied = null; net.friend(); }
      else if (act === 'quick') net.quick();
      else if (act === 'warmup') { warming = true; seekSay('Looking for a rival'); start(device === 'pad'); }
      else if (act === 'copy') net.invite().then((r) => { copied = r; menu.draw(); });
      // (the sandbox: here, in place, from its own menu; from the duel's title, its own load, past the menu)
      else if (act === 'sandbox') { if (!duel) { maybeLock(); start(device === 'pad', true); } else { const u = new URL(plainUrl()); u.searchParams.set('sandbox', ''); leaveTo(u.toString().replace('sandbox=', 'sandbox')); } }
      else if (act === 'pick') pickRules(l.rules);
      else if (act === 'back') { if (!begun && (net?.state.phase === 'waiting' || net?.state.phase === 'joining')) net.leave(); else page(above(from)); }
      else if (pages[act]) page(act);
    },
  }) : null;
  // (after the menu, which lays out the title for itself)
  if (menu) createMeButton({ root: lobby, profile, open: () => { sound?.cue('menu', { set: SET.menu, what: 'choose' }); openProfile('main'); } });

  showDevice();
  // (what the menu shows follows what is going on with the other player)
  // (a room given up on, or not got: back to the page it was asked for from)
  let lastMode = null;
  const draw = () => {
    if (!menu || !titled || !net) return;
    const s = net.state, on = menu.page;
    if (s.mode) lastMode = s.mode;
    const want = s.phase === 'joining' ? 'joining' : s.phase === 'waiting' ? (s.mode === 'quick' ? 'quick' : 'friend') : ['friend', 'quick', 'joining'].includes(on) ? (lastMode === 'quick' ? 'duel' : 'with') : on;
    if (want !== on) page(want); else menu.draw();
  };
  // Which rules: kept from one visit to the next; in a duel, the keys 5 6 7 8 9 0 change them (the room's maker's do, for both).
  const KEYS = { Digit5: 'duel', Digit6: 'blast', Digit7: 'now', Digit8: 'ring', Digit9: 'fade', Digit0: 'spark' };
  let rulesKey = q.get('rules') ?? 'duel';
  try { if (dev && !q.has('rules')) rulesKey = localStorage.getItem('duel-rules-3') ?? 'duel'; } catch { /* nowhere to keep it */ }
  if (!duel?.sets[rulesKey]) rulesKey = 'duel';
  const pickRules = (key) => {
    rulesKey = key;
    try { localStorage.setItem('duel-rules-3', key); } catch { /* nowhere to keep it */ }
    if (net.playing) net.setRules(key); else { net.setRules(key); duel.again(key); }
    draw();
  };
  if (duel) { net.setRules(rulesKey); duel.use(rulesKey); }
  onNet = (s) => {
    if (warming && s.phase === 'playing') {
      // a rival has come while the wait was being spent practising: the match begins over the practice, from its
      // first round, whatever was going on (a menu up, the game stopped)
      warming = false;
      seekSay('Your rival is here', 3200);
      if (paused) setPaused(false);
      if (menu?.shown) shut();
      input.hush = true; duel.forget();
      duelChat?.clear(); duelChat?.show(); duelChat?.system(`Connected with ${s.rival ?? 'Rival'} · Press Enter to chat`);
      choose(s.rival);
    } else if (warming && s.phase !== 'waiting' && s.phase !== 'joining') {
      // (the looking came to nothing: the practice goes on as plain practice)
      warming = false; seekSay(null);
    } else if (s.phase === 'playing' && !begun) {
      // the other player is here: the title goes, and the page runs whatever the mouse is doing
      fromTitle(); input.hush = true;
      begun = true; paused = false; pauseEl.hidden = true;
      title.classList.add('gone'); setTimeout(() => { if (begun) title.hidden = true; }, 1400);
      duelChat?.clear(); duelChat?.show(); duelChat?.system(`Connected with ${s.rival ?? 'Rival'} · Press Enter to chat`);
      if (!choose(s.rival)) maybeLock();
      run();
    } else if (begun && s.phase === 'idle' && s.why) {
      // the duel ended under them: back to the title, which says why
      begun = false; document.exitPointerLock?.();
      paused = false; menuUp = false; sound?.dull(false);
      if (titleOn) toTitle('main'); else { title.hidden = false; title.classList.remove('gone'); run(); }
    }
    if (choosing()) duelKitUi.readied(s.ready);
    draw(); told();
  };
  if (sbNet) {
    let sbWasConnected = false;
    onSbNet = (s) => {
      // Once a Sandbox room is live, never stay frozen in single-player pause behind the menu
      if (begun && paused && (s.phase === 'waiting' || s.phase === 'connected')) {
        paused = false; menuUp = false; sound?.dull(false); chant?.pause(false); cry?.pause(false); run();
      }
      sbFriend?.onNetChange();
      if (s.phase === 'connected' && !sbWasConnected) {
        sbWasConnected = true;
        if (begun) {
          sbChat?.show();
          sbChat?.system(`${s.friend ?? 'Friend'} joined the meadow · Enter to chat · /pvp for 1v1`);
        } else if (menu?.page === 'sbfriend') {
          start(device === 'pad', true);
          sbChat?.show();
          sbChat?.system(`Connected with ${s.friend ?? 'Friend'} · Enter to chat · /pvp for 1v1`);
        }
      } else if (s.phase !== 'connected' && sbWasConnected) {
        sbWasConnected = false;
        if (s.why === 'left') sbChat?.system('Your friend left the meadow.');
        else if (s.why === 'lost') sbChat?.system('Connection lost.');
        if (s.phase === 'idle') { sbChat?.hide(); sbChat?.clear(); }
      }
      if (menu?.shown && ['sbfriend', 'sbjoin', 'pause'].includes(menu.page)) menu.draw();
    };
    lobby.addEventListener('input', (e) => { if (e.target?.classList?.contains('sb-code')) sbJoinDraft = e.target.value.toUpperCase(); });
    lobby.addEventListener('keydown', (e) => {
      if (!e.target?.classList?.contains('sb-code')) return;
      if (e.code === 'Enter' || e.code === 'NumpadEnter') {
        e.preventDefault();
        sbJoinDraft = e.target.value.trim().toUpperCase();
        if (sbJoinDraft) { page('sbfriend'); sbNet.join(sbJoinDraft).then((ok) => { if (ok) { sbJoinDraft = ''; if (!begun) start(device === 'pad', true); else shut(); } }); }
      } else if (e.code === 'Escape') {
        e.preventDefault();
        page('sbfriend');
      }
    });
  }
  addEventListener('blur', () => setPaused(true));
  document.addEventListener('visibilitychange', () => { shown = !document.hidden; if (music) music.hidden = document.hidden; if (document.hidden) setPaused(true); else run(); });
  document.addEventListener('pointerlockchange', () => {
    const now = document.pointerLockElement === dom;
    // Pressing Esc to cancel Chat drops browser pointer lock: close chat cleanly without slamming the Pause menu over a live session.
    const chat = activeChat();
    if (locked && !now && (chat?.open || chat?.escRecent)) {
      chat.close();
      locked = now; told();
      return;
    }
    // Post-duel results screen releases pointer lock intentionally: stay on results instead of opening Pause.
    // (and so does choosing before a match)
    if (duel?.game.phase === 'done' || duelResultUi?.shown || choosing()) {
      locked = now; told();
      return;
    }
    if (locked && !now && !byPad) setPaused(true);
    // (against another player nothing stops: the menu is only laid over the meadow, and goes when the mouse is taken up)
    if (menu && begun && liveOnline()) { if (locked && !now) page('pause'); else if (now && menu.shown) shut(); }
    locked = now; if (now) byPad = false; told();
  });
  addEventListener('keydown', (e) => {
    // Allow hybrid WASD/keyboard play while testing mobile touch controls (Responsive Mode / ?touch / Settings=On)
    // without killing touch UI or popping up "Click to play".
    const keepTouch = Boolean(touchCtl) && (SET.touch === 'on' || (SET.touch !== 'off' && isTouchEnv()));
    if (!keepTouch) useDevice('keys');
    const typing = document.activeElement?.tagName === 'TEXTAREA' || document.activeElement?.tagName === 'INPUT';
    if (!begun) { if (typing) return; if (titleOn || covered) { if (menu.key(e)) e.preventDefault(); } else if (!['F11', 'F12'].includes(e.code) && !e.ctrlKey && !e.metaKey && !e.altKey) start(false); return; }
    // (a menu over the game takes the keys; P carries on as it stopped)
    const chat = activeChat();
    if (chat?.open) return;
    if (menu?.shown) { if (!typing && !bindsUi.listening && binds.matches('pause', e.code) && !e.repeat && menu.page !== 'duel-result' && menu.page !== 'versus' && menu.page !== 'support') { if (paused && !bossHeld()) setPaused(false); else if (liveOnline()) shut(); } else if (!typing && menu.key(e)) e.preventDefault(); return; }
    // Quick Enter-to-chat during Duels (online & Practise) and Sandbox with a friend
    if (chat && (duel || sbNet?.active) && !paused && !typing && (e.code === 'Enter' || e.code === 'NumpadEnter') && !e.repeat) {
      e.preventDefault();
      chat.openInput();
      return;
    }
    if (typing) return;
    // (Pause key stops the game; against another player nothing can stop, and it only lets the mouse go and lays the menu over the meadow)
    if (binds.matches('pause', e.code) && !e.repeat) { if (liveOnline()) { document.exitPointerLock?.(); if (menu) page('pause'); } else setPaused(!paused); }
    if (binds.matches('view', e.code) && me) third = !third;
    if (binds.matches('reset', e.code) && !e.repeat && spells && begun && !paused) requestReset();
    // (the book of spells up: a slot key ties the spell pointed at to that key, or the one its wheel of keys is round)
    if (book?.shown && !e.repeat) { const n = binds.slotIndex(e.code); if (n >= 0) takeUp(book.key(n)); }
    // (which rules: against the game's own rival, anyone's keys; against a player, the room's maker's)
    if (dev && duel && KEYS[e.code] && !e.repeat && (!net.playing || net.state.maker)) pickRules(KEYS[e.code]);
  });
  // (the book of spells up: a click takes what is pointed at, or brings up the wheel of keys to ask which key if it
  // has none, and on that wheel chooses the key; the right button held on a spell holds that wheel up, is never mind
  // to one that is asking, and off any spell puts the book away; none of them is a cast)
  addEventListener('mousedown', (e) => { if (book?.shown && begun && !paused && !menu?.shown && e.button !== 1) { if (e.button !== 2) takeUp(book.take()); else if (book.asking) book.refuse(); else if (book.pointed >= 0 || book.wheeled) wheelHeld = true; else takeUp(book.drop()); spells.release(); } });
  addEventListener('mouseup', (e) => { if (e.button === 2) wheelHeld = false; else if (e.button === 0 && book?.shown && begun) takeUp(book.lift()); });
  addEventListener('blur', () => { wheelHeld = false; });
  addEventListener('mousedown', (e) => {
    const chat = activeChat();
    if (chat?.open || e.target?.closest?.('#duel-chat, #touch-hud')) return;
    // Only treat as desktop pointer-lock click when not actively in touch mode / coarse touch emulation.
    if (SET.touch !== 'on' && !isTouchEnv()) {
      if (device === 'touch') useDevice('keys');
    }
    if (device !== 'touch' && !touchCtl?.active) useDevice('keys');
    if (!begun) { if (!titleOn && !covered) start(false); }
    else if (paused) { if (!menu) { maybeLock(); setPaused(false); } }
    else if (!locked && !menu?.shown && wantLock()) lockPointer(dom);
  });
  // A pad, looked at every frame, even while the game is stopped: zero-GC loop (no per-frame array allocations).
  const was = { start: false, south: false, east: false, tab: 0, way: 0, since: 0, side: 0, sideSince: 0, last: performance.now() };
  const padWatch = () => {
    const pad = testing || q.has('nopad') ? null : padNow();
    const now = performance.now(), dt = (now - was.last) / 1000; was.last = now;
    if (!pad) {
      was.start = was.south = was.east = false; was.way = was.side = was.tab = 0;
      requestAnimationFrame(padWatch);
      return;
    }
    const down = (i) => Boolean(pad.buttons[i]?.pressed);
    let any = false;
    for (let i = 0; i < pad.buttons.length; i++) { if (i !== 16 && (pad.buttons[i].pressed || pad.buttons[i].value > 0.4)) { any = true; break; } }
    const tilt = Math.max(Math.abs(axis(pad, 0)), Math.abs(axis(pad, 1)), Math.abs(axis(pad, 2)), Math.abs(axis(pad, 3)));
    if (pad && (any || tilt > 0.5)) { padKind = kindOf(pad.id); useDevice('pad'); if (begun) byPad = true; if (begun && !menu?.shown && !activeChat()?.open) takeFocus(); }
    if (any && !begun && !titleOn && !covered) start(true);
    const startDown = down(9), south = down(0), east = down(1);
    if (menu?.shown) {
      // (held, a way goes on being stepped: after a moment, and then quickly)
      const ay = axis(pad, 1), way = down(12) || ay < -0.6 ? -1 : down(13) || ay > 0.6 ? 1 : 0;
      if (way !== was.way) { was.since = 0; if (way) menu.key({ code: way < 0 ? 'ArrowUp' : 'ArrowDown' }); }
      else if (way) { was.since += dt; if (was.since > 0.42) { was.since -= 0.13; menu.key({ code: way < 0 ? 'ArrowUp' : 'ArrowDown' }); } }
      was.way = way;
      const ax = axis(pad, 0), side = down(14) || ax < -0.6 ? -1 : down(15) || ax > 0.6 ? 1 : 0;
      if (side !== was.side) { was.sideSince = 0; if (side) menu.key({ code: side < 0 ? 'ArrowLeft' : 'ArrowRight' }); }
      else if (side) { was.sideSince += dt; if (was.sideSince > 0.42) { was.sideSince -= 0.13; menu.key({ code: side < 0 ? 'ArrowLeft' : 'ArrowRight' }); } }
      was.side = side;
      // (the shoulders turn Settings' tabs, and the profile's)
      const tab = down(4) ? -1 : down(5) ? 1 : 0;
      if (tab && tab !== was.tab && (menu.page === 'settings' || menu.page === 'profile')) menu.key({ code: 'Tab', shiftKey: tab < 0 });
      was.tab = tab;
      if (south && !was.south) { if (!toast?.skip()) menu.key({ code: 'Enter' }); }
      else if (east && !was.east) { if (!toast?.skip()) menu.key({ code: 'Escape' }); }
      else if (startDown && !was.start && begun) { if (choosing()) net.ready(); else if (paused && !bossHeld()) setPaused(false); else if (liveOnline()) shut(); }
    } else if (begun && startDown && !was.start) { byPad = true; if (liveOnline()) page('pause'); else setPaused(true); }
    was.start = startDown; was.south = south; was.east = east;
    requestAnimationFrame(padWatch);
  };
  requestAnimationFrame(padWatch);
  // (with a pad plugged in, they are told it can begin the game too)
  addEventListener('gamepadconnected', () => { if (!testing) begin.textContent = 'Click, or press any button, to begin'; });
  // Patch may ask for less to be drawn on a PC that struggles: it lowers the pixel ratio the page sees, so the view is fitted again
  window.patch?.addEventListener?.('qualitychange', () => { sharp.reset(true); fitView(); });
  // ready: the bar is full, and they are asked to begin
  ready = true;
  track('menu_ready', { mode: modeName(), ms: Math.round(performance.now()), settled: Boolean(settled) });
  // (where the menu comes before the meadow is ready, the loading line stays, hidden under it, until it is; and once ready, Sandbox's quiet status clears)
  const loadedLine = () => { bar?.style.setProperty('--p', 1); loading?.remove(); };
  if (settled) loadedLine(); else settledP.then(loadedLine);
  if (!settled) settling.catch((e) => { ready = false; failed(e); });
  if (begin) begin.hidden = titleOn || menuFirst;
  // (a duel: the cover goes, and there is the meadow with the menu over it; and what was chosen to go into, from the
  // sandbox's menu, is gone into)
  if (titleOn) {
    toTitle('main');
    const then = q.get('then');
    if (then === 'practise') start(false); else if (then === 'friend' && online) { copied = null; net.friend(); } else if (then === 'quick' && online) net.quick();
  }
  // (the plain load: the main menu, over the title's picture, at once)
  if (menuFirst) { toCover('main'); if (q.get('then') === 'sbfriend' && sbNet) page('sbfriend'); timings.menu = Math.round(performance.now()); }
  if (testing) start(false);
  // (Patch's test holds the walking keys for a few seconds, several times over, and looks for the picture moving each
  // time: so once they have been let go a while, the duel is begun again, and he walks from his own end each time and
  // not into the ring's edge.)
  if (testing && duel) {
    const walk = new Set(); let idle = 0, from = null;
    addEventListener('keydown', (e) => { if (['KeyW', 'ArrowUp'].includes(e.code)) walk.add(e.code); });
    addEventListener('keyup', (e) => walk.delete(e.code));
    setInterval(() => {
      if (!begun || duel.game.phase !== 'fight') { from = null; idle = 0; return; }
      from ??= { x: walker.feet.x, z: walker.feet.z };
      idle = walk.size ? 0 : idle + 0.25;
      if (idle >= 2 && Math.hypot(walker.feet.x - from.x, walker.feet.z - from.z) > 3) { from = null; idle = 0; duel.again(rulesKey); }
    }, 250);
  }
  // (opened from a friend's link: straight into their room, unless an explicit menu action `then` was chosen)
  if (!q.get('then')) net?.launched().then((code) => { if (code) net.join(code); });
  // (opened from a friend's link as the sandbox, as the game opens: peek if it is a Sandbox room first — if so, join right here with no reload; otherwise load Duel)
  if (!duel && wizards && !testing) {
    invited().then(async (code) => {
      if (!code) return;
      if (!sbNet) return toDuelLoad();
      const res = await probeSandboxInvite(code);
      if (res.kind === 'sandbox' && res.room) {
        sbNet.attach(res.room, { asHost: false });
        start(device === 'pad', true);
        sbChat?.show();
        sbChat?.system(`Joined ${sbNet.state.friend ?? 'Friend'}'s meadow · Enter to chat · /pvp for 1v1`);
        return;
      }
      if (res.kind === 'error') {
        // Stale/expired launch room code: stay cleanly on Main Menu instead of hijacking into a friend page.
        sbNet.state.why = null;
        return;
      }
      toDuelLoad();
    });
  }
}
lab.reset = resetMeadow;
// (for tools/mahoraga-look.mjs: a Divine General of its own, stood up where it is told, to be looked at)
lab.lookMahoraga = () => { const b = lookBody({ air }); scene.add(b.root, b.wheelPivot); b.root.visible = true; b.wheel.visible = true; return b; };
lab.camera = camera; // (for the checks that ask what is on screen where: tools/ui-clear-check.mjs)
// (for the measuring tools and the checks: ready once the meadow is, which on the plain load is after the menu is up;
// `timings.menu` says when that was, in ms from the page's start)
settledP.then(() => { lab.ready = true; window.__block = { ready: true, timings, set() {} }; });
// (the measuring tools go straight in)
lab.begin = () => { if (!begun) { leaveTitle?.(); book?.warm(false); warmOver(false); begun = true; title?.remove(); run(); } };
