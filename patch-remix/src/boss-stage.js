// The Bosses page's stage (boss-ui.js): the boss in hand, large on the right of the view, in the dark.
//
// Each boss is two pictures of his own body, taken from the game (tools/boss-stills.mjs, .py): what he looks like, cut out,
// and which way each bit of him faces, with what of him burns. So he is lit here, not in the picture: by what he carries
// (Hyperion's sun; Orvane's halo, an eclipse behind him; the moon behind Varuun; Erebus's blood moon, low, and the red sky of
// his night) and by a light where the
// pointer is. With no pointer (keys, a pad) that light goes slowly about him. A boss put away burns off as the next one
// forms, and may be called back half burnt: each has his own presence, going to 1 or 0. The harder the difficulty in hand,
// the hotter he burns.
//
// createBossStage(root, quiet) gives (`quiet`: resolves when the card has nothing greater to do: the meadow is ready)
//   el               the element (#boss-stage), laid in the root, before what is written over it
//   show(id, heat, behind, beside)   this boss, this hot (0..1), `behind` (0..1) dimmed for what is read over him; begins the stage if it was put away
//                    `beside`: an element to his right that is read (the leaderboard), the names being the one before it: he stands
//                    between the two, and it is dark under it
//   flare()          he is chosen: he blazes up (for as long as the page is still there)
//   hide()           the stage put away: nothing is drawn or kept going
// Nothing is made or fetched until someone is at the menu (the pointer moves on it, or a key is pressed) and it is `quiet`, or the first show. It draws in WebGL 2, its own canvas; where there is none (or it is lost),
// the pictures are shown as they are. With reduced motion asked for, the light is still, nothing drifts, and one boss
// gives way to another at once.
const IDS = ['hyperion', 'orvane', 'mahoraga', 'erebus'];

const VERT = `#version 300 es
in vec2 at; void main() { gl_Position = vec4(at, 0.0, 1.0); }`;
const FRAG = `#version 300 es
precision highp float;
uniform vec2 uRes; uniform float uT, uHeat, uFlare, uBack, uMid, uEdge, uBeside; uniform vec4 uIs; uniform vec2 uLight, uLean;
uniform sampler2D uA0, uN0, uA1, uN1, uA2, uN2, uA3, uN3;
out vec4 outC;
float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
// (from a picture of random numbers: worked out here instead, it takes the driver three times as long to make this ready)
uniform sampler2D uZ; float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return textureLod(uZ, (i + f + 0.5) / 256.0, 0.0).r; }
float fbm(vec2 p) { float s = 0.0, a = 0.5; for (int i = 0; i < 4; i++) { s += a * noise(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p + 7.1; a *= 0.5; } return s; }
// the light about a disc of radius r: a thin bright edge, and rays that go out from it unevenly
float corona(vec2 d, float r) {
  float l = length(d), o = max(l - r, 0.0); vec2 a = d / max(l, 1e-4);
  float ray = 0.35 + 1.5 * noise(a * 2.6 + uT * 0.05 + 20.0) * noise(a * 8.0 - uT * 0.07 + 50.0);
  return max(0.034 / (o + 0.022) - 0.07, 0.0) * ray * smoothstep(r - 0.012, r + 0.004, l);
}
// light that is far off: bright at its heart, and gone, not grey, at the edge of the view
float far(vec2 d, float k) { float x = 1.0 + k * dot(d, d) * 2.0; return 1.0 / (x * x); }
// sparks going up (or down, speed under 0): cells of a grid that rises, a spark in some of them
float sparks(vec2 p, float k, float speed, float many) {
  p = p * k + vec2(sin(uT * 0.3 + p.y * 2.0) * 0.25, -uT * speed); vec2 c = floor(p), f = fract(p) - 0.5; float h = hash(c);
  if (h > many) return 0.0;
  f += (vec2(hash(c + 3.1), hash(c + 7.7)) - 0.5) * 0.7; f.x += sin(uT * (1.0 + h * 9.0) + h * 40.0) * 0.06;
  return smoothstep(0.05, 0.0, length(f * vec2(1.5, 0.8))) * (0.6 + 0.4 * sin(uT * (2.0 + 30.0 * h) + h * 90.0));
}
// a boss over what is behind him. c: the middle of his picture; s: its height, in views; is: how much of him there is
vec3 boss(vec3 behind, sampler2D A, sampler2D N, vec2 p, vec2 c, float s, float is, vec3 hot, vec3 rimL, vec3 rimR, vec2 own, vec3 ownC, float body, float gold, float sharp) {
  if (is <= 0.0) return behind;
  vec2 q = (p - c) / s; q.x += sin(uT * 0.55 + q.y * 2.0) * 0.0016 * (q.y + 0.5); vec2 uv = vec2(q.x + 0.5, 0.5 - q.y);
  vec2 in2 = step(vec2(0.0), uv) * step(uv, vec2(1.0)); float inside = in2.x * in2.y;
  vec2 fr = min(uv, 1.0 - uv); float soft = smoothstep(0.0, 0.1, fr.x) * smoothstep(0.0, 0.06, uv.y);
  float burn = textureLod(N, uv, 0.0).b * (1.0 - gold);
  // (what burns, boils: it is read a little way off, and the way moves)
  vec2 boil = (vec2(fbm(uv * 9.0 + uT * 0.16), fbm(uv * 9.0 - uT * 0.13 + 9.0)) - 0.47) * 0.018 * burn;
  vec4 a = texture(A, uv + boil); vec3 nb = texture(N, uv).rgb; float metal = nb.b * gold; nb.b *= 1.0 - gold;
  vec3 col = a.rgb * a.rgb * (a.rgb * 0.3 + 0.7); float cover = a.a * inside * mix(1.0, smoothstep(0.0, 0.16, 1.0 - uv.x), uBeside); // (stood further in, the end of his picture is seen: a wing goes into the dark before it)
  vec3 n = vec3(nb.rg * 2.0 - 1.0 + (hash(gl_FragCoord.xy) - 0.5) * 0.008, 0.0); 
  // (at his very edge two ways of facing are read as one, which can be longer than one: it would glitter)
  n.xy *= min(1.0, 0.97 / max(length(n.xy), 1e-4)); n.z = sqrt(1.0 - dot(n.xy, n.xy));
  float edge = pow(1.0 - n.z, sharp); // (sharp: how close to his very edge his rims keep)
  // his own light, the two behind him, and the one in the pointer's hand
  vec3 o = vec3(own - p, 0.1), l = vec3(uLight - p, 0.26);
  float oD = max(dot(n, normalize(o)), 0.0) / (1.0 + 9.0 * dot(o, o)), lA = 1.0 / (1.0 + 11.0 * dot(l, l));
  vec3 ln = normalize(l); float lD = max(dot(n, ln), 0.0) * lA, lS = pow(max(dot(n, normalize(ln + vec3(0, 0, 1))), 0.0), 26.0) * lA;
  float up = smoothstep(-0.56, 0.06, p.y); up *= up;
  vec3 lit = col * body * (0.012 + ownC * oD * 2.2 + vec3(1.0, 0.86, 0.7) * lD * 3.4) + vec3(1.0, 0.85, 0.66) * lS * 0.1;
  lit += (0.07 + col * body) * edge * (rimL * max(dot(n.xy, vec2(-0.8, 0.6)), 0.0) + rimR * max(dot(n.xy, vec2(0.85, 0.5)), 0.0)) * 1.5;
  // (gold has no colour of its own but what it throws back: the dark, the night sky over it, the moon, the pointer's light)
  if (metal > 0.0) {
    vec3 r = reflect(vec3(0.0, 0.0, -1.0), n); float sky = smoothstep(-0.1, 0.75, r.y), line = exp(-pow((r.y - 0.06) * 7.0, 2.0));
    vec3 g = vec3(0.012, 0.013, 0.02) + vec3(0.1, 0.12, 0.17) * sky + vec3(0.3, 0.29, 0.27) * line * smoothstep(0.5, -0.4, r.z - r.x)
      + ownC * 2.6 * pow(max(dot(r, normalize(vec3(-0.55, 0.62, 0.56))), 0.0), 22.0) + vec3(1.0, 0.86, 0.7) * 3.0 * pow(max(dot(r, ln), 0.0), 30.0) * lA;
    lit = mix(lit, min(g, 0.9) * vec3(1.0, 0.66, 0.27) * (0.8 + 1.2 * edge * smoothstep(0.6, 1.0, a.a)) * 1.5, metal);
  }
  float live = 0.75 + 0.5 * fbm(uv * 7.0 + vec2(0.0, uT * 0.35));
  vec3 fire = pow(a.rgb, vec3(2.6)) * nb.b * live * (0.75 + 0.75 * uHeat + 2.2 * uFlare);
  lit = lit * up * (1.0 - nb.b * 0.8) + fire * mix(0.45, 1.0, up);
  // how he comes and goes: a ragged edge that climbs him, alight
  float v = fbm(uv * 13.0) * 0.62 + (1.0 - uv.y) * 0.5, k = is * 1.24 - 0.06, m = smoothstep(v - 0.004, v + 0.008, k);
  float alight = (exp(-abs(k - v) * 85.0) * 1.5 + exp(-abs(k - v) * 22.0) * 0.22) * step(is, 0.999);
  vec3 r = mix(behind, lit, cover * m) + hot * alight * cover * 2.4;
  // the glow of what burns, about him
  float g = (textureLod(N, uv, 4.0).b * 0.35 + textureLod(N, uv, 5.5).b * 0.45 + textureLod(N, uv, 6.6).b * 0.5) * inside * soft;
  return r + hot * g * m * (1.0 - 0.9 * metal * cover) * (0.1 + 0.26 * uHeat + 0.9 * uFlare);
}
void main() {
  float asp = uRes.x / uRes.y; vec2 p = (gl_FragCoord.xy - 0.5 * uRes) / uRes.y;
  // (wide: he is on the right. Tall: he is in the middle, and dimmer, the words being over him)
  float wide = smoothstep(0.95, 1.45, asp); vec2 mid = vec2(uMid * wide, -0.02);
  vec4 is = smoothstep(0.0, 1.0, uIs); float mist = fbm(p * vec2(1.6, 2.6) + vec2(uT * 0.025, -uT * 0.01)), low = smoothstep(0.25, -0.5, p.y);
  vec2 bg = p + uLean * 0.012; p -= uLean * 0.02;
  vec3 c = vec3(0.0016, 0.0013, 0.0034);
  vec3 H = vec3(1.0, 0.36, 0.05), O = vec3(1.0, 0.13, 0.03), V = vec3(0.5, 0.64, 1.0), I = vec3(1.0, 0.93, 0.8), E = vec3(1.0, 0.07, 0.04);
  // (each comes forward a little as he forms)
  vec4 sc = vec4(1.04, 1.34, 1.04, 1.12) * (1.0 - 0.05 * (1.0 - is));
  vec2 h = mid + vec2(0.0, 0.015), o = mid + vec2(-0.035, 0.045), w = mid + vec2(0.02, -0.035), e = mid + vec2(0.0, 0.0);
  vec2 sun = h + vec2(0.013, 0.21) * sc.x, ring = o + vec2(0.022, 0.083) * sc.y, moon = w + vec2(-0.03, 0.1), blood = e + vec2(0.05, 0.12);
  float burn = 0.55 + 0.6 * uHeat + uFlare, smoke = smoothstep(0.3, 0.75, mist);
  // behind each, his own sky: a sun's glare; an eclipse, its light round a black disc, over red smoke; a moon, cloud across it
  if (is.x > 0.0) { vec2 d = bg - sun; c += is.x * H * (corona(d, 0.168) * 0.4 + far(d, 5.0) * (0.05 + 0.16 * mist) + far(d, 1.3) * 0.02 * smoke) * burn; }
  if (is.y > 0.0) { vec2 d = (bg - ring) * vec2(1.0, 1.06); float out2 = smoothstep(0.180, 0.197, length(d)); // (as his halo is seen: a little from below)
   
    c += is.y * ((O * (far(d, 2.6) * (0.03 + 0.16 * smoke)) + vec3(1.0, 0.3, 0.06) * corona(d, 0.197) * 0.5) * out2 * burn + vec3(0.06, 0.004, 0.003) * low * mist * mist * 2.0); }
  if (is.z > 0.0) { vec2 d = bg - moon; float l = length(d) / 0.345, disc = smoothstep(1.006, 0.994, l), z = sqrt(max(1.0 - l * l, 0.0));
    vec2 q = d / (0.5 + 0.5 * z); float seas = smoothstep(0.36, 0.62, fbm(q * 5.0 + 3.0)), pits = fbm(q * 22.0 + 11.0);
    float cloud = smoothstep(0.34, 0.8, fbm(bg * vec2(1.5, 6.0) + vec2(uT * 0.018, 2.0)));
    vec3 face = mix(I, V, 0.3) * (0.34 - 0.2 * seas) * (0.72 + 0.5 * pits) * (0.35 + 0.65 * smoothstep(-0.9, 0.7, dot(d, vec2(-0.6, 0.8)) / 0.345));
    c += is.z * (face * disc * (1.0 - 0.75 * cloud) + V * (far(d, 3.2) * 0.055 + exp(-max(l - 1.0, 0.0) * 9.0) * 0.05 * (1.0 - disc)) * (0.5 + mist)) * (0.7 + 0.4 * uHeat + uFlare); }
  // (Erebus's: a blood moon, dim and close, a hard red light about it; over it, the red curtains of his night, which hang and stir)
  if (is.w > 0.0) { vec2 d = bg - blood; float l = length(d) / 0.3, disc = smoothstep(1.006, 0.994, l), z = sqrt(max(1.0 - l * l, 0.0));
    vec2 q = d / (0.5 + 0.5 * z); float seas = smoothstep(0.38, 0.64, fbm(q * 4.5 + 17.0)), pits = fbm(q * 20.0 + 5.0);
    vec3 face = E * (0.16 - 0.09 * seas) * (0.7 + 0.5 * pits) * (0.3 + 0.7 * smoothstep(-0.9, 0.7, dot(d, vec2(0.5, 0.85)) / 0.3));
    float drape = fbm(vec2(bg.x * 7.0 + sin(bg.y * 3.0 + uT * 0.2) * 0.4, uT * 0.05)) * smoothstep(-0.1, 0.45, bg.y) * smoothstep(0.75, 0.3, bg.y);
    c += is.w * (face * disc + E * (corona(d, 0.3) * 0.22 + far(d, 2.8) * (0.04 + 0.08 * mist)) * (1.0 - disc) + E * 0.06 * drape * drape * (1.0 - disc)
      + vec3(0.05, 0.004, 0.004) * low * mist * mist * 1.6) * (0.65 + 0.45 * uHeat + uFlare); }
  // what is in the air: sparks going up fast; ash coming down, a few embers in it; dust that hardly moves
  float many = 0.1 + 0.16 * uHeat + 0.4 * uFlare, near = smoothstep(0.85, 0.1, abs(p.x - mid.x));
  vec3 air = vec3(0.0), front = vec3(0.0);
  if (is.x > 0.0) { air += H * is.x * sparks(p, 13.0, 0.75, many) * 1.5; front += H * is.x * sparks(p + 4.0, 5.5, 0.6, many * 0.5); }
  if (is.y > 0.0) { air += is.y * (vec3(0.2, 0.15, 0.14) * sparks(p + 2.0, 15.0, -0.4, 0.3) + O * 1.6 * sparks(p, 11.0, 0.35, many * 0.6)); front += is.y * vec3(0.1, 0.07, 0.065) * sparks(p + 4.0, 5.0, -0.34, 0.2); }
  if (is.z > 0.0) { air += is.z * mix(I, V, 0.5) * 0.3 * sparks(p, 12.0, 0.06, many); front += is.z * mix(I, V, 0.5) * 0.14 * sparks(p + 4.0, 5.0, -0.05, many * 0.6); }
  if (is.w > 0.0) { air += is.w * (vec3(0.12, 0.1, 0.11) * sparks(p + 2.0, 14.0, -0.3, 0.28) + E * 1.4 * sparks(p, 10.0, 0.22, many * 0.5)); front += is.w * vec3(0.07, 0.05, 0.055) * sparks(p + 4.0, 5.0, -0.26, 0.2); }
  c += air * near;
  c = boss(c, uA0, uN0, p, h, sc.x, uIs.x, H, vec3(1.0, 0.42, 0.12) * 1.3, vec3(0.16, 0.22, 0.6), sun, vec3(1.0, 0.5, 0.18) * 1.8, 0.34, 0.0, 1.6);
  c = boss(c, uA1, uN1, p, o, sc.y, uIs.y, O, vec3(0.42, 0.55, 1.0) * 1.1, vec3(1.0, 0.3, 0.08) * 1.5, ring + vec2(0.0, 0.1), vec3(0.5, 0.62, 1.0) * 0.6, 0.2, 0.0, 1.6); // (black glass: a cold light on it, the eclipse's along one side)
  c = boss(c, uA2, uN2, p, w, sc.z, uIs.z, vec3(0.9, 0.66, 0.34), mix(I, V, 0.35) * 2.6, vec3(0.42, 0.58, 1.0) * 1.8, moon + vec2(-0.26, 0.3), mix(I, V, 0.25) * 0.8, 0.26, 1.0, 1.6);
  c = boss(c, uA3, uN3, p, e, sc.w, uIs.w, E, E * 3.4, vec3(1.0, 0.16, 0.08) * 1.5, blood + vec2(0.0, -0.1), E * 0.22, 0.035, 0.0, 5.0); // (pitch black, as blendi's card has him: what shows of him is his burning cracks, his eyes, and the red of his night hard along both his edges)
  c += front * near;
  // (the left is the words': what light reaches there is let go)
  c *= mix(0.09, mix(0.12, 1.0, smoothstep(-0.36 * asp, 0.06 * asp, p.x)), wide);
  // (behind a board he stands back in the dark; behind an empty one, less far)
  c *= mix(1.0, mix(1.0, 0.1, smoothstep(0.0, 1.0, uBack)), wide);
  // (and where a board is beside him, from its edge on)
  float side = uBeside * wide * smoothstep(uEdge - 0.16, uEdge + 0.1, p.x); c *= 1.0 - 0.72 * side;
  float L = dot(c, vec3(0.3, 0.6, 0.1)); c = mix(1.0 - exp(-c * 1.7), c * (1.0 - exp(-L * 1.7)) / max(L, 1e-5), 0.45); c = clamp(c, 0.0, 1.0);
  // (where words are over him, a board or, the view being tall, his names, nothing of him is bright enough to lose them on)
  float dim = max(smoothstep(0.0, 0.65, max(uBack, 1.0 - wide)), side);
  float B = dot(c, vec3(0.2126, 0.7152, 0.0722)); c *= mix(1.0, 1.0 / (1.0 + B / mix(0.032, 0.07, wide)), dim);
  // (the sun's yellow, dimmed, is green beside its red: all of it goes to one amber)
  B = dot(c, vec3(0.2126, 0.7152, 0.0722)); c = mix(c, B * vec3(2.0, 0.78, 0.2), 0.85 * dim * uIs.x * smoothstep(0.02, 0.35, 1.0 - c.b / max(c.r, 1e-4)));
  c = pow(c, vec3(1.0 / 2.2)); c += (hash(gl_FragCoord.xy + fract(uT)) - 0.5) / 255.0;
  outC = vec4(c, 1.0);
}`;

export function createBossStage(root, quiet = Promise.resolve()) {
  const el = document.createElement('div'); el.id = 'boss-stage'; el.hidden = true; el.setAttribute('aria-hidden', 'true');
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const is = [0, 0, 0, 0], ready = [false, false, false, false], light = [0.2, 0.1], lean = [0, 0], to = { x: 0, y: 0, at: -1e9 };
  let gl = null, canvas = null, U = null, raf = 0, last = 0, t = 0, on = 0, heat = 0, wantHeat = 0, flare = 0, back = 0, wantBack = 0, by = null, edge = 0, words = -1, beside = 0, mid = NaN, gone = -1e9, flat = false, made = false, texs = [], sharp = 1, slow = 0;

  // (no WebGL: the picture itself, as it is)
  function plain() { if (flat) return; flat = true; cancelAnimationFrame(raf); raf = 0; el.classList.add('flat'); el.innerHTML = IDS.map((id) => `<img src="ui/stage-${id}.webp" alt="" draggable="false" data-id="${id}">`).join(''); mark(); }
  const mark = () => { for (const i of el.querySelectorAll('img')) i.classList.toggle('on', i.dataset.id === IDS[on]); };
  // Making the program ready takes the driver most of a second: it is asked for, and looked in on until it is, the page going on.
  function program() {
    const sh = (type, src) => { const x = gl.createShader(type); gl.shaderSource(x, src); gl.compileShader(x); return x; };
    const p = gl.createProgram(), side = gl.getExtension('KHR_parallel_shader_compile'); gl.attachShader(p, sh(gl.VERTEX_SHADER, VERT)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, FRAG)); gl.bindAttribLocation(p, 0, 'at'); gl.linkProgram(p);
    const look = () => {
      if (flat) return;
      if (side && !gl.isContextLost() && !gl.getProgramParameter(p, side.COMPLETION_STATUS_KHR)) { setTimeout(look, 16); return; }
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) { console.warn('boss stage:', gl.getProgramInfoLog(p) || gl.getAttachedShaders(p)?.map((x) => gl.getShaderInfoLog(x)).join(' ')); plain(); return; }
      gl.useProgram(p); for (const i of IDS.keys()) { gl.uniform1i(gl.getUniformLocation(p, `uA${i}`), i * 2); gl.uniform1i(gl.getUniformLocation(p, `uN${i}`), i * 2 + 1); } gl.uniform1i(gl.getUniformLocation(p, 'uZ'), 8);
      U = Object.fromEntries(['uRes', 'uT', 'uHeat', 'uFlare', 'uBack', 'uMid', 'uEdge', 'uBeside', 'uIs', 'uLight', 'uLean'].map((k) => [k, gl.getUniformLocation(p, k)])); last = performance.now(); wake();
    };
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    texs = Array.from({ length: 9 }, (_, unit) => {
      const x = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, x);
      if (unit < 8) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
      else { gl.texImage2D(gl.TEXTURE_2D, 0, gl.R16F, 256, 256, 0, gl.RED, gl.FLOAT, Float32Array.from({ length: 65536 }, Math.random)); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); }
      return x;
    });
    look();
  }
  // (the second picture is three grey ones side by side: put together again as one's red, green and blue. A strip of it at a
  // time, a few milliseconds a frame: all the bosses' at once held the main menu for half a second as it came up)
  const breath = () => new Promise((r) => setTimeout(r, 16));
  async function planes(b) {
    const W = b.width, w = W / 3, h = b.height, STRIP = 32, c = document.createElement('canvas'); c.width = W; c.height = STRIP;
    const x = c.getContext('2d', { willReadFrequently: true }), d = new Uint8Array(w * h * 4); x.globalCompositeOperation = 'copy';
    for (let top = 0, o = 0, from = performance.now(); top < h; top += STRIP) {
      if (performance.now() - from > 4) { await breath(); from = performance.now(); }
      const n = Math.min(STRIP, h - top); x.drawImage(b, 0, top, W, n, 0, 0, W, n); const s = x.getImageData(0, 0, W, n).data;
      for (let y = 0; y < n; y++) for (let i = 0; i < w; i++, o += 4) for (let k = 0; k < 3; k++) d[o + k] = s[(y * W + i + k * w) * 4];
    }
    return d;
  }
  async function fetchOne(i) {
    try {
      const pics = await Promise.all(['', '-n'].map(async (k) => { const r = await fetch(`ui/stage-${IDS[i]}${k}.webp`); if (!r.ok) throw new Error(`${r.status}`); return createImageBitmap(await r.blob(), { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }); }));
      if (flat) return;
      for (const [j, b] of pics.entries()) {
        await breath(); const px = j ? await planes(b) : b; if (flat) return;
        gl.activeTexture(gl.TEXTURE0 + i * 2 + j); gl.bindTexture(gl.TEXTURE_2D, texs[i * 2 + j]);
        gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); if (j) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, b.width / 3, b.height, 0, gl.RGBA, gl.UNSIGNED_BYTE, px); else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, b); gl.generateMipmap(gl.TEXTURE_2D); b.close();
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      }
      ready[i] = true; wake();
    } catch (e) { console.warn('boss stage:', IDS[i], e?.message ?? e); }
  }
  function make() {
    made = true; canvas = document.createElement('canvas'); gl = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'high-performance' });
    if (!gl) return plain();
    canvas.addEventListener('webglcontextlost', plain); el.appendChild(canvas); program();
    // (the one in hand first; the others once he is there)
    const first = Math.max(0, on); fetchOne(first).then(async () => { for (const i of IDS.keys()) if (i !== first) await fetchOne(i); });
  }
  function size() {
    const w = el.clientWidth, h = el.clientHeight, k = Math.min(devicePixelRatio || 1, 1.5, 2200 / Math.max(1, w)) * sharp, W = Math.max(1, Math.round(w * k)), H = Math.max(1, Math.round(h * k));
    if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H; gl.viewport(0, 0, W, H); }
  }
  const go = (a, b, k) => a + (b - a) * k;
  // (where what is beside him begins, and where the names before it end, in view heights from the middle)
  const measure = () => { if (!by?.isConnected) return; const r = el.getBoundingClientRect(); if (!r.height) return; const at = (x) => (x - r.left - r.width / 2) / r.height; edge = at(by.getBoundingClientRect().left); words = at(by.previousElementSibling?.getBoundingClientRect().right ?? r.left); };
  function frame(now) {
    raf = 0; if (el.hidden || flat) return;
    const still = calm.matches, dt = Math.min(0.05, Math.max(0, (now - last) / 1000)); last = now; if (!still) t += dt;
    // (a card that can't keep up draws it coarser, a step at a time, and no coarser than half)
    slow = dt > 0.024 ? slow + 1 : Math.max(0, slow - 2); if (slow > 24 && sharp > 0.5) { sharp -= 0.25; slow = 0; }
    let moving = !still;
    for (const i of IDS.keys()) { const want = i === on && ready[i] ? 1 : 0, was = is[i]; is[i] = still ? want : want > was ? Math.min(1, was + dt / 0.85) : Math.max(0, was - dt / 0.5); if (is[i] !== want) moving = true; }
    // (clear of the board, but never so far over as to be under the names)
    size(); const asp = canvas.width / canvas.height, stands = by ? Math.max(edge - 0.2, words + 0.19) : asp * 0.5 - Math.min(0.6, asp * 0.31), near = still ? 1 : 1 - Math.exp(-dt * 5);
    mid = Number.isNaN(mid) ? stands : go(mid, stands, near); beside = go(beside, by ? 1 : 0, near);
    // (the pointer's light; left alone for a while, or never moved, it goes about him by itself)
    const idle = still || now - to.at > 6000, x = idle ? (asp > 1.2 ? mid : 0) - 0.2 + Math.sin(t * 0.45) * 0.34 : to.x, y = idle ? 0.12 + Math.cos(t * 0.33) * 0.16 : to.y, k = still ? 1 : 1 - Math.exp(-dt * (idle ? 1.2 : 8));
    light[0] = go(light[0], x, k); light[1] = go(light[1], y, k);
    const s = still ? 1 : 1 - Math.exp(-dt * 3); lean[0] = still ? 0 : go(lean[0], idle ? 0 : to.x / asp, s); lean[1] = still ? 0 : go(lean[1], idle ? 0 : to.y, s);
    heat = go(heat, wantHeat, still ? 1 : 1 - Math.exp(-dt * 5)); back = go(back, wantBack, still ? 1 : 1 - Math.exp(-dt * 5)); flare = Math.max(0, flare - dt * 0.5);
    gl.uniform2f(U.uRes, canvas.width, canvas.height); gl.uniform1f(U.uT, t + 40); gl.uniform1f(U.uHeat, heat); gl.uniform1f(U.uFlare, flare * flare); gl.uniform1f(U.uBack, back); gl.uniform1f(U.uMid, mid); gl.uniform1f(U.uEdge, edge); gl.uniform1f(U.uBeside, beside); gl.uniform4f(U.uIs, ...is); gl.uniform2f(U.uLight, ...light); gl.uniform2f(U.uLean, ...lean);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    if (moving) raf = requestAnimationFrame(frame);
  }
  const wake = () => { if (!raf && !el.hidden && !flat && U) raf = requestAnimationFrame(frame); };
  root.addEventListener('pointermove', (e) => { if (el.hidden || e.pointerType === 'touch') return; const r = el.getBoundingClientRect(); to.x = (e.clientX - r.left - r.width / 2) / r.height; to.y = -(e.clientY - r.top - r.height / 2) / r.height; to.at = performance.now(); });
  addEventListener('resize', () => { if (!el.hidden) measure(); wake(); });
  // (made ready at the first sign of someone at the menu, so that it is by the time the page is asked for)
  const early = (e) => { if (made) return off(); if (e.target !== root && !root.contains(e.target) && !(e.type === 'keydown' && root.isConnected && !root.hidden && root.getClientRects().length)) return; off(); quiet.then(() => { if (made) return; if (root.getClientRects().length) make(); else watch(); }); };
  const watch = () => { addEventListener('pointermove', early); addEventListener('keydown', early, true); };
  const off = () => { removeEventListener('pointermove', early); removeEventListener('keydown', early, true); };
  watch();
  return {
    el,
    show(id, h = 0.5, behind = 0, next = null) {
      on = IDS.indexOf(id); wantHeat = h; wantBack = behind; by = next; el.classList.toggle('back', behind > 0); el.classList.toggle('beside', Boolean(by));
      // (put away and asked for again at once, from one page to the next: he never left)
      if (el.hidden) { el.hidden = false; last = performance.now(); if (last - gone > 100) { is.fill(0); flare = 0; back = behind; beside = by ? 1 : 0; mid = NaN; } }
      measure();
      if (!made) make();
      if (flat) mark(); else wake();
    },
    flare() { if (!calm.matches) flare = 1; },
    hide() { if (!el.hidden) gone = performance.now(); el.hidden = true; cancelAnimationFrame(raf); raf = 0; },
  };
}
