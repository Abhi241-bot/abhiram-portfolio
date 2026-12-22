/**
 * The 3D world, ported from the reference site's bundle (three r142 + GSAP
 * ScrollTrigger + pmndrs postprocessing) to three r173.
 *
 * Layout of the world (camera looks down -Z and only moves vertically):
 *   y≈485  wireframe terrain + binary particles + sun      (Home)
 *   y≈260  wireframe head + lamp                           (About)
 *   y≈110  animated brain wrapped in a particle sphere     (Service)
 *   y≈25   noise icosahedron that shatters                 (Projects / Contact)
 * GSAP ScrollTriggers snap the camera between those heights exactly like the original.
 */
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { TessellateModifier } from "three/examples/jsm/modifiers/TessellateModifier.js";
import {
  BlendFunction,
  EffectComposer,
  EffectPass,
  GodRaysEffect,
  NoiseEffect,
  RenderPass,
} from "postprocessing";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { EXPLODE_FRAGMENT, EXPLODE_VERTEX, FLAT_FRAGMENT, NOISE_VERTEX } from "./shaders";

gsap.registerPlugin(ScrollTrigger);

export type SfxName = "lamp" | "gear" | "shatter";

export interface SceneCallbacks {
  onProgress: (percent: number) => void;
  onLoaded: () => void;
  playSfx: (name: SfxName) => void;
}

export interface SceneHandle {
  dispose: () => void;
  /** Stop rendering and ignore input (while the game runs). */
  pause: () => void;
  resume: () => void;
  shatter: () => void;
  playGameZoomTransition: () => gsap.core.Timeline;
  showCanvas: () => void;
  hideCanvas: () => void;
}

export function isMobileUA() {
  const ua = navigator.userAgent;
  return (
    /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini|SamsungBrowser/i.test(ua) ||
    (/OPR\//i.test(ua) && /Mobile|Android|iPhone|iPad|iPod/i.test(ua))
  );
}
const isLandscape = () => window.innerWidth > window.innerHeight;

/** Original `Sh()`: rotation matrix from device-orientation angles. */
function orientationMatrix(alpha: number | null, beta: number | null, gamma: number | null) {
  const d = Math.PI / 180;
  const n = beta ? beta * d : 0,
    r = gamma ? gamma * d : 0,
    o = alpha ? alpha * d : 0;
  const a = Math.cos(n),
    l = Math.cos(r),
    c = Math.cos(o),
    u = Math.sin(n),
    h = Math.sin(r),
    s = Math.sin(o);
  return [c * l - s * u * h, -a * s, l * s * u + c * h, l * s + c * u * h, c * a, s * h - c * l * u, -a * h, u, a * l];
}

const mapRange = (v: number, a: number, b: number, c: number, d: number) => c + (d - c) * ((v - a) / (b - a));

export function createScene(canvas: HTMLCanvasElement, cb: SceneCallbacks): SceneHandle {
  const mobile = isMobileUA();
  // The original ran on three r142: no colour management, linear output.
  THREE.ColorManagement.enabled = false;

  ScrollTrigger.defaults({ scrub: 2, ease: "power1.inOut", immediateRender: false } as ScrollTrigger.Vars);

  const disposers: (() => void)[] = [];
  let paused = false;
  const on = <K extends keyof WindowEventMap>(
    target: Window | Document,
    type: K | string,
    fn: (e: any) => void,
    opts?: AddEventListenerOptions | boolean
  ) => {
    target.addEventListener(type, fn, opts);
    disposers.push(() => target.removeEventListener(type, fn, opts));
  };
  const triggers: ScrollTrigger[] = [];
  const tweens: gsap.core.Animation[] = [];
  const track = <T extends gsap.core.Animation>(t: T) => {
    tweens.push(t);
    return t;
  };

  // ── Renderer / camera ────────────────────────────────────────────────────
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
  camera.position.set(-3, 510, 100);

  const renderer = new THREE.WebGLRenderer({
    canvas,
    powerPreference: "high-performance",
    antialias: false,
    stencil: false,
    depth: false,
  });
  renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
  renderer.setClearColor("#121212");

  const lod = new THREE.LOD();
  scene.add(lod);

  // ── Loading ──────────────────────────────────────────────────────────────
  const manager = new THREE.LoadingManager();
  manager.onProgress = (_url, loaded, total) => cb.onProgress(Math.floor((loaded / total) * 100));
  manager.onLoad = () => {
    applyLayout();
    cb.onLoaded();
  };
  const textures = new THREE.TextureLoader(manager);
  const gltf = new GLTFLoader(manager);
  const binTex = textures.load("/images/bin.png");
  const heightTex = textures.load("/images/height.png");
  const alphaTex = textures.load("/images/alpha.png");
  const glassTex = new THREE.TextureLoader().load("/images/water/glass.jpg");

  const sections = document.querySelectorAll<HTMLElement>(
    "#section-home, #about, #service, #projects, .spacer-section"
  );

  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  const setPointer = (e: MouseEvent) => {
    pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
    pointer.y = -(e.clientY / window.innerHeight) * 2 + 1;
    raycaster.setFromCamera(pointer, camera);
  };
  /** Clicks on real UI (links, inputs, buttons, the lightbox) never reach the 3D world. */
  const isUiTarget = (t: EventTarget | null) =>
    !!(t as HTMLElement | null)?.closest?.("a, button, input, textarea, label, .lightbox, .privacy-modal, .nav-list");

  // Cursor circle feedback (original: hovering 3D objects enlarges the circle).
  const setCursorHover = (hover: boolean) => {
    const c = document.querySelector<HTMLElement>(".circle");
    const ci = document.querySelector<HTMLElement>(".circle-inner");
    const l = document.querySelector<HTMLElement>(".label");
    document.body.style.cursor = hover ? "pointer" : "";
    const size = hover ? "2vw" : "1vw";
    if (c) c.style.width = c.style.height = size;
    if (ci) ci.style.width = ci.style.height = size;
    if (l) l.style.right = hover ? "150%" : "300%";
  };
  let hoverHead = false,
    hoverBrain = false,
    hoverOrb = false;
  const refreshCursor = () => setCursorHover(hoverHead || hoverBrain || hoverOrb);

  // ── Sun (god-ray source) ─────────────────────────────────────────────────
  const sun = new THREE.Mesh(new THREE.SphereGeometry(1.5), new THREE.MeshBasicMaterial({ color: 0x121212 }));
  sun.position.set(-2.5, 565, 0);
  scene.add(sun);
  // Legacy (r142) point light with distance 0 had no falloff → decay 0, intensity × π.
  const sunLight = new THREE.PointLight(0x9c9c9c, Math.PI, 0, 0);
  sun.add(sunLight);

  // Lightning-style flicker light. r142 used linear falloff; approximate it.
  const flicker = new THREE.PointLight(0xafafaf, 1, 500, 1);
  flicker.position.set(200, 0, -50);
  scene.add(flicker);
  const LEGACY_TO_PHYSICAL = (Math.PI * 250 * 0.5) / Math.pow(1 - Math.pow(0.5, 4), 2);
  let flickerPower = 30 * 4 * Math.PI;
  const setFlickerPower = (p: number) => {
    flickerPower = p;
    flicker.intensity = (p / (4 * Math.PI)) * LEGACY_TO_PHYSICAL;
  };
  setFlickerPower(flickerPower);

  // ── Head + lamp ──────────────────────────────────────────────────────────
  const heads: THREE.Group[] = [];
  let headTween: gsap.core.Tween[] = [];
  const layoutHead = (s: THREE.Group) => {
    if (mobile && isLandscape()) {
      s.scale.set(30, 30, 30);
      s.position.y = 243;
      const t = gsap.to(s.position, { y: 290, scrollTrigger: { trigger: sections[1], start: "center" } });
      headTween.push(t);
    } else if (mobile) {
      s.scale.set(16, 18, 16);
      s.position.set(-28, 285, 0);
    } else {
      s.scale.set(25, 25, 25);
      s.position.set(-30, 260, 0);
    }
  };
  const blink = (obj: THREE.Object3D) => {
    const m = (obj as THREE.Mesh).material as THREE.Material | undefined;
    if (!m || obj === sun) return;
    m.transparent = true;
    track(gsap.to(m, { opacity: 0, duration: 0.5, yoyo: true, repeat: 1 }));
  };
  const headHoverMeshes: THREE.Object3D[] = [];
  let hoveredHeadPart: THREE.Mesh | null = null;

  const loadHead = (url: string, role: "head" | "lamp" | "lampShadow") =>
    gltf.load(url, (g) => {
      const s = g.scene;
      s.rotation.y = Math.PI / 6;
      layoutHead(s);
      scene.add(s);
      heads.push(s);
      if (role !== "head") headHoverMeshes.push(s);
      let last = 0;
      on(window, "click", (e: MouseEvent) => {
        if (paused) return; // the game is running; the portfolio world is asleep
        if (isUiTarget(e.target)) return;
        const now = Date.now();
        if (now - last < (role === "lamp" ? 3000 : 1500)) return;
        setPointer(e);
        const hit = raycaster.intersectObjects(s.children, true)[0];
        if (!hit) return;
        last = now;
        if (role === "lamp") {
          cb.playSfx("lamp");
          ((hit.object as THREE.Mesh).material as THREE.Material).opacity = 0;
          document.body.style.overflow = "hidden";
          setTimeout(() => (document.body.style.overflow = ""), 3000);
          track(gsap.to(sun.scale, { x: 16, y: 16, z: 16, duration: 1, yoyo: true, repeat: 1 }));
          track(gsap.to(sun.material, { opacity: 0, duration: 1.5, yoyo: true, repeat: 1 }));
        } else {
          blink(hit.object);
        }
      });
    });
  loadHead("/models/head/Head.gltf", "head");
  loadHead("/models/head/scene3.gltf", "lampShadow");
  loadHead("/models/head/scene3.gltf", "lamp");

  // Head follows the mouse (25°–35°) or device orientation.
  on(document, "mousemove", (e: MouseEvent) => {
    const r = mapRange(e.clientX, 0, window.innerWidth, (25 * Math.PI) / 180, (35 * Math.PI) / 180);
    heads.forEach((h) => (h.rotation.y = r));
  });

  // ── Brain + particle sphere ──────────────────────────────────────────────
  let brain: THREE.Group | null = null;
  let mixer: THREE.AnimationMixer | null = null;
  let brainClips: THREE.AnimationClip[] = [];
  let brainPlaying = true;
  const layoutBrain = () => {
    if (!brain) return;
    if (mobile && isLandscape()) {
      brain.scale.set(16, 16, 16);
      brain.position.set(brain.position.x, 105, 10);
    } else if (mobile) {
      brain.scale.set(10, 10, 10);
      brain.position.set(brain.position.x, 110, 0);
    } else {
      brain.scale.set(13, 13, 13);
      brain.position.set(brain.position.x, 110, 0);
    }
  };
  gltf.load("/models/brain/te3.glb", (g) => {
    brain = g.scene;
    brain.position.set(45, 110, 0);
    brain.rotateY(1);
    scene.add(brain);
    layoutBrain();
    layoutBrainX();
    mixer = new THREE.AnimationMixer(brain);
    brainClips = g.animations;
    brainClips.forEach((c) => mixer!.clipAction(c).play());
  });
  on(window, "click", (e: MouseEvent) => {
    if (paused) return; // the game is running; the portfolio world is asleep
    if (!brain || isUiTarget(e.target)) return;
    setPointer(e);
    if (raycaster.intersectObjects(brain.children, true).length === 0) return;
    cb.playSfx("gear");
    if (brainPlaying) {
      mixer?.stopAllAction();
      brainPlaying = false;
    } else {
      brainClips.forEach((c) => mixer?.clipAction(c).play());
      brainPlaying = true;
    }
  });

  const sphereRadius = Math.min(45, window.innerWidth / 4);
  const spherePos: number[] = [];
  for (let i = 0; i < 1300; i++) {
    const lf = Math.acos(THREE.MathUtils.randFloatSpread(2));
    const lv = THREE.MathUtils.randFloatSpread(360);
    spherePos.push(
      sphereRadius * Math.sin(lf) * Math.cos(lv),
      sphereRadius * Math.sin(lf) * Math.sin(lv),
      sphereRadius * Math.cos(lf)
    );
  }
  const sphereGeo = new THREE.BufferGeometry();
  sphereGeo.setAttribute("position", new THREE.Float32BufferAttribute(spherePos, 3));
  const brainSphere = new THREE.Points(
    sphereGeo,
    new THREE.PointsMaterial({ color: 0x868686, size: 0.4, transparent: true, opacity: 1 })
  );
  brainSphere.position.set(38, 115, -10);
  const sphereBreath = new THREE.Group();
  sphereBreath.add(brainSphere);
  const sphereRoot = new THREE.Group();
  sphereRoot.add(sphereBreath);
  scene.add(sphereRoot);
  const layoutSphere = () => {
    if (mobile && isLandscape()) brainSphere.position.set(brainSphere.position.x, 100, -10);
    else if (mobile) brainSphere.position.set(brainSphere.position.x, 140, -10);
    else brainSphere.position.set(brainSphere.position.x, 115, -10);
  };
  let breathTween: gsap.core.Tween | null = null;
  const startBreath = () => {
    breathTween?.kill();
    const [from, to] = mobile ? (isLandscape() ? [1.5, 1.52] : [0.98, 1.01]) : [1.27, 1.31];
    const s = { scale: from };
    breathTween = gsap.to(s, {
      duration: 10,
      scale: to,
      repeat: -1,
      yoyo: true,
      ease: "sine",
      onUpdate: () => sphereBreath.scale.set(s.scale, s.scale, s.scale),
    });
  };

  // Narrow screens: brain + sphere slide to the centre (original `Pv()`).
  let brainXTweens: gsap.core.Tween[] = [];
  const layoutBrainX = () => {
    brainXTweens.forEach((t) => {
      t.scrollTrigger?.kill();
      t.kill();
    });
    brainXTweens = [];
    const pm = brainSphere.material as THREE.PointsMaterial;
    if (window.matchMedia("(max-width: 999px)").matches) {
      if (brain)
        brainXTweens.push(gsap.to(brain.position, { x: -5, scrollTrigger: { trigger: sections[0], start: "center" } }));
      brainXTweens.push(
        gsap.to(brainSphere.position, { x: -2, scrollTrigger: { trigger: sections[0], start: "center" } })
      );
      pm.size = mobile ? (isLandscape() ? 0.3 : 0.4) : 0.5;
    } else {
      if (brain) brain.position.x = 45;
      brainSphere.position.x = 38;
      pm.size = 0.5;
    }
  };

  // ── Terrain ──────────────────────────────────────────────────────────────
  const terrainGeo = new THREE.PlaneGeometry(200, 200, 96, 128);
  const terrain = new THREE.Mesh(
    terrainGeo,
    new THREE.MeshPhongMaterial({
      color: "#ffffff",
      transparent: true,
      opacity: 0.1,
      displacementMap: heightTex,
      alphaMap: alphaTex,
      displacementScale: 40,
      wireframe: true,
      depthTest: false,
    })
  );
  terrain.rotateX(11);
  const terrainLow = new THREE.Mesh(
    new THREE.PlaneGeometry(200, 200, 32, 32),
    new THREE.MeshPhongMaterial({
      color: "#ffffff",
      transparent: true,
      opacity: 0.1,
      displacementMap: heightTex,
      alphaMap: alphaTex,
      displacementScale: 40,
      wireframe: true,
    })
  );
  terrainLow.rotateX(11);
  lod.addLevel(terrainLow, 315);
  lod.addLevel(terrain, 475);
  const layoutTerrain = () => {
    if (mobile && isLandscape()) {
      terrain.position.set(0, 485, 30);
      terrainLow.position.set(0, 485, 30);
    } else if (mobile) {
      terrain.position.set(0, 460, -60);
      terrainLow.position.set(0, 485, -60);
    } else {
      terrain.position.set(0, 485, 0);
      terrainLow.position.set(0, 485, 0);
    }
  };
  const terrainCount = terrainGeo.attributes.position.count;
  const terrainBase = Float32Array.from(terrainGeo.attributes.position.array as Float32Array);
  const terrainNormals = Float32Array.from(terrainGeo.attributes.normal.array as Float32Array);

  // Binary-digit particles floating over the terrain.
  const binGeo = new THREE.BufferGeometry();
  const BIN_COUNT = 1500;
  const binPos = new Float32Array(BIN_COUNT * 3);
  const fillBin = () => {
    const big = window.innerWidth > 1920 && window.innerHeight > 1080;
    for (let i = 0; i < BIN_COUNT * 3; i++)
      binPos[i] = big ? (Math.random() - 0.5) * 3 * (Math.random() * 500) : (Math.random() - 0.5) * (Math.random() * 600);
    binGeo.setAttribute("position", new THREE.BufferAttribute(binPos, 3));
  };
  fillBin();
  const binParticles = new THREE.Points(
    binGeo,
    new THREE.PointsMaterial({ size: 1.1, map: binTex, transparent: true })
  );
  if (!mobile) terrain.add(binParticles);

  // ── Smoke ────────────────────────────────────────────────────────────────
  const smokeGeo = new THREE.PlaneGeometry(400, 400);
  let smokeMat: THREE.MeshLambertMaterial | null = null;
  let smoke: THREE.Mesh[] = [];
  const buildSmoke = () => {
    smoke.forEach((m) => scene.remove(m));
    smoke = [];
    if (mobile || !smokeMat) return;
    for (let i = 0; i < 50; i++) {
      const m = new THREE.Mesh(smokeGeo, smokeMat);
      m.position.set(Math.random() * 800 - 400, Math.random() * 800, -25);
      m.rotation.z = 100;
      smoke.push(m);
      scene.add(m);
    }
  };
  textures.load("/images/smoke3.png", (t) => {
    smokeMat = new THREE.MeshLambertMaterial({ map: t, transparent: true, opacity: 0.008 });
    buildSmoke();
  });

  // ── Floating wireframe cubes (projects → spacer) ─────────────────────────
  const cubeMat = new THREE.MeshBasicMaterial({ wireframe: true, color: 0x626262, transparent: true, opacity: 0 });
  const cubeGeo = new THREE.BoxGeometry(10, 10, 10);
  const cubeOffsets = [
    [70, 60, -30],
    [0, 40, -25],
    [-40, -20, -50],
    [-100, 50, -45],
    [0, 0, -20],
    [70, -10, -35],
    [-20, 60, -30],
  ];
  const cubes = cubeOffsets.map(([x, y, z]) => {
    const c = new THREE.Mesh(cubeGeo, cubeMat);
    c.position.set(x, y, 60 + z);
    scene.add(c);
    return c;
  });
  const cubeTl = track(gsap.timeline());
  cubes.forEach(() => cubeTl.to(cubeMat, { opacity: 0.5, scrollTrigger: { trigger: sections[3] } }));
  cubes.forEach((c) => cubeTl.to(c.position, { x: "-=250", scrollTrigger: { trigger: sections[4] } }));

  // ── Contact orb: noise icosahedron + exploding tessellated shell ─────────
  const orbUniforms = () => ({
    u_resolution: { value: new THREE.Vector2(window.innerWidth, window.innerHeight) },
    u_time: { value: 10 },
    u_opacity: { value: 0.3 },
    u_color: { value: new THREE.Color(0x393939) },
  });
  const coreMat = new THREE.ShaderMaterial({ uniforms: orbUniforms(), vertexShader: NOISE_VERTEX, fragmentShader: FLAT_FRAGMENT });
  const shellMat = new THREE.ShaderMaterial({ uniforms: orbUniforms(), vertexShader: NOISE_VERTEX, fragmentShader: FLAT_FRAGMENT });
  const shardMatIdle = new THREE.ShaderMaterial({ uniforms: orbUniforms(), vertexShader: NOISE_VERTEX, fragmentShader: FLAT_FRAGMENT });
  const explodeUniforms = {
    amplitude: { value: 0 },
    u_opacity: { value: 0.9 },
    u_normalMap: { value: glassTex },
    u_color: { value: new THREE.Color(0x111111) },
  };
  const shardMatExplode = new THREE.ShaderMaterial({
    uniforms: explodeUniforms,
    vertexShader: EXPLODE_VERTEX,
    fragmentShader: EXPLODE_FRAGMENT,
  });
  coreMat.transparent = shellMat.transparent = shardMatIdle.transparent = true;
  coreMat.uniforms.u_opacity.value = 0.5;
  shardMatIdle.uniforms.u_opacity.value = 0;

  const orb = new THREE.Mesh(new THREE.IcosahedronGeometry(1.5, 20), coreMat);
  orb.position.set(15, 25, 94);
  let shardGeo: THREE.BufferGeometry = new THREE.IcosahedronGeometry(3.2, 60);
  shardGeo = new TessellateModifier(8, 6).modify(shardGeo);
  const faces = shardGeo.attributes.position.count / 3;
  const colors = new Float32Array(faces * 9);
  const vel = new Float32Array(faces * 9);
  const shardColor = new THREE.Color(0x4a4a4a);
  for (let f = 0; f < faces; f++) {
    const i = 9 * f;
    const vx = Math.random() * 2 - 1,
      vy = Math.random() * 2 - 1,
      vz = Math.random() * 2 - 1;
    for (let k = 0; k < 3; k++) {
      colors[i + 3 * k] = shardColor.r;
      colors[i + 3 * k + 1] = shardColor.g;
      colors[i + 3 * k + 2] = shardColor.b;
      vel[i + 3 * k] = vx;
      vel[i + 3 * k + 1] = vy;
      vel[i + 3 * k + 2] = vz;
    }
  }
  shardGeo.setAttribute("customColor", new THREE.BufferAttribute(colors, 3));
  shardGeo.setAttribute("vel", new THREE.BufferAttribute(vel, 3));
  const shell = new THREE.Mesh(new THREE.IcosahedronGeometry(3, 20), shellMat);
  const shards = new THREE.Mesh(shardGeo, shardMatIdle);
  shell.add(shards);
  orb.add(shell);
  scene.add(orb);

  const dustGeo = new THREE.BufferGeometry();
  const dustPos = new Float32Array(500 * 3);
  for (let i = 0; i < dustPos.length; i++) dustPos[i] = (Math.random() - 0.5) * (Math.random() * 10);
  dustGeo.setAttribute("position", new THREE.BufferAttribute(dustPos, 3));
  const orbDust = new THREE.Points(
    dustGeo,
    new THREE.PointsMaterial({
      color: 0x646464,
      size: window.matchMedia("(max-width: 999px)").matches ? 0.005 : 0.02,
      transparent: true,
      opacity: 0,
    })
  );
  orb.add(orbDust);

  let exploded = false;
  const shatter = () => {
    if (exploded) return;
    exploded = true;
    cb.playSfx("shatter");
    orb.remove(orbDust);
  };
  const resetOrb = () => {
    exploded = false;
    explodeUniforms.amplitude.value = 0;
    explodeUniforms.u_opacity.value = 0.9;
    coreMat.wireframe = shellMat.wireframe = shardMatIdle.wireframe = false;
    shards.material = shardMatIdle;
    if (!orbDust.parent) orb.add(orbDust);
  };
  on(window, "click", (e: MouseEvent) => {
    if (paused) return; // the game is running; the portfolio world is asleep
    if (isUiTarget(e.target)) return;
    setPointer(e);
    if (raycaster.intersectObject(shell, false).length > 0) shatter();
  });
  on(document, "keydown", (e: KeyboardEvent) => {
    if (paused) return; // the game is running; the portfolio world is asleep
    const t = e.target as HTMLElement;
    if (e.key === "f" && !t.closest("input, textarea")) shatter();
  });

  // ── Hover detection (cursor feedback) ────────────────────────────────────
  on(window, "mousemove", (e: MouseEvent) => {
    if (paused) return; // the game is running; the portfolio world is asleep
    if (mobile) return;
    setPointer(e);
    hoverOrb = raycaster.intersectObject(shell, false).length > 0;
    hoverBrain = !!brain && raycaster.intersectObjects(brain.children, true).length > 0;
    let part: THREE.Mesh | null = null;
    for (const h of headHoverMeshes) {
      const hit = raycaster.intersectObjects(h.children, true)[0];
      if (hit) {
        part = hit.object as THREE.Mesh;
        break;
      }
    }
    if (hoveredHeadPart && hoveredHeadPart !== part) {
      const m = hoveredHeadPart.material as THREE.MeshStandardMaterial;
      m.color.setHex(hoveredHeadPart.userData.baseColor);
    }
    if (part && part !== hoveredHeadPart) {
      const m = part.material as THREE.MeshStandardMaterial;
      if (part.userData.baseColor === undefined) part.userData.baseColor = m.color.getHex();
      m.color.setHex(0x000000);
    }
    hoveredHeadPart = part;
    hoverHead = !!part;
    refreshCursor();
  });

  // ── Post-processing (god rays + film noise) ──────────────────────────────
  const noise = new NoiseEffect({ premultiply: false });
  noise.blendMode.opacity.value = 0.2;
  noise.blendMode.blendFunction = BlendFunction.REFLECT;
  const godRays = new GodRaysEffect(camera, sun, {
    resolutionScale: 0.5,
    density: 2,
    decay: 0.98,
    weight: 0.9,
    samples: 20,
  });
  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  composer.addPass(new EffectPass(camera, godRays, noise));

  // ── Mouse / orientation state ────────────────────────────────────────────
  let mouseX = 0,
    mouseY = 0,
    parY = 0,
    parX = 0,
    targetParY = 0,
    targetParX = 0,
    ampY = 0.75,
    ampX = 0.93;
  let homeVisible = false;
  let sphereRotTween: gsap.core.Tween | null = null;
  on(document, "mousemove", (e: MouseEvent) => {
    mouseY = e.clientY;
    mouseX = e.clientX;
    sphereRotTween?.kill();
    sphereRotTween = gsap.to(brainSphere.rotation, { duration: 0.1, x: mouseY * -0.000125, y: mouseX * 0.000125 });
    if (brain) brain.rotation.y = mapRange(mouseX, 0, window.innerWidth, (40 * Math.PI) / 180, (70 * Math.PI) / 180);
    if (mobile) return;
    const nx = (e.clientX / window.innerWidth) * 2 - 1;
    const ny = (e.clientY / window.innerHeight) * 2 - 1;
    targetParX = nx * ampX;
    targetParY = -ny * ampY;
  });
  on(window, "deviceorientation", (e: DeviceOrientationEvent) => {
    const m = orientationMatrix(e.alpha, Math.max(e.beta ?? 0, 35), e.gamma);
    sphereRotTween?.kill();
    sphereRotTween = gsap.to(brainSphere.rotation, { duration: 0.1, x: m[7] * 0.5, y: m[2] * 0.25 });
    const r = mapRange(m[2] * 0.25, -Math.PI / 2, Math.PI / 2, (-60 * Math.PI) / 180, (120 * Math.PI) / 180);
    heads.forEach((h) => (h.rotation.y = r));
    if (brain) brain.rotation.y = mapRange(m[2] * 0.25, -Math.PI / 2, Math.PI / 2, (-30 * Math.PI) / 180, (200 * Math.PI) / 180);
    if (mobile) {
      const mm = orientationMatrix(e.alpha, e.beta, e.gamma);
      terrain.rotation.z = mm[2] / 8;
      (terrain.material as THREE.MeshPhongMaterial).displacementScale = 35 + (isLandscape() ? mm[3] : mm[4]) * 15;
      shards.rotation.x = orbDust.rotation.x = mm[7] * 0.25;
      shards.rotation.y = mm[2] * 0.25;
      orbDust.rotation.y = mm[2] * 0.5;
    }
  });

  // ── Scroll choreography (identical triggers to the original) ─────────────
  triggers.push(
    ScrollTrigger.create({
      trigger: sections[0],
      start: "top bottom",
      end: "bottom top",
      onToggle: (self) => (homeVisible = self.isActive),
    })
  );
  const removeBin = () => {
    if (!mobile) terrain.remove(binParticles);
  };
  const addBin = () => {
    if (!mobile) terrain.add(binParticles);
  };
  triggers.push(
    ScrollTrigger.create({
      trigger: sections[0],
      start: "top 10%",
      onEnter: () => {
        track(gsap.to(camera.position, { y: 315, duration: 1, onUpdate: () => lod.update(camera) }));
        track(gsap.to(sun.position, { x: -8.3, y: 322, z: 80, duration: 1 }));
        removeBin();
      },
      onLeaveBack: () => {
        track(gsap.to(camera.position, { y: 510, duration: 1, onUpdate: () => lod.update(camera) }));
        track(gsap.to(sun.position, { x: -2.5, y: 565, z: 0, duration: 1 }));
        addBin();
        resetOrb();
      },
    })
  );
  triggers.push(
    ScrollTrigger.create({
      trigger: sections[1],
      start: "center",
      onEnter: () => {
        track(gsap.to(camera.position, { y: 150, duration: 1 }));
        track(gsap.to(sun.position, { x: 5, y: 175, z: 50, duration: 1 }));
      },
      onLeaveBack: () => {
        track(gsap.to(camera.position, { y: 315, duration: 1 }));
        track(gsap.to(sun.position, { x: -8.3, y: 322, z: 80, duration: 1 }));
      },
    })
  );
  const sceneTl = track(gsap.timeline());
  sceneTl.to(sun.material, { opacity: 0, scrollTrigger: { trigger: sections[1], start: "center" } });
  triggers.push(
    ScrollTrigger.create({
      trigger: sections[2],
      start: "center",
      end: "+=510",
      onEnter: () => {
        track(gsap.to(camera.position, { y: 25, duration: 1 }));
      },
      onLeaveBack: () => {
        track(gsap.to(camera.position, { y: 150, duration: 1 }));
      },
    })
  );
  sceneTl.to(brainSphere.material, { opacity: 0, scrollTrigger: { trigger: sections[2], start: "center" } });
  sceneTl.to(orbDust.material, { opacity: 1, scrollTrigger: { trigger: sections[3] } });
  sceneTl.to(orb.position, { x: 0, scrollTrigger: { trigger: sections[4] } });

  // ── Layout (original ran all of this from `resize` handlers) ─────────────
  // The original rendered at the full device pixel ratio; cap at 2 to keep 4K/HiDPI phones smooth.
  const setPixelRatio = () => renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  function applyLayout() {
    const w = window.innerWidth,
      h = window.innerHeight;
    setPixelRatio();
    renderer.setSize(w, h);
    composer.setSize(w, h);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    headTween.forEach((t) => {
      t.scrollTrigger?.kill();
      t.kill();
    });
    headTween = [];
    heads.forEach(layoutHead);
    layoutBrain();
    layoutBrainX();
    layoutSphere();
    layoutTerrain();
    startBreath();
    coreMat.uniforms.u_resolution.value.set(w, h);
  }
  applyLayout();
  on(window, "resize", applyLayout);
  if (window.visualViewport) {
    const vv = window.visualViewport;
    vv.addEventListener("resize", applyLayout);
    disposers.push(() => vv.removeEventListener("resize", applyLayout));
  }
  on(document, "visibilitychange", () => {
    if (!document.hidden) applyLayout();
  });

  // WebGL context loss → restore after 1s (original behaviour).
  const gl = renderer.getContext();
  const loseExt = gl.getExtension("WEBGL_lose_context");
  const onLost = (e: Event) => {
    e.preventDefault();
    setTimeout(() => loseExt?.restoreContext(), 1000);
  };
  const onRestored = () => {
    buildSmoke();
    renderer.setClearColor("#121212");
  };
  canvas.addEventListener("webglcontextlost", onLost, false);
  canvas.addEventListener("webglcontextrestored", onRestored, false);
  disposers.push(() => {
    canvas.removeEventListener("webglcontextlost", onLost);
    canvas.removeEventListener("webglcontextrestored", onRestored);
  });

  // ── Render loop ──────────────────────────────────────────────────────────
  const elapsed = new THREE.Clock();
  const delta = new THREE.Clock();
  const orbColors = [0x393939, 0x626262, 0x393939, 0x626262].map((c) => new THREE.Color(c));
  const tmpColor = new THREE.Color();
  let raf = 0;
  const loop = () => {
    raf = requestAnimationFrame(loop);
    if (paused) return;
    const s = elapsed.getElapsedTime();
    const dt = delta.getDelta();

    binParticles.rotation.x += -4e-4;
    binParticles.rotation.y += 4e-4;
    if (!mobile) {
      terrain.rotation.z = mouseX * 3e-4;
      shards.rotation.x = mouseX * 3e-4;
      shards.rotation.y = mouseY * 3e-4;
      orbDust.rotation.x = mouseX * 3e-4;
      orbDust.rotation.y = mouseY * 3e-4;
      (terrain.material as THREE.MeshPhongMaterial).displacementScale =
        window.innerWidth > 1920 && window.innerHeight > 1080 ? 35 + mouseY * 0.01 : 35 + mouseY * 0.04;
    }
    if (mouseX > 0) {
      binParticles.rotation.x = -mouseY * (s * 1e-5);
      binParticles.rotation.y = mouseX * (s * 1e-5);
    }
    smoke.forEach((m) => (m.rotation.z -= 0.002));
    if (Math.random() > 0.97 || flickerPower > 100) {
      if (flickerPower < 100) flicker.position.set(Math.random() * 100, 300 + Math.random() * 200, 100);
      setFlickerPower(50 + Math.random() * 100);
    }
    mixer?.update(dt);

    // Camera parallax (stronger while the home section is on screen).
    [ampY, ampX] = homeVisible ? [2.5, 2.86] : [0.75, 0.93];
    camera.position.y -= parY;
    camera.position.x -= parX;
    parY += (targetParY - parY) * 0.05;
    parX += (targetParX - parX) * 0.05;
    camera.position.y += parY;
    camera.position.x += parX;

    // Terrain wave displaced along the normals.
    const t = Date.now() / 200;
    const pos = terrainGeo.attributes.position as THREE.BufferAttribute;
    const uv = terrainGeo.attributes.uv as THREE.BufferAttribute;
    for (let f = 0; f < terrainCount; f++) {
      const g = f * 3;
      const wave =
        Math.sin(uv.getX(f) * Math.PI * 16 + t) * 0.2 + Math.cos(uv.getY(f) * Math.PI * 16 + t) * 0.2;
      pos.setXYZ(
        f,
        terrainBase[g] + terrainNormals[g] * wave,
        terrainBase[g + 1] + terrainNormals[g + 1] * wave,
        terrainBase[g + 2] + terrainNormals[g + 2] * wave
      );
    }
    terrainGeo.computeVertexNormals();
    pos.needsUpdate = true;

    // Orb colour cycle + explosion.
    const i = s / 10;
    const a = Math.floor(i) % orbColors.length;
    tmpColor.copy(orbColors[a]).lerp(orbColors[(a + 1) % orbColors.length], i % 1);
    for (const m of [coreMat, shellMat, shardMatIdle]) {
      m.uniforms.u_color.value.copy(tmpColor);
      m.uniforms.u_time.value += 0.03;
    }
    orb.rotation.x += 0.003;
    orb.rotation.z += 0.003;
    if (exploded && explodeUniforms.amplitude.value < 40) {
      shards.material = shardMatExplode;
      explodeUniforms.amplitude.value += 0.3;
      coreMat.wireframe = shellMat.wireframe = shardMatExplode.wireframe = true;
      shardMatExplode.transparent = false;
      explodeUniforms.u_opacity.value += 1;
      explodeUniforms.u_color.value.set(0x4a4a4a);
    }
    if (s > 60) {
      elapsed.stop();
      elapsed.start();
    }
    for (const c of cubes) {
      c.rotation.x += Math.random() * Math.PI * 0.002;
      c.rotation.y += Math.random() * Math.PI * 0.002;
      c.rotation.z += Math.random() * Math.PI * 0.002;
    }
    composer.render(dt);
  };
  loop();

  // ── Game hand-off helpers (original window.* functions) ──────────────────
  const baseFov = camera.fov;
  const baseZ = camera.position.z;
  const playGameZoomTransition = () => {
    const tl = gsap.timeline();
    tl.to(camera, { fov: 60, duration: 0.85, ease: "power3.in", onUpdate: () => camera.updateProjectionMatrix() }, "zoomIn");
    tl.to(camera.position, { z: baseZ - 120, duration: 0.85, ease: "power3.in" }, "zoomIn");
    tl.to({}, { duration: 0.1 });
    tl.to(camera, { fov: baseFov, duration: 0.1, ease: "power3.out", onUpdate: () => camera.updateProjectionMatrix() }, "zoomOut");
    tl.to(camera.position, {
      z: baseZ,
      duration: 0.1,
      ease: "power3.out",
      onComplete: () => {
        camera.fov = baseFov;
        camera.position.z = baseZ;
        camera.updateProjectionMatrix();
      },
    }, "zoomOut");
    return track(tl);
  };
  const showCanvas = () => {
    canvas.style.opacity = "1";
    canvas.style.pointerEvents = "auto";
    camera.fov = baseFov;
    camera.position.z = baseZ;
    camera.updateProjectionMatrix();
  };
  const hideCanvas = () => {
    canvas.style.opacity = "0";
    canvas.style.pointerEvents = "none";
  };

  return {
    shatter,
    playGameZoomTransition,
    showCanvas,
    hideCanvas,
    pause: () => {
      paused = true;
    },
    resume: () => {
      paused = false;
      delta.getDelta(); // don't feed the paused time into the brain animation
    },
    dispose: () => {
      cancelAnimationFrame(raf);
      disposers.forEach((d) => d());
      triggers.forEach((t) => t.kill());
      [...tweens, ...headTween, ...brainXTweens].forEach((t) => {
        t.scrollTrigger?.kill();
        t.kill();
      });
      breathTween?.kill();
      sphereRotTween?.kill();
      scene.traverse((o) => {
        const m = o as THREE.Mesh;
        m.geometry?.dispose();
        const mats = Array.isArray(m.material) ? m.material : m.material ? [m.material] : [];
        mats.forEach((mat) => mat.dispose());
      });
      [binTex, heightTex, alphaTex, glassTex].forEach((t) => t.dispose());
      composer.dispose();
      renderer.dispose();
      THREE.ColorManagement.enabled = true;
    },
  };
}
