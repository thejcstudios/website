import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import '../assets/styles/RollingFilm.css';
import { createFrameStore } from './frameStore';

const BASE = import.meta.env.BASE_URL;
const FRAME_COUNT = 279;
const MAX_FPS = 30; // fastest the wedding frames can play. Lower = slower
// How many screen heights of scrolling the wedding frames take. Higher = slower.
const FRAME_SCREENS = 12;
const INTRO_SCREENS = 7; // camera spin and zoom, before the frames
// Top playback speeds, as a share of the whole section per second. Lower = slower.
const MAX_SPEED = 0.12; // camera spin and zoom
const MAX_FILM_SPEED = 0.04; // while the frames play
const frameUrl = (i: number) => `${BASE}frames3/${String(i + 1).padStart(4, '0')}.webp`;

// The camera's back screen, in model units
const SCREEN = { x: -0.23, y: -0.56, w: 0.96, h: 0.54 };
const MODEL_SCALE = 2;

// Edit your text here. from/to = when it shows (0 to 1 of the section)
const PANELS = [
  { from: -1, to: 0.15, title: 'Every detail, up close', text: 'While the drone takes in the whole scene, our cameras stay close to the faces, the hands and the little things.' },
  { from: 0.18, to: 0.33, title: 'Ready for the moment', text: 'The first look, the vows, the laugh nobody planned. We stay ready, so these are not missed.' },
  { from: 0.82, to: 2, title: 'Your story, frame by frame', text: 'Every shot is chosen and graded with care, so your day looks the way it felt.' },
];

const clamp = (v: number) => Math.max(0, Math.min(1, v));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

// Moves the playhead towards the target one frame at a time, so none are skipped
function stepFrame(head: number, target: number, maxMove: number, has: (i: number) => boolean) {
  const limit = Math.min(1, maxMove);
  const next = head + Math.max(-limit, Math.min(limit, target - head));
  const needed = next > head ? Math.ceil(next) : Math.floor(next);
  return has(needed) ? next : head; // wait for the picture to be ready
}

function CameraStory() {
  const sectionRef = useRef<HTMLElement>(null);
  const glRef = useRef<HTMLCanvasElement>(null);
  const filmRef = useRef<HTMLCanvasElement>(null);
  const panelRefs = useRef<(HTMLDivElement | null)[]>([]);
  const [status, setStatus] = useState('Loading the camera…');

  useEffect(() => {
    const section = sectionRef.current!;
    const canvas = glRef.current!;
    const film = filmRef.current!;
    const ctx = film.getContext('2d')!;
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
    } catch {
      setStatus('Your browser could not start 3D graphics.');
      return;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));

    const scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment()).texture;
    const view = new THREE.PerspectiveCamera(35, 1, 0.01, 50);
    const rig = new THREE.Group(); // rotating this spins the camera around its own centre
    scene.add(rig, new THREE.HemisphereLight(0xffffff, 0x222222, 1));
    for (const [x, y, z, power] of [[3, 3, 2, 2], [-3, 2, -3, 3]]) {
      const light = new THREE.DirectionalLight(0xffffff, power);
      light.position.set(x, y, z);
      scene.add(light);
    }

    const step = 1; // every frame, on phones too
    const urls = Array.from({ length: Math.ceil(FRAME_COUNT / step) }, (_, i) => frameUrl(i * step));
    const frames = createFrameStore(urls, window.innerWidth < 768 ? 10 : 14);
    const centre = new THREE.Vector3();
    const screenAt = new THREE.Vector3();
    let W = 1, H = 1, p = 0, started = false, alive = true;

    const resize = () => {
      W = canvas.clientWidth;
      H = canvas.clientHeight;
      renderer.setSize(W, H, false);
      view.aspect = W / H;
      film.width = W;
      film.height = H;
    };
    const sizes = new ResizeObserver(resize);
    sizes.observe(canvas);
    resize();

    const load = () => {
      frames.start();
      new GLTFLoader().load(
        `${BASE}camera2-web.glb`,
        (gltf) => {
          if (!alive) return;
          // turn the model so its lens points away and its back faces the viewer
          gltf.scene.rotation.y = Math.PI / 2;
          gltf.scene.scale.setScalar(MODEL_SCALE);
          const model = new THREE.Group();
          model.add(gltf.scene);
          model.updateMatrixWorld(true);
          new THREE.Box3().setFromObject(model).getCenter(centre);

          // find the surface of the back screen and lay the first photo on it
          const ray = new THREE.Raycaster(new THREE.Vector3(SCREEN.x, SCREEN.y, 5), new THREE.Vector3(0, 0, -1));
          const hit = ray.intersectObject(model, true)[0];
          const z = (hit ? hit.point.z : 1) + 0.012;
          screenAt.set(SCREEN.x, SCREEN.y, z).sub(centre);
          const photo = new THREE.TextureLoader().load(frameUrl(0), (tex) => {
            const crop = SCREEN.w / SCREEN.h / (tex.image.width / tex.image.height);
            tex.repeat.set(crop, 1);
            tex.offset.set((1 - crop) / 2, 0);
          });
          photo.colorSpace = THREE.SRGBColorSpace;
          const screen = new THREE.Mesh(
            new THREE.PlaneGeometry(SCREEN.w, SCREEN.h),
            new THREE.MeshBasicMaterial({ map: photo, toneMapped: false }),
          );
          screen.position.set(SCREEN.x, SCREEN.y, z);
          const bezel = new THREE.Mesh(
            new THREE.PlaneGeometry(SCREEN.w + 0.07, SCREEN.h + 0.07),
            new THREE.MeshBasicMaterial({ color: 0x050505 }),
          );
          bezel.position.set(SCREEN.x, SCREEN.y, z - 0.004);
          model.add(bezel);
          model.add(screen);

          model.position.sub(centre);
          rig.add(model);
          renderer.compile(scene, view); // prepare shaders before it appears
          setStatus('');
        },
        undefined,
        (error) => {
          console.error('Camera load failed:', error);
          if (alive) setStatus('The camera could not load.');
        },
      );
    };

    const ease = (a: number, b: number) => {
      const t = clamp((p - a) / (b - a));
      return t * t * (3 - 2 * t);
    };
    let drawn = '';
    let last = 0;
    let head = 0; // the frame being shown
    const drawFilm = (seconds: number, paused: boolean) => {
      const show = ease(0.54, 0.6);
      // whole frames only: blending looks like ghosting where the footage cuts
      const target = Math.round(mix(0, FRAME_COUNT - 1, clamp((p - 0.6) / 0.37)) / step);
      head = paused || !show ? target : stepFrame(head, target, MAX_FPS * seconds, frames.has);
      const n = Math.round(head);
      if (p > 0.4) frames.want(n);
      // repaint only when the picture actually changes
      const key = show ? `${n}|${show.toFixed(2)}|${W}x${H}|${frames.version}` : '';
      if (key === drawn) return;
      drawn = key;
      ctx.clearRect(0, 0, W, H);
      if (show) frames.draw(ctx, n, W, H, show);
    };

    // pin with position: fixed. Runs on every scroll, even when the animation is paused
    const place = () => {
      const rect = section.getBoundingClientRect();
      const stage = canvas.parentElement!;
      const after = rect.bottom < H;
      stage.style.position = rect.top > 0 || after ? 'absolute' : 'fixed';
      stage.style.top = after ? `${rect.height - H}px` : '0px';
    };

    const frame = (time: number) => {
      // the same easing speed on 60 Hz and 120 Hz screens
      const seconds = Math.min(time - last, 50) / 1000;
      const smooth = 1 - Math.exp(-seconds / 0.11);
      const paused = time - last > 500; // just came back on screen: don't replay
      last = time;
      const box = section.getBoundingClientRect();
      place();
      if (box.top > H || box.bottom < 0) return; // not on screen: draw nothing
      const scrolled = -box.top / H; // in screen heights
      const goal = scrolled < INTRO_SCREENS
        ? (scrolled / INTRO_SCREENS) * 0.6
        : 0.6 + ((scrolled - INTRO_SCREENS) / FRAME_SCREENS) * 0.37;
      const limit = (p > 0.58 ? MAX_FILM_SPEED : MAX_SPEED) * seconds;
      const move = (clamp(goal) - p) * smooth;
      p = paused ? clamp(goal) : p + Math.max(-limit, Math.min(limit, move));

      const travel = ease(0.16, 0.44); // spin from the side to the middle
      const zoom = ease(0.44, 0.58); // push into the screen
      const tall = view.aspect < 0.9;
      rig.rotation.set(
        mix(0.18, 0, travel),
        mix(Math.PI - 0.7, Math.PI * 4, travel),
        0,
      );
      const tan = Math.tan(THREE.MathUtils.degToRad(view.fov / 2));
      const wide = mix(6, 5, travel) * Math.max(1, (tall ? 0.9 : 1.6) / view.aspect);
      // distance at which the screen fills the whole view
      const near = Math.min(SCREEN.h, SCREEN.w / view.aspect) / (2 * tan);
      view.position.set(
        screenAt.x * zoom,
        screenAt.y * zoom,
        mix(wide, screenAt.z + near, zoom),
      );
      view.lookAt(view.position.x, view.position.y, 0);
      const side = 1 - travel;
      view.setViewOffset(W, H, tall ? 0 : -side * W * 0.22, tall ? mix(H * 0.14, 0, zoom) : 0, W, H);
      if (ease(0.54, 0.6) < 1) renderer.render(scene, view);
      drawFilm(seconds, paused);

      PANELS.forEach((panel, n) => {
        const el = panelRefs.current[n];
        if (el) el.style.opacity = String(ease(panel.from - 0.02, panel.from) * (1 - ease(panel.to, panel.to + 0.02)));
      });
    };

    window.addEventListener('scroll', place, { passive: true, capture: true });
    place();

    const watcher = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting && !started) {
        started = true;
        load();
      }
      renderer.setAnimationLoop(entry.isIntersecting ? frame : null);
    }, { rootMargin: '400% 0px' });
    watcher.observe(section);

    return () => {
      alive = false;
      window.removeEventListener('scroll', place, { capture: true });
      watcher.disconnect();
      sizes.disconnect();
      renderer.setAnimationLoop(null);
      pmrem.dispose();
      renderer.dispose();
      frames.dispose();
    };
  }, []);

  return (
    <section ref={sectionRef} className="drone-story camera-story" aria-label="Our cameras" style={{ height: `${(INTRO_SCREENS + FRAME_SCREENS + 2) * 100}vh` }}>
      <div className="drone-stage">
        <canvas ref={glRef} aria-hidden="true" />
        <canvas ref={filmRef} aria-hidden="true" />
        {PANELS.map((panel, n) => (
          <div key={panel.title} className={panel.to > 1 ? 'drone-panel drone-panel-final' : 'drone-panel'} ref={(el) => { panelRefs.current[n] = el; }}>
            <h2>{panel.title}</h2>
            <p>{panel.text}</p>
          </div>
        ))}
        {status && <p className="drone-status">{status}</p>}
      </div>
    </section>
  );
}

export default CameraStory;
