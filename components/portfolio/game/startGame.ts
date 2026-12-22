/**
 * DATA GALAXY: an original flight game behind the portfolio's game button.
 *
 * You fly a wireframe probe through a grey galaxy. Every project in lib/content.ts
 * is a planet; fly close and hold position to scan it, which opens its project card.
 * Objective: scan every planet.
 *
 * Controls (desktop; the game button is hidden on phones, as on the original site):
 *   mouse / arrow keys  steer          W / S    throttle up / down
 *   Q / E               roll           Shift    warp (uses energy)
 *   C                   camera         M        next music track
 *   H                   help           Esc      close the project card
 *
 * Contract with GameFlow.ts: startGame() mounts its own full-screen root (canvas id
 * "game-canvas") under the back button, and dispose() removes everything it created.
 */
import * as THREE from "three";
import { PROFILE, PROJECTS, TAG_COLORS, UI_TEXT, type Project } from "@/lib/content";

export interface GameOptions {
  onNextTrack?: () => void;
  /** Name of the music track currently playing, shown in the HUD. */
  trackName?: () => string;
  /** Whether sound is enabled (scan pings follow the site's speaker toggle). */
  soundOn?: () => boolean;
}

// ── Tuning ──────────────────────────────────────────────────────────────────
const CRUISE_MAX = 70; // units / s
const WARP_SPEED = 280;
const ACCEL = 40;
const YAW_RATE = 1.1; // rad / s at full deflection
const PITCH_RATE = 0.9;
const ROLL_RATE = 1.6;
const SCAN_TIME = 2; // seconds in range to complete a scan
const WARP_DRAIN = 0.28; // energy / s
const WARP_REGEN = 0.12;
const GALAXY_EDGE = 2300;

const GREY = 0x9a9a9a;
const BRIGHT = 0xe6e6e6;

const CSS = `
#game-root{position:fixed;inset:0;z-index:6;background:#050505;cursor:crosshair;overflow:hidden;
  font-family:Bitter,serif;color:#aeaeae;user-select:none}
#game-root #game-canvas{position:absolute;inset:0;z-index:0;display:block;width:100%;height:100%}
#game-root>div{z-index:1}
#game-root>.dg-help{z-index:3}
#game-root>.dg-card{z-index:2}
.dg-panel{position:absolute;padding:.8rem 1rem;border:1px solid rgba(174,174,174,.35);border-radius:6px;
  background:rgba(10,10,10,.45);backdrop-filter:blur(2px);font-size:clamp(11px,.85vw,15px);letter-spacing:.08em;pointer-events:none}
.dg-title{font-size:.8em;opacity:.6;text-transform:uppercase;letter-spacing:.25em;margin-bottom:.35rem}
.dg-objective{top:1.5rem;left:1.5rem;min-width:220px}
.dg-objective .dg-count{font-size:1.6em;color:#e6e6e6;font-style:italic}
.dg-objective .dg-next{margin-top:.35rem;opacity:.8}
.dg-flight{bottom:1.5rem;right:1.5rem;min-width:220px}
.dg-row{display:flex;justify-content:space-between;gap:1rem;margin:.15rem 0}
.dg-bar{height:4px;background:rgba(174,174,174,.2);border-radius:2px;margin-top:.3rem;overflow:hidden}
.dg-bar>div{height:100%;background:#d0d0d0;width:100%}
.dg-track{opacity:.6;font-style:italic;margin-top:.4rem;font-size:.9em}
.dg-cross{position:absolute;left:50%;top:50%;width:18px;height:18px;margin:-9px 0 0 -9px;border:1px solid rgba(220,220,220,.6);
  border-radius:50%;pointer-events:none}
.dg-cross:after{content:"";position:absolute;left:50%;top:50%;width:2px;height:2px;margin:-1px 0 0 -1px;background:#ddd}
.dg-marker{position:absolute;width:44px;height:44px;margin:-22px 0 0 -22px;pointer-events:none;display:none}
.dg-marker:before,.dg-marker:after{content:"";position:absolute;width:12px;height:12px;border-color:#e6e6e6;border-style:solid}
.dg-marker:before{left:0;top:0;border-width:1px 0 0 1px}
.dg-marker:after{right:0;bottom:0;border-width:0 1px 1px 0}
.dg-marker span{position:absolute;left:50%;top:52px;transform:translateX(-50%);white-space:nowrap;font-size:clamp(11px,.8vw,14px);
  letter-spacing:.08em;color:#d0d0d0;text-shadow:0 0 6px #000}
.dg-arrow{position:absolute;width:0;height:0;border-left:9px solid transparent;border-right:9px solid transparent;
  border-bottom:16px solid rgba(230,230,230,.85);margin:-8px 0 0 -9px;pointer-events:none;display:none}
.dg-scan{position:absolute;left:50%;top:calc(50% + 120px);transform:translateX(-50%);text-align:center;pointer-events:none;
  font-size:clamp(11px,.85vw,15px);letter-spacing:.2em;display:none}
.dg-scan .dg-bar{width:220px;margin:.4rem auto 0}
.dg-toast{position:absolute;left:50%;top:18%;transform:translateX(-50%);font-style:italic;letter-spacing:.15em;
  font-size:clamp(12px,1vw,18px);color:#e6e6e6;opacity:0;transition:opacity .4s;pointer-events:none;text-align:center}
.dg-card{position:absolute;right:1.5rem;top:50%;transform:translateY(-50%);width:min(380px,36vw);padding:1.2rem 1.3rem;
  border:1px solid #aeaeae;border-radius:8px;background:rgba(14,14,14,.88);color:#cfcfcf;display:none;cursor:default}
.dg-card h3{margin:0 0 .3rem;font-size:clamp(15px,1.25vw,22px);color:#f0f0f0}
.dg-card .dg-metric{font-style:italic;color:#e6e6e6;margin:.4rem 0 .6rem;font-size:clamp(12px,.9vw,16px)}
.dg-card p{font-size:clamp(12px,.85vw,15px);line-height:1.45;margin:0 0 .6rem}
.dg-tags{display:flex;flex-wrap:wrap;gap:.4rem;margin-bottom:.7rem}
.dg-tags span{padding:.15rem .45rem;border-radius:.25rem;background:#2a2a2a;font-style:italic;font-weight:700;font-size:clamp(10px,.75vw,13px)}
.dg-card a{display:inline-block;margin-right:.5rem;padding:.3rem .6rem;background:#333;border-radius:.25rem;color:#fff;
  font-size:clamp(11px,.8vw,14px);text-decoration:none}
.dg-card .dg-close{position:absolute;top:.5rem;right:.8rem;cursor:pointer;font-size:1.3rem;color:#ddd}
.dg-card .dg-hint{opacity:.5;font-size:.8em;margin-top:.6rem}
.dg-help{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;background:rgba(0,0,0,.55);cursor:pointer}
.dg-help>div{max-width:min(560px,90vw);padding:2rem 2.2rem;border:2px solid #aeaeae;border-radius:8px;background:rgba(8,8,8,.85);text-align:center}
.dg-help h2{margin:0 0 .4rem;letter-spacing:.45em;font-weight:300;color:#e6e6e6}
.dg-help p{margin:.2rem 0 1rem;font-size:clamp(12px,.95vw,16px);line-height:1.5}
.dg-help table{margin:0 auto 1.2rem;border-collapse:collapse;font-size:clamp(11px,.85vw,15px)}
.dg-help td{padding:.2rem .8rem;text-align:left}
.dg-help td:first-child{text-align:right;color:#e6e6e6;font-style:italic}
.dg-help .dg-go{letter-spacing:.3em;animation:dgPulse 1.6s ease-in-out infinite}
@keyframes dgPulse{50%{opacity:.35}}
.dg-cockpit{position:absolute;inset:0;pointer-events:none;display:none}
.dg-cockpit:before,.dg-cockpit:after{content:"";position:absolute;left:6%;right:6%;height:22%;border:1px solid rgba(174,174,174,.25)}
.dg-cockpit:before{top:-12%;border-radius:0 0 50% 50%}
.dg-cockpit:after{bottom:-12%;border-radius:50% 50% 0 0}
.dg-edge{position:absolute;inset:0;pointer-events:none;box-shadow:inset 0 0 120px rgba(255,255,255,.0);transition:box-shadow .3s}
`;

function el<K extends keyof HTMLElementTagNameMap>(tag: K, cls?: string, html?: string) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (html !== undefined) e.innerHTML = html;
  return e;
}

/** Text sprite for planet labels. */
function labelSprite(text: string) {
  const c = document.createElement("canvas");
  c.width = 1024;
  c.height = 128;
  const ctx = c.getContext("2d")!;
  ctx.font = "italic 300 56px Bitter, serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "#d6d6d6";
  ctx.fillText(text, 512, 64);
  const tex = new THREE.CanvasTexture(c);
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, opacity: 0 });
  const s = new THREE.Sprite(mat);
  return s;
}

/** Planet shapes rotate through a few wireframe solids so each one reads differently. */
function planetGeometry(i: number, r: number): THREE.BufferGeometry {
  switch (i % 5) {
    case 0:
      return new THREE.IcosahedronGeometry(r, 1);
    case 1:
      return new THREE.DodecahedronGeometry(r, 0);
    case 2:
      return new THREE.OctahedronGeometry(r, 2);
    case 3:
      return new THREE.SphereGeometry(r, 14, 10);
    default:
      return new THREE.TorusKnotGeometry(r * 0.6, r * 0.18, 64, 8, 2, 3);
  }
}

interface Planet {
  project: Project;
  group: THREE.Group;
  wire: THREE.LineSegments;
  ring?: THREE.LineLoop;
  label: THREE.Sprite;
  radius: number;
  scanned: boolean;
  spin: number;
}

export function startGame(opts: GameOptions = {}) {
  // ── DOM ────────────────────────────────────────────────────────────────
  const style = el("style");
  style.textContent = CSS;
  document.head.appendChild(style);
  const root = el("div");
  root.id = "game-root";
  const canvas = el("canvas");
  canvas.id = "game-canvas";
  root.appendChild(canvas);
  const cockpit = el("div", "dg-cockpit");
  const edge = el("div", "dg-edge");
  const cross = el("div", "dg-cross");
  const marker = el("div", "dg-marker", "<span></span>");
  const markerLabel = marker.querySelector("span")!;
  const arrow = el("div", "dg-arrow");
  const objective = el(
    "div",
    "dg-panel dg-objective",
    `<div class="dg-title">Objective</div><div>Scan every project planet</div><div class="dg-count"></div><div class="dg-next"></div>`
  );
  const countEl = objective.querySelector<HTMLElement>(".dg-count")!;
  const nextEl = objective.querySelector<HTMLElement>(".dg-next")!;
  const flight = el(
    "div",
    "dg-panel dg-flight",
    `<div class="dg-row"><span>SPEED</span><span class="dg-speed"></span></div>
     <div class="dg-row"><span>CAMERA</span><span class="dg-cam"></span></div>
     <div class="dg-row"><span>WARP</span><span class="dg-warp-label"></span></div>
     <div class="dg-bar"><div class="dg-warp"></div></div>
     <div class="dg-track"></div>`
  );
  const speedEl = flight.querySelector<HTMLElement>(".dg-speed")!;
  const camEl = flight.querySelector<HTMLElement>(".dg-cam")!;
  const warpEl = flight.querySelector<HTMLElement>(".dg-warp")!;
  const warpLabel = flight.querySelector<HTMLElement>(".dg-warp-label")!;
  const trackEl = flight.querySelector<HTMLElement>(".dg-track")!;
  const scan = el("div", "dg-scan", `<div class="dg-scan-label"></div><div class="dg-bar"><div></div></div>`);
  const scanLabel = scan.querySelector<HTMLElement>(".dg-scan-label")!;
  const scanBar = scan.querySelector<HTMLElement>(".dg-bar>div")!;
  const toast = el("div", "dg-toast");
  const card = el("div", "dg-card");
  const help = el(
    "div",
    "dg-help",
    `<div>
      <h2>DATA GALAXY</h2>
      <p>${PROFILE.fullName}'s projects are scattered across this galaxy.<br/>
      Fly close to each planet and hold your course to scan it.</p>
      <table>
        <tr><td>Mouse / arrows</td><td>steer</td></tr>
        <tr><td>W / S</td><td>throttle</td></tr>
        <tr><td>Q / E</td><td>roll</td></tr>
        <tr><td>Shift</td><td>warp</td></tr>
        <tr><td>C</td><td>switch camera</td></tr>
        <tr><td>M</td><td>next track</td></tr>
        <tr><td>H</td><td>this help</td></tr>
      </table>
      <div class="dg-go">CLICK OR PRESS ANY KEY TO LAUNCH</div>
    </div>`
  );
  root.append(cockpit, edge, cross, marker, arrow, objective, flight, scan, toast, card, help);
  document.body.appendChild(root);

  // ── Renderer / scene ───────────────────────────────────────────────────
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
  renderer.setClearColor(0x050505);
  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(0x050505, 400, 2200);
  const camera = new THREE.PerspectiveCamera(70, 1, 0.1, 6000);
  const resize = () => {
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(window.innerWidth, window.innerHeight, false);
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
  };
  resize();

  const disposables: { dispose(): void }[] = [];
  const track = <T extends { dispose(): void }>(d: T) => (disposables.push(d), d);

  // Background stars (fixed to the camera so they never get closer).
  const starGeo = track(new THREE.BufferGeometry());
  const starPos = new Float32Array(5000 * 3);
  for (let i = 0; i < 5000; i++) {
    const v = new THREE.Vector3().randomDirection().multiplyScalar(3000 + Math.random() * 1500);
    starPos.set([v.x, v.y, v.z], i * 3);
  }
  starGeo.setAttribute("position", new THREE.BufferAttribute(starPos, 3));
  const stars = new THREE.Points(
    starGeo,
    track(new THREE.PointsMaterial({ color: 0x8c8c8c, size: 1.4, sizeAttenuation: false, fog: false }))
  );
  scene.add(stars);

  // Galactic dust: a band of faint points around the core.
  const bandGeo = track(new THREE.BufferGeometry());
  const bandPos = new Float32Array(9000 * 3);
  for (let i = 0; i < 9000; i++) {
    const a = Math.random() * Math.PI * 2;
    const d = 150 + Math.pow(Math.random(), 0.7) * 2100;
    const arm = Math.sin(a * 2 + d * 0.004) * 60;
    bandPos.set([Math.cos(a) * d + arm, (Math.random() - 0.5) * 80 * (1 - d / 2600), Math.sin(a) * d], i * 3);
  }
  bandGeo.setAttribute("position", new THREE.BufferAttribute(bandPos, 3));
  scene.add(
    new THREE.Points(bandGeo, track(new THREE.PointsMaterial({ color: 0x5e5e5e, size: 1.6, sizeAttenuation: true })))
  );

  // Local dust that wraps around the ship to sell the speed.
  const DUST = 700;
  const DUST_BOX = 220;
  const dustGeo = track(new THREE.BufferGeometry());
  const dustPos = new Float32Array(DUST * 3);
  for (let i = 0; i < DUST * 3; i++) dustPos[i] = (Math.random() - 0.5) * DUST_BOX;
  dustGeo.setAttribute("position", new THREE.BufferAttribute(dustPos, 3));
  const dust = new THREE.Points(dustGeo, track(new THREE.PointsMaterial({ color: 0xbdbdbd, size: 0.6, transparent: true, opacity: 0.6 })));
  scene.add(dust);

  // Core star (the owner of the galaxy).
  const core = new THREE.Group();
  const coreWire = new THREE.LineSegments(
    track(new THREE.WireframeGeometry(track(new THREE.IcosahedronGeometry(34, 2)))),
    track(new THREE.LineBasicMaterial({ color: BRIGHT, transparent: true, opacity: 0.35 }))
  );
  const coreSolid = new THREE.Mesh(track(new THREE.SphereGeometry(32, 24, 16)), track(new THREE.MeshBasicMaterial({ color: 0x1a1a1a })));
  const glowTex = (() => {
    const c = document.createElement("canvas");
    c.width = c.height = 128;
    const g = c.getContext("2d")!;
    const grd = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    grd.addColorStop(0, "rgba(255,255,255,0.9)");
    grd.addColorStop(0.3, "rgba(255,255,255,0.25)");
    grd.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = grd;
    g.fillRect(0, 0, 128, 128);
    return track(new THREE.CanvasTexture(c));
  })();
  const coreGlow = new THREE.Sprite(
    track(new THREE.SpriteMaterial({ map: glowTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }))
  );
  coreGlow.scale.setScalar(260);
  const coreLabel = labelSprite(`${PROFILE.firstName} ${PROFILE.lastName}`);
  track(coreLabel.material);
  track(coreLabel.material.map!);
  coreLabel.position.y = 70;
  coreLabel.scale.set(240, 30, 1);
  core.add(coreSolid, coreWire, coreGlow, coreLabel);
  scene.add(core);

  // Project planets on a loose spiral.
  const projects = PROJECTS.filter((p) => !p.sentinel);
  const planets: Planet[] = projects.map((project, i) => {
    const radius = 18 + ((i * 7) % 5) * 5;
    const angle = i * 2.39996 + 0.6;
    const dist = 420 + i * 155;
    const group = new THREE.Group();
    group.position.set(Math.cos(angle) * dist, Math.sin(i * 1.7) * 110, Math.sin(angle) * dist);
    const geo = track(planetGeometry(i, radius));
    const wire = new THREE.LineSegments(
      track(new THREE.WireframeGeometry(geo)),
      track(new THREE.LineBasicMaterial({ color: GREY, transparent: true, opacity: 0.55 }))
    );
    const solid = new THREE.Mesh(track(new THREE.SphereGeometry(radius * 0.92, 20, 14)), track(new THREE.MeshBasicMaterial({ color: 0x121212 })));
    group.add(solid, wire);
    let ring: THREE.LineLoop | undefined;
    if (i % 2 === 0) {
      const pts = Array.from({ length: 96 }, (_, k) => {
        const a = (k / 96) * Math.PI * 2;
        return new THREE.Vector3(Math.cos(a) * radius * 1.8, 0, Math.sin(a) * radius * 1.8);
      });
      ring = new THREE.LineLoop(
        track(new THREE.BufferGeometry().setFromPoints(pts)),
        track(new THREE.LineBasicMaterial({ color: GREY, transparent: true, opacity: 0.4 }))
      );
      ring.rotation.x = 0.4 + i * 0.2;
      group.add(ring);
    }
    const label = labelSprite(project.title);
    track(label.material);
    track(label.material.map!);
    label.position.y = radius * 1.9;
    label.scale.set(radius * 8, radius, 1);
    group.add(label);
    scene.add(group);
    return { project, group, wire, ring, label, radius, scanned: false, spin: 0.1 + (i % 3) * 0.08 };
  });

  // ── The probe (player ship) ────────────────────────────────────────────
  const ship = new THREE.Group();
  const shipMat = track(new THREE.LineBasicMaterial({ color: 0xdedede }));
  const hullGeo = track(new THREE.ConeGeometry(1.1, 5, 4));
  hullGeo.rotateX(-Math.PI / 2);
  const hull = new THREE.LineSegments(track(new THREE.EdgesGeometry(hullGeo)), shipMat);
  const hullSolid = new THREE.Mesh(hullGeo, track(new THREE.MeshBasicMaterial({ color: 0x0c0c0c })));
  const wingGeo = track(new THREE.BoxGeometry(3.4, 0.12, 1.4));
  const wingEdges = track(new THREE.EdgesGeometry(wingGeo));
  const wingL = new THREE.LineSegments(wingEdges, shipMat);
  wingL.position.set(-2.1, 0, 1.2);
  wingL.rotation.z = 0.12;
  const wingR = new THREE.LineSegments(wingEdges, shipMat);
  wingR.position.set(2.1, 0, 1.2);
  wingR.rotation.z = -0.12;
  const finGeo = track(new THREE.BoxGeometry(0.1, 1.2, 1.2));
  const fin = new THREE.LineSegments(track(new THREE.EdgesGeometry(finGeo)), shipMat);
  fin.position.set(0, 0.8, 1.6);
  const engine = new THREE.Sprite(
    track(new THREE.SpriteMaterial({ map: glowTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }))
  );
  engine.position.set(0, 0, 2.8);
  const shipModel = new THREE.Group();
  shipModel.add(hullSolid, hull, wingL, wingR, fin, engine);
  ship.add(shipModel);
  ship.position.set(0, 20, 300);
  scene.add(ship);

  // ── State ──────────────────────────────────────────────────────────────
  let launched = false;
  let speed = 0;
  let throttle = 0; // target cruise speed
  let warpEnergy = 1;
  let warping = false;
  let cameraMode: "chase" | "cockpit" = "chase";
  let scanProgress = 0;
  let scanTarget: Planet | null = null;
  let shake = 0;
  let rollVisual = 0;
  let completed = false;
  const keys = new Set<string>();
  const mouse = { x: 0, y: 0, active: false };
  const tmpV = new THREE.Vector3();
  const tmpQ = new THREE.Quaternion();
  const forward = new THREE.Vector3();
  const camPos = new THREE.Vector3();
  const camTarget = new THREE.Vector3();

  // ── Sound: a soft synthesized ping on scan (respects the site's speaker) ─
  let actx: AudioContext | null = null;
  const ping = (freq = 660) => {
    if (opts.soundOn && !opts.soundOn()) return;
    try {
      actx ??= new AudioContext();
      const o = actx.createOscillator();
      const g = actx.createGain();
      o.type = "sine";
      o.frequency.value = freq;
      g.gain.setValueAtTime(0.0001, actx.currentTime);
      g.gain.exponentialRampToValueAtTime(0.12, actx.currentTime + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, actx.currentTime + 0.6);
      o.connect(g).connect(actx.destination);
      o.start();
      o.stop(actx.currentTime + 0.65);
    } catch {
      /* audio is optional */
    }
  };

  // ── HUD helpers ────────────────────────────────────────────────────────
  let toastTimer = 0;
  const showToast = (text: string, ms = 2600) => {
    toast.textContent = text;
    toast.style.opacity = "1";
    clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => (toast.style.opacity = "0"), ms);
  };

  const openCard = (p: Project) => {
    const tags = p.tags
      .map((t) => `<span style="color:${TAG_COLORS[t] ?? "#c2c2c2"}">${t}</span>`)
      .join("");
    const links = p.links
      .map(
        (l) =>
          `<a href="${l.href}" target="_blank" rel="noopener noreferrer">${l.kind === "repo" ? UI_TEXT.accessRepo : UI_TEXT.accessProject}</a>`
      )
      .join("");
    card.innerHTML = `<span class="dg-close" title="Close">×</span><h3>${p.title}</h3>
      <div class="dg-metric">${p.metric}</div><p>${p.summary}</p><div class="dg-tags">${tags}</div>${links}
      <div class="dg-hint">Esc to close · keep flying to find the next planet</div>`;
    card.style.display = "block";
    card.querySelector(".dg-close")!.addEventListener("click", closeCard);
  };
  const closeCard = () => (card.style.display = "none");

  const scannedCount = () => planets.filter((p) => p.scanned).length;
  const updateObjective = () => {
    countEl.textContent = `${scannedCount()} / ${planets.length} scanned`;
  };
  updateObjective();

  // ── Input ──────────────────────────────────────────────────────────────
  const launch = () => {
    if (launched) return;
    launched = true;
    help.style.display = "none";
    throttle = 25;
    showToast("Find the nearest planet: follow the marker");
  };
  const toggleHelp = () => {
    const show = help.style.display === "none";
    help.style.display = show ? "flex" : "none";
    help.querySelector<HTMLElement>(".dg-go")!.textContent = show ? "CLICK OR PRESS ANY KEY TO CONTINUE" : "";
  };
  const onKeyDown = (e: KeyboardEvent) => {
    const k = e.key.toLowerCase();
    if (help.style.display !== "none") {
      e.preventDefault();
      if (!launched) launch();
      else help.style.display = "none";
      return;
    }
    keys.add(k);
    if (k === "c") cameraMode = cameraMode === "chase" ? "cockpit" : "chase";
    else if (k === "m") opts.onNextTrack?.();
    else if (k === "h") toggleHelp();
    else if (k === "escape") closeCard();
    if (["arrowup", "arrowdown", "arrowleft", "arrowright", " "].includes(k)) e.preventDefault();
  };
  const onKeyUp = (e: KeyboardEvent) => keys.delete(e.key.toLowerCase());
  const onMouseMove = (e: MouseEvent) => {
    mouse.x = (e.clientX / window.innerWidth) * 2 - 1;
    mouse.y = (e.clientY / window.innerHeight) * 2 - 1;
    mouse.active = true;
  };
  const onMouseLeave = () => {
    mouse.active = false;
  };
  const onBlur = () => {
    keys.clear();
    mouse.active = false;
  };
  help.addEventListener("click", () => {
    if (!launched) launch();
    else help.style.display = "none";
  });
  window.addEventListener("keydown", onKeyDown);
  window.addEventListener("keyup", onKeyUp);
  root.addEventListener("mousemove", onMouseMove);
  root.addEventListener("mouseleave", onMouseLeave);
  window.addEventListener("blur", onBlur);
  window.addEventListener("resize", resize);

  // ── Simulation ─────────────────────────────────────────────────────────
  const deadzone = (v: number, dz = 0.08) => (Math.abs(v) < dz ? 0 : (v - Math.sign(v) * dz) / (1 - dz));
  const axis = (pos: string[], neg: string[]) =>
    (pos.some((k) => keys.has(k)) ? 1 : 0) - (neg.some((k) => keys.has(k)) ? 1 : 0);

  const nearestUnscanned = () => {
    let best: Planet | null = null;
    let bestD = Infinity;
    for (const p of planets) {
      if (p.scanned) continue;
      const d = p.group.position.distanceTo(ship.position);
      if (d < bestD) {
        bestD = d;
        best = p;
      }
    }
    return best ? { planet: best, distance: bestD } : null;
  };

  const step = (dt: number, t: number) => {
    // Steering
    let yaw = 0,
      pitch = 0;
    if (launched) {
      if (mouse.active) {
        yaw = -deadzone(mouse.x);
        pitch = -deadzone(mouse.y);
      }
      yaw += axis(["arrowleft", "a"], ["arrowright", "d"]);
      pitch += axis(["arrowup"], ["arrowdown"]);
      yaw = THREE.MathUtils.clamp(yaw, -1, 1);
      pitch = THREE.MathUtils.clamp(pitch, -1, 1);
    }
    const roll = axis(["q"], ["e"]);
    tmpQ.setFromEuler(new THREE.Euler(pitch * PITCH_RATE * dt, yaw * YAW_RATE * dt, roll * ROLL_RATE * dt, "YXZ"));
    ship.quaternion.multiply(tmpQ).normalize();

    // Keep the probe inside the galaxy: past the edge it turns gently back to the core.
    const fromCore = ship.position.length();
    if (fromCore > GALAXY_EDGE) {
      const m = new THREE.Matrix4().lookAt(ship.position, new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, 1, 0));
      const back = new THREE.Quaternion().setFromRotationMatrix(m);
      ship.quaternion.slerp(back, Math.min(1, dt * 0.8));
      if (!toast.textContent?.startsWith("Leaving")) showToast("Leaving the galaxy: turning back", 1800);
    }

    // Throttle and warp
    if (launched) {
      if (keys.has("w")) throttle = Math.min(CRUISE_MAX, throttle + ACCEL * dt);
      if (keys.has("s")) throttle = Math.max(0, throttle - ACCEL * dt);
    }
    warping = launched && keys.has("shift") && warpEnergy > 0.02;
    warpEnergy = THREE.MathUtils.clamp(warpEnergy + (warping ? -WARP_DRAIN : WARP_REGEN) * dt, 0, 1);
    const target = warping ? WARP_SPEED : throttle;
    speed += (target - speed) * Math.min(1, dt * (warping ? 1.6 : 1.2));

    forward.set(0, 0, -1).applyQuaternion(ship.quaternion);
    ship.position.addScaledVector(forward, speed * dt);

    // Planet collisions: bounce off the surface.
    for (const p of planets) {
      tmpV.subVectors(ship.position, p.group.position);
      const min = p.radius * 1.05 + 3;
      const d = tmpV.length();
      if (d < min) {
        ship.position.copy(p.group.position).addScaledVector(tmpV.normalize(), min);
        speed *= 0.3;
        throttle = Math.min(throttle, 15);
        shake = 0.6;
        showToast("Too close: hull contact", 1200);
      }
    }
    tmpV.copy(ship.position);
    if (tmpV.length() < 40) {
      ship.position.copy(tmpV.normalize().multiplyScalar(40));
      speed *= 0.3;
      shake = 0.6;
    }

    // Visual banking
    rollVisual += (-yaw * 0.6 - rollVisual) * Math.min(1, dt * 4);
    shipModel.rotation.z = rollVisual;
    shipModel.rotation.x = pitch * 0.15;
    const engineSize = 1.2 + (speed / WARP_SPEED) * 4 + Math.sin(t * 30) * 0.15;
    engine.scale.setScalar(engineSize);

    // Scanning
    const near = nearestUnscanned();
    const inRange = near && near.distance < near.planet.radius * 3 + 45;
    if (inRange && near) {
      if (scanTarget !== near.planet) {
        scanTarget = near.planet;
        scanProgress = 0;
      }
      scanProgress += dt / SCAN_TIME;
      if (scanProgress >= 1) {
        near.planet.scanned = true;
        (near.planet.wire.material as THREE.LineBasicMaterial).color.setHex(BRIGHT);
        (near.planet.wire.material as THREE.LineBasicMaterial).opacity = 0.9;
        if (near.planet.ring) (near.planet.ring.material as THREE.LineBasicMaterial).color.setHex(BRIGHT);
        scanTarget = null;
        scanProgress = 0;
        updateObjective();
        openCard(near.planet.project);
        ping(scannedCount() === planets.length ? 880 : 660);
        if (scannedCount() === planets.length && !completed) {
          completed = true;
          window.setTimeout(() => {
            showToast(`All ${planets.length} planets scanned. Thanks for exploring! Use the back button to get in touch.`, 8000);
            ping(990);
          }, 700);
        } else {
          showToast(`Scanned: ${near.planet.project.title}`);
        }
      }
    } else {
      scanTarget = null;
      scanProgress = Math.max(0, scanProgress - dt);
    }

    // Planets spin; labels fade in with proximity.
    for (const p of planets) {
      p.group.rotation.y += p.spin * dt;
      const d = p.group.position.distanceTo(ship.position);
      (p.label.material as THREE.SpriteMaterial).opacity = THREE.MathUtils.clamp(1 - (d - 150) / 450, 0, 0.9);
    }
    core.rotation.y += 0.05 * dt;
    (coreLabel.material as THREE.SpriteMaterial).opacity = THREE.MathUtils.clamp(1 - (fromCore - 200) / 600, 0, 0.9);

    // Dust wraps around the ship.
    const pos = dustGeo.attributes.position as THREE.BufferAttribute;
    const arr = pos.array as Float32Array;
    const half = DUST_BOX / 2;
    for (let i = 0; i < DUST; i++) {
      for (let a = 0; a < 3; a++) {
        const c = ship.position.getComponent(a);
        let v = arr[i * 3 + a];
        if (v < c - half) v += DUST_BOX;
        else if (v > c + half) v -= DUST_BOX;
        arr[i * 3 + a] = v;
      }
    }
    pos.needsUpdate = true;
    stars.position.copy(ship.position);

    // Camera
    const wantFov = warping ? 92 : 70;
    camera.fov += (wantFov - camera.fov) * Math.min(1, dt * 3);
    camera.updateProjectionMatrix();
    if (cameraMode === "chase") {
      camPos.set(0, 3.2, 13).applyQuaternion(ship.quaternion).add(ship.position);
      camera.position.lerp(camPos, Math.min(1, dt * 6));
      camTarget.copy(forward).multiplyScalar(30).add(ship.position);
      camera.up.set(0, 1, 0).applyQuaternion(ship.quaternion);
      camera.lookAt(camTarget);
      shipModel.visible = true;
    } else {
      camera.position.set(0, 0.5, -1.5).applyQuaternion(ship.quaternion).add(ship.position);
      camera.quaternion.copy(ship.quaternion);
      shipModel.visible = false;
    }
    if (shake > 0) {
      camera.position.x += (Math.random() - 0.5) * shake;
      camera.position.y += (Math.random() - 0.5) * shake;
      shake = Math.max(0, shake - dt * 1.5);
    }

    // HUD
    speedEl.textContent = `${Math.round(speed)} u/s`;
    camEl.textContent = cameraMode === "chase" ? "chase" : "cockpit";
    warpEl.style.width = `${Math.round(warpEnergy * 100)}%`;
    warpLabel.textContent = warping ? "ENGAGED" : warpEnergy < 0.99 ? "charging" : "ready";
    cockpit.style.display = cameraMode === "cockpit" ? "block" : "none";
    edge.style.boxShadow = warping ? "inset 0 0 160px rgba(255,255,255,.12)" : "inset 0 0 120px rgba(255,255,255,0)";
    const name = opts.trackName?.();
    if (name) trackEl.textContent = `♪ ${name}`;

    if (scanTarget && scanProgress > 0) {
      scan.style.display = "block";
      scanLabel.textContent = `SCANNING ${scanTarget.project.title.toUpperCase()}  ${Math.round(scanProgress * 100)}%`;
      scanBar.style.width = `${Math.round(scanProgress * 100)}%`;
    } else {
      scan.style.display = "none";
    }

    if (near) {
      nextEl.textContent = `Next: ${near.planet.project.title}`;
      tmpV.copy(near.planet.group.position).project(camera);
      const w = window.innerWidth,
        h = window.innerHeight;
      const onScreen = tmpV.z < 1 && Math.abs(tmpV.x) <= 0.95 && Math.abs(tmpV.y) <= 0.95;
      if (onScreen) {
        marker.style.display = "block";
        arrow.style.display = "none";
        marker.style.left = `${((tmpV.x + 1) / 2) * w}px`;
        marker.style.top = `${((1 - tmpV.y) / 2) * h}px`;
        markerLabel.textContent = `${near.planet.project.title} · ${Math.round(near.distance)} u`;
      } else {
        marker.style.display = "none";
        arrow.style.display = "block";
        tmpV.copy(near.planet.group.position).applyMatrix4(camera.matrixWorldInverse);
        let dx = tmpV.x,
          dy = tmpV.y;
        if (Math.abs(dx) < 1e-3 && Math.abs(dy) < 1e-3) dy = -1;
        const len = Math.hypot(dx, dy);
        dx /= len;
        dy /= len;
        const r = Math.min(w, h) * 0.42;
        arrow.style.left = `${w / 2 + dx * r}px`;
        arrow.style.top = `${h / 2 - dy * r}px`;
        arrow.style.transform = `rotate(${Math.atan2(dx, dy)}rad)`;
      }
    } else {
      nextEl.textContent = "Every planet scanned";
      marker.style.display = "none";
      arrow.style.display = "none";
    }
  };

  // ── Loop ───────────────────────────────────────────────────────────────
  const clock = new THREE.Clock();
  let raf = 0;
  const frame = () => {
    raf = requestAnimationFrame(frame);
    const dt = Math.min(clock.getDelta(), 0.05);
    step(dt, clock.elapsedTime);
    renderer.render(scene, camera);
  };
  camera.position.set(0, 24, 316);
  frame();

  return {
    dispose: () => {
      cancelAnimationFrame(raf);
      clearTimeout(toastTimer);
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("blur", onBlur);
      window.removeEventListener("resize", resize);
      disposables.forEach((d) => d.dispose());
      renderer.dispose();
      renderer.forceContextLoss();
      actx?.close().catch(() => {});
      root.remove();
      style.remove();
    },
  };
}
